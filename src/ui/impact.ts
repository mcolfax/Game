// How hard a hit lands. Every score in a Tally is weighed by its share of the round's debt, so the same ×2 is a nudge
// against a huge debt and a blow against a small one, and the biggest moment keeps the biggest effect:
//   nudge  under 4%      the number hops
//   knock  4 to 25%      it hops higher and sparks fly off the plate
//   blow   over 25%      more sparks, a moment's hit-stop, and the Loom jolts
//   paid   the debt is covered: the only one that takes the whole screen, in gold (paidHit)
// Motion moves in hard steps. Below Full motion only the words and numbers change; Screen shake off stills the jolts.
import { S } from './store';
import { FRAME, frames, tallyBeat as beat } from './motion';
import { reducedMotion } from './a11y';
import { rectOf } from './rects';
import { spark } from './particles';
import { addFx } from './juice';
import { hop } from './count-fx';
import { artPx } from './scene-fx';

export type Impact = 'nudge' | 'knock' | 'blow';
export const KNOCK_AT = 0.04;
export const BLOW_AT = 0.25;

/** The weight of a hit that adds `gain` to a round owing `debt`. */
export function impactOf(gain: number, debt: number): Impact {
  const share = gain / Math.max(1, debt);
  return share > BLOW_AT ? 'blow' : share >= KNOCK_AT ? 'knock' : 'nudge';
}

const HOP: Record<Impact, number> = { nudge: 1.06, knock: 1.16, blow: 1.34 };
const VIOLET = ['#c98cf2', '#efd6ff'], JADE = ['#4cc7a0', '#d2fbe9'], GOLD = ['#ffd98a', '#e8b04a', '#fff3cf'];

/** Square sparks thrown out in a ring from the middle of `el` (sizes are for a 1440 px wide window, less on a smaller one). */
function sparks(el: Element, n: number, reach: number, size: number, colors: string[]): void {
  const r = rectOf(el), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const z = Math.min(1, Math.max(0.5, innerWidth / 1440));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, d = reach * z * (1 + (k % 3) * 0.25);
    spark('M0 0h7v7h-7z', x, y, size * z, colors[k % colors.length], Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d * 0.7), 0, 0, beat(1300));
  }
}

/** Knock something aside by `px` and back, in four hard poses. */
function jolt(el: Element | null, px: number): void {
  if (!S.ui.shake) return;
  frames(el, [{ transform: `translate(${px}px, ${-px}px)` }, { transform: `translate(${-px}px, ${px}px)` }, { transform: `translate(${px / 2}px, 0)` }, { transform: 'none' }], beat(120));
}

/** A score lands on a plate. */
export function hit(plate: Element | null, how: Impact, chips = false): void {
  if (!plate) return;
  hop(plate, HOP[how]);
  if (how === 'nudge' || reducedMotion()) return;
  const blow = how === 'blow';
  sparks(plate, blow ? 22 : 8, blow ? 260 : 190, blow ? 11 : 8, chips ? JADE : VIOLET);
  if (blow) jolt(document.querySelector('.loom'), 5);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** The light's length in art frames (0.67 s; it does not follow the Tally's speed, so it never becomes a flash). */
export const LIGHT_FRAMES = 8;
export interface Box { x: number; y: number; w: number; h: number }

/**
 * The light of a paid debt at one art pixel, `t` (0 to 1) of the way through: 0 for none, then 1 to 3 from deep to bright
 * gold. It comes in from the window's edges, reaches `reach` px inward, and thins out through the dither. It gives way
 * round `clear` (the top bar's buttons) and never touches it.
 */
export function lightAt(x: number, y: number, W: number, H: number, t: number, reach: number, clear: Box | null): number {
  const r = reach * (0.4 + 0.6 * Math.min(1, t * 2));
  const side = (d: number) => Math.max(0, 1 - d / r);
  let v = Math.min(1, side(Math.min(x, W - 1 - x)) + side(Math.min(y, H - 1 - y))) * (t < 0.35 ? 1 : (1 - t) / 0.65);
  if (clear) {
    const dx = Math.max(clear.x - x, x - (clear.x + clear.w - 1), 0), dy = Math.max(clear.y - y, y - (clear.y + clear.h - 1), 0);
    v *= Math.min(1, Math.hypot(dx, dy) / 8);
  }
  if (v <= (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16) return 0;
  return v > 0.7 ? 3 : v > 0.35 ? 2 : 1;
}

const LIGHT = [0, 0xff1f71b4, 0xff4ab0e8, 0xff8ad9ff]; // #b4711f, #e8b04a, #ffd98a, little-endian

/** Gold light over the whole window, once: nothing strobes. */
function paidLight(): void {
  const u = artPx(innerWidth, innerHeight), W = Math.ceil(innerWidth / u), H = Math.ceil(innerHeight / u);
  const cv = addFx(document.createElement('canvas'));
  cv.className += ' paid-frame';
  cv.setAttribute('aria-hidden', 'true');
  cv.width = W; cv.height = H;
  cv.style.width = `${W * u}px`; cv.style.height = `${H * u}px`;
  // The buttons are measured at rest, with room for the jolt that follows.
  const b = document.querySelector('.topbar .settings')?.getBoundingClientRect(), pad = 12;
  const x = b ? Math.floor((b.left - pad) / u) : 0, y = b ? Math.floor((b.top - pad) / u) : 0;
  const clear = b && b.width ? { x, y, w: Math.ceil((b.right + pad) / u) - x, h: Math.ceil((b.bottom + pad) / u) - y } : null;
  const g = cv.getContext('2d')!, img = g.createImageData(W, H), px = new Uint32Array(img.data.buffer);
  const reach = Math.min(W, H) * 0.13;
  let k = 0;
  const step = (): void => {
    if (k === LIGHT_FRAMES) { cv.remove(); return; }
    const t = k++ / LIGHT_FRAMES;
    for (let py = 0, i = 0; py < H; py++) for (let x2 = 0; x2 < W; x2++, i++) px[i] = LIGHT[lightAt(x2, py, W, H, t, reach, clear)];
    g.putImageData(img, 0, 0);
    setTimeout(step, FRAME);
  };
  step();
}

/** The debt is covered: gold light comes in from the edges of the screen, gold flies off the scale and the screen jolts once. */
export function paidHit(from: Element | null): void {
  if (!from || reducedMotion()) return;
  paidLight();
  sparks(from, 60, 420, 14, GOLD);
  jolt(document.querySelector('.screen.play'), 9);
  hop(from, 1.12);
}
