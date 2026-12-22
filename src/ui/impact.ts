// How hard a hit lands. Every score in a Tally is weighed by its share of the round's debt, so the same ×2 is a nudge
// against a huge debt and a blow against a small one, and the biggest moment keeps the biggest effect:
//   nudge  under 4%      the number hops
//   knock  4 to 25%      it hops higher and sparks fly off the plate
//   blow   over 25%      more sparks, a moment's hit-stop, and the Loom jolts
//   paid   the debt is covered: the only one that takes the whole screen, in gold (paidHit)
// Motion moves in hard steps. Below Full motion only the words and numbers change; Screen shake off stills the jolts.
import { S } from './store';
import { frames, tallyBeat as beat } from './motion';
import { reducedMotion } from './a11y';
import { rectOf } from './rects';
import { spark } from './particles';
import { addFx } from './juice';
import { hop } from './count-fx';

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

/** The debt is covered: a gold frame closes round the whole screen, gold flies off the scale and the screen jolts once. */
export function paidHit(from: Element | null): void {
  if (!from || reducedMotion()) return;
  const frame = addFx(document.createElement('div'));
  frame.className += ' paid-frame';
  frame.addEventListener('animationend', () => frame.remove());
  sparks(from, 60, 420, 14, GOLD);
  jolt(document.querySelector('.screen.play'), 9);
  hop(from, 1.12);
}
