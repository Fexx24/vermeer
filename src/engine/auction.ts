import { PAINTINGS, paintingValue } from './data';
import { cashGold, earn, hunch, pay, rnd, type Game, type Lot, type Player } from './game';

/** Offene Versteigerung: reihum darf jeder erhöhen oder aussteigen. */
export interface Bidder { name: string; player: number; limit: number; out: boolean }
export interface Auction { lot: Lot; price: number; leader: number; bidders: Bidder[]; turn: number; done: boolean; log: string[] }

export const nextPrice = (a: Auction) => (a.leader < 0 ? a.price : Math.ceil((a.price * 1.08) / 100) * 100);

export function aiLimit(g: Game, p: Player, lot: Lot): number {
  if (p.pictures.some((x) => x.pid === lot.pid && x.genuine && x.checked)) return 0;
  const h = hunch(p, lot);
  return Math.min(cashGold(g, p) * 0.85, paintingValue(lot.pid) * (0.45 + h * 0.9));
}

export function openAuction(g: Game, lot: Lot): Auction {
  const v = paintingValue(lot.pid);
  const bidders: Bidder[] = [];
  g.players.forEach((p, i) => {
    if (p.city === lot.city && !p.dest) bidders.push({ name: p.name, player: i, limit: p.ai ? aiLimit(g, p, lot) : 0, out: false });
  });
  bidders.push({ name: 'Kommerzienrat Brandt', player: -1, limit: v * (0.45 + rnd(g) * 0.6), out: false });
  bidders.push({ name: 'Der Zeisig', player: -1, limit: v * (0.35 + rnd(g) * 0.6), out: false });
  return { lot, price: Math.round((v * 0.4) / 100) * 100, leader: -1, bidders, turn: 0, done: false, log: [] };
}

function advance(a: Auction) {
  const live = a.bidders.filter((b) => !b.out);
  if (!live.length || (live.length === 1 && a.leader === a.bidders.indexOf(live[0]))) { a.done = true; return; }
  do a.turn = (a.turn + 1) % a.bidders.length; while (a.bidders[a.turn].out);
}
export function bid(a: Auction) {
  a.price = nextPrice(a); a.leader = a.turn; a.log.push(`${a.bidders[a.turn].name} bietet`); advance(a);
}
export function pass(a: Auction) {
  a.bidders[a.turn].out = true; a.log.push(`${a.bidders[a.turn].name} steigt aus`); advance(a);
}
export const isHumanTurn = (g: Game, a: Auction) => {
  const b = a.bidders[a.turn]; return !a.done && b.player >= 0 && !g.players[b.player].ai;
};
export function autoStep(a: Auction) { if (nextPrice(a) <= a.bidders[a.turn].limit) bid(a); else pass(a); }

/** Schlägt das Los dem Führenden zu. */
export function settle(g: Game, a: Auction): string {
  a.lot.done = true;
  const w = a.leader >= 0 ? a.bidders[a.leader] : null, t = PAINTINGS[a.lot.pid].title;
  if (a.lot.seller >= 0 && w) earn(g, g.players[a.lot.seller], a.price * 0.95);
  if (!w) return `Kein Gebot. „${t}“ wird zurückgezogen.`;
  if (w.player >= 0) {
    const p = g.players[w.player];
    if (!pay(g, p, a.price)) return `${p.name} kann nicht zahlen. Der Zuschlag verfällt.`;
    p.pictures.push({ pid: a.lot.pid, genuine: a.lot.genuine, checked: false, hung: false, paid: a.price });
  }
  return `„${t}“ geht an ${w.name.replace(/^Der /, 'den ')}.`;
}
/** Versteigerung ohne menschliche Bieter. */
export function resolveWithoutHumans(g: Game, lot: Lot) {
  const a = openAuction(g, lot);
  a.bidders = a.bidders.filter((b) => b.player < 0 || g.players[b.player].ai);
  while (!a.done) autoStep(a);
  const text = settle(g, a);
  g.news.push({ day: g.day, title: 'Kunstmarkt', text, tone: 'info' });
}
