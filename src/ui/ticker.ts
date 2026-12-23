// A small timer for the pixel backgrounds (loom-bg.ts, street.ts). They draw at 12 FPS, so waking up on every
// display frame (60-144 times a second) just to skip most of them wastes CPU and battery. This wakes only when a
// frame is due, polls slowly while the screen is not showing, and does nothing while the tab or window is hidden.
/** Delay to return from a step when there is nothing to draw: it checks again soon, so a screen change shows up fast. */
export const IDLE = 100;
const HIDDEN_MS = 500;

/** Calls `step(now)` over and over; `step` returns the delay in ms until its next call. */
export function startTicker(step: (now: number) => number): void {
  let timer = 0;
  const run = () => {
    clearTimeout(timer);
    timer = window.setTimeout(run, document.hidden ? HIDDEN_MS : step(performance.now()));
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) run(); });
  run();
}
