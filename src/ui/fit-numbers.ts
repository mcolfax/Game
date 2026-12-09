// In the compact stage the Chips and Mult plates share one row, and what the Loom would score ("+N") is written on
// the scale. A long number there (12,480 chips, a total in the millions) shrinks to fit its slot instead of being cut
// off. Every way a number is written (a redraw, the count-up, the rolling reels) changes the DOM, so one observer
// covers them all.
const IDS = ['chips', 'mult', 'ledgerGain'];
const MIN = 0.55;

function fit(el: HTMLElement, on: boolean): void {
  el.style.fontSize = '';
  el.style.minHeight = '';
  if (!on || !el.clientWidth || el.scrollWidth <= el.clientWidth + 1) return;
  const full = parseFloat(getComputedStyle(el).fontSize);
  el.style.minHeight = `${el.offsetHeight}px`; // a plate keeps its height when its number shrinks
  // Padding does not shrink with the text, so a step can fall a little short: take a few.
  let size = full;
  for (let i = 0; i < 4 && el.scrollWidth > el.clientWidth + 1 && size > full * MIN; i++) {
    size = Math.max(full * MIN, size * (el.clientWidth / el.scrollWidth) * 0.97);
    el.style.fontSize = `${size.toFixed(2)}px`;
  }
}

let busy = false;
function fitAll(): void {
  if (busy) return;
  busy = true;
  const on = document.documentElement.classList.contains('stage-small');
  for (const id of IDS) { const el = document.getElementById(id); if (el) fit(el, on); }
  busy = false;
}

export function initFitNumbers(app: HTMLElement): void {
  let queued = false;
  new MutationObserver((list) => {
    if (busy || queued) return;
    if (!list.some((m) => { const t = m.target instanceof Element ? m.target : m.target.parentElement; return !!t?.closest('#chips, #mult, #ledgerGain, .cm-wrap') || m.type === 'childList'; })) return;
    queued = true;
    queueMicrotask(() => { queued = false; fitAll(); });
  }).observe(app, { subtree: true, childList: true, characterData: true });
  window.addEventListener('resize', () => requestAnimationFrame(fitAll));
}
