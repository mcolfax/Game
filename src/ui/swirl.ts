// Market background: a live pixel swirl drawn on a low-res canvas and scaled up with hard edges.
// It never loops: the arms are bent by a few slow waves whose speeds have irrational ratios.
// Shown only while the market screen is on; a still frame for players who prefer reduced motion.

import { reducedMotion } from './a11y';
import { startTicker, IDLE } from './ticker';
const PAL = [[17, 13, 40], [40, 20, 70], [66, 32, 100], [18, 70, 82], [30, 104, 108]]; // ink, plum, violet, deep teal, teal
const W = 240;       // pixels across; height follows the window's shape
const FPS = 12;      // choppy on purpose, like pixel art (and cheap)

export function startMarketSwirl(): void {
  const cv = document.createElement('canvas');
  cv.className = 'market-swirl';
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const ctx = cv.getContext('2d')!;
  const still = { get matches() { return reducedMotion(); } };
  const pal = new Uint32Array(PAL.map(([r, g, b]) => (255 << 24) | (b << 16) | (g << 8) | r)); // little-endian RGBA

  let H = 0, img: ImageData, buf: Uint32Array, rr: Float32Array, th: Float32Array, xs: Float32Array, ys: Float32Array;
  function size() {
    H = Math.max(60, Math.round((W * innerHeight) / Math.max(1, innerWidth)));
    cv.width = W; cv.height = H;
    img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer);
    rr = new Float32Array(W * H); th = new Float32Array(W * H); xs = new Float32Array(W * H); ys = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const u = (x - W / 2) / (W / 2), v = (y - H / 2) / (W / 2);
      xs[i] = u; ys[i] = v; rr[i] = Math.hypot(u, v); th[i] = Math.atan2(v, u);
    }
  }
  size();
  addEventListener('resize', size);

  function draw(t: number) {
    // slow, never-repeating drift of the warp and the swirl's tightness
    const a = t * 0.31, b = t * 0.1913, c = t * 0.0737, k = 19 + 3 * Math.sin(t * 0.0571);
    for (let i = 0; i < buf.length; i++) {
      const u = xs[i], v = ys[i], r = rr[i];
      const warp = 0.9 * Math.sin(4.3 * u + a) + 0.75 * Math.sin(5.1 * v - b) + 0.55 * Math.sin(3.3 * (u - v) + c)
        + 0.4 * Math.sin(8 * r - 2 * th[i] + a * 1.3); // wavy edges along the arms
      const s = Math.sin(4 * th[i] + k * Math.pow(r, 0.8) + warp - t * 0.42)
        + 0.25 * Math.sin(2 * th[i] - 5 * r + t * 0.27);
      let l = Math.floor((s * 0.5 + 0.5) * PAL.length);
      if (l < 0) l = 0; else if (l > PAL.length - 1) l = PAL.length - 1;
      if (r > 1.05 && l > 0) l--; // darker corners
      buf[i] = pal[l];
    }
    ctx.putImageData(img, 0, 0);
  }

  let last = -1e9;
  const t0 = performance.now() / 1000 + Math.random() * 1000; // start somewhere different each visit
  function tick(now: number): number {
    const on = !!document.querySelector('.screen.shop');
    cv.style.display = on ? 'block' : 'none';
    if (!on) { last = -1e9; return IDLE; }
    if (still.matches && last > 0) return IDLE;
    if (now - last < 1000 / FPS) return Math.max(4, 1000 / FPS - (now - last));
    last = now;
    draw(still.matches ? 0 : now / 1000 - t0 + 2000);
    return 1000 / FPS;
  }
  startTicker(tick);
}
