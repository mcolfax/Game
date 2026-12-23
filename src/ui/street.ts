// The lantern-lit street: the backdrop of every round without a painting, and of the Night Market.
//
// It is one small picture, scaled up with hard edges, under two layers of its own: a tint for the hour (copper at Dusk,
// cold blue at Midnight, red for the Collector) and a low-res canvas for the Night's weather, or for the shoppers who
// wander past the stall. The canvas redraws 12 times a second and holds still while a Tally plays, like the paintings
// (loom-bg.ts). Below Full motion it is a still picture.
import streetUrl from '../assets/backdrop/street.webp';
import { reducedMotion } from './a11y';
import { startTicker, IDLE } from './ticker';
import { WEATHERS, type Weather } from './backdrop';

const W = 360, FPS = 12;

const TINT = {
  dusk: 'linear-gradient(#e0703470, #f0a04a55 55%, #7a2a3a77)',
  midnight: 'linear-gradient(#050b2ed0, #0a1a4ab0 60%, #050818d0)',
  collector: 'linear-gradient(#4a0410c0, #9a1c14a0 55%, #1c0408d0)',
  market: 'radial-gradient(circle at 45% 52%, #ffb25a30, #ffb25a00 45%), linear-gradient(#120a2a66, #120a2a88)',
};
const HOURS = ['dusk', 'midnight', 'collector'] as const;
const AIR: Record<Weather, string> = { fireflies: '#1208281a', drizzle: '#0a123a66', petals: '#2a0a2a33', lanterns: '#05062455', fog: '#6a5a9a40', rain: '#040a2a99', snow: '#2a3a6a55', ash: '#4a0a0888' };
const COUNT: Record<Weather, number> = { fireflies: 44, drizzle: 80, petals: 56, lanterns: 20, fog: 16, rain: 170, snow: 130, ash: 100 };

const rnd = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const wrap = (v: number, n: number) => ((v % n) + n) % n;
type Ctx = CanvasRenderingContext2D;
const box = (g: Ctx, c: string, x: number, y: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

/** One frame of a Night's weather on a W×H canvas; `t` counts frames. */
export function drawWeather(g: Ctx, w: Weather, H: number, t: number): void {
  const n = WEATHERS.indexOf(w);
  for (let i = 0; i < COUNT[w]; i++) {
    const a = rnd(i, n + 1), b = rnd(i, n + 9), z = 1 + (i % 3);
    if (w === 'fireflies') {
      if ((t + i * 7) % 24 >= 14) continue;
      const x = a * W + Math.sin(t / 9 + i) * 9, y = H * (0.18 + b * 0.76) + Math.cos(t / 11 + i * 2) * 6;
      box(g, '#d8f07a44', x - 1, y - 1, 4, 4); box(g, '#f4ffb0', x, y, 2, 2);
    } else if (w === 'drizzle' || w === 'rain') {
      const hard = w === 'rain';
      box(g, hard ? '#b8c8f088' : '#9ab0e066', wrap(a * 400 - t * (hard ? 4 : 1), 400) - 20, wrap(b * H + t * (hard ? 11 : 6), H + 10) - 8, 1, hard ? 10 : 5);
    } else if (w === 'petals') {
      box(g, i % 2 ? '#ff9ab0' : '#ffd0d8', wrap(a * 375 + t * z * 0.7 + Math.sin(t / 8 + i) * 8, 375) - 8, wrap(b * H + t * z * 0.6, H + 4) - 2, (t + i) % 8 < 4 ? 3 : 2, 2);
    } else if (w === 'lanterns') {
      const x = a * W + Math.sin(t / 20 + i) * 6, y = H + 8 - wrap(b * (H + 25) + t * (0.4 + a * 0.5), H + 25), q = 4 + (i % 3) * 2;
      box(g, '#ff9a4a33', x - 3, y - 3, q + 6, q + 8); box(g, '#ffb050', x, y, q, q + 2); box(g, '#ffe6a0', x + 1, y + q - 2, q - 2, 3);
    } else if (w === 'fog') {
      const x = wrap(a * 490 + t * (0.3 + b * 0.5), 490) - 120, y = H * (0.26 + b * 0.66);
      for (let k = 0; k < 4; k++) box(g, '#b8a8d816', x + k * 10, y + k * 5, 120 - k * 20, 16 - k * 3);
    } else if (w === 'snow') {
      const s = z > 1 ? 2 : 1;
      box(g, z === 3 ? '#ffffff' : '#c8d4f4', wrap(a * 368 + Math.sin(t / 12 + i) * 7 + t * 0.3, 368) - 4, wrap(b * H + t * z * 0.7, H + 4) - 2, s, s);
    } else {
      const s = z > 2 ? 2 : 1;
      box(g, (t + i * 3) % 9 < 4 ? '#ff7a3a' : '#8a7a80', wrap(a * 364 + Math.sin(t / 7 + i) * 5, 364) - 2, H + 2 - wrap(b * H + t * z * 0.8, H + 4), s, s);
    }
  }
}

/** Shoppers in straw hats, crossing the foot of the street; every other one carries a lantern. */
function drawShoppers(g: Ctx, H: number, t: number): void {
  for (let i = 0; i < 4; i++) {
    const v = [0.8, -0.6, 1.1, -0.9][i], x = wrap(i * 130 + t * v, 460) - 50, y = H - 18 + [0, 5, 2, 7][i] + (((t >> 2) + i) % 2), c = ['#2b1846', '#3a2050', '#24143c', '#43264e'][i];
    for (let k = 0; k < 9; k++) box(g, c, x - 2 - k * 1.7, y - 9 + k, 4 + k * 3.4, 1);
    box(g, c, x - 6, y, 12, 7); box(g, c, x - 14, y + 6, 28, 30);
    box(g, '#ffb25a', x - 2 - (v > 0 ? 8 : -8), y - 2, 5, 1);
    if (i % 2 === 0) { box(g, c, x + 17, y - 14, 1, 30); box(g, '#ffb25a33', x + 11, y - 15, 13, 15); box(g, '#c8402a', x + 13, y - 13, 9, 10); box(g, '#ffe0a0', x + 15, y - 11, 5, 6); }
  }
}

export function startStreet(): void {
  const root = document.createElement('div');
  root.className = 'street';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<div class="street-art"></div><div class="street-air"></div><div class="street-tint"></div><canvas></canvas><div class="street-dawn"></div>';
  const [art, air, tint, cv, dawn] = [...root.children] as [HTMLElement, HTMLElement, HTMLElement, HTMLCanvasElement, HTMLElement];
  art.style.backgroundImage = `url(${streetUrl})`;
  document.body.prepend(root);
  const g = cv.getContext('2d');
  let H = 0, key = '', last = -1e9, t = 400 + Math.floor(Math.random() * 4000); // somewhere different each visit
  const size = () => {
    H = Math.max(100, Math.min(900, Math.round((W * innerHeight) / Math.max(1, innerWidth))));
    cv.width = W; cv.height = H;
    last = -1e9;
  };
  size();
  addEventListener('resize', size);
  startTicker((now) => {
    const play = document.querySelector<HTMLElement>('.screen.play:not([data-scene]), .screen.play[data-scene=""]');
    const on = play ?? document.querySelector<HTMLElement>('.screen.shop');
    root.style.display = on ? 'block' : 'none';
    if (!on) { key = ''; last = -1e9; return IDLE; }
    const w = (play?.dataset.weather ?? '') as Weather, hour = play ? HOURS[Number(play.dataset.hour)] ?? 'dusk' : 'market';
    const k = `${hour}|${w}`;
    if (k !== key) {
      key = k; last = -1e9;
      tint.style.background = TINT[hour];
      air.style.background = play ? AIR[w] ?? 'none' : 'none';
      root.style.transition = 'none'; root.style.opacity = '0';
      void root.offsetWidth;
      root.style.transition = ''; root.style.opacity = '';
    }
    dawn.style.opacity = play ? play.dataset.dawn || '0' : '0'; // the sky warms as the round's Tallies are used
    const still = reducedMotion();
    if (last > 0 && (still || document.documentElement.classList.contains('tallying'))) return IDLE;
    const wait = 1000 / FPS - (now - last);
    if (wait > 1) return Math.max(4, wait);
    last = now; t = still ? 400 : t + 1;
    if (g) { g.clearRect(0, 0, W, H); if (!play) drawShoppers(g, H, t); else if (AIR[w]) drawWeather(g, w, H, t); }
    return 1000 / FPS;
  });
}
