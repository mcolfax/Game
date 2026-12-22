// Measure once per Tally. Each scoring beat used to call getBoundingClientRect() for its popup, its line and every
// effect, while the effects before it were still changing styles, which can make the browser lay the page out again
// mid-frame. During a Tally nothing is redrawn, so the positions of the Loom, the hand, the rack and the plates are
// read together once at the start (holdRects) and reused until the Tally ends (releaseRects).
// Positions are also kept still: a rect read while the screen shakes or a tile hops would be off by the shake.

let cache: WeakMap<Element, DOMRect> | null = null;

/** Everything a Tally aims effects at. */
const AIMED = '[data-lcell], [data-lcell] .tile, [data-trinket], [data-hand-tile], #chips, #mult, .ct-plate, .ct-x, #gold, #score, #cmTotal, #ledgerGain, .cm, .loom, .pscale, .purse, .boss .bg, .hour-card';

/** Start reusing positions. Call after the Tally's first render, before any effect plays. */
export function holdRects(): void {
  cache = new WeakMap();
  // All the reads in one go: one layout, at most.
  for (const el of document.querySelectorAll(AIMED)) cache.set(el, el.getBoundingClientRect());
}

/** Back to reading positions live. */
export function releaseRects(): void {
  cache = null;
}

/** An element's box: the one taken at the start of the Tally if there is one, otherwise read now. */
export function rectOf(el: Element): DOMRect {
  if (!cache) return el.getBoundingClientRect();
  let r = cache.get(el);
  if (!r) { r = el.getBoundingClientRect(); cache.set(el, r); }
  return r;
}

// The window changed size: the old positions are wrong, measure again as needed.
if (typeof addEventListener === 'function') addEventListener('resize', () => { if (cache) cache = new WeakMap(); });
