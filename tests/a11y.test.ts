import { describe, expect, it } from 'vitest';
import { HIGH_CONTRAST_VARS, RARITY_PIPS, reducedMotion, applyA11y } from '../src/ui/a11y';
import { S } from '../src/ui/store';
import { MAX_PEAK, planReveal } from '../src/ui/pack-fx';

const lum = (h: string) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Surfaces from :root in src/style.css
const SURFACES = ['#0e0c1d', '#17142c', '#1f1a39', '#282247'];

describe('high contrast', () => {
  it('gives secondary text at least 7:1 (AAA) on every surface', () => {
    for (const s of SURFACES) expect(ratio(HIGH_CONTRAST_VARS['--muted'], s)).toBeGreaterThanOrEqual(7);
  });
  it('gives borders at least 3:1 on every surface, and body text 7:1', () => {
    for (const s of SURFACES) {
      expect(ratio(HIGH_CONTRAST_VARS['--line'], s)).toBeGreaterThanOrEqual(3);
      expect(ratio(HIGH_CONTRAST_VARS['--ink'], s)).toBeGreaterThanOrEqual(7);
    }
  });
});

describe('rarity marks', () => {
  it('use a different number of pips per rarity, so colour is not needed', () => {
    const counts = Object.values(RARITY_PIPS).map((r) => r.pips.length);
    expect(new Set(counts).size).toBe(4);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
  });
});

describe('motion setting', () => {
  it('only Full counts as full motion', () => {
    S.ui.fx = 'full'; expect(reducedMotion()).toBe(false);
    S.ui.fx = 'gentle'; expect(reducedMotion()).toBe(true);
    S.ui.fx = 'off'; expect(reducedMotion()).toBe(true);
  });
  it('is mirrored on the page for the stylesheet', () => {
    const root = { dataset: {} as Record<string, string>, style: { setProperty() {}, removeProperty() {} } };
    S.ui.fx = 'gentle'; S.ui.contrast = true; S.ui.marks = true; S.ui.font = 'plain';
    applyA11y(root as unknown as HTMLElement);
    expect(root.dataset.motion).toBe('gentle');
    expect(root.dataset.font).toBe('plain');
    expect('contrast' in root.dataset && 'marks' in root.dataset).toBe(true);
    S.ui.contrast = false; S.ui.marks = false; S.ui.font = 'normal'; S.ui.fx = 'full';
    applyA11y(root as unknown as HTMLElement);
    expect('contrast' in root.dataset || 'marks' in root.dataset).toBe(false);
  });
});

describe('flash safety', () => {
  it('one flash per pack, never brighter than the cap, never faster than 3 a second, at every tier', () => {
    for (const kind of ['fortune', 'tile', 'star', 'spirit'] as const) {
      for (let tier = 0; tier <= 3; tier++) {
        const p = planReveal(kind, tier, 'full', true)!;
        expect(p.peak).toBeLessThanOrEqual(MAX_PEAK);
        expect(p.flashMs).toBeGreaterThanOrEqual(334);
        for (let i = 1; i < 4; i++) expect(p.bright[i]).toBeGreaterThanOrEqual(p.bright[i - 1]); // brightness only builds, never strobes
      }
    }
  });
  it('gentle has no flash to speak of', () => {
    expect(planReveal('tile', 3, 'gentle', true)!.peak).toBeLessThanOrEqual(0.3);
  });
});
