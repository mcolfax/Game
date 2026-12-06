import { describe, expect, it } from 'vitest';
import { applyColorMode, COLOR_MODES } from '../src/ui/colorblind';

import { dist, type Mode } from './cvd';

// The standard palette (src/style.css :root) with a mode's overrides on top.
const STD: Record<string, string> = { '--chips': '#4cc7a0', '--mult': '#c98cf2', '--danger': '#e5533a', '--gold': '#ffd98a', '--rar-common': '#8d9bb5', '--rar-uncommon': '#47b89c', '--rar-rare': '#e8b04a', '--rar-legendary': '#ff7ad9' };
const SCORE = ['--chips', '--mult', '--danger', '--gold'];
const RARITY = ['--rar-common', '--rar-uncommon', '--rar-rare', '--rar-legendary'];
const palette = (mode: keyof typeof COLOR_MODES) => ({ ...STD, ...COLOR_MODES[mode].vars });
function worst(pal: Record<string, string>, names: string[], modes: Mode[]): number {
  let w = Infinity;
  for (const m of modes) for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) w = Math.min(w, dist(pal[names[i]], pal[names[j]], m));
  return w;
}

describe('colour-blind palettes', () => {
  it('red-green keeps score colours and rarities apart for protanopia and deuteranopia', () => {
    const p = palette('redgreen');
    expect(worst(p, SCORE, ['protan', 'deutan'])).toBeGreaterThan(15);
    expect(worst(p, RARITY, ['protan', 'deutan'])).toBeGreaterThan(15);
  });

  it('blue-yellow keeps score colours and rarities apart for tritanopia', () => {
    const p = palette('blueyellow');
    expect(worst(p, SCORE, ['tritan'])).toBeGreaterThan(15);
    expect(worst(p, RARITY, ['tritan'])).toBeGreaterThan(15);
  });

  it('is better than the standard palette where standard is weak (rarity under red-green)', () => {
    expect(worst(palette('redgreen'), RARITY, ['protan', 'deutan'])).toBeGreaterThan(worst(palette('off'), RARITY, ['protan', 'deutan']) + 5);
  });

  it('modes stay distinct for ordinary vision too', () => {
    for (const m of ['redgreen', 'blueyellow'] as const) {
      expect(worst(palette(m), SCORE, ['normal'])).toBeGreaterThan(15);
      expect(worst(palette(m), RARITY, ['normal'])).toBeGreaterThan(15);
    }
  });

  it('applying a mode sets its variables and standard removes them again', () => {
    const style: Record<string, string> = {};
    const root = { style: { setProperty: (k: string, v: string) => { style[k] = v; }, removeProperty: (k: string) => { delete style[k]; } }, dataset: {} as Record<string, string> };
    applyColorMode('redgreen', root as unknown as HTMLElement);
    expect(style['--chips']).toBe(COLOR_MODES.redgreen.vars['--chips']);
    expect(root.dataset.cb).toBe('redgreen');
    applyColorMode('blueyellow', root as unknown as HTMLElement);
    expect(style['--mult']).toBe(COLOR_MODES.blueyellow.vars['--mult']);
    expect(style['--rar-legendary']).toBe('#ffffff');
    applyColorMode('off', root as unknown as HTMLElement);
    expect(Object.keys(style)).toHaveLength(0);
    expect(root.dataset.cb).toBeUndefined();
  });
});
