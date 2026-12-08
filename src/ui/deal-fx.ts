// Drawing after a Burn, in three beats: the burned tiles burn away, the tiles left in the hand slide left to close the
// gaps, then the new tiles are pulled out of the Bag one by one, filling the empty places from left to right.
// Full motion: hard-cut poses at 12 fps, like the rest of the game. Gentle: the new tiles fade in after the burn.
// Off: nothing moves (the hand simply shows the new tiles).
import { motion, FRAME } from './motion';
import { sfx } from './audio';

export type HandRects = Map<number, DOMRect>;

/** Where each hand tile stands, before the hand is redrawn. */
export function captureHand(): HandRects {
  const out: HandRects = new Map();
  if (motion() === 'off') return out;
  document.querySelectorAll<HTMLElement>('[data-hand-tile]').forEach((el) => {
    if (el.offsetWidth) out.set(Number(el.dataset.handTile), el.getBoundingClientRect());
  });
  return out;
}

/**
 * How much the page scales this tile up on screen (the stage is CSS-scaled to fit the window). Rects are measured in
 * screen pixels but a translate() is applied in the tile's own pixels, so a distance has to be divided by this, or on a
 * scaled stage the tiles start too far away (in a Mac full-screen window the kept tiles jumped right over the burning ones).
 */
function scaleOf(el: HTMLElement, r: DOMRect): number {
  return el.offsetWidth ? r.width / el.offsetWidth || 1 : 1;
}

const FLY = 7; // poses in a flight
const SLIDE = 4; // poses in the slide

/** Slide kept tiles from where they stood, and pull the newly drawn ones out of the Bag. */
export function playDraw(before: HandRects, burnMs: number): void {
  const lvl = motion();
  if (lvl === 'off' || !before.size) return;
  const tiles = [...document.querySelectorAll<HTMLElement>('[data-hand-tile]')];
  const drawn = tiles.filter((el) => !before.has(Number(el.dataset.handTile)));
  for (const el of drawn) el.classList.remove('fresh'); // they arrive from the Bag instead of the plain deal

  if (lvl === 'gentle') {
    drawn.forEach((el, n) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: burnMs + n * 80, easing: 'steps(3, end)', fill: 'backwards' }));
    return;
  }

  // Kept tiles close the gaps.
  let slid = false;
  for (const el of tiles) {
    const was = before.get(Number(el.dataset.handTile));
    if (!was) continue;
    const now = el.getBoundingClientRect();
    const k = scaleOf(el, now);
    const dx = (was.left - now.left) / k, dy = (was.top - now.top) / k;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
    slid = true;
    const poses: Keyframe[] = [0, 0.4, 0.75, 1].map((t) => ({ transform: `translate(${Math.round(dx * (1 - t))}px, ${Math.round(dy * (1 - t))}px)`, easing: 'steps(1, start)' }));
    el.animate(poses, { duration: FRAME * (SLIDE - 1), delay: burnMs, fill: 'backwards' });
  }

  // New tiles fly in from the Bag (or rise from below the hand if the Bag isn't on screen).
  const bag = document.querySelector<HTMLElement>('.bag-btn');
  const b = bag && bag.offsetWidth ? bag.getBoundingClientRect() : null;
  const start = burnMs + (slid ? FRAME * SLIDE : 0);
  drawn.sort((a, c) => a.getBoundingClientRect().left - c.getBoundingClientRect().left); // leftmost gap first
  drawn.forEach((el, n) => {
    const now = el.getBoundingClientRect();
    const cx = now.left + now.width / 2, cy = now.top + now.height / 2;
    const fx = b ? b.left + b.width / 2 : cx, fy = b ? b.top + b.height / 2 : cy + now.height * 1.5;
    const k = scaleOf(el, now);
    const dx = (fx - cx) / k, dy = (fy - cy) / k;
    const lift = Math.min(90, 30 + Math.hypot(dx, dy) * 0.15);
    const spin = dx > 0 ? -1 : 1;
    const poses: Keyframe[] = [];
    for (let i = 0; i < FLY; i++) {
      const t = i / (FLY - 1), e = 1 - (1 - t) * (1 - t); // fast out of the Bag, easing into the slot
      const x = dx * (1 - e), y = dy * (1 - e) - lift * Math.sin(Math.PI * e);
      const s = 0.45 + 0.55 * e, r = spin * 8 * (1 - e);
      poses.push({ transform: `translate(${Math.round(x)}px, ${Math.round(y)}px) rotate(${Math.round(r)}deg) scale(${s.toFixed(2)})`, opacity: i ? 1 : 0, easing: 'steps(1, start)' });
    }
    poses.push({ transform: 'none' });
    const delay = start + n * 140;
    el.animate(poses, { duration: FRAME * (poses.length - 1), delay, fill: 'backwards' });
    setTimeout(() => sfx.draw(n), delay);
    setTimeout(() => sfx.menu(), delay + FRAME * FLY);
  });
}
