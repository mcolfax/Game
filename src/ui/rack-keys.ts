// The keyboard on the top bar's racks. Held trinkets and Spirits are focusable (role="button"), but the game redraws its
// page on every change and Space and Enter also Tally, so two things are looked after here:
//   - rackKey(): Space and Enter on a focused slot do what a click on it does, and nothing else. Tab from an open slot
//     goes into its details box (popfit.ts hangs that at the end of the page, far from its slot in the tab order).
//   - keepRackFocus(): the focus is put back after a redraw replaced the focused slot, or its details box.
// Only focus the keyboard put there counts: after a mouse click on a trinket, Space still Tallies.

const SLOT = '.rail > .trinket[tabindex], .shelf > .sp-slot[tabindex]';
const POP = '.tr-pop, .sp-pop';

let mouseDown = false;
let byMouse = false;
addEventListener('mousedown', () => { mouseDown = true; }, true);
addEventListener('mouseup', () => { mouseDown = false; }, true);
addEventListener('keydown', () => { mouseDown = false; }, true);
addEventListener('focusin', () => { byMouse = mouseDown; }, true);

const slotId = (el: HTMLElement): string => (el.matches('.trinket') ? `t${el.dataset.uid}` : `s${el.dataset.id}`);
const slots = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(SLOT)];
const buttons = (pop: Element | null): HTMLElement[] => [...(pop?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? [])];
const openSlot = (pop: Element): HTMLElement | null => document.querySelector<HTMLElement>(pop.matches('.tr-pop') ? '.rail > .trinket.open' : '.shelf > .sp-slot.open');
const popOf = (slot: HTMLElement): Element | null => (slot.matches('.open') ? document.querySelector(slot.matches('.trinket') ? '.tr-pop' : '.sp-pop') : null);

/** The slot, or the button in a slot's details box, that the keyboard is on. */
function focused(): { slot: HTMLElement; button: HTMLElement | null } | null {
  const el = document.activeElement;
  if (byMouse || !(el instanceof HTMLElement)) return null;
  if (el.matches(SLOT)) return { slot: el, button: null };
  const pop = el.closest(POP), slot = pop && openSlot(pop);
  return slot ? { slot, button: el } : null;
}

/** Handle a key pressed on a rack slot or in its details box. True when it was the rack's: the game's shortcuts skip it. */
export function rackKey(e: KeyboardEvent, o: { busy: boolean; describe: (tile: HTMLElement) => void }): boolean {
  // (a controller's shortcuts arrive as key presses on the window: they are never the rack's)
  if (!(e.target instanceof Element) || e.target !== document.activeElement || e.ctrlKey || e.metaKey || e.altKey) return false;
  const at = focused();
  if (!at || document.querySelector('#app .overlay')) return false;
  const { slot, button } = at;
  if (e.key === 'Tab') {
    const list = buttons(popOf(slot));
    if (!button && !e.shiftKey && list.length) { e.preventDefault(); list[0].focus(); }
    else if (button && e.shiftKey && button === list[0]) { e.preventDefault(); slot.focus(); }
    else if (button && !e.shiftKey && button === list[list.length - 1]) slot.focus(); // the browser then goes on from the slot
    return true;
  }
  if (e.key !== 'Enter' && e.key !== ' ') return false;
  if (o.busy) { e.preventDefault(); return true; } // a Tally is playing: the press hurries it, and only that
  if (button) return true; // the browser presses the button
  e.preventDefault();
  if (e.repeat) return true;
  if (slot.dataset.act) slot.click();
  else { const tile = slot.querySelector<HTMLElement>('[data-tip]'); if (tile) o.describe(tile); }
  return true;
}

/** Call before a redraw; the function it returns, called after, puts the keyboard back where it was: on the same button
 *  of the details box if it is still there, else on the slot, else (it was sold) on the slot now in its place. */
export function keepRackFocus(): () => void {
  const at = focused();
  if (!at) return () => undefined;
  const kind = at.slot.matches('.trinket') ? 'trinket' : 'sp-slot', act = at.button?.dataset.act, dir = at.button?.dataset.dir;
  const id = slotId(at.slot), i = slots().filter((s) => s.classList.contains(kind)).indexOf(at.slot);
  return () => {
    if (document.querySelector('#app .overlay')) return;
    const all = slots().filter((s) => s.classList.contains(kind));
    const slot = all.find((s) => slotId(s) === id);
    const list = slot && act ? buttons(popOf(slot)) : [];
    const to = list.find((b) => b.dataset.act === act && b.dataset.dir === dir) ?? list[0] ?? slot ?? all[Math.min(i, all.length - 1)];
    if (to && to !== document.activeElement) to.focus({ preventScroll: true });
  };
}

/** Playing a tile from the keyboard hands it back to the Loom, so the next Space or Enter Tallies. */
export function leaveRack(): void {
  const at = focused();
  if (at) (at.button ?? at.slot).blur();
}
