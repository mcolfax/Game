import { describe, expect, it } from 'vitest';
import { applyColorMode, COLOR_MODES } from '../src/ui/colorblind';

// Machado, Oliveira & Fernandes 2009, severity 1.0
const MATS = {
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
} as const;
type Mode = keyof typeof MATS;

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const delin = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.max(c, 0) ** (1 / 2.4) - 0.055);
function simulate(h: string, m: Mode): number[] {
  const l = rgb(h).map(lin);
  return MATS[m].map((row) => delin(Math.min(1, Math.max(0, row[0] * l[0] + row[1] * l[1] + row[2] * l[2]))));
}
function lab(c: number[]): number[] {
  const l = c.map(lin);
  const X = (0.4124564 * l[0] + 0.3575761 * l[1] + 0.1804375 * l[2]) / 0.95047;
  const Y = 0.2126729 * l[0] + 0.7151522 * l[1] + 0.072175 * l[2];
  const Z = (0.0193339 * l[0] + 0.119192 * l[1] + 0.9503041 * l[2]) / 1.08883;
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
const rad = (d: number) => (d * Math.PI) / 180;
function de2000([L1, a1, b1]: number[], [L2, a2, b2]: number[]): number {
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2, C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h1 = ((Math.atan2(b1, a1p) * 180) / Math.PI + 360) % 360, h2 = ((Math.atan2(b2, a2p) * 180) / Math.PI + 360) % 360;
  let dh = h2 - h1;
  if (C1p * C2p === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(rad(dh / 2));
  const Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
  let hm = h1 + h2;
  if (C1p * C2p !== 0) hm = Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : h1 + h2 < 360 ? (h1 + h2 + 360) / 2 : (h1 + h2 - 360) / 2;
  const T = 1 - 0.17 * Math.cos(rad(hm - 30)) + 0.24 * Math.cos(rad(2 * hm)) + 0.32 * Math.cos(rad(3 * hm + 6)) - 0.2 * Math.cos(rad(4 * hm - 63));
  const dth = 30 * Math.exp(-(((hm - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2), Sc = 1 + 0.045 * Cmp, Sh = 1 + 0.015 * Cmp * T;
  const Rt = -Math.sin(rad(2 * dth)) * Rc;
  const dLp = (L2 - L1) / Sl, dCp = (C2p - C1p) / Sc, dHp = dH / Sh;
  return Math.sqrt(dLp ** 2 + dCp ** 2 + dHp ** 2 + Rt * dCp * dHp);
}
const dist = (a: string, b: string, m: Mode) => de2000(lab(simulate(a, m)), lab(simulate(b, m)));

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
