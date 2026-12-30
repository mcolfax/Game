// WebAudio: a tiny synth for sound effects, plus the looping theme (when there is one).
// The theme is src/assets/music/theme.mp3. With no such file the game has no music; its controls stay on screen, ready
// for the new song.
const themeUrl = Object.values(import.meta.glob('../assets/music/theme.mp3', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)[0] ?? '';
export const HAS_MUSIC = !!themeUrl;

let ac: AudioContext | null = null;
let muted = false;
let lastError = ''; // the last thing that went wrong, shown in Settings so a silent device can be diagnosed
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
let musicFilter: BiquadFilterNode | null = null;
let lfo: OscillatorNode | null = null;
let lfoCutoff: GainNode | null = null;
let lfoPitch: GainNode | null = null;
const OPEN_HZ = 20000;

export function setMuted(m: boolean) {
  muted = m;
  if (m) stopMusic();
  else if (musicWanted) startMusic();
}

function ctx(): AudioContext | null {
  if (muted) return null;
  if (!ac) {
    try {
      // 'playback' asks for a larger output buffer: a handheld that is busy drawing would otherwise let the
      // small default one run dry, which is heard as crackle.
      ac = new AudioContext({ latencyHint: 'playback' });
      sfxBus = ac.createGain();
      sfxBus.gain.value = 1;
      sfxBus.connect(ac.destination);
      // Music: voices -> musicBus (level) -> musicFilter (the "underwater" low-pass) -> out.
      musicFilter = ac.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.value = OPEN_HZ;
      musicFilter.Q.value = 0.7;
      musicBus = ac.createGain();
      musicBus.gain.value = 0;
      musicBus.connect(musicFilter).connect(ac.destination);
      // A slow wobble for the fail state: sways the filter cutoff and the pitch a little.
      lfo = ac.createOscillator();
      lfo.frequency.value = 0.28;
      lfoCutoff = ac.createGain();
      lfoCutoff.gain.value = 0;
      lfoPitch = ac.createGain();
      lfoPitch.gain.value = 0;
      // Not wired up until a run is lost (see wobble()): an audio parameter with a live input is computed for
      // every sample instead of once per block, which costs a lot of audio-thread time on a handheld, and
      // the pitch input sits on the long music voice.
      lfo.start();
    } catch (e) {
      lastError = `no audio engine: ${e instanceof Error ? e.message : String(e)}`;
      ac = null;
      return null;
    }
  }
  if (ac.state === 'suspended') void ac.resume();
  return ac;
}

function tone(freq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.07, delay = 0, slide = 0, bus: AudioNode | null = sfxBus, attack = 0.01) {
  const a = ctx();
  if (!a || !bus) return;
  const t0 = a.currentTime + delay;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, attack + 0.02));
  o.connect(g).connect(bus);
  o.start(t0);
  o.stop(t0 + Math.max(dur, attack + 0.02) + 0.02);
}

let noiseBuf: AudioBuffer | null = null;
function noise(dur: number, vol: number, filter: BiquadFilterType, freq: number, delay = 0, sweepTo = 0, q = 1, attack = 0.02) {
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
  src.loop = true;
  const f = a.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(dur, attack + 0.01));
  src.connect(f).connect(g).connect(sfxBus);
  // Start somewhere in the buffer, so repeated short clicks don't all sound the same.
  src.start(t0, Math.random() * 0.5);
  src.stop(t0 + dur + 0.05);
}

/** Short ticks scattered over `span` seconds: split-flaps, crackle, rattling coins. */
function clicks(n: number, span: number, vol: number, freq: number, delay = 0) {
  for (let i = 0; i < n; i++) noise(0.014, vol * (0.6 + Math.random() * 0.4), 'bandpass', freq * (0.75 + Math.random() * 0.5), delay + Math.random() * span, 0, 5, 0.002);
}

/** A struck bell or gong: sine partials at inharmonic ratios, the higher ones dying sooner. */
function bell(freq: number, dur: number, vol: number, delay = 0, ratios = [1, 2.76, 5.4, 8.93], decay = [1, 0.6, 0.4, 0.25]) {
  ratios.forEach((r, i) => tone(freq * r, dur * (decay[i] ?? 0.3), 'sine', vol / (i + 1), delay, 0, sfxBus, 0.004));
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
  /** A split-flap number turning over: a few dry clacks. */
  flap: (n = 3) => clicks(Math.max(2, Math.min(n, 8)), 0.045 * n, 0.05, 2200),
  /** A die rattling to a stop. */
  root: () => { tone(392, 0.14, 'triangle', 0.05); tone(523, 0.18, 'triangle', 0.05, 0.08); },
  /** Two items fuse at dawn: a heavy slam, a crash, then a rising major arpeggio. */
  evolve: () => {
    tone(70, 0.35, 'sine', 0.16, 0, -30); noise(0.3, 0.12, 'lowpass', 1400, 0, 300); noise(0.4, 0.05, 'highpass', 5000, 0.02);
    [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(note(s, 262), 0.18, 'square', 0.03, 0.18 + i * 0.06, 0, sfxBus, 0.003));
  },
  dice: () => { clicks(5, 0.16, 0.06, 2600); tone(1568, 0.12, 'triangle', 0.04, 0.17); },
  /** Iron struck: a short metallic bell. */
  clang: () => { bell(880, 0.6, 0.05, 0, [1, 2.4, 3.9, 5.4], [1, 0.6, 0.35, 0.2]); noise(0.03, 0.08, 'highpass', 4000, 0, 0, 1, 0.002); },
  /** A bite: a short wet crunch. */
  chomp: () => { noise(0.07, 0.12, 'bandpass', 700, 0, 300, 1.5, 0.003); clicks(3, 0.06, 0.04, 1800, 0.03); },
  /** A tile lands: ceramic on wood, a hard clack and a tiny bounce. */
  place: () => { noise(0.02, 0.12, 'highpass', 2500, 0, 0, 1, 0.002); tone(1100, 0.05, 'triangle', 0.05); tone(2400, 0.03, 'sine', 0.02, 0.005); noise(0.015, 0.05, 'highpass', 3500, 0.04, 0, 1, 0.002); },
  /** Paper catching: a soft roar, lots of small crackles, a low settle. */
  burn: () => { noise(0.35, 0.08, 'bandpass', 900, 0, 300, 0.7); clicks(14, 0.5, 0.06, 3000, 0.02); tone(110, 0.3, 'sine', 0.05, 0, -40); },
  line: (i: number) => { tone(note(i, 330), 0.18, 'triangle', 0.06); tone(note(i + 2, 330), 0.18, 'sine', 0.03, 0.03); },
  chips: (i: number) => tone(note(Math.min(i, 14), 523), 0.07, 'sine', 0.035),
  /** A hollow wood-block knock, rising, so +Mult reads apart from the Chips ladder. */
  mult: (i: number) => { tone(note(Math.min(i, 14), 262) * 2, 0.06, 'triangle', 0.06, 0, 0, sfxBus, 0.003); noise(0.02, 0.04, 'bandpass', 1200, 0, 0, 2, 0.002); },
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
  fire: (tier = 1) => { const i = Math.max(0, Math.min(3, tier)); noise(0.4 + 0.15 * i, 0.04 + 0.02 * i, 'bandpass', 300, 0, 1200 + i * 800); tone(131 * Math.pow(2, (i * 4) / 12), 0.4 + 0.1 * i, 'sawtooth', 0.012 + 0.006 * i, 0.05, 130); },
  /** The hit-stop: a sharp crack as time freezes, a thump when it starts again (90 ms later). */
  hitstop: () => { noise(0.04, 0.12, 'highpass', 2000, 0, 0, 1, 0.002); tone(1200, 0.06, 'square', 0.03); tone(60, 0.25, 'sine', 0.18, 0.1, 0, sfxBus, 0.004); },
  /** Chips and Mult meet: a clack that opens into a short major chord. */
  collide: () => { noise(0.02, 0.1, 'highpass', 2500, 0, 0, 1, 0.002); [0, 4, 7].forEach((s, i) => tone(262 * Math.pow(2, (s + 12) / 12), 0.5, 'triangle', 0.035, 0.03 + i * 0.02)); },
  /** A coin of the Tally's gold lands in the purse; the coins climb as the purse fills. */
  coin: (i: number) => { const f = note(Math.min(i, 14), 1046); tone(f, 0.09, 'sine', 0.04, 0, 0, sfxBus, 0.002); tone(f * 2.01, 0.05, 'sine', 0.012); },
  /** The stalls reroll: a run of split-flap clicks. */
  reroll: () => clicks(12, 0.32, 0.07, 1500),
  /** A tile pulled from the Bag: a short cloth rustle and a soft tick, rising a little with each draw. */
  draw: (i = 0) => { noise(0.09, 0.05, 'bandpass', 1800 + Math.min(i, 6) * 150, 0, 1400, 1.2, 0.01); tone(note(Math.min(i, 6), 784), 0.04, 'triangle', 0.02, 0.05, 0, sfxBus, 0.002); },
  /** A Tally used, dawn a little nearer: a distant bell, a step higher each time. */
  dawn: (i: number) => bell(196 * Math.pow(2, (Math.max(0, Math.min(i, 6)) * 2) / 12), 1.6, 0.045, 0, [1, 2.76, 5.4], [1, 0.4, 0.2]),
  /** A Collector's round opens: a chiptune boss alarm, a square wave rising twice, then a hit. */
  collector: () => {
    [0, 0.3].forEach((d) => [0, 4, 7, 12].forEach((s, k) => tone(330 * Math.pow(2, s / 12), 0.07, 'square', 0.035, d + k * 0.06, 0, sfxBus, 0.002)));
    tone(110, 0.4, 'square', 0.05, 0.62, -50, sfxBus, 0.003);
    noise(0.2, 0.08, 'lowpass', 1200, 0.62, 0, 1, 0.003);
  },
  /** The Carousel turns: a ratchet as it starts, then a little band organ (square and triangle, a waltz figure). */
  carousel: () => {
    clicks(6, 0.12, 0.05, 1400);
    [0, 7, 12, 7, 4, 7, 12, 16].forEach((st, i) => {
      const f = 392 * Math.pow(2, st / 12);
      tone(f, 0.11, 'square', 0.018, 0.1 + i * 0.085, 0, sfxBus, 0.004);
      tone(f / 2, 0.11, 'triangle', 0.025, 0.1 + i * 0.085, 0, sfxBus, 0.004);
    });
  },
  /** Controller or keyboard focus moved: a tiny bead. */
  menu: () => tone(1320, 0.03, 'triangle', 0.02, 0, 0, sfxBus, 0.002),
  /** Debt paid: a stamp thunk and a shower of coins. */
  paid: () => {
    tone(90, 0.18, 'sine', 0.14); noise(0.08, 0.08, 'lowpass', 900);
    [0, 2, 4, 5, 7, 9, 10].forEach((s, i) => tone(note(s + 10, 262), 0.12, 'sine', 0.04, 0.12 + i * 0.045));
  },
  /** The receipt prints a line: a typewriter clack (a dry click on the strike, a small carriage tick after it). */
  print: (i = 0) => {
    noise(0.03, 0.09, 'highpass', 2600 + (i % 3) * 300);
    tone(150 + (i % 2) * 20, 0.04, 'square', 0.03);
    noise(0.02, 0.04, 'bandpass', 5200, 0.05);
  },
  /** The receipt is stamped: Ca-Ching. A dull mechanical "ca" (the key and the drawer catch), then the "ching": a hissy
   *  burst that blooms into a bright bell ringing out for about a second (docs/design/register-sounds.html, option A). */
  register: () => {
    noise(0.05, 0.13, 'bandpass', 1100, 0, 700, 1.5, 0.002); tone(150, 0.07, 'square', 0.035, 0, -40, sfxBus, 0.002); noise(0.03, 0.08, 'lowpass', 400, 0.01, 0, 1, 0.002);
    noise(0.06, 0.09, 'highpass', 6500, 0.11, 0, 1, 0.002); noise(0.12, 0.04, 'bandpass', 9000, 0.12, 0, 2, 0.004);
    bell(2093, 1.2, 0.08, 0.11, [1, 1.5, 2.76, 4.07, 5.4], [1, 0.8, 0.6, 0.45, 0.3]); bell(2093 * 1.006, 0.96, 0.036, 0.11, [1, 2.76], [1, 0.6]);
    noise(0.6, 0.018, 'highpass', 8000, 0.13, 0, 1, 0.01);
  },
  shatter: () => { noise(0.35, 0.08, 'highpass', 3000); tone(2637, 0.12, 'square', 0.02, 0.02); },
  /** The total lands: a soft gong under a rising chord. */
  total: () => { bell(131, 1.4, 0.07, 0, [1, 1.48, 2.03], [1, 0.7, 0.4]); [0, 4, 7, 12].forEach((s, i) => tone(262 * Math.pow(2, s / 12), 0.5, 'triangle', 0.035, 0.05 + i * 0.05)); },
  /** Round won: chimes running up two octaves. */
  win: () => { [0, 1, 2, 3, 4, 5, 6, 7].forEach((s, i) => tone(note(s + 5, 262), 0.6, 'sine', 0.04, i * 0.06, 0, sfxBus, 0.004)); },
  lose: () => { [4, 3, 1, 0].forEach((s, i) => tone(note(s, 196), 0.45, 'sawtooth', 0.035, i * 0.18)); },
  /** Booster pack opening, a lucky bag: rattles like coins in a bag (harder each time), a paper tear, a chime per card landing. */
  packShake: (i: number) => { noise(0.07, 0.05 + i * 0.02, 'highpass', 4000, 0, 0, 1, 0.003); clicks(4 + i * 2, 0.08, 0.04, 3000); },
  packBurst: () => { noise(0.25, 0.08, 'bandpass', 2000, 0, 5000, 1, 0.004); bell(1318, 0.8, 0.05, 0.05); },
  packLand: (i: number) => tone(note(Math.min(i, 6) * 2 + 9, 523), 0.5, 'sine', 0.04, 0, 0, sfxBus, 0.003),
  buy: () => { tone(988, 0.07, 'sine', 0.05); tone(1480, 0.1, 'sine', 0.05, 0.07); },
  /** Glim's coin leaves the thumb: a bright ping, then the whirr of it turning over in the air. */
  toss: (k = 1) => { tone(1760, 0.12, 'sine', 0.04, 0, 0, sfxBus, 0.002); tone(2637, 0.08, 'sine', 0.015, 0.01); clicks(9, 0.9 * k, 0.025, 2600, 0.05); },
  /** Tails: Glim wins. Two low notes, down. */
  tossTails: () => { tone(392, 0.16, 'triangle', 0.05); tone(294, 0.3, 'triangle', 0.05, 0.13); },
  /** ...and lands on the table: a clink and a small bounce. */
  tossLand: () => { tone(2093, 0.1, 'triangle', 0.04, 0, 0, sfxBus, 0.002); tone(3136, 0.06, 'sine', 0.015); tone(2093, 0.06, 'triangle', 0.018, 0.1, 0, sfxBus, 0.002); },
  unlock: () => { [0, 4, 7, 12].forEach((s, i) => { tone(523 * Math.pow(2, s / 12), 0.6, 'sine', 0.04, i * 0.09); }); },
  /** Not allowed: a dull, muted wooden tock. */
  error: () => { tone(180, 0.08, 'triangle', 0.06, 0, 0, sfxBus, 0.003); noise(0.03, 0.04, 'bandpass', 600, 0, 0, 2, 0.002); },
  info: () => tone(660, 0.05, 'sine', 0.025),
};

// ---------------------------------------------------------------- music
// The theme loops for the whole session. Moods only colour it: the market is a touch warmer, and
// when a run is lost the music sinks "underwater" (a resonant low-pass, slowed and wobbling),
// then surfaces again when the next run starts.

export type Mood = 'night' | 'market' | 'menu' | 'fail';
let musicWanted = false;
let mood: Mood = 'menu';

const VOL = 0.34;
const DUCK_VOL = 0.14;
/** The next pass starts fading in this long before the track ends, in seconds. */
const LOOP_TAIL = 3;
const XFADE = 2.6;

interface Voice { src: AudioBufferSourceNode; gain: GainNode; anchorT: number; anchorPos: number; next: boolean }
let buffer: AudioBuffer | null = null;
let loading: Promise<void> | null = null;
let voices: Voice[] = [];
let rate = 1;
let loopTimer: number | null = null;
let stopTimer: number | null = null;
let ducked = false;

function loadTheme(a: AudioContext): Promise<void> {
  if (!HAS_MUSIC) return Promise.resolve();
  // The single-file build inlines the track as a data URI; decode it directly, since a page's
  // content policy may not allow fetching data: URLs.
  loading ??= (themeUrl.startsWith('data:')
    ? Promise.resolve().then(() => Uint8Array.from(atob(themeUrl.slice(themeUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer)
    : fetch(themeUrl).then((r) => r.arrayBuffer()))
    .then((b) => a.decodeAudioData(b))
    .then((b) => { buffer = b; })
    .catch((e) => { lastError = `music did not decode: ${e instanceof Error ? e.message || e.name : String(e)}`; loading = null; /* no music for now (the game still plays); the next input tries again, see ensureAudio */ });
  return loading;
}

/** Track position of a voice, in seconds of the recording. */
function posOf(v: Voice, now: number): number {
  return v.anchorPos + (now - v.anchorT) * rate;
}

function startVoice(a: AudioContext, offset: number, fadeIn: number): void {
  if (!buffer || !musicBus) return;
  const src = a.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  if (wobbling && lfoPitch) lfoPitch.connect(src.detune);
  const gain = a.createGain();
  const t = a.currentTime;
  gain.gain.setValueAtTime(fadeIn ? 0.0001 : 1, t);
  if (fadeIn) gain.gain.exponentialRampToValueAtTime(1, t + fadeIn);
  src.connect(gain).connect(musicBus);
  src.start(t, offset);
  const v: Voice = { src, gain, anchorT: t, anchorPos: offset, next: false };
  src.onended = () => { voices = voices.filter((x) => x !== v); };
  voices.push(v);
}

/** Starts the next pass a little before the current one ends, and crossfades the two. */
function tickLoop(): void {
  const a = ac;
  if (!a || !buffer) return;
  const now = a.currentTime;
  for (const v of voices) {
    if (v.next || posOf(v, now) < buffer.duration - LOOP_TAIL) continue;
    v.next = true;
    v.gain.gain.setTargetAtTime(0.0001, now, XFADE / 4);
    v.src.stop(now + XFADE * 1.5);
    startVoice(a, 0, XFADE);
  }
}

let wobbling = false;
let wobbleOff: number | null = null;
/** Connect (or, once it has faded out, disconnect) the slow wobble of the fail state. */
function wobble(on: boolean, glide: number): void {
  if (!lfo || !lfoCutoff || !lfoPitch || !musicFilter) return;
  if (wobbleOff !== null) { clearTimeout(wobbleOff); wobbleOff = null; }
  if (on) {
    if (wobbling) return;
    wobbling = true;
    lfo.connect(lfoCutoff);
    lfoCutoff.connect(musicFilter.frequency);
    lfo.connect(lfoPitch);
    for (const v of voices) lfoPitch.connect(v.src.detune);
  } else if (wobbling) {
    wobbleOff = window.setTimeout(() => {
      wobbleOff = null;
      wobbling = false;
      lfo?.disconnect();
      lfoCutoff?.disconnect();
      lfoPitch?.disconnect();
    }, glide * 4000 + 300);
  }
}

function applyMood(a: AudioContext, glide: number): void {
  if (!musicFilter || !lfoCutoff || !lfoPitch) return;
  const t = a.currentTime;
  const fail = mood === 'fail';
  wobble(fail, glide);
  const cutoff = fail ? 480 : mood === 'market' ? 6500 : OPEN_HZ;
  musicFilter.frequency.cancelScheduledValues(t);
  musicFilter.frequency.setTargetAtTime(cutoff, t, fail ? glide * 0.6 : glide);
  musicFilter.Q.setTargetAtTime(fail ? 5 : 0.7, t, glide);
  lfoCutoff.gain.setTargetAtTime(fail ? 140 : 0, t, glide);
  lfoPitch.gain.setTargetAtTime(fail ? 14 : 0, t, glide);
  // Slow down (and so pitch down) as it sinks. Re-anchor each voice so the loop point stays right.
  const target = fail ? 0.9 : 1;
  if (target !== rate) {
    for (const v of voices) {
      v.anchorPos = posOf(v, t);
      v.anchorT = t;
      v.src.playbackRate.setTargetAtTime(target, t, glide / 2);
    }
    rate = target;
  }
  if (musicBus && musicWanted) musicBus.gain.setTargetAtTime(fail ? VOL * 0.8 : ducked ? DUCK_VOL : VOL, t, glide);
}

/**
 * Decode the theme ahead of time (desktop app). On Linux the first decode starts GStreamer, which scans its
 * plugins and can stall the page for a moment: better on the title screen than on the player's first press.
 */
export function preloadMusic(): Promise<void> {
  const a = ctx();
  return a ? loadTheme(a) : Promise.resolve();
}

export function startMusic() {
  musicWanted = true;
  const a = ctx();
  if (!a || !musicBus) return;
  if (stopTimer !== null) { clearTimeout(stopTimer); stopTimer = null; }
  void loadTheme(a).then(() => {
    if (!musicWanted || !ac || !musicBus || !buffer) return;
    if (!voices.length) startVoice(a, 0, 0);
    musicBus.gain.cancelScheduledValues(a.currentTime);
    musicBus.gain.setTargetAtTime(mood === 'fail' ? VOL * 0.8 : VOL, a.currentTime, 0.8);
    applyMood(a, 0.05);
    loopTimer ??= window.setInterval(tickLoop, 250);
  });
}

/**
 * Called on every press, tap and key. The audio device can be late or get taken away (a handheld waking up, the
 * output switching, a decode that failed once), leaving a suspended context or silent music for good; this puts it back.
 */
export function ensureAudio(): void {
  if (muted) return;
  const a = ctx(); // creates it if needed, and resumes it if suspended
  if (!a || !musicWanted) return;
  if (!buffer || !voices.length) startMusic();
}

export function stopMusic(keepWanted = false) {
  if (!keepWanted) musicWanted = false;
  if (!ac || !musicBus) return;
  musicBus.gain.cancelScheduledValues(ac.currentTime);
  musicBus.gain.setTargetAtTime(0, ac.currentTime, 0.3);
  if (stopTimer !== null) clearTimeout(stopTimer);
  stopTimer = window.setTimeout(() => {
    stopTimer = null;
    for (const v of voices) { try { v.src.stop(); } catch { /* already stopped */ } }
    voices = [];
    if (loopTimer !== null) { clearInterval(loopTimer); loopTimer = null; }
  }, 1500);
}

export function setMood(m: Mood) {
  if (m === mood) return;
  const was = mood;
  mood = m;
  // Sinking is slow and heavy; surfacing again is quicker.
  if (ac) applyMood(ac, m === 'fail' ? 1.2 : was === 'fail' ? 0.6 : 0.8);
}

/** Briefly lower the music while a Tally is being scored. */
export function duckMusic(on: boolean) {
  ducked = on;
  if (!ac || !musicBus || !musicWanted || !voices.length || mood === 'fail') return;
  musicBus.gain.setTargetAtTime(on ? DUCK_VOL : VOL, ac.currentTime, 0.25);
}

/** One line for Settings > Sound: what the audio engine is doing, so a silent device shows where it breaks. */
export function audioDiag(): string {
  if (muted) return 'Sound effects are off.';
  if (!ac) return lastError || 'Audio engine not started yet (press any key).';
  const parts = [`engine ${ac.state}`, `${ac.sampleRate} Hz`];
  if (HAS_MUSIC) parts.push(buffer ? 'music decoded' : loading ? 'music decoding…' : 'music not decoded');
  if (voices.length) parts.push('music playing');
  if (lastError) parts.push(lastError);
  return parts.join(' · ');
}

/** Settings > Sound > Test: wake the engine, retry the music, and play a chime so the person can hear it. */
export function soundTest(): void {
  lastError = '';
  ensureAudio();
  sfx.gold();
}

/** For tests and the dev hook. */
export function musicState() {
  return { mood, rate, voices: voices.length, loaded: !!buffer, cutoff: musicFilter?.frequency.value ?? null, gain: musicBus?.gain.value ?? null };
}
