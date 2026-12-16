import { describe, expect, it } from 'vitest';
import { newRun, rollShop, reroll, collectReward } from '../src/game/run';

// The Night Market is a Balatro-style shelf: two mixed slots (any of them a trinket, Spirit Tile, tile or Constellation),
// two booster packs and the Charter. Reroll redraws the slots only.
const market = (seed: string) => { const r = newRun({ seedText: seed }); r.gold = 99; return r; };

describe('the market shelf', () => {
  it('is two mixed slots and two packs', () => {
    for (let i = 0; i < 40; i++) {
      const shop = rollShop(market('slots' + i));
      expect(shop.filter((s) => s.kind !== 'pack')).toHaveLength(2);
      expect(shop.filter((s) => s.kind === 'pack')).toHaveLength(2);
    }
  });

  it('rolls every kind in the slots, trinkets most often', () => {
    const n: Record<string, number> = { trinket: 0, spirit: 0, tile: 0, star: 0 };
    for (let i = 0; i < 400; i++) for (const s of rollShop(market('mix' + i))) if (s.kind !== 'pack') n[s.kind]++;
    for (const k of Object.keys(n)) expect(n[k], k).toBeGreaterThan(0);
    expect(n.trinket).toBeGreaterThan(n.spirit);
    expect(n.spirit).toBeGreaterThan(n.star);
    // 800 slots at 50 / 20 / 20 / 10: the Constellation share stays small.
    expect(n.star / 800).toBeLessThan(0.18);
  });

  it('never repeats a trinket or a pattern within one shelf', () => {
    for (let i = 0; i < 100; i++) {
      const slots = rollShop(market('dup' + i)).filter((s) => s.kind !== 'pack');
      const keys = slots.map((s) => s.trinketId ?? s.pattern ?? s.tile?.id);
      expect(new Set(keys).size).toBe(keys.length);
    }
  });

  it('rerolls the slots and keeps the packs', () => {
    const r = market('reroll');
    r.shop = rollShop(r);
    r.phase = 'shop';
    const packs = r.shop.filter((s) => s.kind === 'pack');
    expect(reroll(r)).toBe(true);
    expect(r.shop.filter((s) => s.kind === 'pack')).toEqual(packs);
    expect(r.shop.filter((s) => s.kind !== 'pack')).toHaveLength(2);
  });

  it('Coupon makes the first two goods on the shelf free', () => {
    const r = market('coupon');
    r.tags = ['coupon'];
    r.reward = { lines: [], total: 0, tithe: 0 };
    collectReward(r);
    const slots = r.shop.filter((s) => s.kind !== 'pack');
    expect(slots.map((s) => s.cost)).toEqual([0, 0]);
  });
});
