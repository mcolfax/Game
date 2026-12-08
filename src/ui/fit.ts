// Keep every market card's name and kind line on a single line: text that does not fit is shrunk
// just enough (down to MIN of its size), and anything still too long ends in an ellipsis (CSS).
// Runs after each render of the market; it only touches font sizes, never content.

const SEL = '.screen.shop :is(.ware-name, .ware-kind)';
const MIN = 0.68;

// Exact (sub-pixel) width of the text; scrollWidth rounds, which hides overflows under a pixel.
const range = document.createRange();
function textWidth(el: HTMLElement): number {
  range.selectNodeContents(el);
  return range.getBoundingClientRect().width;
}

export function fit(): void {
  const els = document.querySelectorAll<HTMLElement>(SEL);
  if (!els.length) return;
  // In passes, all the cards at once: every reset, then every measurement, then every resize, and so on. Measuring
  // right after changing a size makes the browser lay the page out again, once per line instead of once per pass.
  for (const el of els) el.style.fontSize = '';
  let over: { el: HTMLElement; w: number; base: number; k: number }[] = [];
  for (const el of els) {
    const w = el.getBoundingClientRect().width - 1; // a pixel of slack so the ellipsis never shows
    if (w <= 0) continue;
    const tw = textWidth(el);
    if (tw <= w) continue;
    over.push({ el, w, base: parseFloat(getComputedStyle(el).fontSize), k: Math.max(MIN, (w / tw) * 0.98) });
  }
  for (const o of over) o.el.style.fontSize = `${o.k * o.base}px`;
  // text width is not exactly proportional to font size (rounding, kerning): nudge down until it fits
  for (let i = 0; i < 8 && over.length; i++) {
    over = over.filter((o) => o.k > MIN && textWidth(o.el) > o.w);
    for (const o of over) {
      o.k = Math.max(MIN, o.k * 0.96);
      o.el.style.fontSize = `${o.k * o.base}px`;
    }
  }
}

export function startMarketTextFit(): void {
  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; fit(); }); } };
  // A redraw replaces the cards, so their text starts unfitted. Fit in the observer itself (a microtask, which runs
  // before the browser paints) rather than a frame later, or the unfitted, ellipsized names flash for a frame or two.
  // fit() only changes style attributes, which this observer does not watch, so it cannot trigger itself. It watches the
  // game's page only: tooltips, toasts and effects come and go outside it and change no card.
  new MutationObserver(fit).observe(document.getElementById('app') ?? document.body, { childList: true, subtree: true });
  addEventListener('resize', later);
  document.fonts?.ready.then(later); // web fonts change text widths once they load
  later();
}
