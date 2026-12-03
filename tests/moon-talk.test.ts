import { describe, it, expect, beforeEach } from 'vitest';
import { MOON_LINES, pickLine, _forgetBagCache, type TalkKey } from '../src/ui/moon-talk';

const keys = Object.keys(MOON_LINES) as TalkKey[];

describe('Moon talk', () => {
  beforeEach(() => _forgetBagCache());

  it('has plenty of lines per item and none duplicated', () => {
    for (const k of keys) {
      expect(MOON_LINES[k].length, k).toBeGreaterThanOrEqual(14);
      expect(new Set(MOON_LINES[k]).size, k).toBe(MOON_LINES[k].length);
    }
  });

  it('plays every line once before any repeats', () => {
    for (const k of keys) {
      const n = MOON_LINES[k].length;
      const seen = new Set<string>();
      for (let i = 0; i < n; i++) seen.add(pickLine(k, { night: 3 }));
      expect(seen.size, k).toBe(n);
    }
  });

  it('never repeats a line back to back, even across bags', () => {
    for (const k of keys) {
      let prev = '';
      for (let i = 0; i < MOON_LINES[k].length * 6; i++) {
        const line = pickLine(k, { night: 2 });
        expect(line).not.toBe(prev);
        prev = line;
      }
    }
  });

  it('fills in the night number', () => {
    const all = Array.from({ length: MOON_LINES.continue.length }, () => pickLine('continue', { night: 5 }));
    expect(all.some((l) => l.includes('Night 5'))).toBe(true);
    expect(all.every((l) => !l.includes('{n}'))).toBe(true);
  });
});
