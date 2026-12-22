// Keep every market card's name and kind line on a single line: a name that does not fit is shrunk just enough, but
// never under the smallest type size (13 layout px), and anything still too long wraps rather than being cut off.
// Wilbur's line is fitted to his bubble the same way (fitBubble). Runs after each render of the market; it only touches
// font sizes and wrapping, never content.

const SEL = '.screen.shop :is(.ware-name, .ware-kind)';
// (--spx: stage.ts raises the floor, in layout px, when the stage is scaled down.)
const floor = () => 13 * (parseFloat(document.documentElement.style.getPropertyValue('--spx')) || 1);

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
  for (const el of els) el.style.fontSize = el.style.whiteSpace = '';
  let over: { el: HTMLElement; w: number; base: number; min: number; k: number }[] = [];
  for (const el of els) {
    const w = el.getBoundingClientRect().width - 1; // a pixel of slack so the ellipsis never shows
    if (w <= 0) continue;
    const tw = textWidth(el);
    if (tw <= w) continue;
    const base = parseFloat(getComputedStyle(el).fontSize);
    const min = Math.min(1, floor() / base);
    over.push({ el, w, base, min, k: Math.max(min, (w / tw) * 0.98) });
  }
  const shrunk = over;
  for (const o of over) o.el.style.fontSize = `${o.k * o.base}px`;
  // text width is not exactly proportional to font size (rounding, kerning): nudge down until it fits
  for (let i = 0; i < 8 && over.length; i++) {
    over = over.filter((o) => o.k > o.min && textWidth(o.el) > o.w);
    for (const o of over) {
      o.k = Math.max(o.min, o.k * 0.96);
      o.el.style.fontSize = `${o.k * o.base}px`;
    }
  }
  for (const o of shrunk) if (textWidth(o.el) > o.w) o.el.style.whiteSpace = 'normal';
}

// Wilbur's line fills his bubble, whose height is set by the title row and never by what he says (style.css). A line
// that does not fit at its size is set smaller in steps, down to BUBBLE_MIN of it; only a line longer still scrolls.
const BUBBLE_MIN = 0.8;
export function fitBubble(): void {
  const bubble = document.querySelector<HTMLElement>('.screen.shop .merchant-bubble');
  const line = bubble?.querySelector<HTMLElement>('.say p');
  if (!bubble || !line) return;
  line.style.fontSize = '';
  const fits = () => bubble.scrollHeight <= bubble.clientHeight + 1;
  if (fits()) return;
  const base = parseFloat(getComputedStyle(line).fontSize);
  for (let k = 0.95; k >= Math.max(BUBBLE_MIN, floor() / base) - 1e-6; k -= 0.05) {
    line.style.fontSize = `${(base * k).toFixed(2)}px`;
    if (fits()) return;
  }
}

function fitAll(): void {
  fit();
  fitBubble();
}

export function startMarketTextFit(): void {
  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; fitAll(); }); } };
  // A redraw replaces the cards, so their text starts unfitted. Fit in the observer itself (a microtask, which runs
  // before the browser paints) rather than a frame later, or the unfitted, ellipsized names flash for a frame or two.
  // fit() only changes style attributes, which this observer does not watch, so it cannot trigger itself. It watches the
  // game's page only: tooltips, toasts and effects come and go outside it and change no card.
  // Wilbur's bubble is swapped on its own when he speaks (patchMerchantBubble in main.ts), which this observer also sees.
  new MutationObserver(fitAll).observe(document.getElementById('app') ?? document.body, { childList: true, subtree: true });
  addEventListener('resize', later);
  document.fonts?.ready.then(later); // web fonts change text widths once they load
  later();
}
