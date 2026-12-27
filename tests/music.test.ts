import { expect, test, vi } from 'vitest';
vi.stubGlobal('document', { addEventListener() {} });
const { PIECES, score } = await import('../src/ui/music');

test.each(Object.entries(PIECES))('%s: Takte gehen auf, Töne liegen im Umfang', (_, p) => {
  const bars = p.mel.split('|');
  expect(p.chords.split(' ').length).toBe(bars.length);
  bars.forEach((b, i) => expect([i, b.trim().split(/\s+/).reduce((n, t) => n + +t.split('/')[1], 0)]).toEqual([i, p.bar]));
  for (const n of score(p)) { expect(n.midi).toBeGreaterThanOrEqual(35); expect(n.midi).toBeLessThanOrEqual(86); expect(n.at).toBeLessThan(bars.length * p.bar); }
});
