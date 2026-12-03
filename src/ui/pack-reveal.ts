// The shake-and-flash that opens a booster pack. The envelope shakes three times (harder each time),
// flashes, and the choices pop in. Nothing here animates by itself: the whole screen re-renders on every
// state change, so the overlay asks "how far through am I?" each time it is drawn, and CSS picks the
// animation up from that point (negative animation-delay). Click anywhere to skip.
import type { RunState } from '../game/types';
import { S } from './store';
import { sfx } from './audio';

/** Beats in ms at 1× speed (the CSS in style.css uses the same numbers). */
export const SHAKES = [200, 440, 680];
export const FLASH_AT = 960;
export const CARD_STAGGER = 80;
export const CARD_POP = 420;

type Pack = NonNullable<RunState['pack']>;
let cur: { pack: Pack; t0: number; total: number; timers: number[] } | null = null;

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Time scale: the scoring-speed setting also quickens the reveal. */
export const revealK = () => 1 / Math.max(1, S.ui.speed || 1);

/** Call when a pack has just been bought. Resuming a saved run into an open pack does not replay it. */
export function startReveal(p: Pack | null | undefined) {
  stopTimers();
  cur = null;
  if (!p || reduced()) return;
  const k = revealK();
  const total = (FLASH_AT + p.options.length * CARD_STAGGER + CARD_POP + 150) * k;
  const timers: number[] = [];
  const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms * k));
  SHAKES.forEach((ms, i) => at(ms, () => sfx.packShake(i)));
  at(FLASH_AT, () => sfx.packBurst());
  p.options.forEach((_, i) => at(FLASH_AT + 60 + i * CARD_STAGGER, () => sfx.packLand(i)));
  cur = { pack: p, t0: performance.now(), total, timers };
}

/** Milliseconds into the reveal, or null when it is over, skipped or never started for this pack. */
export function revealElapsed(p: Pack): number | null {
  if (!cur || cur.pack !== p) return null;
  const el = performance.now() - cur.t0;
  if (el >= cur.total) { stopTimers(); cur = null; return null; }
  return el;
}

export function skipReveal() { stopTimers(); cur = null; }

function stopTimers() { cur?.timers.forEach((t) => clearTimeout(t)); }
