import { describe, it, expect } from 'vitest';
import { newRun, makeTrinket, sell, canSell, sellPrice, computeReward, payRound, buy } from '../src/game/run';
import { rollSticker, stickersFor, applySticker, tickBorrowed, BORROW_ROUNDS, PAWN_FEE } from '../src/game/stickers';
import { defaultProfile, recordItemWins } from '../src/game/profile';
import type { RunState, ShopItem } from '../src/game/types';

function atDebt(debt: number, seed = 'STK'): RunState {
  const run = newRun({ seedText: seed, debt });
  run.debt = debt;
  return run;
}

describe('Pawned, Borrowed, Bound', () => {
  it('come in with the Debt: Bound from 3, Borrowed from 4, Pawned from 5', () => {
    expect(stickersFor(atDebt(2))).toEqual([]);
    expect(stickersFor(atDebt(3))).toEqual(['bound']);
    expect(stickersFor(atDebt(4))).toEqual(['bound', 'borrowed']);
    expect(stickersFor(atDebt(5))).toEqual(['bound', 'borrowed', 'pawned']);
  });

  it('about 30% of trinkets roll a sticker, and the deal sets the price', () => {
    const run = atDebt(8);
    let n = 0;
    for (let i = 0; i < 2000; i++) {
      const it: ShopItem = { kind: 'trinket', trinketId: 'jade_frog', edition: 'base', cost: 6, sold: false };
      rollSticker(run, it);
      if (it.sticker) n++;
      if (it.sticker === 'pawned') expect(it.cost).toBe(PAWN_FEE);
      if (it.sticker === 'borrowed') expect(it.cost).toBe(3);
      if (it.sticker === 'bound') expect(it.cost).toBe(6);
    }
    expect(n / 2000).toBeGreaterThan(0.25);
    expect(n / 2000).toBeLessThan(0.35);
  });

  it('Bound cannot be sold; Pawned and Borrowed sell for nothing', () => {
    const run = atDebt(5);
    const b = makeTrinket(run, 'jade_frog'); b.sticker = 'bound';
    const p = makeTrinket(run, 'coin_purse'); p.sticker = 'pawned';
    run.trinkets = [b, p];
    run.phase = 'shop';
    expect(canSell(run, b.uid)).toBe(false);
    expect(sell(run, b.uid)).toBe(false);
    expect(sellPrice(p)).toBe(0);
  });

  it('Pawned trinkets take their fee off the round pay', () => {
    const run = atDebt(5);
    const p = makeTrinket(run, 'jade_frog'); p.sticker = 'pawned';
    run.trinkets = [p];
    const r = computeReward(run);
    expect(r.lines.some((l) => l.amount === -PAWN_FEE && l.label.includes('Jade Frog'))).toBe(true);
  });

  it('Borrowed trinkets crumble after five rounds', () => {
    const run = atDebt(4);
    const t = makeTrinket(run, 'jade_frog');
    applySticker(t, { kind: 'trinket', sticker: 'borrowed', cost: 3, sold: false });
    run.trinkets = [t];
    for (let i = 0; i < BORROW_ROUNDS - 1; i++) expect(tickBorrowed(run)).toEqual([]);
    expect(tickBorrowed(run)).toEqual(['Jade Frog']);
    expect(run.trinkets).toEqual([]);
    expect(run.crumbled).toEqual(['Jade Frog']);
  });

  it('payRound ticks the loan down', () => {
    const run = atDebt(4);
    const t = makeTrinket(run, 'jade_frog'); t.sticker = 'borrowed'; t.left = 2;
    run.trinkets = [t];
    payRound(run);
    expect(t.left).toBe(1);
  });

  it('buying a stickered ware gives the trinket its sticker', () => {
    const run = atDebt(5);
    run.phase = 'shop'; run.gold = 50; run.trinkets = [];
    run.shop = [{ kind: 'trinket', trinketId: 'jade_frog', edition: 'base', cost: 3, sold: false, sticker: 'borrowed' }];
    expect(buy(run, 0)).toBe(true);
    expect(run.trinkets[0].sticker).toBe('borrowed');
    expect(run.trinkets[0].left).toBe(BORROW_ROUNDS);
  });

  it('a win holding a Pawned trinket is marked for the Collection, at its best Debt', () => {
    const p = defaultProfile();
    const run = atDebt(5);
    const t = makeTrinket(run, 'coin_purse', 'base');
    t.sticker = 'pawned';
    run.trinkets = [t, makeTrinket(run, 'jade_frog', 'base')];
    recordItemWins(p, run);
    expect(p.itemWins.pawned).toEqual({ coin_purse: 5 });
    expect(p.itemWins.trinkets).toMatchObject({ coin_purse: 5, jade_frog: 5 });
    run.debt = 3;
    recordItemWins(p, run);
    expect(p.itemWins.pawned).toEqual({ coin_purse: 5 });
  });
});
