import { describe, expect, it } from 'vitest';
import { snapScale } from '../src/ui/stage';

describe('snapScale (pixel-crisp stage scale)', () => {
  it('rounds down to half steps', () => {
    expect(snapScale(1.25)).toBe(1);
    expect(snapScale(1.6)).toBe(1.5);
    expect(snapScale(2.67)).toBe(2.5);
    expect(snapScale(1)).toBe(1);
  });
  it('uses device pixels on high-density screens', () => {
    expect(snapScale(1.25, 2)).toBe(1.25); // 2.5 device px per art px
    expect(snapScale(1.2, 2)).toBe(1);
    expect(snapScale(1.3, 1.25)).toBe(1.2);
  });
  it('leaves shrinking scales and the Off setting alone', () => {
    expect(snapScale(0.8)).toBe(0.8);
    expect(snapScale(1.4, 1, false)).toBe(1.4);
  });
  it('never wastes more than a third of the window', () => {
    expect(snapScale(1.45)).toBe(1);
    for (const raw of [1, 1.1, 1.4, 1.9, 2.3, 3.7]) expect(snapScale(raw)).toBeGreaterThanOrEqual(raw * 0.66);
  });
});
