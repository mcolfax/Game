// The lantern-lit street: the backdrop of every round without a painting, and of the Night Market.
//
// It is all one small opaque canvas, scaled up by a whole number so every pixel is the same size with hard edges. The
// street, its tint for the hour (copper at Dusk, cold blue at Midnight, red for the Collector), the weather's own air and
// the dawn are painted once into a still picture (bake); each frame is that picture with the Night's weather over it, or
// the shoppers who wander past the stall. One opaque layer is what keeps it cheap: a full-window layer for each of these
// would have to be blended again every time anything on the page moves.
// It draws 12 times a second and holds still while a Tally plays, like the paintings (loom-bg.ts). Below Full motion it
// is a still picture.
import streetUrl from '../assets/backdrop/street.webp';
import { reducedMotion } from './a11y';
import { startTicker, IDLE } from './ticker';
import { dawnEase } from './loom-scenes';
import { WEATHERS, type Weather } from './backdrop';

const ART_W = 336, ART_H = 192, FPS = 12;

type Stops = [number, string][];
const TINT: Record<'dusk' | 'midnight' | 'collector' | 'market', Stops> = {
  dusk: [[0, '#e0703470'], [0.55, '#f0a04a55'], [1, '#7a2a3a77']],
  midnight: [[0, '#050b2ed0'], [0.6, '#0a1a4ab0'], [1, '#050818d0']],
  collector: [[0, '#4a0410c0'], [0.55, '#9a1c14a0'], [1, '#1c0408d0']],
  market: [[0, '#120a2a66'], [1, '#120a2a88']],
};
type Hour = keyof typeof TINT;
/** How brightly the lanterns shine through the tint. */
const LAMPS = { dusk: 0.55, midnight: 0.8, collector: 0.7, market: 0.15 };
/** Dusk is the lightest hour: a little shade keeps it behind the panels. */
const SHADE: Partial<Record<Hour, string>> = { dusk: '#0b081c48' };
const DAWN: Stops = [[0, '#6a2a5a00'], [0.2, '#6a2a5a00'], [0.7, '#c8604a40'], [1, '#ffb25a4d']];
const HOURS = ['dusk', 'midnight', 'collector'] as const;
const AIR: Record<Weather, string> = { fireflies: '#1208281a', drizzle: '#0a123a66', petals: '#2a0a2a33', lanterns: '#05062455', fog: '#6a5a9a40', rain: '#040a2a99', snow: '#2a3a6a55', ash: '#4a0a0888' };
const COUNT: Record<Weather, number> = { fireflies: 44, drizzle: 80, petals: 56, lanterns: 20, fog: 16, rain: 170, snow: 130, ash: 100 };

/** The canvas for a w x h window: its size, and the whole number of device pixels each of its pixels is drawn at. */
export function streetSize(w: number, h: number, dpr = 1): { W: number; H: number; px: number } {
  const n = Math.max(1, Math.ceil(Math.max(w / ART_W, h / ART_H) * dpr - 1e-6)), px = n / dpr;
  return { W: Math.min(ART_W, Math.max(1, Math.ceil(w / px))), H: Math.min(ART_H, Math.max(1, Math.ceil(h / px))), px };
}

const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const wrap = (v: number, n: number) => ((v % n) + n) % n;
type Ctx = CanvasRenderingContext2D;
const box = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

/** One frame of a Night's weather on a W×H canvas; `t` counts frames. A narrow window gets fewer pieces, as thickly spread. */
export function drawWeather(g: Ctx, w: Weather, W: number, H: number, t: number): void {
  const n = WEATHERS.indexOf(w), count = Math.round(COUNT[w] * Math.min(1.2, (W * H) / (288 * 180)));
  for (let i = 0; i < count; i++) {
    const a = rnd(i, n + 1), b = rnd(i, n + 9), z = 1 + (i % 3);
    if (w === 'fireflies') {
      if ((t + i * 7) % 24 >= 14) continue;
      const x = a * W + Math.sin(t / 9 + i) * 9, y = H * (0.18 + b * 0.76) + Math.cos(t / 11 + i * 2) * 6;
      box(g, '#d8f07a44', x - 1, y - 1, 4, 4); box(g, '#f4ffb0', x, y, 2, 2);
    } else if (w === 'drizzle' || w === 'rain') {
      const hard = w === 'rain';
      box(g, hard ? '#b8c8f088' : '#9ab0e066', wrap(a * (W + 40) - t * (hard ? 4 : 1), W + 40) - 20, wrap(b * H + t * (hard ? 11 : 6), H + 10) - 8, 1, hard ? 10 : 5);
    } else if (w === 'petals') {
      box(g, i % 2 ? '#ff9ab0' : '#ffd0d8', wrap(a * (W + 16) + t * z * 0.7 + Math.sin(t / 8 + i) * 8, W + 16) - 8, wrap(b * H + t * z * 0.6, H + 4) - 2, (t + i) % 8 < 4 ? 3 : 2, 2);
    } else if (w === 'lanterns') {
      const x = a * W + Math.sin(t / 20 + i) * 6, y = H + 8 - wrap(b * (H + 25) + t * (0.4 + a * 0.5), H + 25), q = 4 + (i % 3) * 2;
      box(g, '#ff9a4a33', x - 3, y - 3, q + 6, q + 8); box(g, '#ffb050', x, y, q, q + 2); box(g, '#ffe6a0', x + 1, y + q - 2, q - 2, 3);
    } else if (w === 'fog') {
      const len = 70 + a * 60, x = wrap(rnd(i, 23) * (W + 140) + t * (0.3 + b * 0.5), W + 140) - 70, y = H * (0.3 + b * 0.62);
      for (let k = -3; k <= 3; k++) { const q = len * Math.sqrt(1 - (k * k) / 13); box(g, '#b8a8d81c', x - q / 2 + k * 3, y + k * 3, q, 3); }
    } else if (w === 'snow') {
      const s = z > 1 ? 2 : 1;
      box(g, z === 3 ? '#ffffff' : '#c8d4f4', wrap(a * (W + 8) + Math.sin(t / 12 + i) * 7 + t * 0.3, W + 8) - 4, wrap(b * H + t * z * 0.7, H + 4) - 2, s, s);
    } else {
      const s = z > 2 ? 2 : 1;
      box(g, (t + i * 3) % 9 < 4 ? '#ff7a3a' : '#8a7a80', wrap(a * (W + 4) + Math.sin(t / 7 + i) * 5, W + 4) - 2, H + 2 - wrap(b * H + t * z * 0.8, H + 4), s, s);
    }
  }
}

/** Shoppers in straw hats, crossing the foot of the street; every other one carries a lantern. */
function drawShoppers(g: Ctx, W: number, H: number, t: number): void {
  for (let i = 0; i < 4; i++) {
    const v = [0.8, -0.6, 1.1, -0.9][i], x = Math.round(wrap(i * 0.28 * (W + 100) + t * v, W + 100) - 50), y = H - 22 + [0, 5, 2, 7][i] + (((t >> 2) + i) % 2);
    const c = ['#2b1846', '#3a2050', '#24143c', '#43264e'][i], side = v > 0 ? 1 : -1;
    box(g, c, x - 6, y, 12, 7); box(g, c, x - 12, y + 6, 24, 2); box(g, c, x - 14, y + 8, 28, 40);
    box(g, '#5c3a6a', side > 0 ? x + 13 : x - 14, y + 8, 1, 40); // the lantern light down one side
    for (let k = 0; k < 9; k++) { // the hat: a straw cone, lit from the way they are walking
      const q = 2 + Math.round(k * 1.7);
      box(g, k % 3 === 2 ? '#7a5030' : '#94663a', x - q, y - 9 + k, q * 2, 1);
      box(g, '#d8a458', side > 0 ? x + q - 2 - (k >> 1) : x - q, y - 9 + k, 2 + (k >> 1), 1);
    }
    box(g, '#4a2c2a', x - 15, y, 30, 1);
    if (i % 2 === 0) { box(g, '#6a4630', x + 17, y - 14, 1, 30); box(g, '#ffb25a33', x + 11, y - 12, 13, 15); box(g, '#c8402a', x + 13, y - 10, 9, 10); box(g, '#ffe0a0', x + 15, y - 8, 5, 6); }
  }
}

const fill = (g: Ctx, W: number, H: number, stops: Stops) => {
  const k = g.createLinearGradient(0, 0, 0, H);
  for (const [at, c] of stops) k.addColorStop(at, c);
  g.fillStyle = k; g.fillRect(0, 0, W, H);
};
const canvas = () => { const c = document.createElement('canvas'); return { c, g: c.getContext('2d', { alpha: false })! }; };

export function startStreet(): void {
  const root = document.createElement('div');
  root.className = 'street';
  root.setAttribute('aria-hidden', 'true');
  const { c: cv, g } = canvas(), still = canvas(), lamps = canvas();
  root.append(cv);
  document.body.prepend(root);
  if (!g) return; // no 2D canvas: the plain dark page
  const art = new Image();
  let W = 0, H = 0, key = '', last = -1e9, stale = true, t = 400 + Math.floor(Math.random() * 4000); // somewhere different each visit
  const dawn = dawnEase();
  let lastDay = -1; // the dawn the still picture was baked with
  art.onload = () => { stale = true; last = -1e9; };
  art.src = streetUrl;
  const size = () => {
    const s = streetSize(Math.max(1, innerWidth), Math.max(1, innerHeight), devicePixelRatio || 1);
    ({ W, H } = s);
    for (const c of [cv, still.c, lamps.c]) { c.width = W; c.height = H; }
    cv.style.width = `${W * s.px}px`; cv.style.height = `${H * s.px}px`;
    stale = true; last = -1e9;
  };
  size();
  addEventListener('resize', size);
  /** Paints everything that holds still from one frame to the next. */
  const bake = (hour: Hour, w: Weather | '', day: number) => {
    const b = still.g, x = Math.round((W - ART_W) / 2), y = Math.round((H - ART_H) * 0.7); // a wide window loses more sky than street
    b.fillStyle = '#1a1030'; b.fillRect(0, 0, W, H);
    if (!art.naturalWidth) return;
    b.drawImage(art, x, y);
    if (w && AIR[w]) { b.fillStyle = AIR[w]; b.fillRect(0, 0, W, H); }
    fill(b, W, H, TINT[hour]);
    if (SHADE[hour]) { b.fillStyle = SHADE[hour]!; b.fillRect(0, 0, W, H); }
    // The lanterns: the street multiplied by itself until only its brightest pixels are left, added back over the tint.
    const l = lamps.g;
    l.globalCompositeOperation = 'copy'; l.drawImage(art, x, y);
    l.globalCompositeOperation = 'multiply'; l.drawImage(art, x, y); l.drawImage(art, x, y);
    b.globalCompositeOperation = 'lighter'; b.globalAlpha = LAMPS[hour];
    b.drawImage(lamps.c, 0, 0);
    b.globalCompositeOperation = 'source-over'; b.globalAlpha = day;
    if (day > 0) fill(b, W, H, DAWN); // the sky warms as the round's Tallies are used
    b.globalAlpha = 1;
  };
  startTicker((now) => {
    const play = document.querySelector<HTMLElement>('.screen.play:not([data-scene]), .screen.play[data-scene=""]');
    const on = play ?? document.querySelector<HTMLElement>('.screen.shop');
    root.style.display = on ? 'block' : 'none';
    if (!on) { key = ''; last = -1e9; return IDLE; }
    const w = (play?.dataset.weather ?? '') as Weather | '', hour: Hour = play ? HOURS[Number(play.dataset.hour)] ?? 'dusk' : 'market';
    const k = `${hour}|${w}`, hold = reducedMotion(), day = Number(play?.dataset.dawn) || 0;
    if (k !== key) {
      key = k; last = -1e9; stale = true;
      dawn.set(day, true);
      root.style.transition = 'none'; root.style.opacity = '0';
      void root.offsetWidth;
      root.style.transition = ''; root.style.opacity = '';
    }
    dawn.set(day, hold);
    if (hold && last > 0 && !stale && lastDay === day) return IDLE;
    if (last > 0 && document.documentElement.classList.contains('tallying')) return IDLE; // hold the frame while the score plays
    const wait = 1000 / FPS - (now - last);
    if (wait > 1) return Math.max(4, wait);
    last = now; t = hold ? 400 : t + 1;
    const d = dawn.step();
    if (stale || d !== lastDay) { bake(hour, w, d); stale = false; lastDay = d; }
    g.drawImage(still.c, 0, 0);
    if (!play) drawShoppers(g, W, H, t); else if (w && AIR[w]) drawWeather(g, w, W, H, t);
    return 1000 / FPS;
  });
}
