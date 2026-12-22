// Loom background: a live pixel scene behind a round, drawn on a low-res canvas and scaled up with hard edges
// (same look as the market swirl in swirl.ts). The scene comes from src/ui/loom-scenes.ts: the standard one, or the
// Collector's own on a Collector round. The play screen tells us which with data-scene / data-night.
// Where there is a GPU, a Collector's round gets their painting instead (collector-paintings.ts): finer pixels, laid out
// round the Loom's own panel. data-next names the next Collector due, whose painting is made ready during this round.
// A still frame for players who prefer reduced motion; it sleeps whenever there is no round on screen.
import { reducedMotion } from './a11y';
import { startTicker, IDLE } from './ticker';
import { sceneFor, type Scene } from './loom-scenes';
import { createPixelBg } from './pixel-bg';
import type { LoomRect } from './loom-gl';

const W = 320;   // pixels across (finer than the market swirl so particles stay small); height follows the window's shape
const FPS = 12;  // choppy on purpose, like pixel art (and cheap)
const PAINT_FPS = 20;        // the paintings have slow, fine movement that 12 makes jerky
const PAINT_WAIT = 2500;     // ms to wait for a painting to be ready before the round gets the plain scene
const PAINT_PRELOAD = 3000;  // ms into a round before the next painting is made ready, past the deal's animations
const PAINT_START = 20;      // seconds: where a painting's clock starts, and its still frame

/** How a painting is laid out in a w×h window with the Loom's panel at `loom` (px): the picture's size, and where the Loom
 *  is in it. The paintings were composed for a Loom 184 pixels wide with 55 pixels of sky above it, so the picture's pixels
 *  are sized to keep both at least that big: the subject above the Loom always shows. */
export function paintLayout(w: number, h: number, loom: { left: number; top: number; width: number; height: number } | null): { W: number; H: number; loom: LoomRect } {
  const has = loom && loom.width > 0 && loom.height > 0;
  const want = has ? Math.min(loom.width / 184, Math.max(1, loom.top) / 55) : w / 480;
  const W = Math.round(Math.max(200, Math.min(860, w / Math.max(0.1, want))));
  const px = w / W, H = Math.max(60, Math.round(h / px));
  if (!has) return { W, H, loom: [0, 0.545, 0.385, 0.311] };
  const u = px * 240;
  return { W, H, loom: [(loom.left + loom.width / 2 - w / 2) / u, (loom.top + loom.height / 2) / u, loom.width / 2 / u, loom.height / 2 / u] };
}

export function startLoomBackground(): void {
  const bg = createPixelBg('loom-bg'); // on the GPU where it can be (see pixel-bg.ts)
  const still = { get matches() { return reducedMotion(); } };

  let H = 0;
  let key = '', scene: Scene | null = null, dawn = -1;
  // This round's painting: its id ('' for the plain scene), whether it is on yet, and its own clock, which stops with it.
  let painting = '', painted = false, since = 0, clock = PAINT_START, layout: ReturnType<typeof paintLayout> | null = null;
  const show = (on: boolean) => { painted = on; document.documentElement.classList.toggle('painted', on); };
  const fadeIn = () => { // fade a new scene in rather than cutting to it
    const cv = bg.el;
    cv.style.transition = 'none'; cv.style.opacity = '0';
    void cv.offsetWidth;
    cv.style.transition = ''; cv.style.opacity = '';
  };
  function size() {
    H = Math.max(60, Math.round((W * innerHeight) / Math.max(1, innerWidth)));
    layout = null;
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
    if (!el) { last = -1e9; key = ''; if (painted) show(false); bg.sleep(); return IDLE; }
    const k = `${el.dataset.scene ?? ''}|${el.dataset.night ?? ''}`;
    if (k !== key || !scene) {
      const fresh = k !== key;
      key = k;
      scene = sceneFor(el.dataset.scene || null, Number(el.dataset.night) || 1);
      dawn = Number(el.dataset.dawn) || 0;
      bg.setDawn(dawn, true);
      last = -1e9;
      if (fresh) {
        painting = el.dataset.scene ?? ''; since = now; clock = PAINT_START; layout = null;
        show(false);
        fadeIn();
      }
    }
    if (painting && !painted) {
      const state = bg.prepare(painting);
      if (state === 'ready') { show(true); fadeIn(); last = -1e9; }
      else if (state === 'wait' && now - since < PAINT_WAIT) { bg.el.style.opacity = '0'; return 30; }
      else { painting = ''; fadeIn(); last = -1e9; }
    } else if (el.dataset.next && now - since > PAINT_PRELOAD) bg.prepare(el.dataset.next);
    // Dawn creeps in as the round's Tallies are used (a still frame just redraws at the new colour).
    const d = Number(el.dataset.dawn) || 0;
    if (d !== dawn) { dawn = d; bg.setDawn(d, still.matches); if (still.matches) last = -1e9; }
    if (still.matches && last > 0) return IDLE;
    if (last > 0 && document.documentElement.classList.contains('tallying')) return IDLE; // hold the frame while the score plays
    const frame = 1000 / (painted ? PAINT_FPS : FPS);
    if (now - last < frame) return Math.max(4, frame - (now - last));
    const gap = now - last;
    last = now;
    if (painted) {
      layout ??= paintLayout(innerWidth, innerHeight, el.querySelector('.loom')?.getBoundingClientRect() ?? null);
      if (!still.matches && gap < 1e8) clock += Math.min(gap, 250) / 1000;
      if (bg.paint(painting, layout.W, layout.H, still.matches ? PAINT_START : clock, layout.loom)) return frame;
      painting = ''; show(false); // the GPU is gone: the plain scene carries on
    }
    bg.draw(scene, W, H, still.matches ? 2000 : now / 1000 - t0 + 2000);
    return 1000 / FPS;
  }
  startTicker(tick);
}
