import { describe, expect, it } from 'vitest';
import { SPIRITS } from '../src/game/spirits';
import { CHARTERS } from '../src/game/charters';
import { PACKS } from '../src/game/run';

// Spirit Tile and Charter prices (DESIGN.md, "Spirit and Charter pricing"): the bands the balance probe was tuned to.
describe('Spirit and Charter prices', () => {
  it('Spirit Tiles climb with rarity, and none costs more than a legendary', () => {
    const band = { common: [2, 3], uncommon: [3, 4], rare: [5, 6], legendary: [6, 7] } as const;
    for (const s of SPIRITS) {
      const [lo, hi] = band[s.rarity];
      expect(s.cost, s.id).toBeGreaterThanOrEqual(lo);
      expect(s.cost, s.id).toBeLessThanOrEqual(hi);
    }
  });

  it('a Spirit Pack costs a little more than the dearest common Spirit Tile and no more than a rare one', () => {
    expect(PACKS.spirit.cost).toBe(5);
  });

  it('tier-1 Charters cost $6 or $8 and tier-2 Charters $9 or $12', () => {
    for (const c of CHARTERS) {
      expect([6, 8, 9, 12], c.id).toContain(c.cost);
      expect(c.tier === 1 ? c.cost <= 8 : c.cost >= 9, c.id).toBe(true);
    }
  });
});
