import { describe, it, expect, beforeEach } from 'vitest';
import { MERCHANT_LINES, pickMerchantLine, greetKey, buyKey, _forgetMerchantBags, type MerchantKey } from '../src/ui/merchant-talk';

const keys = Object.keys(MERCHANT_LINES) as MerchantKey[];

describe('Wilbur Fizzlebottom', () => {
  beforeEach(() => _forgetMerchantBags());

  it('has plenty of lines per situation and none duplicated', () => {
    for (const k of keys) {
      expect(MERCHANT_LINES[k].length, k).toBeGreaterThanOrEqual(4);
      expect(new Set(MERCHANT_LINES[k]).size, k).toBe(MERCHANT_LINES[k].length);
    }
  });

  it('plays every line once before any repeats, and never twice in a row', () => {
    for (const k of keys) {
      const n = MERCHANT_LINES[k].length;
      const seen = new Set<string>();
      let prev = '';
      for (let i = 0; i < n * 3; i++) {
        const { say } = pickMerchantLine(k, { night: 3, gold: 9 });
        if (i < n) seen.add(say);
        expect(say, k).not.toBe(prev);
        prev = say;
      }
      expect(seen.size, k).toBe(n);
    }
  });

  it('fills in every placeholder', () => {
    for (const k of keys) for (let i = 0; i < MERCHANT_LINES[k].length; i++) {
      const { say } = pickMerchantLine(k, { night: 4, gold: 12, cost: 6 });
      expect(say, k).not.toMatch(/[{}]|\$\{/);
    }
  });

  it('picks a greeting and a purchase pool that fit', () => {
    expect(greetKey({ night: 2, hour: 2, gold: 50 })).toBe('greetBoss');
    expect(greetKey({ night: 2, hour: 0, gold: 40 })).toBe('greetRich');
    expect(greetKey({ night: 2, hour: 1, gold: 1 })).toBe('greetBroke');
    expect(greetKey({ night: 7, hour: 0, gold: 10 })).toBe('greetLate');
    expect(greetKey({ night: 2, hour: 0, gold: 10 })).toBe('greet');
    expect(buyKey('trinket', 12)).toBe('buyDear');
    expect(buyKey('tile', 3)).toBe('buyTile');
    expect(buyKey('pack', 4)).toBe('buyPack');
  });
});
