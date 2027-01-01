// The layer every "see it happen" effect plays on (fortune-fx.ts, bag-fx.ts): a full-window layer over the page, in
// screen px, with a few moves (slide, arc, pop, shake), tile copies that change one art pixel at a time, sparks and
// labels. It takes every press while it plays: one jumps to the result, the next one closes it.
// Motion, from the one setting: Full plays everything. Reduced keeps only fades: things stand where they end up, and
// anything that only flies, flashes, shakes or sparkles is left out. (Off never opens a stage; callers say the result.)
import type { Tile } from '../game/types';
import { artImg, type ArtKind } from './art';
import { sfx } from './audio';
import { artMask } from './burn-fx';
import { tileHtml } from './components';
import { beat, FRAME, motion } from './motion';
import { buildTile, TH, TW } from './pixel-tiles';

export const POP = 'cubic-bezier(.3,1.5,.5,1)', OUT = 'cubic-bezier(.2,.8,.2,1)', IN = 'cubic-bezier(.6,0,.9,.4)';
/** Two presses closer than this are one double tap: the press on Use must not also skip what it started. */
const DOUBLE_TAP = 300;

const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x: number, y: number) => B4[y % 4][x % 4] / 16;
/** When each art pixel of a tile turns, 0 first to 1 last: a ragged front from the left, from the top, or out from the middle. */
const ORDER = {
  lr: (x: number, y: number) => (x / TW) * 0.85 + dith(x, y) * 0.15,
  down: (x: number, y: number) => (y / TH) * 0.72 + dith(x, y) * 0.28,
  out: (x: number, y: number) => Math.min(1, Math.hypot(x - 14, y - 14) / 20) * 0.85 + dith(x, y) * 0.15,
};
const FRONT = 0.13;

/** Where a thing on the stage is: its middle, in screen px. */
export interface Pose { x: number; y: number; s: number; sx: number; r: number; o: number }
export type Actor = HTMLElement & { _p: Pose };
export type TileActor = Actor & { _t: Tile; _hidden: boolean; _w: number };
type Sound = Exclude<keyof typeof sfx, never>;

const pixels = (t: Tile, hidden: boolean) => buildTile({ suit: t.suit, rank: t.rank, enh: t.enh, hidden: hidden && t.suit !== 'omen', spirit: !!t.spirit }).d;
const centre = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export class FxStage {
  readonly root = document.createElement('div');
  readonly soft = motion() !== 'full';
  /** Set by a press: what is left of this part is skipped. */
  hurry = false;
  private wake = () => {};
  private last = performance.now();

  /** `z` is the size of everything that is not a tile: 1 suits a tile 56 px wide. */
  constructor(readonly z: number, /** it only passes over the page and takes no presses */ free = false) {
    this.root.className = free ? 'sf-free' : 'sf-fx';
    document.body.appendChild(this.root);
    if (free) return;
    addEventListener('keydown', this.key, true);
    this.root.addEventListener('click', this.press);
  }

  private press = () => {
    if (performance.now() - this.last < DOUBLE_TAP) return;
    this.last = performance.now();
    this.hurry = true;
    for (const a of this.root.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish();
    this.wake();
  };
  private key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (!e.repeat) this.press();
  };
  /** Presses are the page's again from here on (the layer still covers it until `remove`, so nothing under it is hovered). */
  release() { removeEventListener('keydown', this.key, true); this.root.removeEventListener('click', this.press); }
  remove() { this.release(); this.root.remove(); }

  wait(ms: number): Promise<void> {
    return this.hurry ? Promise.resolve() : new Promise((res) => {
      const was = this.wake, t = setTimeout(res, beat(ms));
      this.wake = () => { clearTimeout(t); was(); res(); }; // (several things may be waiting at once)
    });
  }
  /** Time to read: presses so far only brought the result sooner, so it starts afresh, and a press from here on closes it. */
  async read(ms: number): Promise<void> { this.hurry = false; this.wake = () => {}; await this.wait(ms); }
  sound(name: Sound, arg?: number) { if (!this.hurry) (sfx[name] as (n?: number) => void)(arg); }

  private tf(p: Pose) { return `translate(${p.x}px,${p.y}px) translate(-50%,-50%) rotate(${p.r}deg) scale(${p.s * p.sx},${p.s})`; }
  lay(el: Actor) { el.style.transform = this.tf(el._p); el.style.opacity = String(el._p.o); }
  put<T extends Actor = Actor>(html: string, x: number, y: number, p: Partial<Pose> = {}): T {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    const el = t.content.firstElementChild as T;
    el.classList.add('sf-a');
    el._p = { x, y, s: 1, sx: 1, r: 0, o: 1, ...p };
    this.root.appendChild(el);
    this.lay(el);
    return el;
  }
  private async run(el: Element, kf: Keyframe[], ms: number, easing: string): Promise<void> {
    if (this.hurry) return;
    const frames = this.soft ? kf.filter((k) => k.opacity != null).map((k) => ({ opacity: k.opacity })) : kf;
    if (frames.length > 1) el.animate(frames, { duration: beat(ms), easing: this.soft ? 'ease-out' : easing, fill: 'backwards' });
    await this.wait(ms);
  }
  /** Move, scale, turn or fade something from where it is. */
  to(el: Actor, p: Partial<Pose>, ms = 300, easing = OUT): Promise<void> {
    const a = { ...el._p };
    Object.assign(el._p, p);
    this.lay(el);
    return this.run(el, [{ transform: this.tf(a), opacity: a.o }, { transform: this.tf(el._p), opacity: el._p.o }], ms, easing);
  }
  /** The same, thrown in an arc `up` px high. */
  arc(el: Actor, p: Partial<Pose>, ms = 420, up = 50): Promise<void> {
    const a = { ...el._p }, kf: Keyframe[] = [];
    Object.assign(el._p, p);
    this.lay(el);
    const b = el._p;
    for (let i = 0; i <= 10; i++) {
      const k = i / 10, m = (u: number, v: number) => u + (v - u) * k;
      kf.push({ transform: this.tf({ x: m(a.x, b.x), y: m(a.y, b.y) - Math.sin(k * Math.PI) * up * this.z, s: m(a.s, b.s), sx: m(a.sx, b.sx), r: m(a.r, b.r), o: 1 }), opacity: m(a.o, b.o) });
    }
    return this.run(el, kf, ms, 'cubic-bezier(.4,0,.5,1)');
  }
  pop(el: Actor, big = 1.2, ms = 260): Promise<void> {
    const p = el._p;
    return this.run(el, [{ transform: this.tf(p) }, { transform: this.tf({ ...p, s: p.s * big }), offset: 0.35 }, { transform: this.tf(p) }], ms, 'ease-out');
  }
  shake(el: Actor, d = 4, ms = 280): Promise<void> {
    const p = el._p;
    return this.run(el, [0, -1, 1, -1, 1, -0.5, 0].map((k) => ({ transform: this.tf({ ...p, x: p.x + k * d * this.z }) })), ms, 'linear');
  }
  jolt(d = 4) {
    if (this.soft || this.hurry) return;
    this.root.animate([0, 1, -1, 0.6, -0.3, 0].map((k) => ({ transform: `translate(${k * d * 0.5 * this.z}px,${k * d * this.z}px)` })), { duration: 200 });
  }
  async gone(el: Actor, ms = 180) { await this.to(el, { o: 0 }, ms); el.remove(); }

  /** Everything else dims. */
  shade(o = 0.82): Actor {
    const el = this.put('<div class="sf-shade"></div>', innerWidth / 2, innerHeight / 2, { o: 0 });
    void this.to(el, { o }, 240, 'ease-out');
    return el;
  }
  /** An item's picture, `size` px at z = 1. It only ever flies and lands, so Reduced motion does without it. */
  item(kind: ArtKind, id: string, glyph: string, x: number, y: number, size = 48): Actor {
    const el = this.put(`<div class="sf-item" style="width:${size * this.z}px;height:${size * this.z}px;font-size:${size * 0.8 * this.z}px">${artImg(kind, id) || glyph}</div>`, x, y);
    if (this.soft) el.style.visibility = 'hidden';
    return el;
  }

  // ---- tiles
  private face(t: Tile, w: number, hidden: boolean) {
    return tileHtml(t, { hidden, attrs: `style="--ts:${w}px;--u:${w / TW}px"` }).replace(/ data-tip="[^"]*"/, '');
  }
  /** A copy of a tile, `w` screen px wide. */
  tile(t: Tile, x: number, y: number, w: number, hidden = false, p: Partial<Pose> = {}): TileActor {
    const el = this.put<TileActor>(`<div class="sf-tile" style="width:${w}px;height:${(w * TH) / TW}px"><div class="sf-face"></div></div>`, x, y, p);
    Object.assign(el, { _w: w, _hidden: hidden });
    this.show(el, t);
    return el;
  }
  /** Give a tile copy a new face at once. */
  show(el: TileActor, t: Tile) { el._t = { ...t }; el.querySelector('.sf-face')!.innerHTML = this.face(t, el._w, el._hidden); }
  /** Turn a tile copy into another tile, art pixel by art pixel. */
  async morph(el: TileActor, to: Tile, o: { by?: keyof typeof ORDER; ms?: number; edge?: string } = {}): Promise<void> {
    const { by = 'lr', ms = 420, edge = '#ffd98a' } = o;
    const old = el.querySelector<HTMLElement>('.sf-face')!, now = document.createElement('div');
    now.className = 'sf-face';
    now.innerHTML = this.face(to, el._w, el._hidden);
    if (this.soft) {
      el.append(now);
      await this.run(now, [{ opacity: 0 }, { opacity: 1 }], 350, 'ease-out');
    } else if (!this.hurry) {
      const order = ORDER[by], w = el._w, h = (w * TH) / TW, a = pixels(el._t, el._hidden), b = pixels(to, el._hidden);
      const same = (x: number, y: number) => { const k = (y * TW + x) * 4; return a[k] === b[k] && a[k + 1] === b[k + 1] && a[k + 2] === b[k + 2] && a[k + 3] === b[k + 3]; };
      const cv = document.createElement('canvas');
      cv.width = TW; cv.height = TH;
      el.append(now, cv);
      const g = cv.getContext('2d')!;
      g.fillStyle = edge;
      const mask = (m: HTMLElement, keep: (x: number, y: number) => boolean) => {
        const v = `url(${artMask(keep, Math.round(w), Math.round(h))}) 0 0 / 100% 100%`;
        m.style.setProperty('-webkit-mask', v);
        m.style.setProperty('mask', v);
      };
      const n = Math.max(3, Math.round(ms / (FRAME * 0.6)));
      for (let i = 1; i < n && !this.hurry; i++) {
        const p = (i / n) * (1 + FRONT);
        mask(old, (x, y) => p - order(x, y) <= FRONT);
        mask(now, (x, y) => p - order(x, y) > FRONT);
        g.clearRect(0, 0, TW, TH);
        // The bright front, kept inside the tile's shape. Blooming from the middle it lights only what changes (the suit, the number).
        for (let y = 1; y < TH - 1; y++) for (let x = 1; x < TW - 1; x++) { const d = p - order(x, y); if (d > 0 && d <= FRONT && (by !== 'out' || !same(x, y))) g.fillRect(x, y, 1, 1); }
        await this.wait(ms / n);
      }
      cv.remove();
      now.removeAttribute('style');
    } else el.append(now);
    old.remove();
    el._t = { ...to };
  }
  /** A tile's own pixels come loose from the top, turn to ash and blow away. */
  async crumble(el: TileActor, ms = 900): Promise<void> {
    const { x: X, y: Y } = el._p, u = el._w / TW;
    if (this.soft) { await this.to(el, { o: 0 }, 400); return; }
    el._p.o = 0;
    this.lay(el);
    if (this.hurry) return;
    const W = TW * 5, H = TH * 3, x0 = TW, y0 = TH; // room to blow to the right and to fall
    const cv = this.put<Actor & HTMLCanvasElement>(`<canvas class="sf-px" width="${W}" height="${H}" style="width:${W * u}px;height:${H * u}px"></canvas>`, X + (W / 2 - x0 - TW / 2) * u, Y + (H / 2 - y0 - TH / 2) * u);
    const g = cv.getContext('2d')!, d = pixels(el._t, el._hidden);
    const bits: { x: number; y: number; vx: number; vy: number; c: string; t: number; w: number }[] = [];
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const k = (y * TW + x) * 4;
      if (d[k + 3]) bits.push({ x: x0 + x, y: y0 + y, vx: 0, vy: 0, c: `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`, t: ORDER.down(x, y) * 0.5, w: 0.5 + ((x * 7 + y * 13) % 10) / 10 });
    }
    const n = Math.round(ms / 33);
    for (let i = 0; i <= n && !this.hurry; i++) {
      const t = i / n;
      g.clearRect(0, 0, W, H);
      for (const b of bits) {
        if (t > b.t) { b.vx += 0.22 * b.w; b.vy += 0.05 * b.w; b.x += b.vx; b.y += b.vy; if (t > b.t + 0.42) continue; }
        g.fillStyle = t > b.t + 0.12 ? '#8d8798' : b.c;
        g.fillRect(b.x | 0, b.y | 0, 1, 1);
      }
      await this.wait(33);
    }
    cv.remove();
  }
  /** Rub a tile out: slanted strokes go back and forth down it and whatever they cross is gone. The tile rocks with each
   *  stroke and a few crumbs drop under it. Nothing is drawn where the rubbing is. Gives back what sweeps the crumbs away. */
  async rub(el: TileActor, strokes = 7, ms = 150): Promise<() => Promise<void>> {
    const { x: X, y: Y } = el._p, u = el._w / TW, none = async () => {};
    if (this.soft) { await this.to(el, { o: 0 }, 400); return none; }
    const face = el.querySelector<HTMLElement>('.sf-face')!, h = (el._w * TH) / TW, d = pixels(el._t, el._hidden), off = new Uint8Array(TW * TH);
    const W = TW * 7, H = TH * 2, x0 = TW * 3, y0 = TH / 2; // room for crumbs to fly to both sides and to fall
    const cv = this.put<Actor & HTMLCanvasElement>(`<canvas class="sf-px" width="${W}" height="${H}" style="width:${W * u}px;height:${H * u}px"></canvas>`, X, Y);
    const g = cv.getContext('2d')!, bits: { x: number; y: number; vx: number; vy: number; c: string; w: number; floor: number }[] = [];
    const rnd = (i: number) => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
    let blow = false;
    const step = () => {
      g.clearRect(0, 0, W, H);
      for (const b of bits) {
        if (blow) { b.vx += 0.25 + rnd(b.floor) * 0.25; b.x += b.vx; b.y -= 0.25; }
        else if (b.y < b.floor) { b.vy += 0.15; b.x += b.vx; b.y = Math.min(b.floor, b.y + b.vy); }
        g.fillStyle = b.c;
        g.fillRect(Math.round(b.x), Math.round(b.y), b.w, 1);
      }
    };
    for (let i = 0; i < strokes && !this.hurry; i++) {
      const dir = i % 2 ? -1 : 1, n = Math.max(3, Math.round(ms / 33));
      this.sound('draw', i % 2 ? 4 : 0);
      for (let f = 1; f <= n && !this.hurry; f++) {
        for (let q = 1; q <= 6; q++) {
          const k = 0.5 - Math.cos(((f - 1 + q / 6) / n) * Math.PI) / 2, side = (k - 0.5) * dir, px = 14 + side * 36, py = 1 + (29 * (i + k)) / strokes - side * 7;
          for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
            const j = y * TW + x;
            if (off[j] || Math.hypot(x - px, (y - py) * 1.1) > 5.6 - dith(x, y) * 1.6) continue;
            off[j] = 1;
            if (!d[j * 4 + 3] || rnd(j * 3 + i * 7) > 0.045) continue;
            const c = [0, 1, 2].map((z) => Math.round(d[j * 4 + z] * 0.65 + 52)), m = bits.length + 1;
            bits.push({ x: x0 + x, y: y0 + y, vx: dir * (0.3 + rnd(m)), vy: -0.3 - rnd(m + 9) * 0.7, c: `rgb(${c})`, w: 1 + (m % 3), floor: y0 + TH + Math.floor(rnd(m + 5) * 3) });
          }
        }
        const v = `url(${artMask((x, y) => !off[y * TW + x], Math.round(el._w), Math.round(h))}) 0 0 / 100% 100%`;
        face.style.setProperty('-webkit-mask', v);
        face.style.setProperty('mask', v);
        const rock = Math.sin((f / n) * Math.PI) * dir;
        el.style.transform = this.tf({ ...el._p, x: X + rock * 1.5 * u, r: rock * 1.6 });
        step();
        await this.wait(33);
      }
    }
    el._p.o = 0;
    this.lay(el);
    if (this.hurry) { cv.remove(); return none; }
    return async () => {
      for (let i = 0; i < 24 && !this.hurry; i++) {
        if (i === 8) { blow = true; this.sound('draw', 1); }
        if (blow) cv.style.opacity = String(1 - (i - 8) / 16);
        step();
        await this.wait(33);
      }
      cv.remove();
    };
  }

  // ---- light
  sparks(x: number, y: number, cols = ['#ffd98a', '#fff3c4'], n = 10, r = 46, down = 0) {
    if (this.soft || this.hurry) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + (i % 3) * 0.3, v = r * this.z * (0.55 + ((i * 37) % 10) / 20), px = Math.max(2, Math.round(4 * this.z));
      const el = this.put(`<i style="width:${px}px;height:${px}px;background:${cols[i % cols.length]}"></i>`, x, y);
      void this.to(el, { x: x + Math.cos(a) * v, y: y + Math.sin(a) * v + down * this.z, o: 0 }, 520 * (0.7 + (i % 4) / 8), 'cubic-bezier(.1,.7,.5,1)').then(() => el.remove());
    }
  }
  ring(x: number, y: number, col = '#ffd98a') {
    if (this.soft || this.hurry) return;
    const el = this.put(`<i class="sf-ring" style="width:${70 * this.z}px;height:${70 * this.z}px;color:${col}"></i>`, x, y, { s: 0.4 });
    void this.to(el, { s: 1.8, o: 0 }, 460, 'ease-out').then(() => el.remove());
  }

  /** The result, in words, kept on screen. `sub` is a quieter second part. `side`: y is its top edge (1), its bottom edge (-1) or its middle. */
  say(lines: string[], x: number, y: number, sub = '', side: -1 | 0 | 1 = 0): Actor {
    const el = this.put(`<div class="sf-plate" role="status"><div>${lines.join('</div><div>')}</div>${sub ? `<small>${sub}</small>` : ''}</div>`, x, y, { o: 0 });
    const w = el.offsetWidth / 2 + 8, h = el.offsetHeight / 2 + 8;
    Object.assign(el._p, { x: Math.max(w, Math.min(innerWidth - w, x)), y: Math.max(h, Math.min(innerHeight - h, y + (side * el.offsetHeight) / 2)), s: 0.7 });
    void this.to(el, { o: 1, s: 1 }, 200, POP);
    return el;
  }
  /** Fly something into a place on the page (a button, a slot) and let go of it there. */
  async home(el: Actor, at: DOMRect | null, ms = 380, up = 20): Promise<void> {
    if (at?.width && !this.soft) { const c = centre(at); await this.arc(el, { ...c, s: Math.min(el._p.s, (at.height / (el.offsetHeight || 1)) * 0.9), o: 0.35 }, ms, up); } else await this.to(el, { o: 0 }, 260);
    el.remove();
  }
}

/** The first of these on the page that can be seen. */
export function spot(...selectors: string[]): DOMRect | null {
  for (const s of selectors) for (const el of document.querySelectorAll<HTMLElement>(s)) { const r = el.getBoundingClientRect(); if (r.width && r.height) return r; }
  return null;
}
/** A size for effects that stand in the middle of the window. */
export const middleZ = (): number => Math.max(0.8, Math.min(2.2, innerWidth / 380, innerHeight / 300));
export { centre };
