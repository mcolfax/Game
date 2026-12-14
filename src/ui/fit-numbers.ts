// In the compact stage the Chips and Mult plates share one row, and what the Loom would score ("+N") is written on
// the score's line in the debt box ("0 +6,785 / 25,000"). A long number there (12,480 chips, a total in the millions)
// shrinks to fit its slot instead of being cut off. Every way a number is written (a redraw, the count-up, the rolling
// reels) changes the DOM, so one observer covers them all.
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

/** The debt box's score line ("score +N / owed"): shrunk as a whole when it is wider than the box. Its parts are sized
 *  to the box already (see .ledger .score in style.css), but the "+N" comes and goes as tiles are placed and while a
 *  Tally rolls it in, so the line is measured each time. */
function fitLine(el: HTMLElement, on: boolean): void {
  el.style.scale = '';
  const room = el.parentElement?.clientWidth ?? 0;
  if (!on || !room) return;
  // The parts' own widths: a centred line that overflows does so on both sides, which scrollWidth only half counts.
  const parts = Array.from(el.children).filter((c): c is HTMLElement => c instanceof HTMLElement && c.offsetWidth > 0);
  const gap = parseFloat(getComputedStyle(el).columnGap) || 0;
  const need = parts.reduce((a, c) => a + c.offsetWidth, 0) + gap * Math.max(0, parts.length - 1);
  if (need > room) el.style.scale = Math.max(MIN, room / need).toFixed(3);
}

let busy = false;
function fitAll(): void {
  if (busy) return;
  busy = true;
  const on = document.documentElement.classList.contains('stage-small');
  for (const id of IDS) { const el = document.getElementById(id); if (el) fit(el, on); }
  const line = document.querySelector<HTMLElement>('.panel.left .ledger-line');
  if (line) fitLine(line, on);
  busy = false;
}

export function initFitNumbers(app: HTMLElement): void {
  let queued = false;
  new MutationObserver((list) => {
    if (busy || queued) return;
    if (!list.some((m) => { const t = m.target instanceof Element ? m.target : m.target.parentElement; return !!t?.closest('#chips, #mult, #ledgerGain, .cm-wrap, .ledger-line') || m.type === 'childList'; })) return;
    queued = true;
    queueMicrotask(() => { queued = false; fitAll(); });
  }).observe(app, { subtree: true, childList: true, characterData: true });
  window.addEventListener('resize', () => requestAnimationFrame(fitAll));
}
