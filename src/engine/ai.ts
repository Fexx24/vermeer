import { CITY, CROPS, CROP_IDS, MARKETS, PLANTATIONS, REFORM_DAY, distance, travelCost, travelDays, type CropId } from './data';
import {
  SEED_COST, REF_WAGE, appraise, borrow, buyDollars, buyParcel, cashGold, creditLimit, estate, index, owned, parcelPrice, plant,
  plantedCount, repay, sellGoods, setWage, setWorkers, ship, stay, stockAt, stockSum, suitability, takeCourse, travel,
  type Game, type Player,
} from './game';

const nearestMarket = (c: string) => [...MARKETS].sort((a, b) => distance(c, a) - distance(c, b))[0];

/** Ein vollständiger Zug: Geschäfte am Ort, danach eine Reise oder ein Aufenthalt. */
export function aiTurn(g: Game, p: Player) {
  const me = g.players.indexOf(p), here = CITY[p.city];
  if (here.market) {
    for (const c of CROP_IDS) sellGoods(g, p, p.city, c, 1e9);
    if (p.debt > 0) repay(p, Math.max(0, p.mark - 4000 * index(g)));
    if (g.day < REFORM_DAY && g.day > 200) buyDollars(g, p, p.mark * 0.95);
    if (g.day < 30) borrow(g, p, creditLimit(g, p) * 0.7);
  }
  if (here.auction) p.pictures.forEach((x, k) => {
    if (!x.checked) appraise(g, p, k);
    x.hung = x.checked && x.genuine;
  });
  if (here.crops) managePlantation(g, p, p.city);
  if (here.academy && p.expertise < 3 && cashGold(g, p) > 40000 && takeCourse(g, p)) return;

  const today = g.auctions.find((a) => !a.done && a.day === g.day && a.city === p.city);
  if (today) return stay(g, p, 1);

  // Lohnende und erreichbare Auktion?
  const rich = cashGold(g, p);
  const lot = rich > 45000 ? g.auctions.find((a) => {
    if (a.done) return false;
    const d = a.city === p.city ? 0 : travelDays(p.city, a.city);
    return g.day + d <= a.day && a.day - g.day - d < 14;
  }) : undefined;
  if (lot) {
    if (lot.city === p.city) return stay(g, p, lot.day - g.day);
    if (travel(g, p, lot.city)) return;
  }
  // Sonst zum attraktivsten Ort: Ware am Markt oder eine Pflanzung.
  let best = '', bestV = 0;
  for (const c of [...MARKETS, ...PLANTATIONS]) {
    if (c === p.city) continue;
    let v = 0;
    if (CITY[c].market) {
      v = stockSum(p.stock[c]) * 20 + p.shipments.filter((s) => s.to === c && s.arrive <= g.day + travelDays(p.city, c) + 3).reduce((n, s) => n + s.qty * 20, 0);
    } else {
      v = stockSum(p.stock[c]) * 16;
      const n = owned(g, p, c), free = g.land[c].filter((t) => !t.water && t.owner < 0).length;
      const inv = Math.max(0, rich - 4000 - 60 * Object.values(p.estates).reduce((n, x) => n + x.workers * x.wage, 0));
      if (free > 5) v += Math.min(inv, free * 450) * (n ? 0.5 : 0.35) * Math.max(...Object.values(CITY[c].crops!));
      if (p.estates[c]?.strike) v += n * 300;
    }
    v = (v - travelCost(p.city, c)) / (travelDays(p.city, c) + 8);
    if (v > bestV) { bestV = v; best = c; }
  }
  if (best && travel(g, p, best)) return;
  stay(g, p, 10);

  function managePlantation(g: Game, p: Player, c: string) {
    const e = estate(p, c), payroll = Object.values(p.estates).reduce((n, x) => n + x.workers * x.wage, 0);
    let reserve = 1500 + payroll * 60;
    if (e.strike && cashGold(g, p) > e.workers * 8) setWage(p, c, e.wage + 0.3);
    else if (e.mood < 0.6 && e.wage < 2 && cashGold(g, p) > payroll * 30) setWage(p, c, e.wage + 0.1);
    const ranked = g.land[c].map((t, i) => {
      let crop: CropId = 'kaffee', v = 0;
      for (const k of Object.keys(CITY[c].crops!) as CropId[]) {
        const s = suitability(c, t, k) * CROPS[k].price; if (s > v) { v = s; crop = k; }
      }
      return { i, t, crop, v };
    }).filter((x) => !x.t.water).sort((a, b) => b.v - a.v);
    // Ausgelaugte Böden brachlegen, bis sie sich erholt haben.
    for (const x of ranked) if (x.t.owner === me && x.t.crop && x.t.soil < 0.65) plant(g, p, c, x.i, null);
    for (const x of ranked) {
      if (x.t.owner === me && !x.t.crop && x.t.soil > 0.8 && cashGold(g, p) > reserve) plant(g, p, c, x.i, x.crop);
      if (x.t.owner < 0 && x.v > 10 && cashGold(g, p) > reserve + parcelPrice(g, c) + SEED_COST + 90 &&
        buyParcel(g, p, c, x.i)) { plant(g, p, c, x.i, x.crop); reserve += REF_WAGE * 75; }
    }
    const n = plantedCount(g, p, c);
    if (n > e.workers || n < e.workers * 0.8) setWorkers(g, p, c, n);
    const s = stockAt(p, c), to = nearestMarket(c);
    for (const k of CROP_IDS) if (s[k] >= 1) ship(g, p, c, to, k, s[k], true);
  }
}
