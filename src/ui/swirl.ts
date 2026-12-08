// Market background: a live pixel swirl drawn on a low-res canvas and scaled up with hard edges.
// It never loops: the arms are bent by a few slow waves whose speeds have irrational ratios.
// Shown only while the market screen is on; a still frame for players who prefer reduced motion.

import { reducedMotion } from './a11y';
import { startTicker, IDLE } from './ticker';
import { MARKET_SWIRL, makeSwirlRenderer } from './loom-scenes';
import { createPixelBg } from './pixel-bg';
const W = 240;       // pixels across; height follows the window's shape
const FPS = 12;      // choppy on purpose, like pixel art (and cheap)

export function startMarketSwirl(): void {
  // The swirl's maths is the 'swirl' field in loom-scenes.ts (and loom-gl.ts, for the GPU).
  const bg = createPixelBg('market-swirl', (_scene, w, h) => makeSwirlRenderer(w, h));
  const still = { get matches() { return reducedMotion(); } };

  let H = 0;
  let last = -1e9;
  function size() {
    H = Math.max(60, Math.round((W * innerHeight) / Math.max(1, innerWidth)));
    last = -1e9; // redraw at the new shape on the next tick (a still frame too)
  }
  size();
  addEventListener('resize', size);

  const t0 = performance.now() / 1000 + Math.random() * 1000; // start somewhere different each visit
  function tick(now: number): number {
    const on = !!document.querySelector('.screen.shop');
    bg.el.style.display = on ? 'block' : 'none';
    if (!on) { last = -1e9; bg.sleep(); return IDLE; }
    if (still.matches && last > 0) return IDLE;
    if (now - last < 1000 / FPS) return Math.max(4, 1000 / FPS - (now - last));
    last = now;
    bg.draw(MARKET_SWIRL, W, H, still.matches ? 0 : now / 1000 - t0 + 2000);
    return 1000 / FPS;
  }
  startTicker(tick);
}
