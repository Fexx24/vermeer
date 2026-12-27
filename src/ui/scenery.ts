// Zeichnet die Pflanzung aus gerenderten Böden und Pflanzen zusammen.
import { GROW_DAYS, H, W, type Game } from '../engine/game';

const T = 100, imgs = new Map<string, HTMLImageElement>(), grounds = new Map<string, HTMLCanvasElement>();
const PLANTS = ['kaffee', 'tee', 'kakao', 'tabak', 'baumwolle', 'young'], GROUND = ['dry', 'lush', 'water', 'erde', 'gut', 'gut_trocken'];
export const SPRITES = [...GROUND, ...PLANTS.map((n) => `p_${n}`)];
export const pic = (n: string) => `./img/${n}.${GROUND.includes(n) ? 'jpg' : 'webp'}`;

/** Bild der Pflanzung und die Kamera, mit der es gerendert wurde (tools/render/scenes3.py, feldcam). */
export const FARM = { w: 1200, h: 1000 };
const DRY = new Set(['smyrna', 'alexandria']);
/** Feldkoordinate (0..12, 0..8 von hinten nach vorn) auf das Bild; das dritte Ergebnis ist die Breite einer Parzelle dort. */
export function project(u: number, v: number): [number, number, number] {
  const far = H - v, w = 1 + far / 24, k = 1120 / 12 / w;
  return [600 + (u - 6) * k, (958.7 - 53.34 * far) / w, k];
}
let ready = false;
export const sceneryReady = Promise.all(SPRITES.map(async (n) => {
  const i = new Image(); i.src = pic(n); imgs.set(n, i); await i.decode();
})).then(() => { ready = true; });

const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, x: c.getContext('2d')! }; };
/** Legt ein Bild nur dort auf, wo die Maske deckt. */
function masked(img: CanvasImageSource, mask: CanvasImageSource) {
  const { c, x } = canvas(W * T, H * T);
  x.drawImage(img, 0, 0, W * T, H * T); x.globalCompositeOperation = 'destination-in'; x.imageSmoothingQuality = 'high'; x.drawImage(mask, 0, 0, W * T, H * T); return c;
}
function ground(g: Game, city: string): HTMLCanvasElement {
  const land = g.land[city], key = city + land.map((t) => (t.water ? 1 : 0)).join('') + land[5].moist, hit = grounds.get(key);
  if (hit) return hit;
  const { c, x } = canvas(W * T, H * T);
  x.drawImage(imgs.get('dry')!, 0, 0, W * T, H * T);
  // Feuchte als weich vergrößerte Maske
  const m = canvas(W, H), d = m.x.createImageData(W, H);
  land.forEach((t, i) => { d.data[i * 4 + 3] = 255 * Math.min(1, Math.max(0, t.moist * 1.35 - 0.2)); });
  m.x.putImageData(d, 0, 0); x.drawImage(masked(imgs.get('lush')!, m.c), 0, 0);
  // Wasserlauf mit runden Ufern
  const river = (grow: number) => {
    const r = canvas(W * T, H * T); r.x.lineCap = 'round'; r.x.lineWidth = T * 0.76 + grow;
    land.forEach((t, i) => {
      if (!t.water) return;
      const a = i % W, b = Math.floor(i / W), wob = (n: number) => Math.sin(n * 12.9898) * 7, px = (q: number, s: number) => (q + 0.5) * T + wob(s);
      const line = (a2: number, b2: number, j: number) => { r.x.beginPath(); r.x.moveTo(px(a, i), px(b, i + 7)); r.x.lineTo(px(a2, j), px(b2, j + 7)); r.x.stroke(); };
      line(a, b, i);
      if (b === 0) line(a, -1, i); if (b === H - 1) line(a, H, i);
      if (a < W - 1 && b < H - 1 && land[i + 1].water && land[i + W].water && land[i + W + 1].water) r.x.fillRect((a + 0.5) * T, (b + 0.5) * T, T, T);
      for (const [q, s] of [[1, 0], [0, 1]]) { const j = (b + s) * W + a + q; if (a + q < W && b + s < H && land[j].water) line(a + q, b + s, j); }
    });
    return r.c;
  };
  x.save(); x.globalAlpha = 0.55; x.shadowColor = '#2a1a0c'; x.shadowBlur = 14; x.drawImage(masked(imgs.get('dry')!, river(18)), 0, 0); x.restore();
  x.drawImage(masked(imgs.get('water')!, river(0)), 0, 0);
  if (grounds.size > 6) grounds.clear(); grounds.set(key, c); return c;
}
/** Legt den flachen Boden zeilenweise in die Perspektive der Kamera. */
function tilt(flat: HTMLCanvasElement, Q: number): HTMLCanvasElement {
  const { c, x } = canvas(FARM.w * Q, FARM.h * Q), top = Math.floor(project(0, 0)[1] * Q), end = Math.ceil(project(0, H)[1] * Q);
  x.imageSmoothingQuality = 'high';
  for (let y = top; y < end; y++) {
    // y = (958.7 - 53.34 f) / (1 + f / 24) nach f aufgelöst
    const f = (958.7 - y / Q) / (y / Q / 24 + 53.34), v = Math.min(H, Math.max(0, H - f)), [l, , k] = project(0, v);
    x.drawImage(flat, 0, Math.min(H * T - 1, v * T), W * T, 1, l * Q, y, k * 12 * Q, 1);
  }
  // Ränder weich in die Umgebung auslaufen lassen
  x.globalCompositeOperation = 'destination-out'; x.filter = 'none';
  const fade = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => {
    const n = 14 * Q; for (let i = 0; i < 7; i++) { x.strokeStyle = `rgba(0,0,0,${0.32 - i * 0.04})`; x.lineWidth = n / 5; x.beginPath(); x.moveTo(x0 + nx * i * n / 7, y0 + ny * i * n / 7); x.lineTo(x1 + nx * i * n / 7, y1 + ny * i * n / 7); x.stroke(); }
  };
  const [a, b] = project(0, 0), [d, e] = project(12, 0), [f2, g2] = project(0, H), [h2] = project(12, H), q = (n: number) => n * Q;
  fade(q(a), q(b), q(d), q(e), 0, 1); fade(q(a), q(b), q(f2), q(g2), 1, 0); fade(q(d), q(e), q(h2), q(g2), -1, 0); fade(q(f2), q(g2), q(h2), q(g2), 0, -1);
  return c;
}
const rnd = (n: number) => { const s = Math.sin(n * 78.233 + 12.9) * 43758.5453; return s - Math.floor(s); };
export function paintFarm(el: HTMLCanvasElement, g: Game, city: string) {
  if (!ready) { void sceneryReady.then(() => el.isConnected && paintFarm(el, g, city)); return; }
  const Q = el.width / FARM.w, x = el.getContext('2d')!, land = g.land[city]; x.imageSmoothingQuality = 'high';
  x.drawImage(imgs.get(DRY.has(city) ? 'gut_trocken' : 'gut')!, 0, 0, el.width, el.height);
  // Bestellte Felder bekommen Furchen, danach kippt alles in die Perspektive.
  const flat = canvas(W * T, H * T); flat.x.drawImage(ground(g, city), 0, 0);
  const soil = imgs.get('erde')!, s = soil.naturalWidth / 3;
  land.forEach((t, i) => { if (t.crop) flat.x.drawImage(soil, (i % 3) * s, (Math.floor(i / W) % 3) * s, s, s, (i % W) * T, Math.floor(i / W) * T, T, T); });
  x.drawImage(tilt(flat.c, Q), 0, 0);
  // Jede Pflanze steht einzeln, von hinten nach vorn.
  for (let row = 0; row < H * 3; row++) for (let col = 0; col < W * 3; col++) {
    const i = Math.floor(row / 3) * W + Math.floor(col / 3), t = land[i]; if (!t.crop) continue;
    const n = row * 36 + col, age = g.day - t.planted, grown = Math.min(1, age / GROW_DAYS), young = grown < 0.3;
    const [px, py, k] = project((col + 0.5 + (rnd(n) - 0.5) * 0.22) / 3, (row + 0.62 + (rnd(n + 7) - 0.5) * 0.16) / 3);
    const size = k * (young ? 0.75 + grown * 1.6 : 0.52 + 0.5 * grown) * (0.92 + rnd(n + 3) * 0.16) * (0.8 + 0.2 * Math.min(1, t.soil * 1.3));
    const im = imgs.get(`p_${young ? 'young' : t.crop}`)!, cw = im.naturalWidth / 4, ch = im.naturalHeight;
    x.drawImage(im, Math.floor(rnd(n + 11) * 4) * cw, 0, cw, ch, (px - size * 0.3) * Q, (py - size * 0.68) * Q, size * 0.6 * Q, size * 0.8 * Q);
  }
}
