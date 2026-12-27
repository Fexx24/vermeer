import { PAINTINGS } from '../engine/data';
import { index, type Game } from '../engine/game';
const n0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const n2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (x: number) => n0.format(x);
export const dec = (x: number) => n2.format(x);
export const mark = (x: number) => Math.abs(x) >= 1e7 ? `${n2.format(x / 1e6)} Mio. M` : Math.abs(x) < 100 ? `${n2.format(x)} M` : `${n0.format(x)} M`;
/** Goldpreis zum Tageskurs in Mark. */
export const gold = (g: Game, x: number) => mark(x * index(g));
export const pct = (x: number) => `${n0.format(x * 100)} %`;
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const stars = (pid: number) => '★'.repeat(PAINTINGS[pid].stars) + '☆'.repeat(5 - PAINTINGS[pid].stars);
export const art = (pid: number) => { const p = PAINTINGS[pid]; return `./art/${p.id}.${'ext' in p ? p.ext : 'jpg'}`; };
export function spark(v: number[], w = 120, h = 32): string {
  const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
  const pts = v.map((y, i) => `${((i / Math.max(1, v.length - 1)) * (w - 4) + 2).toFixed(1)},${(h - 3 - ((y - lo) / r) * (h - 6)).toFixed(1)}`);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><polyline points="${pts.join(' ')}"/></svg>`;
}
