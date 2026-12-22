import { describe, expect, it } from 'vitest';
import { crispSize } from '../src/ui/night-sky';

describe('crispSize', () => {
  it('is always a whole number of screen pixels per art pixel, as large as fits', () => {
    expect(crispSize(560, 180, 1)).toBe(540);
    expect(crispSize(539, 180, 1)).toBe(360);
    expect(crispSize(420, 180, 1.5)).toBe(360); // 3x on screen
    for (const d of [0.61, 0.94, 1, 1.25, 2, 3]) {
      const k = (crispSize(500, 180, d) * d) / 180;
      expect(k).toBeCloseTo(Math.round(k), 6);
    }
  });
  it('never goes below one', () => { expect(crispSize(40, 180, 1)).toBe(180); });
});
