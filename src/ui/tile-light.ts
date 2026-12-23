// Special tiles answer the light, each the way its material would: gold sweeps, glass throws a glint (and splits it
// along its base), embers breathe, a lucky tile's dew sparkles, iron takes a highlight and wet ink shines.
//
//  - One light hangs over the table. Every few seconds it swings across the Loom and the hand and stops; the pointer
//    takes hold of it; and a line that scores flashes its tiles.
//  - It is drawn in the tile's own 28 x 30 art pixels, on a small canvas the tile's markup carries, so it fits a tile
//    at any size. It never covers the number, the suit or the enhancement's mark (`Keep`, tile-light-art.ts); a seal sits above it.
//  - Below Full motion nothing is drawn: the tile's sprite carries a still highlight (stillTile), as it does everywhere
//    outside the Loom and the hand.
//
// Cost: one timer for all the tiles, 12 steps a second at most. A canvas is only touched when its picture changes, the
// timer stops while the light hangs still (embers alone wake it 6 times a second), and nothing is drawn under an open
// window or while a Tally plays, but for the flash. The layout is read once per swing, never per step.
import { reducedMotion } from './a11y';
import { FRAME, tallySpeed } from './motion';
import { TH, TW, type FaceSuit } from './pixel-tiles';
import { FAR_L, FAR_R, STILL, BREATH, sheetOf, tileLight, type LitEnh } from './tile-light-art';

const REST = 6000;      // ms the light hangs still between two swings
const SWING = 3400;     // ms a swing takes
const REACH = 0.55;     // light steps per art pixel between the light and the tile
const EMBER = 2;        // clock steps per ember picture

interface Lit { cv: HTMLCanvasElement; ctx: CanvasRenderingContext2D; suit: FaceSuit; rank: number; enh: LitEnh; cell: number; x: number; y: number; u: number; shown: string; flash: number }
let live: Lit[] = [];
const known = new WeakMap<HTMLCanvasElement, Lit>();
let timer = 0, due = 0, last = 0, step = 0, started = false, placed = false;
/** The light: where it hangs (CSS px; null before it first moves), how much its height counts, and the swing it is on. */
const light = { x: null as number | null, y: 0, tilt: 0, from: 0, to: 0, tilt0: 0, since: -1, next: 0 };
let pointer: { x: number; y: number } | null = null;

function wake(ms: number) {
  const at = performance.now() + ms;
  if (timer && due <= at) return;
  clearTimeout(timer);
  due = at;
  timer = window.setTimeout(tick, ms);
}
function sleep() { clearTimeout(timer); timer = 0; }

/** Where the tiles are. Read at the start of a swing and when the pointer moves after a redraw, not on every step. */
function measure() {
  if (placed) return;
  placed = true;
  for (const l of live) {
    const r = l.cv.getBoundingClientRect();
    l.x = r.left; l.y = r.top + r.height / 2; l.u = r.width / TW || 1;
  }
}

function place(l: Lit): number {
  if (light.x === null) return FAR_L;
  const o = ((light.x - l.x) * REACH + (light.y - l.y) * 0.3 * light.tilt) / l.u;
  return Math.round(Math.max(FAR_L, Math.min(FAR_R, o)));
}

function paint(l: Lit, o: number, t: number, flash: boolean) {
  const key = `${o}|${t}|${flash}`;
  if (l.shown === key) return;
  l.shown = key;
  const d = tileLight(l.suit, l.rank, l.enh, o, t, flash);
  // The sprite below holds the still highlight: show the bare art again wherever that is lit and this is not.
  const sheet = sheetOf(l.suit, l.rank, l.enh);
  const still = (sheet.still ??= tileLight(l.suit, l.rank, l.enh, STILL));
  for (let i = 0; i < d.length; i += 4) if (!d[i + 3] && still[i + 3]) d.set(sheet.art.d.subarray(i, i + 4), i);
  l.ctx.putImageData(new ImageData(d, TW, TH), 0, 0);
}

const FLASH = 420; // ms at normal speed
function draw(now: number) {
  const beat = Math.floor(step / EMBER) * EMBER % BREATH;
  for (const l of live) {
    const k = l.flash >= 0 ? (now - l.flash) / Math.max(200, FLASH / tallySpeed()) : 1;
    if (k >= 1) l.flash = -1;
    const flash = k < 1;
    paint(l, flash ? Math.round(-12 + 46 * k) : place(l), l.enh === 'ember' ? beat : 0, flash);
  }
}

function tick() {
  timer = 0;
  if (document.hidden || !live.length || reducedMotion()) return; // (woken by the next redraw, or when the window shows again)
  const now = performance.now(), flashing = live.some((l) => l.flash >= 0);
  // Under a window (its backdrop would blur every change again) and while the score plays, all but a flash holds still.
  const held = document.documentElement.classList.contains('tallying') || !!document.querySelector('.overlay');
  if (held && !flashing) { pointer = null; light.since = -1; light.next = Math.max(light.next, now + 1500); last = now; wake(400); return; }
  last = now;
  if (!held) {
    step++;
    if (pointer) {
      measure();
      light.x = pointer.x; light.y = pointer.y; light.tilt = 1; light.since = -1; light.next = now + REST;
      pointer = null;
    } else if (light.since < 0 && now >= light.next) {
      placed = false; measure();
      const u = live[0].u, l = Math.min(...live.map((t) => t.x)) - 60 * u, r = Math.max(...live.map((t) => t.x)) + 95 * u;
      light.from = light.x ?? l;
      light.to = light.from > (l + r) / 2 ? l : r; // swings to the far side
      light.tilt0 = light.tilt; light.since = now;
    }
    if (light.since >= 0) {
      const k = Math.min(1, (now - light.since) / SWING);
      light.x = light.from + (light.to - light.from) * k;
      light.tilt = light.tilt0 * Math.max(0, 1 - 3 * k);
      if (k >= 1) { light.since = -1; light.next = now + REST; }
    }
  }
  draw(now);
  if (light.since >= 0 || live.some((l) => l.flash >= 0)) wake(FRAME);
  else if (held) wake(400);
  else wake(Math.min(Math.max(FRAME, light.next - now), live.some((l) => l.enh === 'ember') ? FRAME * EMBER : Infinity));
  if (light.since < 0 && live.some((l) => l.enh === 'ember')) step++; // (resting embers take two steps at a time)
}

function start() {
  started = true;
  light.next = performance.now() + 1500;
  document.addEventListener('pointermove', (e) => {
    if (!live.length || reducedMotion()) return;
    pointer = { x: e.clientX, y: e.clientY };
    wake(Math.max(0, FRAME - (performance.now() - last)));
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && live.length) wake(0); });
  addEventListener('resize', () => { placed = false; });
}

/** After each redraw: find the special tiles on screen, and draw any that is new before it is first seen. */
export function lightTiles(): void {
  const still = reducedMotion();
  live = [];
  for (const cv of Array.from(document.querySelectorAll<HTMLCanvasElement>('#app .tile-light'))) {
    let l = known.get(cv);
    if (!l) {
      const ctx = cv.getContext('2d', { willReadFrequently: true }); // (kept in memory: far too small to be worth the GPU)
      if (!ctx) continue;
      const [suit, rank, enh] = cv.dataset.light!.split('-');
      const cell = cv.closest<HTMLElement>('[data-lcell]');
      l = { cv, ctx, suit: suit as FaceSuit, rank: Number(rank), enh: enh as LitEnh, cell: cell ? Number(cell.dataset.lcell) : -1, x: 0, y: 0, u: 1, shown: '', flash: -1 };
      known.set(cv, l);
    }
    if (still && l.shown) { l.ctx.clearRect(0, 0, TW, TH); l.shown = ''; } // the sprite's own still highlight shows
    live.push(l);
  }
  placed = false;
  if (!live.length || still) { sleep(); return; }
  if (!started) start();
  if (live.some((l) => !l.shown)) { measure(); draw(performance.now()); }
  wake(FRAME);
}

/** The special tiles on these Loom cells flash: their line scores. */
export function flashTiles(cells: readonly number[]): void {
  if (reducedMotion()) return;
  const now = performance.now();
  const hit = live.filter((l) => cells.includes(l.cell));
  for (const l of hit) l.flash = now;
  if (hit.length) wake(0);
}
