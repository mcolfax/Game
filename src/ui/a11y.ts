// Display accessibility: motion level, high contrast, a plain font and rarity pips.
// Each is a data attribute on <html> (read by style.css) or a few CSS variables set here, so the Settings
// window, a saved game and the first paint all go through applyA11y().
import { S } from './store';
import { applyColorMode } from './colorblind';

/** True when nothing should fly, flash or loop: the Motion setting is not "Full". */
export const reducedMotion = (): boolean => S.ui.fx !== 'full';

/** High contrast overrides. Checked against the panel colours in tests/a11y.test.ts (text 7:1, borders 3:1). */
export const HIGH_CONTRAST_VARS: Record<string, string> = {
  '--ink': '#ffffff',
  '--muted': '#d9d4ee',
  '--line': '#9a91d6',
};

export const RARITY_PIPS: Record<string, { pips: string; name: string }> = {
  common: { pips: '◆', name: 'Common' },
  uncommon: { pips: '◆◆', name: 'Uncommon' },
  rare: { pips: '◆◆◆', name: 'Rare' },
  legendary: { pips: '◆◆◆◆', name: 'Legendary' },
};
const RARITY_RE = /\brar(?:ity)?-(common|uncommon|rare|legendary)\b/;
/** Things that carry a rarity colour and so get pips when the setting is on. */
export const MARKABLE = '.tile.spirit, .ware, .spirit-card, .trinket, .trinket-card, .shelf-item, .sp-chip, .info-glyph';

export function applyA11y(root: HTMLElement = document.documentElement): void {
  root.dataset.motion = S.ui.fx;
  root.dataset.font = S.ui.font;
  if (S.ui.kbdHints) delete root.dataset.nokbd; else root.dataset.nokbd = '';
  if (S.ui.marks) root.dataset.marks = ''; else delete root.dataset.marks;
  for (const k of Object.keys(HIGH_CONTRAST_VARS)) {
    if (S.ui.contrast) root.style.setProperty(k, HIGH_CONTRAST_VARS[k]); else root.style.removeProperty(k);
  }
  if (S.ui.contrast) root.dataset.contrast = ''; else delete root.dataset.contrast;
  applyColorMode(S.ui.colorMode, root);
}

/** After each draw: add a pip badge to every rarity-coloured card (when the setting is on). */
export function markRarity(scope: ParentNode = document): void {
  if (!S.ui.marks) return;
  scope.querySelectorAll<HTMLElement>(MARKABLE).forEach((el) => {
    if (el.querySelector(':scope > .rmark') || el.parentElement?.closest('[data-rm]')) return; // one badge per card, on the outermost piece
    const m = RARITY_RE.exec(el.className);
    if (!m) return;
    const r = RARITY_PIPS[m[1]];
    const badge = document.createElement('i');
    badge.className = `rmark rm-${m[1]}`;
    badge.textContent = r.pips;
    badge.setAttribute('role', 'img');
    badge.setAttribute('aria-label', r.name);
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.dataset.rm = m[1];
    el.appendChild(badge);
  });
}
