// Gamepad support (standard mapping: Xbox / PlayStation / Switch Pro / Steam Deck).
// The D-pad or left stick moves a highlight between everything clickable on screen
// (spatial navigation), A presses it, B backs out, and the face buttons double as shortcuts:
//   A  press the highlighted button / tile / cell     B  close a sheet, or put picked tiles back (Escape)
//   Y  Burn the selected tiles                        X  Tally
//   LB / RB  previous / next tile in hand             Start  pause menu
//   Right stick scrolls a long sheet (rules, bag); so does pushing past its last button
// Works on every screen, because every interactive element carries a `data-act`.

const FOCUSABLE = '[data-act]:not([disabled]):not(.overlay):not([data-act="close-bg"])';
const STICK = 0.5;
const REPEAT_DELAY = 320;
const REPEAT_RATE = 110;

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
  return [d.act, d.i, d.id, d.uid, d.n, d.cell].join('|');
}

function visible(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const st = getComputedStyle(el);
  return st.visibility !== 'hidden' && st.display !== 'none';
}

/** Candidates are limited to the top sheet when one is open, so the pad never wanders behind it. */
function candidates(): HTMLElement[] {
  const overlays = document.querySelectorAll<HTMLElement>('#app .overlay');
  const scope: ParentNode = overlays.length ? overlays[overlays.length - 1] : document;
  return [...scope.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(visible);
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
    const all = candidates();
    const by = (sel: string) => all.find((e) => e.matches(sel));
    el = by('.primary') ?? by('[data-act="hand"]') ?? by('[data-act="cell"]:not(.filled)') ?? all.find((e) => e.dataset.act !== 'menu') ?? null;
    focusKey = el ? keyOf(el) : null;
  }
  if (el) {
    el.classList.add('pad-focus');
    if (announce) el.dispatchEvent(new CustomEvent('padfocus', { bubbles: true })); // the title screen's Moon reacts to pad moves
    // Only follow the highlight when the player moved it. The default highlight (a sheet's "Got it" button sits at the
    // bottom of a long one) and re-renders must not scroll a sheet away from its top.
    if (announce) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

function move(dir: Dir): void {
  const from = current();
  const all = candidates();
  if (!from) { paint(); return; }
  const a = from.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best: HTMLElement | null = null;
  let bestScore = Infinity;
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
  // Nothing further that way: scroll the open sheet instead (long rules have few buttons).
  if (dir === 'up' || dir === 'down') scrollSheet(dir === 'up' ? -0.4 : 0.4, true);
}

/** Scroll the top sheet by a fraction of its height. */
function scrollSheet(frac: number, smooth = false): void {
  const sheets = document.querySelectorAll<HTMLElement>('#app .overlay .sheet');
  const sh = sheets[sheets.length - 1];
  if (!sh || sh.scrollHeight <= sh.clientHeight) return;
  sh.scrollBy({ top: sh.clientHeight * frac, behavior: smooth ? 'smooth' : 'auto' });
}

function press(): void {
  const el = current();
  if (el) el.click();
  else paint();
}

function key(k: string): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
}

/** Start: open (or close) the pause menu. Clicks a hidden button so main.ts's action handler runs. */
function pause(): void {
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
  if (any && !active) { active = true; document.documentElement.classList.add('pad'); paint(); held.clear(); for (let i = 0; i < pad.buttons.length; i++) if (pad.buttons[i].pressed) held.set(`b${i}`, now); }
  else if (active) {
    edge('up', b(BTN.UP) || ay < -STICK, true, () => move('up'), now);
    edge('down', b(BTN.DOWN) || ay > STICK, true, () => move('down'), now);
    edge('left', b(BTN.LEFT) || ax < -STICK, true, () => move('left'), now);
    edge('right', b(BTN.RIGHT) || ax > STICK, true, () => move('right'), now);
    edge(`b${BTN.A}`, b(BTN.A), false, press, now);
    edge(`b${BTN.B}`, b(BTN.B), false, () => key('Escape'), now);
    edge(`b${BTN.X}`, b(BTN.X), false, () => key(' '), now);
    edge(`b${BTN.Y}`, b(BTN.Y), false, () => key('b'), now);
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
