// Burning tiles: a burned tile burns away from the bottom up through a 4 x 4 Bayer dither, with an ember-coloured
// edge at the burning front and a few sparks rising off it. The hand is redrawn the moment a Burn is made, so the
// tiles are copied first (captureBurn) and the copies burn where the tiles stood (playBurn).
// Reduced motion: the copy turns ash grey and fades. Off: the tile simply goes, as before.
import { motion, FRAME } from './motion';
import { spark } from './particles';

const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const TW = 28, TH = 30; // a tile's art grid (pixel-tiles.ts)
const EMBER = 'M3 0h1v2h1v1h1v2h-1v1h-3v-1h-1v-2h1v-1h1z';
const STEPS = 10;

export interface BurnGhost { clone: HTMLElement; left: number; top: number; w: number; h: number; k: number }

/** Copy the tiles about to be burned, with where they stand, before the hand is redrawn. */
export function captureBurn(ids: number[]): BurnGhost[] {
  if (motion() === 'off') return [];
  const out: BurnGhost[] = [];
  for (const id of ids) {
    const el = document.querySelector<HTMLElement>(`[data-hand-tile="${id}"]`);
    if (!el || !el.offsetWidth) continue;
    const r = el.getBoundingClientRect();
    const clone = el.cloneNode(true) as HTMLElement;
    clone.removeAttribute('data-hand-tile');
    clone.removeAttribute('data-act');
    clone.removeAttribute('id');
    out.push({ clone, left: r.left, top: r.top, w: el.offsetWidth, h: el.offsetHeight, k: r.width / el.offsetWidth || 1 });
  }
  return out;
}

/** Each art pixel's place in the burn: 0 burns first (bottom), 1 last (top), dithered so the edge is ragged. */
const order = (x: number, y: number) => (B4[y % 4][x % 4] / 16) * 0.35 + (y / TH) * 0.65;

/** A tile mask that keeps only some art pixels, drawn at the tile's own size so it stays sharp. */
export function artMask(keep: (x: number, y: number) => boolean, w: number, h: number): string {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!;
  const px = w / TW, py = h / TH;
  g.fillStyle = '#000';
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    if (keep(x, y)) g.fillRect(Math.floor(x * px), Math.floor(y * py), Math.ceil(px), Math.ceil(py));
  }
  return cv.toDataURL();
}

/** A burn's mask frame: the art pixels still standing at progress p. */
const maskAt = (p: number, w: number, h: number) => artMask((x, y) => 1 - order(x, y) > p, w, h);

/** The burning front: the pixels about to go, in ember colours. */
function edgeAt(g: CanvasRenderingContext2D, p: number): void {
  g.clearRect(0, 0, TW, TH);
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const left = 1 - order(x, y) - p;
    if (left > 0 && left < 0.1) { g.fillStyle = left < 0.05 ? '#ffd98a' : '#e5533a'; g.fillRect(x, y, 1, 1); }
  }
}

/** How long burning this many tiles takes, start to last ash (ms). */
export function burnTime(count: number): number {
  if (!count || motion() === 'off') return 0;
  return motion() === 'full' ? (count - 1) * 90 + (STEPS + 1) * FRAME * 0.8 : 400;
}

/** Burn the copies where the tiles stood. */
export function playBurn(ghosts: BurnGhost[]): void {
  if (!ghosts.length) return;
  const full = motion() === 'full';
  ghosts.forEach((gh, n) => {
    const wrap = document.createElement('div');
    wrap.className = 'burn-ghost fx';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = `position:fixed;left:${gh.left}px;top:${gh.top}px;width:${gh.w}px;height:${gh.h}px;transform:scale(${gh.k});transform-origin:0 0;pointer-events:none;z-index:79`;
    gh.clone.style.cssText += ';position:absolute;inset:0;margin:0;animation:none;transition:none;transform:none';
    wrap.appendChild(gh.clone);
    document.body.appendChild(wrap);
    if (!full) {
      wrap.animate([{ filter: 'grayscale(1) brightness(.6)', opacity: 1 }, { filter: 'grayscale(1) brightness(.4)', opacity: 0 }], { duration: 400, easing: 'steps(3, end)', fill: 'forwards' }).onfinish = () => wrap.remove();
      return;
    }
    const edge = document.createElement('canvas');
    edge.width = TW; edge.height = TH;
    edge.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated';
    wrap.appendChild(edge);
    const eg = edge.getContext('2d')!;
    const masks = Array.from({ length: STEPS + 1 }, (_, i) => maskAt(i / STEPS, gh.w, gh.h));
    let i = 0;
    const step = () => {
      if (i > STEPS) { wrap.remove(); return; }
      const p = i / STEPS, m = `url(${masks[i]})`;
      gh.clone.style.setProperty('-webkit-mask-image', m);
      gh.clone.style.setProperty('mask-image', m);
      gh.clone.style.setProperty('mask-size', '100% 100%');
      gh.clone.style.setProperty('-webkit-mask-size', '100% 100%');
      edgeAt(eg, p);
      // Sparks off the burning front.
      if (i < STEPS) {
        const fy = gh.top + gh.h * gh.k * (1 - p), cx = gh.left + (gh.w * gh.k) / 2;
        for (let s = 0; s < 2; s++) spark(EMBER, cx + (Math.random() - 0.5) * gh.w * gh.k * 0.8, fy, 7, s ? '#ffb347' : '#e5533a', Math.round((Math.random() - 0.5) * 16), -24 - Math.round(Math.random() * 20), 0, 0, 600, 'rise');
      }
      i++;
      setTimeout(step, FRAME * 0.8);
    };
    setTimeout(step, n * 90);
  });
}
