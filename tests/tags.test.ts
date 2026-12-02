import { describe, expect, it } from 'vitest';
import { TAGS, TAG_BY_ID } from '../src/game/tags';
import { newRun, canSkip, skipRound, place, collectReward, computeReward } from '../src/game/run';
import type { RunState } from '../src/game/types';

function withTag(id: string, seed = 'tags'): RunState {
  const run = newRun(seed);
  run.skipTag = id;
  return run;
}

describe('Skip Tags', () => {
  it('have unique ids and glyphs', () => {
    expect(new Set(TAGS.map((t) => t.id)).size).toBe(TAGS.length);
    expect(new Set(TAGS.map((t) => t.glyph)).size).toBe(TAGS.length);
  });

  it('offer the same Tag for the same seed and round', () => {
    expect(newRun('same').skipTag).toBe(newRun('same').skipTag);
    expect(TAG_BY_ID[newRun('same').skipTag!]).toBeTruthy();
  });

  it('can skip Dusk and Midnight only before anything is done', () => {
    const run = newRun('fresh');
    expect(canSkip(run)).toBe(true);
    expect(place(run, 0, 4)).toBe(true);
    expect(canSkip(run)).toBe(false);
    const late = newRun('late');
    late.hour = 2;
    expect(canSkip(late)).toBe(false);
  });

  it('skipping moves to the next round, logs it, and pays the Tag', () => {
    const run = withTag('purse');
    const gold = run.gold;
    const msg = skipRound(run);
    expect(msg).toContain('Purse Tag');
    expect(run.hour).toBe(1);
    expect(run.phase).toBe('play');
    expect(run.gold).toBe(gold + 8);
    expect(run.stats.skips).toBe(1);
    expect(run.stats.hours.at(-1)).toMatchObject({ hour: 0, skipped: true, score: 0 });
    expect(run.roundFresh).toBe(true);
    expect(run.hand.length).toBeGreaterThan(0);
  });

  it('market Tags wait for the next market, then apply there', () => {
    const run = withTag('coupon');
    skipRound(run);
    expect(run.tags).toEqual(['coupon']);
    run.reward = { lines: [], total: 0, tithe: 0 };
    collectReward(run);
    expect(run.marketTags).toEqual(['coupon']);
    expect(run.tags).toEqual([]);
    const firstTrinket = run.shop.find((s) => s.kind === 'trinket');
    if (firstTrinket) expect(firstTrinket.cost).toBe(0);
  });

  it('the Lantern Tag makes the first rerolls free', () => {
    const run = withTag('reroll');
    skipRound(run);
    run.reward = { lines: [], total: 0, tithe: 0 };
    collectReward(run);
    expect(run.freeRerolls).toBeGreaterThanOrEqual(3);
    expect(run.rerollCost).toBe(0);
  });

  it('the Ledger Tag pays interest twice in the next reward, once', () => {
    const run = withTag('interest');
    skipRound(run);
    run.gold = 25;
    const r = computeReward(run);
    expect(r.lines.some((l) => l.label.startsWith('Ledger Tag'))).toBe(true);
    run.reward = r;
    collectReward(run);
    expect(run.tags).not.toContain('interest');
  });
});
