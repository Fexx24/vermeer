// Winkeltreue Mercator-Karte. Die Ausschnitte müssen zu tools/render/map.py passen.
import { CITIES, CITY, PLANTATIONS } from '../engine/data';
import { journey, owned, type Game, type Player } from '../engine/game';
import { esc } from './format';

const merc = (lat: number) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
const LON = -112, K = 1000 / 236, TOP = merc(67);
export const project = (lon: number, lat: number) => ({ x: (lon - LON) * K, y: (TOP - merc(lat)) * K });
const pos = (c: string) => project(CITY[c].lon, CITY[c].lat);
const WORLD_H = (TOP - merc(-42)) * K;
const nw = project(-28, 60), se = project(48, 30);
const EU = { x: nw.x, y: nw.y, w: se.x - nw.x, h: se.y - nw.y };

// Beschriftung abgesetzt vom exakten Ort; auf der Weltkarte mit Zeigerlinie, weil Europa eng ist.
type Lab = [dx: number, dy: number, left?: 1];
const FAR: Record<string, Lab> = {
  hamburg: [46, -26], london: [-34, -10, 1], paris: [-45, 6, 1], wien: [30, -8], florenz: [52, 0], smyrna: [20, -2],
  accra: [-13, 0, 1], batavia: [-13, 0, 1],
};
const NEAR: Record<string, Lab> = { london: [-13, 0, 1], paris: [-13, 0, 1] };
const EUROPE = new Set(['hamburg', 'london', 'paris', 'wien', 'florenz', 'smyrna', 'alexandria']);

const ctrl = (a: string, b: string) => {
  const p = pos(a), q = pos(b); return { p, q, m: { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 - Math.abs(p.x - q.x) * 0.13 } };
};
const path = (a: string, b: string) => { const { p, q, m } = ctrl(a, b); return `M${p.x} ${p.y}Q${m.x} ${m.y} ${q.x} ${q.y}`; };
const along = (a: string, b: string, t: number) => {
  const { p, q, m } = ctrl(a, b), f = (u: number, v: number, w: number) => (1 - t) ** 2 * u + 2 * t * (1 - t) * v + t * t * w;
  return { x: f(p.x, m.x, q.x), y: f(p.y, m.y, q.y) };
};
const inEurope = (q: { x: number; y: number }) => q.x > EU.x && q.x < EU.x + EU.w && q.y > EU.y && q.y < EU.y + EU.h;

export function mapSvg(g: Game, me: Player, target: string | null, europe: boolean): string {
  const s = europe ? EU.w / 1000 : 1, off = europe ? NEAR : FAR, next = new Set(g.auctions.filter((a) => !a.done).slice(0, 3).map((a) => a.city));
  const pins = CITIES.filter((c) => !europe || EUROPE.has(c.id)).map((c) => {
    const q = pos(c.id), [dx, dy, left] = off[c.id] ?? [12, 0], w = c.name.length * 9.5 + 12, tx = left ? dx - w : dx;
    const lands = PLANTATIONS.includes(c.id) ? g.players.filter((p) => owned(g, p, c.id)) : [];
    const far = Math.hypot(dx, dy) > 22, bx = left ? tx - 9 : tx + w + 9;
    return `<g data-act="target" data-arg="${c.id}" class="pin ${c.crops ? 'farm' : 'town'} ${c.id === me.city ? 'here' : ''} ${target === c.id ? 'sel' : ''}" transform="translate(${q.x} ${q.y}) scale(${s})">
      <circle r="26" fill="transparent"/>${far ? `<path class="lead" d="M0 0L${dx} ${dy}"/>` : ''}<circle class="dot" r="6"/>
      <g class="lbl"><rect x="${tx - 4}" y="${dy - 20}" width="${w + 8}" height="40" fill="transparent"/><rect class="tag" x="${tx}" y="${dy - 12}" width="${w}" height="24" rx="3"/><text x="${tx + w / 2}" y="${dy + 5.5}" text-anchor="middle">${c.name}</text>
      ${next.has(c.id) ? `<circle class="mk" cx="${bx}" cy="${dy}" r="6.5"/>` : ''}</g>
      ${lands.map((p, i) => `<rect x="${i * 13 - lands.length * 6.5 + 0.5}" y="10" width="12" height="9" fill="${p.color}" stroke="#fff3da" stroke-width="1.5"/>`).join('')}</g>`;
  }).join('');
  // Spielfiguren: am Ort nebeneinander, unterwegs auf der Route
  const crowd = new Map<string, number>(), order = [...g.players].sort((a, b) => +(a === me) - +(b === me));
  const lines: string[] = [];
  const pawns = order.map((p) => {
    const j = journey(g, p); let q = pos(p.city), dx = 0;
    if (j) { q = along(j.from, j.to, j.t); lines.push(`<path class="trail" d="${path(j.from, j.to)}" stroke="${p.color}" stroke-width="${2.5 * s}" stroke-dasharray="${1 * s} ${7 * s}"/>`); }
    else { const n = crowd.get(p.city) ?? 0, all = g.players.filter((o) => !o.dest && o.city === p.city).length; crowd.set(p.city, n + 1); dx = (n - (all - 1) / 2) * 23; }
    if (europe && !inEurope(q)) return '';
    const k = p === me ? 1.25 : 1;
    return `<g class="pawn ${p === me ? 'me' : ''}" transform="translate(${q.x} ${q.y}) scale(${s})">${p === me ? '<circle class="pulse" r="14"/>' : ''}
      <g transform="translate(${dx} -5) scale(${k})"><path d="M0 0C-3-8-11-12-11-21A11 11 0 1 1 11-21C11-12 3-8 0 0Z" fill="${p.color}"/><text y="-15.5" text-anchor="middle">${p === me ? '★' : esc(p.name.split(' ').pop()![0])}</text></g></g>`;
  }).join('');
  const go = target && target !== me.city ? `<path class="route" d="${path(me.city, target)}" stroke-width="${3.4 * s}" stroke-dasharray="${2 * s} ${8 * s}"/>` : '';
  const box = europe ? `${EU.x} ${EU.y} ${EU.w} ${EU.h}` : `0 0 1000 ${WORLD_H}`;
  return `<svg viewBox="${box}" preserveAspectRatio="xMidYMid slice"><image href="./img/world.jpg" width="1000" height="${WORLD_H}" preserveAspectRatio="none"/>${europe ? `<image href="./img/europe.jpg" x="${EU.x}" y="${EU.y}" width="${EU.w}" height="${EU.h}" preserveAspectRatio="none"/>` : ''}${lines.join('')}${go}${pins}${pawns}</svg>`;
}
