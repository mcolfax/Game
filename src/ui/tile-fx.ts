// Lucky and Iron tiles at the Tally (picked from the animation board: "Dice and clang").
//  - Lucky hits: a small die tumbles over the tile and lands on 1, then a green ring.
//  - Iron in hand: the tile shudders like a struck bell and throws two grey shock rings. While a Collector hides the
//    suits the whole hand does it instead, so nothing points at the tile (ironHandFx).
import { sfx } from './audio';
import { reducedMotion } from './a11y';
import { FRAME, frames, tallyBeat } from './motion';
import { rectOf } from './rects';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function at(target: Element, html: string, cls: string, dy = 0): HTMLElement {
  const r = target.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height / 2 + dy}px`;
  document.body.appendChild(el);
  return el;
}

function ring(target: Element, color: string, delay = 0) {
  const el = at(target, '', 'tfx-ring');
  el.style.borderColor = color;
  el.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.2)', opacity: 0 }], { duration: 480, delay, easing: 'ease-out', fill: 'both' }).onfinish = () => el.remove();
}

/** Rooted tiles after each render: when a badge's value rises (the tile stayed through a Tally), it pops and the tile
 *  throws a green ring. The first call only records values, so loading a saved run plays nothing. */
const rootSeen = new Map<string, number>();
let rootPrimed = false;
export function rootFx() {
  const live = new Set<string>();
  document.querySelectorAll<HTMLElement>('.rootbadge[data-id]').forEach((b) => {
    const id = b.dataset.id!, v = Number(b.dataset.v);
    live.add(id);
    const was = rootSeen.get(id);
    rootSeen.set(id, v);
    if (!rootPrimed || (was !== undefined && v <= was)) return;
    sfx.root();
    if (reduced()) return;
    b.animate([{ transform: 'scale(1.7)', background: '#c8f0a0' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    ring(b.closest('.cell') ?? b, '#7fb257');
  });
  for (const id of [...rootSeen.keys()]) if (!live.has(id)) rootSeen.delete(id);
  rootPrimed = true;
}

/** Pawned and Borrowed trinkets on the rack: when a round passes, each frame pulses once in its deal's colour
 *  (the pawn fee is taken, the loan counts down). A Borrowed trinket that crumbled is named in a toast. */
let roundKey = '';
export function stickerFx(run: { night: number; hour: number; crumbled?: string[] } | null, toast: (html: string) => void) {
  if (!run) { roundKey = ''; return; }
  if (run.crumbled?.length) { toast(`${run.crumbled.join(', ')} crumbled: ${run.crumbled.length > 1 ? 'they were' : 'it was'} only Borrowed.`); delete run.crumbled; }
  const k = `${run.night}:${run.hour}`;
  const was = roundKey;
  roundKey = k;
  if (!was || was === k || reduced()) return;
  document.querySelectorAll<HTMLElement>('.trinket.stk-pawned, .trinket.stk-borrowed').forEach((el) => {
    const c = getComputedStyle(el).outlineColor;
    el.animate([{ boxShadow: `0 0 0 0 ${c}` }, { boxShadow: `0 0 14px 3px ${c}` }, { boxShadow: `0 0 0 0 ${c}` }], { duration: 600, easing: 'ease-out' });
  });
}

/** q: how much of the effect to play (the Tally compresses later beats). */
export function luckyFx(target: Element | null, q: number) {
  if (!target) return;
  const tile = target.querySelector('.tile') ?? target;
  const h = tile.getBoundingClientRect().height;
  const die = at(tile, '<b>5</b>', 'tfx-die', -h * 0.75);
  const face = die.firstElementChild as HTMLElement;
  if (reduced() || q < 1) {
    face.textContent = '1';
    die.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: 700 * Math.max(q, 0.6), fill: 'both' }).onfinish = () => die.remove();
    ring(tile, '#4cc7a0');
    return;
  }
  const faces = ['3', '6', '2', '4', '5', '1'];
  faces.forEach((f, i) => setTimeout(() => { face.textContent = f; }, 55 * (i + 1)));
  die.animate([
    { transform: 'translate(-50%,-50%) translateY(-26px) rotate(0deg) scale(.8)' },
    { transform: 'translate(-50%,-50%) translateY(0) rotate(400deg) scale(1)', offset: 0.6 },
    { transform: 'translate(-50%,-50%) translateY(-6px) rotate(470deg)', offset: 0.8 },
    { transform: 'translate(-50%,-50%) rotate(540deg)' },
  ], { duration: 380, easing: 'ease-out', fill: 'both' }).onfinish = () => {
    die.animate([{ transform: 'translate(-50%,-50%) scale(1.35)' }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.4 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 650, easing: 'ease-out', fill: 'both' }).onfinish = () => die.remove();
    ring(tile, '#4cc7a0');
    sfx.dice();
  };
}

export function ironFx(target: Element | null, q: number) {
  if (!target) return;
  sfx.clang();
  if (!reduced()) target.animate([0, 1, 2, 3, 4, 5, 6, 7].map((i) => ({ transform: `translateX(${i === 7 ? 0 : (i % 2 ? -1 : 1) * (4 - i * 0.5)}px)` })), { duration: 380, easing: 'linear' });
  ring(target, '#cfd4de');
  if (q >= 1) ring(target, '#cfd4de', 130);
}

/** Iron in a hand whose suits are hidden: the same clang, but the hand shudders as one and one band runs round all of it. */
export function ironHandFx(hand: Element | null) {
  if (!hand) return;
  sfx.clang();
  const boxes = [...hand.querySelectorAll('[data-hand-tile]')].map(rectOf);
  if (!boxes.length || reducedMotion()) return; // (the popup and the clang still say it)
  const l = Math.min(...boxes.map((b) => b.left)), r = Math.max(...boxes.map((b) => b.right));
  const t = Math.min(...boxes.map((b) => b.top)), b = Math.max(...boxes.map((x) => x.bottom));
  frames(hand, [4, -4, 3, -3, 2, -1, 0].map((x) => ({ transform: `translateX(${x}px)` })), tallyBeat(FRAME * 0.7));
  const band = document.createElement('div');
  band.className = 'tfx-band';
  band.style.cssText = `left:${l}px;top:${t}px;width:${r - l}px;height:${b - t}px`;
  document.body.appendChild(band);
  const a = band.animate([0, 4, 8, 12].map((g, i) => ({ transform: `scale(${1 + (2 * g) / (r - l)}, ${1 + (2 * g) / (b - t)})`, opacity: 1 - i * 0.25, easing: 'steps(1, end)' })), { duration: tallyBeat(420), fill: 'both' });
  a.onfinish = a.oncancel = () => band.remove();
}
