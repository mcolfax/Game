// The count at the Loom. While a Tally plays, big Chips and Mult plates sit under the Loom and count there: the pattern
// being scored is named above it, and a trinket that fires is held up beside it with what it does. The left panel stays
// lit and keeps step (plates and scale) while the rest of the screen dims (html.tallying in round.css). At the end the
// plates slide together, the total stands large over the Loom, then flies to the scale, and only then do the points rise.
//
// The layer belongs to the play screen, so a window opened mid-Tally covers it and a jolt moves it with everything else.
// Its places are measured from the Loom, which differs per stage; an upright phone has no room beside the Loom, so
// there the trinket takes the pattern's place above it.
import { FRAME, frames, READ, tallyBeat as beat } from './motion';
import { reducedMotion } from './a11y';
import { rectOf } from './rects';
import { rollText } from './tally-fx';
import { spark } from './particles';
import { sfx } from './audio';
import { fmt } from '../game/scoring';

interface Count { root: HTMLElement; chips: HTMLElement; mult: HTMLElement; name: HTMLElement; trinket: HTMLElement; total: HTMLElement }
let count: Count | null = null;

const GAP = 15; // between the Loom and the plates
const HAND_PAD = 10; // the empty strip over the hand's tiles (.hand), less a gap
const CARD = 112; // the trinket's width

/** Put every piece where the Loom is now, in layout px of the play screen (the stage may be scaled). */
function place(): void {
  if (!count) return;
  const screen = count.root.parentElement, loom = screen?.querySelector<HTMLElement>('.loom'), board = screen?.querySelector<HTMLElement>('.board');
  if (!screen || !loom || !board) return;
  const s = screen.getBoundingClientRect(), k = s.width / screen.offsetWidth || 1;
  const l = loom.getBoundingClientRect(), b = board.getBoundingClientRect();
  const x = (l.left - s.left) / k, y = (l.top - s.top) / k, w = l.width / k, h = l.height / k;
  // Under the Loom and clear of the hand's tiles, which light up when they score; over the dimmed hand where there is no
  // room for that, and never past the window's foot.
  const foot = (innerHeight - s.top) / k;
  const hand = screen.querySelector('.hand')?.getBoundingClientRect();
  const room = hand ? (hand.top - s.top) / k + HAND_PAD - (y + h + GAP) : Infinity;
  const ph = Math.round(Math.min(88, Math.max(64, foot * 0.112), room >= 64 ? room : Infinity));
  const set = (key: string, v: number) => count!.root.style.setProperty(key, `${v.toFixed(1)}px`);
  set('--x', x); set('--y', y); set('--w', w); set('--h', h);
  set('--py', Math.min(y + h + GAP, foot - ph - 8)); set('--ph', ph);
  set('--tx', Math.max((b.left - s.left) / k, x - CARD - 7)); set('--tw', CARD);
  fit(count.chips); fit(count.mult);
}

/** Digits are 0.6em wide: a long number is written smaller, so it always stays on its plate. */
function fit(el: HTMLElement): void {
  el.style.setProperty('--len', String((el.textContent ?? '').length || 1));
}

const replace = (): void => { requestAnimationFrame(place); };

/** Raise the layer, before the first beat. Returns the big plates, which every effect of the Tally aims at. */
export function startCount(): { chips: HTMLElement; mult: HTMLElement } | null {
  endCount();
  const screen = document.querySelector<HTMLElement>('.screen.play');
  if (!screen) return null;
  const root = document.createElement('div');
  root.className = 'count';
  root.setAttribute('aria-hidden', 'true'); // the panel's own figures say the same
  root.innerHTML = '<div class="ct-name"></div><div class="ct-plate c">0</div><div class="ct-x">×</div><div class="ct-plate m">0</div><div class="ct-trinket" hidden></div><div class="ct-total" hidden></div>';
  screen.append(root);
  const q = (sel: string) => root.querySelector<HTMLElement>(sel)!;
  count = { root, chips: q('.c'), mult: q('.m'), name: q('.ct-name'), trinket: q('.ct-trinket'), total: q('.ct-total') };
  place();
  addEventListener('resize', replace);
  return { chips: count.chips, mult: count.mult };
}

/** The layer drops into place. (Called once the Tally's positions have been read, so none is read mid-drop.) */
export function raiseCount(): void {
  frames(count?.root, [{ transform: 'translateY(-28px)', opacity: 0 }, { transform: 'translateY(-10px)', opacity: 0.6 }, { transform: 'translateY(4px)', opacity: 1 }, { transform: 'none' }], beat(FRAME * 2));
}

/** Take the layer away: the Tally is over, or its screen has gone. */
export function endCount(): void {
  removeEventListener('resize', replace);
  count?.root.remove();
  count = null;
}

/** A number hops: up in one frame, back in two. */
export function hop(el: Element | null, by = 1.08): void {
  frames(el, [{ transform: `scale(${by})` }, { transform: `scale(${by})` }, { transform: `scale(${1 + (by - 1) * 0.4})` }, { transform: 'none' }], beat(90));
}

export function countTo(chips: string, mult: string): void {
  if (!count) return;
  count.chips.textContent = chips; fit(count.chips);
  count.mult.textContent = mult; fit(count.mult);
}

/** Name the pattern above the Loom ('' clears it). It takes the trinket down. */
export function countName(name: string): void {
  if (!count) return;
  count.trinket.hidden = true;
  count.name.textContent = name;
}

/** The Loom wove nothing: say so where a pattern's name would be, with no plates to count on. */
export function countNothing(text: string): void {
  countName(text);
  count?.root.classList.add('bare');
}

/** Hold a trinket up beside the Loom: its picture, its name and what it just did. */
export function countTrinket(uid: number, pic: string, name: string, effect: string, tone: string): void {
  if (!count) return;
  const el = count.trinket, same = !el.hidden && el.dataset.uid === String(uid);
  if (!same) {
    el.dataset.uid = String(uid);
    el.innerHTML = `${pic}<span class="ct-say"><b></b><em></em></span>`;
    el.querySelector('b')!.textContent = name;
    el.hidden = false;
    frames(el, [{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'translateY(-20%)', opacity: 1 }, { transform: 'translateY(5%)' }, { transform: 'none' }], beat(120));
  }
  const say = el.querySelector('em')!;
  say.textContent = effect;
  say.className = `is-${tone}`;
  if (same) hop(say, 1.2);
}

/** The plates slide into each other; resolves at the moment they meet. */
async function collide(): Promise<void> {
  if (!count || reducedMotion()) return;
  const slide = (s: number) => [0, -8, 14, 36, 56].map((p) => ({ transform: `translateX(${s * p}%)` }));
  const f = beat(130);
  frames(count.chips, slide(1), f, { fill: 'forwards' });
  frames(count.mult, slide(-1), f, { fill: 'forwards' });
  await new Promise((r) => setTimeout(r, f * 4));
  if (!count) return;
  const a = rectOf(count.chips), b = rectOf(count.mult), x = (a.left + b.right) / 2, y = a.top + a.height / 2;
  for (let i = 0; i < 10; i++) {
    const t = (i / 10) * Math.PI * 2;
    spark('M2 2h3v3h-3z', x, y, i % 2 ? 7 : 10, i % 3 ? '#ffd98a' : '#fff6d0', Math.round(Math.cos(t) * 60), Math.round(Math.sin(t) * 34), 90, 0, 520);
  }
}

/** The plates collide and the total rolls up large over the Loom. */
export async function countTotal(total: number, ms: number): Promise<void> {
  if (!count) return;
  countName('');
  await collide();
  sfx.collide();
  if (!count) return;
  count.root.classList.add('done');
  count.total.hidden = false;
  count.total.style.setProperty('--len', String(fmt(total).length));
  rollText(count.total, '', total, ms);
  hop(count.total, 1.25);
}

/** The total flies to the debt scale, lands on it and rests there a moment; then the layer comes down. */
export async function landTotal(to: Element | null): Promise<void> {
  if (count && to && !reducedMotion()) {
    const a = rectOf(count.total), b = to.getBoundingClientRect();
    const k = a.width / count.total.offsetWidth || 1;
    const dx = (b.left + b.width / 2 - a.left - a.width / 2) / k, dy = (b.top + b.height / 2 - a.top - a.height / 2) / k;
    // It lands a little wider than the scale, so the number can still be read there.
    const end = Math.min(0.6, Math.max(0.2, (b.width * 1.4) / a.width)), n = 9;
    const at = (t: number, s: number) => ({ transform: `translate(${dx * t}px, ${dy * t}px) scale(${s})` });
    const poses = Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) ** 1.5; return at(t, 1 + (end - 1) * t); });
    // It holds its last pose (fill), or it would jump back over the Loom before the layer is taken away.
    const fly = frames(count.total, [...poses, at(1, end * 1.15), at(1, end)], beat(150), { fill: 'forwards' });
    if (fly) {
      await fly.finished.catch(() => undefined);
      await new Promise((r) => setTimeout(r, beat(READ.landed)));
    }
  }
  endCount();
}
