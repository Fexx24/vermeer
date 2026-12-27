// Zeichnet die Pflanzung aus gerenderten Böden und Pflanzen zusammen.
import { GROW_DAYS, H, W, type Game } from '../engine/game';

const T = 100, imgs = new Map<string, HTMLImageElement>(), grounds = new Map<string, HTMLCanvasElement>();
const NAMES = ['dry', 'lush', 'water', 'kaffee', 'tee', 'kakao', 'tabak', 'baumwolle', 'young'];
export const pic = (n: string) => `./img/${n}.${['dry', 'lush', 'water'].includes(n) ? 'jpg' : 'webp'}`;
let ready = false;
export const sceneryReady = Promise.all(NAMES.map(async (n) => {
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
export function paintFarm(el: HTMLCanvasElement, g: Game, city: string) {
  if (!ready) { void sceneryReady.then(() => el.isConnected && paintFarm(el, g, city)); return; }
  const x = el.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(ground(g, city), 0, 0);
  g.land[city].forEach((t, i) => {
    if (!t.crop) return;
    const a = (i % W) * T, b = Math.floor(i / W) * T, age = (g.day - t.planted) / GROW_DAYS;
    x.save(); x.translate(a + T / 2, b); if ((i * 7) % 3 === 1) x.scale(-1, 1); x.globalAlpha = 0.55 + 0.45 * Math.min(1, t.soil * 1.4);
    x.shadowColor = '#0008'; x.shadowBlur = 6; x.shadowOffsetY = 3;
    const put = (n: string, k = 1) => x.drawImage(imgs.get(n)!, -57 * k, -25 + (1 - k) * 60, 114 * k, 133 * k);
    put(age >= 1 ? t.crop : 'young'); x.restore();
    if (age > 0.35 && age < 1) { x.save(); x.globalAlpha = (age - 0.35) / 0.65; x.translate(a + T / 2, b); x.drawImage(imgs.get(t.crop)!, -57, -25, 114, 133); x.restore(); }
  });
}
