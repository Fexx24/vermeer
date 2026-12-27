import { expect, test, vi } from 'vitest';
import SPOTS from '../src/ui/spots.json';
import { CITY } from '../src/engine/data';
vi.stubGlobal('Image', class { src = ''; decode() { return new Promise(() => {}); } });
const { project } = await import('../src/ui/scenery');

test('Feldecken liegen dort, wo die Kamera sie gerendert hat', () => {
  // Punkte aus tools/render/scenes3.py, feldcam
  for (const [u, v, x, y] of [[0, 8, 40, 958.7], [12, 8, 1160, 958.7], [0, 0, 180, 399], [12, 0, 1020, 399], [6, 4, 600, 638.9]]) {
    const p = project(u, v); expect(p[0]).toBeCloseTo(x, 0); expect(p[1]).toBeCloseTo(y, 0);
  }
});
const PICS = Object.keys(import.meta.glob('../public/img/ort_*.jpg'));
test('Jeder Ort hat ein Bild und jede Art von Ort alle Türen', () => {
  for (const c of Object.keys(CITY)) expect(PICS, c).toContain(`../public/img/ort_${c}.jpg`);
  expect(Object.keys(SPOTS.city_mk).sort()).toEqual(['auktion', 'bank', 'handel', 'hotel', 'karte']);
  expect(Object.keys(SPOTS.city_art).sort()).toEqual(['akademie', 'auktion', 'hotel', 'karte']);
  expect(Object.keys(SPOTS.ort_farm).sort()).toEqual(['handel', 'hotel', 'karte', 'pflanzung']);
});
