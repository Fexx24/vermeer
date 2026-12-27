import {
  AUCTION_CITIES, CITY, CROPS, CROP_IDS, DOLLAR_GOLD, END_DAYS, HISTORY, LINES, MARKETS, PAINTINGS, PLANTATIONS,
  REFORM_DAY, REFORM_FACTOR, dateOf, fmtDate, paintingValue, priceIndex, shipCost, shipDays, travelCost, travelDays,
  type CropId,
} from './data';

export const W = 12, H = 8;
export type Stock = Record<CropId, number>;
export interface Tile { water: boolean; moist: number; soil: number; owner: number; crop: CropId | null; planted: number }
export interface Estate { workers: number; wage: number; mood: number; strike: boolean; harvest: number }
export interface Contract { crop: CropId; qty: number; city: string; due: number; price: number }
export interface Shipment { crop: CropId; qty: number; to: string; arrive: number; insured: boolean; lost: boolean }
export interface Picture { pid: number; genuine: boolean; checked: boolean; hung: boolean; paid: number; consigned?: number }
export interface Message { day: number; title: string; text: string; tone: 'good' | 'bad' | 'info' }
export interface Player {
  name: string; ai: boolean; color: string;
  city: string; dest: string | null; free: number; staying: boolean;
  mark: number; dollar: number; debt: number; expertise: number;
  stock: Record<string, Stock>; estates: Record<string, Estate>;
  shares: number[]; contracts: Contract[]; shipments: Shipment[]; pictures: Picture[];
  inbox: Message[]; history: number[]; aided: number; shame: number;
}
export interface Lot { day: number; city: string; pid: number; genuine: boolean; seller: number; done: boolean }
export interface Game {
  v: 1; seed: number; day: number; end: number; over: boolean;
  players: Player[]; land: Record<string, Tile[]>;
  prices: Record<string, Stock>; shares: number[]; shareHist: number[][]; priceHist: Record<CropId, number[]>;
  auctions: Lot[]; offer: { contract: Contract; to: number; refused: number[] } | null; news: Message[];
}

// ---- Zufall (im Spielstand gespeichert, daher reproduzierbar) ----
export function rnd(g: Game): number {
  g.seed = (g.seed + 0x6d2b79f5) | 0;
  let t = g.seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const between = (g: Game, a: number, b: number) => a + (b - a) * rnd(g);
const pick = <T>(g: Game, a: readonly T[]): T => a[Math.floor(rnd(g) * a.length)];
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const emptyStock = (): Stock => ({ kaffee: 0, tee: 0, kakao: 0, tabak: 0, baumwolle: 0 });
export const stockSum = (s?: Stock) => (s ? CROP_IDS.reduce((n, c) => n + s[c], 0) : 0);

// ---- Neues Spiel ----
export interface Setup { humans: string[]; ais: number; length: keyof typeof END_DAYS; seed?: number }
export const COLORS = ['#d2432f', '#3f8fc4', '#eab92d', '#a05fc0'];
const AI_NAMES = ['Cousine Leonore', 'Vetter Konstantin', 'Neffe Ottokar'];

export function newGame(s: Setup): Game {
  const g: Game = {
    v: 1, seed: s.seed ?? (Math.random() * 2 ** 31) | 0, day: 0, end: END_DAYS[s.length].day, over: false,
    players: [], land: {}, prices: {}, shares: LINES.map((l) => l.price), shareHist: LINES.map((l) => [l.price]),
    priceHist: { kaffee: [], tee: [], kakao: [], tabak: [], baumwolle: [] }, auctions: [], offer: null, news: [],
  };
  const add = (name: string, ai: boolean) => g.players.push({
    name, ai, color: COLORS[g.players.length], city: 'hamburg', dest: null, free: 0, staying: false,
    mark: 40000, dollar: 0, debt: 0, expertise: 0, stock: {}, estates: {}, shares: LINES.map(() => 0),
    contracts: [], shipments: [], pictures: [], inbox: [], history: [], aided: -999, shame: 0,
  });
  s.humans.forEach((n) => add(n, false));
  for (let i = 0; i < s.ais && g.players.length < 4; i++) add(AI_NAMES[i], true);
  for (const c of PLANTATIONS) g.land[c] = makeLand(g);
  for (const m of MARKETS) {
    g.prices[m] = emptyStock();
    for (const c of CROP_IDS) g.prices[m][c] = CROPS[c].price * between(g, 0.85, 1.2);
  }
  while (g.auctions.length < 4) scheduleAuction(g);
  recordMonth(g);
  return g;
}

function makeLand(g: Game): Tile[] {
  // Ein Fluss schlängelt sich von oben nach unten, dazu ein kleiner See.
  const water = new Set<number>();
  let x = 2 + Math.floor(rnd(g) * (W - 4));
  for (let y = 0; y < H; y++) {
    water.add(y * W + x);
    if (rnd(g) < 0.5) { const nx = clamp(x + (rnd(g) < 0.5 ? -1 : 1), 1, W - 2); water.add(y * W + nx); x = nx; }
  }
  water.add(Math.floor(rnd(g) * W * H));
  const pts = [...water];
  return Array.from({ length: W * H }, (_, i) => {
    const d = Math.min(...pts.map((p) => Math.hypot((p % W) - (i % W), Math.floor(p / W) - Math.floor(i / W))));
    return {
      water: water.has(i), moist: clamp(1.15 - d * 0.2 + between(g, -0.08, 0.08), 0, 1),
      soil: between(g, 0.85, 1), owner: -1, crop: null, planted: 0,
    };
  });
}

// ---- Geld ----
export const index = (g: Game) => priceIndex(g.day);
/** Vermögen an Bargeld in Goldmark. */
export const cashGold = (g: Game, p: Player) => p.mark / index(g) + p.dollar * DOLLAR_GOLD;
export const dollarRate = (g: Game) => DOLLAR_GOLD * index(g);

/** Zahlt einen Goldmark-Betrag: zuerst aus Mark, der Rest aus Dollar. */
export function pay(g: Game, p: Player, gold: number): boolean {
  if (gold > cashGold(g, p) + 1e-6) return false;
  const m = Math.min(p.mark, gold * index(g));
  p.mark -= m;
  p.dollar = Math.max(0, p.dollar - (gold - m / index(g)) / DOLLAR_GOLD);
  return true;
}
export const earn = (g: Game, p: Player, gold: number) => { p.mark += gold * index(g); };

export function buyDollars(g: Game, p: Player, mark: number) {
  const m = clamp(mark, 0, p.mark); p.mark -= m; p.dollar += (m / dollarRate(g)) * 0.99;
}
export function sellDollars(g: Game, p: Player, usd: number) {
  const u = clamp(usd, 0, p.dollar); p.dollar -= u; p.mark += u * dollarRate(g) * 0.99;
}

export function netWorth(g: Game, p: Player): number {
  let v = cashGold(g, p) - p.debt / index(g);
  for (const c of PLANTATIONS) for (const t of g.land[c]) if (t.owner === g.players.indexOf(p)) v += CITY[c].land! * 0.8;
  for (const s of Object.values(p.stock)) for (const c of CROP_IDS) v += s[c] * CROPS[c].price * 0.8;
  for (const s of p.shipments) v += s.qty * CROPS[s.crop].price * 0.8;
  p.shares.forEach((n, i) => { v += n * g.shares[i]; });
  return v;
}
export const creditLimit = (g: Game, p: Player) => Math.max(0, 25000 + 0.3 * Math.max(0, netWorth(g, p))) * index(g);
export function monthlyInflation(g: Game): number {
  if (g.day >= REFORM_DAY) return 0;
  return priceIndex(g.day) / priceIndex(Math.max(0, g.day - 30)) - 1;
}
export const interestRate = (g: Game) => 0.007 + 0.7 * monthlyInflation(g);
export function borrow(g: Game, p: Player, mark: number) {
  const m = clamp(mark, 0, creditLimit(g, p) - p.debt); if (m > 0) { p.debt += m; p.mark += m; }
}
export function repay(p: Player, mark: number) {
  const m = clamp(mark, 0, Math.min(p.debt, p.mark)); p.debt -= m; p.mark -= m;
}
export function tradeShares(g: Game, p: Player, line: number, n: number): boolean {
  n = Math.trunc(n);
  if (n > 0) { if (!pay(g, p, n * g.shares[line] * 1.01)) return false; }
  else { n = -Math.min(-n, p.shares[line]); earn(g, p, -n * g.shares[line] * 0.99); }
  p.shares[line] += n; return true;
}

// ---- Pflanzungen ----
const idx = (g: Game, p: Player) => g.players.indexOf(p);
export const owned = (g: Game, p: Player, c: string) => g.land[c].filter((t) => t.owner === idx(g, p)).length;
export const plantedCount = (g: Game, p: Player, c: string) => g.land[c].filter((t) => t.owner === idx(g, p) && t.crop).length;
/** Land wird teurer, je mehr davon schon vergeben ist. */
export const parcelPrice = (g: Game, c: string) =>
  Math.round(CITY[c].land! * (1 + 0.012 * g.land[c].filter((t) => t.owner >= 0).length));
export const SEED_COST = 90;
/** Erste Ernte nach zwei Wochen, voller Ertrag nach GROW_DAYS. */
export const FIRST_HARVEST = 14;
export const GROW_DAYS = 40;
export const ripeness = (age: number) => (age < FIRST_HARVEST ? 0 : Math.min(1, 0.4 + (0.6 * (age - FIRST_HARVEST)) / (GROW_DAYS - FIRST_HARVEST)));
export const REF_WAGE = 1.5;
export const SEVERANCE = 10;

export function estate(p: Player, c: string): Estate {
  return (p.estates[c] ??= { workers: 0, wage: REF_WAGE, mood: 0.7, strike: false, harvest: 0 });
}
export function buyParcel(g: Game, p: Player, c: string, i: number): boolean {
  const t = g.land[c][i];
  if (t.water || t.owner >= 0 || !pay(g, p, parcelPrice(g, c))) return false;
  t.owner = idx(g, p); return true;
}
export function sellParcel(g: Game, p: Player, c: string, i: number): boolean {
  const t = g.land[c][i];
  if (t.owner !== idx(g, p)) return false;
  earn(g, p, parcelPrice(g, c) * 0.7); t.owner = -1; t.crop = null; return true;
}
export function plant(g: Game, p: Player, c: string, i: number, crop: CropId | null): boolean {
  const t = g.land[c][i];
  if (t.owner !== idx(g, p) || t.crop === crop) return false;
  if (crop && !pay(g, p, SEED_COST)) return false;
  t.crop = crop; t.planted = g.day; return true;
}
export function suitability(c: string, t: Tile, crop: CropId): number {
  const climate = CITY[c].crops![crop] ?? 0.12;
  return climate * (1 - 0.75 * Math.abs(t.moist - CROPS[crop].moist)) * t.soil;
}
const YIELD = 0.36;
/** Voraussichtlicher Tagesertrag in Kisten. */
export function dailyYield(g: Game, p: Player, c: string): Stock {
  const out = emptyStock(), e = p.estates[c];
  if (!e || e.strike) return out;
  // Nur erntende Felder binden Arbeiter: neue Setzlinge dürfen den laufenden Ertrag nicht drücken.
  const ripe = g.land[c].filter((t) => t.owner === idx(g, p) && t.crop && g.day - t.planted >= FIRST_HARVEST);
  if (!ripe.length) return out;
  const labour = staffing(e.workers / ripe.length) * (0.55 + 0.6 * e.mood);
  for (const t of ripe) out[t.crop!] += YIELD * suitability(c, t, t.crop!) * labour * ripeness(g.day - t.planted);
  return out;
}
/** Ein Arbeiter je Feld genügt; bis zu doppelt so viele steigern den Ertrag noch um 30 %. */
export const staffing = (perField: number) => (perField <= 1 ? perField : 1 + 0.3 * Math.min(1, perField - 1));
/** Stand der Felder, damit die Anzeige erklären kann, warum (noch) nichts oder wenig geerntet wird. */
export function fieldReport(g: Game, p: Player, c: string) {
  const mine = g.land[c].filter((t) => t.owner === idx(g, p)), crops = mine.filter((t) => t.crop);
  const young = crops.filter((t) => g.day - t.planted < FIRST_HARVEST), growing = crops.filter((t) => g.day - t.planted >= FIRST_HARVEST && g.day - t.planted < GROW_DAYS);
  return {
    fallow: mine.length - crops.length, planted: crops.length, young: young.length, growing: growing.length,
    first: young.length ? Math.min(...young.map((t) => t.planted)) + FIRST_HARVEST : null,
    full: crops.length ? Math.max(...crops.map((t) => t.planted)) + GROW_DAYS : null,
  };
}
export function plantAll(g: Game, p: Player, c: string, crop: CropId): number {
  let n = 0; g.land[c].forEach((t, i) => { if (t.owner === idx(g, p) && !t.crop && plant(g, p, c, i, crop)) n++; }); return n;
}
export function setWorkers(g: Game, p: Player, c: string, n: number): boolean {
  const e = estate(p, c); n = Math.max(0, Math.round(n));
  if (n < e.workers && !pay(g, p, (e.workers - n) * SEVERANCE)) return false;
  e.workers = n; return true;
}
export function setWage(p: Player, c: string, wage: number) {
  const e = estate(p, c), old = e.wage;
  e.wage = clamp(Math.round(wage * 10) / 10, 0.5, 5);
  e.mood = clamp(e.mood + (e.wage - old) * 0.3, 0, 1);
  if (e.strike && e.wage >= old + 0.2) { e.strike = false; e.mood = Math.max(e.mood, 0.5); }
}

// ---- Handel ----
export const stockAt = (p: Player, c: string): Stock => (p.stock[c] ??= emptyStock());
export function sellGoods(g: Game, p: Player, city: string, crop: CropId, qty: number): number {
  const s = stockAt(p, city), pr = g.prices[city]; qty = Math.floor(Math.min(qty, s[crop]));
  if (qty <= 0) return 0;
  const drop = Math.min(0.45, qty / 4500); // große Mengen drücken den Preis
  const gold = qty * pr[crop] * (1 - drop / 2);
  pr[crop] *= 1 - drop; s[crop] -= qty; earn(g, p, gold); return gold;
}
export function buyGoods(g: Game, p: Player, city: string, crop: CropId, qty: number): boolean {
  qty = Math.floor(qty); const pr = g.prices[city];
  if (qty <= 0 || !pay(g, p, qty * pr[crop] * 1.08)) return false;
  pr[crop] *= 1 + Math.min(0.4, qty / 4500); stockAt(p, city)[crop] += qty; return true;
}
export function shipQuote(from: string, to: string, crop: CropId, qty: number, insured: boolean) {
  return qty * (shipCost(from, to) + (insured ? CROPS[crop].price * 0.04 : 0));
}
export function ship(g: Game, p: Player, from: string, to: string, crop: CropId, qty: number, insured: boolean): boolean {
  const s = stockAt(p, from); qty = Math.floor(Math.min(qty, s[crop]));
  if (qty <= 0 || !pay(g, p, shipQuote(from, to, crop, qty, insured))) return false;
  s[crop] -= qty;
  p.shipments.push({ crop, qty, to, arrive: g.day + shipDays(from, to), insured, lost: rnd(g) < 0.03 });
  return true;
}

// ---- Termingeschäfte ----
function makeOffer(g: Game) {
  const humans = g.players.map((p, i) => ({ p, i })).filter((x) => !x.p.ai);
  if (g.offer || !humans.length) return;
  const crop = pick(g, CROP_IDS), city = pick(g, MARKETS), to = pick(g, humans);
  const size = clamp(netWorth(g, to.p) / 250, 60, 1500);
  g.offer = {
    contract: {
      crop, city, qty: Math.round((size * between(g, 0.6, 1.4)) / 10) * 10,
      due: g.day + Math.round(between(g, 90, 200)), price: Math.round(g.prices[city][crop] * between(g, 1.12, 1.5) * 10) / 10,
    }, to: to.i, refused: [],
  };
}
export function answerOffer(g: Game, accept: boolean) {
  const o = g.offer; if (!o) return;
  if (accept) { g.players[o.to].contracts.push(o.contract); g.offer = null; return; }
  o.refused.push(o.to);
  const next = g.players.findIndex((p, i) => !p.ai && !o.refused.includes(i));
  if (next < 0) g.offer = null; else o.to = next;
}

// ---- Kunst ----
/** Originale, die niemand besitzt und die nicht schon angekündigt sind. */
function freeOriginals(g: Game): number[] {
  return PAINTINGS.map((_, i) => i).filter((i) =>
    !g.players.some((p) => p.pictures.some((x) => x.pid === i && x.genuine)) &&
    !g.auctions.some((a) => a.pid === i && a.genuine && !a.done));
}
function scheduleAuction(g: Game) {
  const last = g.auctions.reduce((m, a) => Math.max(m, a.day), g.day + 25);
  const free = freeOriginals(g), genuine = free.length > 0 && rnd(g) < 0.62;
  // Teure Meisterwerke tauchen erst später häufiger auf.
  const years = g.day / 365;
  const announced = new Set(g.auctions.filter((a) => !a.done).map((a) => a.pid));
  const pool = (genuine ? free : PAINTINGS.map((_, i) => i))
    .filter((i) => PAINTINGS[i].stars <= 2 + years * 1.5 && !announced.has(i));
  const pid = pick(g, pool.length ? pool : genuine ? free : [0, 1, 2, 3]);
  const recent = g.auctions.slice(-1)[0]?.city;
  g.auctions.push({
    day: last + Math.round(between(g, 14, 32)), city: pick(g, AUCTION_CITIES.filter((c) => c !== recent)),
    pid, genuine, seller: -1, done: false,
  });
}
export const COURSE_DAYS = 21;
export const courseCost = (p: Player) => 1500 * (p.expertise + 1);
export function takeCourse(g: Game, p: Player): boolean {
  if (p.expertise >= 4 || !CITY[p.city].academy || !pay(g, p, courseCost(p))) return false;
  p.expertise++; stay(g, p, COURSE_DAYS); return true;
}
/** Subjektive Echtheitswahrscheinlichkeit; je mehr Kunstkenntnis, desto treffsicherer. Für ein Los stabil. */
export function hunch(p: Player, lot: Lot): number {
  const h = Math.sin(lot.day * 12.9898 + lot.pid * 78.233 + p.name.length * 37.719) * 43758.5453;
  const noise = h - Math.floor(h);
  const right = 0.5 + p.expertise * 0.11;
  const correct = noise < right;
  const strength = 0.08 + p.expertise * 0.09;
  return clamp(0.5 + (lot.genuine === correct ? strength : -strength), 0.05, 0.95);
}
export const appraisalCost = (pid: number) => Math.round(400 + paintingValue(pid) * 0.015);
export function appraise(g: Game, p: Player, k: number): boolean {
  const pic = p.pictures[k];
  if (pic.checked || !AUCTION_CITIES.includes(p.city) || !pay(g, p, appraisalCost(pic.pid))) return false;
  pic.checked = true; return true;
}
export function consign(g: Game, p: Player, k: number): boolean {
  const pic = p.pictures[k];
  if (pic.consigned !== undefined || !CITY[p.city].auction || (pic.checked && !pic.genuine)) return false;
  pic.hung = false; pic.consigned = g.day + 30; return true;
}
export const canAttend = (g: Game, p: Player) => g.auctions.some((a) => !a.done && a.day === g.day && a.city === p.city && !p.dest);

// ---- Zeit ----
export function travel(g: Game, p: Player, to: string): boolean {
  if (to === p.city) return false;
  // Ohne Bargeld wird angeschrieben, damit niemand irgendwo festsitzt.
  const cost = travelCost(p.city, to);
  if (!pay(g, p, cost)) p.debt += cost * index(g);
  p.dest = to; p.free = g.day + travelDays(p.city, to); p.staying = false; return true;
}
export function stay(g: Game, p: Player, days: number) { p.free = g.day + Math.max(1, Math.round(days)); p.staying = true; }
const say = (g: Game, p: Player, title: string, text: string, tone: Message['tone'] = 'info') => {
  if (!p.ai) p.inbox.push({ day: g.day, title, text, tone });
};
/** Laufende Reise mit Fortschritt 0..1, sonst null. */
export function journey(g: Game, p: Player) {
  if (!p.dest) return null;
  const days = travelDays(p.city, p.dest);
  return { from: p.city, to: p.dest, arrive: p.free, t: clamp(1 - (p.free - g.day) / days, 0, 1) };
}
const wake = (g: Game, p: Player) => { if (p.staying) p.free = Math.min(p.free, g.day); };

export const favour = (p: Player) =>
  p.pictures.reduce((n, x) => n + (x.hung && x.genuine ? PAINTINGS[x.pid].stars * 100 : 0), 0);
/** Endwertung: Kunst zählt am meisten, dann das Vermögen; aufgehängte Fälschungen blamieren. */
export function finalScore(g: Game, p: Player) {
  const art = favour(p), fakes = p.pictures.filter((x) => x.hung && !x.genuine).length;
  const wealth = Math.round(Math.max(0, netWorth(g, p)) / 2500);
  return { art, wealth, fakes: fakes * -75, shame: p.shame * -50, total: art + wealth - fakes * 75 - p.shame * 50 };
}

/** Rückt die Welt um einen Tag vor. */
export function tick(g: Game) {
  g.day++;
  if (g.day === REFORM_DAY) for (const p of g.players) { p.mark /= REFORM_FACTOR; p.debt /= REFORM_FACTOR; }
  for (const h of HISTORY) if (h.day === g.day) {
    g.news.push({ day: g.day, title: h.title, text: h.text, tone: 'info' });
    if (h.stocks) g.shares = g.shares.map((s) => s * h.stocks!);
    if (h.crops) for (const m of MARKETS) for (const c of CROP_IDS) g.prices[m][c] *= h.crops;
    for (const p of g.players) say(g, p, h.title, h.text);
  }
  const depressed = g.end > 3900 && g.day > HISTORY[HISTORY.length - 1].day ? 0.65 : 1;
  for (const m of MARKETS) for (const c of CROP_IDS) {
    const base = CROPS[c].price * depressed, x = g.prices[m][c];
    g.prices[m][c] = clamp(x + (base - x) * 0.012 + x * between(g, -0.022, 0.022), base * 0.4, base * 2.2);
  }
  g.shares = g.shares.map((s, i) => {
    const base = LINES[i].price * (1 + g.day / 6000);
    return Math.max(2, s + (base - s) * 0.003 + s * between(g, -0.025, 0.0255));
  });
  for (const p of g.players) tickPlayer(g, p);
  // Ein Aufenthalt endet, wenn in der Stadt versteigert wird.
  for (const l of g.auctions) if (!l.done && l.day === g.day) for (const p of g.players) if (!p.ai && p.staying && p.city === l.city && p.free > g.day) {
    say(g, p, 'Heute ist Auktion', `Im Auktionshaus ${CITY[l.city].name} kommt „${PAINTINGS[l.pid].title}“ unter den Hammer.`, 'good'); wake(g, p);
  }
  while (g.auctions.filter((a) => !a.done).length < 4) scheduleAuction(g);
  if (g.auctions.length > 12) g.auctions.splice(0, g.auctions.length - 8);
  if (dateOf(g.day).getUTCDate() === 1) month(g);
  if (g.day >= g.end || PAINTINGS.every((_, i) => g.players.some((p) => p.pictures.some((x) => x.pid === i && x.genuine && x.hung)))) g.over = true;
}

function tickPlayer(g: Game, p: Player) {
  const me = idx(g, p);
  if (p.dest && g.day >= p.free) { p.city = p.dest; p.dest = null; }
  for (const c of PLANTATIONS) {
    const e = p.estates[c]; if (!e) continue;
    const y = dailyYield(g, p, c), s = stockAt(p, c);
    for (const k of CROP_IDS) { s[k] += y[k]; e.harvest += y[k]; }
    if (e.workers && !e.strike) {
      if (!pay(g, p, e.workers * e.wage)) {
        e.mood = clamp(e.mood - 0.06, 0, 1);
        if (rnd(g) < 0.15) {
          e.workers = Math.floor(e.workers * 0.8);
          say(g, p, 'Löhne nicht gezahlt', `In ${CITY[c].name} laufen dir die Arbeiter davon.`, 'bad'); wake(g, p);
        }
      } else {
        const expected = REF_WAGE * (1 + g.day / 9000);
        e.mood = clamp(e.mood + (clamp(0.7 + (e.wage - expected) * 0.6, 0, 1) - e.mood) * 0.02, 0, 1);
      }
      if (e.mood < 0.4 && rnd(g) < 0.02) {
        e.strike = true; wake(g, p);
        say(g, p, `Streik in ${CITY[c].name}`, 'Die Arbeiter fordern mindestens 0,20 mehr Tageslohn. Bis dahin ruht der Betrieb.', 'bad');
      }
    }
  }
  p.shipments = p.shipments.filter((s) => {
    if (s.arrive > g.day) return true;
    if (s.lost) {
      if (s.insured) earn(g, p, s.qty * CROPS[s.crop].price);
      say(g, p, 'Frachter gesunken', `${s.qty} Kisten ${CROPS[s.crop].name} nach ${CITY[s.to].name} sind verloren.` + (s.insured ? ' Die Versicherung zahlt.' : ' Sie waren nicht versichert.'), 'bad');
    } else stockAt(p, s.to)[s.crop] += s.qty;
    return false;
  });
  p.contracts = p.contracts.filter((k) => {
    if (k.due > g.day) return true;
    const s = stockAt(p, k.city), got = Math.floor(Math.min(s[k.crop], k.qty)), miss = k.qty - got;
    s[k.crop] -= got; earn(g, p, got * k.price);
    const fine = miss * k.price * 0.5;
    if (fine && !pay(g, p, fine)) p.debt += fine * index(g);
    say(g, p, miss ? 'Termingeschäft geplatzt' : 'Termingeschäft erfüllt',
      miss ? `In ${CITY[k.city].name} fehlten ${miss} Kisten ${CROPS[k.crop].name}. Die Vertragsstrafe wurde abgebucht.`
        : `${k.qty} Kisten ${CROPS[k.crop].name} wurden in ${CITY[k.city].name} abgenommen und bezahlt.`, miss ? 'bad' : 'good');
    return false;
  });
  p.pictures = p.pictures.filter((x) => {
    if (x.consigned === undefined || x.consigned > g.day) return true;
    const t = PAINTINGS[x.pid].title;
    if (!x.genuine && rnd(g) < 0.5) {
      const fine = Math.min(cashGold(g, p), paintingValue(x.pid) * 0.15);
      pay(g, p, fine); p.shame++;
      say(g, p, 'Skandal im Auktionshaus', `„${t}“ wurde als Fälschung entlarvt. Du zahlst eine Strafe, und die Konsulin ist verstimmt.`, 'bad');
    } else {
      earn(g, p, paintingValue(x.pid) * between(g, 0.7, 1.15));
      say(g, p, 'Gemälde verkauft', `„${t}“ hat einen Käufer gefunden.`, 'good');
    }
    return false;
  });
  for (const c of PLANTATIONS) for (const t of g.land[c]) if (t.owner === me)
    t.soil = t.crop ? Math.max(0.4, t.soil - 0.00025) : Math.min(1, t.soil + 0.003);
}

function recordMonth(g: Game) {
  g.shares.forEach((s, i) => { g.shareHist[i].push(s); if (g.shareHist[i].length > 36) g.shareHist[i].shift(); });
  for (const c of CROP_IDS) {
    g.priceHist[c].push(MARKETS.reduce((n, m) => n + g.prices[m][c], 0) / MARKETS.length);
    if (g.priceHist[c].length > 36) g.priceHist[c].shift();
  }
  for (const p of g.players) p.history.push(Math.round(netWorth(g, p)));
}

const SHEET = 'Kontorblatt zum Monatsersten';
function month(g: Game) {
  recordMonth(g);
  // Monatsblatt: nur das neueste ungelesene bleibt liegen.
  const old = g.shareHist.map((h) => h[h.length - 2] ?? h[0]);
  for (const p of g.players) {
    p.inbox = p.inbox.filter((m) => m.title !== SHEET);
    say(g, p, SHEET, [...LINES.map((l, i) => `${(l.name + ' ').padEnd(17, '.')} ${Math.round(g.shares[i] * index(g)).toLocaleString('de-DE')} M ${g.shares[i] >= old[i] ? '+' : '-'}`),
      `${'Dollar '.padEnd(17, '.')} ${dollarRate(g).toLocaleString('de-DE', { maximumFractionDigits: 2 })} M`, `${'Teuerung '.padEnd(17, '.')} ${Math.round(monthlyInflation(g) * 100)} %`,
      `${'Kreditzins '.padEnd(17, '.')} ${(interestRate(g) * 100).toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`].join('\n'));
  }
  if (rnd(g) < 0.55) makeOffer(g);
  for (const p of g.players) {
    p.debt *= 1 + interestRate(g);
    const est = PLANTATIONS.filter((c) => owned(g, p, c) > 0), r = rnd(g);
    if (netWorth(g, p) < 6000 && g.day - p.aided > 300) {
      p.aided = g.day; earn(g, p, 10000);
      say(g, p, 'Brief der Konsulin', 'Sie hat von deiner Lage gehört und schickt 10.000 Goldmark. Ein zweites Mal so bald nicht, schreibt sie.', 'good');
    } else if (r < 0.03) {
      earn(g, p, 3000); say(g, p, 'Alte Schuld beglichen', 'Ein früherer Geschäftspartner zahlt dir überraschend 3.000 Goldmark zurück.', 'good');
    } else if (r < 0.06 && !p.dest) {
      const d = 3 + Math.floor(rnd(g) * 5);
      stay(g, p, d);
      say(g, p, 'Der Zeisig lässt grüßen', `Ein falscher Kunsthändler hat dich zu einer Besichtigung aufs Land gelockt. ${d} Tage verloren.`, 'bad');
    } else if (est.length && r < 0.11) {
      const c = pick(g, est), s = stockAt(p, c);
      for (const k of CROP_IDS) s[k] *= 0.5;
      say(g, p, `Feuer im Speicher von ${CITY[c].name}`, 'Die Hälfte der dort gelagerten Ernte ist verbrannt.', 'bad');
    } else if (est.length && r < 0.16) {
      const c = pick(g, est); let n = 0;
      for (const t of g.land[c]) if (t.owner === idx(g, p) && t.crop && rnd(g) < 0.25) { t.planted = g.day; n++; }
      if (n) say(g, p, `Schädlinge in ${CITY[c].name}`, `${n} Parzellen müssen neu heranwachsen.`, 'bad');
    }
  }
  for (const c of PLANTATIONS) if (g.day > 240 && rnd(g) < 0.0025 * CITY[c].risk!) {
    g.news.push({ day: g.day, title: `Umsturz in ${CITY[c].name}`, text: 'Die neue Regierung enteignet ausländische Pflanzer teilweise.', tone: 'bad' });
    g.players.forEach((p, i) => {
      const mine = g.land[c].filter((t) => t.owner === i); if (!mine.length) return;
      for (const t of mine) if (rnd(g) < 0.6) { t.owner = -1; t.crop = null; }
      say(g, p, `Umsturz in ${CITY[c].name}`, 'Ein großer Teil deiner Ländereien wurde enteignet.', 'bad'); wake(g, p);
    });
  }
  if (dateOf(g.day).getUTCMonth() === 0) {
    const rank = [...g.players].sort((a, b) => finalScore(g, b).total - finalScore(g, a).total);
    for (const p of g.players) say(g, p, `Neujahrsempfang ${dateOf(g.day).getUTCFullYear()}`,
      `Die Konsulin zieht Zwischenbilanz: ${rank.map((x, i) => `${i + 1}. ${x.name} (${finalScore(g, x).total})`).join(', ')}.`);
  }
}
export { fmtDate };
