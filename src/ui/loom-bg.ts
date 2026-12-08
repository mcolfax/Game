// Loom background: a live pixel scene behind a round, drawn on a low-res canvas and scaled up with hard edges
// (same look as the market swirl in swirl.ts). The scene comes from src/ui/loom-scenes.ts: the standard one, or the
// Collector's own on a Collector round. The play screen tells us which with data-scene / data-night.
// A still frame for players who prefer reduced motion; it sleeps whenever there is no round on screen.
import { reducedMotion } from './a11y';
import { startTicker, IDLE } from './ticker';
import { sceneFor, type Scene } from './loom-scenes';
import { createPixelBg } from './pixel-bg';

const W = 320;   // pixels across (finer than the market swirl so particles stay small); height follows the window's shape
const FPS = 12;  // choppy on purpose, like pixel art (and cheap)

export function startLoomBackground(): void {
  const bg = createPixelBg('loom-bg'); // on the GPU where it can be (see pixel-bg.ts)
  const still = { get matches() { return reducedMotion(); } };

  let H = 0;
  let key = '', scene: Scene | null = null, dawn = -1;
  function size() {
    H = Math.max(60, Math.round((W * innerHeight) / Math.max(1, innerWidth)));
    scene = null; // drawn again at the new size on the next frame
  }
  size();
  addEventListener('resize', size);

  let last = -1e9;
  const t0 = performance.now() / 1000 + Math.random() * 1000; // start somewhere different each visit
  function tick(now: number): number {
    const el = document.querySelector<HTMLElement>('.screen.play');
    const cv = bg.el;
    cv.style.display = el ? 'block' : 'none';
    if (!el) { last = -1e9; key = ''; bg.sleep(); return IDLE; }
    const k = `${el.dataset.scene ?? ''}|${el.dataset.night ?? ''}`;
    if (k !== key || !scene) {
      const fresh = k !== key;
      key = k;
      scene = sceneFor(el.dataset.scene || null, Number(el.dataset.night) || 1);
      dawn = Number(el.dataset.dawn) || 0;
      bg.setDawn(dawn, true);
      last = -1e9;
      if (fresh) { // fade the new scene in rather than cutting to it
        cv.style.transition = 'none'; cv.style.opacity = '0';
        void cv.offsetWidth;
        cv.style.transition = ''; cv.style.opacity = '';
      }
    }
    // Dawn creeps in as the round's Tallies are used (a still frame just redraws at the new colour).
    const d = Number(el.dataset.dawn) || 0;
    if (d !== dawn) { dawn = d; bg.setDawn(d, still.matches); if (still.matches) last = -1e9; }
    if (still.matches && last > 0) return IDLE;
    if (last > 0 && document.documentElement.classList.contains('tallying')) return IDLE; // hold the frame while the score plays
    if (now - last < 1000 / FPS) return Math.max(4, 1000 / FPS - (now - last));
    last = now;
    bg.draw(scene, W, H, still.matches ? 2000 : now / 1000 - t0 + 2000);
    return 1000 / FPS;
  }
  startTicker(tick);
}
