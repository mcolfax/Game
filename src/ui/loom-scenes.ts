// Loom backgrounds: the generative scenes behind a round. Pure code, no DOM and no images, so it costs nothing to ship.
//
// Every scene is a 5-colour ramp (dark → light) driving a per-pixel field on a low-res canvas, plus a few stateless
// particle layers (embers, lanterns, confetti…). A round normally gets the standard "gold thread on indigo cloth" scene
// (which deepens from Night 1 to Night 8); a Collector's round swaps in that Collector's own scene, whose colours are
// lifted from the Collector's portrait and whose motion matches what they are (the Tide rolls, the Spider's web
// sways, the Juggler's balls arc). The DOM side lives in loom-bg.ts.
//
// Each field is written twice: here in plain JS, and as a WebGL shader in loom-gl.ts, which draws the same picture on the
// GPU (this JS version is the fallback where WebGL is missing). Change one, change the other: tests/e2e/backgrounds.e2e.ts
// renders every scene both ways and fails when they drift apart.

type Rgb = [number, number, number];
export type FieldKind = 'loom' | 'fog' | 'tide' | 'moon' | 'web' | 'lattice' | 'bars' | 'vortex' | 'blobs' | 'rings' | 'reckon' | 'swirl';
export type PartStyle = 'embers' | 'flakes' | 'glints' | 'lanterns' | 'confetti' | 'juggle' | 'coins' | 'wind' | 'pages';

export interface Part { s: PartStyle; c: string | string[]; n?: number }
export interface Scene {
  pal: [string, string, string, string, string]; // dark → light
  field: FieldKind;
  speed?: number; // multiplies time for the field and the particles
  opt?: Record<string, number>;
  parts?: Part[];
  /** false: no palette-cycled lights on the brightest colour (the market swirl). */
  lights?: boolean;
}

const S = (field: FieldKind, pal: Scene['pal'], parts: Part[] = [], opt: Record<string, number> = {}, speed = 1): Scene => ({ field, pal, parts, opt, speed });

/** The standard scene: Night 1 (early, blue-indigo) and Night 8 (deep plum); the game lerps between them. */
const STD_EARLY: Scene['pal'] = ['#0b0a1f', '#141238', '#1e1c52', '#2b3068', '#7a6638'];
const STD_LATE: Scene['pal'] = ['#0d0818', '#1b0f2f', '#2f1348', '#46185c', '#92602e'];
const STD_PARTS: Part[] = [{ s: 'embers', c: '#ffd98a', n: 0.7 }, { s: 'glints', c: '#cfd6ff', n: 0.7 }];

/** One plain scene per Collector id (src/game/bosses.ts), shown where their painting (collector-paintings.ts) can't be:
 *  without a GPU, or while its shader is not ready. Colours come from the portraits in src/assets/art/collector. */
export const COLLECTOR_SCENES: Record<string, Scene> = {
  // The ledger: a ruled grid of columns drifting upward, paper-pale glints like figures being tallied.
  tax_man: S('lattice', ['#0c0a0d', '#1a1519', '#2c2429', '#4a3b3a', '#8a7667'], [{ s: 'glints', c: '#ddcec1', n: 0.8 }], { ang: 0, size: 6.5, mirror: 0 }, 0.7),
  // Slow grey banks of fog, nothing else.
  fog: S('fog', ['#14121c', '#211e2d', '#33303f', '#4d4a58', '#7f7c86'], [], {}, 0.8),
  // Heavy brown dusk; dust motes drift down.
  ox: S('blobs', ['#0d0707', '#1f1210', '#33201a', '#4f3226', '#8b5543'], [{ s: 'flakes', c: '#8b5a46', n: 0.8 }], { n: 4, r: 0.2 }, 0.5),
  // A woven lattice of silk, crossing diagonals.
  weaver: S('lattice', ['#0f0c0c', '#281e1a', '#412e27', '#664a3c', '#a57c61'], [{ s: 'glints', c: '#cdbba9', n: 0.6 }], { ang: 0.785, size: 7.5, mirror: 0, wobble: 1 }, 0.8),
  // A hungry maw: dark spiral drawing inward, embers pulled up with it.
  glutton: S('vortex', ['#150a14', '#2a1222', '#4a1f30', '#8f4145', '#e0764f'], [{ s: 'embers', c: '#fb945e', n: 0.8 }], { arms: 5, tight: 9, hole: 0.2 }, 0.8),
  // Smoke and shadow with a single pale gleam.
  thief: S('blobs', ['#080808', '#1c191d', '#322a32', '#52474f', '#8f7e84'], [{ s: 'glints', c: '#a2948d', n: 0.35 }], { n: 5, r: 0.17, inv: 1 }, 0.9),
  // The mirror: the same lattice, reflected down the middle, amber on dark.
  crooked: S('lattice', ['#120c12', '#241824', '#3d2a2c', '#7a563e', '#f3b877'], [{ s: 'glints', c: '#f9ecda', n: 0.9 }], { ang: 0.52, size: 5, mirror: 1 }, 0.8),
  // Cold ash and falling flakes with a few live embers.
  ash: S('fog', ['#0e0f14', '#1c1d23', '#2e2a30', '#4a3d42', '#8a6a5a'], [{ s: 'flakes', c: '#7a6e78', n: 1.3 }, { s: 'embers', c: '#fdb36a', n: 0.5 }], {}, 0.5),
  // Temple stillness: slow round ripples, one dim lantern glint.
  hollow_monk: S('rings', ['#0b0908', '#171210', '#261d19', '#3f3128', '#765b4c'], [{ s: 'glints', c: '#b68b72', n: 0.4 }], { square: 0, k: 15 }, 0.55),
  // Iron bars, crimson light behind them, gold glints off the lock.
  gate: S('bars', ['#0b0910', '#1c0f1a', '#3a1626', '#6e2a3e', '#c04a56'], [{ s: 'glints', c: '#e8c27a', n: 0.5 }], { n: 7, beam: 0 }, 0.8),
  // A sleeping moon, warm and small, with slow drifting cloud.
  sleeper: S('moon', ['#0e0b1e', '#1f1736', '#3a2748', '#6c4458', '#f2a070'], [{ s: 'glints', c: '#f9d0b0', n: 0.5 }], { cx: 0.52, cy: -0.2, rad: 0.13, glow: 3.2 }, 0.5),
  // A web in each corner, swaying.
  spider: S('web', ['#0b090b', '#27211d', '#463935', '#90776d', '#d8c6b4'], [{ s: 'glints', c: '#e1ccbb', n: 0.4 }], {}, 0.7),
  // The Carousel: a striped canopy turning slowly overhead, red and gold, with fairground lights drifting round.
  carousel: S('vortex', ['#12070c', '#2a0f18', '#4f1a22', '#9a3324', '#e8b04a'], [{ s: 'lanterns', c: '#ffd27a', n: 0.9 }, { s: 'glints', c: '#ffe6b0', n: 0.4 }], { arms: 12, tight: 1.5, hole: 0.08 }, 0.5),
  // Black water, lanterns drifting up through the dark.
  ferryman: S('tide', ['#0b0812', '#190f1f', '#2a1828', '#4a2a36', '#c0804a'], [{ s: 'lanterns', c: '#ffc27a', n: 1 }], { amp: 0.45 }, 0.55),
  // Wind: fast dusty streaks and blowing flakes, sunset red.
  wanderer: S('fog', ['#0c0b14', '#1a1420', '#2e1f28', '#5a3434', '#d9855a'], [{ s: 'wind', c: '#e8a37a', n: 1 }, { s: 'flakes', c: '#b86a50', n: 0.8 }], {}, 1.6),
  // Vermilion torii pillars across a navy night.
  toll_keeper: S('bars', ['#070a18', '#101730', '#2a1c3a', '#662e35', '#e0643f'], [{ s: 'embers', c: '#df8f67', n: 0.5 }], { n: 4, beam: 1 }, 0.6),
  // Tropical green, feathers and confetti drifting down.
  parrot: S('fog', ['#071410', '#0f2a1e', '#1c4a32', '#3a7a50', '#8abb71'], [{ s: 'confetti', c: ['#8abb71', '#e8c35a', '#d94a4a'], n: 0.9 }], {}, 0.8),
  // Dark red vault; gold flecks tumble.
  miser: S('blobs', ['#0c0709', '#1c0f12', '#35181a', '#5a2c26', '#b7664f'], [{ s: 'coins', c: '#e7b87f', n: 1 }], { n: 4, r: 0.16 }, 0.5),
  // Warm market dusk with a bell's worth of lanterns.
  hawker: S('fog', ['#120a10', '#241320', '#432236', '#7a4040', '#e8a050'], [{ s: 'lanterns', c: '#ffbf6a', n: 1.2 }, { s: 'glints', c: '#ffe0a8', n: 0.5 }], {}, 0.7),
  // Violet circus, bright balls arcing from hand to hand.
  juggler: S('fog', ['#120a22', '#251238', '#4a1f4a', '#a04a5a', '#fa9466'], [{ s: 'juggle', c: ['#fa9466', '#fec57a', '#6fd0c0', '#e86a8a', '#f6f0d8'], n: 1 }, { s: 'confetti', c: ['#fec57a', '#6fd0c0', '#e86a8a'], n: 0.4 }], {}, 0.9),
  // A void with a bright maw: a vortex drawing stars in.
  star_eater: S('vortex', ['#07031a', '#170a36', '#341931', '#83314d', '#f49c6b'], [{ s: 'glints', c: '#ffd0a0', n: 0.9 }], { arms: 3, tight: 14, hole: 0.12 }, 1.1),
  // The Funhouse: a carnival hall of mirrors, the lattice folded back on itself, with drifting confetti.
  funhouse: S('lattice', ['#100818', '#22102e', '#3e1a48', '#7a2f5c', '#f0a05a'], [{ s: 'confetti', c: ['#f0a05a', '#6fd0c0', '#e86a8a'], n: 0.6 }, { s: 'glints', c: '#ffe6c0', n: 0.5 }], { ang: 0.785, size: 6, mirror: 1, wobble: 1 }, 0.9),
  // The Masked Guest: a candlelit masquerade, soft purple fog and the glint of masks.
  masked_guest: S('fog', ['#0c0814', '#1a1026', '#2e1a3e', '#5a2e5e', '#d9a46a'], [{ s: 'lanterns', c: '#ffcf8a', n: 0.6 }, { s: 'glints', c: '#f2dcff', n: 0.7 }], {}, 0.6),
  // Square frames closing in on the loom.
  corners: S('rings', ['#0a0709', '#190f13', '#2c1b1d', '#4c2e29', '#b37d67'], [{ s: 'glints', c: '#c89580', n: 0.4 }], { square: 1, k: 11 }, 0.5),
  // The Moon herself: big, pale, lit.
  // The Reckoning: the Moon's own three rounds, and the only scenes that are a whole landscape. A vast moon rises over
  // the night market's rooftops with rays turning behind it. Principal: coins in steady orbit. Interest: ripples of debt
  // spreading outward in a spiral, with ledger pages in the wind. Penalty: a crimson moon, cracked, its orbits broken.
  reck_principal: S('reckon', ['#07070f', '#13122a', '#262456', '#6a5f9a', '#f4e2c4'], [{ s: 'glints', c: '#e8ecff', n: 1 }, { s: 'coins', c: ['#f6c65a', '#ffe9a8'], n: 0.5 }], { cx: 0.04, cy: -0.2, rad: 0.38, glow: 2.4, stage: 0, rays: 9 }, 0.5),
  reck_interest: S('reckon', ['#0b0612', '#1c1030', '#3c1c52', '#9c5a7a', '#ffdcb0'], [{ s: 'glints', c: '#ffe6c8', n: 0.8 }, { s: 'pages', c: ['#f3e6c8', '#ffd98a'], n: 1 }, { s: 'coins', c: '#ffd98a', n: 0.7 }], { cx: 0.0, cy: -0.18, rad: 0.44, glow: 2.8, stage: 1, rays: 7, err: 0.6 }, 1.0),
  reck_penalty: S('reckon', ['#0e0305', '#250a0e', '#541318', '#b02a2a', '#ffc79a'], [{ s: 'embers', c: ['#ff8a5e', '#ffd0a0'], n: 1.8 }, { s: 'glints', c: '#ffb090', n: 1.2 }], { cx: -0.03, cy: -0.14, rad: 0.54, glow: 3.6, stage: 2, rays: 11, err: 1.2 }, 1.8),
  moon_herself: S('moon', ['#07070f', '#12111e', '#1f1e38', '#44406a', '#f1dccb'], [{ s: 'glints', c: '#e8ecff', n: 1 }], { cx: 0.5, cy: -0.14, rad: 0.27, glow: 2.4 }, 0.5),
  // A black disc, orange corona.
  eclipse: S('moon', ['#030303', '#0d0a0a', '#251612', '#6a3c20', '#e49a58'], [{ s: 'embers', c: '#e49a58', n: 0.4 }], { cx: 0.46, cy: -0.14, rad: 0.24, glow: 4.5, dark: 1 }, 0.6),
  // Red moon, low and enormous; embers rise.
  blood_moon: S('moon', ['#0d0309', '#27101e', '#5a1022', '#9c1228', '#f3786a'], [{ s: 'embers', c: '#f3786a', n: 0.9 }], { cx: 0.42, cy: -0.1, rad: 0.3, glow: 2.8 }, 0.5),
  // Pooling ink, almost black, with a rust gleam.
  ink_thief: S('blobs', ['#040202', '#1c1513', '#442f2a', '#88574b', '#cc8667'], [{ s: 'glints', c: '#b87a62', n: 0.3 }], { n: 6, r: 0.17, inv: 1 }, 0.7),
};

/** Dawn: every scene drifts toward this ramp as the round's Tallies run out (most strongly low in the sky). */
const DAWN: Scene['pal'] = ['#2c1530', '#542244', '#8c3a4c', '#d06a52', '#f8b46c'];

export const STANDARD_SCENE: Scene = S('loom', STD_EARLY, STD_PARTS, {}, 1);

/** The Night Market's backdrop (swirl.ts): a slow pixel swirl in ink, plum, violet, deep teal and teal. */
export const MARKET_SWIRL: Scene = { ...S('swirl', ['#110d28', '#281446', '#422064', '#124652', '#1e686c']), lights: false };

/** The scene for a round: the Collector's, else the standard one, shaded for the Night (1..8). */
export function sceneFor(collectorId: string | null | undefined, night = 1): Scene {
  if (collectorId && COLLECTOR_SCENES[collectorId]) return COLLECTOR_SCENES[collectorId];
  const k = Math.max(0, Math.min(1, (night - 1) / 7));
  const pal = STD_EARLY.map((c, i) => mix(hex(c), hex(STD_LATE[i]), k)).map(toHex) as Scene['pal'];
  return { ...STANDARD_SCENE, pal };
}

// ---------------------------------------------------------------------------------------------- colour helpers

export function hex(c: string): Rgb { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
function toHex([r, g, b]: Rgb): string { return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); }
function mix(a: Rgb, b: Rgb, k: number): Rgb { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smooth = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const fract = (x: number) => x - Math.floor(x);
const hash = (i: number, k: number) => fract(Math.sin(i * 127.1 + k * 311.7) * 43758.5453);
const px = ([r, g, b]: Rgb) => (255 << 24) | (b << 16) | (g << 8) | r; // little-endian RGBA

// ---------------------------------------------------------------------------------------------- fields
// A field returns 0..1 for a pixel at (u, v) (u spans -1..1, v spans ±H/W), polar (r, th), at time t.

export type Rgb3 = Rgb;
type Field = (u: number, v: number, r: number, th: number, t: number, o: Record<string, number>, k: any, i: number) => number;

/** Per-pixel geometry of a renderer: u, v, radius and angle for every pixel (computed once). */
interface Geo { W: number; H: number; xs: Float32Array; ys: Float32Array; rr: Float32Array; th: Float32Array }
/** Work that does not change between pixels. `init` runs once per renderer (static, per-pixel tables), `prep` once per frame.
 *  Both exist only to hoist things out of the per-pixel loop; the pixels they produce are exactly the same. */
interface Prep { init?: (o: Record<string, number>, g: Geo) => any; frame?: (t: number, o: Record<string, number>, g: Geo, st: any) => any }

/** The Reckoning moon's craters: x, y (in moon radii from its middle) and radius. Uneven on purpose. */
export const CRATERS: Array<[number, number, number]> = [[-0.38, -0.42, 0.17], [0.27, -0.2, 0.1], [0.5, 0.3, 0.2], [-0.2, 0.28, 0.08], [-0.55, 0.12, 0.06], [0.05, 0.6, 0.12]];

/** The Reckoning's market skyline at (u, v): -1 for sky, 0 for a dark roof or wall, 10+ for a lit window (static). */
export function skylineAt(u: number, v: number): number {
  const cell = Math.floor((u + 1) * 7), cu = (u + 1) * 7 - cell;
  const base = 0.42 - (0.1 * hash(cell, 1) + 0.07 * hash(cell, 2) * (1 - Math.abs(cu - 0.5) * 2));
  if (v <= base) return -1;
  const gx = (u + 1) * 30, gy = (v - base) * 30;
  const lit = fract(gx) < 0.5 && fract(gy) < 0.5 && gy > 0.6 && hash(Math.floor(gx) + 91 * Math.floor(gy), 5) > 0.9;
  return lit ? 10 + gx : 0;
}

/** The Penalty's broken orbits: 0 where ring `k` has a gap in angular slice `slice` (floor(angle / 2π * 18)), else 1. */
export function penaltyGap(slice: number, k: number): number {
  return hash(slice, k + 3) > 0.55 ? 0 : 1;
}

const FIELDS: Record<FieldKind, Field> = {
  // Horizontal silk threads that drift and shear, with a faint cross-thread shimmer. Gold only on the crests.
  loom: (u, v, _r, _th, t) => {
    const warp = 1.4 * Math.sin(u * 2.6 + t * 0.21) + 1.1 * Math.sin(v * 3.4 - t * 0.17 + u * 1.2);
    const thread = Math.sin(v * 15 + warp * 1.7 + t * 0.33) * 0.5 + 0.5;
    const cross = Math.sin(u * 8 - v * 5 + 1.3 * Math.sin(v * 2 + t * 0.13) + t * 0.2) * 0.5 + 0.5;
    const s = 0.1 + 0.4 * thread * (0.5 + 0.5 * cross) + 0.03 * Math.sin(u * 1.7 + t * 0.09);
    return thread > 0.99 && cross > 0.5 ? 0.9 : s; // a gold thread catches the light only now and then
  },
  // Rolling banks of fog.
  fog: (u, v, _r, _th, t) => {
    const a = Math.sin(u * 1.9 + t * 0.18 + 1.5 * Math.sin(v * 3 - t * 0.12));
    const b = Math.sin(v * 6 + u * 0.8 - t * 0.14);
    const c = Math.sin(u * 5 - v * 2 + t * 0.3 + 2 * a);
    return clamp01(0.3 + 0.2 * a + 0.16 * b + 0.07 * c);
  },
  // Wave bands rolling up the screen with bright crests.
  tide: (u, v, _r, _th, t, o) => {
    const amp = o.amp ?? 1;
    const w = Math.sin(v * 9 + amp * 0.9 * Math.sin(u * 3.2 + t * 0.5) - t * 0.7) * 0.5 + 0.5;
    const swell = Math.sin(v * 2.1 + u * 0.9 - t * 0.3) * 0.5 + 0.5;
    return clamp01(0.1 + 0.4 * w * (0.5 + 0.5 * swell) + (w > 0.9 ? 0.3 * amp : 0) + 0.08 * swell);
  },
  // A big moon (or an eclipse: dark disc, burning corona) with cloud drifting across the sky.
  moon: (u, v, _r, th, t, o) => {
    const dx = u - o.cx, dy = v - o.cy, d = Math.hypot(dx, dy);
    const cloud = 0.5 + 0.5 * Math.sin(u * 3.1 + t * 0.15 + 1.3 * Math.sin(v * 3.6 - t * 0.11));
    const haze = 0.1 + 0.1 * cloud;
    if (o.dark) {
      const ring = Math.exp(-(((d - o.rad) / 0.055) ** 2)) * (0.75 + 0.25 * Math.sin(th * 9 + t * 0.9));
      const glow = Math.exp(-Math.max(0, d - o.rad) * o.glow) * 0.45;
      return d < o.rad ? 0.02 : clamp01(haze * 0.4 + glow + ring * 0.9);
    }
    if (d < o.rad) return 0.9 + 0.1 * Math.sin(dx * 26 + dy * 19 + 3 * Math.sin(dy * 40)); // faint maria
    const glow = Math.exp(-(d - o.rad) * o.glow);
    return clamp01(haze + glow * 0.62 * (0.8 + 0.2 * Math.sin(t * 0.4)) - cloud * 0.04 * glow);
  },
  // The Reckoning: a landscape. Moon, turning rays, orbits (steady, spreading, or broken), cracks, and a market skyline.
  reckon: (u, v, _r, _th, t0, o0, k, idx) => {
    // erratic: later rounds stutter (time lurches), the moon pulses, everything turns faster
    const err = o0.err ?? 0;
    const t = t0 + err * (0.6 * Math.sin(t0 * 2.3) + 0.4 * Math.sin(t0 * 5.1 + 1));
    const o = err ? { ...o0, rad: o0.rad * (1 + 0.02 * err * Math.sin(t0 * 3.1)) } : o0;
    const d = k.D[idx], a = k.A[idx], dx = u - o.cx, dy = v - o.cy;
    const sky = k.S[idx]; // -1 for sky; otherwise the market skyline (0 = dark roof or wall, 10+ = a lit window)
    if (sky >= 0) return sky >= 10 ? 0.84 + 0.1 * Math.sin(t * 2 + sky) : 0.0;
    const haze = 0.08 + 0.07 * (0.5 + 0.5 * Math.sin(u * 2.4 + t * 0.12 + 1.6 * Math.sin(v * 3 - t * 0.09)));
    const rs = 0.5 + 0.5 * Math.sin(a * o.rays + t * (0.16 + 0.1 * err) + 2 * Math.sin(d * 3 - t * 0.2));
    const rays = rs * rs * rs * k.E[idx] * 0.3;
    const spiral = o.stage === 1 ? (0.5 + 0.5 * Math.sin(2 * a - 4.5 * k.L[idx] + t * 0.5)) * 0.2 * k.X[idx] : 0;
    // cracks (the Penalty): glowing fissures running out from the moon, wandering as they go
    let crack = 0;
    if (o.stage === 2) {
      for (let j = 0; j < 6; j++) {
        let da = a - k.wd[j * 200 + Math.min(199, (d * 128) | 0)];
        da -= Math.round(da / 6.2832) * 6.2832;
        if (Math.abs(da) * d < 0.007) crack = Math.max(crack, 0.95 * Math.exp(-Math.max(0, d - o.rad * 0.6) * 1.1) * (0.75 + 0.25 * Math.sin(t * (1.3 + 3 * err) + j)));
      }
    }
    if (d < o.rad) {
      // a pale disc: a few soft craters, and a darker limb
      let crater = 0;
      for (const [cx, cy, cr] of CRATERS) if (Math.hypot(dx / o.rad - cx, dy / o.rad - cy) < cr) crater = 0.14;
      const disc = 0.95 - 0.16 * (d / o.rad) ** 4 - crater;
      return crack > 0 ? Math.min(disc, 0.5) : clamp01(disc);
    }
    // orbits: coins on three steady rings, ripples spreading outward, or broken rings drifting in
    let ring = 0;
    const rings = o.stage === 1 ? 4 : 3;
    for (let k = 0; k < rings; k++) {
      let rk: number, fade = 1;
      if (o.stage === 1) { const f = fract(t * (0.06 + 0.05 * err) + k / rings); rk = o.rad * (1.15 + f * 1.7); fade = Math.sin(f * Math.PI); }
      else if (o.stage === 2) { const f = fract(-t * (0.04 + 0.06 * err) + k / rings); rk = o.rad * (1.2 + f * 1.2); fade = 0.6 + 0.4 * Math.sin(f * Math.PI); }
      else rk = o.rad * (1.26 + 0.3 * k);
      const dist = Math.abs(d - rk);
      if (dist > 0.012) continue;
      const nodes = 6 + 3 * k, turn = (k % 2 ? -1 : 1) * (0.05 + 0.02 * k);
      const ph = fract(a / 6.2832 * nodes + t * turn * nodes * 0.3 * (1 + err));
      const node = ph < 0.14 ? 1 : 0;
      const gap = o.stage === 2 ? penaltyGap(Math.floor(a / 6.2832 * 18), k) : 1; // the Penalty's rings are broken
      const line = dist < 0.0065 ? 1 : 0;
      ring = Math.max(ring, gap * fade * (node ? 0.95 : line ? 0.5 : 0.25 * (dist < 0.011 ? 1 : 0)));
    }
    const glow = k.G[idx] * 0.55 * (0.85 + 0.15 * Math.sin(t * 0.5));
    return clamp01(haze + rays + spiral + glow + ring + crack);
  },
  // A cobweb in the top-right and bottom-left corners; the whole thing sways.
  web: (u, v, _r, _th, t, _o, k, i) => {
    let best = 0;
    for (let c = 0; c < 2; c++) {
      const h = k.h[c][i];
      if (h > 1.22) continue; // too far from this corner for any thread (they stop at d = 1.2), so nothing to draw
      const d = h + k.sway[c];
      const a = k.a[c][i]; // 0..π/2 across the quarter
      const spoke = Math.abs(fract((a / (Math.PI / 2)) * 6 + 0.012 * Math.sin(t * 0.5 + d * 6)) - 0.5);
      const ringV = Math.abs(fract(d * 6.5 + 0.03 * Math.sin(a * 6 + t * 0.4)) - 0.5);
      const ring = ringV < 0.045 && d < 1.15 ? 1 : 0;
      const sp = spoke < 0.02 && d < 1.2 ? 1 : 0;
      best = Math.max(best, (ring || sp) * (0.78 - d * 0.5));
    }
    return clamp01(0.08 + best + 0.03 * Math.sin(u * 3 + v * 2 + t * 0.2));
  },
  // Crossing ruled lines (a ledger, a weave, a mirror).
  lattice: (u0, v, _r, _th, t, o, k) => {
    const u = o.mirror ? Math.abs(u0) : u0;
    const ca = k.ca, sa = k.sa;
    const wob = (o.wobble ?? 0) * 0.04 * Math.sin(u * 5 + t * 0.4);
    const x = (u * ca - v * sa) * o.size + wob * o.size, y = (u * sa + v * ca) * o.size - t * 0.12 + wob * o.size;
    const lx = Math.abs(fract(x) - 0.5), ly = Math.abs(fract(y) - 0.5);
    const line = Math.max(lx, ly) > 0.44 ? 1 : 0; // lx/ly are distances from a cell's middle: near 0.5 = on a line
    const node = lx > 0.4 && ly > 0.4 ? 1 : 0;
    const pulse = 0.5 + 0.5 * Math.sin(v * 3.2 - t * 0.5 + u * 1.5);
    return clamp01(0.12 + 0.03 * Math.sin(u * 2 + t * 0.2) + line * (0.22 + 0.25 * pulse) + node * 0.25);
  },
  // Vertical bars (iron gate or torii pillars) lit from behind, glow sliding down them.
  bars: (u, v, _r, _th, t, o) => {
    const n = o.n;
    const x = (u * 0.5 + 0.5) * n, i = Math.floor(x), fx = fract(x);
    const bar = fx > 0.4 && fx < 0.6 ? 1 : 0;
    const slide = 0.5 + 0.5 * Math.sin(v * 3 - t * 0.5 + i * 1.7);
    let s = 0.1 + bar * (0.2 + 0.4 * slide) + (bar ? 0 : 0.05 * slide);
    if (o.beam) { // torii crossbeams
      const b1 = Math.abs(v + 0.3) < 0.035 ? 1 : 0, b2 = Math.abs(v + 0.18) < 0.02 ? 1 : 0;
      s = Math.max(s, (b1 || b2) ? 0.5 + 0.3 * slide : 0);
    }
    return clamp01(s);
  },
  // A spiral drawn inward to a dark hole with a bright rim.
  vortex: (_u, _v, r, th, t, o) => {
    const s = Math.sin(o.arms * th + o.tight * Math.log(r + 0.06) + t * 0.5 + 0.8 * Math.sin(r * 4 - t * 0.2)) * 0.5 + 0.5;
    const rim = Math.exp(-(((r - o.hole) / 0.05) ** 2)) * 0.6;
    return clamp01((s * 0.5 + 0.08) * smooth(o.hole * 0.5, o.hole * 1.6, r) + rim);
  },
  // Smoky metaballs wandering on slow Lissajous paths.
  blobs: (u, v, _r, _th, t, o, k, idx) => {
    let f = 0;
    const rr = o.r * o.r;
    for (let i = 0; i < o.n; i++) {
      const dx = u - k.bx[i], dy = (v - k.by[i]) * 1.3;
      f += rr / (dx * dx + dy * dy + 0.004);
    }
    if (o.inv) return clamp01(0.5 - f * 0.4 + 0.12 * Math.sin(u * 2.6 - v * 1.4 + t * 0.2)); // dark pools on a faint murk
    return clamp01(f * 0.34 + k.col[idx % k.W]);
  },
  // Concentric ripples from the middle (round) or nested frames (square).
  rings: (u, v, r, _th, t, o) => {
    const d = o.square ? Math.max(Math.abs(u), Math.abs(v) * 1.6) : r;
    const w = Math.sin(d * o.k - t * 0.9) * 0.5 + 0.5;
    return clamp01(0.08 + 0.5 * w * (1 - d * 0.5) + (w > 0.93 ? 0.25 : 0));
  },
  // The Night Market's swirl: its arms bent by a few slow waves whose speeds have irrational ratios, so it never loops.
  swirl: (u, v, r, th, t, _o, k) => {
    const warp = 0.9 * Math.sin(4.3 * u + k.a) + 0.75 * Math.sin(5.1 * v - k.b) + 0.55 * Math.sin(3.3 * (u - v) + k.c)
      + 0.4 * Math.sin(8 * r - 2 * th + k.a * 1.3); // wavy edges along the arms
    const s = Math.sin(4 * th + k.k * Math.pow(r, 0.8) + warp - t * 0.42)
      + 0.25 * Math.sin(2 * th - 5 * r + t * 0.27);
    return s * 0.5 + 0.5;
  },
};

const PREP: Partial<Record<FieldKind, Prep>> = {
  // Everything about the Reckoning's picture that never moves: distance and angle from the moon, and the skyline.
  reckon: {
    init: (o, g) => {
      const n = g.W * g.H, D = new Float32Array(n), A = new Float32Array(n), S = new Float32Array(n).fill(-1);
      const E = new Float32Array(n), G = new Float32Array(n), X = new Float32Array(n), L = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        const u = g.xs[i], v = g.ys[i], dx = u - o.cx, dy = v - o.cy;
        const d = Math.hypot(dx, dy);
        D[i] = d; A[i] = Math.atan2(dy, dx);
        E[i] = Math.exp(-d * 1.7); G[i] = Math.exp(-Math.max(0, d - o.rad) * o.glow); X[i] = Math.exp(-d * 1.2); L[i] = Math.log(d + 0.12);
        S[i] = skylineAt(u, v);
      }
      return { D, A, S, E, G, X, L };
    },
    // The Penalty's cracks wander with distance; one small table per frame replaces six sines per pixel.
    frame: (t, o, _g, st) => {
      if (o.stage !== 2) return st;
      const wd = new Float32Array(6 * 200);
      for (let j = 0; j < 6; j++) for (let b = 0; b < 200; b++) wd[j * 200 + b] = j * 1.0472 + (0.4 + 0.25 * (o.err ?? 0)) * Math.sin((b / 128) * 9 + j * 1.7 + t * (0.25 + 0.5 * (o.err ?? 0)));
      return { ...st, wd };
    },
  },
  web: {
    init: (_o, g) => {
      const n = g.W * g.H, h = [new Float64Array(n), new Float64Array(n)], a = [new Float64Array(n), new Float64Array(n)];
      for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) {
        const sgn = c ? -1 : 1, u = g.xs[i], v = g.ys[i];
        const dx = (u - sgn * 0.98) * sgn, dy = (v + sgn * 0.52) * -sgn; // measured into the screen from that corner
        h[c][i] = Math.hypot(dx, dy); a[c][i] = Math.atan2(dy, dx);
      }
      return { h, a };
    },
    frame: (t, _o, _g, st) => ({ h: st.h, a: st.a, sway: [0.012 * Math.sin(t * 0.6 + 0), 0.012 * Math.sin(t * 0.6 + 1)] }),
  },
  lattice: { frame: (_t, o) => ({ ca: Math.cos(o.ang), sa: Math.sin(o.ang) }) },
  // slow, never-repeating drift of the warp and the swirl's tightness
  swirl: { frame: (t) => ({ a: t * 0.31, b: t * 0.1913, c: t * 0.0737, k: 19 + 3 * Math.sin(t * 0.0571) }) },
  blobs: {
    frame: (t, o, g) => {
      const bx: number[] = [], by: number[] = [];
      for (let i = 0; i < o.n; i++) {
        bx.push(Math.sin(t * (0.11 + i * 0.037) + i * 2.1) * 0.85);
        by.push(Math.cos(t * (0.09 + i * 0.043) + i * 1.3) * 0.45);
      }
      let col: Float64Array | null = null;
      if (!o.inv) { col = new Float64Array(g.W); for (let x = 0; x < g.W; x++) col[x] = 0.04 * Math.sin(g.xs[x] * 3 - t * 0.2); }
      return { bx, by, col, W: g.W };
    },
  },
};

// ---------------------------------------------------------------------------------------------- particles
// Stateless: a particle's position is a pure function of time, so there is nothing to simulate and a still frame works.

type Plot = (x: number, y: number, rgb: Rgb, a: number) => void;

function cols(c: string | string[]): Rgb[] { return (Array.isArray(c) ? c : [c]).map(hex); }

const PARTS: Record<PartStyle, { n: number; draw: (p: Part, plot: Plot, W: number, H: number, t: number) => void }> = {
  embers: { n: 30, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c);
    for (let i = 0; i < countOf(p, 30); i++) {
      const sp = 0.025 + hash(i, 3) * 0.04, x = hash(i, 1) + 0.025 * Math.sin(t * 0.6 + i * 2.3), y = fract(hash(i, 2) - t * sp);
      const flick = 0.45 + 0.55 * Math.sin(t * 3 + i * 5) ** 2;
      plot(x * W, y * H, cs[i % cs.length], flick * (0.4 + 0.6 * Math.sin(y * Math.PI)));
    }
  } },
  flakes: { n: 44, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c);
    for (let i = 0; i < countOf(p, 44); i++) {
      const sp = 0.02 + hash(i, 3) * 0.035, x = hash(i, 1) + 0.04 * Math.sin(t * 0.4 + i * 1.7), y = fract(hash(i, 2) + t * sp);
      plot(x * W, y * H, cs[i % cs.length], 0.35 + 0.4 * hash(i, 4));
    }
  } },
  glints: { n: 26, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c);
    for (let i = 0; i < countOf(p, 26); i++) {
      const a = Math.max(0, Math.sin(t * (0.5 + hash(i, 3)) + hash(i, 4) * 6.28)) ** 6;
      if (a < 0.05) continue;
      const x = Math.round(hash(i, 1) * W), y = Math.round(hash(i, 2) * H), c = cs[i % cs.length];
      plot(x, y, c, a);
      if (a > 0.55) { plot(x - 1, y, c, a * 0.5); plot(x + 1, y, c, a * 0.5); plot(x, y - 1, c, a * 0.5); plot(x, y + 1, c, a * 0.5); }
    }
  } },
  lanterns: { n: 7, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c);
    for (let i = 0; i < countOf(p, 7); i++) {
      const sp = 0.012 + hash(i, 3) * 0.014, x = (hash(i, 1) + 0.04 * Math.sin(t * 0.3 + i * 2.2)) * W, y = fract(hash(i, 2) - t * sp) * H;
      const c = cs[i % cs.length], fade = Math.sin(fract(y / H) * Math.PI), fl = 0.8 + 0.2 * Math.sin(t * 2.2 + i * 4);
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const d = Math.hypot(dx, dy * 0.8); if (d > 3.2) continue;
        plot(x + dx, y + dy, c, (d < 1.3 ? 0.95 : 0.22 * (1 - d / 3.2)) * fade * fl);
      }
      plot(x, y - 3, c, 0.6 * fade); // the little hanger
    }
  } },
  confetti: { n: 34, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c);
    for (let i = 0; i < countOf(p, 34); i++) {
      const sp = 0.03 + hash(i, 3) * 0.05, x = (hash(i, 1) + 0.05 * Math.sin(t * 0.9 + i * 1.9)) * W, y = fract(hash(i, 2) + t * sp) * H;
      const c = cs[i % cs.length], flip = Math.sin(t * 2.5 + i * 3) > 0;
      const a = 0.45 + 0.4 * hash(i, 5);
      plot(x, y, c, a); plot(x + (flip ? 1 : 0), y + (flip ? 0 : 1), c, a * 0.8);
    }
  } },
  juggle: { n: 6, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c), n = countOf(p, 6);
    for (let i = 0; i < n; i++) {
      const phase = t * 0.42 + i / n, k = Math.floor(phase), f = phase - k;
      const left = 0.08, right = 0.92, dir = (k + i) % 2 ? 1 : -1;
      const x = (dir > 0 ? left + (right - left) * f : right - (right - left) * f) * W;
      const y = (0.9 - 0.62 * 4 * f * (1 - f)) * H; // an arc between the two hands
      const c = cs[i % cs.length];
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) if (dx + dy !== 0 && dx + dy !== 4 && dx - dy !== 2 && dy - dx !== 2) plot(x + dx - 1, y + dy - 1, c, 0.9);
    }
  } },
  coins: { n: 22, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c);
    for (let i = 0; i < countOf(p, 22); i++) {
      const sp = 0.03 + hash(i, 3) * 0.05, x = (hash(i, 1) + 0.02 * Math.sin(t * 0.7 + i)) * W, y = fract(hash(i, 2) + t * sp) * H;
      const wdt = Math.abs(Math.sin(t * 2.4 + i * 2.7)), c = cs[i % cs.length]; // a spinning coin: its width opens and closes
      plot(x, y, c, 0.9); plot(x, y + 1, c, 0.9);
      if (wdt > 0.35) { plot(x + 1, y, c, 0.8); plot(x + 1, y + 1, c, 0.8); }
      if (wdt > 0.75) { plot(x - 1, y, c, 0.7); plot(x - 1, y + 1, c, 0.7); }
    }
  } },
  // Ledger pages: pale rectangles tumbling up and across the sky, flipping edge-on as they go.
  pages: { n: 12, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c);
    for (let i = 0; i < countOf(p, 12); i++) {
      const sp = 0.03 + hash(i, 3) * 0.04, f = fract(hash(i, 2) - t * sp);
      const x = (fract(hash(i, 1) + f * 0.35) + 0.03 * Math.sin(t * 0.8 + i)) * W, y = f * H * 0.9;
      const c = cs[i % cs.length], wide = Math.abs(Math.sin(t * 1.6 + i * 2.3)) > 0.4, a = 0.85 * Math.sin(f * Math.PI);
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < (wide ? 3 : 1); dx++) plot(x + dx, y + dy, c, a * (dy === 1 && wide ? 0.55 : 1));
    }
  } },
  wind: { n: 16, draw: (p, plot, W, H, t) => {
    const cs = cols(p.c);
    for (let i = 0; i < countOf(p, 16); i++) {
      const sp = 0.12 + hash(i, 3) * 0.14, x = fract(hash(i, 1) + t * sp) * (W + 20) - 10, y = (hash(i, 2) + 0.01 * Math.sin(t + i)) * H, len = 5 + Math.floor(hash(i, 4) * 6);
      for (let k = 0; k < len; k++) plot(x - k, y, cs[0], 0.4 * (1 - k / len));
    }
  } },
};
function countOf(p: Part, base: number): number { return Math.max(1, Math.round(base * (p.n ?? 1))); }

/** Where a scene's particles land at scene time t: `emit` gets each whole pixel (on screen) with its colour and opacity (0..1],
 *  in drawing order. Both renderers draw them from this, so they show exactly the same particles. The stars go out as
 *  `dawn` comes (0..1). */
export function drawParticles(scene: Scene, W: number, H: number, t: number, emit: (ix: number, iy: number, c: Rgb, a: number) => void, dawn = 0): void {
  const plot: Plot = (x, y, c, a) => {
    const ix = Math.round(x), iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= W || iy >= H || a <= 0.02) return;
    emit(ix, iy, c, a > 1 ? 1 : a);
  };
  for (const p of scene.parts ?? []) PARTS[p.s].draw(p.s === 'glints' && dawn > 0 ? { ...p, n: (p.n ?? 1) * (1 - 0.85 * dawn) } : p, plot, W, H, t);
}

// ---------------------------------------------------------------------------------------------- dawn and the lights

/** Dawn works in horizontal bands: the sky warms most near the horizon (the bottom of the screen). */
export const DAWN_BANDS = 8;
/** Which band row y (0 at the top) of H is in. */
export const bandOf = (y: number, H: number) => Math.min(DAWN_BANDS - 1, Math.floor((y / H) * DAWN_BANDS));
/** Where pixel (x, y) is in the lights' 4-step cycle: diagonal bands, so light runs along the threads. */
export const phaseOf = (x: number, y: number) => ((x + (y >> 1)) >> 1) & 3;
/** The lights step through their 4 shades at 6 steps a second (of real time, not the scene's). */
export const lightStep = (time: number) => Math.floor(time * 6);

/** A scene's colours at `dawn` (0..1): one 5-colour palette per band (`pal`, band b at b*5), and four shades of each band's
 *  brightest colour for the lights to cycle through (`cyc`, band b at b*4; classic palette cycling). Little-endian RGBA. */
export function dawnPalette(scene: Scene, dawn: number, pal = new Uint32Array(DAWN_BANDS * 5), cyc = new Uint32Array(DAWN_BANDS * 4)) {
  const palRgb = scene.pal.map(hex), dawnRgb = DAWN.map(hex), white: Rgb = [255, 246, 222];
  const L = palRgb.length, last = L - 1;
  for (let b = 0; b < DAWN_BANDS; b++) {
    const f = dawn * 0.85 * (0.35 + 0.65 * Math.pow(b / (DAWN_BANDS - 1), 1.3));
    const row = palRgb.map((c, l) => mix(c, dawnRgb[l], f));
    row.forEach((c, l) => { pal[b * L + l] = px(c); });
    const top = row[last], below = row[last - 1];
    [top, mix(top, white, 0.3), top, mix(top, below, 0.45)].forEach((c, k) => { cyc[b * 4 + k] = px(c); });
  }
  return { pal, cyc };
}

/** How near dawn the sky is: it creeps toward the target a little on every frame drawn (about a second at 12 fps), or
 *  jumps there with `snap`. Both renderers step it the same way (pixel-bg.ts holds the one in use). */
export function dawnEase(): { set(k: number, snap?: boolean): void; step(): number; readonly at: number } {
  let at = 0, to = 0;
  return {
    set(k, snap = false) { to = clamp01(k); if (snap) at = to; },
    step() { if (at !== to) at = Math.abs(to - at) < 0.004 ? to : at + (to - at) * 0.12; return at; },
    get at() { return at; },
  };
}

// ---------------------------------------------------------------------------------------------- renderer

export interface LoomRenderer {
  draw(buf: Uint32Array, t: number): void;
  /** How near dawn the round is, 0..1 (Tallies used). The sky creeps there over about a second, or jumps with `snap`. */
  setDawn(k: number, snap?: boolean): void;
}

/** Build a renderer for a scene at W×H pixels. `draw` fills the whole buffer (W*H little-endian RGBA pixels) for time t (s). */
export function makeRenderer(scene: Scene, W: number, H: number): LoomRenderer {
  const n = W * H;
  const xs = new Float32Array(n), ys = new Float32Array(n), rr = new Float32Array(n), th = new Float32Array(n);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const u = (x - W / 2) / (W / 2), v = (y - H / 2) / (W / 2);
    xs[i] = u; ys[i] = v; rr[i] = Math.hypot(u, v); th[i] = Math.atan2(v, u);
  }
  const geo: Geo = { W, H, xs, ys, rr, th };
  const prep = PREP[scene.field], stat = prep?.init?.(scene.opt ?? {}, geo);
  const field = FIELDS[scene.field], o = scene.opt ?? {}, speed = scene.speed ?? 1;
  const L = scene.pal.length, last = L - 1, lights = scene.lights !== false;
  const band = new Uint8Array(n), ph = new Uint8Array(n);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { band[i] = bandOf(y, H); ph[i] = phaseOf(x, y); }
  const { pal, cyc } = dawnPalette(scene, 0);
  const dawn = dawnEase();
  let built = 0;
  const blend = (ix: number, iy: number, c: Rgb, k: number) => {
    const j = iy * W + ix, d = buf_ref!;
    const q = d[j], dr = q & 255, dg = (q >> 8) & 255, db = (q >> 16) & 255;
    d[j] = px([dr + (c[0] - dr) * k, dg + (c[1] - dg) * k, db + (c[2] - db) * k]);
  };
  let buf_ref: Uint32Array | null = null;
  return {
    setDawn(k, snap = false) { dawn.set(k, snap); },
    draw(buf, time) {
      const d = dawn.step();
      if (d !== built) { built = d; dawnPalette(scene, d, pal, cyc); }
      const t = time * speed;
      const k = prep?.frame?.(t, o, geo, stat);
      const step = lightStep(time);
      for (let i = 0; i < n; i++) {
        let l = Math.floor(field(xs[i], ys[i], rr[i], th[i], t, o, k, i) * L);
        if (l < 0) l = 0; else if (l > last) l = last;
        if (rr[i] > 1.05 && l > 0) l--; // darker corners
        buf[i] = l === last && lights ? cyc[band[i] * 4 + ((ph[i] - step) & 3)] : pal[band[i] * L + l];
      }
      buf_ref = buf;
      drawParticles(scene, W, H, t, blend, d);
    },
  };
}

/** The market swirl's JS renderer: what makeRenderer(MARKET_SWIRL) draws, pixel for pixel (tests/loom-scenes.test.ts),
 *  in a loop of its own. Sharing makeRenderer's loop would make its call to the field function see two kinds of field on
 *  every visit to the market, and the JS engine then runs the Loom's backdrop markedly slower. The market has no dawn
 *  and no cycling lights. */
export function makeSwirlRenderer(W: number, H: number): LoomRenderer {
  const n = W * H, pal = new Uint32Array(MARKET_SWIRL.pal.map((c) => px(hex(c)))), last = pal.length - 1;
  const xs = new Float32Array(n), ys = new Float32Array(n), rr = new Float32Array(n), th = new Float32Array(n);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const u = (x - W / 2) / (W / 2), v = (y - H / 2) / (W / 2);
    xs[i] = u; ys[i] = v; rr[i] = Math.hypot(u, v); th[i] = Math.atan2(v, u);
  }
  return {
    setDawn() {},
    draw(buf, t) {
      // slow, never-repeating drift of the warp and the swirl's tightness (as PREP.swirl.frame)
      const a = t * 0.31, b = t * 0.1913, c = t * 0.0737, k = 19 + 3 * Math.sin(t * 0.0571);
      for (let i = 0; i < n; i++) {
        const u = xs[i], v = ys[i], r = rr[i];
        const warp = 0.9 * Math.sin(4.3 * u + a) + 0.75 * Math.sin(5.1 * v - b) + 0.55 * Math.sin(3.3 * (u - v) + c)
          + 0.4 * Math.sin(8 * r - 2 * th[i] + a * 1.3); // wavy edges along the arms
        const s = Math.sin(4 * th[i] + k * Math.pow(r, 0.8) + warp - t * 0.42)
          + 0.25 * Math.sin(2 * th[i] - 5 * r + t * 0.27);
        let l = Math.floor((s * 0.5 + 0.5) * pal.length);
        if (l < 0) l = 0; else if (l > last) l = last;
        if (r > 1.05 && l > 0) l--; // darker corners
        buf[i] = pal[l];
      }
    },
  };
}
