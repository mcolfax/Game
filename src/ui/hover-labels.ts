// The short labels on buttons and numbers ("Hear Wilbur", "Tiles left to draw") are written as `title` attributes. Left
// alone, the browser draws them in a bubble of its own, which the game can't style or close: one stayed up over a booster
// pack opened on top of Wilbur. So the title is lifted off whatever the pointer is over, and put back when it leaves (it
// still names the element for screen readers). With Settings > Accessibility > Hover labels on, main.ts shows the lifted
// text in the game's own tip box.

let lifted: { el: Element; text: string }[] = [];

/** Put every lifted title back (before a render compares the page with its next state, too). */
export function restoreTitles(): void {
  for (const { el, text } of lifted) if (!el.hasAttribute('title')) el.setAttribute('title', text);
  lifted = [];
}

/** Lift the titles off `target` and everything around it: the browser shows the nearest one it finds going up. */
export function liftTitles(target: Element | null): void {
  restoreTitles();
  for (let el = target?.closest('[title]'); el; el = el.parentElement?.closest('[title]')) {
    lifted.push({ el, text: el.getAttribute('title')! });
    el.removeAttribute('title');
  }
}

/** Lift them again after a render, from whatever the pointer rests on now. */
export function liftHovered(): void {
  liftTitles([...document.querySelectorAll(':hover')].pop() ?? null);
}

/** The label nearest the pointer. */
export const hoverLabel = (): { el: Element; text: string } | undefined => lifted.find((l) => l.text);
