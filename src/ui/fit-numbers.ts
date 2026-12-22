// The left panel's figures use five sizes of type (13, 15, 18, 24 and 36 px at 1440x900: --t13 to --t36 in round.css). A
// number too long for its place (12,480 chips, a score in the millions) steps down to the next of those sizes instead of
// being cut off, and past the smallest it is squeezed to fit. Every way a number is written (a redraw, the count-up, the
// rolling reels) changes the DOM, so one observer covers them all.
const FIGURES = '#chips, #mult, #score, #ledgerGain, .ledger .owed';
const SIZES = ['--t24', '--t18', '--t15', '--t13'];

function fit(el: HTMLElement): void {
  el.style.fontSize = '';
  const over = () => el.scrollWidth > el.clientWidth + 1;
  if (!el.clientWidth || !over()) return;
  const css = getComputedStyle(document.documentElement), rem = parseFloat(css.fontSize), full = parseFloat(getComputedStyle(el).fontSize);
  for (const v of SIZES) {
    const size = parseFloat(css.getPropertyValue(v)) * rem;
    if (size >= full - 0.5) continue;
    el.style.fontSize = `var(${v})`;
    if (!over()) return;
  }
  el.style.fontSize = `calc(var(--t13) * ${Math.max(0.5, (el.clientWidth / el.scrollWidth) * 0.97).toFixed(3)})`;
}

let busy = false;
function fitAll(): void {
  if (busy) return;
  busy = true;
  document.querySelectorAll<HTMLElement>('.panel.left').forEach((p) => p.querySelectorAll<HTMLElement>(FIGURES).forEach(fit));
  busy = false;
}

export function initFitNumbers(app: HTMLElement): void {
  let queued = false;
  new MutationObserver((list) => {
    if (busy || queued) return;
    if (!list.some((m) => { const t = m.target instanceof Element ? m.target : m.target.parentElement; return !!t?.closest('.cm-wrap, .ledger-line') || m.type === 'childList'; })) return;
    queued = true;
    queueMicrotask(() => { queued = false; fitAll(); });
  }).observe(app, { subtree: true, childList: true, characterData: true });
  window.addEventListener('resize', () => requestAnimationFrame(fitAll));
}
