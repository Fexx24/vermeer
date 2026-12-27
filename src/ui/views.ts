import {
  CITIES, CITY, CROPS, CROP_IDS, LINES, MARKETS, PAINTINGS, PLANTATIONS, fmtDate, paintingValue, shipDays, travelCost, travelDays,
  type CropId,
} from '../engine/data';
import {
  COURSE_DAYS, GROW_DAYS, SEED_COST, SEVERANCE, W, appraisalCost, canAttend, cashGold, courseCost, creditLimit, dailyYield, dollarRate,
  estate, favour, finalScore, hunch, index, interestRate, monthlyInflation, netWorth, owned, parcelPrice, plantedCount, shipQuote,
  stockAt, stockSum, suitability, type Game, type Player,
} from '../engine/game';
import { LAND } from './worldmap';
import { art, dec, esc, gold, mark, num, pct, spark, stars } from './format';

export type View = 'karte' | 'pflanzung' | 'handel' | 'bank' | 'auktion' | 'sammlung' | 'buecher';
export type Tool = 'kauf' | 'verkauf' | 'brache' | CropId;
export interface UI {
  view: View; target: string | null; tool: Tool; days: number;
  crop: CropId; qty: number; to: string; insured: boolean; line: number; shares: number;
}
export const freshUI = (): UI => ({ view: 'karte', target: null, tool: 'kauf', days: 14, crop: 'kaffee', qty: 0, to: 'hamburg', insured: true, line: 0, shares: 10 });

const btn = (act: string, label: string, o: { arg?: string | number; cls?: string; off?: boolean } = {}) =>
  `<button data-act="${act}" ${o.arg !== undefined ? `data-arg="${o.arg}"` : ''} class="${o.cls ?? ''}" ${o.off ? 'disabled' : ''}>${label}</button>`;
// Europa liegt eng: einige Orte werden für die Fingerbedienung leicht verschoben.
const NUDGE: Record<string, [number, number]> = { london: [-16, -12], paris: [-14, 14], hamburg: [2, -14], wien: [12, -2], florenz: [2, 14], smyrna: [4, 6] };
const pos = (c: string) => ({ x: (CITY[c].lon + 130) * 3.4 + (NUDGE[c]?.[0] ?? 0), y: (68 - CITY[c].lat) * 6 + (NUDGE[c]?.[1] ?? 0) });
const LEFT = new Set(['newyork', 'london', 'paris', 'accra', 'batavia', 'madras']);

export const NAV: { id: View; icon: string; name: string }[] = [
  { id: 'karte', icon: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15', name: 'Reisen' },
  { id: 'pflanzung', icon: 'M12 21V10M12 13c-5 0-7-3-7-7 5 0 7 3 7 7zM12 10c0-4 3-6 7-6 0 4-3 7-7 7M5 21h14', name: 'Pflanzung' },
  { id: 'handel', icon: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9', name: 'Handel' },
  { id: 'bank', icon: 'M3 9l9-5 9 5zM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18', name: 'Bank' },
  { id: 'auktion', icon: 'M13 4l6 6M10 7l6 6M14.5 5.5l-6 6 3 3 6-6M10 13l-7 7M13 21h8', name: 'Auktion' },
  { id: 'sammlung', icon: 'M3 4h18v16H3zM6 7h12v10H6zM8 15l3-4 2 2 2-3 2 5', name: 'Sammlung' },
  { id: 'buecher', icon: 'M5 3h12a2 2 0 012 2v16H7a2 2 0 01-2-2zM9 8h6M9 12h6M9 16h4', name: 'Bücher' },
];

export function shell(g: Game, p: Player, ui: UI, body: string): string {
  return `<header><div class="who"><i style="background:${p.color}"></i><b>${esc(p.name)}</b><span>${CITY[p.city].name}</span></div>
  <div class="date">${fmtDate(g.day)}</div>
  <div class="cash"><span><small>Kasse</small>${mark(p.mark)}</span><span><small>Dollar</small>${num(p.dollar)} $</span>${p.debt > 0.5 ? `<span class="bad"><small>Schulden</small>${mark(p.debt)}</span>` : ''}<span><small>Gunst</small>${favour(p)}</span></div>
  ${btn('menu', '☰', { cls: 'ghost sq' })}</header>
  <nav>${NAV.map((n) => `<button data-act="view" data-arg="${n.id}" class="${ui.view === n.id ? 'on' : ''} ${n.id === 'auktion' && canAttend(g, p) ? 'alert' : ''}"><svg viewBox="0 0 24 24"><path d="${n.icon}"/></svg>${n.name}</button>`).join('')}</nav>
  <main class="v-${ui.view}">${body}</main>`;
}

export function mapView(g: Game, p: Player, ui: UI): string {
  const t = ui.target && ui.target !== p.city ? CITY[ui.target] : null, here = pos(p.city);
  const next = new Set(g.auctions.filter((a) => !a.done).slice(0, 3).map((a) => a.city));
  const pins = CITIES.map((c) => {
    const q = pos(c.id), l = LEFT.has(c.id), mine = p.estates[c.id] && owned(g, p, c.id) > 0;
    return `<g data-act="target" data-arg="${c.id}" class="pin ${c.crops ? 'farm' : 'town'} ${c.id === p.city ? 'here' : ''} ${ui.target === c.id ? 'sel' : ''}">
      <circle cx="${q.x}" cy="${q.y}" r="26" fill="transparent"/>${c.crops ? `<rect x="${q.x - 6}" y="${q.y - 6}" width="12" height="12" transform="rotate(45 ${q.x} ${q.y})"/>` : `<circle class="dot" cx="${q.x}" cy="${q.y}" r="7"/>`}
      ${mine ? `<circle cx="${q.x}" cy="${q.y}" r="12" fill="none" stroke="${p.color}" stroke-width="3"/>` : ''}${next.has(c.id) ? `<text class="mk" x="${q.x + (l ? 13 : -13)}" y="${q.y - 9}" text-anchor="middle">◆</text>` : ''}
      <text x="${q.x + (l ? -13 : 13)}" y="${q.y + 5}" text-anchor="${l ? 'end' : 'start'}">${c.name}</text></g>`;
  }).join('');
  const line = t ? `<path class="route" d="${route(p.city, t.id)}"/>` : '';
  const info = (c: string) => {
    const x = CITY[c], f = [x.market && 'Warenbörse und Bank', x.auction && 'Auktionshaus', x.academy && 'Kunstakademie'].filter(Boolean);
    if (x.crops) f.push('Anbau: ' + Object.entries(x.crops).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${CROPS[k as CropId].name} ${'●'.repeat(Math.max(1, Math.round(v * 3)))}`).join(', '));
    const s = stockSum(p.stock[c]); if (s >= 1) f.push(`Dein Speicher: ${num(s)} Kisten`);
    if (owned(g, p, c in g.land ? c : PLANTATIONS[0]) && x.crops) f.push(`Dein Land: ${owned(g, p, c)} Parzellen`);
    return f.map((y) => `<li>${y}</li>`).join('');
  };
  const c = t ?? CITY[p.city];
  const auc = g.auctions.filter((a) => !a.done).slice(0, 3);
  return `<div class="map"><svg viewBox="62 40 752 600" preserveAspectRatio="xMidYMid meet"><path class="land" d="${LAND}"/>${line}${pins}<circle id="ship" r="8" cx="${here.x}" cy="${here.y}"/></svg></div>
  <aside><h2>${c.name}</h2><ul class="facts">${info(c.id)}</ul>
  ${t ? `<p>${travelDays(p.city, t.id)} Tage unterwegs, Ankunft ${fmtDate(g.day + travelDays(p.city, t.id))}<br>Fahrpreis ${gold(g, travelCost(p.city, t.id))}${travelCost(p.city, t.id) > cashGold(g, p) ? ' (wird angeschrieben)' : ''}</p>${btn('travel', `Nach ${t.name} reisen`, { arg: t.id, cls: 'big' })}`
      : `<p>Du bist hier. Tippe auf einen Ort, um zu reisen, oder bleib eine Weile.</p><div class="row">${[1, 7, 14, 30].map((d) => btn('stay', `${d} ${d === 1 ? 'Tag' : 'Tage'}`, { arg: d })).join('')}</div>`}
  <h3>Nächste Auktionen</h3>${auc.map((a) => `<div class="mini"><img src="${art(a.pid)}" alt=""><div><b>${CITY[a.city].name}</b>, ${fmtDate(a.day)}<br><small>${PAINTINGS[a.pid].title}</small></div>${a.city === p.city && a.day > g.day ? btn('stay', 'Warten', { arg: a.day - g.day }) : ''}</div>`).join('')}</aside>`;
}
export function route(a: string, b: string): string {
  const p = pos(a), q = pos(b), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2 - Math.abs(p.x - q.x) * 0.14;
  return `M${p.x} ${p.y}Q${mx} ${my} ${q.x} ${q.y}`;
}

const lock = (title: string, text: string) => `<section class="lock"><h2>${title}</h2><p>${text}</p>${btn('view', 'Zur Karte', { arg: 'karte' })}</section>`;

export function farmView(g: Game, p: Player, ui: UI): string {
  const c = p.city;
  if (!CITY[c].crops) {
    const list = PLANTATIONS.filter((x) => owned(g, p, x));
    return lock('Keine Pflanzung an diesem Ort', list.length ? 'Um etwas zu ändern, musst du vor Ort sein. Deine Pflanzungen: ' + list.map((x) => CITY[x].name).join(', ') + '.' : 'Land bekommst du an den Orten mit einer Raute auf der Karte.');
  }
  const me = g.players.indexOf(p), e = estate(p, c), n = plantedCount(g, p, c), y = dailyYield(g, p, c), tl = ui.tool;
  const isCrop = tl in CROPS;
  const tiles = g.land[c].map((t, i) => {
    const ripe = t.crop ? Math.min(1, (g.day - t.planted) / GROW_DAYS) : 0;
    const st = t.water ? '' : `--m:${t.moist.toFixed(2)};--s:${t.soil.toFixed(2)};${t.owner >= 0 ? `--o:${g.players[t.owner].color};` : ''}${t.crop ? `--c:${CROPS[t.crop].color};--r:${ripe.toFixed(2)};` : ''}`;
    const score = isCrop && !t.water && (t.owner === me || t.owner < 0) ? Math.round(suitability(c, t, tl as CropId) * 100) : null;
    return `<div class="tile ${t.water ? 'water' : ''} ${t.owner >= 0 ? 'own' : ''} ${t.owner === me ? 'mine' : ''}" data-tile="${i}" style="${st}">${t.crop ? `<b class="crop ${t.crop} ${ripe < 1 ? 'young' : ''}"></b>` : ''}${score !== null ? `<span>${score}</span>` : ''}</div>`;
  }).join('');
  const T = (id: Tool, label: string) => btn('tool', label, { arg: id, cls: tl === id ? 'on' : '' });
  const hint = tl === 'kauf' ? `Parzelle: ${gold(g, parcelPrice(g, c))}.` : tl === 'verkauf' ? `Erlös je Parzelle: ${gold(g, parcelPrice(g, c) * 0.7)}.`
    : tl === 'brache' ? 'Brachland erholt sich vom Anbau.' : `Saatgut je Parzelle: ${gold(g, SEED_COST)}. Die Zahlen zeigen die Eignung in Prozent.`;
  return `<div class="farm"><div class="tools">${T('kauf', 'Land kaufen')}${Object.keys(CITY[c].crops!).map((k) => T(k as CropId, `<i style="background:${CROPS[k as CropId].color}"></i>${CROPS[k as CropId].name}`)).join('')}${T('brache', 'Brache')}${T('verkauf', 'Verkaufen')}</div>
  <div class="grid" style="--w:${W}">${tiles}</div><p class="hint">${hint} Zum schnellen Bearbeiten mit dem Finger über die Felder ziehen.</p></div>
  <aside><h2>Pflanzung ${CITY[c].name}</h2>${e.strike ? '<p class="warn">Streik! Erhöhe den Lohn um mindestens 0,20.</p>' : ''}
  <dl><dt>Land</dt><dd>${owned(g, p, c)} Parzellen, ${n} bepflanzt</dd><dt>Ertrag</dt><dd>${dec(stockSum(y))} Kisten am Tag</dd><dt>Stimmung</dt><dd><meter min="0" max="1" low=".4" high=".6" optimum="1" value="${e.mood}"></meter></dd></dl>
  <h3>Arbeiter: ${e.workers} <small>(${n} gebraucht)</small></h3><div class="row">${btn('workers', '−10', { arg: e.workers - 10, off: !e.workers })}${btn('workers', '−1', { arg: e.workers - 1, off: !e.workers })}${btn('workers', '+1', { arg: e.workers + 1 })}${btn('workers', '+10', { arg: e.workers + 10 })}</div>
  ${btn('workers', `Passend besetzen (${n})`, { arg: n, off: n === e.workers, cls: 'wide' })}<small>Entlassung kostet ${gold(g, SEVERANCE)} Abfindung je Kopf.</small>
  <h3>Tageslohn: ${gold(g, e.wage)}</h3><div class="row">${btn('wage', '− 0,10', { arg: e.wage - 0.1 })}${btn('wage', '+ 0,10', { arg: e.wage + 0.1 })}</div><small>${dec(e.wage)} Goldmark, folgt dem Preisindex. Zusammen ${gold(g, e.wage * e.workers)} am Tag.</small>
  ${stockSum(stockAt(p, c)) >= 1 ? `<h3>Speicher</h3><p>${CROP_IDS.filter((k) => stockAt(p, c)[k] >= 1).map((k) => `${num(Math.floor(stockAt(p, c)[k]))} Kisten ${CROPS[k].name}`).join('<br>')}</p>${btn('view', 'Verschiffen', { arg: 'handel', cls: 'wide' })}` : ''}</aside>`;
}

export function tradeView(g: Game, p: Player, ui: UI): string {
  const c = p.city, s = stockAt(p, c), isM = !!CITY[c].market, have = Math.floor(s[ui.crop]);
  const rows = CROP_IDS.map((k) => `<tr data-act="crop" data-arg="${k}" class="${ui.crop === k ? 'on' : ''}"><td><i style="background:${CROPS[k].color}"></i>${CROPS[k].name}</td>${MARKETS.map((m) => `<td class="${m === c ? 'cur' : ''}">${gold(g, g.prices[m][k])}</td>`).join('')}<td>${num(Math.floor(s[k]))}</td><td>${spark(g.priceHist[k], 90, 26)}</td></tr>`).join('');
  const dests = MARKETS.filter((m) => m !== c), to = dests.includes(ui.to) ? ui.to : dests[0];
  const q = Math.min(ui.qty, isM ? 99999 : have);
  return `<section><h2>Warenbörse</h2><table><thead><tr><th>Ware</th>${MARKETS.map((m) => `<th>${CITY[m].name}</th>`).join('')}<th>Hier gelagert</th><th>Verlauf</th></tr></thead><tbody>${rows}</tbody></table>
  <h3>Speicher und Fracht</h3>${[...MARKETS, ...PLANTATIONS].filter((x) => stockSum(p.stock[x]) >= 1).map((x) => `<p><b>${CITY[x].name}:</b> ${CROP_IDS.filter((k) => p.stock[x][k] >= 1).map((k) => `${num(Math.floor(p.stock[x][k]))} ${CROPS[k].name}`).join(', ')}</p>`).join('') || '<p class="mute">Deine Speicher sind leer.</p>'}
  ${p.shipments.map((x) => `<p>⚓ ${num(x.qty)} ${CROPS[x.crop].name} nach ${CITY[x.to].name}, Ankunft ${fmtDate(x.arrive)}${x.insured ? ', versichert' : ''}</p>`).join('')}
  <h3>Termingeschäfte</h3>${p.contracts.map((k) => `<p>${num(k.qty)} Kisten ${CROPS[k.crop].name} bis ${fmtDate(k.due)} in ${CITY[k.city].name} zu ${gold(g, k.price)} je Kiste</p>`).join('') || '<p class="mute">Keine offenen Verträge.</p>'}</section>
  <aside><h2>${CROPS[ui.crop].name}</h2><div class="amount"><output>${num(q)}</output> Kisten</div>
  <input type="range" data-in="qty" min="0" max="${Math.max(have, isM ? 500 : 0)}" value="${q}"><div class="row">${[10, 100].map((d) => btn('qty', `+${d}`, { arg: q + d })).join('')}${btn('qty', 'Alles', { arg: have })}${btn('qty', '0', { arg: 0 })}</div>
  ${isM ? `${btn('sell', `Verkaufen für etwa ${gold(g, Math.min(q, have) * g.prices[c][ui.crop] * (1 - Math.min(0.45, Math.min(q, have) / 4500) / 2))}`, { cls: 'big', off: !q || !have })}${btn('buy', `Zukaufen für ${gold(g, q * g.prices[c][ui.crop] * 1.08)}`, { cls: 'wide', off: !q || q * g.prices[c][ui.crop] * 1.08 > cashGold(g, p) })}<small>Große Mengen drücken den Preis.</small>` : '<p class="mute">Verkauft wird nur in Hamburg, London und New York.</p>'}
  <h3>Verschiffen</h3><div class="row">${dests.map((m) => btn('to', CITY[m].name, { arg: m, cls: m === to ? 'on' : '' })).join('')}</div>
  <label><input type="checkbox" data-in="insured" ${ui.insured ? 'checked' : ''}> Ladung versichern</label>
  ${btn('ship', `Verschiffen für ${gold(g, shipQuote(c, to, ui.crop, Math.min(q, have), ui.insured))}`, { cls: 'wide', arg: to, off: !q || !have })}<small>${shipDays(c, to)} Tage auf See. Etwa jede dreißigste Ladung geht verloren.</small></aside>`;
}

export function bankView(g: Game, p: Player, ui: UI): string {
  if (!CITY[p.city].market) return lock('Keine Bank am Ort', 'Kredite, Devisen und Aktien gibt es in Hamburg, London und New York.');
  const lim = creditLimit(g, p), step = lim / 4, L = LINES[ui.line], cost = ui.shares * g.shares[ui.line];
  return `<section><h2>Bank</h2><div class="cards"><div><small>Teuerung im Monat</small><b>${pct(monthlyInflation(g))}</b></div><div><small>Kreditzins im Monat</small><b>${dec(interestRate(g) * 100)} %</b></div><div><small>1 Dollar kostet</small><b>${mark(dollarRate(g))}</b></div></div>
  <h3>Kredit</h3><p>Schulden ${mark(p.debt)}, Rahmen ${mark(lim)}</p><div class="row">${btn('borrow', `+ ${mark(step)}`, { arg: step, off: p.debt >= lim })}${btn('borrow', 'Rahmen ausschöpfen', { arg: lim, off: p.debt >= lim })}${btn('repay', 'Hälfte tilgen', { arg: p.debt / 2, off: p.debt < 1 })}${btn('repay', 'Alles tilgen', { arg: p.debt, off: p.debt < 1 })}</div>
  <h3>Devisen</h3><p>Dollar behalten ihren Wert, Mark nicht. Rechnungen werden automatisch auch aus Dollar bezahlt.</p><div class="row">${[0.25, 0.5, 1].map((f) => btn('usd', `${pct(f)} der Mark in Dollar`, { arg: f, off: p.mark < 1 })).join('')}${[0.5, 1].map((f) => btn('dm', `${pct(f)} der Dollar in Mark`, { arg: f, off: p.dollar < 1 })).join('')}</div></section>
  <aside><h2>Reederei-Aktien</h2>${LINES.map((l, i) => `<div class="mini line ${ui.line === i ? 'on' : ''}" data-act="line" data-arg="${i}"><div><b>${l.name}</b><br><small>${gold(g, g.shares[i])}, im Depot ${num(p.shares[i])}</small></div>${spark(g.shareHist[i], 90, 30)}</div>`).join('')}
  <div class="amount"><output>${num(ui.shares)}</output> Aktien</div><div class="row">${[10, 100, 500].map((d) => btn('shares', `+${d}`, { arg: ui.shares + d })).join('')}${btn('shares', '0', { arg: 0 })}</div>
  ${btn('trade', `${L.name} kaufen: ${gold(g, cost * 1.01)}`, { arg: 1, cls: 'big', off: !ui.shares || cost * 1.01 > cashGold(g, p) })}${btn('trade', `Verkaufen (${num(Math.min(ui.shares, p.shares[ui.line]))})`, { arg: -1, cls: 'wide', off: !ui.shares || !p.shares[ui.line] })}</aside>`;
}

export function auctionView(g: Game, p: Player): string {
  const today = canAttend(g, p), ac = CITY[p.city].academy;
  const feel = (h: number) => p.expertise === 0 ? 'Ohne Kunstkenntnis kannst du nichts dazu sagen.' : h > 0.7 ? 'Wirkt auf dich echt.' : h > 0.55 ? 'Eher echt.' : h > 0.42 ? 'Du bist unsicher.' : h > 0.28 ? 'Eher verdächtig.' : 'Sieht nach dem Zeisig aus.';
  return `<section><h2>Auktionskalender</h2><div class="lots">${g.auctions.filter((a) => !a.done).slice(0, 4).map((a) => `<article><img src="${art(a.pid)}" alt=""><div><h3>${PAINTINGS[a.pid].title}</h3><p>${PAINTINGS[a.pid].artist}, ${PAINTINGS[a.pid].year}</p><p class="st">${stars(a.pid)}</p><p>${CITY[a.city].name}, ${fmtDate(a.day)}<br><small>Schätzwert ${gold(g, paintingValue(a.pid))}</small></p><p class="feel">${a.city === p.city ? feel(hunch(p, a)) : 'Zur Vorbesichtigung musst du in der Stadt sein.'}</p></div></article>`).join('')}</div></section>
  <aside><h2>${today ? 'Heute wird versteigert' : 'Auktionshaus'}</h2>${today ? btn('auction', 'Den Saal betreten', { cls: 'big' }) : '<p>Sei am Auktionstag in der Stadt, dann kannst du mitbieten.</p>'}
  <h3>Kunstkenntnis ${p.expertise} von 4</h3><p>Der Zeisig malt glänzende Fälschungen. Mit jedem Kurs erkennst du sie schon vor dem Bieten besser.</p>
  ${ac ? (p.expertise >= 4 ? '<p>Du hast ausgelernt.</p>' : btn('course', `Kurs belegen: ${COURSE_DAYS} Tage, ${gold(g, courseCost(p))}`, { cls: 'wide', off: courseCost(p) > cashGold(g, p) })) : '<small>Akademien gibt es in Paris, Wien und Florenz.</small>'}</aside>`;
}

export function artView(g: Game, p: Player): string {
  const au = !!CITY[p.city].auction;
  return `<section class="full"><h2>Deine Sammlung</h2>${p.pictures.length ? '' : '<p class="mute">Noch hängt hier nichts. Gemälde ersteigerst du in den Auktionshäusern.</p>'}<div class="lots">${p.pictures.map((x, k) => `<article class="${x.hung ? 'hung' : ''}"><img src="${art(x.pid)}" alt=""><div><h3>${PAINTINGS[x.pid].title}</h3><p>${PAINTINGS[x.pid].artist}</p><p class="st">${stars(x.pid)}</p><p class="feel">${x.checked ? (x.genuine ? '✓ Original' : '✗ Fälschung') : 'Nicht geprüft'}${x.consigned !== undefined ? `, Verkauf bis ${fmtDate(x.consigned)}` : ''}</p>
  ${x.consigned === undefined ? `<div class="row">${!x.checked ? btn('appraise', `Gutachten ${gold(g, appraisalCost(x.pid))}`, { arg: k, off: !au }) : ''}${btn('hang', x.hung ? 'Abhängen' : 'Aufhängen', { arg: k })}${btn('consign', 'Einliefern', { arg: k, off: !au || (x.checked && !x.genuine) })}</div>` : ''}</div></article>`).join('')}</div>
  <h3>Gesuchte Meisterwerke</h3><div class="wall">${PAINTINGS.map((a, i) => {
    const o = g.players.find((q) => q.pictures.some((x) => x.pid === i && x.hung));
    return `<figure class="${o ? 'found' : ''}"><img src="${art(i)}" alt="" loading="lazy"><figcaption>${a.title}<small>${o ? `<i style="background:${o.color}"></i>${esc(o.name)}` : stars(i)}</small></figcaption></figure>`;
  }).join('')}</div><small>Gutachten und Einlieferung sind nur in Städten mit Auktionshaus möglich.</small></section>`;
}

export function booksView(g: Game, p: Player): string {
  const est = PLANTATIONS.filter((c) => owned(g, p, c));
  return `<section><h2>Bücher</h2><div class="cards"><div><small>Vermögen in Goldmark</small><b>${num(netWorth(g, p))}</b></div><div><small>Preisindex</small><b>${dec(index(g))}</b></div><div><small>Letzter Tag</small><b>${fmtDate(g.end)}</b></div></div>
  <h3>Pflanzungen</h3>${est.length ? `<table><thead><tr><th>Ort</th><th>Bepflanzt</th><th>Arbeiter</th><th>Kisten am Tag</th><th>Speicher</th><th>Lage</th></tr></thead><tbody>${est.map((c) => { const e = estate(p, c); return `<tr><td>${CITY[c].name}</td><td>${plantedCount(g, p, c)}</td><td>${e.workers}</td><td>${dec(stockSum(dailyYield(g, p, c)))}</td><td>${num(stockSum(p.stock[c]))}</td><td>${e.strike ? 'Streik' : e.mood < 0.45 ? 'unruhig' : 'ruhig'}</td></tr>`; }).join('')}</tbody></table>` : '<p class="mute">Du besitzt noch kein Land.</p>'}
  <h3>Schlagzeilen</h3>${g.news.slice(-8).reverse().map((n) => `<p><b>${fmtDate(n.day)}: ${n.title}</b><br>${esc(n.text)}</p>`).join('') || '<p class="mute">Noch keine.</p>'}</section>
  <aside><h2>Die Erben</h2>${[...g.players].sort((a, b) => finalScore(g, b).total - finalScore(g, a).total).map((q) => { const s = finalScore(g, q); return `<div class="mini"><i style="background:${q.color}"></i><div><b>${esc(q.name)}</b><br><small>Kunst ${s.art}, Vermögen ${s.wealth}</small></div><b>${s.art + s.wealth}</b></div>${spark(q.history, 250, 40)}`; }).join('')}</aside>`;
}
