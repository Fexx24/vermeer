import {
  CITY, CROPS, CROP_IDS, LINES, MARKETS, PAINTINGS, PLANTATIONS, fmtDate, paintingValue, shipDays, travelCost, travelDays,
  type CropId,
} from '../engine/data';
import {
  COURSE_DAYS, FIRST_HARVEST, GROW_DAYS, SEED_COST, SEVERANCE, fieldReport, journey, ripeness, appraisalCost, canAttend, cashGold, courseCost, creditLimit, dailyYield, dollarRate,
  estate, favour, finalScore, hunch, index, interestRate, monthlyInflation, netWorth, owned, parcelPrice, plantedCount, shipQuote,
  stockAt, stockSum, suitability, W, type Game, type Player, type Tile,
} from '../engine/game';
import { mapSvg } from './map';
import { FARM, project } from './scenery';
import SPOTS from './spots.json';
import { art, dec, esc, gold, mark, num, pct, spark, stars } from './format';

export type View = 'ort' | 'karte' | 'hotel' | 'pflanzung' | 'handel' | 'bank' | 'auktion' | 'sammlung' | 'uebersicht';
export type Tool = 'kauf' | 'verkauf' | 'brache' | CropId;
export interface UI {
  view: View; target: string | null; tool: Tool; days: number;
  crop: CropId; qty: number; to: string; insured: boolean; line: number; shares: number; europe: boolean;
}
export const freshUI = (): UI => ({ view: 'ort', target: null, tool: 'kauf', days: 7, crop: 'kaffee', qty: 0, to: 'hamburg', insured: true, line: 0, shares: 10, europe: false });

const btn = (act: string, label: string, o: { arg?: string | number; cls?: string; off?: boolean } = {}) =>
  `<button data-act="${act}" ${o.arg !== undefined ? `data-arg="${o.arg}"` : ''} class="${o.cls ?? ''}" ${o.off ? 'disabled' : ''}>${label}</button>`;
export const isTropic = (c: string) => !!CITY[c].crops;
export const whereabouts = (g: Game, p: Player) => { const j = journey(g, p); return j ? `unterwegs nach ${CITY[j.to].name}, Ankunft ${fmtDate(j.arrive)}` : `in ${CITY[p.city].name}`; };

/** Kopfzeile: links zurück in den Ort, rechts alles, was an keinen Ort gebunden ist. */
export function shell(g: Game, p: Player, ui: UI, body: string): string {
  const v = (id: View, name: string) => btn('view', name, { arg: id, cls: ui.view === id ? 'on' : '' });
  return `<header>${ui.view === 'ort' ? '' : btn('view', `<svg viewBox="0 0 10 16" aria-hidden="true"><path d="M8 2 2 8l6 6"/></svg>${CITY[p.city].name}`, { arg: 'ort', cls: 'back' })}<div class="who"><i style="background:${p.color}"></i><b>${esc(p.name)}</b></div><div class="date">${fmtDate(g.day)}</div>
  <div>Kasse <b>${mark(p.mark)}</b></div>${p.dollar >= 1 ? `<div>Dollar <b>${num(p.dollar)}</b></div>` : ''}${p.debt > 0.5 ? `<div class="bad">Schuld <b>${mark(p.debt)}</b></div>` : `<div class="fav">Gunst <b>${favour(p)}</b></div>`}
  <nav>${v('sammlung', 'Sammlung')}${v('uebersicht', 'Übersicht')}<button data-act="menu" class="sys" aria-label="Menü: Speichern, Ton, Hilfe">☰</button></nav></header>
  <main class="v-${ui.view}">${body}</main>`;
}

const growth = (v: number) => (v >= 0.95 ? 'sehr gut' : v >= 0.75 ? 'gut' : 'mäßig');
const cropLine = (c: string) => Object.entries(CITY[c].crops!).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${CROPS[k as CropId].name} ${growth(v)}`).join(', ');
/** Was die Felder gerade tun, in ganzen Sätzen. */
function fieldNotes(g: Game, p: Player, c: string): { text: string; warn?: boolean }[] {
  const r = fieldReport(g, p, c), e = estate(p, c), out: { text: string; warn?: boolean }[] = [], fields = (n: number) => `${n} ${n === 1 ? 'Parzelle' : 'Parzellen'}`;
  if (e.strike) out.push({ text: 'Streik: Es wird nichts geerntet. Erhöhe den Lohn um mindestens 0,20.', warn: true });
  if (r.fallow) out.push({ text: `${fields(r.fallow)} ${r.fallow === 1 ? 'ist' : 'sind'} nicht bepflanzt und ${r.fallow === 1 ? 'bringt' : 'bringen'} nichts.`, warn: true });
  if (r.planted && e.workers < r.planted) out.push({ text: e.workers ? `Für ${fields(r.planted)} fehlen ${r.planted - e.workers} Arbeiter.` : 'Ohne Arbeiter gibt es keine Ernte.', warn: true });
  if (r.first !== null) out.push({ text: `${fields(r.young)} noch ohne Ernte, die erste kommt am ${fmtDate(r.first)}.` });
  if (r.growing) out.push({ text: `${fields(r.growing)} ${r.growing === 1 ? 'wächst' : 'wachsen'} noch. Voller Ertrag ab ${fmtDate(r.full!)}.` });
  return out;
}

type Quad = number[][];
/** Ortsbild: Jedes Gebäude ist eine Tür zu dem, was man dort tun kann. */
export function placeView(g: Game, p: Player): string {
  const c = p.city, x = CITY[c], lot = g.auctions.find((a) => !a.done && a.city === c), today = canAttend(g, p), s = stockAt(p, c);
  const quads = (x.crops ? SPOTS.ort_farm : x.market ? SPOTS.city_mk : SPOTS.city_art) as unknown as Record<string, Quad>;
  const stock = stockSum(s) >= 1 ? `${num(Math.floor(stockSum(s)))} Kisten` : '', y = x.crops && owned(g, p, c) ? `${dec(stockSum(dailyYield(g, p, c)))} Kisten am Tag` : '';
  const warn = x.crops && fieldNotes(g, p, c).some((n) => n.warn);
  const doors: Record<string, [View, string, string, boolean?]> = {
    hotel: ['hotel', 'Hotel', 'Tage verbringen'], handel: ['handel', x.market ? 'Markt und Fracht' : 'Speicher und Fracht', stock],
    bank: ['bank', 'Bank', p.debt > 0.5 ? 'Schulden offen' : ''], pflanzung: ['pflanzung', 'Pflanzung', warn ? 'Braucht dich' : y || 'Land kaufen', warn || undefined],
    auktion: ['auktion', 'Auktionshaus', today ? 'Heute Versteigerung' : lot ? fmtDate(lot.day) : '', today], akademie: ['auktion', 'Akademie', 'Kunstkurse'],
    karte: ['karte', x.market || x.crops ? 'Abreise mit dem Schiff' : 'Abreise mit der Bahn', 'Weltkarte'],
  };
  // Das Fahrzeug liegt vorn im Bild, seine Fläche darf aber keine Schilder verdecken.
  const spots = Object.entries(quads).sort((a, b) => +(b[0] === 'karte') - +(a[0] === 'karte')).map(([id, q]) => {
    const [view, name, sub, hot] = doors[id], xs = q.map((n) => n[0]), low = Math.max(...q.map((n) => n[1])), ship = id === 'karte';
    const cx = Math.min(1500 - 190, Math.max(190, (Math.max(...xs) + Math.min(...xs)) / 2)), cy = ship ? Math.min(962, low - 12) : low + 10, w = Math.max(name.length * 14.6, sub.length * 11.2) + 34, h = sub ? 62 : 42;
    return `<g class="door ${hot ? 'hot' : ''}" data-act="view" data-arg="${view}" role="button" tabindex="0" aria-label="${name}${sub ? `, ${sub}` : ''}"><polygon points="${q.map((n) => n.join()).join(' ')}"/><g transform="translate(${cx} ${cy})"><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="5"/><text y="${sub ? -3 : 9}">${name}</text>${sub ? `<text y="21" class="sub">${sub}</text>` : ''}</g></g>`;
  }).join('');
  const co = g.players.filter((q) => q !== p && !q.dest && q.city === c);
  return `<div class="place"><svg viewBox="0 0 1500 1000" preserveAspectRatio="xMidYMax slice"><image href="./img/ort_${c}.jpg" width="1500" height="1000"/>${spots}</svg>
  <div class="sign"><h1>${x.name}</h1>${x.crops ? `<p>${cropLine(c)}</p>` : ''}${co.length ? `<p>${co.map((q) => `<i style="background:${q.color}"></i>${esc(q.name)}`).join(' ')} ${co.length > 1 ? 'sind' : 'ist'} auch hier</p>` : ''}</div></div>`;
}

export function hotelView(g: Game, p: Player, ui: UI): string {
  const c = p.city, r = CITY[c].crops ? fieldReport(g, p, c) : null, waits: [string, number][] = [];
  const lot = g.auctions.find((a) => !a.done && a.city === c && a.day > g.day); if (lot) waits.push(['Bis zur nächsten Auktion', lot.day]);
  const sh = p.shipments.filter((s) => s.to === c).sort((a, b) => a.arrive - b.arrive)[0]; if (sh) waits.push(['Bis zur nächsten Fracht', sh.arrive]);
  if (r?.first && r.first > g.day) waits.push(['Bis zur ersten Ernte', r.first]);
  if (r?.full && r.full > g.day) waits.push(['Bis zum vollen Ertrag', r.full]);
  return `<div class="scene" style="background-image:url(./img/hotel.jpg)"><h1>Hotel in ${CITY[c].name}</h1><div class="note"><h2>Aufenthalt</h2><p>Wie lange möchtest du bleiben?</p>
  <div class="amount"><output>${ui.days}</output> <span id="unit">${ui.days === 1 ? 'Tag' : 'Tage'}</span></div><input type="range" data-in="days" min="1" max="60" value="${ui.days}" aria-label="Tage">
  <p>Abreise am <b id="until">${fmtDate(g.day + ui.days)}</b></p>${btn('stay', 'Zimmer nehmen', { cls: 'big' })}
  <div class="row">${[1, 7, 14, 30].map((d) => btn('stay', `${d} ${d === 1 ? 'Tag' : 'Tage'}`, { arg: d })).join('')}</div>
  ${waits.map(([t, d]) => btn('stay', `${t}, ${fmtDate(d)}`, { arg: d - g.day, cls: 'wide' })).join('')}
  <small>Wichtige Nachrichten und Auktionen am Ort holen dich früher aus dem Zimmer.</small></div></div>`;
}

export function mapView(g: Game, p: Player, ui: UI): string {
  const t = ui.target && ui.target !== p.city ? CITY[ui.target] : null, c = t ?? CITY[p.city], f: string[] = [];
  const kind = [c.market && 'Warenmarkt und Bank', c.auction && 'Auktionshaus', c.academy && 'Kunstakademie'].filter(Boolean).join(', ');
  if (kind) f.push(kind); if (c.crops) f.push(`Hier wächst: ${cropLine(c.id)}`);
  if (c.crops && owned(g, p, c.id)) f.push(`Dein Land: ${owned(g, p, c.id)} Parzellen`);
  if (stockSum(p.stock[c.id]) >= 1) f.push(`Dein Speicher: ${num(stockSum(p.stock[c.id]))} Kisten`);
  const d = t ? travelDays(p.city, t.id) : 0, auc = g.auctions.filter((a) => !a.done).slice(0, 3);
  return `<div class="map">${mapSvg(g, p, ui.target, ui.europe)}${btn('zoom', ui.europe ? 'Ganze Welt' : 'Europa vergrößern', { cls: 'zoom' })}</div>
  <div class="panel"><div><h2>${c.name}</h2>${t ? `${btn('travel', `Nach ${t.name} reisen`, { arg: t.id, cls: 'big' })}<p>${d} ${d === 1 ? 'Tag' : 'Tage'}, Ankunft ${fmtDate(g.day + d)}<br>Fahrpreis ${gold(g, travelCost(p.city, t.id))}${travelCost(p.city, t.id) > cashGold(g, p) ? ' (wird angeschrieben)' : ''}</p>` : `<p>Du bist hier. Tippe auf einen Ort, um zu reisen.</p>${btn('view', 'Hier im Hotel bleiben', { arg: 'hotel', cls: 'wide' })}`}${f.map((y) => `<p>${y}</p>`).join('')}</div>
  <div><h3>Die Erben</h3>${g.players.map((q) => `<p><i style="background:${q.color}"></i><b>${q === p ? 'Du' : esc(q.name)}</b> ${whereabouts(g, q)}</p>`).join('')}<small>Kästchen unter einem Ort zeigen, wem dort Land gehört.</small></div>
  <div><h3><i style="background:#e9b63f"></i>Nächste Auktionen</h3>${auc.map((a) => `<p><b>${CITY[a.city].name}</b>, ${fmtDate(a.day)}<br><small>${PAINTINGS[a.pid].title}</small></p>`).join('')}</div></div>`;
}

const band = (img: string, title: string) => `<div class="band" style="background-image:url(./img/${img}.jpg)"><h2>${title}</h2></div>`;
const lock = (c: string, title: string, text: string) => `<div class="scene full" style="background-image:url(./img/ort_${c}.jpg)"><h1>${CITY[c].name}</h1><div class="note"><h2>${title}</h2><p>${text}</p>${btn('view', 'Zur Weltkarte', { arg: 'karte', cls: 'big' })}</div></div>`;

export function farmView(g: Game, p: Player, ui: UI): string {
  const c = p.city;
  if (!CITY[c].crops) {
    const list = PLANTATIONS.filter((x) => owned(g, p, x));
    return lock(c, 'Keine Pflanzung an diesem Ort', list.length ? 'Um etwas zu ändern, musst du vor Ort sein. Deine Pflanzungen: ' + list.map((x) => CITY[x].name).join(', ') + '.' : 'Land bekommst du an den grün markierten Orten auf der Karte.');
  }
  const me = g.players.indexOf(p), e = estate(p, c), n = plantedCount(g, p, c), rep = fieldReport(g, p, c), y = dailyYield(g, p, c), tl = ui.tool;
  const isCrop = tl in CROPS;
  // Reife je Feld: Tage bis zur ersten Ernte, danach Ertrag in Prozent.
  const stage = (t: Tile) => {
    if (!t.crop) return ['leer', 'lo'];
    const age = g.day - t.planted; return age < FIRST_HARVEST ? [`${FIRST_HARVEST - age} T.`, ''] : age < GROW_DAYS ? [`${Math.round(ripeness(age) * 100)} %`, 'hi'] : ['', ''];
  };
  const quad = (i: number, d = 0) => { const a = i % W, b = Math.floor(i / W); return [[a + d, b + d], [a + 1 - d, b + d], [a + 1 - d, b + 1 - d], [a + d, b + 1 - d]].map(([u, v]) => project(u, v).slice(0, 2).map((n) => n.toFixed(1)).join()).join(' '); };
  const tiles = g.land[c].map((t, i) => {
    const score = isCrop && !t.water && (t.owner === me || t.owner < 0) ? Math.round(suitability(c, t, tl as CropId) * 100) : null;
    const [tx, ty, k] = project((i % W) + 0.5, Math.floor(i / W) + 0.93);
    const [txt, cls] = score !== null ? [`${score}`, score >= 90 ? 'hi' : score < 65 ? 'lo' : ''] : t.owner === me ? stage(t) : ['', ''];
    return `<g data-tile="${i}" class="${t.water ? 'water' : ''}"><polygon points="${quad(i)}"/>${t.owner >= 0 ? `<polygon class="own" points="${quad(i, 0.035)}" style="stroke:${g.players[t.owner].color}"/>` : ''}${txt ? `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-size="${(k * 0.23).toFixed(1)}" class="${cls}">${txt}</text>` : ''}</g>`;
  }).join('');
  // Ein paar Arbeiter gehen sichtbar durch die eigenen Reihen.
  const mine = g.land[c].flatMap((t, i) => (t.owner === me && t.crop ? [i] : [])), men = e.strike ? 0 : Math.min(9, mine.length, Math.ceil(e.workers / 3));
  const crew = Array.from({ length: men }, (_, n) => mine[Math.floor(((n + 0.5) * mine.length) / men)]).sort((a, b) => a - b).map((i, n) => {
    const [mx, my, k] = project((i % W) + 0.5, Math.floor(i / W) + 0.98), h = k * 0.62;
    return `<svg class="man" x="${(mx - h * 0.4).toFixed(1)}" y="${(my - h).toFixed(1)}" width="${(h * 0.8).toFixed(1)}" height="${h.toFixed(1)}" viewBox="${(i * 7 + n) % 3 * 240} 0 240 300"><image href="./img/p_arbeiter.webp" width="720" height="300" style="animation-delay:-${(n * 1.7) % 6}s"/></svg>`;
  }).join('');
  const kinds = Object.keys(CITY[c].crops!) as CropId[], fill = isCrop ? tl as CropId : kinds.sort((a, b) => CITY[c].crops![b]! - CITY[c].crops![a]!)[0];
  const T = (id: Tool, label: string) => btn('tool', label, { arg: id, cls: tl === id ? 'on' : '' });
  const hint = tl === 'kauf' ? `Parzelle: ${gold(g, parcelPrice(g, c))}.` : tl === 'verkauf' ? `Erlös je Parzelle: ${gold(g, parcelPrice(g, c) * 0.7)}.`
    : tl === 'brache' ? 'Brachland erholt sich vom Anbau.' : `Saatgut je Parzelle: ${gold(g, SEED_COST)}. Zahlen: Eignung in Prozent.`;
  return `<div class="farm"><div class="tools">${T('kauf', 'Land kaufen')}${Object.keys(CITY[c].crops!).map((k) => T(k as CropId, `<img src="./img/i_${k}.webp" alt="">${CROPS[k as CropId].name}`)).join('')}${T('brache', 'Brache')}${T('verkauf', 'Verkaufen')}</div>
  <div class="field"><canvas id="farm" width="${FARM.w * 1.5}" height="${FARM.h * 1.5}"></canvas><svg class="grid" viewBox="0 0 ${FARM.w} ${FARM.h}" preserveAspectRatio="xMidYMax slice">${tiles}<g class="crew">${crew}</g><polygon class="barn" data-act="view" data-arg="handel" points="${SPOTS.gut.speicher.map((n) => n.join()).join(' ')}"><title>Speicher und Fracht</title></polygon></svg></div><p class="hint">${hint} Finger über die Felder ziehen.</p></div>
  <aside><h2>Pflanzung ${CITY[c].name}</h2>
  <div class="amount"><output>${dec(stockSum(y))}</output> Kisten am Tag</div>
  ${fieldNotes(g, p, c).map((q) => `<p class="${q.warn ? 'warn' : ''}">${q.text}</p>`).join('') || (n ? '<p>Alle Felder tragen voll.</p>' : '<p>Kaufe zuerst Land, indem du mit dem Finger über die Felder ziehst.</p>')}
  ${rep.fallow ? btn('plantall', `Alle ${rep.fallow} mit ${CROPS[fill].name} bepflanzen, ${gold(g, rep.fallow * SEED_COST)}`, { arg: fill, cls: 'big' }) : ''}
  <dl><dt>Land</dt><dd>${owned(g, p, c)} Parzellen, ${n} bepflanzt</dd><dt>Stimmung</dt><dd><span class="bar ${e.mood < 0.45 ? 'low' : ''}">${Array.from({ length: 10 }, (_, i) => `<i class="${i < Math.round(e.mood * 10) ? 'f' : ''}"></i>`).join('')}</span></dd></dl>
  <h3>Arbeiter: ${e.workers} <small>(${n} gebraucht)</small></h3><div class="row">${btn('workers', '-10', { arg: e.workers - 10, off: !e.workers })}${btn('workers', '-1', { arg: e.workers - 1, off: !e.workers })}${btn('workers', '+1', { arg: e.workers + 1 })}${btn('workers', '+10', { arg: e.workers + 10 })}</div>
  ${btn('workers', `Passend besetzen (${n})`, { arg: n, off: n === e.workers, cls: 'wide' })}<small>Entlassung kostet ${gold(g, SEVERANCE)} Abfindung je Kopf. Bis zu zwei Arbeiter je Feld steigern den Ertrag noch um höchstens 30 %.</small>
  <h3>Tageslohn: ${gold(g, e.wage)}</h3><div class="row">${btn('wage', '- 0,10', { arg: e.wage - 0.1 })}${btn('wage', '+ 0,10', { arg: e.wage + 0.1 })}</div><small>${dec(e.wage)} Goldmark, folgt dem Preisindex. Zusammen ${gold(g, e.wage * e.workers)} am Tag.</small>
  ${stockSum(stockAt(p, c)) >= 1 ? `<h3>Speicher</h3><p>${CROP_IDS.filter((k) => stockAt(p, c)[k] >= 1).map((k) => `${num(Math.floor(stockAt(p, c)[k]))} Kisten ${CROPS[k].name}`).join('<br>')}</p>${btn('view', 'Verschiffen', { arg: 'handel', cls: 'wide' })}` : ''}</aside>`;
}

export function tradeView(g: Game, p: Player, ui: UI): string {
  const c = p.city, s = stockAt(p, c), isM = !!CITY[c].market, have = Math.floor(s[ui.crop]);
  const rows = CROP_IDS.map((k) => `<tr data-act="crop" data-arg="${k}" class="${ui.crop === k ? 'on' : ''}"><td><i style="background:${CROPS[k].color}"></i>${CROPS[k].name}</td>${MARKETS.map((m) => `<td class="${m === c ? 'cur' : ''}">${gold(g, g.prices[m][k])}</td>`).join('')}<td>${num(Math.floor(s[k]))}</td><td class="tr">${spark(g.priceHist[k], 90, 26)}</td></tr>`).join('');
  const dests = MARKETS.filter((m) => m !== c), to = dests.includes(ui.to) ? ui.to : dests[0];
  const q = Math.min(ui.qty, isM ? 99999 : have);
  return `<section>${band('warehouse', 'Markt')}<table><thead><tr><th>Ware</th>${MARKETS.map((m) => `<th>${CITY[m].name}</th>`).join('')}<th>Lager</th><th class="tr">Verlauf</th></tr></thead><tbody>${rows}</tbody></table>
  <h3>Speicher und Fracht</h3>${[...MARKETS, ...PLANTATIONS].filter((x) => stockSum(p.stock[x]) >= 1).map((x) => `<p><b>${CITY[x].name}:</b> ${CROP_IDS.filter((k) => p.stock[x][k] >= 1).map((k) => `${num(Math.floor(p.stock[x][k]))} ${CROPS[k].name}`).join(', ')}</p>`).join('') || '<p class="mute">Deine Speicher sind leer.</p>'}
  ${p.shipments.map((x) => `<p>Auf See: ${num(x.qty)} ${CROPS[x.crop].name} nach ${CITY[x.to].name}, Ankunft ${fmtDate(x.arrive)}${x.insured ? ', versichert' : ''}</p>`).join('')}
  <h3>Termingeschäfte</h3>${p.contracts.map((k) => `<p>${num(k.qty)} Kisten ${CROPS[k.crop].name} bis ${fmtDate(k.due)} in ${CITY[k.city].name} zu ${gold(g, k.price)} je Kiste</p>`).join('') || '<p class="mute">Keine offenen Verträge.</p>'}</section>
  <aside><h2>${CROPS[ui.crop].name}</h2><div class="amount"><output>${num(q)}</output> Kisten</div>
  <input type="range" data-in="qty" min="0" max="${Math.max(have, isM ? 500 : 0)}" value="${q}"><div class="row">${[10, 100].map((d) => btn('qty', `+${d}`, { arg: q + d })).join('')}${btn('qty', 'Alles', { arg: have })}${btn('qty', '0', { arg: 0 })}</div>
  ${isM ? `${btn('sell', `Verkaufen für etwa ${gold(g, Math.min(q, have) * g.prices[c][ui.crop] * (1 - Math.min(0.45, Math.min(q, have) / 4500) / 2))}`, { cls: 'big', off: !q || !have })}${btn('buy', `Zukaufen für ${gold(g, q * g.prices[c][ui.crop] * 1.08)}`, { cls: 'wide', off: !q || q * g.prices[c][ui.crop] * 1.08 > cashGold(g, p) })}<small>Große Mengen drücken den Preis.</small>` : '<p class="mute">Verkauft wird nur in Hamburg, London und New York.</p>'}
  <h3>Verschiffen</h3><div class="row">${dests.map((m) => btn('to', CITY[m].name, { arg: m, cls: m === to ? 'on' : '' })).join('')}</div>
  <label><input type="checkbox" data-in="insured" ${ui.insured ? 'checked' : ''}> Ladung versichern</label>
  ${btn('ship', `Verschiffen für ${gold(g, shipQuote(c, to, ui.crop, Math.min(q, have), ui.insured))}`, { cls: 'wide', arg: to, off: !q || !have })}<small>${shipDays(c, to)} Tage auf See. Etwa jede dreißigste Ladung geht verloren.</small></aside>`;
}

export function bankView(g: Game, p: Player, ui: UI): string {
  if (!CITY[p.city].market) return lock(p.city, 'Keine Bank am Ort', 'Kredite, Devisen und Aktien gibt es in Hamburg, London und New York.');
  const lim = creditLimit(g, p), step = lim / 4, L = LINES[ui.line], cost = ui.shares * g.shares[ui.line];
  return `<section>${band('bank', 'Bank')}<div class="cards"><div><small>Teuerung im Monat</small><b>${pct(monthlyInflation(g))}</b></div><div><small>Kreditzins im Monat</small><b>${dec(interestRate(g) * 100)} %</b></div><div><small>1 Dollar kostet</small><b>${mark(dollarRate(g))}</b></div></div>
  <h3>Kredit</h3><p>Schulden ${mark(p.debt)}, Rahmen ${mark(lim)}</p><div class="row">${btn('borrow', `+ ${mark(step)}`, { arg: step, off: p.debt >= lim })}${btn('borrow', 'Rahmen ausschöpfen', { arg: lim, off: p.debt >= lim })}${btn('repay', 'Hälfte tilgen', { arg: p.debt / 2, off: p.debt < 1 })}${btn('repay', 'Alles tilgen', { arg: p.debt, off: p.debt < 1 })}</div>
  <h3>Devisen</h3><p>Dollar behalten ihren Wert, Mark nicht. Rechnungen werden automatisch auch aus Dollar bezahlt.</p><div class="row">${[0.25, 0.5, 1].map((f) => btn('usd', `${pct(f)} in Dollar`, { arg: f, off: p.mark < 1 })).join('')}${[0.5, 1].map((f) => btn('dm', `${pct(f)} zurück in Mark`, { arg: f, off: p.dollar < 1 })).join('')}</div></section>
  <aside><h2>Reederei-Aktien</h2>${LINES.map((l, i) => `<div class="mini line ${ui.line === i ? 'on' : ''}" data-act="line" data-arg="${i}"><div><b>${l.name}</b><br><small>${gold(g, g.shares[i])}, im Depot ${num(p.shares[i])}</small></div>${spark(g.shareHist[i], 90, 30)}</div>`).join('')}
  <div class="amount"><output>${num(ui.shares)}</output> Aktien</div><div class="row">${[10, 100, 500].map((d) => btn('shares', `+${d}`, { arg: ui.shares + d })).join('')}${btn('shares', '0', { arg: 0 })}</div>
  ${btn('trade', `${L.name} kaufen: ${gold(g, cost * 1.01)}`, { arg: 1, cls: 'big', off: !ui.shares || cost * 1.01 > cashGold(g, p) })}${btn('trade', `Verkaufen (${num(Math.min(ui.shares, p.shares[ui.line]))})`, { arg: -1, cls: 'wide', off: !ui.shares || !p.shares[ui.line] })}</aside>`;
}

export function auctionView(g: Game, p: Player): string {
  const today = canAttend(g, p), ac = CITY[p.city].academy;
  const feel = (h: number) => p.expertise === 0 ? 'Ohne Kunstkenntnis kannst du nichts dazu sagen.' : h > 0.7 ? 'Wirkt auf dich echt.' : h > 0.55 ? 'Eher echt.' : h > 0.42 ? 'Du bist unsicher.' : h > 0.28 ? 'Eher verdächtig.' : 'Sieht nach dem Zeisig aus.';
  return `<section>${band('hall', 'Auktionskalender')}<div class="lots">${g.auctions.filter((a) => !a.done).slice(0, 4).map((a) => `<article><img src="${art(a.pid)}" alt=""><div><h3>${PAINTINGS[a.pid].title}</h3><p>${PAINTINGS[a.pid].artist}, ${PAINTINGS[a.pid].year}</p><p>${stars(a.pid)}</p><p>${CITY[a.city].name}, ${fmtDate(a.day)}<br><small>Schätzwert ${gold(g, paintingValue(a.pid))}</small></p><p class="feel">${a.city === p.city ? feel(hunch(p, a)) : 'Zur Vorbesichtigung musst du in der Stadt sein.'}</p></div></article>`).join('')}</div></section>
  <aside><h2>${today ? 'Heute wird versteigert' : 'Auktionshaus'}</h2>${today ? btn('auction', 'Den Saal betreten', { cls: 'big' }) : '<p>Sei am Auktionstag in der Stadt, dann kannst du mitbieten.</p>'}
  <h3>Kunstkenntnis ${p.expertise} von 4</h3><p>Der Zeisig malt glänzende Fälschungen. Mit jedem Kurs erkennst du sie schon vor dem Bieten besser.</p>
  ${ac ? (p.expertise >= 4 ? '<p>Du hast ausgelernt.</p>' : btn('course', `Kurs belegen: ${COURSE_DAYS} Tage, ${gold(g, courseCost(p))}`, { cls: 'wide', off: courseCost(p) > cashGold(g, p) })) : '<small>Akademien gibt es in Paris, Wien und Florenz.</small>'}</aside>`;
}

export function artView(g: Game, p: Player): string {
  const au = !!CITY[p.city].auction;
  return `<section class="full"><h2>Deine Sammlung</h2>${p.pictures.length ? '' : '<p class="mute">Noch hängt hier nichts. Gemälde ersteigerst du in den Auktionshäusern.</p>'}<div class="lots">${p.pictures.map((x, k) => `<article class="${x.hung ? 'hung' : ''}"><img src="${art(x.pid)}" alt=""><div><h3>${PAINTINGS[x.pid].title}</h3><p>${PAINTINGS[x.pid].artist}</p><p>${stars(x.pid)}</p><p class="feel">${x.checked ? (x.genuine ? 'Original' : 'Fälschung') : 'Nicht geprüft'}${x.consigned !== undefined ? `, Verkauf bis ${fmtDate(x.consigned)}` : ''}</p>
  ${x.consigned === undefined ? `<div class="row">${!x.checked ? btn('appraise', `Gutachten ${gold(g, appraisalCost(x.pid))}`, { arg: k, off: !au }) : ''}${btn('hang', x.hung ? 'Abhängen' : 'Aufhängen', { arg: k })}${btn('consign', 'Einliefern', { arg: k, off: !au || (x.checked && !x.genuine) })}</div>` : ''}</div></article>`).join('')}</div>
  <h3>Gesuchte Meisterwerke</h3><div class="wall">${PAINTINGS.map((a, i) => {
    const o = g.players.find((q) => q.pictures.some((x) => x.pid === i && x.hung));
    return `<figure class="${o ? 'found' : ''}"><img src="${art(i)}" alt=""><figcaption>${a.title}<small>${o ? `<i style="background:${o.color}"></i>${esc(o.name)}` : stars(i)}</small></figcaption></figure>`;
  }).join('')}</div><small>Gutachten und Einlieferung sind nur in Städten mit Auktionshaus möglich.</small></section>`;
}

export function overView(g: Game, p: Player): string {
  const est = PLANTATIONS.filter((c) => owned(g, p, c)), days = Array.from({ length: 13 }, (_, i) => g.day - (12 - i) * 30).filter((d) => d >= 0);
  const usd = days.map((d) => dollarRate({ ...g, day: d })), stores = [...MARKETS, ...PLANTATIONS].filter((x) => stockSum(p.stock[x]) >= 1);
  return `<section><h2>Übersicht</h2><div class="cards"><div><small>Vermögen in Goldmark</small><b>${num(netWorth(g, p))}</b></div><div><small>Preise seit 1919</small><b>${dec(index(g))}-fach</b></div><div><small>Letzter Tag</small><b>${fmtDate(g.end)}</b></div></div>
  <h3>Pflanzungen</h3>${est.length ? `<table><thead><tr><th>Ort</th><th>Bepflanzt</th><th>Arbeiter</th><th>Tageslohn</th><th>Kisten am Tag</th><th>Lage</th></tr></thead><tbody>${est.map((c) => { const e = estate(p, c), r = fieldReport(g, p, c); return `<tr><td>${CITY[c].name}</td><td>${r.planted} von ${owned(g, p, c)}</td><td>${e.workers}</td><td>${gold(g, e.wage)}</td><td>${dec(stockSum(dailyYield(g, p, c)))}</td><td>${e.strike ? 'Streik' : r.young ? `Ernte ab ${fmtDate(r.first!)}` : e.mood < 0.45 ? 'unruhig' : 'ruhig'}</td></tr>`; }).join('')}</tbody></table>` : '<p class="mute">Du besitzt noch kein Land.</p>'}
  <div class="two"><div><h3>Warenlager und Fracht</h3>${stores.map((x) => `<p><b>${CITY[x].name}:</b> ${CROP_IDS.filter((k) => p.stock[x][k] >= 1).map((k) => `${num(Math.floor(p.stock[x][k]))} ${CROPS[k].name}`).join(', ')}</p>`).join('')}${p.shipments.map((x) => `<p>Auf See: ${num(x.qty)} ${CROPS[x.crop].name} nach ${CITY[x.to].name}, ${fmtDate(x.arrive)}</p>`).join('')}${stores.length || p.shipments.length ? '' : '<p class="mute">Alles leer.</p>'}
  <h3>Termingeschäfte</h3>${p.contracts.map((k) => `<p>${num(k.qty)} ${CROPS[k.crop].name} bis ${fmtDate(k.due)} in ${CITY[k.city].name}</p>`).join('') || '<p class="mute">Keine offenen Verträge.</p>'}</div>
  <div><h3>Dollarkurs</h3><p>Heute <b>${mark(dollarRate(g))}</b></p>${usd.length > 1 ? `${spark(usd, 280, 90)}<br><small>${fmtDate(days[0])} bis heute</small>` : '<p class="mute">Der Verlauf erscheint nach dem ersten Monat.</p>'}</div></div>
  ${g.news.length ? `<h3>Zuletzt gemeldet</h3>${g.news.slice(-3).reverse().map((n) => `<p>${fmtDate(n.day)}: ${esc(n.title === 'Kunstmarkt' ? n.text : n.title)}</p>`).join('')}` : ''}</section>
  <aside><h2>Die Erben</h2>${[...g.players].sort((a, b) => finalScore(g, b).total - finalScore(g, a).total).map((q) => { const s = finalScore(g, q); return `<div class="mini"><i style="background:${q.color}"></i><div><b>${esc(q.name)}</b><br><small>${whereabouts(g, q)}<br>Kunst ${s.art}, Vermögen ${s.wealth}</small></div><b>${s.art + s.wealth}</b></div>`; }).join('')}${btn('export', 'Spielstand sichern', { cls: 'wide' })}</aside>`;
}
