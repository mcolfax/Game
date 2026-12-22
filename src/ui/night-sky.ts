// The Night Market after dark: the low-res pixel sky, rooftops and lanterns behind the title screen, and the peddler's
// stall behind New Run.
//
// render() rebuilds the page, so nothing here holds on to it: paintNight() runs after each render (and whenever the
// layout moves), finds the canvases the view put on the page and draws them at once. The scene is drawn small, one
// canvas pixel per PX layout pixels, and the still parts (sky bands, rooftops) are drawn once and kept, so a frame is
// two image copies and a few dozen small rectangles. It redraws STEP_MS apart, and only while Motion is Full and the
// window is visible.
import { motion } from './motion';
import { stageScale } from './stage';

/** Layout pixels to one scene pixel, before rounding to whole screen pixels. */
const PX = 4;
const STEP_MS = 160;
/** The title Moon's art is this many pixels square. She is only ever drawn at whole multiples of it. */
const MOON_ART = 180;
/** So is a satchel's: it stands on the counter and in its niche at whole multiples too. */
const SATCHEL_ART = 64;

type Rgb = [number, number, number];
const SKY: [Rgb, Rgb, Rgb] = [[34, 26, 78], [16, 13, 34], [92, 44, 96]];
const ROOF: Rgb = [10, 8, 24];
const mix = (a: Rgb, b: Rgb, t: number) => a.map((v, i) => Math.trunc(v + (b[i] - v) * t)) as Rgb;
const rgb = (c: Rgb) => `rgb(${c.join()})`;
/** The same street every night: a small seeded generator. */
const seeded = (s: number) => () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) | 0) >>> 0) / 4294967296;

interface Box { x: number; y: number; w: number; h: number }

/** Screen pixels per layout pixel. */
const density = () => stageScale() * (window.devicePixelRatio || 1);

/** The largest whole-pixel size (in layout px) for art `art` px square inside `room` layout px, at `d` screen px per layout px. */
export function crispSize(room: number, art: number, d: number): number {
  return (art * Math.max(1, Math.floor((room * d) / art + 0.001))) / d;
}

/** An element's box in the layout px of `root` (the stage is scaled, and rectangles come back in window px). */
function boxIn(root: Element, el: Element): Box {
  const s = stageScale(), a = root.getBoundingClientRect(), b = el.getBoundingClientRect();
  return { x: (b.left - a.left) / s, y: (b.top - a.top) / s, w: b.width / s, h: b.height / s };
}

const newCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return { c, g: c.getContext('2d')! };
};

interface Street { sky: HTMLCanvasElement; roofs: HTMLCanvasElement; stars: [number, number, number][]; windows: [number, number, number][]; unit: number }

/** Everything that holds still, for a scene W×H pixels: a banded sky down to `base` of the height, and two rows of roofs. */
function buildStreet(W: number, H: number, base: number, seed: number, starry: number): Street {
  const R = seeded(seed), back = newCanvas(W, H), front = newCanvas(W, H);
  const unit = Math.max(1, Math.round(Math.min(H / 130, W / 160)));
  const horizon = H * base, bands = 26;
  for (let i = 0; i < bands; i++) {
    const t = i / bands;
    back.g.fillStyle = rgb(t < 0.6 ? mix(SKY[0], SKY[1], t / 0.6) : mix(SKY[1], SKY[2], (t - 0.6) / 0.4));
    back.g.fillRect(0, Math.floor(t * horizon), W, Math.ceil(horizon / bands) + 1);
  }
  const windows: Street['windows'] = [];
  for (const lift of [14, 0]) {
    const g = lift ? back.g : front.g;
    g.fillStyle = rgb(lift ? mix(ROOF, SKY[2], 0.16) : ROOF);
    for (let x = -Math.floor(R() * 12); x < W;) {
      const w = Math.floor((14 + R() * 22) * unit), top = Math.floor(horizon - (6 + R() * 15) * unit - lift * unit);
      g.fillRect(x, top, w, H - top);
      for (let k = 0; k < 4 * unit; k++) g.fillRect(x - 3 * unit + k, top - k, w + 6 * unit - 2 * k, 1); // the eaves
      if (!lift) for (let k = 0; k < 2; k++) if (R() < 0.6) windows.push([x + 3 * unit + Math.floor(R() * (w - 7 * unit)), top + (4 + k * 7) * unit, R()]);
      x += w + Math.floor(R() * 4 * unit);
    }
  }
  front.g.fillRect(0, Math.floor(horizon + 6 * unit), W, H);
  const stars = Array.from({ length: Math.floor((W * H * starry) / 330) }, () => [Math.floor(R() * W), Math.floor(R() * horizon * 0.86), R()] as [number, number, number]);
  return { sky: back.c, roofs: front.c, stars, windows, unit };
}

function drawStars(g: CanvasRenderingContext2D, st: Street, t: number): void {
  for (const [x, y, r] of st.stars) {
    const bright = Math.sin(t / 900 + r * 40) > 0.6 - r * 0.5;
    g.fillStyle = bright ? (r < 0.3 ? '#ffd98a' : '#efe6d2') : '#6d64a4';
    g.fillRect(x, y, 1, 1);
    if (bright && r < 0.06) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); }
  }
}

function glow(g: CanvasRenderingContext2D, x: number, y: number, rings: [number, number][], colour: string): void {
  for (const [r, a] of rings) {
    g.fillStyle = `rgba(${colour},${a})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
}

/** One paper lantern hanging from (x, y); `z` is the size of its pixels. */
function lantern(g: CanvasRenderingContext2D, x: number, y: number, z: number, lit: boolean): void {
  if (lit) glow(g, x, y + 6 * z, [[13.6 * z, 0.06], [8.8 * z, 0.09]], '255,150,70');
  const box = (c: string, dx: number, dy: number, w: number, h: number) => { g.fillStyle = c; g.fillRect(x + dx * z, y + dy * z, w * z, h * z); };
  const brass = lit ? '#e8b04a' : '#4a3f6b';
  box(brass, -2, 0, 4, 1); box(brass, -2, 10, 4, 1);
  g.fillRect(x - (z >> 1), y + 11 * z, z, 3 * z);
  box(lit ? '#a3301f' : '#2b2447', -4, 1, 8, 9);
  box(lit ? '#d65434' : '#393061', -3, 2, 1, 7);
  if (lit) box('#ffc460', -1, 3, 2, 5);
}

/** A cord of lanterns across the top, in two swags; the ones past `lit` are out (the Moon outshines them). */
function lanternCord(g: CanvasRenderingContext2D, W: number, H: number, z: number, t: number): void {
  const n = Math.max(4, Math.min(8, Math.round(W / (z * 22)))), lit = Math.ceil(n * 0.6), drop = H * 0.045;
  const cord = (u: number) => { const v = (u * 2) % 1; return Math.floor(3 * z + drop * 4 * v * (1 - v)); };
  g.fillStyle = '#5b4c8c';
  for (let x = 0; x < W; x++) g.fillRect(x, cord(x / W), 1, 1);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    lantern(g, Math.floor(u * W) + Math.round(Math.sin(t / 1100 + i * 1.7) * 1.2), cord(u), z, i < lit);
  }
}

function drawRoofs(g: CanvasRenderingContext2D, st: Street, t: number): void {
  g.drawImage(st.roofs, 0, 0);
  for (const [x, y, r] of st.windows) {
    g.fillStyle = Math.sin(t / 1500 + r * 60) > -0.9 ? '#ffbe5a' : '#c98236';
    g.fillRect(x, y, st.unit, st.unit);
  }
}

/** Size a canvas to cover `w`×`h` layout px in blocks that are whole screen pixels; returns layout px per block. */
function sizeCanvas(cv: HTMLCanvasElement, w: number, h: number): number {
  const d = density(), px = Math.max(1, Math.round(PX * Math.min(1, w / 1000 + 0.35) * d)) / d;
  const W = Math.ceil(w / px), H = Math.ceil(h / px);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cv.style.width = `${W * px}px`;
  cv.style.height = `${H * px}px`;
  return px;
}

/** No stars behind text (`b`, in layout px), where they would sit among the small print. `px` is layout px per block. */
function keepClear(st: Street, b: Box, px: number): void {
  st.stars = st.stars.filter(([x, y]) => x * px < b.x - 8 || x * px > b.x + b.w || y * px < b.y - 4 || y * px > b.y + b.h);
}

/** The title screen: sky and lanterns, the Moon in her space on the right, and the rooftops in front of her. */
function titleScene(root: HTMLElement, cv: HTMLCanvasElement): (t: number) => void {
  const cell = root.querySelector('.night-moon-space')!;
  const front = root.querySelector<HTMLCanvasElement>('.night-front')!;
  const d = density(), at = boxIn(root, cell);
  const size = crispSize(Math.min(at.w, at.h), MOON_ART, d);
  const snap = (v: number) => Math.round(v * d) / d;
  const x = snap(at.x + (at.w - size) / 2), y = snap(at.y + (at.h - size) / 2);
  // (On <html>, not on the picture: render() replaces an element whose own style changed, and she would blink.)
  const vars = document.documentElement.style;
  vars.setProperty('--moon-size', `${size}px`);
  vars.setProperty('--moon-at', `${x}px ${y}px`);

  const w = root.clientWidth, h = root.clientHeight, px = sizeCanvas(cv, w, h);
  sizeCanvas(front, w, h);
  const W = cv.width, H = cv.height, g = cv.getContext('2d')!, f = front.getContext('2d')!;
  const st = buildStreet(W, H, 0.84, 11, 1);
  keepClear(st, boxIn(root, root.querySelector('.dawn-list')!), px);
  if (W > H) st.windows = st.windows.filter(([wx]) => wx > W * 0.45); // (nor lit windows behind the menu)
  const mx = (x + size / 2) / px, my = (y + size / 2) / px, r = size / 2 / px;
  const inFront = getComputedStyle(front).display !== 'none';
  return (t) => {
    g.drawImage(st.sky, 0, 0);
    drawStars(g, st, t);
    lanternCord(g, W, H, st.unit, t);
    glow(g, mx, my, [[r * 1.5 + 3, 0.05], [r * 1.26 + 3, 0.07], [r * 1.08 + 3, 0.1]], '255,214,150');
    if (inFront) f.clearRect(0, 0, W, H);
    drawRoofs(inFront ? f : g, st, t);
  };
}

// ---------- New Run: the peddler's stall ----------

type Rect = (c: string, x: number, y: number, w: number, h: number) => void;

function plank(px: Rect, x: number, y: number, w: number, h: number, seed: number): void {
  const R = seeded(seed + y);
  px('#6b3a28', x, y, w, h);
  px('#9a5b36', x, y, w, 1);
  px('#3a1d18', x, y + h - 1, w, 1);
  for (let i = 0; i < w / 14; i++) { const len = 5 + R() * 14; px(i % 2 ? '#7d4730' : '#5a2f22', x + R() * (w - len), y + 2 + R() * (h - 4), len, 1); }
}

/** Glazed roof tiles from the top of the screen down to `y`, and the round ends of the last row below it. */
function roofTiles(px: Rect, W: number, y: number): void {
  px('#1d2440', 0, 0, W, y + 7);
  for (let r = 0; r * 7 < y + 7; r++) for (let x = -(r % 2) * 6; x < W; x += 12) {
    const at = y - r * 7;
    px('#2c3866', x, at, 11, 6); px('#46568f', x + 1, at, 4, 5); px('#141a30', x + 11, at, 1, 6); px('#6d7fbd', x + 2, at, 2, 1);
  }
  for (let x = 0; x < W; x += 12) { px('#46568f', x + 1, y + 6, 9, 4); px('#6d7fbd', x + 3, y + 7, 5, 2); px('#141a30', x + 5, y + 8, 1, 1); }
}

/** One niche of the cabinet: lit when its satchel is unlocked (or, more coolly, when a locked one is being looked at). */
function niche(px: Rect, x: number, y: number, w: number, h: number, light: 'lit' | 'cool' | 'dark'): void {
  if (light === 'dark') { px('#150f26', x, y, w, h); px('#1d1634', x + 3, y + 3, w - 6, h - 5); }
  else {
    const [edge, mid, core] = light === 'lit' ? ['#4a2417', '#7a3d1c', '#a85a25'] : ['#1f1838', '#2f2656', '#443a78'];
    px(edge, x, y, w, h); px(mid, x + 4, y + 3, w - 8, h - 5); px(core, x + w * 0.24, y + 3, w * 0.52, h - 11);
    px(light === 'lit' ? '#ffc460' : '#8d86ad', x + w / 2 - 3, y, 6, 2);
  }
  px('#c98050', x, y + h - 2, w, 1); px('#9a5b36', x, y + h - 1, w, 1); // its shelf
}

function drawer(px: Rect, x: number, y: number, w: number, h: number): void {
  plank(px, x, y, w, h, Math.round(x));
  px('#3a1d18', x + 3, y + 3, w - 6, 1); px('#3a1d18', x + 3, y + h - 4, w - 6, 1);
  px('#e8b04a', x + w / 2 - 3, y + h / 2 - 2, 6, 3); px('#8a5a12', x + w / 2 - 2, y + h / 2 + 1, 4, 1);
}

/** The counter: a plank top with a red cloth over it, on a boarded front. */
function counter(px: Rect, b: Box): void {
  px('#4a251b', b.x + 3, b.y + 8, b.w - 6, b.h - 8);
  for (let x = b.x + 3; x < b.x + b.w - 4; x += 18) px('#3a1d18', x, b.y + 8, 1, b.h - 8);
  plank(px, b.x, b.y, b.w, 9, 5);
  const w = Math.min(78, Math.floor((b.w * 0.6) / 6) * 6), x = Math.round(b.x + (b.w - w) / 2);
  px('#8f2616', x, b.y, w, 2); px('#b8341f', x, b.y + 2, w, 8);
  for (let i = 0; i < w; i += 6) px('#e8b04a', x + i + 1, b.y + 10, 3, 2);
}

/** New Run: the stall is drawn around the boxes the page laid out, so it fits every window. */
function stallScene(root: HTMLElement, cv: HTMLCanvasElement): (t: number) => void {
  const d = density(), vars = document.documentElement.style;
  const cell = boxIn(root, root.querySelector('.satchel')!), space = boxIn(root, root.querySelector('.sat-space')!);
  vars.setProperty('--niche-size', `${crispSize(Math.min(cell.w, cell.h) * 0.96, SATCHEL_ART, d)}px`);
  const big = crispSize(Math.min(space.w, space.h), SATCHEL_ART, d);
  vars.setProperty('--satchel-size', `${big}px`);

  const u = sizeCanvas(cv, root.clientWidth, root.clientHeight), W = cv.width, H = cv.height, g = cv.getContext('2d')!;
  /** An element's box in scene pixels. */
  const at = (sel: string | Element): Box => {
    const b = boxIn(root, typeof sel === 'string' ? root.querySelector(sel)! : sel);
    const x = Math.round(b.x / u), y = Math.round(b.y / u);
    return { x, y, w: Math.round((b.x + b.w) / u) - x, h: Math.round((b.y + b.h) / u) - y };
  };
  const st = buildStreet(W, H, 0.92, 3, 0.4);
  keepClear(st, boxIn(root, root.querySelector('.sat-text')!), u);
  const { c: wood, g: w } = newCanvas(W, H);
  w.drawImage(st.roofs, 0, 0);
  const px: Rect = (c, x, y, ww, h) => { w.fillStyle = c; w.fillRect(Math.floor(x), Math.floor(y), Math.floor(ww), Math.floor(h)); };
  const cab = at('.satchels');
  plank(px, cab.x, cab.y, cab.w, cab.h, 14);
  px('#3a1d18', cab.x + 3, cab.y + 3, cab.w - 6, cab.h - 6);
  root.querySelectorAll('.satchels > *').forEach((el) => {
    const b = at(el), c = el.classList;
    if (b.w < 2) return;
    if (c.contains('drawer')) drawer(px, b.x, b.y, b.w, b.h);
    else niche(px, b.x, b.y, b.w, b.h, !c.contains('locked') ? 'lit' : c.contains('shown') ? 'cool' : 'dark');
  });
  counter(px, at('.counter'));
  const bar = at('.menu-bar'), eaves = Math.max(4, bar.y + bar.h - 6);
  roofTiles(px, W, eaves);

  // Two lanterns hang from the eaves, either side of the satchel on show (upright, the cabinet is under the eaves: none).
  const stall = at('.satchel-detail'), z = H >= 210 && W > H ? 2 : 1, top = eaves + 10;
  const hang = W > H ? [stall.x + 5 * z, stall.x + stall.w - 5 * z] : [];
  const mid = at('.sat-space'), cx = mid.x + mid.w / 2, cy = mid.y + mid.h - big / u / 2, r = big / u / 2;
  return (t) => {
    g.drawImage(st.sky, 0, 0);
    drawStars(g, st, t);
    glow(g, cx, cy, [[r * 1.5, 0.08], [r * 1.1, 0.1], [r * 0.65, 0.12]], '255,180,90');
    g.drawImage(wood, 0, 0);
    hang.forEach((x, i) => {
      g.fillStyle = '#3a1d18';
      g.fillRect(x, top, 1, 3 * z);
      lantern(g, x + Math.round(Math.sin(t / 1300 + i * 2)), top + 3 * z, z, true);
    });
  };
}

let draw: ((t: number) => void) | null = null;
let timer = 0;
let watch: ResizeObserver | null = null;

const still = () => motion() !== 'full' || matchMedia('(prefers-reduced-motion: reduce)').matches;

function run(): void {
  clearInterval(timer);
  timer = 0;
  if (draw && !document.hidden && !still()) timer = window.setInterval(() => draw?.(performance.now()), STEP_MS);
}

/** Draw the night behind the screen now on the page, if it has one. Called after every render. */
export function paintNight(): void {
  const cv = document.querySelector<HTMLCanvasElement>('canvas.night-back');
  const root = cv?.parentElement;
  watch?.disconnect();
  draw = cv && root && root.clientWidth ? (root.matches('.setup-screen') ? stallScene : titleScene)(root, cv) : null;
  draw?.(still() ? 0 : performance.now());
  run();
  if (!cv || !root || typeof ResizeObserver === 'undefined') return;
  // Fonts and art arriving late, or a seed's note growing the counter, move things: draw again when a box has changed.
  const parts = [root, ...root.querySelectorAll('[data-night]')];
  const layout = () => parts.map((el) => Object.values(boxIn(root, el)).map(Math.round).join()).join('|');
  const drawn = layout();
  watch = new ResizeObserver(() => { if (layout() !== drawn) paintNight(); });
  parts.forEach((el) => watch!.observe(el));
}

if (typeof document !== 'undefined') document.addEventListener('visibilitychange', run);
