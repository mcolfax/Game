// Fit the whole game inside the window, like a game stage, on every screen.
//
// Held sideways (any desktop window, a Steam Deck, a tablet or phone in landscape) the game is laid out on a
// stage that matches the window's shape and is scaled to fill it exactly, so nothing ever needs a page
// scroll. Big screens use a 1440×900 stage; small ones (a phone on its side) a compact 1024×640 one, so
// text stays readable. Phones held upright are asked which way the player wants to hold them, until they choose
// upright play (there or in the main menu); upright play (and tall tablets) use the responsive layout instead.
import { S, saveSettings } from './store';
import { canFullscreen, inApp, setFullscreen } from './native';

export const STAGE_W = 1440;
export const STAGE_H = 900;
const SMALL_W = 1024;
const SMALL_H = 640;
/**
 * Below this scale the big stage's text gets too small, so the compact stage (bigger text) takes over.
 * Auto switches as soon as the big stage would shrink at all: a Steam Deck (1280×800) or a laptop window
 * then shows the compact stage at 1.25×. "Large" always uses the compact stage; "Normal" keeps the big one
 * down to 0.66×, as before.
 */
function minScale(): number {
  return S.ui.textSize === 'large' ? Infinity : S.ui.textSize === 'normal' ? 0.66 : 0.99;
}

let scale = 1;
// The safety net (fitText): text steps down from the stage's chosen size until nothing that must not scroll does.
// It only ever steps down for a given window, so text never jumps back and forth; a new window size starts again.
// Each kind of screen keeps its own step, so a tight main menu does not shrink the board or the market.
let baseFont = 16;
let shrinks: Record<string, number> = {};
let fitKey = '';
const screenKind = (): string => {
  const el = document.querySelector('#app > .screen');
  return el ? (['play', 'shop', 'title', 'end', 'menu-screen'].find((k) => el.classList.contains(k)) ?? 'other') : 'none';
};
const SHRINK_STEP = 0.03;
const SHRINK_MIN = 0.85;

/**
 * Pixel-crisp scaling. A fractional scale (say 1.25) smears every 1px and 2px line of the pixel art and the panel
 * outlines. So the stage scale is rounded DOWN to a step of half a device pixel per art pixel (1, 1.5, 2, ...) and the
 * layout simply gets that much more room: the layout is window / scale, so it still fills the window, with no bars.
 * Panel outlines are 2px and bevels 4px, all even, so they stay whole at the half steps too. Below 1 the stage is
 * shrinking a layout that is already compact, so it is left alone, as is any result that would waste over a third.
 */
export function snapScale(raw: number, dpr = 1, crisp = true): number {
  if (!crisp || raw < 1) return raw;
  const d = Math.max(1, dpr);
  const snapped = Math.floor(raw * d * 2) / (2 * d);
  return snapped >= 1 && snapped >= raw * 0.66 ? snapped : raw;
}

// The stylesheet's width breakpoints (phones, small windows) are written against the window's width. On the stage
// the layout is at least 1024 wide whatever the window is, so each width-only media rule is re-pointed at the
// stage's layout width instead (and restored when the stage is off).
type WidthRule = { rule: CSSMediaRule; text: string; conds: [string, number][] };
let widthRules: WidthRule[] | null = null;
function collectWidthRules(): WidthRule[] {
  const out: WidthRule[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSMediaRule)) continue;
      const text = rule.media.mediaText;
      if (text.includes(',')) continue;
      const parts = text.split(/\s+and\s+/i);
      const conds = parts.map((p) => /^\(\s*(min|max)-width:\s*(\d+(?:\.\d+)?)px\s*\)$/i.exec(p.trim()));
      if (!conds.length || conds.some((c) => !c)) continue;
      out.push({ rule, text, conds: conds.map((c) => [c![1].toLowerCase(), Number(c![2])]) });
    }
  }
  return out;
}
function pointWidthRules(layoutWidth: number | null): void {
  widthRules ??= collectWidthRules();
  for (const w of widthRules) {
    const want = layoutWidth === null ? w.text
      : w.conds.every(([k, n]) => (k === 'min' ? layoutWidth >= n : layoutWidth <= n)) ? 'all' : 'not all';
    if (w.rule.media.mediaText !== want) w.rule.media.mediaText = want;
  }
}

/** The stage's current scale (1 when the stage is off). Layout px × scale = screen px. */
export function stageScale(): number {
  return scale;
}

/** A phone (not a tablet): a touch screen whose short side is phone-sized. */
export function isPhone(): boolean {
  return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 540;
}

export function fitStage(app: HTMLElement): void {
  const iw = window.innerWidth;
  const ih = window.innerHeight;
  const root = document.documentElement;
  const phone = isPhone();
  const upright = ih > iw;
  root.classList.toggle('phone', phone);
  root.classList.toggle('turn-phone', phone && upright && !S.ui.portrait);
  const staged = iw >= ih * 0.95 && !(phone && upright);
  if (!staged) {
    scale = 1;
    root.classList.remove('staged', 'stage-small', 'roomy');
    root.style.removeProperty('font-size');
    app.style.cssText = '';
    root.style.removeProperty('--sh');
    pointWidthRules(null);
    return;
  }
  scale = Math.min(iw / STAGE_W, ih / STAGE_H);
  const small = scale < minScale();
  if (small) scale = Math.min(iw / SMALL_W, ih / SMALL_H);
  const raw = scale;
  scale = snapScale(scale, window.devicePixelRatio || 1, S.ui.crisp);
  const w = iw / scale;
  const h = ih / scale;
  root.classList.add('staged');
  root.classList.toggle('stage-small', small);
  // Snapping down makes everything a little smaller than the window could show, so text takes that back
  // (up to a quarter), plus a touch extra: the stage's text was reported as small on a handheld.
  const zoom = Math.min(1.25, Math.max(1, raw / scale)) * 1.06;
  baseFont = 16 * zoom;
  const key = `${iw}x${ih}|${small}|${S.ui.textSize}|${S.ui.crisp}`;
  if (key !== fitKey) { fitKey = key; shrinks = {}; }
  root.style.fontSize = `${(baseFont * (shrinks[screenKind()] ?? 1)).toFixed(2)}px`;
  // Windows with room to spare in both directions (a Steam Deck at 1280x800, any desktop window) get roomier panels.
  root.classList.toggle('roomy', w >= 1200 && h >= 790);
  root.style.setProperty('--sh', `${h}px`);
  pointWidthRules(w);
  app.style.cssText = `width:${w}px;height:${h}px;transform:scale(${scale});`;
}

/** The parts of a screen that must never scroll on the stage (lists inside windows may; these may not). */
const NO_SCROLL = '.screen.title, .screen.play, .screen.shop, .screen.play > .panel, .screen.shop .panel, .screen.shop .market';

/**
 * After a redraw: if anything that must not scroll would, step the text down a little until it fits (or the floor
 * is reached). Window shapes vary endlessly (full screen, a window with a title bar, a menu bar, a Dock), and the
 * stage picks its text size from the window alone, so this catches what that estimate misses.
 */
export function fitText(): void {
  const root = document.documentElement;
  if (!root.classList.contains('staged')) return;
  const kind = screenKind();
  let shrink = shrinks[kind] ?? 1;
  const size = `${(baseFont * shrink).toFixed(2)}px`;
  if (root.style.fontSize !== size) root.style.fontSize = size; // a different screen than last time: its own size
  const over = () => Array.from(document.querySelectorAll<HTMLElement>(NO_SCROLL)).some((el) => el.scrollHeight > el.clientHeight + 1);
  while (shrink > SHRINK_MIN && over()) {
    shrink = Math.max(SHRINK_MIN, shrink - SHRINK_STEP);
    root.style.fontSize = `${(baseFont * shrink).toFixed(2)}px`;
  }
  shrinks[kind] = shrink;
}

/**
 * Phones held upright (and other narrow windows): the Loom is sized so the whole round, from the top bar down to the
 * hand, fits the screen and no row of it hides behind the pinned hand bar. The stylesheet works the cells out from the
 * screen's height; this measures everything else in the column (--fit-chrome). Every other row keeps one height while
 * a round is played, so this settles in one pass and the Loom does not change size under the player's finger.
 */
export function fitUpright(): void {
  const root = document.documentElement;
  const play = document.querySelector<HTMLElement>('#app > .screen.play');
  if (root.classList.contains('staged') || !matchMedia('(max-width: 640px)').matches) {
    root.style.removeProperty('--fit-chrome');
    return;
  }
  const board = play?.querySelector<HTMLElement>('.board');
  const cell = board?.querySelector<HTMLElement>('.loom .cell');
  const hand = play?.querySelector<HTMLElement>('.handbar');
  if (!play || !board || !cell || !hand) return;
  // Where the hand bar's bottom edge would be if it were not pinned: it follows the row with Patterns and Bag.
  let above = board.getBoundingClientRect().bottom;
  for (const b of play.querySelectorAll<HTMLElement>('.panel.right > .side-btn')) above = Math.max(above, b.getBoundingClientRect().bottom);
  const css = getComputedStyle(play);
  const bottom = above + window.scrollY + (parseFloat(css.rowGap) || 0) + hand.offsetHeight + (parseFloat(css.paddingBottom) || 0);
  const chrome = `${Math.ceil(bottom - 3 * cell.getBoundingClientRect().height)}px`;
  if (root.style.getPropertyValue('--fit-chrome') !== chrome) root.style.setProperty('--fit-chrome', chrome);
}

/**
 * Full screen and held sideways, like a native game. Android can do both from a page (after a tap); an iPhone can do
 * neither, so false means the player has to turn the phone themselves.
 */
async function holdSideways(): Promise<boolean> {
  if (inApp || !canFullscreen()) return false;
  await setFullscreen(true);
  const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  if (!o?.lock) return false;
  return o.lock('landscape').then(() => true, () => false);
}

/**
 * The card shown over the game while a phone is held upright, until the player picks a way to hold it. Neither way is
 * the "right" one: sideways shows the whole table at once, upright gives bigger tiles and plays with one hand.
 */
function turnCard(onChange: () => void): void {
  const el = document.createElement('div');
  el.id = 'turn-phone';
  el.innerHTML = `<div class="turn-inner">
    <h2>Sideways or upright?</h2>
    <div class="turn-choices">
      <button class="side-btn turn-choice" data-turn="sideways"><span class="turn-icon side" aria-hidden="true"><i></i></span><b>Sideways</b><small>The whole table at once</small></button>
      <button class="side-btn turn-choice" data-turn="upright"><span class="turn-icon" aria-hidden="true"><i></i></span><b>Upright</b><small>Bigger tiles, one hand</small></button>
    </div>
    <p class="turn-hint" role="status"></p>
    <small>You can change this later in the main menu.</small>
  </div>`;
  el.querySelector('[data-turn="upright"]')!.addEventListener('click', () => {
    S.ui.portrait = true;
    saveSettings();
    onChange();
  });
  // Turning the phone hides the card by itself (see fitStage). If it is still upright a moment later (the page could
  // not turn it, or said it did and nothing happened), ask the player to turn it.
  el.querySelector('[data-turn="sideways"]')!.addEventListener('click', () => {
    void holdSideways().then((held) => setTimeout(() => {
      if (document.documentElement.classList.contains('turn-phone')) el.querySelector('.turn-hint')!.textContent = 'Now turn your phone on its side.';
    }, held ? 800 : 0));
  });
  document.body.appendChild(el);
}

export function initStage(app: HTMLElement, onChange: () => void = () => undefined): void {
  const refit = () => { fitStage(app); onChange(); };
  turnCard(refit);
  fitStage(app);
  let raf = 0;
  const later = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(refit); };
  window.addEventListener('resize', later);
  screen.orientation?.addEventListener?.('change', later);

  // Phones (Android) already held sideways: the first tap goes fullscreen and holds landscape, like a native game.
  // iPhones can't do either from a web page. A tap on the turn card is left to the card: this runs before its buttons'
  // clicks, so it used to lock the screen sideways even when the tap was "Play upright".
  if (!inApp) {
    const first = (e: PointerEvent) => {
      if (!isPhone() || S.ui.portrait || !canFullscreen()) return;
      if (e.target instanceof Element && e.target.closest('#turn-phone')) return;
      window.removeEventListener('pointerup', first, true);
      void holdSideways();
    };
    window.addEventListener('pointerup', first, true);
  }
}

/** Re-fit now (after the upright-play setting changes). */
export function refitStage(): void {
  const app = document.getElementById('app');
  if (app) fitStage(app);
}
