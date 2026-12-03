// Fit the whole game inside the window, like a game stage.
//
// The game is laid out for a 1440×900 window (a typical laptop). On a window at least STAGE_MIN_WIDTH wide, #app is given a
// layout size of at least 1440×900 (matching the window's shape, so there are no bars) and scaled to
// fill the window exactly, so nothing ever needs a page scroll. Narrower screens (phones, small tablets)
// keep the normal responsive layout.

export const STAGE_W = 1440;
export const STAGE_H = 900;
const STAGE_MIN_WIDTH = 1000;

let scale = 1;

/** The stage's current scale (1 when the stage is off). Layout px × scale = screen px. */
export function stageScale(): number {
  return scale;
}

export function fitStage(app: HTMLElement): void {
  const iw = window.innerWidth;
  const ih = window.innerHeight;
  const root = document.documentElement;
  if (iw < STAGE_MIN_WIDTH) {
    scale = 1;
    root.classList.remove('staged');
    app.style.cssText = '';
    root.style.removeProperty('--sh');
    return;
  }
  scale = Math.min(iw / STAGE_W, ih / STAGE_H);
  const w = iw / scale;
  const h = ih / scale;
  root.classList.add('staged');
  root.style.setProperty('--sh', `${h}px`);
  app.style.cssText = `width:${w}px;height:${h}px;transform:scale(${scale});`;
}

export function initStage(app: HTMLElement): void {
  fitStage(app);
  let raf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => fitStage(app));
  });
}
