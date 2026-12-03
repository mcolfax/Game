// The look of a pack opening, as numbers. Pure (no DOM, no game state) so it can be tested and tuned
// (docs/design/pack-reveal-tuner.html produced the "full" values). pack-reveal.ts plays it.
export type FxLevel = 'full' | 'gentle' | 'off';
export type PackKindId = 'fortune' | 'tile' | 'star' | 'spirit';

export interface Bit { dx: number; dy: number; size: number; color: string; ms: number }

export interface Plan {
  level: Exclude<FxLevel, 'off'>;
  /** 0 plain, 1 uncommon or Big, 2 rare, 3 legendary: bigger, brighter reveals for better contents. */
  tier: number;
  /** Shaking time before the flash, ms at 1x. */
  windowMs: number;
  angles: number[];      // degrees, one per shake (4)
  bright: number[];      // brightness reached after each shake
  scales: number[];      // swell after each shake
  flashMs: number;
  peak: number;          // flash opacity
  ring: string;          // CSS colour of the flash
  burstScale: number;
  burstMs: number;
  bits: Bit[];
  jolt: number;          // px
  cardMs: number;
  stagger: number;
  startScale: number;
  overshoot: number;
  /** Cards fly out of the envelope (full) or just fade in (gentle). */
  fly: boolean;
  detailsAfter: number;
  /** Whole reveal, ms at 1x, for `n` choices. */
  totalMs: (n: number) => number;
}

/** Flash colour per pack, then rarer reveals glow gold / legendary pink (those are theme variables, so colour-blind modes follow). */
/** The flash never gets brighter than this share of the sheet, and happens once, so it stays clear of flash-safety limits. */
export const MAX_PEAK = 0.7;
export const KIND_RING: Record<PackKindId, string> = { fortune: '#6fe0a8', tile: '#ffc060', star: '#d9b8ff', spirit: '#7fe0f0' };
const BIT_COLORS = ['#c3402b', '#a3301f', '#e4684f', '#e8b04a', '#ffd98a', '#fff7d6'];

/** How special the contents are. `ranks` is one 0..3 value per choice (spirit rarity, sealed/edition tiles), `big` bumps it. */
export function revealTier(ranks: number[], big: boolean): number {
  return Math.max(0, Math.min(3, Math.max(0, ...ranks) + (big ? 1 : 0)));
}

function rand(i: number, salt: number): number {
  let h = (i * 2654435761 + salt * 40503) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

export function planReveal(kind: PackKindId, tier: number, level: FxLevel, screenShake: boolean): Plan | null {
  if (level === 'off') return null;
  const ring = tier >= 3 ? 'var(--rar-legendary)' : tier === 2 ? 'var(--rar-rare)' : KIND_RING[kind];
  if (level === 'gentle') {
    // No flashing, shaking, jolting or sparks: the envelope slowly glows, softly fades, and the choices fade in.
    return {
      level, tier, windowMs: 700, angles: [0, 0, 0, 0], bright: [1.1, 1.2, 1.25, 1.3], scales: [1.02, 1.04, 1.05, 1.06],
      flashMs: 700, peak: 0.28, ring, burstScale: 1.06, burstMs: 300, bits: [], jolt: 0,
      cardMs: 320, stagger: 90, startScale: 0.96, overshoot: 1, fly: false, detailsAfter: 160,
      totalMs: (n) => 700 + 60 + Math.max(0, n - 1) * 90 + 320 + 200,
    };
  }
  const amax = 16 + tier, amin = 3, glow = 3.2 + 0.2 * tier, swell = 1.22;
  const step = (i: number) => (i + 1) / 4;
  const bits: Bit[] = Array.from({ length: 40 + 10 * tier }, (_, i) => {
    const a = rand(i, 1) * Math.PI * 2, v = 70 + rand(i, 2) * 190;
    return { dx: Math.cos(a) * v, dy: Math.sin(a) * v - 30, size: 4 + Math.floor(rand(i, 3) * 3) * 2, color: BIT_COLORS[i % BIT_COLORS.length], ms: 800 + rand(i, 4) * 400 };
  });
  const plan: Plan = {
    level, tier, windowMs: 1120,
    angles: [0, 1, 2, 3].map((i) => amin + ((amax - amin) * i) / 3),
    bright: [0, 1, 2, 3].map((i) => 1 + (glow - 1) * step(i)),
    scales: [0, 1, 2, 3].map((i) => 1 + (swell - 1) * step(i)),
    flashMs: 520, peak: Math.min(MAX_PEAK, 0.55 + 0.08 * tier), ring, burstScale: 1.85, burstMs: 220, bits,
    jolt: screenShake ? 8 + 2 * tier : 0,
    cardMs: 420, stagger: 135, startScale: 0.45, overshoot: 1.14, fly: true, detailsAfter: 380,
    totalMs: (n) => Math.max(1120 + 60 + Math.max(0, n - 1) * 135 + 420, 1120 + 380 + 300) + 150,
  };
  return plan;
}
