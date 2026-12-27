import { describe, expect, test } from 'vitest';
import { PLANTATIONS, REFORM_DAY, REFORM_FACTOR, priceIndex } from '../src/engine/data';
import * as E from '../src/engine/game';
import { autoStep, bid, isHumanTurn, openAuction, pass, settle } from '../src/engine/auction';
import { advance } from '../src/engine/loop';

const solo = (seed = 7) => E.newGame({ humans: ['A'], ais: 0, length: 'mittel', seed });
const land = (g: E.Game, c: string, n: number) => g.land[c].map((t, i) => ({ t, i })).filter((x) => !x.t.water).slice(0, n).map((x) => x.i);

describe('Geld', () => {
  test('Zahlung nutzt erst Mark, dann Dollar', () => {
    const g = solo(), p = g.players[0]; E.buyDollars(g, p, 20000);
    expect(E.pay(g, p, 30000)).toBe(true); expect(p.mark).toBe(0); expect(p.dollar).toBeGreaterThan(0);
    expect(E.pay(g, p, 1e6)).toBe(false);
  });
  test('Währungsreform ist für Bargeld wertneutral', () => {
    const g = solo(), p = g.players[0]; g.day = REFORM_DAY - 1; p.mark = 1e6;
    const before = E.cashGold(g, p); E.tick(g);
    expect(p.mark).toBeCloseTo(1e6 / REFORM_FACTOR); expect(E.cashGold(g, p) / before).toBeGreaterThan(0.9);
  });
  test('Inflation steigt bis zur Reform und endet dann', () => {
    expect(priceIndex(REFORM_DAY - 1)).toBeGreaterThan(1000); expect(priceIndex(REFORM_DAY)).toBe(1);
  });
  test('Kreditrahmen gilt', () => { const g = solo(), p = g.players[0]; E.borrow(g, p, 1e9); expect(p.debt).toBeCloseTo(E.creditLimit(g, p), -2); });
  test('Aktien: kein Leerverkauf', () => { const g = solo(), p = g.players[0]; E.tradeShares(g, p, 0, -50); expect(p.shares[0]).toBe(0); expect(p.mark).toBe(40000); });
});

describe('Pflanzung und Handel', () => {
  test('Kaufen, pflanzen, ernten, verschiffen, verkaufen', () => {
    const g = solo(), p = g.players[0]; p.city = 'santos';
    for (const i of land(g, 'santos', 20)) { expect(E.buyParcel(g, p, 'santos', i)).toBe(true); expect(E.buyParcel(g, p, 'santos', i)).toBe(false); E.plant(g, p, 'santos', i, 'kaffee'); }
    E.setWorkers(g, p, 'santos', 20); p.free = 1e9;
    for (let d = 0; d < 35; d++) E.tick(g);
    expect(E.stockSum(p.stock.santos)).toBe(0);
    for (let d = 0; d < 60; d++) E.tick(g);
    const n = Math.floor(p.stock.santos.kaffee); expect(n).toBeGreaterThan(20);
    expect(E.ship(g, p, 'santos', 'hamburg', 'kaffee', n, true)).toBe(true); p.shipments[0].lost = false;
    for (let d = 0; d < 40; d++) E.tick(g);
    expect(p.stock.hamburg.kaffee).toBe(n);
    const m = p.mark; expect(E.sellGoods(g, p, 'hamburg', 'kaffee', n)).toBeGreaterThan(0); expect(p.mark).toBeGreaterThan(m);
  });
  test('Termingeschäft: Lieferung bezahlt, Ausfall kostet Strafe', () => {
    for (const have of [100, 0]) {
      const g = solo(), p = g.players[0]; E.stockAt(p, 'london').tee = have;
      p.contracts.push({ crop: 'tee', qty: 100, city: 'london', due: 1, price: 30 }); const c = E.cashGold(g, p);
      E.tick(g); expect(p.contracts.length).toBe(0); expect(E.cashGold(g, p) > c).toBe(have === 100);
    }
  });
  test('Wer pleite ist, kann trotzdem reisen', () => {
    const g = solo(), p = g.players[0]; p.mark = 0; expect(E.travel(g, p, 'london')).toBe(true); expect(p.debt).toBeGreaterThan(0);
    advance(g); expect(p.city).toBe('london');
  });
});

describe('Kunst', () => {
  test('Auktion endet, der Zuschlag kostet Geld', () => {
    const g = solo(), p = g.players[0], lot = g.auctions[0]; p.city = lot.city; p.mark = 1e7;
    const a = openAuction(g, lot);
    for (let n = 0; !a.done && n < 500; n++) isHumanTurn(g, a) ? bid(a) : autoStep(a);
    expect(a.done).toBe(true); settle(g, a); expect(p.pictures.length).toBe(1); expect(p.mark).toBeLessThan(1e7);
  });
  test('Sofortiges Aussteigen kauft nichts', () => {
    const g = solo(), lot = g.auctions[0]; g.players[0].city = lot.city; const a = openAuction(g, lot);
    while (!a.done) isHumanTurn(g, a) ? pass(a) : autoStep(a); settle(g, a); expect(g.players[0].pictures.length).toBe(0);
  });
  test('Kunstkenntnis verbessert das Urteil', () => {
    const p = solo().players[0]; const hits = (x: number) => { p.expertise = x; let n = 0; for (let d = 0; d < 2000; d++) { const genuine = d % 2 === 0; if (E.hunch(p, { day: d, city: 'paris', pid: d % 18, genuine, seller: -1, done: false }) > 0.5 === genuine) n++; } return n / 2000; };
    expect(hits(0)).toBeLessThan(0.56); expect(hits(4)).toBeGreaterThan(0.88);
  });
});

describe('Ganze Partien', () => {
  test.each([1, 2, 3, 4, 5, 6])('KI-Partie %i bleibt gesund', (seed) => {
    const g = E.newGame({ humans: [], ais: 3, length: 'lang', seed }); advance(g);
    expect(g.over).toBe(true);
    for (const p of g.players) {
      for (const v of [p.mark, p.dollar, p.debt, E.netWorth(g, p)]) expect(Number.isFinite(v)).toBe(true);
      expect(p.mark).toBeGreaterThanOrEqual(-1);
    }
    const ids = g.players.flatMap((p) => p.pictures.filter((x) => x.genuine).map((x) => x.pid));
    expect(new Set(ids).size).toBe(ids.length);
    expect(Math.max(...g.players.map((p) => E.finalScore(g, p).art))).toBeGreaterThan(500);
  });
  test('Spielstand übersteht JSON und läuft identisch weiter', () => {
    const a = E.newGame({ humans: [], ais: 2, length: 'kurz', seed: 9 }); advance(a, 300);
    const b = JSON.parse(JSON.stringify(a)); advance(a, 300); advance(b, 300); expect(b).toEqual(a);
  });
  test('Alle Pflanzungsorte haben nutzbares Land', () => { const g = solo(); for (const c of PLANTATIONS) expect(g.land[c].filter((t) => !t.water).length).toBeGreaterThan(70); });
});
