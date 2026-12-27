// Eigene kleine Klavierstücke im Stil der Zeit, gespielt mit Flügelaufnahmen (Salamander Grand Piano, CC BY 3.0).
import { audio } from './sound';

export type Mood = 'stadt' | 'tropen' | 'hotel' | 'saal';
type Style = 'walzer' | 'rag' | 'habanera' | 'arpeggio' | 'puls';
/** bar = Achtel je Takt, tempo = Viertel je Minute, mel: Note/Länge in Achteln, Takte mit | getrennt. */
interface Piece { bar: number; tempo: number; style: Style; vol: number; chords: string; mel: string }
export const PIECES: Record<string, Piece> = {
  kontorwalzer: {
    bar: 6, tempo: 148, style: 'walzer', vol: 0.8,
    chords: 'Gm Gm D7 D7 D7 D7 Gm Gm G7 G7 Cm Cm Gm D7 Gm Gm Bb Bb F7 F7 F7 F7 Bb Bb Bb Bb7 Eb Eb Gm D7 Gm D7',
    mel: `d5/4 eb5/1 d5/1|bb4/4 g4/2|c5/4 d5/1 c5/1|a4/6|c5/4 d5/1 c5/1|a4/4 f#4/2|bb4/4 c5/1 bb4/1|g4/6|f5/4 g5/1 f5/1|d5/4 b4/2|eb5/4 f5/1 eb5/1|c5/6|bb4/2 d5/2 g5/2|f#5/2 eb5/2 c5/2|g5/4 d5/2|g4/6|
      f5/2 d5/2 bb4/2|d5/4 f5/2|eb5/2 c5/2 a4/2|c5/6|g5/2 eb5/2 c5/2|a4/4 c5/2|d5/4 c5/1 d5/1|bb4/6|bb5/2 f5/2 d5/2|ab5/4 f5/2|g5/4 f5/1 eb5/1|g5/6|d5/2 g5/2 bb5/2|a5/2 f#5/2 c5/2|bb4/2 d5/2 g4/2|a4/4 f#4/2`,
  },
  hafenrag: {
    bar: 8, tempo: 168, style: 'rag', vol: 0.72,
    chords: 'F F C7 C7 C7 C7 F F F7 F7 Bb Bbm F D7 G7/C7 F Bb Bb F7 F7 F7 F7 Bb Bb7 Eb Edim Bb G7 C7 F7 Bb C7',
    mel: `a4/1 c5/2 a4/1 c5/2 d5/1 c5/1|a4/1 c5/2 f5/3 -/2|g4/1 bb4/2 g4/1 bb4/2 c5/1 bb4/1|g4/1 bb4/2 e5/3 -/2|e5/1 d5/1 c5/1 bb4/2 g4/1 a4/1 bb4/1|c5/1 e5/2 g5/3 -/2|f5/1 e5/1 f5/1 c5/2 a4/1 c5/2|f5/4 c5/2 -/2|
      a5/1 g5/1 f5/1 eb5/2 c5/1 d5/1 eb5/1|f5/1 a5/2 f5/3 -/2|d5/1 f5/2 bb5/1 a5/1 g5/1 f5/2|db5/1 f5/2 bb5/3 ab5/2|c5/1 f5/2 a5/1 g5/1 f5/1 c5/2|f#5/1 a5/2 f#5/1 d5/2 c5/2|b4/1 d5/2 f5/1 e5/1 d5/1 c5/1 bb4/1|a4/1 c5/1 f5/2 f4/2 -/2|
      f5/3 d5/1 f5/2 g5/2|f5/1 d5/2 bb4/3 -/2|eb5/3 c5/1 eb5/2 f5/2|eb5/1 c5/2 a4/3 -/2|c5/1 c#5/1 d5/1 eb5/2 f5/1 g5/1 a5/1|g5/2 f5/1 eb5/3 c5/2|d5/1 f5/2 bb5/3 a5/2|ab5/4 f5/4|
      g5/1 bb5/2 g5/1 eb5/2 g5/2|g5/1 bb5/2 g5/1 e5/2 g5/2|f5/1 bb5/2 f5/1 d5/2 f5/2|b4/1 d5/1 f5/1 g5/3 f5/2|e5/1 g5/2 e5/1 c5/2 bb4/2|a4/1 c5/1 eb5/1 f5/3 a4/2|bb4/1 d5/1 f5/1 bb5/3 -/2|bb4/2 c5/2 e5/2 g5/2`,
  },
  suedwind: {
    bar: 8, tempo: 112, style: 'habanera', vol: 0.8,
    chords: 'Dm Dm A7 A7 A7 A7 Dm Dm D7 Gm Gm Dm E7 A7 Dm Dm D D Em A7 Em A7 D D F#7 Bm Bm G Gm D A7 D',
    mel: `a4/3 g#4/1 a4/2 d5/2|f5/6 e5/1 d5/1|c#5/3 d5/1 e5/2 g5/2|e5/8|g5/3 f5/1 e5/2 c#5/2|bb4/6 c#5/1 e5/1|d5/3 c#5/1 d5/2 a4/2|f4/6 -/2|f#5/3 g5/1 a5/2 c5/2|bb4/6 d5/2|g5/3 f5/1 d5/2 bb4/2|a4/6 d5/2|e5/3 d5/1 b4/2 g#4/2|a4/3 bb4/1 c#5/2 e5/2|d5/6 a4/2|d5/4 -/4|
      f#5/3 e5/1 f#5/2 a5/2|d5/6 -/2|g5/3 f#5/1 e5/2 b4/2|c#5/6 -/2|e5/3 d#5/1 e5/2 g5/2|f#5/1 e5/1 c#5/2 a4/4|f#5/3 g5/1 f#5/2 e5/2|d5/8|a#4/2 c#5/2 f#5/2 e5/2|d5/6 b4/2|f#5/2 d5/2 b4/2 d5/2|g5/6 f#5/1 e5/1|d5/3 bb4/1 g4/2 bb4/2|a4/4 f#5/4|e5/2 c#5/2 a4/2 c#5/2|d5/6 -/2`,
  },
  nachtportier: {
    bar: 8, tempo: 74, style: 'arpeggio', vol: 0.75,
    chords: 'Eb Eb Bb7 Eb Cm Ab Fm Bb7 Eb G7 Cm Ab Eb Bb7 Eb Eb',
    mel: `g4/5 bb4/1 eb5/2|d5/3 eb5/1 g5/4|f5/3 eb5/1 d5/2 ab4/2|g4/8|eb5/5 d5/1 c5/2|c5/3 bb4/1 ab4/4|f5/3 eb5/1 c5/2 ab4/2|bb4/6 -/2|bb4/3 eb5/1 g5/2 bb5/2|ab5/3 g5/1 f5/2 d5/2|eb5/5 f5/1 g5/2|c5/8|bb4/3 g4/1 eb5/4|d5/2 f5/2 ab4/4|g4/6 bb4/2|eb5/8`,
  },
  hammerschlag: {
    bar: 8, tempo: 96, style: 'puls', vol: 0.6,
    chords: 'Cm Cm Fm G7 Cm Ab Fm G7',
    mel: '-/2 g4/1 ab4/1 g4/2 eb4/2|-/2 c5/1 b4/1 c5/4|-/2 ab4/1 g4/1 f4/4|b4/2 d5/2 g4/4|-/2 eb5/1 d5/1 eb5/2 c5/2|ab4/4 c5/4|f5/2 eb5/1 d5/1 c5/2 ab4/2|b4/6 -/2',
  },
};
const LISTS: Record<Mood, string[]> = { stadt: ['kontorwalzer', 'hafenrag'], tropen: ['suedwind'], hotel: ['nachtportier'], saal: ['hammerschlag'] };

const PC: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const pitch = (n: string) => { const m = /^([a-g])(#|b)?(\d)$/.exec(n)!; return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const chord = (c: string) => {
  const m = /^([A-G])(#|b)?(m|dim)?(7)?$/.exec(c)!, root = (PC[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12) % 12;
  const tones = m[3] === 'dim' ? [0, 3, 6, 9] : m[3] === 'm' ? [0, 3, 7] : [0, 4, 7]; if (m[4]) tones.push(10);
  return { root, tones };
};
export interface Note { at: number; len: number; midi: number; vel: number }
/** Übersetzt ein Stück in Noten (Zeiten in Achteln). */
export function score(p: Piece): Note[] {
  const out: Note[] = [], put = (at: number, len: number, midi: number, vel: number) => out.push({ at, len, midi, vel });
  p.mel.split('|').forEach((b, i) => {
    let at = i * p.bar;
    for (const t of b.trim().split(/\s+/)) {
      const [n, l] = t.split('/'), len = +l;
      if (n !== '-') { const m = pitch(n); put(at, len * 1.02, m, 0.86 + (at % p.bar === 0 ? 0.1 : 0)); if (p.style === 'rag' && len >= 3) put(at, len, m - 12, 0.5); }
      at += len;
    }
  });
  p.chords.split(' ').forEach((cell, i) => {
    const parts = cell.split('/');
    parts.forEach((name, k) => {
      const { root, tones } = chord(name), at = i * p.bar + (k * p.bar) / parts.length;
      const bass = 36 + ((root - 36 + 120) % 12) + (root < 3 ? 12 : 0), fifth = bass + (tones[2] === 6 ? 6 : 7);
      // Begleitakkord in enger Lage unterhalb der Melodie
      const mid = tones.map((t) => 53 + ((root + t - 53 + 120) % 12)).sort((a, b) => a - b).slice(0, 4);
      const hit = (o: number, len: number, v: number) => mid.forEach((m) => put(at + o, len, m, v));
      if (p.style === 'walzer') { put(at, 2, i % 2 ? fifth - 12 < 36 ? fifth : fifth - 12 : bass, 0.62); hit(2, 1.2, 0.3); hit(4, 1.1, 0.26); }
      else if (p.style === 'rag') { put(at, 1.6, bass, 0.62); hit(2, 1, 0.32); if (parts.length === 1) { put(at + 4, 1.6, fifth, 0.55); hit(6, 1, 0.32); } }
      else if (p.style === 'habanera') { put(at, 2.8, bass, 0.66); put(at + 3, 1, fifth, 0.42); hit(4, 1.7, 0.34); hit(6, 1.5, 0.28); }
      else if (p.style === 'puls') { put(at, 1, bass, 0.6); hit(3, 0.7, 0.24); put(at + 4, 1, bass, 0.4); hit(6, 0.7, 0.24); }
      else [bass, fifth, bass + 12, mid[1], mid[2], mid[1], bass + 12, fifth].forEach((m, k2) => put(at + k2, 3.2, m, k2 ? 0.3 : 0.55));
    });
  });
  return out.sort((a, b) => a.at - b.at);
}

const SAMPLES: [string, number][] = [['ds2', 39], ['fs2', 42], ['a2', 45], ['c3', 48], ['ds3', 51], ['fs3', 54], ['a3', 57], ['c4', 60], ['ds4', 63], ['fs4', 66], ['a4', 69], ['c5', 72], ['ds5', 75], ['fs5', 78], ['a5', 81], ['c6', 84]];
export const SOUND_FILES = SAMPLES.map(([n]) => `./snd/${n}.mp3`);
const bufs = new Map<number, AudioBuffer>();
let loading: Promise<void> | null = null;
const loadAll = (ac: AudioContext) => (loading ??= Promise.all(SAMPLES.map(async ([n, m]) => {
  try { const r = await fetch(`./snd/${n}.mp3`); if (r.ok) bufs.set(m, await ac.decodeAudioData(await r.arrayBuffer())); } catch { /* dann übernimmt der einfache Klang */ }
})).then(() => undefined));

export function playNote(ac: BaseAudioContext, to: AudioNode, n: Note, t: number, sec: number) {
  const v = ac.createGain(), end = t + sec, peak = n.vel * n.vel * 0.55; v.connect(to);
  const best = [...bufs.keys()].sort((a, b) => Math.abs(a - n.midi) - Math.abs(b - n.midi))[0];
  v.gain.setValueAtTime(peak, t); v.gain.setValueAtTime(peak, end); v.gain.setTargetAtTime(0, end, 0.09);
  if (best !== undefined) {
    const s = ac.createBufferSource(); s.buffer = bufs.get(best)!; s.playbackRate.value = 2 ** ((n.midi - best) / 12); s.connect(v); s.start(t); s.stop(end + 0.6);
  } else {
    const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = 440 * 2 ** ((n.midi - 69) / 12);
    v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(peak * 0.5, t); v.gain.exponentialRampToValueAtTime(0.0005, end + 0.4); o.connect(v); o.start(t); o.stop(end + 0.5);
  }
}

const stored = (k: string, d: string) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
export let volume = Math.max(0, Math.min(3, +stored('kontor-musik', '2'))) || 0;
const LEVEL = [0, 1, 2.3, 4.6];
let mood: Mood | null = null, bus: GainNode | null = null, timer = 0, turn = 0;
export function setVolume(v: number) { volume = v; try { localStorage.setItem('kontor-musik', String(v)); } catch { /* egal */ } stop(); if (v) start(); }
function stop() {
  clearInterval(timer); timer = 0; const b = bus, ac = audio(); bus = null;
  if (b && ac) { b.gain.setTargetAtTime(0, ac.currentTime, 0.35); setTimeout(() => b.disconnect(), 2500); }
}
function start() {
  const ac = audio(); if (!ac || !volume || !mood || bus) return;
  const b = ac.createGain(); b.gain.value = LEVEL[volume]; b.connect(ac.destination); bus = b;
  void loadAll(ac).then(() => { if (bus === b) play(ac, b); });
}
function play(ac: AudioContext, b: GainNode) {
  const list = LISTS[mood!], p = PIECES[list[turn++ % list.length]], notes = score(p), unit = 30 / p.tempo;
  const loops = p.style === 'puls' ? 4 : 1, total = p.mel.split('|').length * p.bar, t0 = ac.currentTime + 0.25; let i = 0, lap = 0;
  timer = window.setInterval(() => {
    if (ac.state !== 'running') return;
    while (lap < loops) {
      const n = notes[i], t = t0 + (n.at + lap * total) * unit; if (t > ac.currentTime + 0.6) return;
      // War die App im Hintergrund, werden verpasste Noten übersprungen.
      if (t > ac.currentTime - 0.05) playNote(ac, b, { ...n, vel: n.vel * p.vol ** 0.5 * (0.94 + Math.random() * 0.1) }, Math.max(ac.currentTime, t + Math.random() * 0.012), n.len * unit);
      if (++i >= notes.length) { i = 0; lap++; }
    }
    if (ac.currentTime > t0 + total * loops * unit + 3.5) { clearInterval(timer); if (bus === b) play(ac, b); }
  }, 150);
}
/** Wählt die passende Stimmung; läuft sie schon, spielt das Stück einfach weiter. */
export function music(m: Mood) { if (m === mood && (bus || !volume)) return; if (m !== mood) { mood = m; stop(); } start(); }
/** Nach der ersten Berührung aufrufen: vorher erlaubt der Browser keinen Ton. */
export const begin = () => start();
document.addEventListener('visibilitychange', () => { const ac = audio(); if (!ac) return; if (document.hidden) void ac.suspend(); else void ac.resume(); });
