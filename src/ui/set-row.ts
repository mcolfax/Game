// A settings row (setRow in views-menu.ts) is worked as one control: the highlight sits on the whole row, and each press
// steps to the next choice, round to the first after the last. Clicking or tapping a choice still picks that one.

const choices = (row: HTMLElement): HTMLElement[] => [...row.querySelectorAll<HTMLElement>('.seg-btn')];

/** Press: the choice after the lit one, wrapping round. */
export function nextChoice(row: HTMLElement): void {
  const all = choices(row);
  all[(all.findIndex((b) => b.classList.contains('on')) + 1) % all.length]?.click();
}

/** Left / Right: the choice on that side of the lit one, stopping at the ends. */
export function stepChoice(row: HTMLElement, step: 1 | -1): void {
  const all = choices(row);
  all[all.findIndex((b) => b.classList.contains('on')) + step]?.click();
}

/** Keyboard: Tab stops once per row, on the lit choice. Enter and Space step on, Left and Right step either way. */
export function setRowKey(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || !(e.target instanceof Element)) return false;
  const row = e.target.closest('.seg-btn')?.closest<HTMLElement>('.set-row.pick');
  if (!row || !['Enter', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return false;
  e.preventDefault();
  if (e.repeat) return true;
  if (e.key === 'ArrowLeft') stepChoice(row, -1);
  else if (e.key === 'ArrowRight') stepChoice(row, 1);
  else nextChoice(row);
  // The redraw may have replaced the row: put the focus on the choice that is lit now.
  document.querySelector<HTMLElement>(`.set-row.pick[data-key="${row.dataset.key}"] .seg-btn.on`)?.focus();
  return true;
}
