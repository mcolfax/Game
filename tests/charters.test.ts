import { describe, expect, it } from 'vitest';
import { CHARTERS, CHARTER_BY_ID, charterPool } from '../src/game/charters';
import {
  newRun, buyCharter, checkCharter, reroll, startHour, handSize, interestCap, titheFor, itemCost, buy, baseReroll, collectReward, spiritSlots,
} from '../src/game/run';
import type { RunState } from '../src/game/types';

/** Put a fresh run into its first market with plenty of gold. */
function market(seed = 'charter'): RunState {
  const run = newRun(seed);
  run.reward = { lines: [], total: 0, tithe: 0 };
  run.gold = 200;
  return run;
}

/** collectReward opens the market and rolls this Night's Charter. */
function openMarket(run: RunState): RunState {
  collectReward(run);
  return run;
}

describe('Charters', () => {
  it('come in tier-1/tier-2 pairs with unique ids and glyphs', () => {
    expect(CHARTERS.length).toBe(26);
    expect(new Set(CHARTERS.map((c) => c.id)).size).toBe(CHARTERS.length);
    expect(new Set(CHARTERS.map((c) => c.glyph)).size).toBe(CHARTERS.length);
    for (const c of CHARTERS.filter((c) => c.tier === 2)) expect(CHARTER_BY_ID[c.requires!].tier).toBe(1);
  });

  it('only offers a tier-2 Charter once its tier-1 is owned', () => {
    expect(charterPool([]).every((c) => c.tier === 1)).toBe(true);
    expect(charterPool(['kindling']).some((c) => c.id === 'bonfire')).toBe(true);
    expect(charterPool(['kindling']).some((c) => c.id === 'kindling')).toBe(false);
  });

  it('offers one Charter per Night that survives rerolls and goes once bought', () => {
    const run = openMarket(market());
    expect(run.phase).toBe('shop');
    const offer = run.charterOffer;
    expect(offer).toBeTruthy();
    reroll(run);
    expect(run.charterOffer).toBe(offer);
    expect(checkCharter(run).ok).toBe(true);
    expect(buyCharter(run)).toBe(true);
    expect(run.charters).toEqual([offer]);
    expect(run.charterOffer).toBeNull();
    expect(buyCharter(run)).toBe(false);
    // The next market on the same Night has no new offer.
    run.hour = 1;
    run.reward = { lines: [], total: 0, tithe: 0 };
    run.phase = 'reward';
    collectReward(run);
    expect(run.charterOffer).toBeNull();
  });

  it('applies run-long effects', () => {
    const run = openMarket(market());
    const hs = handSize(run);
    const cap = interestCap(run);
    const tithe = titheFor(run, 1);
    for (const id of ['deep_pocket', 'savings_jar', 'clemency', 'pardon', 'kindling', 'night_owl']) {
      run.charterOffer = id;
      expect(buyCharter(run)).toBe(true);
    }
    expect(handSize(run)).toBe(hs + 1);
    expect(interestCap(run)).toBe(cap + 5);
    expect(titheFor(run, 1)).toBeLessThanOrEqual(Math.round(tithe / 2) + 1);
    const before = { b: run.burnsLeft, t: run.talliesLeft };
    startHour(run);
    expect(run.burnsLeft).toBeGreaterThanOrEqual(before.b);
    expect(run.mods.burns).toBe(1);
    expect(run.mods.tallies).toBe(1);
  });

  it('Haggler and Silver Tongue make rerolls cheaper', () => {
    const run = openMarket(market());
    run.charterOffer = 'haggler';
    buyCharter(run);
    expect(baseReroll(run)).toBe(1);
    run.charterOffer = 'silver_tongue';
    buyCharter(run);
    run.hour = 1;
    run.reward = { lines: [], total: 0, tithe: 0 };
    collectReward(run);
    expect(run.rerollCost).toBe(0);
    const gold = run.gold;
    reroll(run);
    expect(run.gold).toBe(gold);
    expect(run.rerollCost).toBe(1);
  });

  it('Spirit Shelf and Grand Shelf each add a Spirit slot', () => {
    const run = openMarket(market());
    expect(spiritSlots(run)).toBe(5);
    run.charterOffer = 'spirit_shelf';
    buyCharter(run);
    expect(spiritSlots(run)).toBe(6);
    run.charterOffer = 'grand_shelf';
    buyCharter(run);
    expect(spiritSlots(run)).toBe(7);
  });

  it('Night Bazaar, Wholesaler, Observatory and Peddler\'s Pass change the market', () => {
    const run = openMarket(market());
    const slots = () => run.shop.filter((s) => s.kind !== 'pack').length;
    const before = { s: slots(), p: run.shop.filter((s) => s.kind === 'pack').length };
    expect(before).toEqual({ s: 2, p: 2 });
    for (const id of ['lantern_row', 'night_bazaar', 'star_chart', 'observatory', 'peddlers_pass', 'wholesaler']) {
      run.charterOffer = id;
      buyCharter(run);
    }
    // Lantern Row and Star Almanac lean the slot rolls toward Spirit Tiles and Constellations.
    expect(run.mods.spiritWeight).toBe(20);
    expect(run.mods.starWeight).toBe(20);
    run.hour = 1;
    run.reward = { lines: [], total: 0, tithe: 0 };
    collectReward(run);
    expect(slots()).toBe(before.s + 1);
    expect(run.shop.filter((s) => s.kind === 'pack').length).toBe(before.p + 1);
    const pack = run.shop.find((s) => s.kind === 'pack')!;
    expect(itemCost(run, pack)).toBe(pack.cost - 1);
    run.shop.push({ kind: 'star', pattern: 'pair', cost: 3, sold: false });
    const i = run.shop.length - 1;
    const p = run.shop[i].pattern!;
    const lv = run.levels[p];
    buy(run, i);
    expect(run.levels[p]).toBe(lv + 2);
  });
});
