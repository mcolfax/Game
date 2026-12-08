// Counts the payout lines up as they appear (the sheet is built by rewardOverlay in views-game.ts), with a
// typewriter clack per line and a cash register when the receipt is stamped.
// The markup already holds the final figures, so with no script, or with reduced motion, the sheet is simply complete.
import { fmt } from '../game/scoring';
import { reducedMotion } from './a11y';
import { sfx } from './audio';

const COUNT_MS = 380;
let raf = 0;
let cues: number[] = [];
let rung = ''; // the receipt whose register has already rung (reduced motion)

/** A typewriter clack for each line as it prints, and the cash register when the stamp lands. Lines already
 *  printed before a redraw are not heard again. */
function scheduleSounds(sheet: HTMLElement, elapsed: number): void {
  cues.forEach((c) => clearTimeout(c));
  cues = [];
  sheet.querySelectorAll<HTMLElement>('.tally .num').forEach((e, i) => {
    const at = Number(e.dataset.at) - elapsed;
    if (at >= 0) cues.push(window.setTimeout(() => sfx.print(i), at));
  });
  const stamp = parseFloat(sheet.querySelector<HTMLElement>('.receipt')?.style.getPropertyValue('--stamp') ?? '');
  if (stamp - elapsed >= 0) cues.push(window.setTimeout(() => sfx.register(), stamp - elapsed + 140));
}

export function playTally(): void {
  cancelAnimationFrame(raf);
  const sheet = document.querySelector<HTMLElement>('.sheet.reward');
  if (!sheet || sheet.classList.contains('rw-done')) { cues.forEach((c) => clearTimeout(c)); cues = []; return; }
  // Sounds play at every Motion setting: with reduced motion the lines are all there at once, so the register rings alone.
  const elapsed = Number(sheet.dataset.el || 0);
  if (reducedMotion()) {
    if (rung !== sheet.dataset.key) { rung = sheet.dataset.key ?? ''; cues.push(window.setTimeout(() => sfx.register(), 120)); }
    return;
  }
  scheduleSounds(sheet, elapsed);
  const nums = [...sheet.querySelectorAll<HTMLElement>('.num')];
  const t0 = performance.now() - Number(sheet.dataset.el || 0);
  const draw = (e: HTMLElement, v: number) => { e.textContent = `${e.dataset.pre}${fmt(Math.round(v))}${e.dataset.post}`; };
  const tick = () => {
    const t = performance.now() - t0;
    let live = false;
    for (const e of nums) {
      const to = Number(e.dataset.to), at = Number(e.dataset.at);
      const k = Math.min(1, Math.max(0, (t - at) / COUNT_MS));
      draw(e, to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) live = true;
    }
    if (live) raf = requestAnimationFrame(tick);
  };
  tick();
}
