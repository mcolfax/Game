import { describe, expect, it } from 'vitest';
import { artPx, hemAt } from '../src/ui/scene-fx';
import { LIGHT_FRAMES, lightAt } from '../src/ui/impact';

const strips = Array.from({ length: 12 }, (_, c) => c);

describe('the curtain between scenes', () => {
  it('covers the whole window at the end of the drop, and none of it at the start', () => {
    for (const H of [180, 211, 422]) {
      expect(strips.map((c) => hemAt(c, 1, H))).toEqual(strips.map(() => H));
      expect(strips.map((c) => hemAt(c, 0, H))).toEqual(strips.map(() => 0));
    }
  });
  it('drops the strips at different times, and none ever goes back up', () => {
    expect(new Set(strips.map((c) => hemAt(c, 0.5, 180))).size).toBeGreaterThan(5);
    for (const c of strips) for (let s = 1; s <= 9; s++) expect(hemAt(c, s / 9, 180)).toBeGreaterThanOrEqual(hemAt(c, (s - 1) / 9, 180));
  });
  it('draws in whole pixels on every stage', () => {
    expect([[1440, 900], [1280, 800], [844, 390], [390, 844]].map(([w, h]) => artPx(w, h))).toEqual([5, 4, 2, 2]);
  });
});

describe('the light of a paid debt', () => {
  const W = 288, H = 180, reach = 23, clear = { x: 230, y: 2, w: 54, h: 14 };
  const lit = (t: number, box: typeof clear | null) => {
    const out: [number, number][] = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (lightAt(x, y, W, H, t, reach, box)) out.push([x, y]);
    return out;
  };
  const times = Array.from({ length: LIGHT_FRAMES }, (_, k) => k / LIGHT_FRAMES);
  it('never touches the top buttons', () => {
    const over = (p: [number, number][]) => p.filter(([x, y]) => x >= clear.x && x < clear.x + clear.w && y >= clear.y && y < clear.y + clear.h).length;
    expect(over(lit(0.25, null))).toBeGreaterThan(0);
    for (const t of times) expect(over(lit(t, clear))).toBe(0);
  });
  it('stays by the edges, reaches further in, then thins to nothing', () => {
    const deepest = (t: number) => Math.max(...lit(t, null).map(([x, y]) => Math.min(x, y, W - 1 - x, H - 1 - y)));
    expect(deepest(0.375)).toBeGreaterThan(deepest(0));
    for (const t of times) expect(deepest(t)).toBeLessThan(reach);
    expect(lit(0.875, null).length).toBeLessThan(lit(0.375, null).length / 2);
    expect(lit(1, null).length).toBe(0);
  });
});
