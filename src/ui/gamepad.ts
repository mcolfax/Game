// Gamepad support (standard mapping: Xbox / PlayStation / Switch Pro / Steam Deck).
// The D-pad or left stick moves a highlight between everything clickable on screen
// (spatial navigation), A presses it, B backs out, and the face buttons double as shortcuts:
//   A  press the highlighted button / tile / cell     B  close a sheet, or put picked tiles back (Escape)
//   Y  Burn the selected tiles                        X  Tally
//   LB / RB  previous / next tile in hand             Start  pause menu
//   Hold A on a tile (or anything with a description) to read it; let go and it closes. A quick tap still presses it.
//   Right stick scrolls a long sheet (rules, bag, settings); so does pushing past its last button
//   Up / Down past the last (first) option of a menu or sheet wraps round to the first (last)
//   On a settings row the highlight takes the whole row: A steps to the next choice, Left / Right to the one on that side
// Works on every screen, because every interactive element carries a `data-act`.

import { entrancePad } from './collector-entrance';
import { S } from './store';
import { sfx } from './audio';
import { racksOpen } from './rack-view';
import { stepChoice } from './set-row';

// (The pack reveal's and the Toss's skip layers cover the whole window while they play; they are not buttons to land the highlight on.)
const FOCUSABLE = '[data-act]:not([disabled]):not(.overlay):not([data-act="close-bg"]):not(.pk-skipper):not(.ts-skipper):not(.seg-btn)';
const STICK = 0.5;
const REPEAT_DELAY = 320;
const REPEAT_RATE = 110;
const HOLD_MS = 500; // how long A is held before the description shows

type Dir = 'up' | 'down' | 'left' | 'right';

let focusKey: string | null = null;
let active = false;
/** Told about any controller press (the first one starts the music, which needs a user gesture). */
let onActivity: () => void = () => undefined;
let raf = 0;
const held = new Map<string, number>();

/** A stable identity for an element across re-renders (the DOM is rebuilt on every change). */
function keyOf(el: HTMLElement): string {
  const d = el.dataset;
  return [d.act, d.i, d.id, d.uid, d.n, d.cell, d.key, d.val, d.from, d.idx, d.tc].join('|'); // key / val tell the settings buttons apart
}

function visible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const st = getComputedStyle(el);
  return st.visibility !== 'hidden' && st.display !== 'none';
}

/** A printed card (share-card.ts) sits over the whole game, outside #app: while it is up, only its own buttons count. */
const shareCard = (): HTMLElement | null => document.querySelector<HTMLElement>('.tcard-fx');

/** Candidates are limited to the top sheet when one is open, so the pad never wanders behind it. */
function candidates(): HTMLElement[] {
  const card = shareCard();
  if (card) return [...card.querySelectorAll<HTMLElement>('[data-tc]')].filter(visible);
  const overlays = document.querySelectorAll<HTMLElement>('#app .overlay');
  const scope: ParentNode = overlays.length ? overlays[overlays.length - 1] : document;
  // The update banner (updater.ts) sits above everything, sheets included, so its buttons always count.
  const banner = overlays.length ? [...document.querySelectorAll<HTMLElement>(`#update-banner ${FOCUSABLE}`)] : [];
  const all = [...scope.querySelectorAll<HTMLElement>(FOCUSABLE), ...banner].filter(visible);
  // (racks opened large cover the board: stay on them and their details box)
  return racksOpen() ? all.filter((el) => el.closest('.topbar, .tr-pop, .sp-pop, #update-banner')) : all;
}

function current(): HTMLElement | null {
  if (!focusKey) return null;
  return candidates().find((el) => keyOf(el) === focusKey) ?? null;
}

function paint(announce = false): void {
  document.querySelectorAll('.pad-focus').forEach((e) => e.classList.remove('pad-focus'));
  if (!active) return;
  let el = current();
  if (!el) {
    // Default to the primary action, else the first thing on screen.
    // (Never the update banner: it can appear at any moment, and A must not restart the game by surprise.)
    const all = candidates().filter((e) => !e.closest('#update-banner'));
    const by = (sel: string) => all.find((e) => e.matches(sel));
    // On New Run the chosen satchel comes first, so one step right lands on its neighbour, not on Begin.
    el = by('.satchel.chosen') ?? by('.primary') ?? by('[data-act="hand"]') ?? by('[data-act="cell"]:not(.filled)') ?? all.find((e) => e.dataset.act !== 'menu') ?? null;
    focusKey = el ? keyOf(el) : null;
  }
  if (el) {
    el.classList.add('pad-focus');
    if (announce) { el.dispatchEvent(new CustomEvent('padfocus', { bubbles: true })); sfx.menu(); } // the title screen's Moon reacts to pad moves
    // Only follow the highlight when the player moved it. The default highlight (a sheet's "Got it" button sits at the
    // bottom of a long one) and re-renders must not scroll a sheet away from its top.
    if (announce) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function move(dir: Dir): void {
  const from = current();
  const all = candidates();
  if (!from) { paint(); return; }
  if ((dir === 'left' || dir === 'right') && from.matches('.set-row.pick')) { stepChoice(from, dir === 'left' ? -1 : 1); return; }
  const a = from.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
  // In a sheet or a menu list, Up / Down walk it row by row: the nearest row first, then the closest button in that row.
  // (Plain distance would skip a row whose buttons sit off to one side, such as a settings row under a tab.)
  if ((dir === 'up' || dir === 'down') && (document.querySelector('#app .overlay') || from.closest('.dawn-list'))) {
    const ahead = all.filter((el) => el !== from).map((el) => {
      const r = el.getBoundingClientRect();
      const dy = r.top + r.height / 2 - ay;
      return { el, along: dir === 'down' ? dy : -dy, across: Math.abs(r.left + r.width / 2 - ax), h: r.height };
    }).filter((c) => c.along > 4);
    if (ahead.length) {
      const near = Math.min(...ahead.map((c) => c.along));
      const band = Math.max(12, a.height * 0.6);
      const row = ahead.filter((c) => c.along < near + band).sort((x, y) => x.across - y.across);
      focusKey = keyOf(row[0].el); paint(true); return;
    }
  }
  for (const el of all) {
    if (el === from) continue;
    const b = el.getBoundingClientRect();
    const bx = b.left + b.width / 2, by = b.top + b.height / 2;
    const dx = bx - ax, dy = by - ay;
    const along = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
    const across = dir === 'left' || dir === 'right' ? Math.abs(dy) : Math.abs(dx);
    if (along <= 4) continue;
    // Prefer things straight ahead; sideways distance costs more than forward distance.
    const score = along + across * 2.5;
    if (score < bestScore) { bestScore = score; best = el; }
  }
  if (best) { focusKey = keyOf(best); paint(true); return; }
  if (dir !== 'up' && dir !== 'down') return;
  // Nothing further that way: scroll the open sheet instead (long rules have few buttons)...
  const down = dir === 'down';
  const sc = scroller(from);
  if (sc && (down ? sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2 : sc.scrollTop > 2)) { scrollSheet(down ? 0.4 : -0.4, true, from); return; }
  // ...and once it is at its end, wrap round: past the last option comes the first (and the other way up).
  const pool = from.closest('.dawn-list')
    ? [...from.closest('.dawn-list')!.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible)
    : document.querySelector('#app .overlay') ? all : [];
  const target = down ? pool[0] : pool[pool.length - 1];
  if (target && target !== from) {
    if (sc) sc.scrollTo({ top: down ? 0 : sc.scrollHeight }); // back to the start of the sheet, so the rows are where the walk expects them
    focusKey = keyOf(target); paint(true);
  }
}

function scrolls(el: HTMLElement): boolean {
  if (el.scrollHeight <= el.clientHeight + 2) return false;
  const oy = getComputedStyle(el).overflowY;
  return oy === 'auto' || oy === 'scroll';
}

/** What scrolls in the top sheet: the closest scrolling parent of the highlighted button, else any scrolling part of the
 *  sheet (the settings window keeps its title and tabs fixed and scrolls only the body). */
function scroller(from: HTMLElement | null): HTMLElement | null {
  const sheets = document.querySelectorAll<HTMLElement>('#app .overlay .sheet');
  const sh = sheets[sheets.length - 1];
  if (!sh) return null;
  for (let e: HTMLElement | null = from; e && e !== document.body; e = e.parentElement) {
    if (sh.contains(e) && scrolls(e)) return e;
    if (e === sh) break;
  }
  if (scrolls(sh)) return sh;
  return [...sh.querySelectorAll<HTMLElement>('*')].find(scrolls) ?? null;
}

/** Scroll the top sheet by a fraction of its height. */
function scrollSheet(frac: number, smooth = false, from: HTMLElement | null = current()): void {
  const sc = scroller(from);
  if (!sc) return;
  sc.scrollBy({ top: sc.clientHeight * frac, behavior: smooth ? 'smooth' : 'auto' });
}

/** A on something that has a description: a tap presses it (on release), a hold reads it (and releasing only closes it). */
let aHold: { t: number; shown: boolean } | null = null;
function pressA(now: number): void {
  const el = current();
  // Market wares open their own details box, and the main menu's rows act at once; the rest wait to see tap or hold.
  if (el && el.hasAttribute('data-tip') && !el.closest('.ware-slot') && !el.closest('.dawn-list')) aHold = { t: now, shown: false };
  else press();
}
function watchA(down: boolean, now: number): void {
  if (!aHold) return;
  if (!down) {
    const shown = aHold.shown;
    aHold = null;
    if (shown) document.dispatchEvent(new CustomEvent('padholdend')); else press();
  } else if (!aHold.shown && now - aHold.t > HOLD_MS) {
    aHold.shown = true;
    current()?.dispatchEvent(new CustomEvent('padhold', { bubbles: true }));
  }
}

function press(): void {
  // While a Tally plays, A hurries it (main.ts listens).
  if (S.ui.animating) { window.dispatchEvent(new CustomEvent('dttm:hurry')); }
  const el = current();
  // While a booster pack is opening or Glim's coin is in the air, A skips the show (a click anywhere does, for the mouse).
  const skip = document.querySelector<HTMLElement>('.pk-skipper, .ts-skipper, .sf-fx');
  if (skip && visible(skip)) { skip.click(); return; }
  // A market card that is already picked: A again goes straight to its Buy / Open button instead of closing the details.
  if (el?.classList.contains('ware') && el.closest('.ware-slot.open')) {
    // (The details box is lifted out of its slot to the top of the app so it can sit on screen, so look for it there.)
    const go = document.querySelector<HTMLButtonElement>('.ware-pop button[data-act^="buy"]');
    if (go) { if (!go.disabled) go.click(); return; }
  }
  if (el) el.click();
  else paint();
}

function key(k: string): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
}

/** Start: open (or close) the pause menu. Clicks a hidden button so main.ts's action handler runs. */
function pause(): void {
  if (document.querySelector('.sf-fx')) return; // a Fortune is changing tiles: it is over in a moment
  if (shareCard()) return;
  const b = document.createElement('button');
  b.dataset.act = 'pause';
  b.hidden = true;
  document.getElementById('app')?.appendChild(b);
  b.click();
  b.remove();
}

function cycleHand(step: 1 | -1): void {
  const hand = candidates().filter((e) => e.dataset.act === 'hand');
  if (!hand.length) return;
  const i = hand.findIndex((e) => keyOf(e) === focusKey);
  const next = hand[(i + step + hand.length) % hand.length];
  focusKey = keyOf(next);
  paint();
}

// Buttons in the standard mapping.
const BTN = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, START: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 } as const;

function edge(name: string, down: boolean, repeat: boolean, fire: () => void, now: number): void {
  if (!down) { held.delete(name); return; }
  const since = held.get(name);
  if (since === undefined) { held.set(name, now); fire(); return; }
  if (repeat && now - since > REPEAT_DELAY) { held.set(name, now - REPEAT_DELAY + REPEAT_RATE); fire(); }
}

function poll(now: number): void {
  const pads = navigator.getGamepads?.() ?? [];
  const pad = [...pads].find((p) => p && p.connected);
  if (!pad) { raf = 0; return; }
  const b = (i: number) => !!pad.buttons[i]?.pressed;
  const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
  const ry = pad.axes[3] ?? 0;
  const any = pad.buttons.some((x) => x.pressed) || Math.abs(ax) > STICK || Math.abs(ay) > STICK || Math.abs(ry) > STICK;
  if (Math.abs(ry) > 0.2) scrollSheet(ry * 0.03);
  if (any) onActivity();
  // A Collector's entrance takes every button: a fresh press skips it, and does nothing else.
  const fresh = Object.values(BTN).filter((i) => b(i) && !held.has(`b${i}`));
  if (entrancePad(fresh.length > 0)) { fresh.forEach((i) => held.set(`b${i}`, now)); raf = requestAnimationFrame(poll); return; }
  if (any && !active) { active = true; document.documentElement.classList.add('pad'); paint(); held.clear(); for (let i = 0; i < pad.buttons.length; i++) if (pad.buttons[i].pressed) held.set(`b${i}`, now); }
  else if (active) {
    edge('up', b(BTN.UP) || ay < -STICK, true, () => move('up'), now);
    edge('down', b(BTN.DOWN) || ay > STICK, true, () => move('down'), now);
    edge('left', b(BTN.LEFT) || ax < -STICK, true, () => move('left'), now);
    edge('right', b(BTN.RIGHT) || ax > STICK, true, () => move('right'), now);
    edge(`b${BTN.A}`, b(BTN.A), false, () => pressA(now), now);
    watchA(b(BTN.A), now);
    edge(`b${BTN.B}`, b(BTN.B), false, () => key('Escape'), now);
    // Settings > Swap X / Y, for a Deck whose layer above the browser has the two the wrong way round.
    const sw = S.ui.swapXY;
    edge(`b${BTN.X}`, b(sw ? BTN.Y : BTN.X), false, () => key(' '), now);
    edge(`b${BTN.Y}`, b(sw ? BTN.X : BTN.Y), false, () => key('b'), now);
    edge(`b${BTN.LB}`, b(BTN.LB), true, () => cycleHand(-1), now);
    edge(`b${BTN.RB}`, b(BTN.RB), true, () => cycleHand(1), now);
    edge(`b${BTN.START}`, b(BTN.START), false, pause, now);
  }
  raf = requestAnimationFrame(poll);
}

/** Call after every render so the highlight follows the rebuilt DOM. */
export function padAfterRender(): void {
  if (active) paint();
}

export function initGamepad(activity?: () => void): void {
  if (activity) onActivity = activity;
  const start = () => { if (!raf) raf = requestAnimationFrame(poll); };
  addEventListener('gamepadconnected', start);
  // The mouse or touch takes over again: hide the highlight until the pad is used.
  const stop = () => { if (active) { active = false; document.documentElement.classList.remove('pad'); paint(); } };
  addEventListener('pointerdown', stop, true);
  addEventListener('mousemove', (e) => { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 4) stop(); }, true);
  if ([...(navigator.getGamepads?.() ?? [])].some((p) => p?.connected)) start();
}
