// Game-feel effects: screen shake, line traces, spirit callouts, the "on fire" glow, the PAID stamp
// and coin bursts. Everything here is cosmetic and respects reduced-motion and the shake setting.
import { S } from './store';
import { reducedMotion } from './a11y';

import { moonPath } from './icons';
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
  // The thread lives inside the Loom, in layout px; the window may show the game scaled (see stage.ts).
  const k = loom.offsetWidth ? box.width / loom.offsetWidth : 1;
  const pts = cells.map((c) => {
    const r = document.querySelector(`[data-cell="${c}"]`)?.getBoundingClientRect();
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
  // The thread is a dashed bar rotated onto the line. The wrapper carries the rotation, so the bar's own
  // transform is free for the stepped draw-on.
  const wrap = document.createElement('div');
  wrap.className = 'thread-wrap';
  wrap.style.cssText = `left:${a[0] - ux * ext}px;top:${a[1] - uy * ext}px;transform:rotate(${Math.atan2(dy, dx)}rad)`;
  const bar = document.createElement('div');
  bar.className = 'thread-bar';
  bar.style.width = `${len}px`;
  wrap.appendChild(bar);
  root.appendChild(wrap);
  const knots = pts.map((p, j) => {
    const kn = document.createElement('i');
    kn.className = 'thread-knot';
    kn.style.left = `${(p as number[])[0]}px`;
    kn.style.top = `${(p as number[])[1]}px`;
    root.appendChild(kn);
    return { kn, at: (ext + (j * span) / 2) / len };
  });
  loom.appendChild(root);
  const fade = { duration: 500, delay: dur + 500, fill: 'both' as const, easing: 'steps(4)' };
  if (still) {
    for (const el of [bar, ...knots.map((n) => n.kn)]) el.animate([{ opacity: 1 }, { opacity: 0 }], fade);
  } else {
    // Reveal with a clip, not a scale, so the dashes keep their size while the thread draws on.
    bar.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: dur, easing: 'steps(6)', fill: 'both' });
    bar.animate([{ backgroundPosition: '0 0' }, { backgroundPosition: '16px 0' }], { duration: 480, easing: 'steps(4)', iterations: Math.ceil((dur + 1000) / 480) });
    bar.animate([{ opacity: 1 }, { opacity: 0 }], fade);
    for (const { kn, at } of knots) {
      kn.animate([{ transform: 'translate(-50%,-50%) rotate(45deg) scale(0)' }, { transform: 'translate(-50%,-50%) rotate(45deg) scale(1.5)', offset: 0.3 }, { transform: 'translate(-50%,-50%) rotate(45deg) scale(1)' }], { duration: 360, delay: at * dur, easing: 'steps(3)', fill: 'both' });
      kn.animate([{ opacity: 1 }, { opacity: 0 }], fade);
    }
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
// Spirit Tiles, Trinkets, seals, editions, repeats and money each get their own animation so they read apart
// from a plain tile's hop. All motion is stepped (steps(n)) and snapped to whole pixels, like the pixel art.
// `q` is the pacing scale from main.ts: 1 for the first special beats, 0.6 once the Tally is long, 0 to skip.

const RARITY_COL: Record<string, string> = { common: '#8d9bb5', uncommon: '#47b89c', rare: '#e8b04a', legendary: '#ee82c0' };
const snap2 = (v: number) => Math.round(v / 2) * 2;
const mid = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height, l: r.left, t: r.top }; };
/** Effects are drawn for a ~56px cell; scale them up for the bigger tiles the game draws. */
const scaleFor = (w: number) => Math.max(1, Math.min(2.5, w / 56));
const later = (fn: () => void, ms: number) => { if (ms <= 0) fn(); else setTimeout(fn, ms); };

function pixel(x: number, y: number, size: number, color: string, dx: number, dy: number, delay: number, dur = 600, ay = 0) {
  later(() => {
    const e = document.createElement('i');
    e.className = 'fxp';
    e.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;background:${color}`;
    document.body.appendChild(e);
    const mid = ay ? { transform: `translate(${snap2(dx * 0.5)}px,${snap2(dy * 0.5 + ay)}px)` } : { transform: `translate(${snap2(dx * 0.75)}px,${snap2(dy * 0.75)}px)`, offset: 0.75 };
    e.animate([{ transform: 'translate(0,0)', opacity: 1 }, { ...mid, opacity: 1 }, { transform: `translate(${snap2(dx)}px,${snap2(dy)}px)`, opacity: 0 }], { duration: dur, easing: 'steps(5)', fill: 'both' }).onfinish = () => e.remove();
  }, delay);
}

function ringAt(x: number, y: number, size: number, color: string, delay = 0) {
  later(() => {
    const e = document.createElement('i');
    e.className = 'fxring';
    e.style.cssText = `left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-color:${color}`;
    document.body.appendChild(e);
    e.animate([{ transform: 'scale(.8)', opacity: 1 }, { transform: 'scale(1.5)', opacity: 1, offset: 0.34 }, { transform: 'scale(2.2)', opacity: 0.6, offset: 0.67 }, { transform: 'scale(2.8)', opacity: 0 }], { duration: 560, easing: 'steps(1)', fill: 'both' }).onfinish = () => e.remove();
  }, delay);
}

/** Reduced motion: the source just blinks a gold outline. */
export function fxBlink(el: Element | null) {
  if (!el) return;
  (el as HTMLElement).animate([{ outline: '3px solid #ffd98a', outlineOffset: '2px' }, { outline: '3px solid #ffd98a', outlineOffset: '2px', offset: 0.25 }, { outline: '3px solid transparent', outlineOffset: '2px', offset: 0.26 }, { outline: '3px solid #ffd98a', outlineOffset: '2px', offset: 0.5 }, { outline: '3px solid transparent', outlineOffset: '2px', offset: 0.51 }], { duration: 700, easing: 'steps(1)' });
}

/** A Spirit Tile acts: it sinks 2px, jumps 8px and hangs; a ring and a burst in its rarity colour (more, and wider, for rarer ones). */
export function spiritFx(el: Element | null, rarity: string, q: number) {
  if (!el || q <= 0) return;
  if (reducedMotion()) { fxBlink(el); return; }
  const { x, y, w } = mid(el), sc = scaleFor(w);
  const col = RARITY_COL[rarity] ?? RARITY_COL.common;
  const tile = (el.querySelector('.tile') ?? el) as HTMLElement;
  tile.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${snap2(2 * sc)}px)`, offset: 0.12 }, { transform: `translateY(${-snap2(8 * sc)}px)`, offset: 0.24 }, { transform: `translateY(${-snap2(8 * sc)}px)`, offset: 0.8 }, { transform: 'translateY(1px)', offset: 0.92 }, { transform: 'translateY(0)' }], { duration: 1000 * q + 300, easing: 'steps(1)' });
  const n = Math.max(4, Math.round(({ common: 4, uncommon: 8, rare: 12, legendary: 16 }[rarity] ?? 6) * q));
  const reach = ({ common: 30, uncommon: 40, rare: 48, legendary: 56 }[rarity] ?? 36) * sc;
  ringAt(x, y, 50 * sc, col, 120);
  if (rarity === 'legendary') ringAt(x, y, 50 * sc, '#ffd98a', 260);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.PI / 8, rad = reach * (i % 2 ? 1 : 0.72);
    pixel(x, y, (i % 2 ? 6 : 4) * Math.round(sc), i % 2 ? col : '#ffd98a', Math.cos(a) * rad, Math.sin(a) * rad, 140 + (i % 3) * 30);
  }
  if (rarity === 'legendary' && q >= 1) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; pixel(x, y, 6 * Math.round(sc), '#ffd98a', Math.cos(a) * 76 * sc, Math.sin(a) * 76 * sc, 300, 700); }
}

/** A Trinket fires: its rack slot blinks gold and nine pixels run down to the plate it changes. */
export function trinketFx(from: Element | null, to: Element | null, q: number) {
  if (!from || q <= 0) return;
  fxBlink(from);
  if (!to || reducedMotion()) return;
  const a = mid(from), b = mid(to);
  const n = Math.max(3, Math.round(9 * q));
  for (let i = 0; i < n; i++) {
    const s = 8 - Math.floor(i / 3) * 2;
    pixel(a.x, a.y, s, i % 2 ? '#c98cf2' : '#e4c4ff', b.x - a.x, b.y - a.y, 200 + i * 50, 500);
  }
  ringAt(b.x, b.y, Math.max(40, b.h), '#c98cf2', 640);
}

/** Editions: Gilt and Moonlit sweep a sheen with corner glints, Lacquered pours red lacquer then a gloss streak, Eclipse stays quiet. */
export function editionFx(el: Element | null, edition: string, q: number, multEl?: Element | null) {
  if (!el || q <= 0) return;
  if (reducedMotion()) { fxBlink(el); return; }
  const { l, t, w, h, x, y } = mid(el);
  const clip = document.createElement('div');
  clip.className = 'fxclip';
  clip.style.cssText = `left:${l + 4}px;top:${t + 4}px;width:${w - 8}px;height:${h - 8}px`;
  const bar = document.createElement('i');
  bar.style.cssText = 'position:absolute;top:-6px;bottom:-6px;left:0;width:12px;opacity:.85';
  if (edition === 'lacquer') {
    const coat = document.createElement('i');
    coat.style.cssText = 'position:absolute;left:0;right:0;top:0;height:0;background:#a8281a;box-shadow:inset 0 -4px 0 #6e1a10,inset 4px 0 0 #c9402a';
    clip.appendChild(coat);
    coat.animate([{ height: '0px' }, { height: `${(h - 8) * 0.25}px`, offset: 0.25 }, { height: `${(h - 8) * 0.55}px`, offset: 0.5 }, { height: `${h - 8}px`, offset: 0.75 }, { height: `${h - 8}px` }], { duration: 500, delay: 300, easing: 'steps(1)', fill: 'both' });
    coat.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 900, easing: 'steps(1)', fill: 'both' });
    bar.style.background = '#fff';
    bar.style.width = '6px';
    bar.animate([{ transform: 'translateX(-14px)' }, { transform: `translateX(${w}px)` }], { duration: 500, delay: 800, easing: 'steps(5)', fill: 'both' });
    for (let i = 0; i < 3; i++) pixel(l + 12 + i * (w / 3.4), t + h - 4, 4, '#a8281a', 0, 22 + i * 6, 520 + i * 60, 700);
    if (multEl) { const m = mid(multEl); for (let i = 0; i < 4; i++) pixel(x, y, 6, i % 2 ? '#e5533a' : '#ffb347', m.x - x, m.y - y, 560 + i * 50, 500); ringAt(m.x, m.y, 56, '#e5533a', 650); }
  } else if (edition === 'eclipse') {
    (el as HTMLElement).animate([{ filter: 'none' }, { filter: 'invert(1) hue-rotate(180deg)', offset: 0.3 }, { filter: 'none', offset: 0.6 }], { duration: 600, easing: 'steps(1)' });
    return;
  } else {
    bar.style.background = edition === 'moonlit' ? '#cfe3ff' : '#ffd98a';
    bar.animate([{ transform: 'translateX(-30px)' }, { transform: `translateX(${w + 12}px)` }], { duration: 600, easing: 'steps(5)', fill: 'both' });
    for (const [px, py, dx, dy] of [[l - 6, t - 4, -6, -6], [l + w + 2, t + 2, 6, -6], [l + w - 4, t + h + 2, 6, 6]]) pixel(px, py, 4, bar.style.background, dx, dy, 330, 500);
  }
  clip.appendChild(bar);
  document.body.appendChild(clip);
  setTimeout(() => clip.remove(), 1800);
}

/** Coins arcing from an element up to the purse. */
export function coinsFx(el: Element | null, count: number, delay = 200) {
  const purse = document.getElementById('gold');
  if (!el || !purse || reducedMotion()) return;
  const a = mid(el), b = mid(purse);
  for (let i = 0; i < count; i++) {
    later(() => {
      const c = document.createElement('i');
      c.className = 'fxcoin';
      c.style.cssText = `left:${a.x - 5}px;top:${a.y - 5}px`;
      document.body.appendChild(c);
      const dx = b.x - a.x + (i - (count - 1) / 2) * 3, dy = b.y - a.y;
      c.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${snap2(dx * 0.2)}px,${snap2(dy * 0.2 - 44)}px)`, offset: 0.2 }, { transform: `translate(${snap2(dx * 0.45)}px,${snap2(dy * 0.45 - 35)}px)`, offset: 0.4 }, { transform: `translate(${snap2(dx * 0.7)}px,${snap2(dy * 0.7 - 20)}px)`, offset: 0.6 }, { transform: `translate(${snap2(dx * 0.92)}px,${snap2(dy * 0.92 - 4)}px)`, offset: 0.8 }, { transform: `translate(${snap2(dx)}px,${snap2(dy)}px)`, opacity: 0 }], { duration: 800, easing: 'steps(1)', fill: 'both' }).onfinish = () => { c.remove(); if (i === 0) hitPulse(purse, 'ping'); };
    }, delay + i * 90);
  }
}

/** A seal triggers: a stamp-coloured ring and sparks; the Gold seal also minted coins. */
export function sealFx(el: Element | null, seal: string, q: number) {
  if (!el || q <= 0) return;
  if (reducedMotion()) { fxBlink(el); return; }
  const { x, y, w } = mid(el), sc = scaleFor(w);
  const col = ({ vermilion: '#d8432f', gold: '#e8b04a', jade: '#3fae8c', indigo: '#6a6ee0' } as Record<string, string>)[seal] ?? '#d8432f';
  ringAt(x, y, 54 * sc, col, 200);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; pixel(x, y, (i % 2 ? 6 : 4) * Math.round(sc), i % 2 ? col : '#ffd98a', Math.cos(a) * 34 * sc, Math.sin(a) * 34 * sc, 220 + (i % 3) * 30); }
  if (seal === 'gold') coinsFx(el, 3, 560);
}

/** The same tile scoring again: a translucent afterimage rises off it. */
export function ghostFx(el: Element | null) {
  if (!el || reducedMotion()) return;
  const { l, t, w, h } = mid(el);
  const g = document.createElement('i');
  g.className = 'fxghost';
  g.style.cssText = `left:${l + 4}px;top:${t + 4}px;width:${w - 8}px;height:${h - 8}px`;
  document.body.appendChild(g);
  g.animate([{ transform: 'translateY(0)', opacity: 0 }, { transform: 'translateY(-3px)', opacity: 0.5, offset: 0.25 }, { transform: 'translateY(-6px)', opacity: 0 }], { duration: 500, easing: 'steps(1)', fill: 'both' }).onfinish = () => g.remove();
}

/** A glass tile shatters into ten falling shards. */
export function glassFx(el: Element | null) {
  if (!el || reducedMotion()) return;
  const { x, y, w } = mid(el), sc = scaleFor(w);
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; pixel(x + Math.cos(a) * 6 * sc, y + Math.sin(a) * 6 * sc, (i % 2 ? 6 : 4) * Math.round(sc), i % 2 ? '#bfe6f2' : '#ffffff', Math.cos(a) * 28 * sc, (40 + (i % 3) * 14) * sc, 100, 800); }
  ringAt(x, y, 50 * sc, '#bfe6f2', 100);
}

/** ×Mult: pixel flames flick up along the plates. */
export function flamesFx(multEl: Element | null) {
  if (!multEl || reducedMotion()) return;
  const { l, t, w, h } = mid(multEl);
  for (let i = 0; i < 5; i++) {
    const x = l + (w * (i + 0.5)) / 5;
    pixel(x, t + 2, 6, i % 2 ? '#ffb347' : '#e5533a', i % 2 ? 4 : -4, -22 - (i % 3) * 6, i * 60, 520);
  }
  ringAt(l + w / 2, t + h / 2, h * 0.9, '#e5533a', 0);
}
