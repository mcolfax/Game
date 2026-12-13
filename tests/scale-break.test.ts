import { describe, expect, it } from 'vitest';
import { BREAKS, nextBreak } from '../src/ui/icons';

// The debt scale breaks a different way each time it gives way: Snap, Split, Buckle or Burst, never twice running.
describe('scale breaks', () => {
  it('never repeats the last break', () => {
    for (const last of BREAKS) for (let i = 0; i < 20; i++) expect(nextBreak(last, () => i / 20)).not.toBe(last);
  });
  it('reaches every other break', () => {
    for (const last of BREAKS) {
      const seen = new Set([0, 0.34, 0.67, 0.999].map((x) => nextBreak(last, () => x)));
      expect(seen).toEqual(new Set(BREAKS.filter((b) => b !== last)));
    }
  });
});
