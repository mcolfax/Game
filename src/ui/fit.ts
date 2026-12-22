// Keep every market card's name and kind line on a single line: text that does not fit is shrunk
// just enough (down to MIN of its size; NAME_MIN for a name), and anything still too long ends in an ellipsis (CSS). Wilbur's line is
// fitted to his bubble the same way (fitBubble). Runs after each render of the market; it only touches font sizes,
// never content, and never the size of anything around the text.

const SEL = '.screen.shop :is(.ware-name, .ware-kind)';
// The longest card in the game, "The Celestial Weaver" / "Spirit · legendary", needs 0.66 for its kind line and 0.57 for its
// name on a 1280 x 800 screen, where the stage draws both 1.4 times larger (so the text still shows at about 13 px or more).
const MIN = 0.64;
const NAME_MIN = 0.55;
const PHONE_FLOOR = 9;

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
  const phone = document.documentElement.classList.contains('phone');
  let over: { el: HTMLElement; w: number; base: number; min: number; k: number }[] = [];
  for (const el of els) {
    const w = el.getBoundingClientRect().width - 1; // a pixel of slack so the ellipsis never shows
    if (w <= 0) continue;
    const tw = textWidth(el);
    if (tw <= w) continue;
    const base = parseFloat(getComputedStyle(el).fontSize);
    // On a phone nothing goes under 9 px (a longer name ends in an ellipsis instead).
    const min = Math.max(el.classList.contains('ware-name') ? NAME_MIN : MIN, phone ? Math.min(1, PHONE_FLOOR / base) : 0);
    over.push({ el, w, base, min, k: Math.max(min, (w / tw) * 0.98) });
  }
  for (const o of over) o.el.style.fontSize = `${o.k * o.base}px`;
  // text width is not exactly proportional to font size (rounding, kerning): nudge down until it fits
  for (let i = 0; i < 8 && over.length; i++) {
    over = over.filter((o) => o.k > o.min && textWidth(o.el) > o.w);
    for (const o of over) {
      o.k = Math.max(o.min, o.k * 0.96);
      o.el.style.fontSize = `${o.k * o.base}px`;
    }
  }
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
  for (let k = 0.95; k >= BUBBLE_MIN - 1e-6; k -= 0.05) {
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
