// Colour-blind palettes. The game's meaning-carrying colours (the score pair, danger, and the four rarities) are
// CSS variables; a mode just swaps those variables. Palettes were picked by simulating each deficiency
// (Machado et al. 2009) and maximising the CIEDE2000 distance between the colours that must stay apart;
// tests/colorblind.test.ts re-checks them. Seals also change shape in these modes (see style.css), since a
// small dot is hard to tell apart by colour alone.
export type ColorMode = 'off' | 'redgreen' | 'blueyellow';

export const COLOR_MODES: Record<ColorMode, { label: string; blurb: string; vars: Record<string, string> }> = {
  off: { label: 'standard', blurb: 'The game’s own colours.', vars: {} },
  redgreen: {
    label: 'red-green',
    blurb: 'For protanopia and deuteranopia (red-green colour blindness): blue Chips, pink Mult, lavender legendary.',
    vars: { '--chips': '#a8e0ff', '--mult': '#ff5fa2', '--common': '#6f7a93', '--rar-common': '#6f7a93', '--legendary': '#b9a6ff', '--rar-legendary': '#b9a6ff' },
  },
  blueyellow: {
    label: 'blue-yellow',
    blurb: 'For tritanopia (blue-yellow colour blindness): sky Chips, lavender Mult, cyan uncommon, white legendary.',
    vars: { '--chips': '#80d8ff', '--mult': '#b9a6ff', '--common': '#6f7a93', '--rar-common': '#6f7a93', '--uncommon': '#4dd0e1', '--rar-uncommon': '#4dd0e1', '--legendary': '#ffffff', '--rar-legendary': '#ffffff' },
  },
};
export const COLOR_ORDER: ColorMode[] = ['off', 'redgreen', 'blueyellow'];
const ALL_VARS = Array.from(new Set(Object.values(COLOR_MODES).flatMap((m) => Object.keys(m.vars))));

/** Put a mode's colours on the page (or restore the standard ones). */
export function applyColorMode(mode: ColorMode, root: HTMLElement = document.documentElement) {
  ALL_VARS.forEach((v) => root.style.removeProperty(v));
  Object.entries(COLOR_MODES[mode].vars).forEach(([k, v]) => root.style.setProperty(k, v));
  if (mode === 'off') delete root.dataset.cb; else root.dataset.cb = mode;
}
