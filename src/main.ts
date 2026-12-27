import '@fontsource/old-standard-tt/latin-400.css';
import '@fontsource/old-standard-tt/latin-700.css';
import '@fontsource/special-elite/latin-400.css';
import './style.css';
import { CITY, CROPS, END_DAYS, PAINTINGS, fmtDate, type CropId } from './engine/data';
import * as E from './engine/game';
import { autoStep, bid, isHumanTurn, nextPrice, openAuction, pass, settle, type Auction } from './engine/auction';
import { advance } from './engine/loop';
import { art, esc, gold, stars } from './ui/format';
import * as V from './ui/views';
import { paintFarm, pic, SPRITES } from './ui/scenery';
import * as S from './ui/sound';
import * as M from './ui/music';

const app = document.getElementById('app')!;
const SAVE = 'kontor-leinwand-1';
const SCENES = [...['desk', 'hotel', ...Object.keys(CITY).map((c) => `ort_${c}`), 'europe', 'ship', 'train', 'warehouse', 'bank', 'hall', 'gallery', 'world', 'wood', 'paper'].map((n) => `./img/${n}.jpg`), './img/frame.webp', ...SPRITES.map(pic), './img/p_arbeiter.webp', ...Object.keys(CROPS).map((k) => `./img/i_${k}.webp`), ...M.SOUND_FILES];
let g: E.Game | null = null, cur = -1, ui = V.freshUI(), modal = '', auction: Auction | null = null, busy = false;
let setup = { names: ['Spieler 1'], ais: 2, length: 'mittel' };
const me = () => g!.players[cur];

const load = (): E.Game | null => {
  try { const x = JSON.parse(localStorage.getItem(SAVE) ?? 'null'); return x?.v === 1 ? x : null; } catch { return null; }
};
const save = () => { try { if (g) localStorage.setItem(SAVE, JSON.stringify(g)); } catch { /* Speicher voll oder gesperrt */ } };
const box = (inner: string, cls = '') => `<div class="veil"><div class="modal ${cls}">${inner}</div></div>`;

function render() {
  const keep = app.querySelector('aside')?.scrollTop ?? 0, keepS = app.querySelector('main>section')?.scrollTop ?? 0;
  if (!g) app.innerHTML = title() + modal;
  else if (g.over) app.innerHTML = ending();
  else {
    const p = me(), v = ui.view;
    const body = v === 'ort' ? V.placeView(g, p) : v === 'hotel' ? V.hotelView(g, p, ui) : v === 'karte' ? V.mapView(g, p, ui) : v === 'pflanzung' ? V.farmView(g, p, ui) : v === 'handel' ? V.tradeView(g, p, ui)
      : v === 'bank' ? V.bankView(g, p, ui) : v === 'auktion' ? V.auctionView(g, p) : v === 'sammlung' ? V.artView(g, p) : V.overView(g, p);
    app.innerHTML = V.shell(g, p, ui, body) + (auction ? hall() : modal || inbox());
  }
  const a = app.querySelector('aside'), s = app.querySelector('main>section');
  if (a) a.scrollTop = keep; if (s) s.scrollTop = keepS;
  const f = app.querySelector<HTMLCanvasElement>('#farm'); if (f && g) paintFarm(f, g, me().city);
  M.music(auction ? 'saal' : !g || g.over ? 'stadt' : ui.view === 'hotel' ? 'hotel' : V.isTropic(me().city) ? 'tropen' : 'stadt');
  teletype();
}

// Meldungen laufen wie am Fernschreiber ein; ein Tipp zeigt alles sofort.
let typed = '', typing = 0;
function teletype() {
  clearInterval(typing);
  const el = app.querySelector<HTMLElement>('.tele'); if (!el) { typed = ''; return; }
  const full = el.textContent!; if (full === typed) return;
  typed = full; if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.style.minHeight = `${el.offsetHeight}px`; let n = 0; el.textContent = '';
  typing = window.setInterval(() => {
    n += 2; el.textContent = full.slice(0, n); if (n % 4 === 0) S.tick();
    if (n >= full.length) clearInterval(typing);
  }, 24);
}

// ---- Dialoge ----
function inbox(): string {
  const m = me().inbox[0];
  if (m) return box(`<small>${fmtDate(m.day)}</small><h2>${m.title}</h2><p class="tele">${esc(m.text)}</p><button data-act="read" class="big">Weiter</button>`, m.tone);
  const o = g!.offer;
  if (o && o.to === cur) {
    const k = o.contract, now = g!.prices[k.city][k.crop];
    return box(`<small>Telegramm</small><h2>Termingeschäft</h2><p>Gesucht: <b>${k.qty} Kisten ${CROPS[k.crop].name}</b>, lieferbar bis ${fmtDate(k.due)} in ${CITY[k.city].name}.</p><p>Geboten werden ${gold(g!, k.price)} je Kiste, heute kostet sie dort ${gold(g!, now)}. Der Preis folgt der Teuerung. Fehlende Ware kostet die Hälfte ihres Werts als Strafe.</p><div class="row"><button data-act="offer" data-arg="0">Ablehnen</button><button data-act="offer" data-arg="1" class="big">Annehmen</button></div>`);
  }
  return '';
}
function hall(): string {
  const a = auction!, P = PAINTINGS[a.lot.pid], b = a.bidders[a.turn], human = isHumanTurn(g!, a), next = nextPrice(a);
  const can = human && next <= E.cashGold(g!, g!.players[b.player]);
  return box(`<div class="canvas"><img class="framed" src="${art(a.lot.pid)}" alt=""></div><div><small>Auktionshaus ${CITY[a.lot.city].name}</small><h2>${P.title}</h2><p>${P.artist}, ${P.year} ${stars(a.lot.pid)}</p>
  <div class="price">${a.leader < 0 ? 'Ausruf' : 'Gebot'} <b>${gold(g!, a.price)}</b>${a.leader >= 0 ? `<small>${esc(a.bidders[a.leader].name)}</small>` : ''}</div>
  <ul class="bidders">${a.bidders.map((x, i) => `<li class="${x.out ? 'out' : ''} ${i === a.turn && !a.done ? 'on' : ''} ${i === a.leader ? 'lead' : ''}">${esc(x.name)}</li>`).join('')}</ul>
  ${a.done ? `<p><b>${esc(modal)}</b></p><button data-act="hallend" class="big">Saal verlassen</button>` : human ? `<p>${esc(b.name)}, du bist dran.</p><div class="row"><button data-act="pass">Aussteigen</button><button data-act="bid" class="big" ${can ? '' : 'disabled'}>${gold(g!, next)} bieten</button></div>` : `<p class="mute">${esc(b.name)} überlegt ...</p>`}</div>`, 'hall');
}
function title(): string {
  const old = load();
  return `<div class="title"><div class="poster"><h1>Kontor<br>&amp; Leinwand</h1><p>Hamburg 1919. Die Kunstsammlung der Reederin Falkenried ist in alle Welt verstreut, und ein Fälscher namens Zeisig verdient daran. Wer die Originale zurückbringt, erbt die Reederei.</p>${old ? `<button data-act="resume" class="big">Fortsetzen (${fmtDate(old.day)})</button>` : ''}<button data-act="import" class="${old ? 'wide' : 'wide'}">Spielstand laden</button></div>
  <form class="setup"><h2>Neues Spiel</h2>${setup.names.map((n, i) => `<label><i style="background:${E.COLORS[i]}"></i><input data-name="${i}" value="${esc(n)}" maxlength="16" aria-label="Name ${i + 1}">${setup.names.length > 1 ? `<button type="button" data-act="rmname" data-arg="${i}" class="sq" aria-label="Entfernen">X</button>` : ''}</label>`).join('')}
  ${setup.names.length < 4 ? '<button type="button" data-act="addname" class="wide">Mitspieler hinzufügen</button>' : ''}
  <h3>Computergegner</h3><div class="row">${[0, 1, 2, 3].filter((n) => n + setup.names.length <= 4).map((n) => `<button type="button" data-act="ais" data-arg="${n}" class="${setup.ais === n ? 'on' : ''}">${n}</button>`).join('')}</div>
  <h3>Dauer</h3>${Object.entries(END_DAYS).map(([k, v]) => `<button type="button" data-act="len" data-arg="${k}" class="wide ${setup.length === k ? 'on' : ''}">${v.label}</button>`).join('')}
  <button type="button" data-act="start" class="big">Spiel beginnen</button></form></div>`;
}
function ending(): string {
  const r = [...g!.players].map((p) => ({ p, s: E.finalScore(g!, p) })).sort((a, b) => b.s.total - a.s.total);
  return `<div class="title end"><div class="poster"><h1>Das Testament</h1><p>Die Konsulin hat entschieden: <b>${esc(r[0].p.name)}</b> übernimmt die Reederei Falkenried.</p><button data-act="quit" class="big">Zum Anfang</button></div><div class="setup"><table><thead><tr><th>Erbe</th><th>Kunst</th><th>Vermögen</th><th>Fälschungen</th><th>Skandale</th><th>Summe</th></tr></thead><tbody>${r.map(({ p, s }) => `<tr><td><i style="background:${p.color}"></i>${esc(p.name)}</td><td>${s.art}</td><td>${s.wealth}</td><td>${s.fakes}</td><td>${s.shame}</td><td><b>${s.total}</b></td></tr>`).join('')}</tbody></table></div></div>`;
}

// ---- Ablauf ----
function next() {
  const before = cur;
  cur = advance(g!); save(); ui = { ...V.freshUI(), qty: 0 };
  modal = cur >= 0 && cur !== before && g!.players.filter((p) => !p.ai).length > 1
    ? box(`<h2>${esc(me().name)} ist am Zug</h2><p>${fmtDate(g!.day)}, ${CITY[me().city].name}</p><button data-act="close" class="big">Bereit</button>`) : '';
  render();
}
function begin(x: E.Game) { g = x; cur = -1; next(); }
const RAIL = [new Set(['hamburg', 'paris', 'wien', 'florenz', 'smyrna']), new Set(['newyork', 'neworleans'])];
function sail(to: string) {
  const p = me(), from = p.city, d0 = g!.day; if (!E.travel(g!, p, to)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { next(); return; }
  const sea = !RAIL.some((r) => r.has(from) && r.has(to));
  if (sea) S.horn(); else S.chuff();
  film(sea ? 'ship' : 'train', `${CITY[from].name} nach ${CITY[to].name}`, sea ? 'Auf See' : 'Im Zug', d0, p.free - d0, 3200);
}
function lodge(days: number) {
  const p = me(), d0 = g!.day; E.stay(g!, p, days); S.bell();
  if (days < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) { next(); return; }
  film('hotel', `Aufenthalt in ${CITY[p.city].name}`, 'Im Hotel', d0, days, 1700);
}
/** Zeigt die Szene, während das Datum weiterläuft; ein Tipp überspringt sie. */
function film(img: string, head: string, where: string, d0: number, days: number, ms: number) {
  const t0 = performance.now(); busy = true;
  app.insertAdjacentHTML('beforeend', box(`<div class="film"><img src="./img/${img}.jpg" alt=""></div><h2>${head}</h2><p class="log"></p><div class="way"><i></i></div>`, 'voyage'));
  const veil = app.lastElementChild!, log = veil.querySelector('.log')!, way = veil.querySelector<HTMLElement>('.way i')!;
  let skip = false; veil.addEventListener('pointerdown', () => { skip = true; });
  const step = (t: number) => {
    const k = skip ? 1 : Math.min(1, Math.max(0, t - t0) / ms), line = `${where}, ${fmtDate(d0 + Math.floor(days * k))}`;
    way.style.width = `${k * 100}%`; if (log.textContent !== line) log.textContent = line;
    if (k < 1) requestAnimationFrame(step); else { busy = false; next(); }
  };
  requestAnimationFrame(step);
}
function runHall() {
  render();
  const a = auction; if (!a) return;
  if (a.done) { if (!a.lot.done) { modal = settle(g!, a); S.gavel(); save(); render(); } return; }
  if (!isHumanTurn(g!, a)) setTimeout(() => { if (auction === a && !a.done) { autoStep(a); S.beep(); runHall(); } }, 650);
}
const framed = window.top !== window; // eingebettet sind Downloads gesperrt
function exportSave() {
  modal = box(`<h2>Spielstand sichern</h2><p>Kopiere diesen Text und bewahre ihn auf, zum Beispiel in den Notizen.</p><textarea id="save" readonly>${esc(JSON.stringify(g))}</textarea><p id="note" class="mute"></p><button data-act="copy" class="wide">Kopieren</button>${framed ? '' : '<button data-act="file" class="wide">Als Datei sichern</button>'}<button data-act="close" class="big">Fertig</button>`);
  render();
}
function saveFile() {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(g)], { type: 'application/json' }));
  a.download = 'kontor-spielstand.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const note = (t: string) => { const n = app.querySelector('#note'); if (n) n.textContent = t; };
function importSave() {
  modal = box('<h2>Spielstand laden</h2><p>Füge den gesicherten Text ein oder wähle eine Datei.</p><textarea id="save"></textarea><input id="pick" type="file" accept=".json,application/json"><p id="note" class="warntext"></p><button data-act="close" class="wide">Abbrechen</button><button data-act="loadtext" class="big">Laden</button>');
  render();
}
function loadText(t: string) {
  try { const x = JSON.parse(t); if (x?.v !== 1 || !Array.isArray(x.players) || !x.land) throw 0; modal = ''; begin(x); }
  catch { note('Das ist kein gültiger Spielstand.'); }
}

const acts: Record<string, (a: string) => void> = {
  // Titel
  resume: () => { const x = load(); if (x) begin(x); }, import: importSave,
  addname: () => { setup.names.push(`Spieler ${setup.names.length + 1}`); setup.ais = Math.min(setup.ais, 4 - setup.names.length); render(); },
  rmname: (a) => { setup.names.splice(+a, 1); render(); },
  ais: (a) => { setup.ais = +a; render(); }, len: (a) => { setup.length = a; render(); },
  start: () => begin(E.newGame({ humans: setup.names.map((n, i) => n.trim() || `Spieler ${i + 1}`), ais: setup.ais, length: setup.length })),
  quit: () => { try { localStorage.removeItem(SAVE); } catch { /* gesperrt */ } g = null; render(); },
  // Rahmen
  view: (a) => { ui.view = a as V.View; const s = E.stockAt(me(), me().city); if (a === 'handel') { ui.crop = (Object.keys(s) as CropId[]).sort((x, y) => s[y] - s[x])[0]; ui.qty = Math.floor(s[ui.crop]); } render(); },
  close: () => { modal = ''; render(); }, read: () => { me().inbox.shift(); save(); render(); },
  offer: (a) => { E.answerOffer(g!, a === '1'); save(); render(); },
  menu: () => { modal = box(`<h2>Speichern und Ton</h2><p>Das Spiel wird automatisch auf diesem Gerät gespeichert.</p><button data-act="export" class="wide">Spielstand sichern</button><button data-act="import" class="wide">Spielstand laden</button><h3>Musik</h3><div class="row">${['Aus', 'Leise', 'Mittel', 'Laut'].map((n, i) => `<button data-act="music" data-arg="${i}" class="${M.volume === i ? 'on' : ''}">${n}</button>`).join('')}</div><button data-act="sound" class="wide">Geräusche: ${S.soundOn ? 'an' : 'aus'}</button><button data-act="help" class="wide">Kurzanleitung</button><button data-act="leave" class="wide">Zum Titelbild</button><button data-act="close" class="big">Weiterspielen</button><small>Klavierklänge: Salamander Grand Piano von Alexander Holm (CC BY 3.0), gekürzt.</small>`); render(); },
  sound: () => { S.toggleSound(); acts.menu(''); }, music: (a) => { M.setVolume(+a); acts.menu(''); },
  help: () => { modal = box(`<h2>So geht es los</h2><p>Tippe im Ortsbild auf ein Gebäude, um es zu betreten, und auf Schiff oder Bahn, um abzureisen.</p><ol><li>Reise zu einem grün markierten Ort und kaufe unter „Pflanzung“ Land.</li><li>Bepflanze es. Leeres Land bringt nichts. Die Zahlen auf den Feldern zeigen, wie gut die gewählte Pflanze dort wächst.</li><li>Stelle einen Arbeiter je Feld ein und behalte Geld für 60 Tage Löhne zurück.</li><li>Nach ${E.FIRST_HARVEST} Tagen beginnt die Ernte, nach ${E.GROW_DAYS} Tagen tragen die Felder voll. Warte solange im Hotel.</li><li>Verschiffe die Ernte im Speicher und verkaufe sie in Hamburg, London oder New York.</li><li>Tausche Mark rechtzeitig in Dollar, Aktien oder Land. Bis Ende 1923 verfällt die Mark.</li><li>Belege Kunstkurse, ersteigere Gemälde, lass sie prüfen und hänge die Originale auf.</li></ol><p>Je Stern eines aufgehängten Originals gibt es 100 Punkte, je 2.500 Goldmark Vermögen einen. Aufgehängte Fälschungen kosten 75.</p><button data-act="close" class="big">Verstanden</button>`); render(); },
  export: exportSave, file: saveFile, loadtext: () => loadText(app.querySelector<HTMLTextAreaElement>('#save')!.value),
  copy: () => { const t = app.querySelector<HTMLTextAreaElement>('#save')!; navigator.clipboard.writeText(t.value).then(() => note('Kopiert.'), () => { t.select(); note('Bitte den markierten Text von Hand kopieren.'); }); },
  leave: () => { save(); g = null; modal = ''; render(); },
  // Karte
  target: (a) => { ui.target = a; render(); }, travel: sail,
  stay: (a) => lodge(+a || ui.days), zoom: () => { ui.europe = !ui.europe; render(); },
  plantall: (a) => { E.plantAll(g!, me(), me().city, a as CropId); render(); },
  // Pflanzung
  tool: (a) => { ui.tool = a as V.Tool; render(); },
  workers: (a) => { E.setWorkers(g!, me(), me().city, +a); render(); }, wage: (a) => { E.setWage(me(), me().city, +a); render(); },
  // Handel
  crop: (a) => { ui.crop = a as CropId; ui.qty = Math.floor(E.stockAt(me(), me().city)[ui.crop]); render(); },
  qty: (a) => { ui.qty = Math.max(0, +a); render(); }, to: (a) => { ui.to = a; render(); },
  sell: () => { E.sellGoods(g!, me(), me().city, ui.crop, ui.qty); ui.qty = 0; render(); },
  buy: () => { E.buyGoods(g!, me(), me().city, ui.crop, ui.qty); ui.qty = 0; render(); },
  ship: (a) => { E.ship(g!, me(), me().city, a, ui.crop, ui.qty, ui.insured); ui.qty = 0; render(); },
  // Bank
  borrow: (a) => { E.borrow(g!, me(), +a); render(); }, repay: (a) => { E.repay(me(), +a); render(); },
  usd: (a) => { E.buyDollars(g!, me(), me().mark * +a); render(); }, dm: (a) => { E.sellDollars(g!, me(), me().dollar * +a); render(); },
  line: (a) => { ui.line = +a; render(); }, shares: (a) => { ui.shares = +a; render(); },
  trade: (a) => { E.tradeShares(g!, me(), ui.line, ui.shares * +a); render(); },
  // Kunst
  auction: () => { const l = g!.auctions.find((x) => !x.done && x.day === g!.day && x.city === me().city); if (l) { auction = openAuction(g!, l); runHall(); } },
  bid: () => { bid(auction!); runHall(); }, pass: () => { pass(auction!); runHall(); },
  hallend: () => { auction = null; modal = ''; ui.view = 'sammlung'; render(); },
  course: () => { if (E.takeCourse(g!, me())) next(); },
  appraise: (a) => { if (E.appraise(g!, me(), +a)) { const x = me().pictures[+a]; modal = box(`<h2>Das Gutachten</h2><p>„${PAINTINGS[x.pid].title}“ ist ${x.genuine ? 'ein Original. Häng es auf, damit es zählt.' : 'eine Fälschung. Der Zeisig hat wieder zugeschlagen.'}</p><button data-act="close" class="big">Weiter</button>`, x.genuine ? 'good' : 'bad'); S.jingle(x.genuine); } render(); },
  hang: (a) => { const x = me().pictures[+a]; x.hung = !x.hung; render(); }, consign: (a) => { E.consign(g!, me(), +a); render(); },
};
app.addEventListener('click', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('[data-act]');
  if (!t || busy || t.hasAttribute('disabled')) return;
  S.unlock(); M.begin();
  const strong = t.classList.contains('big'); if (strong) S.confirm(); else S.beep();
  // Auf der Karte zählt der nächstgelegene Ort, nicht der oberste überlappende.
  if (t.dataset.act === 'target' && !(e.target as Element).closest('.lbl')) {
    const d = (x: Element) => { const r = x.querySelector('circle')!.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY); };
    const near = [...app.querySelectorAll<HTMLElement>('.pin')].sort((a, b) => d(a) - d(b))[0];
    acts.target(near.dataset.arg!); return;
  }
  acts[t.dataset.act!](t.dataset.arg ?? ''); if (g && !g.over && cur >= 0) save();
});
app.addEventListener('keydown', (e) => { const d = (e.target as Element).closest('.door'); if (d && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); d.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
app.addEventListener('submit', (e) => e.preventDefault());
app.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.name) setup.names[+t.dataset.name] = t.value;
  if (t.dataset.in === 'days') {
    ui.days = +t.value; app.querySelector('.amount output')!.textContent = t.value;
    app.querySelector('#unit')!.textContent = ui.days === 1 ? 'Tag' : 'Tage'; app.querySelector('#until')!.textContent = fmtDate(g!.day + ui.days);
  }
  if (t.dataset.in === 'qty') { ui.qty = +t.value; app.querySelector('.amount output')!.textContent = t.value; }
});
app.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.id === 'pick') { void t.files?.[0]?.text().then(loadText); return; }
  if (t.dataset.in === 'insured') { ui.insured = t.checked; render(); }
  if (t.dataset.in === 'qty') render();
});

// Felder durch Tippen oder Ziehen bearbeiten.
let paint: Set<number> | null = null;
function work(x: number, y: number) {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-tile]'); if (!el || !paint || !g) return;
  const i = +el.dataset.tile!; if (paint.has(i)) return; paint.add(i);
  const p = me(), c = p.city, t = ui.tool;
  const ok = t === 'kauf' ? E.buyParcel(g, p, c, i) : t === 'verkauf' ? E.sellParcel(g, p, c, i)
    : E.plant(g, p, c, i, t === 'brache' ? null : t);
  if (ok) { S.beep(); render(); }
}
app.addEventListener('pointerdown', (e) => {
  if (!(e.target as Element).closest('[data-tile]')) return;
  e.preventDefault(); paint = new Set(); work(e.clientX, e.clientY);
});
window.addEventListener('pointermove', (e) => { if (paint) work(e.clientX, e.clientY); });
for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { if (paint) { paint = null; save(); } });

// In Claude-Artefakten übersteht das laufende Spiel damit eine neue Version der Seite.
type Hot = { snapshot(f: () => unknown): void; ready?(f: (d: { g?: E.Game }) => void): void };
const hot = (window as unknown as { claude?: { hot?: Hot } }).claude?.hot;
render();
hot?.snapshot(() => ({ g }));
hot?.ready?.((d) => { if (d?.g?.v === 1 && !g) begin(d.g); });

if (import.meta.env.PROD && !framed && 'serviceWorker' in navigator) {
  // Beim ersten Besuch alles Nötige ablegen, damit das Spiel danach offline läuft.
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(async () => {
    const files = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src],link[href]')].map((x) => ('src' in x ? x.src : x.href));
    const fonts = performance.getEntriesByType('resource').map((r) => r.name).filter((n) => /\.woff2?$/.test(n));
    const c = await caches.open('kontor-v3');
    await Promise.all([location.href, ...files, ...fonts, ...PAINTINGS.map((_, i) => art(i)), ...SCENES].map(async (u) => { if (!(await c.match(u))) await c.add(u); }));
  }).catch(() => { /* offline nicht verfügbar, Spiel läuft trotzdem */ });
}
