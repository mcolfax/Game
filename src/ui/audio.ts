// Tiny WebAudio synth so the prototype has juicy feedback and a music bed without audio assets.
let ac: AudioContext | null = null;
let muted = false;
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;

export function setMuted(m: boolean) {
  muted = m;
  if (m) stopMusic();
  else if (musicWanted) startMusic();
}

function ctx(): AudioContext | null {
  if (muted) return null;
  if (!ac) {
    try {
      ac = new AudioContext();
      sfxBus = ac.createGain();
      sfxBus.gain.value = 1;
      sfxBus.connect(ac.destination);
      // Music goes through a gentle low-pass so it sits under the effects.
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2200;
      musicBus = ac.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(lp).connect(ac.destination);
    } catch {
      return null;
    }
  }
  if (ac.state === 'suspended') void ac.resume();
  return ac;
}

function tone(freq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.07, delay = 0, slide = 0, bus: AudioNode | null = sfxBus) {
  const a = ctx();
  if (!a || !bus) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(bus);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

let noiseBuf: AudioBuffer | null = null;
function noise(dur: number, vol: number, filter: BiquadFilterType, freq: number, delay = 0, sweepTo = 0) {
  const a = ctx();
  if (!a || !sfxBus) return;
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = a.currentTime + delay;
  const src = a.createBufferSource();
  src.buffer = noiseBuf;
  const f = a.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, t0);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(sfxBus);
  src.start(t0);
  src.stop(t0 + dur + 0.05);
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
  burn: () => { tone(300, 0.25, 'sawtooth', 0.03, 0, -220); noise(0.3, 0.05, 'bandpass', 1200, 0, 300); },
  line: (i: number) => { tone(note(i, 330), 0.18, 'triangle', 0.06); tone(note(i + 2, 330), 0.18, 'sine', 0.03, 0.03); },
  chips: (i: number) => tone(note(Math.min(i, 14), 523), 0.07, 'sine', 0.035),
  mult: (i: number) => tone(note(Math.min(i, 14), 262), 0.1, 'square', 0.03),
  xmult: (big = false) => {
    tone(196, 0.26, 'sawtooth', 0.05, 0, 200);
    tone(392, 0.26, 'square', 0.03, 0.05, 200);
    tone(98, 0.3, 'sine', big ? 0.12 : 0.07);
    if (big) noise(0.25, 0.05, 'lowpass', 600);
  },
  gold: () => { tone(1320, 0.08, 'sine', 0.05); tone(1760, 0.12, 'sine', 0.04, 0.06); },
  /** A small temple bell when a Spirit Tile's ability fires. */
  spirit: () => { tone(1568, 0.5, 'sine', 0.035); tone(2349, 0.35, 'sine', 0.018, 0.01); tone(784, 0.4, 'triangle', 0.02); },
  /** The Tally already pays the hour: a rising whoosh. */
  fire: () => { noise(0.6, 0.07, 'bandpass', 300, 0, 2400); tone(262, 0.5, 'sawtooth', 0.025, 0.05, 260); },
  /** Debt paid: a stamp thunk and a shower of coins. */
  paid: () => {
    tone(90, 0.18, 'sine', 0.14); noise(0.08, 0.08, 'lowpass', 900);
    [0, 2, 4, 5, 7, 9, 10].forEach((s, i) => tone(note(s + 10, 262), 0.12, 'sine', 0.04, 0.12 + i * 0.045));
  },
  shatter: () => { noise(0.35, 0.08, 'highpass', 3000); tone(2637, 0.12, 'square', 0.02, 0.02); },
  total: () => { [0, 2, 4, 7].forEach((s, i) => tone(note(s + 5, 262), 0.35, 'triangle', 0.05, i * 0.05)); },
  win: () => { [0, 2, 4, 5, 7, 9].forEach((s, i) => tone(note(s + 5, 262), 0.3, 'triangle', 0.05, i * 0.08)); },
  lose: () => { [4, 3, 1, 0].forEach((s, i) => tone(note(s, 196), 0.45, 'sawtooth', 0.035, i * 0.18)); },
  buy: () => { tone(988, 0.07, 'sine', 0.05); tone(1480, 0.1, 'sine', 0.05, 0.07); },
  unlock: () => { [0, 4, 7, 12].forEach((s, i) => { tone(523 * Math.pow(2, s / 12), 0.6, 'sine', 0.04, i * 0.09); }); },
  error: () => tone(140, 0.15, 'square', 0.04),
  info: () => tone(660, 0.05, 'sine', 0.025),
};

// ---------------------------------------------------------------- music
// A slow, generative night-market loop: a low drone, a soft bass walk, and sparse pentatonic plucks
// like distant wind chimes. 'market' mood is a little brighter and busier.

export type Mood = 'night' | 'market' | 'menu';
let musicWanted = false;
let mood: Mood = 'menu';
let timer: number | null = null;
let nextBeat = 0;
let beat = 0;
const BPM: Record<Mood, number> = { menu: 66, night: 72, market: 84 };
const ROOT: Record<Mood, number> = { menu: 98, night: 110, market: 131 };
// Chord roots (in pentatonic steps) cycling every 8 beats.
const PROG = [0, 3, 4, 2];

function mtone(freq: number, dur: number, type: OscillatorType, vol: number, at: number) {
  const a = ac;
  if (!a || !musicBus) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.4, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(musicBus);
  o.start(at);
  o.stop(at + dur + 0.05);
}

function schedule() {
  const a = ac;
  if (!a) return;
  const spb = 60 / BPM[mood];
  while (nextBeat < a.currentTime + 0.6) {
    const t = nextBeat;
    const bar = Math.floor(beat / 8) % PROG.length;
    const root = ROOT[mood];
    const chord = PROG[bar];
    if (beat % 8 === 0) {
      // Drone: root and fifth, very soft, lasting the whole bar.
      mtone(note(chord, root), spb * 8.5, 'sine', 0.05, t);
      mtone(note(chord + 3, root), spb * 8.5, 'sine', 0.03, t);
    }
    if (beat % 4 === 0 || (mood === 'market' && beat % 4 === 2)) mtone(note(chord - 5, root), spb * 1.6, 'triangle', 0.06, t);
    // Chimes: sparse, seeded by the beat so phrases repeat a little.
    const r = Math.sin(beat * 12.9898 + bar * 78.233) * 43758.5453;
    const p = r - Math.floor(r);
    const density = mood === 'market' ? 0.55 : mood === 'night' ? 0.4 : 0.3;
    if (p < density) {
      const step = chord + 5 + Math.floor(p * 13) % 7;
      mtone(note(step, root * 2), spb * 2.2, 'sine', 0.035, t + (p < density / 3 ? spb / 2 : 0));
    }
    nextBeat += spb;
    beat++;
  }
}

export function startMusic() {
  musicWanted = true;
  const a = ctx();
  if (!a || !musicBus) return;
  musicBus.gain.cancelScheduledValues(a.currentTime);
  musicBus.gain.setTargetAtTime(0.55, a.currentTime, 0.8);
  if (timer !== null) return;
  nextBeat = a.currentTime + 0.1;
  timer = window.setInterval(schedule, 150);
}

export function stopMusic(keepWanted = false) {
  if (!keepWanted) musicWanted = false;
  if (ac && musicBus) musicBus.gain.setTargetAtTime(0, ac.currentTime, 0.3);
  if (timer !== null) {
    const t = timer;
    timer = null;
    setTimeout(() => clearInterval(t), 1200);
  }
}

export function setMood(m: Mood) {
  mood = m;
}

/** Briefly lower the music while a Tally is being scored. */
export function duckMusic(on: boolean) {
  if (!ac || !musicBus || timer === null) return;
  musicBus.gain.setTargetAtTime(on ? 0.22 : 0.55, ac.currentTime, 0.25);
}
