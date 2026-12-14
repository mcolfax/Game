// One canvas for every small pixel sprite in an effect: sparks, stars, motes, coins, embers, shards.
// juice.ts used to make one SVG element and one Web Animation per sprite, and a big Tally makes hundreds. Here they
// are rows in a pool drawn on a single fixed canvas by one animation loop, which sleeps whenever the pool is empty.
// The motion is the same as before (the same keyframes and easing curves, worked out here instead of by the browser).
//
// The pool has a budget: past it new sprites are dropped, and past half of it bursts are thinned, so a late-game
// Tally with many trinkets stays smooth on a Steam Deck. Hit-stop freezes the pool with the rest of the screen.

import { motion } from './motion';

type Kind = 'fly' | 'rise' | 'fall' | 'arc';
/** [offset, values] pairs. Transform values are [x, y, scale, rotate(deg)]; opacity is [alpha]. */
type Track = [number, number[]][];

interface P {
  path: Path2D; color: string; x: number; y: number; size: number;
  t0: number; dur: number; ease: (t: number) => number; tf: Track; op: Track;
}

/** Most sprites alive at once, by Motion setting. Reduced and Off draw none (callers show a blink instead). */
const BUDGET = { full: 480, gentle: 0, off: 0 } as const;
const INK = '#06040e';

// ---- easing: the same cubic-bezier curves the browser used for these sprites
function bezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t: number) => ((ax * t + bx) * t + cx) * t;
  const dx = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { const d = dx(t); if (Math.abs(d) < 1e-6) break; t -= (sx(t) - x) / d; }
    t = Math.min(1, Math.max(0, t));
    return ((ay * t + by) * t + cy) * t;
  };
}
export const EASE_OUT = bezier(0.22, 0.8, 0.25, 1); // juice.ts EASE
const EASE_IN = bezier(0.42, 0, 1, 1);
const EASE_IN_OUT = bezier(0.42, 0, 0.58, 1);

function sample(track: Track, p: number): number[] {
  if (p <= track[0][0]) return track[0][1];
  for (let i = 1; i < track.length; i++) {
    const [o1, v1] = track[i];
    if (p <= o1) {
      const [o0, v0] = track[i - 1];
      const k = (p - o0) / Math.max(1e-6, o1 - o0);
      return v0.map((v, j) => v + (v1[j] - v) * k);
    }
  }
  return track[track.length - 1][1];
}

// ---- clock (stops during hit-stop)
let offset = 0, pausedAt = -1, resumeTimer = 0;
const clock = () => (pausedAt >= 0 ? pausedAt : performance.now() - offset);
/** Hold every sprite still for `ms` (hit-stop). */
export function freezeParticles(ms: number): void {
  if (pausedAt < 0) pausedAt = clock();
  clearTimeout(resumeTimer);
  resumeTimer = window.setTimeout(() => { offset = performance.now() - pausedAt; pausedAt = -1; }, ms);
}

// ---- pool and canvas
const pool: P[] = [];
const paths = new Map<string, Path2D>();
let cv: HTMLCanvasElement | null = null, ctx: CanvasRenderingContext2D | null = null, raf = 0;

function canvas(): CanvasRenderingContext2D | null {
  if (!cv) {
    cv = document.createElement('canvas');
    cv.className = 'fx-canvas fx'; // .fx: hidden while a window is open mid-Tally (style.css)
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:80';
    document.body.appendChild(cv);
    ctx = cv.getContext('2d');
  }
  const dpr = window.devicePixelRatio || 1, w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  return ctx;
}

function draw() {
  raf = 0;
  const g = canvas();
  if (!g || !cv) return;
  const now = clock(), dpr = window.devicePixelRatio || 1;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, cv.width, cv.height);
  g.lineWidth = 0.55;
  g.strokeStyle = INK;
  g.lineJoin = 'miter';
  for (let i = pool.length - 1; i >= 0; i--) {
    const p = pool[i];
    const t = (now - p.t0) / p.dur;
    if (t >= 1) { pool.splice(i, 1); continue; }
    const e = t <= 0 ? 0 : p.ease(t); // before its delay a sprite holds its first pose ("fill: both")
    const [x, y, sc, rot] = sample(p.tf, e), [a] = sample(p.op, e);
    if (a <= 0.01 || sc <= 0) continue;
    g.globalAlpha = Math.min(1, a);
    // Whole device pixels for the position, like the crisp-edged SVGs these replace.
    g.setTransform(dpr, 0, 0, dpr, Math.round((p.x + x) * dpr), Math.round((p.y + y) * dpr));
    g.scale(sc, sc);
    if (rot) g.rotate((rot * Math.PI) / 180);
    const k = p.size / 7;
    g.scale(k, k);
    g.translate(-3.5, -3.5);
    g.stroke(p.path); // paint-order: stroke, then fill
    g.fillStyle = p.color;
    g.fill(p.path);
  }
  g.globalAlpha = 1;
  if (pool.length) raf = requestAnimationFrame(draw);
  else { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
}

/** How full the pool is, 0 to 1 (1 when sprites are not drawn at all). */
export function poolLoad(): number {
  const cap = BUDGET[motion()];
  return cap ? pool.length / cap : 1;
}

/** Of `n` sprites asked for, how many to actually make: all while there is room, fewer as the pool fills. */
export function thin(n: number): number {
  const load = poolLoad();
  return load < 0.5 ? n : load < 0.85 ? Math.ceil(n / 2) : Math.min(n, 1);
}

function add(d: string, color: string, x: number, y: number, size: number, delay: number, dur: number, ease: (t: number) => number, tf: Track, op: Track) {
  if (pool.length >= BUDGET[motion()] || typeof document === 'undefined') return;
  let path = paths.get(d);
  if (!path) { path = new Path2D(d); paths.set(d, path); }
  pool.push({ path, color, x, y, size, t0: clock() + delay, dur: Math.max(1, dur), ease, tf, op });
  if (!raf) raf = requestAnimationFrame(draw);
}

/** A sprite that flies (or rises, or falls) out from x, y by dx, dy, turning by rot degrees. Same motion as juice.ts sprite(). */
export function spark(d: string, x: number, y: number, size: number, color: string, dx: number, dy: number, rot: number, delay: number, dur: number, kind: Exclude<Kind, 'arc'> = 'fly') {
  if (kind === 'fall') {
    add(d, color, x, y, size, delay, dur, EASE_IN,
      [[0, [0, 0, 1, 0]], [0.3, [dx * 0.5, dy * 0.12, 1, rot * 0.3]], [1, [dx, dy, 1, rot]]],
      [[0, [1]], [0.3, [1]], [1, [0]]]);
    return;
  }
  const f = kind === 'rise' ? 0.2 : 0.3, end = kind === 'rise' ? 0.6 : 0.25;
  add(d, color, x, y, size, delay, dur, EASE_OUT,
    [[0, [0, 0, 0.2, 0]], [0.15, [dx * f, dy * f, 1.1, rot * f]], [1, [dx, dy, end, rot]]],
    [[0, [0]], [0.15, [1]], [0.65, [1]], [1, [0]]]);
}

/** A sprite on a high arc to tx, ty (ay is the lift at the top). Same motion as juice.ts arcSprite(). */
export function arcSpark(d: string, x: number, y: number, size: number, color: string, tx: number, ty: number, ay: number, rot: number, delay: number, dur: number) {
  add(d, color, x, y, size, delay, dur, EASE_IN_OUT,
    [[0, [0, 0, 0.6, 0]], [0.35, [tx * 0.35, ty * 0.35 + ay, 1.1, rot * 0.35]], [0.7, [tx * 0.75, ty * 0.75 + ay * 0.35, 1, rot * 0.75]], [1, [tx, ty, 0.5, rot]]],
    [[0, [0]], [0.35, [1]], [0.7, [1]], [1, [0]]]);
}

/** Drop every sprite at once (leaving a screen). */
export function clearParticles(): void {
  pool.length = 0;
  if (ctx && cv) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); }
}
