// Kleine synthetische Geräusche: Feder, Glocke, Schiffshorn, Lok. Alle Tonfolgen sind eigene.
let ac: AudioContext | null = null;
export let soundOn = (() => { try { return localStorage.getItem('kontor-ton') !== '0'; } catch { return true; } })();
export function toggleSound() { soundOn = !soundOn; try { localStorage.setItem('kontor-ton', soundOn ? '1' : '0'); } catch { /* egal */ } }
/** Gemeinsamer Tonkontext; darf erst nach einer Berührung entstehen. */
export function audio(): AudioContext | null { return ac; }
export function unlock() { try { ac ??= new AudioContext(); if (ac.state === 'suspended') void ac.resume(); } catch { /* kein Ton verfügbar */ } }
function tone(f: number, at: number, len: number, vol = 0.035, type: OscillatorType = 'triangle') {
  if (!soundOn) return;
  try {
    unlock(); if (!ac) return;
    const o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + at;
    o.type = type; o.frequency.value = f; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
  } catch { /* kein Ton verfügbar */ }
}
export const beep = () => tone(230, 0, 0.025, 0.09);
export const confirm = () => { tone(300, 0, 0.03, 0.1); tone(1560, 0.03, 0.12, 0.03, 'sine'); };
export const tick = () => tone(900 + Math.random() * 500, 0, 0.007, 0.05);
export const gavel = () => { tone(150, 0, 0.05, 0.08); tone(110, 0.13, 0.07, 0.08); };
export const horn = () => { tone(98, 0, 0.38, 0.05, 'sawtooth'); tone(98, 0.5, 0.55, 0.05, 'sawtooth'); };
export const chuff = () => { for (let i = 0; i < 9; i++) tone(70 + (i % 2) * 22, i * 0.19, 0.05, 0.07, 'sawtooth'); };
export const jingle = (good: boolean) => (good ? [392, 523, 494, 659] : [330, 294, 311, 208]).forEach((f, i) => tone(f, i * 0.13, 0.22, 0.06, 'sine'));
export const bell = () => { tone(2093, 0, 0.5, 0.03, 'sine'); tone(4186, 0, 0.25, 0.012, 'sine'); };
