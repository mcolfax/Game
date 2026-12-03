// Game-feel effects: screen shake, line traces, spirit callouts, the "on fire" glow, the PAID stamp
// and coin bursts. Everything here is cosmetic and respects reduced-motion and the shake setting.
import { S } from './store';

import { moonPath } from './icons';
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const motionOk = () => S.ui.shake && !reducedMotion();

export const LINE_CELLS: Record<string, number[]> = {
  r0: [0, 1, 2], r1: [3, 4, 5], r2: [6, 7, 8], c0: [0, 3, 6], c1: [1, 4, 7], c2: [2, 5, 8], d0: [0, 4, 8], d1: [2, 4, 6],
};

/** Shake the play area; strength is roughly pixels. */
export function shake(strength: number) {
  if (!motionOk()) return;
  const el = document.querySelector<HTMLElement>('.play') ?? document.querySelector<HTMLElement>('#app');
  if (!el?.animate) return;
  const s = Math.min(14, strength);
  const frames: Keyframe[] = [];
  for (let i = 0; i < 6; i++) {
    const k = 1 - i / 6;
    frames.push({ transform: `translate(${(Math.random() * 2 - 1) * s * k}px, ${(Math.random() * 2 - 1) * s * k}px)` });
  }
  frames.push({ transform: 'none' });
  el.animate(frames, { duration: 320, easing: 'ease-out' });
}

/** Draw a glowing stroke across a scoring line on the Loom. */
export function traceLine(lineId: string, ms: number) {
  const loom = document.querySelector<HTMLElement>('.loom');
  const cells = LINE_CELLS[lineId];
  if (!loom || !cells) return;
  const box = loom.getBoundingClientRect();
  // The SVG lives inside the Loom, in layout px; the window may show the game scaled (see stage.ts).
  const k = loom.offsetWidth ? box.width / loom.offsetWidth : 1;
  const pts = cells.map((c) => {
    const r = document.querySelector(`[data-cell="${c}"]`)?.getBoundingClientRect();
    return r ? [(r.left + r.width / 2 - box.left) / k, (r.top + r.height / 2 - box.top) / k] : null;
  });
  if (pts.some((p) => !p)) return;
  const [a, , c] = pts as number[][];
  // Extend the stroke a little beyond the outer cells.
  const dx = (c[0] - a[0]) * 0.18, dy = (c[1] - a[1]) * 0.18;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'trace');
  svg.setAttribute('width', String(box.width / k));
  svg.setAttribute('height', String(box.height / k));
  const len = Math.hypot(c[0] - a[0] + 2 * dx, c[1] - a[1] + 2 * dy);
  // The glow is two wider, fainter strokes under the bright one: an SVG blur filter would be redrawn on every
  // frame of the trace, which is what made scoring stutter on the Steam Deck.
  const lines = ['glow2', 'glow', ''].map((cls) => {
    const line = document.createElementNS(ns, 'line');
    if (cls) line.setAttribute('class', cls);
    line.setAttribute('x1', String(a[0] - dx));
    line.setAttribute('y1', String(a[1] - dy));
    line.setAttribute('x2', String(c[0] + dx));
    line.setAttribute('y2', String(c[1] + dy));
    line.style.strokeDasharray = `${len}`;
    line.style.strokeDashoffset = `${len}`;
    svg.appendChild(line);
    return line;
  });
  loom.appendChild(svg);
  const dur = Math.max(160, Math.min(420, ms));
  for (const line of lines) line.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' });
  svg.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: dur + 600, fill: 'forwards' }).onfinish = () => svg.remove();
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
