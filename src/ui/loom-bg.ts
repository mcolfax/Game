// Loom background: a live pixel scene behind a round, drawn on a low-res canvas and scaled up with hard edges
// (same look as the market swirl in swirl.ts). The scene comes from src/ui/loom-scenes.ts: the standard one, or the
// Collector's own on a Collector round. The play screen tells us which with data-scene / data-night.
// A still frame for players who prefer reduced motion; it sleeps whenever there is no round on screen.
import { reducedMotion } from './a11y';
import { startTicker, IDLE } from './ticker';
import { makeRenderer, sceneFor, type LoomRenderer } from './loom-scenes';

const W = 320;   // pixels across (finer than the market swirl so particles stay small); height follows the window's shape
const FPS = 12;  // choppy on purpose, like pixel art (and cheap)

export function startLoomBackground(): void {
  const cv = document.createElement('canvas');
  cv.className = 'loom-bg';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const ctx = cv.getContext('2d')!;
  const still = { get matches() { return reducedMotion(); } };

  let H = 0, img: ImageData, buf: Uint32Array;
  let key = '', renderer: LoomRenderer | null = null, dawn = -1;
  function size() {
    H = Math.max(60, Math.round((W * innerHeight) / Math.max(1, innerWidth)));
    cv.width = W; cv.height = H;
    img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer);
    renderer = null; // rebuilt at the new size on the next frame
  }
  size();
  addEventListener('resize', size);

  let last = -1e9;
  const t0 = performance.now() / 1000 + Math.random() * 1000; // start somewhere different each visit
  function tick(now: number): number {
    const el = document.querySelector<HTMLElement>('.screen.play');
    cv.style.display = el ? 'block' : 'none';
    if (!el) { last = -1e9; key = ''; return IDLE; }
    const k = `${el.dataset.scene ?? ''}|${el.dataset.night ?? ''}`;
    if (k !== key || !renderer) {
      const fresh = k !== key;
      key = k;
      renderer = makeRenderer(sceneFor(el.dataset.scene || null, Number(el.dataset.night) || 1), W, H);
      dawn = Number(el.dataset.dawn) || 0;
      renderer.setDawn(dawn, true);
      last = -1e9;
      if (fresh) { // fade the new scene in rather than cutting to it
        cv.style.transition = 'none'; cv.style.opacity = '0';
        void cv.offsetWidth;
        cv.style.transition = ''; cv.style.opacity = '';
      }
    }
    // Dawn creeps in as the round's Tallies are used (a still frame just redraws at the new colour).
    const d = Number(el.dataset.dawn) || 0;
    if (d !== dawn) { dawn = d; renderer.setDawn(d, still.matches); if (still.matches) last = -1e9; }
    if (still.matches && last > 0) return IDLE;
    if (last > 0 && document.documentElement.classList.contains('tallying')) return IDLE; // hold the frame while the score plays
    if (now - last < 1000 / FPS) return Math.max(4, 1000 / FPS - (now - last));
    last = now;
    renderer.draw(buf, still.matches ? 2000 : now / 1000 - t0 + 2000);
    ctx.putImageData(img, 0, 0);
    return 1000 / FPS;
  }
  startTicker(tick);
}
