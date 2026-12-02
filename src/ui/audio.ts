// Tiny WebAudio synth so the prototype has juicy feedback without audio assets.
let ac: AudioContext | null = null;
let muted = false;

export function setMuted(m: boolean) {
  muted = m;
}

function ctx(): AudioContext | null {
  if (muted) return null;
  if (!ac) {
    try {
      ac = new AudioContext();
    } catch {
      return null;
    }
  }
  if (ac.state === 'suspended') void ac.resume();
  return ac;
}

function tone(freq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.07, delay = 0, slide = 0) {
  const a = ctx();
  if (!a) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

// Pentatonic ladder so rising sequences always sound pleasant.
const PENTA = [0, 2, 4, 7, 9];
function note(step: number, base = 392) {
  const oct = Math.floor(step / 5);
  const semi = PENTA[((step % 5) + 5) % 5] + 12 * oct;
  return base * Math.pow(2, semi / 12);
}

export const sfx = {
  select: () => tone(880, 0.05, 'sine', 0.04),
  place: () => { tone(180, 0.08, 'square', 0.04); tone(520, 0.06, 'triangle', 0.04, 0.01); },
  burn: () => tone(300, 0.25, 'sawtooth', 0.03, 0, -220),
  line: (i: number) => { tone(note(i, 330), 0.18, 'triangle', 0.06); tone(note(i + 2, 330), 0.18, 'sine', 0.03, 0.03); },
  chips: (i: number) => tone(note(Math.min(i, 14), 523), 0.07, 'sine', 0.035),
  mult: (i: number) => tone(note(Math.min(i, 14), 262), 0.1, 'square', 0.03),
  xmult: () => { tone(196, 0.22, 'sawtooth', 0.05, 0, 200); tone(392, 0.22, 'square', 0.03, 0.05, 200); },
  gold: () => { tone(1320, 0.08, 'sine', 0.05); tone(1760, 0.12, 'sine', 0.04, 0.06); },
  total: () => { [0, 2, 4, 7].forEach((s, i) => tone(note(s + 5, 262), 0.35, 'triangle', 0.05, i * 0.05)); },
  win: () => { [0, 2, 4, 5, 7, 9].forEach((s, i) => tone(note(s + 5, 262), 0.3, 'triangle', 0.05, i * 0.08)); },
  lose: () => { [4, 3, 1, 0].forEach((s, i) => tone(note(s, 196), 0.45, 'sawtooth', 0.035, i * 0.18)); },
  buy: () => { tone(988, 0.07, 'sine', 0.05); tone(1480, 0.1, 'sine', 0.05, 0.07); },
  error: () => tone(140, 0.15, 'square', 0.04),
  info: () => tone(660, 0.05, 'sine', 0.025),
};
