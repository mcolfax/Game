// The keyboard on the top bar's racks, the market's wares and held Fortunes, the choices in an opened booster pack and the
// tiles of the eraser's window. All of them are focusable (role="button" or a button), but the game redraws its page on every change and Space and Enter also Tally, so these things
// are looked after here:
//   - heldPress(): a held Enter or Space acts once in the market, on every button, until it is let go.
//   - rackKey(): Space and Enter on a focused slot do what a click on it does, and nothing else. Tab from an open slot
//     goes into its details box (which sits at the end of the page or on the counter, far from its slot in the tab order),
//     and stays inside an opened pack until the pack is closed.
//   - keepRackFocus(): the focus is put back after a redraw replaced the focused slot, or its details box. A bought ware
//     hands it to the next one for sale, a used or sold Fortune to the next one held, a pack to its choices, and a closed
//     pack back to the market.
//   - eraserKey(): the same for the window that erases a tile. It opens with the focus on the window itself, not on a tile,
//     so a second press of the key that opened it erases nothing.
// Only focus the keyboard put there counts: after a mouse click on a trinket, Space still Tallies.

const WARE = '.mkt .ware[tabindex]';
/** A Fortune held in the market's own tray (not the tray in an opened pack, nor the one beside the Loom). */
const FORTUNE = '.market-right .fortune[data-act]';
const SLOT = `.rail > .trinket[tabindex], .shelf > .sp-slot[tabindex], ${FORTUNE}, ${WARE}`;
const POP = '.tr-pop, .sp-pop, .ware-pop, .fortune-panel';
/** Each kind of slot: how to tell it, the one that is open, and where its details box is. */
const KINDS = [
  { is: '.trinket', open: '.rail > .trinket.open', pop: '.tr-pop' },
  { is: '.sp-slot', open: '.shelf > .sp-slot.open', pop: '.sp-pop' },
  { is: '.ware', open: '.mkt .ware-slot.open > .ware', pop: '.ware-pop' },
  { is: '.fortune', open: '.market-right .fortune.open', pop: '.fortune-panel' },
];

let mouseDown = false;
let byMouse = false;
addEventListener('mousedown', () => { mouseDown = true; }, true);
addEventListener('mouseup', () => { mouseDown = false; }, true);
addEventListener('keydown', () => { mouseDown = false; }, true);
addEventListener('focusin', () => { byMouse = mouseDown; }, true);
/** A Space that was used up here: letting it go must not press the button the focus is on. */
let spent = false;
addEventListener('keyup', (e) => {
  if (e.key === ' ' && spent) e.preventDefault();
  if (e.key === ' ') spent = false;
}, true);

/** The repeats of an Enter or Space that is being held down. They do nothing, wherever the focus is by then: the browser
 *  would press a focused button again for each one, and the focus moves on when something is bought or sold. */
export function heldPress(e: KeyboardEvent): boolean {
  if (!e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return false;
  if (e.key === 'Enter' || e.target !== document.body) e.preventDefault(); // (Space on nothing still scrolls the page)
  return true;
}

const slotId = (el: HTMLElement): string => (el.matches('.trinket') ? `t${el.dataset.uid}` : el.matches('.fortune') ? `f${el.dataset.i}` : `s${el.dataset.id}`);
const slots = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(SLOT)];
const buttons = (pop: Element | null): HTMLElement[] => [...(pop?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [])];
const openSlot = (pop: Element): HTMLElement | null => document.querySelector<HTMLElement>(KINDS.find((k) => pop.matches(k.pop))!.open);
const popOf = (slot: HTMLElement): Element | null => { const k = KINDS.find((x) => slot.matches(x.is))!; return slot.matches(k.open) ? document.querySelector(k.pop) : null; };

const packOpen = (): HTMLElement | null => document.querySelector<HTMLElement>('#app .pack-overlay');
/** The details box of a held Fortune opened inside the pack (popfit.ts hangs it off the page, outside the pack). */
const packPanel = (): HTMLElement | null => (packOpen() ? document.querySelector<HTMLElement>('.fortune-panel') : null);
/** What the keyboard is on inside an opened pack: a choice, a tile, or a button. */
const packAt = (): HTMLElement | null => {
  const el = document.activeElement;
  return !byMouse && el instanceof HTMLElement && (el.closest('.pack-overlay') || packPanel()?.contains(el)) ? el : null;
};
/** Everything Tab stops at inside `root`, in order. */
const stopsIn = (root: Element | null): HTMLElement[] => [...(root?.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex]') ?? [])]
  .filter((b) => b.tabIndex >= 0 && b.checkVisibility({ visibilityProperty: true }));
/** Tab goes round `list`; from anywhere else it comes in at its start (or, backwards, at its end). */
function tabRound(list: HTMLElement[], back: boolean): void {
  const i = list.indexOf(document.activeElement as HTMLElement);
  list[i < 0 ? (back ? list.length - 1 : 0) : (i + (back ? -1 : 1) + list.length) % list.length]?.focus();
}
/** Everything Tab stops at while a pack is open, in order: the pack, with an open Fortune's box after its Fortune, then
 *  the lesson's own buttons if there is one. */
function packStops(pack: HTMLElement): HTMLElement[] {
  const panel = packPanel(), list = stopsIn(pack);
  if (panel && !pack.contains(panel)) list.splice(list.findIndex((b) => b.matches('.fortune.open')) + 1 || list.length, 0, ...stopsIn(panel));
  return [...list, ...stopsIn(document.querySelector('#coach-root'))];
}
/** Tab in an open pack goes round inside it. From outside (nothing focused, or a button behind) it goes to the choice showing. */
function packTab(pack: HTMLElement, back: boolean): void {
  const list = packStops(pack), choice = openChoice();
  if (!back && choice && !list.includes(document.activeElement as HTMLElement)) choice.focus();
  else tabRound(list, back);
}
/** The choice whose details are showing. */
const openChoice = (): HTMLElement | null => document.querySelector<HTMLElement>('.pack-row .ware-slot.open > .ware');
/** Where in the market the keyboard was when it bought the pack that is open, or -1. */
let packFrom = -1;
/** The ware in place `i` if it is still for sale, else the next one that is, else the last one before it. */
function wareNear(i: number): HTMLElement | undefined {
  const all = [...document.querySelectorAll<HTMLElement>(WARE)], sale = all.filter((w) => w.dataset.act);
  return sale.find((w) => all.indexOf(w) >= i) ?? sale[sale.length - 1] ?? all[Math.max(0, i)];
}

/** The slot, or the button in a slot's details box, that the keyboard is on. */
function focused(): { slot: HTMLElement; button: HTMLElement | null } | null {
  const el = document.activeElement;
  if (byMouse || !(el instanceof HTMLElement)) return null;
  return slotAt(el);
}
function slotAt(el: HTMLElement): { slot: HTMLElement; button: HTMLElement | null } | null {
  if (el.matches(SLOT)) return { slot: el, button: null };
  const pop = el.closest(POP), slot = pop && openSlot(pop);
  return slot ? { slot, button: el } : null;
}

/** Enter or Space inside an opened pack. While it is still opening, a click lands on the layer that skips the show (and
 *  picks out the choice under it), so a key does the same. */
function packKey(e: KeyboardEvent, at: HTMLElement): boolean {
  const choice = at.matches('.ware') ? at : null, pick = choice ?? (at.matches('.tile') ? at : null);
  const skip = document.querySelector<HTMLElement>('.pk-skipper'), look = skip && getComputedStyle(skip);
  if (skip && look!.visibility !== 'hidden' && look!.display !== 'none') {
    e.preventDefault(); spent = e.key === ' ';
    const i = choice && choice !== openChoice() ? choice.dataset.i : undefined;
    skip.click();
    if (i !== undefined) document.querySelector<HTMLElement>(`[data-act="pack-opt"][data-i="${i}"]`)?.click();
    return true;
  }
  if (!pick) return true; // the browser presses the button
  e.preventDefault(); spent = e.key === ' ';
  if (pick.dataset.act) pick.click();
  return true;
}

/** The window that erases a tile, while it is open. */
const eraser = (): HTMLElement | null => document.querySelector<HTMLElement>('#app .erase-sheet');

/** Handle a key pressed while the eraser's window is open: Tab goes round inside it, and Enter or Space on a tile does what
 *  a click on it does, once. The browser presses Close, and Esc closes the window as it does any other. */
export function eraserKey(e: KeyboardEvent, busy: boolean): boolean {
  const win = eraser(), at = document.activeElement;
  if (!win || !(e.target instanceof Element) || e.target !== at || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (e.key === 'Tab') { e.preventDefault(); tabRound([...stopsIn(win), ...stopsIn(document.querySelector('#coach-root'))], e.shiftKey); return true; }
  if (byMouse || (e.key !== 'Enter' && e.key !== ' ') || !(at instanceof HTMLElement) || !win.contains(at) || !at.matches('.tile')) return false;
  e.preventDefault(); spent = e.key === ' ';
  if (!e.repeat && !busy) at.click();
  return true;
}

/** Handle a key pressed on a slot or in its details box. True when it was the slot's: the game's shortcuts skip it. */
export function rackKey(e: KeyboardEvent, o: { busy: boolean }): boolean {
  const press = e.key === 'Enter' || e.key === ' ';
  // (a controller's shortcuts arrive as key presses on the window: they are never the rack's)
  if (!(e.target instanceof Element) || e.target !== document.activeElement || e.ctrlKey || e.metaKey || e.altKey) return false;
  const pack = packOpen(), inPack = packAt();
  if (pack && e.key === 'Tab') { e.preventDefault(); packTab(pack, e.shiftKey); return true; }
  if (inPack) {
    if (!press) return false;
    if (o.busy) { e.preventDefault(); return true; }
    return packKey(e, inPack);
  }
  // (Tab goes into an open ware's box even when it was the mouse that opened it: that is the only way in from the keyboard)
  const el = document.activeElement as HTMLElement;
  // The round's Spirits button: without this, Enter and Space on it would Tally.
  if (press && !byMouse && el.matches('.sp-btn') && !document.querySelector('#app .overlay')) {
    e.preventDefault(); spent = e.key === ' ';
    if (!e.repeat && !o.busy) el.click();
    return true;
  }
  const at = focused() ?? (e.key === 'Tab' && el.matches(WARE) ? slotAt(el) : null);
  if (!at || document.querySelector('#app .overlay')) return false;
  const { slot, button } = at;
  if (e.key === 'Tab') {
    const list = buttons(popOf(slot));
    if (!button && !e.shiftKey && list.length) { e.preventDefault(); list[0].focus(); }
    else if (button && e.shiftKey && button === list[0]) { e.preventDefault(); slot.focus(); }
    else if (button && !e.shiftKey && button === list[list.length - 1]) slot.focus(); // the browser then goes on from the slot
    return true;
  }
  if (!press) return false;
  if (o.busy) { e.preventDefault(); return true; } // a Tally is playing: the press hurries it, and only that
  if (button) return true; // the browser presses the button
  e.preventDefault(); spent = e.key === ' ';
  if (e.repeat) return true;
  if (slot.dataset.act) slot.click();
  return true;
}

/** Call before a redraw; the function it returns, called after, puts the keyboard back where it was: on the same button
 *  of the details box if it is still there (never on another: a Spirit's last upgrade must not leave it on Sell), else on the slot, else (it was sold) on the slot now in its place.
 *  With no Fortune left it goes to the first ware for sale, whose Enter only shows its details. */
export function keepRackFocus(): () => void {
  const inPack = packAt();
  if (inPack) return keepPackFocus(inPack);
  const erase = eraserAt();
  if (erase) return keepEraserFocus(erase);
  if (!packOpen()) packFrom = -1;
  const at = focused();
  if (!at) return () => undefined;
  if (at.slot.matches(WARE)) return keepWareFocus(at.slot, at.button);
  const kind = ['trinket', 'fortune', 'sp-slot'].find((k) => at.slot.classList.contains(k))!, act = at.button?.dataset.act, dir = at.button?.dataset.dir;
  const id = slotId(at.slot), i = slots().filter((s) => s.classList.contains(kind)).indexOf(at.slot);
  return () => {
    if (document.querySelector('#app .overlay')) return;
    const all = slots().filter((s) => s.classList.contains(kind));
    const slot = all.find((s) => slotId(s) === id);
    const list = slot && act ? buttons(popOf(slot)) : [];
    const to = list.find((b) => b.dataset.act === act && b.dataset.dir === dir) ?? list.find((b) => b.dataset.act === act) ?? slot ?? all[Math.min(i, all.length - 1)];
    if (!to && kind === 'fortune') focusOn(wareNear(0), null);
    else if (to && to !== document.activeElement) to.focus({ preventScroll: true });
  };
}

function keepWareFocus(slot: HTMLElement, button: HTMLElement | null): () => void {
  const i = [...document.querySelectorAll(WARE)].indexOf(slot);
  return () => {
    if (packOpen()) { packFrom = i; openChoice()?.focus(); return; }
    if (document.querySelector('#app .overlay')) return;
    const to = wareNear(i);
    focusOn((button && to && buttons(popOf(to))[0]) || to, slot);
  };
}

/** What the keyboard is on in the eraser's window, or the button in the market that opens it. */
function eraserAt(): HTMLElement | null {
  const el = document.activeElement;
  return !byMouse && el instanceof HTMLElement && (eraser()?.contains(el) || el.matches('.mkt [data-act="eraser"]')) ? el : null;
}
/** The focus goes into the window when it opens and stays where it is while it is open. Closed, it goes back to the button
 *  that opened it, or once that is used up to the Bag beside it: never to one that spends. */
function keepEraserFocus(el: HTMLElement): () => void {
  const was = eraser(), { act, id } = el.dataset;
  return () => {
    const win = eraser();
    if (win) focusOn((was && act && [...win.querySelectorAll<HTMLElement>('[data-act]')].find((b) => b.dataset.act === act && b.dataset.id === id)) || win, was ? null : win);
    else if (!document.querySelector('#app .overlay')) focusOn(document.querySelector<HTMLElement>('.mkt [data-act="eraser"]:not([disabled])') ?? document.querySelector<HTMLElement>('.mkt [data-act="bag"]'), el);
  };
}

function keepPackFocus(el: HTMLElement): () => void {
  const key = (b: HTMLElement) => [b.dataset.act, b.dataset.i, b.dataset.id, b.dataset.keep].join('|');
  const was = el.dataset.act ? key(el) : '', fortune = el.closest('.fortune-panel') ? el.dataset.i : undefined;
  return () => {
    const pack = packOpen();
    if (pack) {
      const all = [pack, packPanel()].flatMap((p) => [...(p?.querySelectorAll<HTMLElement>('[data-act]:not([disabled])') ?? [])]);
      const same = all.find((b) => key(b) === was);
      // (a held Fortune's box that closed, or was sold or used, gives the focus to the Fortune in that place)
      const tray = fortune === undefined ? undefined : all.find((b) => b.dataset.act === 'fortune' && b.dataset.i === fortune);
      focusOn(same ?? tray ?? openChoice(), same ?? null);
    } else if (!document.querySelector('#app .overlay')) focusOn(wareNear(packFrom), null);
  };
}

/** Focus `to`; the page only scrolls to it when that is somewhere new. */
function focusOn(to: HTMLElement | null | undefined, from: HTMLElement | null): void {
  if (to && to !== document.activeElement) to.focus({ preventScroll: to === from });
}

/** Playing a tile from the keyboard hands it back to the Loom, so the next Space or Enter Tallies. */
export function leaveRack(): void {
  const at = focused();
  if (at) (at.button ?? at.slot).blur();
}
