import { describe, expect, it } from 'vitest';
import { newRun, buy, itemCost, checkBuy, makeTrinket, collectReward, reroll, PACKS } from '../src/game/run';
import type { PackKind, RunState } from '../src/game/types';

const KINDS = Object.keys(PACKS) as PackKind[];

function shopRun(seed = 'mule'): RunState {
  const run = newRun(seed);
  run.trinkets = [];
  run.phase = 'shop';
  run.gold = 50;
  return run;
}

describe('Pack Mule', () => {
  for (const kind of KINDS) for (const big of [false, true]) {
    it(`takes $2 off a ${big ? 'Big ' : ''}${kind} pack, in the price shown, the Open button and the gold paid`, () => {
      const run = shopRun();
      const base = PACKS[kind].cost + (big ? 2 : 0);
      run.shop = [{ kind: 'pack', packKind: kind, big, cost: base, sold: false }];
      expect(itemCost(run, run.shop[0])).toBe(base);
      run.trinkets = [makeTrinket(run, 'pack_mule')];
      expect(itemCost(run, run.shop[0])).toBe(base - 2);
      expect(checkBuy(run, 0).label).toBe(`Open $${base - 2}`);
      expect(buy(run, 0)).toBe(true);
      expect(run.gold).toBe(50 - (base - 2));
    });
  }

  it('discounts every pack in real markets (any seed), but never below $1 and never a free one', () => {
    for (let n = 0; n < 40; n++) {
      const run = newRun(`mule-market-${n}`);
      run.trinkets = [];
      run.reward = { lines: [], total: 0, tithe: 0 };
      run.gold = 99;
      collectReward(run);
      reroll(run);
      run.trinkets = [makeTrinket(run, 'pack_mule')];
      for (const it of run.shop.filter((s) => s.kind === 'pack')) {
        expect(itemCost(run, it), `${it.packKind} ${it.big ? 'big' : ''} base ${it.cost}`).toBe(it.cost === 0 ? 0 : Math.max(1, it.cost - 2));
      }
    }
  });

  it('still applies when bought after the market was rolled, and stacks with Peddler\'s Pass', () => {
    const run = shopRun();
    run.shop = [{ kind: 'pack', packKind: 'spirit', big: false, cost: 6, sold: false }];
    run.trinkets = [makeTrinket(run, 'pack_mule')];
    run.mods.packDiscount = 1;
    expect(itemCost(run, run.shop[0])).toBe(3);
  });
});
