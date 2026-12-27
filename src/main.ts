import './style.css';
import { CITY, CROPS, END_DAYS, PAINTINGS, fmtDate, type CropId } from './engine/data';
import * as E from './engine/game';
import { autoStep, bid, isHumanTurn, nextPrice, openAuction, pass, settle, type Auction } from './engine/auction';
import { advance } from './engine/loop';
import { art, esc, gold, stars } from './ui/format';
import * as V from './ui/views';

const app = document.getElementById('app')!;
const SAVE = 'kontor-leinwand-1';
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
  if (!g) app.innerHTML = title();
  else if (g.over) app.innerHTML = ending();
  else {
    const p = me(), v = ui.view;
    const body = v === 'karte' ? V.mapView(g, p, ui) : v === 'pflanzung' ? V.farmView(g, p, ui) : v === 'handel' ? V.tradeView(g, p, ui)
      : v === 'bank' ? V.bankView(g, p, ui) : v === 'auktion' ? V.auctionView(g, p) : v === 'sammlung' ? V.artView(g, p) : V.booksView(g, p);
    app.innerHTML = V.shell(g, p, ui, body) + (auction ? hall() : modal || inbox());
  }
  const a = app.querySelector('aside'), s = app.querySelector('main>section');
  if (a) a.scrollTop = keep; if (s) s.scrollTop = keepS;
}

// ---- Dialoge ----
function inbox(): string {
  const m = me().inbox[0];
  if (m) return box(`<small>${fmtDate(m.day)}</small><h2>${m.title}</h2><p>${esc(m.text)}</p><button data-act="read" class="big">Weiter</button>`, m.tone);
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
  return box(`<img src="${art(a.lot.pid)}" alt=""><div><small>Auktionshaus ${CITY[a.lot.city].name}</small><h2>${P.title}</h2><p>${P.artist}, ${P.year} <span class="st">${stars(a.lot.pid)}</span></p>
  <div class="price">${a.leader < 0 ? 'Ausruf' : 'Gebot'} <b>${gold(g!, a.price)}</b>${a.leader >= 0 ? `<small>${esc(a.bidders[a.leader].name)}</small>` : ''}</div>
  <ul class="bidders">${a.bidders.map((x, i) => `<li class="${x.out ? 'out' : ''} ${i === a.turn && !a.done ? 'on' : ''} ${i === a.leader ? 'lead' : ''}">${esc(x.name)}</li>`).join('')}</ul>
  ${a.done ? `<p><b>${esc(modal)}</b></p><button data-act="hallend" class="big">Saal verlassen</button>` : human ? `<p>${esc(b.name)}, du bist dran.</p><div class="row"><button data-act="pass">Aussteigen</button><button data-act="bid" class="big" ${can ? '' : 'disabled'}>${gold(g!, next)} bieten</button></div>` : `<p class="mute">${esc(b.name)} überlegt …</p>`}</div>`, 'hall');
}
function title(): string {
  const old = load();
  return `<div class="title"><div class="poster"><h1>Kontor<br><em>&amp;</em> Leinwand</h1><p>Hamburg, Februar 1919. Die Kunstsammlung der Reederin Adelheid Falkenried ist über die Auktionshäuser der Welt verstreut, vermischt mit Fälschungen eines Malers, den man nur den Zeisig nennt. Wer ihr die Originale zurückbringt und dabei ein guter Kaufmann bleibt, erbt die Reederei.</p>${old ? `<button data-act="resume" class="big">Fortsetzen (${fmtDate(old.day)})</button>` : ''}<button data-act="import" class="${old ? 'wide' : 'wide'}">Spielstand laden</button></div>
  <form class="setup"><h2>Neues Spiel</h2>${setup.names.map((n, i) => `<label><i style="background:${E.COLORS[i]}"></i><input data-name="${i}" value="${esc(n)}" maxlength="16" aria-label="Name ${i + 1}">${setup.names.length > 1 ? `<button type="button" data-act="rmname" data-arg="${i}" class="sq" aria-label="Entfernen">×</button>` : ''}</label>`).join('')}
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
function sail(to: string) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', V.route(me().city, to));
  const dot = app.querySelector<SVGCircleElement>('#ship'), len = path.getTotalLength(), t0 = performance.now(), ms = 1100;
  if (!E.travel(g!, me(), to)) return;
  busy = true;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / ms), q = path.getPointAtLength(len * k * k * (3 - 2 * k));
    dot?.setAttribute('cx', String(q.x)); dot?.setAttribute('cy', String(q.y));
    if (k < 1) requestAnimationFrame(step); else { busy = false; next(); }
  };
  if (dot && !matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(step); else { busy = false; next(); }
}
function runHall() {
  render();
  const a = auction; if (!a) return;
  if (a.done) { if (!a.lot.done) { modal = settle(g!, a); save(); render(); } return; }
  if (!isHumanTurn(g!, a)) setTimeout(() => { if (auction === a && !a.done) { autoStep(a); runHall(); } }, 650);
}
function exportSave() {
  const f = new File([JSON.stringify(g)], `kontor-${fmtDate(g!.day).replace(/[^\p{L}\d]+/gu, '-')}.json`, { type: 'application/json' });
  if (navigator.canShare?.({ files: [f] })) { navigator.share({ files: [f] }).catch(() => {}); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function importSave() {
  const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
  i.onchange = async () => {
    try { const x = JSON.parse(await i.files![0].text()); if (x?.v !== 1 || !x.players || !x.land) throw 0; begin(x); }
    catch { alert('Diese Datei ist kein gültiger Spielstand.'); }
  };
  i.click();
}

const acts: Record<string, (a: string) => void> = {
  // Titel
  resume: () => { const x = load(); if (x) begin(x); }, import: importSave,
  addname: () => { setup.names.push(`Spieler ${setup.names.length + 1}`); setup.ais = Math.min(setup.ais, 4 - setup.names.length); render(); },
  rmname: (a) => { setup.names.splice(+a, 1); render(); },
  ais: (a) => { setup.ais = +a; render(); }, len: (a) => { setup.length = a; render(); },
  start: () => begin(E.newGame({ humans: setup.names.map((n, i) => n.trim() || `Spieler ${i + 1}`), ais: setup.ais, length: setup.length })),
  quit: () => { localStorage.removeItem(SAVE); g = null; render(); },
  // Rahmen
  view: (a) => { ui.view = a as V.View; const s = E.stockAt(me(), me().city); if (a === 'handel') { ui.crop = (Object.keys(s) as CropId[]).sort((x, y) => s[y] - s[x])[0]; ui.qty = Math.floor(s[ui.crop]); } render(); },
  close: () => { modal = ''; render(); }, read: () => { me().inbox.shift(); save(); render(); },
  offer: (a) => { E.answerOffer(g!, a === '1'); save(); render(); },
  menu: () => { modal = box(`<h2>Menü</h2><p>Das Spiel wird automatisch auf diesem Gerät gespeichert.</p><button data-act="export" class="wide">Spielstand sichern</button><button data-act="import" class="wide">Spielstand laden</button><button data-act="help" class="wide">Kurzanleitung</button><button data-act="leave" class="wide">Zum Titelbild</button><button data-act="close" class="big">Weiterspielen</button>`); render(); },
  help: () => { modal = box(`<h2>So geht es los</h2><ol><li>Reise zu einem Ort mit Raute und kaufe unter „Pflanzung“ Land.</li><li>Wähle eine Pflanze. Die Zahlen auf den Feldern zeigen, wie gut sie dort wächst.</li><li>Stelle einen Arbeiter je bepflanzter Parzelle ein und behalte Geld für 60 Tage Löhne zurück.</li><li>Nach ${E.GROW_DAYS} Tagen kommt die erste Ernte. Verschiffe sie und verkaufe sie in Hamburg, London oder New York.</li><li>Tausche Mark rechtzeitig in Dollar, Aktien oder Land. Bis Ende 1923 verfällt die Mark.</li><li>Belege Kunstkurse, ersteigere Gemälde, lass sie prüfen und hänge die Originale auf.</li></ol><p>Je Stern eines aufgehängten Originals gibt es 100 Punkte, je 2.500 Goldmark Vermögen einen. Aufgehängte Fälschungen kosten 75.</p><button data-act="close" class="big">Verstanden</button>`); render(); },
  export: exportSave, leave: () => { save(); g = null; modal = ''; render(); },
  // Karte
  target: (a) => { ui.target = a; render(); }, travel: sail,
  stay: (a) => { E.stay(g!, me(), +a); next(); },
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
  appraise: (a) => { if (E.appraise(g!, me(), +a)) { const x = me().pictures[+a]; modal = box(`<h2>Das Gutachten</h2><p>„${PAINTINGS[x.pid].title}“ ist ${x.genuine ? 'ein Original. Häng es auf, damit es zählt.' : 'eine Fälschung. Der Zeisig hat wieder zugeschlagen.'}</p><button data-act="close" class="big">Weiter</button>`, x.genuine ? 'good' : 'bad'); } render(); },
  hang: (a) => { const x = me().pictures[+a]; x.hung = !x.hung; render(); }, consign: (a) => { E.consign(g!, me(), +a); render(); },
};
app.addEventListener('click', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('[data-act]');
  if (!t || busy || t.hasAttribute('disabled')) return;
  // Auf der Karte zählt der nächstgelegene Ort, nicht der oberste überlappende.
  if (t.dataset.act === 'target' && (e.target as Element).tagName !== 'text') {
    const d = (x: Element) => { const r = x.querySelector('circle')!.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY); };
    const near = [...app.querySelectorAll<HTMLElement>('.pin')].sort((a, b) => d(a) - d(b))[0];
    acts.target(near.dataset.arg!); return;
  }
  acts[t.dataset.act!](t.dataset.arg ?? ''); if (g && !g.over) save();
});
app.addEventListener('submit', (e) => e.preventDefault());
app.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.name) setup.names[+t.dataset.name] = t.value;
  if (t.dataset.in === 'qty') { ui.qty = +t.value; app.querySelector('.amount output')!.textContent = t.value; }
});
app.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement;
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
  if (ok) render();
}
app.addEventListener('pointerdown', (e) => {
  if (!(e.target as Element).closest('[data-tile]')) return;
  e.preventDefault(); paint = new Set(); work(e.clientX, e.clientY);
});
window.addEventListener('pointermove', (e) => { if (paint) work(e.clientX, e.clientY); });
for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { if (paint) { paint = null; save(); } });

render();

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Beim ersten Besuch alles Nötige ablegen, damit das Spiel danach offline läuft.
  navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(async () => {
    const files = [...document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src],link[href]')].map((x) => ('src' in x ? x.src : x.href));
    const c = await caches.open('kontor-v1');
    await Promise.all([location.href, ...files, ...PAINTINGS.map((_, i) => art(i))].map(async (u) => { if (!(await c.match(u))) await c.add(u); }));
  }).catch(() => { /* offline nicht verfügbar, Spiel läuft trotzdem */ });
}
