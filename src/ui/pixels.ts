// Eigene Pixelgrafik: Palette, Sprites, Landkarte, Reiseszene, Titelbild, gerasterte Gemälde.
import { LAND } from './worldmap';

export const PAL = ['#14121f', '#ebe6d2', '#8f3a3c', '#62aaa2', '#7b4a88', '#569447', '#30347c', '#dbd077',
  '#ad6a30', '#5e4418', '#cb827b', '#48484f', '#7d7d86', '#a6dc90', '#7f86d4', '#b2b2b9'];
const RGB = PAL.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Wählt per Rasterpunkt zwischen zwei Farben; k = Anteil der zweiten. */
const dith = (x: number, y: number, k: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 < k;
const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingEnabled = false; return { c, x };
};
type Ctx = CanvasRenderingContext2D;
const box = (x: Ctx, col: number, a: number, b: number, w: number, h: number) => { x.fillStyle = PAL[col]; x.fillRect(Math.round(a), Math.round(b), w, h); };
/** Zeichnet Sprite-Zeilen; jede Ziffer (hex) ist eine Palettenfarbe, Punkt ist durchsichtig. */
function sprite(x: Ctx, rows: string[], a: number, b: number) {
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') box(x, parseInt(ch, 16), a + i, b + j, 1, 1); }));
}

// ---- Felder der Pflanzung (12 x 12) ----
const CROPS: Record<string, string[]> = {
  kaffee: ['.....d......', '...dd5dd....', '..d525d5d...', '.dd55d525d..', '.d5d25d55d..', '..d55d52dd..', '.d25d55d5d..', '..dd5525d...', '....d9d.....', '.....9......', '....999.....'],
  tee: ['............', '...d..d.....', '..d5dd5d.d..', '.d55d555d5d.', '.5d5555d555.', 'd555d55555d.', '55d5555d5555', '5555d555d555', '.5599559955.', '...9....9...'],
  kakao: ['...55dd55...', '.55d5555d55.', '55d55dd55d55', '.5.8.55.8.5.', '...8.98.8...', '..888998....', '...8.998....', '.....99.8...', '.....99888..', '.....99.8...', '....9999....'],
  tabak: ['.....a......', '....a7a.....', '.....5......', '.dd..5..dd..', 'd55d.5.d55d.', '.d555555dd..', '...dd5dd....', '.dd5555555d.', 'd55dd5dd55d.', '.dd..5..dd..', '....995.....'],
  baumwolle: ['...11.......', '..1111..11..', '..1f11.1111.', '...55..1f11.', '.11.5...55..', '1111.5.5....', '1f11.55.11..', '.55..5.1111.', '..5555.1f11.', '.....5555...', '.....5......'],
};
const YOUNG = ['', '', '', '', '', '', '....d.d.....', '.....5......', '..d..5..d...', '...d55.d....', '.....555....'];

export function spriteCss(): string {
  const url = (c: HTMLCanvasElement) => `url(${c.toDataURL()})`; let css = '';
  for (const [k, rows] of [...Object.entries(CROPS), ['young', YOUNG] as const]) {
    const { c, x } = canvas(12, 12); sprite(x, rows, 0, 0); css += `.crop.${k}{background-image:${url(c)}}`;
  }
  for (let m = 0; m < 5; m++) { // Boden von trocken bis nass
    const { c, x } = canvas(12, 12);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) box(x, dith(i, j, m / 4) ? 5 : 8, i, j, 1, 1);
    css += `.m${m}{background-image:${url(c)}}`;
  }
  css += '.water{animation:wave 1.2s steps(1) infinite}@keyframes wave{';
  for (let f = 0; f < 2; f++) {
    const { c, x } = canvas(12, 12); box(x, 6, 0, 0, 12, 12);
    for (const [i, j] of [[1, 2], [7, 5], [3, 9]]) { box(x, 14, (i + f * 2) % 12, j, 3, 1); box(x, 14, (i + 3 + f * 2) % 12, j - 1, 2, 1); }
    css += `${f ? '50%' : '0%,100%'}{background-image:${url(c)}}`;
  }
  return css + '}';
}

// ---- Landkarte in groben Blöcken ----
export const MAP_BOX = { x: -60, y: -60, w: 1000, h: 800 };
let mapUrl = '';
export function mapImage(): string {
  if (mapUrl) return mapUrl;
  const S = 4, w = MAP_BOX.w / S, h = MAP_BOX.h / S, a = canvas(w, h), b = canvas(w, h);
  a.x.scale(1 / S, 1 / S); a.x.translate(-MAP_BOX.x, -MAP_BOX.y); a.x.fill(new Path2D(LAND));
  const d = a.x.getImageData(0, 0, w, h).data;
  const land = (i: number, j: number) => i >= 0 && j >= 0 && i < w && j < h && d[(j * w + i) * 4 + 3] > 110;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const L = land(i, j), coast = L && (!land(i - 1, j) || !land(i + 1, j) || !land(i, j - 1) || !land(i, j + 1));
    const lat = 68 - (MAP_BOX.y + j * S) / 6, dry = Math.max(0, 1 - Math.abs(Math.abs(lat) - 23) / 11) * 0.9;
    const shore = !L && (land(i - 1, j) || land(i, j - 1) || land(i + 1, j) || land(i, j + 1));
    box(b.x, coast ? 7 : L ? (dith(i, j, dry) ? 8 : 5) : shore ? 0 : j % 6 === 0 && (i + (j % 12) * 2) % 12 < 2 ? 14 : 6, i, j, 1, 1);
  }
  return (mapUrl = b.c.toDataURL());
}

// ---- Gemälde auf 16 Farben gerastert ----
const cache = new Map<string, string>();
async function reduce(src: string, W: number): Promise<string> {
  const key = src + W, hit = cache.get(key); if (hit) return hit;
  const im = new Image(); im.src = src; await im.decode();
  const w = W, h = Math.round((W * im.naturalHeight) / im.naturalWidth), { c, x } = canvas(w, h);
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h);
  const D = x.getImageData(0, 0, w, h), d = D.data, e = Float32Array.from(d);
  for (let p = 0; p < w * h; p++) for (let k = 0; k < 3; k++) e[p * 4 + k] = (e[p * 4 + k] - 118) * 1.18 + 126;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const p = (j * w + i) * 4; let best = 0, bd = 1e9;
    RGB.forEach((q, n) => { const t = (q[0] - e[p]) ** 2 * 0.9 + (q[1] - e[p + 1]) ** 2 * 1.4 + (q[2] - e[p + 2]) ** 2 * 0.7; if (t < bd) { bd = t; best = n; } });
    for (let k = 0; k < 3; k++) {
      const err = (e[p + k] - RGB[best][k]) * 0.8; d[p + k] = RGB[best][k];
      if (i + 1 < w) e[p + 4 + k] += err * 0.44;
      if (j + 1 < h) { if (i) e[p + (w - 1) * 4 + k] += err * 0.19; e[p + w * 4 + k] += err * 0.31; if (i + 1 < w) e[p + (w + 1) * 4 + k] += err * 0.06; }
    }
  }
  x.putImageData(D, 0, 0); const u = c.toDataURL(); cache.set(key, u); return u;
}
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
export const artTag = (src: string, w: number, alt = '') => `<img class="px" src="${cache.get(src + w) ?? BLANK}" data-art="${src}" data-w="${w}" alt="${alt}">`;
export function developArt(root: ParentNode) {
  for (const el of root.querySelectorAll<HTMLImageElement>('img[data-art]')) {
    const s = el.dataset.art!, w = +el.dataset.w!;
    if (!cache.has(s + w)) reduce(s, w).then((u) => { el.src = u; }).catch(() => { el.src = s; });
  }
}

// ---- Reiseszene ----
const SHIP = ['..............22.....22...............', '..............22.....22...............', '..............11.....11...............', '..............22.....22...............', '..............22.....22......1........', '..........11111111111111111..1........', '..........1616161616161611..11........', '........1111111111111111111111........', '1.......1616161616161616161611.......1', '11111111111111111111111111111111111111', '.2222222222222222222222222222222222222', '..77777777777777777777777777777777777.', '..2222222222222222222222222222222222..', '...22222222222222222222222222222222...'];
const LOCO = ['...cc...........', '...cc....bbbbbbb', '...cc..c.b77b77b', '.bbbbbbbbb77b77b', 'bbbbbbbbbbbbbbbb', 'b2222222222222bb', 'bbbbbbbbbbbbbbbb', '.cc..cc..ccc.cc.', 'c77cc77cc777c77c', '.cc..cc..ccc.cc.'];
const WAGON = ['................', '222222222222222.', '2..............2', '2.77.77.77.77..2', '2.77.77.77.77..2', '2222222222222222', '2777777777777772', '2222222222222222', '..cc........cc..', '..cc........cc..'].map((r) => r.replace(/^2\.(.*)\.2$/, '22$122').replace(/2\.77\.77\.77\.77\.\.2/, '2277277277277222').replace(/2\.{14}2/, '2222222222222222'));
export function drawVoyage(x: Ctx, sea: boolean, k: number, t: number) {
  const W = 240, H = 84;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i += 1) box(x, dith(i, j, (j - 8) / 48) ? 10 : 4, i, j, 1, 1);
  for (let j = -9; j <= 9; j++) { const r = Math.round(Math.sqrt(81 - j * j)); box(x, 7, 186 - r, 34 + j, r * 2, 1); }
  if (sea) {
    box(x, 6, 0, 54, W, 30);
    const sx = -40 + k * (W + 44), bob = Math.round(Math.sin(t / 260));
    sprite(x, SHIP, sx, 44 + bob);
    for (let n = 0; n < 6; n++) box(x, n % 2 ? 15 : 12, sx + 16 - n * 7 - (t / 90) % 7, 41 - n * 3, 3 + n, 2);
    for (let n = 0; n < 60; n++) { const y = 56 + ((n * 7) % 27), q = ((n * 53 + t / (40 - (y - 50) / 2)) % (W + 10)) - 5; box(x, n % 3 ? 14 : 3, q, y, 3 + (y > 70 ? 3 : 0), 1); }
  } else {
    for (let i = 0; i < W; i++) { const y = 46 + Math.round(5 * Math.sin((i + t / 70) / 19) + 3 * Math.sin((i + t / 70) / 7.3)); box(x, 9, i, y, 1, 60); }
    box(x, 5, 0, 60, W, 24);
    for (let n = 0; n < 9; n++) { const q = W - ((n * 31 + t / 14) % (W + 20)); box(x, 0, q, 42, 1, 19); box(x, 0, q - 2, 44, 5, 1); }
    box(x, 12, 0, 71, W, 1); for (let i = 0; i < W; i += 6) box(x, 9, i - (t / 14) % 6, 72, 3, 2);
    const q = W - k * (W + 86);
    sprite(x, LOCO, q, 61); for (let n = 1; n < 4; n++) sprite(x, WAGON, q + n * 17, 61);
    for (let n = 0; n < 7; n++) box(x, n % 2 ? 1 : 15, q + 3 + n * 6 + (t / 60) % 6, 57 - n * 2, 3 + n, 2);
  }
}

// ---- Titelbild: Hafenspeicher bei Nacht, gefasst wie ein Gemälde ----
export function drawTitle(x: Ctx, t: number) {
  const W = 200, H = 150, HZ = 98;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const c = j < HZ ? (j < 50 ? (dith(i, j, j / 60) ? 6 : 0) : j < 78 ? (dith(i, j, (j - 50) / 28) ? 4 : 6) : dith(i, j, (j - 78) / 22) ? 10 : 4) : dith(i, j, (j - HZ) / 60) ? 0 : 6;
    box(x, c, i, j, 1, 1);
  }
  for (let n = 0; n < 26; n++) if ((n + Math.floor(t / 600)) % 9) box(x, n % 4 ? 15 : 1, (n * 71) % W, (n * 37) % 46, 1, 1);
  for (let j = -10; j <= 10; j++) { const r = Math.round(Math.sqrt(100 - j * j)); box(x, 7, 48 - r, 32 + j, r * 2, 1); }
  // Speicherhäuser mit Treppengiebeln
  for (let n = 0; n < 6; n++) {
    const a = 82 + n * 21, h = 34 + ((n * 13) % 17), y = HZ - h;
    box(x, n % 2 ? 2 : 9, a, y, 20, h);
    for (let s = 0; s < 4; s++) box(x, n % 2 ? 2 : 9, a + 2 + s * 2, y - 3 * (s + 1), 16 - s * 4, 3);
    for (let r = 0; r < Math.floor(h / 9); r++) for (let q = 0; q < 3; q++) box(x, (n * 7 + r * 5 + q * 3 + Math.floor(t / 2400)) % 5 < 2 ? 7 : 0, a + 3 + q * 6, y + 4 + r * 9, 3, 5);
    box(x, 0, a + 9, y - 8, 2, 4);
  }
  sprite(x, SHIP, 22, HZ - 11 + Math.round(Math.sin(t / 700)));
  for (let n = 0; n < 7; n++) box(x, n % 2 ? 12 : 11, 37 + n * 5 + (t / 160) % 5, HZ - 15 - n * 4, 3 + n, 2);
  // Kran
  box(x, 0, 74, HZ - 48, 2, 48); box(x, 0, 52, HZ - 48, 30, 2); box(x, 0, 55, HZ - 46, 1, 14 + Math.round(3 * Math.sin(t / 900))); box(x, 8, 52, HZ - 32 + Math.round(3 * Math.sin(t / 900)), 7, 6);
  for (let n = 0; n < 46; n++) { const y = HZ + 3 + ((n * 11) % 48); box(x, n % 5 === 0 ? 7 : 14, ((n * 47 + t / 110) % (W + 8)) - 4, y, 2 + (n % 4), 1); }
  // Goldrahmen
  for (let r = 0; r < 7; r++) { const c = [9, 8, 7, 8, 7, 8, 9][r]; box(x, c, r, r, W - 2 * r, 1); box(x, c, r, H - 1 - r, W - 2 * r, 1); box(x, c, r, r, 1, H - 2 * r); box(x, c, W - 1 - r, r, 1, H - 2 * r); }
}
