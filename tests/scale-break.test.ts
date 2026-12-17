import { beforeEach, describe, expect, it } from 'vitest';
import { BREAKS, forgetBreaks, nextBreak } from '../src/ui/icons';

// The debt scale breaks a different way each time it gives way: Snap, Split, Buckle or Burst. A shuffle bag deals all four
// before any repeats, never opens on the last one, and is saved so a relaunch does not start over.
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;

describe('scale breaks', () => {
  beforeEach(() => { mem.clear(); forgetBreaks(); });
  it('plays every break once before any repeats, and never twice running', () => {
    let last: string | null = null;
    for (let round = 0; round < 25; round++) {
      const bag = Array.from({ length: BREAKS.length }, () => nextBreak());
      expect(new Set(bag).size).toBe(BREAKS.length);
      expect(bag[0]).not.toBe(last);
      last = bag[BREAKS.length - 1];
    }
  });
  it('carries on across a relaunch', () => {
    const first = [nextBreak(), nextBreak()];
    forgetBreaks(); // a fresh page load reads the saved bag
    const rest = [nextBreak(), nextBreak()];
    expect(new Set([...first, ...rest]).size).toBe(BREAKS.length);
  });
});
