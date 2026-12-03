// Counts the payout lines up as they appear (the sheet is built by rewardOverlay in views-game.ts).
// The markup already holds the final figures, so with no script, or with reduced motion, the sheet is simply complete.
import { fmt } from '../game/scoring';
import { reducedMotion } from './a11y';

const COUNT_MS = 380;
let raf = 0;

export function playTally(): void {
  cancelAnimationFrame(raf);
  const sheet = document.querySelector<HTMLElement>('.sheet.reward');
  if (!sheet || sheet.classList.contains('rw-done') || reducedMotion()) return;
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
