import { PAINTINGS } from '../engine/data';
import { index, type Game } from '../engine/game';
const n0 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
const n2 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (x: number) => n0.format(x);
export const dec = (x: number) => n2.format(x);
export const mark = (x: number) => Math.abs(x) >= 1e7 ? `${n2.format(x / 1e6)}\u00a0Mio.\u00a0M` : Math.abs(x) < 100 ? `${n2.format(x)}\u00a0M` : `${n0.format(x)}\u00a0M`;
/** Goldpreis zum Tageskurs in Mark. */
export const gold = (g: Game, x: number) => mark(x * index(g));
export const pct = (x: number) => `${n0.format(x * 100)} %`;
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const stars = (pid: number) => `<span class="st">${'*'.repeat(PAINTINGS[pid].stars)}<u>${'*'.repeat(5 - PAINTINGS[pid].stars)}</u></span>`;
export const art = (pid: number) => { const p = PAINTINGS[pid]; return `./art/${p.id}.${'ext' in p ? p.ext : 'jpg'}`; };
export function spark(v: number[], w = 120, h = 32): string {
  const lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
  const n = Math.min(v.length, Math.floor(w / 4)), u = v.slice(-n);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" shape-rendering="crispEdges" aria-hidden="true">${u.map((y, i) => { const q = 4 + Math.round(((y - lo) / r) * (h - 6) / 2) * 2; return `<rect x="${i * 4}" y="${h - q}" width="4" height="${q}"/>`; }).join('')}</svg>`;
}
