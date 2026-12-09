// Transitions and endings that cut like pixel art.
//  - ditherWipe(): moving between the Night Market and the Loom wipes through a diagonal Bayer dither in solid
//    indigo, swaps the screen while it is covered, then dithers away from the same corner.
//  - endingScene(): before the end-of-run screen, the Loom's tiles act it out. Loss: they go grey one at a time,
//    then fall off the Loom. Win: they hop in a wave from corner to corner and flash gold.
// Motion Full plays both; Reduced swaps the wipe for a short fade and shows the ending as a still change of colour;
// Off cuts straight through.
import { FRAME, beat, frames, motion } from './motion';
import { spark } from './particles';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const INDIGO = '#0e0c1d';
const STAR = 'M3 0h1v2h1v1h2v1h-2v1h-1v2h-1v-2h-1v-1h-2v-1h2v-1h1z';
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

let wiping = false;
export const wipeBusy = (): boolean => wiping;

/** Cover the screen, run `change` (which re-renders), uncover. Resolves when the screen is clear again. */
/** `slow` is the unhurried dissolve into the Night Market after paying the tithe. */
export async function ditherWipe(change: () => void, slow = false): Promise<void> {
  const m = motion();
  if (m === 'off' || wiping) { change(); return; }
  wiping = true;
  const cv = document.createElement('canvas');
  cv.className = 'wipe';
  cv.setAttribute('aria-hidden', 'true');
  const W = 96, H = Math.max(40, Math.round((W * innerHeight) / Math.max(1, innerWidth)));
  cv.width = W; cv.height = H;
  document.body.append(cv);
  try {
    if (m === 'gentle') {
      cv.style.background = INDIGO;
      await cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: slow ? 280 : 140, fill: 'forwards' }).finished;
      holdDeal(slow ? 320 : 160);
      change();
      await cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: slow ? 320 : 160, fill: 'forwards' }).finished;
      return;
    }
    const g = cv.getContext('2d')!;
    const img = g.createImageData(W, H), px = new Uint32Array(img.data.buffer), ink = 0xff1d0c0e; // #0e0c1d, little-endian
    // Each pixel's moment along the diagonal (top-left first), roughened by the Bayer pattern into a dither.
    const at = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) at[i] = ((x + y) / (W + H)) * 0.7 + (BAYER[(y & 3) * 4 + (x & 3)] / 16) * 0.3;
    const draw = (p: number, cover: boolean) => {
      for (let i = 0; i < at.length; i++) px[i] = (cover ? at[i] < p : at[i] >= p) ? ink : 0;
      g.putImageData(img, 0, 0);
    };
    const STEPS = slow ? 9 : 6, f = beat(slow ? FRAME : FRAME * 0.75);
    for (let s = 1; s <= STEPS; s++) { draw(s / STEPS, true); await wait(f); }
    holdDeal((slow ? f * 3 : f) + STEPS * f);
    change();
    await wait(slow ? f * 3 : f);
    for (let s = 1; s <= STEPS; s++) { draw(s / STEPS, false); await wait(f); }
  } finally {
    cv.remove();
    wiping = false;
    // Cleared only once the deal has played out: changing a running animation's delay would skip it to the end.
    setTimeout(() => { if (!wiping) document.documentElement.style.removeProperty('--deal-wait'); }, 1500);
  }
}

/** A hand drawn while the screen is covered deals in once it is uncovered, not out of sight (see .tile.in-hand.fresh). */
function holdDeal(ms: number): void {
  document.documentElement.style.setProperty('--deal-wait', `${Math.round(ms)}ms`);
}

/** The tiles on the Loom, in reading order, with their row and column. */
function loomTiles(): Array<{ el: HTMLElement; row: number; col: number }> {
  const cells = [...document.querySelectorAll<HTMLElement>('.loom [data-act="cell"]')];
  const side = Math.max(1, Math.round(Math.sqrt(cells.length)));
  return cells.flatMap((c, k) => {
    const el = c.querySelector<HTMLElement>('.tile');
    return el ? [{ el, row: Math.floor(k / side), col: k % side }] : [];
  });
}

/** Act out the end of a run on the Loom. Resolves when the scene is done (at once when Motion is Off). */
export async function endingScene(kind: 'loss' | 'win'): Promise<void> {
  const m = motion(), tiles = loomTiles();
  if (m === 'off' || !tiles.length) return;
  if (m === 'gentle') {
    tiles.forEach(({ el }) => { el.style.filter = kind === 'loss' ? 'grayscale(1) brightness(0.7)' : 'drop-shadow(0 0 0 #ffd98a) sepia(0.4) brightness(1.15)'; });
    await wait(500);
    return;
  }
  const f = beat(FRAME);
  if (kind === 'loss') {
    // Grey, one tile at a time, in a random order: the colour drains out of the Loom.
    const order = tiles.map((t) => ({ t, r: Math.random() })).sort((a, b) => a.r - b.r).map((o) => o.t);
    const grey = beat(70);
    order.forEach(({ el }, k) => setTimeout(() => {
      frames(el, [{ filter: 'grayscale(0.5) brightness(0.9)' }, { filter: 'grayscale(1) brightness(0.75)' }, { filter: 'grayscale(1) brightness(0.7)' }], f, { fill: 'forwards' });
    }, k * grey));
    await wait(order.length * grey + beat(250));
    // Then they fall off, a beat apart, tipping as they go.
    const fall = beat(60), dur = beat(620);
    order.forEach(({ el }, k) => {
      const tip = (k % 2 ? 1 : -1) * (14 + (k % 3) * 8);
      el.animate([
        { transform: 'none', filter: 'grayscale(1) brightness(0.7)' },
        { transform: `translateY(-6%) rotate(${tip * 0.15}deg)`, filter: 'grayscale(1) brightness(0.7)', offset: 0.15 },
        { transform: `translateY(260%) rotate(${tip}deg)`, filter: 'grayscale(1) brightness(0.55)', opacity: 0 },
      ], { duration: dur, delay: k * fall, easing: 'steps(8, end)', fill: 'forwards' });
    });
    await wait(order.length * fall + dur);
    return;
  }
  // Win: a wave of hops from the top-left corner to the bottom-right, each tile flashing gold at the top of its hop.
  const gap = beat(90);
  let last = 0;
  for (const { el, row, col } of tiles) {
    const d = (row + col) * gap;
    last = Math.max(last, d);
    setTimeout(() => {
      const u = el.offsetWidth / 28;
      frames(el, [
        { transform: `translateY(${u}px) scale(1.06, 0.92)` },
        { transform: `translateY(${-4 * u}px)`, filter: 'brightness(1.5) sepia(1) saturate(3) hue-rotate(-12deg)' },
        { transform: `translateY(${-6 * u}px)`, filter: 'brightness(1.9) sepia(1) saturate(2)' },
        { transform: `translateY(${-3 * u}px)`, filter: 'brightness(1.3) sepia(0.6)' },
        { transform: 'none' },
      ], f);
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 3;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.random();
        spark(STAR, cx, cy, 9, i % 2 ? '#ffd98a' : '#fff6d0', Math.round(Math.cos(a) * 30), Math.round(Math.sin(a) * 24 - 16), 90, 0, 520);
      }
    }, d);
  }
  await wait(last + f * 5 + beat(350));
}
