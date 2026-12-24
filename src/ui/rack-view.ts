// The top bar's racks on a phone. Held sideways the whole bar is about 30 screen pixels tall, and past a handful of slots
// the racks run out of width too, as they do on a phone held upright, so the held trinkets and Spirits get too small to tap or to tell apart.
// While the racks are that full (html.racks-packed) the trinkets overlap in the bar, and a tap anywhere on the racks opens
// them (html.racks-open): the same slots, drawn down over the board at finger size (rack.css). A tap there does what it
// does on any other screen. A press that is sure of its slot (a key, a controller) opens the racks and does its job at once.
// Both classes sit on <html>, outside the page the game redraws. Racks that fit, and every larger screen, get neither.
import { stageScale } from './stage';

const root = document.documentElement;
/** The same screens as the blocks in rack.css: a phone held sideways (on the compact stage), or upright (off the stage). */
const sideways = matchMedia('(orientation: landscape) and (max-height: 480px)');
const narrow = matchMedia('(max-width: 640px)');
const upright = (): boolean => narrow.matches && !root.classList.contains('staged');
/** The shortest upright phones, in a round: both racks share one row of the bar there (short-phone.css). */
const short = matchMedia('(orientation: portrait) and (max-width: 640px) and (max-height: 639px)');
const oneRow = (): boolean => short.matches && upright() && !!document.querySelector('.screen.play');
const packs = (): boolean => upright() || (sideways.matches && root.classList.contains('stage-small'));
/** The slots every run starts with, on each rack. Upright phones have always drawn those a little smaller, still told apart. */
const USUAL = 5;
/** The least a slot in the opened racks measures, in screen px. */
const TAP = 42;
const HELD = '.rail > .trinket:not(.empty), .shelf > .sp-slot:not(.empty)';

export const racksOpen = (): boolean => root.classList.contains('racks-open');
/** The racks are packed and closed, so a finger on `el` cannot be trusted to mean that very slot. */
export const racksWait = (el: Element): boolean => root.classList.contains('racks-packed') && !racksOpen() && !!el.closest('.rack, .sp-rack');

let measured = '';
/** Do the slots have to shrink to fit the bar? Measured without the packed look, and only when something changed. */
function measure(): void {
  // (a short phone's round hides an empty Spirit shelf: slots that are not drawn have no width to go by)
  const slots = packs() ? [...document.querySelectorAll<HTMLElement>('.rail > .trinket, .shelf > .sp-slot')].filter((s) => s.getClientRects().length) : [];
  if (!slots.length) { measured = ''; root.classList.remove('racks-packed'); return; }
  const counts = [...document.querySelectorAll('.topbar .rack-count')].map((e) => e.textContent).join();
  const shared = oneRow() && slots.some((s) => s.matches('.sp-slot'));
  const key = [shared, innerWidth, innerHeight, root.style.fontSize, slots.map((s) => (s.matches('.trinket') ? 't' : 's')).join(''), counts, document.querySelectorAll('.topbar .icon-btn').length].join('|');
  if (key === measured) return;
  measured = key;
  root.classList.remove('racks-packed');
  const usual = (s: HTMLElement) => upright() && s.parentElement!.children.length <= USUAL;
  const squeezed = shared || slots.some((s) => !usual(s) && s.offsetWidth < parseFloat(getComputedStyle(s).getPropertyValue(s.matches('.trinket') ? '--tk' : '--sw')) - 1);
  root.classList.toggle('racks-packed', squeezed);
}

export function closeRacks(): void {
  if (!racksOpen()) return;
  root.classList.remove('racks-open');
  measure(); // (something may have been sold while they were open)
}

/** After each redraw. `usable`: the board or the market is on show, with no window over it and no Tally playing. */
export function syncRacks(usable: boolean): void {
  if (racksOpen() && usable && packs()) root.style.setProperty('--tap', `${Math.ceil(TAP / stageScale())}px`);
  else { root.classList.remove('racks-open'); measure(); }
}

/** A click, before the game acts on it. True when it was used up here: it opened the racks, or closed them. */
export function rackClick(e: MouseEvent, usable: boolean, describing: boolean): boolean {
  const at = e.target as Element, bar = !!at.closest('.topbar') && !at.closest('.settings');
  if (!racksOpen()) {
    if (!usable || !bar || !root.classList.contains('racks-packed')) return false;
    // (an upright bar has no fixed height: it keeps the one it has, so nothing under it moves)
    root.style.setProperty('--bar', `${document.querySelector<HTMLElement>('.topbar')!.getBoundingClientRect().height}px`);
    root.classList.add('racks-open');
    syncRacks(true);
    return e.detail !== 0; // (0: a key, a controller or a screen reader, which did not have to aim)
  }
  // On a slot, its details box or the bar's buttons, or with a details box to close first: the game's own click.
  if (describing || at.closest(`${HELD}, .tr-pop, .sp-pop, .settings`)) return false;
  closeRacks();
  return bar;
}

// Tab past the racks leaves them: what it goes to is underneath.
addEventListener('focusin', (e) => { if (racksOpen() && e.target instanceof Element && !e.target.closest('.topbar, .tr-pop, .sp-pop')) closeRacks(); });
