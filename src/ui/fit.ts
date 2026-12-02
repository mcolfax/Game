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

function fit(): void {
  for (const el of document.querySelectorAll<HTMLElement>(SEL)) {
    el.style.fontSize = '';
    const w = el.getBoundingClientRect().width - 1; // a pixel of slack so the ellipsis never shows
    if (w <= 0 || textWidth(el) <= w) continue;
    const base = parseFloat(getComputedStyle(el).fontSize);
    let k = Math.max(MIN, (w / textWidth(el)) * 0.98);
    el.style.fontSize = `${k * base}px`;
    // text width is not exactly proportional to font size (rounding, kerning): nudge down until it fits
    for (let i = 0; i < 8 && textWidth(el) > w && k > MIN; i++) {
      k = Math.max(MIN, k * 0.96);
      el.style.fontSize = `${k * base}px`;
    }
  }
}

export function startMarketTextFit(): void {
  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; fit(); }); } };
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
  addEventListener('resize', later);
  document.fonts?.ready.then(later); // web fonts change text widths once they load
  later();
}
