// Game-feel effects: screen shake, line traces, spirit callouts, the "on fire" glow, the PAID stamp
// and coin bursts. Everything here is cosmetic and respects reduced-motion and the shake setting.
import { S } from './store';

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
    frames.push({ transform: `translate(${(Math.random() * 2 - 1) * s * k}px, ${(Math.random() * 2 - 1) * s * k}px) rotate(${(Math.random() * 2 - 1) * 0.3 * k}deg)` });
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
  const pts = cells.map((c) => {
    const r = document.querySelector(`[data-cell="${c}"]`)?.getBoundingClientRect();
    return r ? [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top] : null;
  });
  if (pts.some((p) => !p)) return;
  const [a, , c] = pts as number[][];
  // Extend the stroke a little beyond the outer cells.
  const dx = (c[0] - a[0]) * 0.18, dy = (c[1] - a[1]) * 0.18;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'trace');
  svg.setAttribute('width', String(box.width));
  svg.setAttribute('height', String(box.height));
  const line = document.createElementNS(ns, 'line');
  line.setAttribute('x1', String(a[0] - dx));
  line.setAttribute('y1', String(a[1] - dy));
  line.setAttribute('x2', String(c[0] + dx));
  line.setAttribute('y2', String(c[1] + dy));
  const len = Math.hypot(c[0] - a[0] + 2 * dx, c[1] - a[1] + 2 * dy);
  line.style.strokeDasharray = `${len}`;
  line.style.strokeDashoffset = `${len}`;
  svg.appendChild(line);
  loom.appendChild(svg);
  const dur = Math.max(160, Math.min(420, ms));
  line.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, easing: 'cubic-bezier(.3,.8,.3,1)', fill: 'forwards' });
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
