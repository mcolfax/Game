// Windows (the .overlay > .sheet pairs) as real dialogs, plus a polite live region for spoken updates.
// - Each open sheet gets role="dialog", aria-modal and a name taken from its heading.
// - Focus moves into a window when it opens, Tab stays inside it, and focus goes back to what opened it on close.
// - A redraw that replaces the focused control puts focus back on its twin (same data-act, same position).
// - announce() speaks a short line for screen readers without showing anything.

const HEADING = 'h1, h2, h3, .title, b';
let opener: FocusMark | null = null;
let pre: FocusMark | null = null;
let wasOpen = false;
let region: HTMLElement | null = null;
let lastSaid = '';

function liveRegion(): HTMLElement {
  if (region && region.isConnected) return region;
  region = document.createElement('div');
  region.id = 'sr-live';
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-atomic', 'true');
  document.body.appendChild(region);
  return region;
}

/** Say something to a screen reader. Repeats of the same line are nudged so they are still spoken. */
export function announce(text: string): void {
  const t = text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return;
  const el = liveRegion();
  el.textContent = t === lastSaid && el.textContent === t ? `${t} ` : t;
  lastSaid = t;
}

/** What had focus before a redraw, as something that can be found again afterwards. */
export interface FocusMark { act: string | null; nth: number; overlay: boolean; id: string | null; }

export function markFocus(root: HTMLElement): FocusMark | null {
  return (pre = markOf(root));
}

function markOf(root: HTMLElement): FocusMark | null {
  const a = document.activeElement as HTMLElement | null;
  if (!a || a === document.body || !root.contains(a)) return null;
  if (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') return null; // typing is kept by the caller
  const act = a.getAttribute('data-act');
  const overlay = !!a.closest('.overlay');
  const scope: ParentNode = overlay ? (a.closest('.overlay') as HTMLElement) : root;
  const same = act ? Array.from(scope.querySelectorAll(`[data-act="${CSS.escape(act)}"]`)) : [];
  return { act, nth: Math.max(0, same.indexOf(a)), overlay, id: a.id || null };
}

export function restoreFocus(root: HTMLElement, m: FocusMark | null): void {
  const a = document.activeElement;
  if (!m || (a && a !== document.body && root.contains(a))) return;
  let target: HTMLElement | null = null;
  if (m.id) target = root.querySelector<HTMLElement>(`#${CSS.escape(m.id)}`);
  if (!target && m.act) {
    const scope: ParentNode = (m.overlay ? root.querySelector('.overlay') : null) ?? root;
    target = scope.querySelectorAll<HTMLElement>(`[data-act="${CSS.escape(m.act)}"]`)[m.nth] ?? null;
  }
  target?.focus({ preventScroll: true });
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Call after every draw. */
export function enhanceDialogs(root: HTMLElement): void {
  const sheets = Array.from(root.querySelectorAll<HTMLElement>('.overlay > .sheet'));
  sheets.forEach((s) => {
    s.setAttribute('role', 'dialog');
    s.setAttribute('aria-modal', 'true');
    if (!s.hasAttribute('tabindex')) s.tabIndex = -1;
    const h = s.querySelector<HTMLElement>(HEADING);
    const name = h?.textContent?.replace(/\s+/g, ' ').trim();
    if (name) s.setAttribute('aria-label', name.slice(0, 80));
  });
  // Everything behind the topmost window is out of reach while it is open.
  const top = sheets[sheets.length - 1];
  Array.from(root.children).forEach((c) => {
    const holds = !!top && c.contains(top);
    if (top && !holds) c.setAttribute('inert', ''); else c.removeAttribute('inert');
  });
  const open = sheets.length > 0;
  if (open && !wasOpen) {
    opener = pre && !pre.overlay ? pre : null;
    const first = top.querySelector<HTMLElement>('[data-autofocus], .btn.primary, button.primary, button');
    (first ?? top).focus({ preventScroll: true });
  } else if (!open && wasOpen) {
    const back = opener;
    opener = null;
    if (back) {
      const el = (back.id && root.querySelector<HTMLElement>(`#${CSS.escape(back.id)}`))
        || (back.act ? root.querySelectorAll<HTMLElement>(`[data-act="${CSS.escape(back.act)}"]`)[back.nth] : null);
      el?.focus({ preventScroll: true });
    }
  }
  wasOpen = open;
}

/** Tab / Shift+Tab wrap inside the topmost window. Returns true when it handled the key. */
export function trapTab(e: KeyboardEvent, root: HTMLElement): boolean {
  if (e.key !== 'Tab') return false;
  const sheets = root.querySelectorAll<HTMLElement>('.overlay > .sheet');
  const top = sheets[sheets.length - 1];
  if (!top) return false;
  const items = Array.from(top.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
  if (!items.length) { e.preventDefault(); top.focus(); return true; }
  const a = document.activeElement as HTMLElement | null;
  const i = a ? items.indexOf(a) : -1;
  if (e.shiftKey && (i <= 0)) { e.preventDefault(); items[items.length - 1].focus(); return true; }
  if (!e.shiftKey && (i === -1 || i === items.length - 1)) { e.preventDefault(); items[0].focus(); return true; }
  return false;
}
