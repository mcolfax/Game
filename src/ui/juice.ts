// Game-feel effects: screen shake, line traces, spirit callouts, the "on fire" glow, the PAID stamp
// and coin bursts. Everything here is cosmetic and respects reduced-motion and the shake setting.
import { S } from './store';
import { reducedMotion } from './a11y';

import { moonPath } from './icons';
const motionOk = () => S.ui.shake && !reducedMotion();

export const LINE_CELLS: Record<string, number[]> = {
  r0: [0, 1, 2], r1: [3, 4, 5], r2: [6, 7, 8], c0: [0, 3, 6], c1: [1, 4, 7], c2: [2, 5, 8], d0: [0, 4, 8], d1: [2, 4, 6],
};

let shaking: Animation | null = null;
/** Shake the play area; strength is roughly pixels. */
export function shake(strength: number) {
  if (!motionOk()) return;
  const el = document.querySelector<HTMLElement>('.play') ?? document.querySelector<HTMLElement>('#app');
  if (!el?.animate) return;
  // One shake at a time: a Tally asks for one on every line, and stacked shakes on the whole screen made it flicker on weaker GPUs
  // (a Steam Deck). A stronger shake still takes over from a weaker one that is running.
  const s = Math.min(14, strength);
  if (shaking && shaking.playState === 'running') {
    if (s <= (shaking as Animation & { __s?: number }).__s!) return;
    shaking.cancel();
  }
  const frames: Keyframe[] = [];
  for (let i = 0; i < 6; i++) {
    const k = 1 - i / 6;
    frames.push({ transform: `translate(${(Math.random() * 2 - 1) * s * k}px, ${(Math.random() * 2 - 1) * s * k}px)` });
  }
  frames.push({ transform: 'none' });
  // will-change only while it shakes: the screen is moved as one picture instead of being repainted every frame.
  el.style.willChange = 'transform';
  const a = el.animate(frames, { duration: 320, easing: 'ease-out' });
  (a as Animation & { __s?: number }).__s = s;
  shaking = a;
  const done = () => { if (shaking === a) { shaking = null; el.style.willChange = ''; } };
  a.onfinish = done;
  a.oncancel = done;
}

/** Draw a glowing stroke across a scoring line on the Loom. */
export function traceLine(lineId: string, ms: number) {
  const loom = document.querySelector<HTMLElement>('.loom');
  const cells = LINE_CELLS[lineId];
  if (!loom || !cells) return;
  const box = loom.getBoundingClientRect();
  // The thread lives inside the Loom, in layout px; the window may show the game scaled (see stage.ts).
  const k = loom.offsetWidth ? box.width / loom.offsetWidth : 1;
  const pts = cells.map((c) => {
    const r = document.querySelector(`[data-lcell="${c}"]`)?.getBoundingClientRect();
    return r ? [(r.left + r.width / 2 - box.left) / k, (r.top + r.height / 2 - box.top) / k] : null;
  });
  if (pts.some((p) => !p)) return;
  const [a, , c] = pts as number[][];
  const dx = c[0] - a[0], dy = c[1] - a[1], span = Math.hypot(dx, dy), ext = 22;
  const ux = dx / span, uy = dy / span, len = span + ext * 2;
  const still = reducedMotion();
  const dur = Math.max(240, Math.min(700, ms * 1.8));
  const root = document.createElement('div');
  root.className = 'thread';
  // The beam lives in a wrapper rotated onto the line: x runs along it, y across it.
  const wrap = document.createElement('div');
  wrap.className = 'thread-wrap';
  wrap.style.cssText = `left:${a[0] - ux * ext}px;top:${a[1] - uy * ext}px;transform:rotate(${Math.atan2(dy, dx)}rad)`;
  const part = (css: string) => { const d = document.createElement('i'); d.className = 'thread-part'; d.style.cssText = css; wrap.appendChild(d); return d; };
  const glow = part(`left:0;top:-7px;width:${len}px;height:14px;background:linear-gradient(90deg,transparent,rgba(255,217,138,.67) 55%,rgba(255,255,255,.93));filter:blur(5px)`);
  const core = part(`left:0;top:-1.5px;width:${len}px;height:3px;background:linear-gradient(90deg,transparent,#ffd98a 40%,#fff)`);
  const head = part(`left:-12px;top:-12px;width:24px;height:24px;border-radius:50% !important;background:radial-gradient(circle,#fff 0 22%,#ffd98a 38%,rgba(255,217,138,0) 72%);opacity:0`);
  root.appendChild(wrap);
  loom.appendChild(root);
  const hold = dur + 700;
  const fade = { duration: 600, delay: hold - 600, fill: 'both' as const, easing: 'ease-in' };
  // The tiles it passes brighten for a moment (a soft glow, nothing placed on them).
  const lit = cells.map((c, j) => ({ el: document.querySelector(`[data-lcell="${c}"] .tile`) as HTMLElement | null, at: (ext + (j * span) / 2) / len }));
  if (still) {
    for (const el of [glow, core]) el.animate([{ opacity: 1 }, { opacity: 0 }], fade);
  } else {
    for (const el of [glow, core]) {
      el.animate([{ clipPath: 'inset(-60px 100% -60px 0)' }, { clipPath: 'inset(-60px 0 -60px 0)' }], { duration: dur, easing: 'linear', fill: 'both' });
      el.animate([{ opacity: 1 }, { opacity: 0 }], fade);
    }
    head.animate([{ transform: 'translateX(0)', opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.92 }, { transform: `translateX(${len}px)`, opacity: 0 }], { duration: dur, easing: 'linear', fill: 'both' });
    for (const { el, at } of lit) el?.animate([{ filter: 'brightness(1)', boxShadow: '0 0 0 rgba(255,217,138,0)' }, { filter: 'brightness(1.22)', boxShadow: '0 0 18px rgba(255,217,138,.75)', offset: 0.25 }, { filter: 'brightness(1)', boxShadow: '0 0 0 rgba(255,217,138,0)' }], { duration: 700, delay: at * dur, easing: 'ease-out' });
  }
  root.animate([{ opacity: 1 }, { opacity: 1 }], { duration: dur + 1000 }).onfinish = () => root.remove();
}

/** A name tag that pops above a Spirit Tile the first time it acts in a Tally. */
export function callout(el: Element | null, text: string, cls = '') {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const tag = document.createElement('div');
  tag.className = `callout ${cls}`;
  tag.textContent = text;
  tag.style.left = `${r.left + r.width / 2}px`;
  tag.style.top = `${r.top - 8}px`;
  document.body.appendChild(tag);
  setTimeout(() => tag.remove(), 1300);
}

/** A name tag under an element near the top of the screen (the trinket rack). */
export function calloutBelow(el: Element | null, text: string, cls = '') {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const tag = document.createElement('div');
  tag.className = `callout below ${cls}`;
  tag.textContent = text;
  tag.style.left = `${r.left + r.width / 2}px`;
  tag.style.top = `${r.bottom + 8}px`;
  document.body.appendChild(tag);
  setTimeout(() => tag.remove(), 1500);
}

/** Small coins bursting out of an element (e.g. when the debt is paid). */
export function coinBurst(el: Element | null, count = 14) {
  if (!el || reducedMotion()) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const c = document.createElement('div');
    c.className = 'coin-p';
    c.style.left = `${r.left + r.width / 2}px`;
    c.style.top = `${r.top + r.height / 2}px`;
    document.body.appendChild(c);
    const ang = Math.random() * Math.PI * 2;
    const dist = 40 + Math.random() * 90;
    const x = Math.cos(ang) * dist, y = Math.sin(ang) * dist - 40;
    c.animate(
      [{ transform: 'translate(-50%,-50%) scale(0.4)', opacity: 1 }, { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(calc(-50% + ${x * 1.2}px), calc(-50% + ${y + 120}px)) scale(0.8)`, opacity: 0 }],
      { duration: 900 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.4,1)' },
    ).onfinish = () => c.remove();
  }
}

/** Gold flying from a scoring beat into the left pan of the debt scale: n small coins that arc over and drop in as the heap grows. */
export function scaleFeed(from: Element | null, n = 1) {
  const pan = document.querySelector('.pscale .ps-pan.l img');
  if (!from || !pan || reducedMotion()) return;
  const a = from.getBoundingClientRect(), b = pan.getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height * 0.45;
  for (let i = 0; i < Math.min(3, n); i++) {
    const c = document.createElement('div');
    c.className = 'coin-p';
    c.style.width = c.style.height = '8px';
    c.style.left = `${x0}px`;
    c.style.top = `${y0}px`;
    document.body.appendChild(c);
    const dx = x1 - x0 + (Math.random() - 0.5) * 12, dy = y1 - y0;
    const up = -(24 + Math.random() * 22);
    c.animate(
      [{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: `translate(calc(-50% + ${dx * 0.5}px), calc(-50% + ${up}px)) scale(1)`, opacity: 1, offset: 0.4 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.8)`, opacity: 1, offset: 0.92 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.3)`, opacity: 0 }],
      { duration: (520 + Math.random() * 160) / (S.ui.speed || 1), delay: i * 70, easing: 'cubic-bezier(.3,.6,.5,1)', fill: 'backwards' },
    ).onfinish = () => c.remove();
  }
}

/** Stamp "PAID" over the ledger. */
export function paidStamp() {
  const ledger = document.querySelector('.ledger');
  if (!ledger) return;
  const s = document.createElement('div');
  s.className = 'paid-stamp';
  s.textContent = 'PAID';
  ledger.appendChild(s);
}

export function hitPulse(el: Element | null, cls: string) {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

/** Where a Fortune lands: tile ids it touched, or nothing (it goes to the Loom / purse). */
export interface FortuneFx { glyph: string; group: string; from: DOMRect | null; targets: { id: number; rect: DOMRect | null }[] }

/** A Fortune's glyph flies from its slot to each target tile, which flips and shimmers; untargeted ones bloom in place. */
export function fortuneCast(fx: FortuneFx) {
  const flash = (el: Element | null) => {
    if (!el) return;
    el.classList.remove('fortune-hit');
    void (el as HTMLElement).offsetWidth;
    el.classList.add('fortune-hit');
    setTimeout(() => el.classList.remove('fortune-hit'), 900);
  };
  const tileEl = (id: number) => document.querySelector(`[data-hand-tile="${id}"]`) ?? document.querySelector(`.tile[data-tip="tile:${id}"]`);
  if (reducedMotion()) { fx.targets.forEach((t) => flash(tileEl(t.id))); return; }
  const start = fx.from ?? new DOMRect(innerWidth / 2, innerHeight / 2, 0, 0);
  const sx = start.x + start.width / 2, sy = start.y + start.height / 2;
  const bloom = (x: number, y: number) => {
    const ring = document.createElement('div');
    ring.className = `fortune-ring grp-${fx.group}`;
    ring.style.left = `${x}px`;
    ring.style.top = `${y}px`;
    document.body.appendChild(ring);
    ring.animate([{ transform: 'translate(-50%,-50%) scale(0.2)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(2.4)', opacity: 0 }], { duration: 650, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => ring.remove();
  };
  const dests = fx.targets.length
    ? fx.targets.map((t) => ({ id: t.id, rect: tileEl(t.id)?.getBoundingClientRect() ?? t.rect }))
    : [{ id: -1, rect: (document.querySelector('.loom') ?? document.querySelector('.purse'))?.getBoundingClientRect() ?? null }];
  dests.forEach((d, i) => {
    const r = d.rect ?? new DOMRect(innerWidth / 2, innerHeight / 2, 0, 0);
    const tx = r.x + r.width / 2, ty = r.y + r.height / 2;
    const fly = document.createElement('div');
    fly.className = `fortune-fly grp-${fx.group}`;
    fly.textContent = `${fx.glyph}︎`;
    document.body.appendChild(fly);
    const mx = (sx + tx) / 2, my = Math.min(sy, ty) - 80;
    const a = fly.animate([
      { transform: `translate(${sx}px, ${sy}px) translate(-50%,-50%) scale(0.6) rotate(0deg)`, opacity: 0 },
      { transform: `translate(${mx}px, ${my}px) translate(-50%,-50%) scale(1.5) rotate(200deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${tx}px, ${ty}px) translate(-50%,-50%) scale(0.9) rotate(360deg)`, opacity: 1 },
    ], { duration: 520, delay: i * 90, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'backwards' });
    a.onfinish = () => {
      fly.remove();
      bloom(tx, ty);
      if (d.id >= 0) flash(tileEl(d.id));
    };
  });
}

/**
 * The Moon's ledger on the reward screen: coins stream from the paid score into the Moon, then the
 * lit part sweeps from the old phase to the new one and the newest round's dot lights up.
 * Plays once per round (keyed by the run's position).
 */
let lastLedgerKey = '';
export function playMoonLedger(key: string) {
  const box = document.querySelector<HTMLElement>('.moon-ledger');
  const clip = box?.querySelector<SVGPathElement>('.mp-clip');
  if (!box || !clip) return;
  const from = Number(box.dataset.from), to = Number(box.dataset.to);
  const finish = () => { clip.setAttribute('d', moonPath(to)); box.classList.add('lit'); };
  if (key === lastLedgerKey || reducedMotion()) { finish(); return; }
  lastLedgerKey = key;
  const moon = box.querySelector('.ml-moon');
  const src = document.querySelector('#score') ?? document.querySelector('.ledger');
  if (moon && src) {
    const a = src.getBoundingClientRect(), b = moon.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const c = document.createElement('div');
      c.className = 'coin-p';
      c.style.left = `${a.left + a.width / 2}px`;
      c.style.top = `${a.top + a.height / 2}px`;
      document.body.appendChild(c);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      const wob = (Math.random() - 0.5) * 120;
      c.animate([
        { transform: 'translate(-50%,-50%) scale(0.5)', opacity: 0 },
        { transform: `translate(calc(-50% + ${dx / 2 + wob}px), calc(-50% + ${dy / 2 - 60}px)) scale(1)`, opacity: 1, offset: 0.45 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(0.3)`, opacity: 0.2 },
      ], { duration: 700, delay: i * 45, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = () => c.remove();
    }
  }
  const t0 = performance.now() + 650, dur = 900;
  const step = (now: number) => {
    const k = Math.min(1, Math.max(0, (now - t0) / dur));
    const e = 1 - Math.pow(1 - k, 3);
    clip.setAttribute('d', moonPath(from + (to - from) * e));
    if (k === 0) box.classList.add('filling');
    if (k < 1) requestAnimationFrame(step);
    else finish();
  };
  requestAnimationFrame(step);
}

// ---- Signature Tally effects -------------------------------------------------------------------------------
// Spirit Tiles, Trinkets, seals, editions, repeats, money, glass and ×Mult each get their own layered animation
// so they read apart from a plain tile's hop: light behind, the tile (squash, stretch, wobble), shaped pixel
// sprites in front, rings, comets that carry a bonus to its plate, and a screen tint on top. Everything is a
// short-lived fixed-position element animated with the Web Animations API (no per-frame JS), and reduced
// motion swaps all of it for a gold outline blink. `q` is the pacing scale from main.ts: 1 for the first
// special beats of a Tally, 0.6 once it is long, 0 to skip.

const RARITY_COL: Record<string, string> = { common: '#9fb0cc', uncommon: '#47d6b0', rare: '#ffc24a', legendary: '#ff8fd0' };
const SHAPES: Record<string, string> = {
  star: 'M3 0h1v2h1v1h2v1h-2v1h-1v2h-1v-2h-1v-1h-2v-1h2v-1h1z',
  dia: 'M3 0h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-1h1v-1h1v-1h1z',
  mote: 'M2 2h3v3h-3z',
  coin: 'M2 0h3v1h1v1h1v3h-1v1h-1v1h-3v-1h-1v-1h-1v-3h1v-1h1z',
  shard: 'M0 6l3-6l1 3l3 1z',
  ember: 'M3 0h1v2h1v1h1v2h-1v1h-3v-1h-1v-2h1v-1h1z',
  cross: 'M3 0h1v3h3v1h-3v3h-1v-3h-3v-1h3z',
  arrow: 'M3 0h1v1h1v1h1v1h-2v3h-1v-3h-2v-1h1v-1h1z',
};
const EASE = 'cubic-bezier(.22,.8,.25,1)';
/** Effects are drawn for a ~44px tile; scale distances up for the bigger tiles the game draws. */
const scaleFor = (w: number) => Math.max(1, Math.min(2.6, w / 44));
const geo = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top }; };
const NS = 'http://www.w3.org/2000/svg';

function put(el: HTMLElement | SVGElement, frames: Keyframe[], dur: number, delay: number, easing = EASE) {
  document.body.appendChild(el);
  el.animate(frames, { duration: dur, delay, easing, fill: 'both' }).onfinish = () => el.remove();
}
function box(css: string, z = 79) {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed;pointer-events:none;z-index:${z};opacity:0;${css}`;
  return d;
}
function sprite(shape: string, x: number, y: number, size: number, color: string, dx: number, dy: number, rot: number, delay: number, dur: number, kind: 'fly' | 'rise' | 'fall' = 'fly') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 7 7');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.style.cssText = `position:fixed;pointer-events:none;z-index:80;opacity:0;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', SHAPES[shape]);
  p.setAttribute('fill', color);
  p.setAttribute('stroke', '#06040e');
  p.setAttribute('stroke-width', '.55');
  p.setAttribute('paint-order', 'stroke');
  svg.appendChild(p);
  const T = (f: number, sc: number) => `translate(${dx * f}px,${dy * f}px) scale(${sc}) rotate(${rot * f}deg)`;
  if (kind === 'fall') put(svg, [{ transform: T(0, 1), opacity: 1 }, { transform: `translate(${dx * 0.5}px,${dy * 0.12}px) scale(1) rotate(${rot * 0.3}deg)`, opacity: 1, offset: 0.3 }, { transform: T(1, 1), opacity: 0 }], dur, delay, 'ease-in');
  else put(svg, [{ transform: T(0, 0.2), opacity: 0 }, { transform: T(kind === 'rise' ? 0.2 : 0.3, 1.1), opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.65 }, { transform: T(1, kind === 'rise' ? 0.6 : 0.25), opacity: 0 }], dur, delay);
}
/** A sprite on a high parabolic arc (coins, comet heads). */
function arcSprite(shape: string, x: number, y: number, size: number, color: string, tx: number, ty: number, ay: number, rot: number, delay: number, dur: number) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 7 7');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.style.cssText = `position:fixed;pointer-events:none;z-index:80;opacity:0;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('d', SHAPES[shape]);
  p.setAttribute('fill', color);
  p.setAttribute('stroke', '#06040e');
  p.setAttribute('stroke-width', '.55');
  p.setAttribute('paint-order', 'stroke');
  svg.appendChild(p);
  const T = (f: number, lift: number, sc: number) => `translate(${tx * f}px,${ty * f + ay * lift}px) scale(${sc}) rotate(${rot * f}deg)`;
  put(svg, [{ transform: T(0, 0, 0.6), opacity: 0 }, { transform: T(0.35, 1, 1.1), opacity: 1, offset: 0.35 }, { transform: T(0.75, 0.35, 1), opacity: 1, offset: 0.7 }, { transform: T(1, 0, 0.5), opacity: 0 }], dur, delay, 'ease-in-out');
}
function comet(shape: string, x: number, y: number, x2: number, y2: number, color: string, ay: number, delay: number, n: number, size: number, dur = 700) {
  for (let i = 0; i < n; i++) arcSprite(shape, x, y, Math.max(5, size - i * 1.6), color, x2 - x, y2 - y, ay, 120, delay + i * 38, dur);
}
function glowAt(x: number, y: number, size: number, color: string, op: number, delay: number, dur: number, z = 78) {
  const d = box(`left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50% !important;background:radial-gradient(circle,${color} 0%,${color}88 28%,transparent 68%)`, z);
  put(d, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: op, offset: 0.25 }, { transform: 'scale(1.5)', opacity: 0 }], dur, delay);
}
function raysAt(x: number, y: number, size: number, color: string, op: number, delay: number, dur: number) {
  const d = box(`left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50% !important;background:repeating-conic-gradient(from 0deg,${color} 0deg 9deg,transparent 9deg 30deg);-webkit-mask-image:radial-gradient(circle,#000 18%,transparent 70%);mask-image:radial-gradient(circle,#000 18%,transparent 70%)`, 77);
  put(d, [{ transform: 'rotate(0) scale(.4)', opacity: 0 }, { opacity: op, offset: 0.2 }, { opacity: op * 0.6, offset: 0.7 }, { transform: 'rotate(70deg) scale(1.15)', opacity: 0 }], dur, delay, 'linear');
}
function ringAt(x: number, y: number, size: number, color: string, delay = 0, w = 3, dur = 620) {
  const d = box(`left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;box-sizing:border-box;border:${w}px solid ${color};border-radius:50% !important;box-shadow:0 0 10px ${color}`, 81);
  put(d, [{ transform: 'scale(.4)', opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: 'scale(2.6)', opacity: 0 }], dur, delay);
}
function screenFx(color: string, op: number, delay: number, dur: number, vignette = false) {
  const d = box(`inset:0;background:${vignette ? `radial-gradient(circle at 50% 50%,transparent 40%,${color} 100%)` : color}`, 75);
  put(d, [{ opacity: 0 }, { opacity: op, offset: vignette ? 0.18 : 0.12 }, { opacity: 0 }], dur, delay, 'ease-out');
}
function burst(x: number, y: number, n: number, rad: number, shapes: string[], cols: string[], delay: number, size: number, kind: 'fly' | 'rise' | 'fall', dur = 800) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4, rr = rad * (i % 2 ? 1 : 0.7);
    sprite(shapes[i % shapes.length], x, y, size * (i % 3 === 0 ? 1.4 : 1), cols[i % cols.length], Math.round(Math.cos(a) * rr), Math.round(Math.sin(a) * rr) + (kind === 'rise' ? -12 : 0), (i % 2 ? 1 : -1) * (40 + i * 11), delay + (i % 4) * 25, dur, kind);
  }
}
/** The tile (or whatever is passed) squashes, stretches and wobbles. */
function wobble(el: Element | null, delay = 0, dur = 800) {
  if (!el) return;
  (el as HTMLElement).animate([{ transform: 'scale(1) rotate(0)' }, { transform: 'scale(1.3) rotate(-7deg)', offset: 0.14 }, { transform: 'scale(1.12) rotate(5deg)', offset: 0.3 }, { transform: 'scale(1.2) rotate(-3deg)', offset: 0.46 }, { transform: 'scale(1.05) rotate(2deg)', offset: 0.62 }, { transform: 'scale(1) rotate(0)' }], { duration: dur, delay, easing: EASE });
}
/** A plate (Chips, Mult, purse) squashes and glows when its number changes. */
function plateJuice(el: Element | null, color: string, delay: number) {
  if (!el || reducedMotion()) return;
  (el as HTMLElement).animate([{ transform: 'scale(1,1)', textShadow: `0 0 0 ${color}` }, { transform: 'scale(1.2,.84)', textShadow: `0 0 14px ${color}`, offset: 0.2 }, { transform: 'scale(.92,1.12)', offset: 0.4 }, { transform: 'scale(1.04,.97)', offset: 0.65 }, { transform: 'scale(1,1)', textShadow: `0 0 0 ${color}` }], { duration: 520, delay, easing: EASE });
}
const tileOf = (el: Element | null) => (el?.querySelector('.tile') ?? el) as HTMLElement | null;

/** Reduced motion: the source just blinks a gold outline. */
export function fxBlink(el: Element | null) {
  if (!el) return;
  (el as HTMLElement).animate([{ outline: '3px solid #ffd98a', outlineOffset: '2px' }, { outline: '3px solid #ffd98a', outlineOffset: '2px', offset: 0.25 }, { outline: '3px solid transparent', outlineOffset: '2px', offset: 0.26 }, { outline: '3px solid #ffd98a', outlineOffset: '2px', offset: 0.5 }, { outline: '3px solid transparent', outlineOffset: '2px', offset: 0.51 }], { duration: 700, easing: 'steps(1)' });
}

/** A Spirit Tile acts: a pillar of light and turning rays, the tile dips, leaps and hovers, stars and motes rise in its rarity colour, a comet carries the bonus to Chips. */
export function spiritFx(el: Element | null, rarity: string, q: number, chipsEl?: Element | null) {
  if (!el || q <= 0) return;
  if (reducedMotion()) { fxBlink(el); return; }
  const { x, y, w } = geo(el), sc = scaleFor(w);
  const col = RARITY_COL[rarity] ?? RARITY_COL.common;
  const R = ({ common: { n: 6, r: 44, ray: 70 }, uncommon: { n: 10, r: 56, ray: 90 }, rare: { n: 14, r: 68, ray: 110 }, legendary: { n: 20, r: 84, ray: 140 } } as Record<string, { n: number; r: number; ray: number }>)[rarity] ?? { n: 6, r: 44, ray: 70 };
  tileOf(el)?.animate([{ transform: 'translateY(0) scale(1,1) rotate(0)' }, { transform: `translateY(${3 * sc}px) scale(1.1,.88)`, offset: 0.1 }, { transform: `translateY(${-18 * sc}px) scale(.94,1.1) rotate(-5deg)`, offset: 0.26 }, { transform: `translateY(${-16 * sc}px) rotate(3deg)`, offset: 0.44 }, { transform: `translateY(${-18 * sc}px) rotate(-2deg)`, offset: 0.62 }, { transform: 'translateY(0) scale(1.06,.94)', offset: 0.82 }, { transform: 'translateY(0) scale(1,1) rotate(0)' }], { duration: 1200 * q + 300, easing: EASE });
  raysAt(x, y, R.ray * sc, col, 0.55, 80, 1300);
  glowAt(x, y, R.ray * 1.3 * sc, col, 0.7, 60, 1100);
  const pillar = box(`left:${x - 20 * sc}px;top:${y - 60 * sc}px;width:${40 * sc}px;height:${120 * sc}px;background:linear-gradient(to top,${col}cc,${col}00);transform-origin:50% 100%`, 77);
  put(pillar, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 0.8, offset: 0.2 }, { transform: 'scaleY(1.2)', opacity: 0 }], 1000, 100);
  ringAt(x, y, 44 * sc, col, 150);
  if (rarity === 'legendary') { ringAt(x, y, 44 * sc, '#fff0b0', 300, 2); screenFx(col + '55', 0.8, 120, 900, true); }
  const n = Math.max(4, Math.round(R.n * q));
  burst(x, y + 10 * sc, n, R.r * sc, ['star', 'mote', 'dia'], [col, '#fff6d0', col], 180, 8 * Math.round(sc), 'rise', 1000);
  if (rarity === 'rare' || rarity === 'legendary') burst(x, y, Math.round(n / 2), R.r * 1.3 * sc, ['cross'], ['#fff6d0'], 320, 7 * Math.round(sc), 'fly', 700);
  if (chipsEl) { const b = geo(chipsEl); comet('star', x, y, b.x, b.y, col, -50, 560, 5, 9 * sc, 600); plateJuice(chipsEl, '#4cc7a0', 640); }
}

/** A Trinket fires: its rack slot jolts with a violet halo and a star, a comet with a trail arcs to the plate it changes, which squashes and sparks. */
export function trinketFx(from: Element | null, to: Element | null, q: number) {
  if (!from || q <= 0) return;
  if (reducedMotion()) { fxBlink(from); return; }
  const a = geo(from);
  (from as HTMLElement).animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-5px) scale(1.12)', offset: 0.2 }, { transform: 'translateY(1px) scale(.97)', offset: 0.45 }, { transform: 'translateY(0) scale(1)' }], { duration: 700, easing: EASE });
  glowAt(a.x, a.y, 64, '#c98cf2', 0.9, 0, 800);
  sprite('star', a.x, a.y, 16, '#e4c4ff', 0, -4, 90, 40, 700, 'rise');
  if (!to) return;
  const b = geo(to);
  const n = Math.max(3, Math.round(7 * q));
  comet('dia', a.x, a.y, b.x, b.y, '#c98cf2', 46, 120, n, 12);
  comet('mote', a.x, a.y, b.x, b.y, '#e4c4ff', 30, 140, Math.max(2, Math.round(4 * q)), 7);
  ringAt(b.x, b.y, Math.max(44, b.h), '#c98cf2', 820, 3);
  burst(b.x, b.y, 7, 36, ['star', 'mote'], ['#c98cf2', '#e4c4ff'], 820, 7, 'fly', 600);
  plateJuice(to, '#c98cf2', 820);
}

/** A moon that crosses the tile in totality: starts half over it, slides across, the stage dims, a diamond-ring flare marks the middle. */
function eclipseFx(el: Element) {
  const { l, t, w, h, x, y } = geo(tileOf(el) ?? el), sc = scaleFor(w);
  const clip = document.createElement('div');
  clip.style.cssText = `position:fixed;pointer-events:none;z-index:78;overflow:hidden;left:${l}px;top:${t}px;width:${w}px;height:${h}px`;
  const D = Math.max(w, h) * 1.9;
  const disc = document.createElement('div');
  disc.style.cssText = `position:absolute;left:${w / 2 - D / 2}px;top:${h / 2 - D / 2}px;width:${D}px;height:${D}px;border-radius:50% !important;background:radial-gradient(circle,#05020c 0,#05020c 78%,rgba(5,2,12,.85) 90%,rgba(5,2,12,0) 100%);box-shadow:0 0 ${5 * sc}px ${2 * sc}px rgba(255,230,160,.95),0 0 ${16 * sc}px ${6 * sc}px rgba(190,140,255,.55)`;
  clip.appendChild(disc);
  const u = w / 44;
  disc.animate([{ transform: `translateX(${-42 * u}px)` }, { transform: `translateX(${-42 * u}px)`, offset: 0.1 }, { transform: `translateX(${-14 * u}px)`, offset: 0.36 }, { transform: `translateX(${-5 * u}px)`, offset: 0.46 }, { transform: `translateX(${5 * u}px)`, offset: 0.54 }, { transform: `translateX(${14 * u}px)`, offset: 0.64 }, { transform: `translateX(${76 * u}px)` }], { duration: 1200, easing: 'linear', fill: 'both' });
  document.body.appendChild(clip);
  setTimeout(() => clip.remove(), 1400);
  screenFx('rgba(4,2,14,.7)', 1, 330, 700, true);
  glowAt(x, y, 120 * sc, '#ffdc8c', 0.9, 440, 700);
  ringAt(x, y, 52 * sc, '#ffe8a8', 520, 2, 800); ringAt(x, y, 70 * sc, '#b48cff', 560, 2, 900);
  sprite('star', x, y, 30 * sc, '#fff6d0', 0, 0, 90, 480, 700); sprite('cross', x, y, 18 * sc, '#ffffff', 0, 0, 45, 500, 600);
  wobble(tileOf(el), 1000, 700);
}

/** Editions: Gilt and Moonlit flare and send a star comet / ripple, Lacquered pours red lacquer with drips and embers to Mult, Eclipse crosses the tile as a moon. */
export function editionFx(el: Element | null, edition: string, q: number, multEl?: Element | null, chipsEl?: Element | null) {
  if (!el || q <= 0) return;
  if (reducedMotion()) { fxBlink(el); return; }
  if (edition === 'eclipse') { eclipseFx(el); return; }
  const { l, t, w, h, x, y } = geo(tileOf(el) ?? el), sc = scaleFor(w);
  const col = ({ gilt: '#ffd24a', lacquer: '#ff4a32', moonlit: '#bcd8ff' } as Record<string, string>)[edition] ?? '#ffd24a';
  glowAt(x, y, 100 * sc, col, 0.75, 100, 900);
  wobble(tileOf(el), 120, 800);
  sprite('cross', l, t, 14 * sc, '#fff', -4, -4, 45, 300, 700);
  if (edition === 'lacquer') {
    const clip = document.createElement('div');
    clip.style.cssText = `position:fixed;pointer-events:none;z-index:78;overflow:hidden;left:${l + 4}px;top:${t + 4}px;width:${w - 8}px;height:${h - 8}px`;
    const coat = document.createElement('div');
    coat.style.cssText = 'position:absolute;left:0;right:0;top:0;height:0;background:#a8281a;box-shadow:inset 0 -4px 0 #6e1a10,inset 4px 0 0 #c9402a';
    coat.animate([{ height: '0px', opacity: 1 }, { height: `${(h - 8) * 0.25}px`, offset: 0.25 }, { height: `${(h - 8) * 0.55}px`, offset: 0.5 }, { height: `${h - 8}px`, offset: 0.75 }, { height: `${h - 8}px`, opacity: 0 }], { duration: 900, delay: 300, easing: 'steps(4)', fill: 'both' });
    const gloss = document.createElement('i');
    gloss.style.cssText = 'position:absolute;top:-6px;bottom:-6px;left:0;width:6px;background:#fff;opacity:.8';
    gloss.animate([{ transform: 'translateX(-14px)' }, { transform: `translateX(${w}px)` }], { duration: 500, delay: 800, easing: 'steps(5)', fill: 'both' });
    clip.append(coat, gloss);
    document.body.appendChild(clip);
    setTimeout(() => clip.remove(), 1800);
    for (let i = 0; i < 4; i++) sprite('ember', l + 6 * sc + i * 10 * sc, t + h, 8 * Math.round(sc), '#c4301c', 0, 30 * sc + i * 6, 0, 540 + i * 60, 800, 'fall');
    if (multEl) { const m = geo(multEl); for (let i = 0; i < 6; i++) arcSprite('ember', x, y, 9 * Math.round(sc), i % 2 ? '#ff7a4a' : '#ffb347', m.x - x, m.y - y, -40, 0, 540 + i * 50, 700); ringAt(m.x, m.y, 52, '#ff4a32', 680, 3); plateJuice(multEl, '#ff4a32', 680); }
  } else {
    burst(x, y, Math.round(12 * q), 52 * sc, ['star', 'cross', 'mote'], [col, '#ffffff'], 300, 8 * Math.round(sc), 'fly', 800);
    if (edition === 'gilt' && chipsEl) { const b = geo(chipsEl); comet('star', x, y, b.x, b.y, col, -50, 520, 6, 10 * sc, 700); ringAt(b.x, b.y, 52, col, 680, 3); plateJuice(chipsEl, '#ffd24a', 680); }
    if (edition === 'moonlit') { ringAt(x, y, 40 * sc, col, 300, 3); screenFx('rgba(150,190,255,.25)', 0.9, 300, 700, true); if (multEl) { const m = geo(multEl); ringAt(m.x, m.y, 52, col, 700, 3); plateJuice(multEl, '#bcd8ff', 700); } }
  }
}

/** Coins spinning up in a high arc to the purse, with a sparkle chasing each. */
export function coinsFx(el: Element | null, count: number, delay = 200) {
  const purse = document.getElementById('gold');
  if (!el || !purse || reducedMotion()) return;
  const a = geo(el), b = geo(purse), sc = scaleFor(a.w);
  for (let i = 0; i < count; i++) {
    arcSprite('coin', a.x, a.y, 13 * Math.round(sc), '#ffd34a', b.x - a.x + (i - (count - 1) / 2) * 3, b.y - a.y, -90 * sc, 420, delay + i * 90, 850);
    arcSprite('star', a.x, a.y, 7 * Math.round(sc), '#fff6d0', b.x - a.x, b.y - a.y, -80 * sc, 90, delay + 30 + i * 90, 760);
  }
  const end = delay + 650 + count * 90;
  ringAt(b.x, b.y, 48, '#ffd34a', end, 3);
  burst(b.x, b.y, 6, 30, ['star', 'mote'], ['#ffd34a', '#fff6d0'], end, 7, 'fly', 600);
  plateJuice(purse, '#ffd98a', end);
}

/** Money: a bold band of molten gold swipes across the tile, a star glint flares off the corner, then the coins fly to the purse. */
export function goldSwipeFx(el: Element | null, q: number) {
  if (!el || q <= 0) return;
  if (reducedMotion()) { fxBlink(el); return; }
  const { l, t, w, h, x, y } = geo(tileOf(el) ?? el), sc = scaleFor(w);
  const clip = document.createElement('div');
  clip.style.cssText = `position:fixed;pointer-events:none;z-index:78;overflow:hidden;left:${l + 2}px;top:${t + 2}px;width:${w - 4}px;height:${h - 4}px`;
  const band = document.createElement('div');
  band.style.cssText = 'position:absolute;left:-10%;width:120%;top:0;bottom:0;background:linear-gradient(105deg,transparent 14%,rgba(214,140,0,.95) 30%,#ffe27a 43%,#ffffff 50%,#ffe27a 57%,rgba(214,140,0,.95) 70%,transparent 86%)';
  band.animate([{ transform: `translateX(${-1.4 * w}px)` }, { transform: `translateX(${1.4 * w}px)` }], { duration: 650, delay: 80, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'both' });
  const tint = document.createElement('div');
  tint.style.cssText = 'position:absolute;inset:0;background:linear-gradient(135deg,rgba(240,170,20,.8),rgba(255,200,60,.55));opacity:0';
  tint.animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.3 }, { opacity: 0.5, offset: 0.6 }, { opacity: 0 }], { duration: 1000, delay: 140, easing: 'ease-out', fill: 'both' });
  clip.append(tint, band);
  document.body.appendChild(clip);
  setTimeout(() => clip.remove(), 1400);
  glowAt(x, y, 100 * sc, '#ffd34a', 0.7, 100, 800);
  const cx = l + w - 4 * sc, cy = t + 6 * sc;
  sprite('star', cx, cy, 28 * sc, '#fff6d0', 0, 0, 90, 620, 700); sprite('cross', cx, cy, 18 * sc, '#ffffff', 0, 0, 45, 660, 600);
  ringAt(cx, cy, 24 * sc, '#fff0a0', 640, 2, 600);
  coinsFx(el, Math.round(5 * (q >= 1 ? 1 : 0.6)), 740);
}

/** A seal triggers: a big copy of the seal slams onto the tile, the tile squashes, rings and a flash in the seal colour burst out. */
export function sealFx(el: Element | null, seal: string, q: number) {
  if (!el || q <= 0) return;
  if (reducedMotion()) { fxBlink(el); return; }
  const { x, y, w } = geo(el), sc = scaleFor(w);
  const col = ({ vermilion: '#ff5a3c', gold: '#ffc24a', jade: '#3fe0a8', indigo: '#7a80ff' } as Record<string, string>)[seal] ?? '#ff5a3c';
  const PATH: Record<string, string> = { vermilion: 'M1 0h3v1h1v3h-1v1h-3v-1h-1v-3h1z', gold: 'M1 0h3v1h1v3h-1v1h-3v-1h-1v-3h1zM2 1h1v1h1v1h-1v1h-1v-1h-1v-1h1z', jade: 'M0 0h5v5h-5z', indigo: 'M2 0h1v1h1v1h1v1h1v1h-5v-1h1v-1h1v-1h-1z' };
  const size = 48 * sc;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 5 5');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.style.cssText = `position:fixed;pointer-events:none;z-index:82;opacity:0;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px`;
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('fill-rule', 'evenodd'); p.setAttribute('d', PATH[seal] ?? PATH.vermilion); p.setAttribute('fill', col); p.setAttribute('stroke', '#06040e'); p.setAttribute('stroke-width', '.3');
  svg.appendChild(p);
  put(svg, [{ transform: 'scale(3.4) rotate(-22deg)', opacity: 0 }, { transform: 'scale(.8) rotate(4deg)', opacity: 1, offset: 0.28 }, { transform: 'scale(1.14) rotate(-2deg)', offset: 0.42 }, { transform: 'scale(1) rotate(0)', offset: 0.58 }, { opacity: 1, transform: 'scale(1)', offset: 0.86 }, { transform: 'scale(1.08)', opacity: 0 }], 900, 0);
  (tileOf(el))?.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.08,.84) translateY(3px)', offset: 0.22 }, { transform: 'scale(.95,1.08)', offset: 0.45 }, { transform: 'scale(1.02,.99)', offset: 0.7 }, { transform: 'scale(1,1)' }], { duration: 700, delay: 250, easing: EASE });
  glowAt(x, y, 130 * sc, col, 0.95, 260, 800);
  screenFx(col + '40', 1, 250, 700, true); screenFx('#ffffff', 0.35, 262, 240);
  ringAt(x, y, 46 * sc, col, 270, 5, 650); ringAt(x, y, 46 * sc, '#fff6d0', 330, 2, 700); ringAt(x, y, 46 * sc, col, 400, 3, 750);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, rr = (50 + (i % 3) * 10) * sc; sprite(i % 2 ? 'mote' : 'dia', x, y, (i % 2 ? 7 : 10) * Math.round(sc), i % 2 ? col : '#fff6d0', Math.round(Math.cos(a) * rr), Math.round(Math.sin(a) * rr), 90 + i * 20, 270 + (i % 3) * 20, 650); }
  burst(x, y, 8, 34 * sc, ['star', 'cross'], ['#fff6d0', col], 300, 9 * Math.round(sc), 'fall', 800);
  if (seal === 'gold') coinsFx(el, 4, 560);
}

/** The same tile scoring again: two translucent echoes fan out left and right. */
export function ghostFx(el: Element | null) {
  if (!el || reducedMotion()) return;
  const { l, t, w, h } = geo(tileOf(el) ?? el);
  for (const dir of [-1, 1]) {
    const g = box(`left:${l + 4}px;top:${t + 4}px;width:${w - 8}px;height:${h - 8}px;background:#f6eedc;box-shadow:0 0 0 2px #06040e`, 77);
    put(g, [{ transform: 'translate(0,0) rotate(0)', opacity: 0 }, { transform: `translate(${dir * 14 * scaleFor(w)}px,${-4 * scaleFor(w)}px) rotate(${dir * 8}deg)`, opacity: 0.55, offset: 0.25 }, { transform: `translate(${dir * 26 * scaleFor(w)}px,${-8 * scaleFor(w)}px) rotate(${dir * 14}deg)`, opacity: 0 }], 700, 0);
  }
  const { x, y } = geo(el);
  glowAt(x, y, 90 * scaleFor(w), '#4cc7a0', 0.6, 0, 800);
  ringAt(x, y, 44 * scaleFor(w), '#4cc7a0', 20, 3);
}

/** A glass tile shatters: its own face is cut into eighteen faceted pieces that fly outward and fall, with loose shards, glints, a flash and a ring. */
export function glassFx(el: Element | null) {
  if (!el || reducedMotion()) return;
  const tile = tileOf(el);
  const { l, t, w, h, x, y } = tile ? geo(tile) : geo(el), sc = scaleFor(w);
  screenFx('rgba(190,235,250,.5)', 1, 0, 500); screenFx('#ffffff', 0.4, 20, 200);
  glowAt(x, y, 130 * sc, '#bfe6f2', 0.9, 0, 800); ringAt(x, y, 46 * sc, '#ffffff', 20, 3, 600); ringAt(x, y, 46 * sc, '#bfe6f2', 80, 3, 700);
  if (tile) {
    const gx = [0, 0.34, 0.68, 1], gy = [0, 0.33, 0.66, 1], jit = [[0, 0], [0.07, -0.04], [-0.07, 0.04], [0, 0]];
    const GP = gy.map((yy, j) => gx.map((xx, i) => (i === 0 || i === 3 || j === 0 || j === 3 ? [xx, yy] : [xx + jit[i][0] * (j % 2 ? 1 : -1), yy + jit[j][1] * (i % 2 ? 1 : -1)])));
    const tris: number[][][] = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const a = GP[j][i], b = GP[j][i + 1], c = GP[j + 1][i + 1], d = GP[j + 1][i]; if ((i + j) % 2) { tris.push([a, b, c], [a, c, d]); } else { tris.push([a, b, d], [b, c, d]); } }
    tris.forEach((pts, i) => {
      const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
      const dist = Math.hypot(cx - 0.5, cy - 0.5);
      const dx = Math.round((cx - 0.5) * w * 2.8 + ((i * 7) % 9 - 4)), dy = Math.round((cy - 0.5) * h * 1.6 + 44 * sc + (i % 4) * 16), rot = (i % 2 ? 1 : -1) * (40 + ((i * 37) % 90));
      const wrap = document.createElement('div');
      wrap.style.cssText = `position:fixed;pointer-events:none;z-index:80;left:${l}px;top:${t}px;width:${w}px;height:${h}px;clip-path:polygon(${pts.map((p) => `${p[0] * w}px ${p[1] * h}px`).join(',')});transform-origin:${cx * w}px ${cy * h}px;opacity:0`;
      const copy = tile.cloneNode(true) as HTMLElement;
      copy.style.cssText += ';position:absolute;inset:0;margin:0;transform:none;animation:none;pointer-events:none;width:100%;height:100%';
      const facet = document.createElement('div');
      facet.style.cssText = `position:absolute;inset:0;background:linear-gradient(${(i * 53) % 360}deg,rgba(255,255,255,${0.18 + (i % 3) * 0.1}),rgba(255,255,255,0) 62%)`;
      wrap.append(copy, facet);
      put(wrap, [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * 0.5}px,${dy * 0.12}px) rotate(${rot * 0.3}deg)`, opacity: 1, offset: 0.3 }, { transform: `translate(${dx}px,${dy}px) rotate(${rot}deg)`, opacity: 0 }], 1100, Math.round(dist * 160), 'ease-in');
    });
    tile.style.visibility = 'hidden';
  }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + (i % 5) * 0.2, rr = (18 + (i % 5) * 12) * sc; sprite('shard', x + Math.cos(a) * 6, y + Math.sin(a) * 6, (5 + (i % 4) * 3) * Math.round(sc), i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#bfe6f2' : '#7ec8e0', Math.round(Math.cos(a) * rr * 1.6), Math.round(Math.sin(a) * rr) + (30 + (i % 4) * 14) * sc, 160 + i * 31, 20 + (i % 4) * 15, 950, 'fall'); }
  for (let i = 0; i < 10; i++) sprite('cross', x + (i - 5) * 6 * sc, y + (((i * 7) % 20) - 10) * sc, 6 * Math.round(sc), '#ffffff', 0, 0, 90, 40 + i * 40, 500);
}

/** ×Mult: the biggest beat. White flash and red vignette, rings and a glow from the Mult plate, flames along its top, embers rising, the plate slams. */
export function xmultFx(multEl: Element | null) {
  if (!multEl || reducedMotion()) return;
  const { l, t, w, h, x, y } = geo(multEl);
  screenFx('#ffffff', 0.5, 0, 300); screenFx('rgba(255,60,30,.55)', 1, 20, 900, true);
  glowAt(x, y, 150, '#ff4a32', 0.9, 20, 900, 82);
  ringAt(x, y, Math.max(56, h * 1.4), '#ff4a32', 20, 4, 700); ringAt(x, y, Math.max(56, h * 1.4), '#ffd98a', 100, 2, 800);
  burst(x, y, 14, 70, ['ember', 'star', 'mote'], ['#ff6a3c', '#ffb347', '#fff0b0'], 40, 8, 'rise', 900);
  for (let i = 0; i < 5; i++) {
    const fx = l + (w * (i + 0.5)) / 5, fh = [26, 32, 38, 32, 26][i];
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 7 9'); svg.setAttribute('shape-rendering', 'crispEdges');
    svg.style.cssText = `position:fixed;pointer-events:none;z-index:82;opacity:0;left:${fx - 11}px;top:${t - fh + 6}px;width:22px;height:${fh}px;transform-origin:50% 100%`;
    svg.innerHTML = '<path d="M3 0h1v2h1v2h1v3h-1v1h-3v-1h-1v-3h1v-2h1z" fill="#e5533a" stroke="#06040e" stroke-width=".4"/><path d="M3 3h1v1h1v2h-1v1h-1v-1h-1v-2h1z" fill="#ffb347"/>';
    document.body.appendChild(svg);
    svg.animate([{ opacity: 0, transform: 'scaleY(.4)' }, { opacity: 1, transform: 'scaleY(1.1)', offset: 0.12 }, { transform: 'scaleY(.9)', offset: 0.3 }, { transform: 'scaleY(1.15)', offset: 0.5 }, { transform: 'scaleY(.95)', offset: 0.7 }, { opacity: 0, transform: 'scaleY(.6)' }], { duration: 1000, delay: 40 + i * 40, easing: 'ease-in-out', fill: 'both' }).onfinish = () => svg.remove();
  }
  plateJuice(multEl, '#ff4a32', 0);
}

// ---------------------------------------------------------------- Transform and Wild

const SUIT_COL: Record<string, string> = { coin: '#e0a838', moon: '#8fb0ff', knot: '#ff7a63' };
const SUIT_PATH: Record<string, string> = {
  coin: 'M2 0h3v1h1v1h1v3h-1v1h-1v1h-3v-1h-1v-1h-1v-3h1v-1h1zM3 3h1v1h-1z',
  moon: 'M3 0h2v1h-1v1h-1v3h1v1h1v1h-2v-1h-1v-1h-1v-3h1v-1h1z',
  knot: 'M1 0h2v1h1v1h1v-1h1v2h-1v1h1v2h-2v-1h-1v-1h-1v1h-1v1h-1v-2h1v-1h-1v-2h1z',
};
const TRANSFORM_COL: Record<string, string> = { moon: '#8fb0ff', coin: '#e0a838', knot: '#ff7a63', inked: '#8a7cff', ember: '#ff7a3c', gilded: '#ffc24a', glass: '#9fdcff', vermilion: '#ff5a3c', gold: '#ffc24a', jade: '#3fe0a8', indigo: '#7a80ff' };

function suitSvg(suit: string, size: number) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 7 7');
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.style.cssText = `display:block;width:${size}px;height:${size}px;flex:none`;
  const p = document.createElementNS(NS, 'path');
  p.setAttribute('fill-rule', 'evenodd'); p.setAttribute('d', SUIT_PATH[suit]); p.setAttribute('fill', SUIT_COL[suit]); p.setAttribute('stroke', '#06040e'); p.setAttribute('stroke-width', '.35'); p.setAttribute('paint-order', 'stroke');
  svg.appendChild(p);
  return svg;
}

/** A Wild tile counting as a suit: a little slot reel above it spins through the suits and locks on the one it became. */
export function wildFx(el: Element | null, suit: string, q: number) {
  if (!el || q <= 0 || !SUIT_PATH[suit]) return;
  if (reducedMotion()) { fxBlink(el); return; }
  const { x, t, w } = geo(el), sc = scaleFor(w);
  const size = Math.round(30 * sc), n = 11, order = ['coin', 'moon', 'knot'];
  const startAt = (order.indexOf(suit) + 3 - ((n - 1) % 3)) % 3;
  const win = box(`left:${x - size / 2 - 5}px;top:${t - size - 12 * sc}px;width:${size + 10}px;height:${size + 10}px;box-sizing:border-box;padding:5px;overflow:hidden;background:#120d24;border:3px solid #ffd98a;box-shadow:0 0 14px #ffd98a99, 0 3px 0 #06040e`, 83);
  const strip = document.createElement('div');
  strip.style.cssText = 'display:flex;flex-direction:column';
  for (let i = 0; i < n; i++) strip.appendChild(suitSvg(order[(startAt + i) % 3], size));
  const clip = document.createElement('div');
  clip.style.cssText = `width:${size}px;height:${size}px;overflow:hidden`;
  clip.appendChild(strip);
  win.appendChild(clip);
  put(win, [{ transform: 'translateY(8px) scale(.6)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.12 }, { transform: 'translateY(0) scale(1)', opacity: 1, offset: 0.8 }, { transform: 'translateY(0) scale(1.18)', opacity: 1, offset: 0.86 }, { transform: 'translateY(-4px) scale(1)', opacity: 1, offset: 0.92 }, { transform: 'translateY(-6px) scale(1)', opacity: 0 }], 1100, 0, 'linear');
  strip.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${(n - 1) * size}px)` }], { duration: 760, delay: 80, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
  const col = SUIT_COL[suit], lockX = x, lockY = t - size / 2 - 12 * sc;
  glowAt(x, t + geo(el).h / 2, 100 * sc, col, 0.8, 840, 520);
  ringAt(lockX, lockY, 34 * sc, col, 850, 3, 560);
  burst(lockX, lockY, 8, 26 * sc, ['mote', 'dia'], ['#fff6d0', col], 850, 7 * Math.round(sc), 'fly', 620);
  tileOf(el)?.animate([{ transform: 'rotateY(0)' }, { transform: 'rotateY(90deg)', offset: 0.3 }, { transform: 'rotateY(0)', offset: 0.6 }, { transform: 'rotateY(0)' }], { duration: 760, delay: 80, easing: 'ease-in-out' });
}

/** A Spirit Tile changed a neighbour: a stream of motes carries the change across, then the neighbour turns over in the new colour. */
export function transformFx(spiritEl: Element | null, targetEl: Element | null, kind: string, delay: number) {
  if (!targetEl) return;
  if (reducedMotion()) { fxBlink(targetEl); return; }
  const to = geo(targetEl), sc = scaleFor(to.w), col = TRANSFORM_COL[kind] ?? '#ffd98a';
  const arrive = spiritEl ? 380 + delay : delay;
  if (spiritEl) { const from = geo(spiritEl); comet('dia', from.x, from.y, to.x, to.y, col, -26 * sc, delay, 5, 11 * Math.round(sc), 420); }
  const tile = tileOf(targetEl);
  const wash = box(`left:${to.l}px;top:${to.t}px;width:${to.w}px;height:${to.h}px;background:linear-gradient(115deg,${col}00 20%,${col}cc 45%,#fff8 50%,${col}cc 55%,${col}00 80%);background-size:300% 100%`, 80);
  put(wash, [{ opacity: 0, backgroundPosition: '100% 0' }, { opacity: 1, offset: 0.15 }, { opacity: 1, backgroundPosition: '0% 0', offset: 0.7 }, { opacity: 0, backgroundPosition: '0% 0' }], 700, arrive, 'ease-in-out');
  tile?.animate([{ transform: 'rotateY(0) scale(1)', filter: 'brightness(1)' }, { transform: 'rotateY(90deg) scale(1.08)', filter: 'brightness(1.8)', offset: 0.35 }, { transform: 'rotateY(0) scale(1.1)', filter: 'brightness(1.5)', offset: 0.65 }, { transform: 'rotateY(0) scale(1)', filter: 'brightness(1)' }], { duration: 620, delay: arrive + 60, easing: 'ease-in-out' });
  glowAt(to.x, to.y, 110 * sc, col, 0.9, arrive + 200, 560);
  ringAt(to.x, to.y, 40 * sc, col, arrive + 220, 3, 560);
  burst(to.x, to.y, 8, 30 * sc, ['star', 'dia', 'mote'], ['#fff6d0', col], arrive + 220, 8 * Math.round(sc), 'fly', 700);
}

// ---------------------------------------------------------------- Scaling and Collector tolls

function floatText(x: number, y: number, text: string, color: string, delay: number, rise = 36) {
  const d = box(`left:${x}px;top:${y}px;transform:translate(-50%,-50%);font:700 20px/1 var(--mono, monospace);color:${color};text-shadow:0 2px 0 #06040e,0 0 10px ${color}99;white-space:nowrap`, 84);
  d.textContent = text;
  put(d, [{ opacity: 0, transform: 'translate(-50%,-30%) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,-70%) scale(1.15)', offset: 0.2 }, { opacity: 1, transform: `translate(-50%,-${70 + rise * 0.6}%) scale(1)`, offset: 0.7 }, { opacity: 0, transform: `translate(-50%,-${70 + rise}%) scale(1)` }], 1000, delay, 'ease-out');
}

/** A scaling Spirit Tile just got stronger: it stretches taller, its level bars light up in turn and gold arrows climb off it. */
export function growFx(el: Element | null, gain: number, q: number) {
  if (!el || q <= 0) return;
  if (reducedMotion()) { fxBlink(el); return; }
  const { x, y, w, h } = geo(el), sc = scaleFor(w), col = '#7dffb0';
  tileOf(el)?.animate([{ transform: 'scale(1,1)', transformOrigin: '50% 100%' }, { transform: 'scale(.9,1.22)', transformOrigin: '50% 100%', offset: 0.3 }, { transform: 'scale(1.06,.94)', transformOrigin: '50% 100%', offset: 0.55 }, { transform: 'scale(1,1)', transformOrigin: '50% 100%' }], { duration: 640, delay: 60, easing: EASE });
  el.querySelectorAll('.lvl .bar').forEach((p, i) => (p as HTMLElement).animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.9)', filter: 'brightness(2.2)', offset: 0.4 }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 420, delay: 140 + i * 110, easing: 'ease-out' }));
  glowAt(x, y, 110 * sc, col, 0.6, 80, 640);
  for (let i = 0; i < 3; i++) sprite('arrow', x + (i - 1) * 18 * sc, y + h * 0.25, 16 * Math.round(sc), i === 1 ? '#fff6d0' : col, 0, -Math.round((46 + i * 12) * sc), 0, 100 + i * 120, 760, 'rise');
  ringAt(x, y + h * 0.3, 34 * sc, col, 140, 2, 560);
  if (gain) floatText(x, y - h * 0.55, `+${gain}`, '#fff6d0', 260);
}

/** A Collector takes gold: coins stream from the purse to the Collector, the purse flinches and the cost floats away red. */
export function tollFx(purse: Element | null, collector: Element | null, amount: number) {
  if (!purse || amount <= 0) return;
  if (reducedMotion()) { fxBlink(purse); return; }
  const a = geo(purse), b = collector ? geo(collector) : { x: a.x - 120, y: a.y - 80, w: 40, h: 40, l: 0, t: 0 };
  const n = Math.max(3, Math.min(8, amount * 2));
  for (let i = 0; i < n; i++) arcSprite('coin', a.x, a.y, 20, '#ffc24a', b.x - a.x, b.y - a.y, -50 - (i % 3) * 14, 200 + i * 40, i * 70, 620);
  (purse as HTMLElement).animate([{ transform: 'translateX(0)', color: '#ff6a5a' }, { transform: 'translateX(-5px)', offset: 0.1 }, { transform: 'translateX(5px)', offset: 0.22 }, { transform: 'translateX(-3px)', offset: 0.34 }, { transform: 'translateX(0)', color: 'inherit' }], { duration: 520, easing: 'ease-out' });
  floatText(a.x, a.y - 14, `-$${amount}`, '#ff6a5a', 0, 40);
  const landed = 70 * (n - 1) + 620;
  const bt = collector as HTMLElement | null;
  bt?.animate([{ transform: 'scale(1)', filter: 'brightness(1)' }, { transform: 'scale(1.22) rotate(-4deg)', filter: 'brightness(1.9) drop-shadow(0 0 8px #ffc24a)', offset: 0.25 }, { transform: 'scale(.96) rotate(2deg)', offset: 0.55 }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 640, delay: landed - 200, easing: EASE });
  ringAt(b.x, b.y, 34, '#ffc24a', landed - 180, 3, 560);
  burst(b.x, b.y, 6, 26, ['coin', 'mote'], ['#ffc24a', '#fff6d0'], landed - 180, 7, 'fly', 600);
}
