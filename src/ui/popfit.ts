// Keep drop-down detail boxes (a market ware's details, a Fortune's panel) fully on screen.
//
// They are positioned by CSS right under the thing they belong to, which is fine in the middle of the screen but
// runs off the edge (or gets clipped by the scrolling market) for items near a side or the bottom. After each render
// each open box is lifted out of its container (position: fixed, which no panel's overflow can clip) and nudged
// inside the stage, or the window when the game is not staged: it slides sideways to fit, flips above its item when
// there is no room below, and scrolls inside itself if it is taller than the screen. Its little arrow keeps pointing
// at the item.
import { stageScale } from './stage';

const SEL = '.ware-pop, .fortune-panel';
// A box's item, kept after the box moves out of it. A render always puts in a new box (main.ts removes the lifted ones first),
// so these never go stale.
const anchors = new WeakMap<HTMLElement, HTMLElement>();
const MARGIN = 8; // layout px kept clear of the screen edge
const GAP = 8; // layout px between the item and its box

export function fitPopovers(): void {
  const staged = document.documentElement.classList.contains('staged');
  const app = document.getElementById('app');
  const k = staged ? stageScale() || 1 : 1; // layout px × k = screen px
  // (measured only once there is a box to place: asking for it lays the page out there and then, on every render)
  let screen: { left: number; top: number; right: number; bottom: number } | null = null;
  for (const pop of document.querySelectorAll<HTMLElement>(SEL)) {
    // Only the CSS "drop-down" form is moved; on phones the same box is already a fixed sheet at the bottom.
    if (!anchors.has(pop)) {
      if (getComputedStyle(pop).position !== 'absolute') {
        // The phone sheet is already `fixed`, but a frosted ancestor (the market shelves) makes fixed mean "inside the shelf", so
        // it could end up above the top of the screen. Hang it off the app too, where fixed is the screen.
        if (getComputedStyle(pop).position === 'fixed' && pop.parentElement !== (app ?? document.body)) { pop.style.zIndex = '90'; (app ?? document.body).appendChild(pop); }
        continue;
      }
      anchors.set(pop, pop.parentElement!);
      // Some panels are transformed (the 3D Spirit table), which would make `fixed` relative to them. Hang the box
      // straight off the app instead, where fixed means the stage.
      pop.style.zIndex = '90';
      (app ?? document.body).appendChild(pop);
    }
    const origin = screen ??= staged && app ? app.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
    const anchor = anchors.get(pop)!.getBoundingClientRect(); // screen px
    const W = (origin.right - origin.left) / k; // the screen, in layout px
    const H = (origin.bottom - origin.top) / k;
    const ax = (anchor.left - origin.left) / k;
    const ay = (anchor.top - origin.top) / k;
    const aw = anchor.width / k;
    const ah = anchor.height / k;

    pop.style.position = 'fixed';
    pop.style.transform = 'none';
    pop.style.animation = 'none';
    pop.style.right = 'auto';
    pop.style.bottom = 'auto';
    pop.style.maxHeight = `${H - 2 * MARGIN}px`;
    pop.style.overflowY = '';
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    if (pop.scrollHeight > pop.clientHeight + 1) pop.style.overflowY = 'auto'; // taller than the screen: scroll inside (the arrow is then clipped, which is fine)

    let left = ax + aw / 2 - w / 2;
    left = Math.max(MARGIN, Math.min(W - w - MARGIN, left));
    const below = ay + ah + GAP;
    const above = ay - GAP - h;
    const fitsBelow = below + h <= H - MARGIN;
    // (the clamp keeps it on screen even when its item has itself been scrolled out of view)
    const top = Math.max(MARGIN, Math.min(H - h - MARGIN, fitsBelow ? below : above >= MARGIN ? above : H));
    pop.classList.toggle('above', !fitsBelow && above >= MARGIN && top === above);
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
    pop.style.setProperty('--ax', `${Math.max(16, Math.min(w - 16, ax + aw / 2 - left))}px`);
  }
}
