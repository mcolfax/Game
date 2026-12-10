import { describe, it, expect } from 'vitest';
import { newRun, collectReward, computeReward, titheFor, baseTithe, rollShop, NIGHTS } from '../src/game/run';
import { TOSS_CHANCE, TOSS_MAX, flipToss, passToss, rollToss, tossFace, tossNightOk, tossOnOffer, tossRolls, tossStakes } from '../src/game/toss';
import type { RunState } from '../src/game/types';

/** A run on Night `night`, just through Midnight and into the market before the Collector. */
function toCollectorMarket(seed: string, night: number, prev?: RunState): RunState {
  const r = prev ?? newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
  r.night = night;
  r.hour = 1;
  r.phase = 'play';
  r.reward = computeReward(r);
  collectReward(r);
  return r;
}

/** A seed whose Toss turns up on this Night and lands on this face. */
function seedFor(night: number, face: 'heads' | 'tails'): string {
  for (let i = 0; i < 10000; i++) if (tossRolls(`T${i}`, night) && tossFace(`T${i}`, night) === face) return `T${i}`;
  throw new Error('no seed');
}

describe("Glim's Toss", () => {
  it('never turns up on Night 1 or the last Night (or after it)', () => {
    expect(tossNightOk(1)).toBe(false);
    for (let n = 2; n < NIGHTS; n++) expect(tossNightOk(n)).toBe(true);
    expect(tossNightOk(NIGHTS)).toBe(false);
    expect(tossNightOk(NIGHTS + 1)).toBe(false);
    for (let i = 0; i < 300; i++) {
      expect(tossRolls(`S${i}`, 1)).toBe(false);
      expect(tossRolls(`S${i}`, NIGHTS)).toBe(false);
    }
  });

  it('turns up on about one Night in four, and the coin is fair', () => {
    let rolls = 0, heads = 0;
    const N = 4000;
    for (let i = 0; i < N; i++) {
      if (tossRolls(`R${i}`, 2 + (i % 6))) rolls++;
      if (tossFace(`R${i}`, 2 + (i % 6)) === 'heads') heads++;
    }
    expect(rolls / N).toBeGreaterThan(TOSS_CHANCE - 0.03);
    expect(rolls / N).toBeLessThan(TOSS_CHANCE + 0.03);
    expect(heads / N).toBeGreaterThan(0.47);
    expect(heads / N).toBeLessThan(0.53);
  });

  it('turns up at most twice a run', () => {
    let capped = 0;
    for (let i = 0; i < 400; i++) {
      const r = newRun({ seedText: `CAP${i}`, satchelId: 'plain', debt: 1, locked: [] });
      for (let n = 2; n < NIGHTS; n++) { r.night = n; r.hour = 2; r.phase = 'shop'; rollToss(r); }
      const nights = r.toss?.nights ?? [];
      expect(nights.length).toBeLessThanOrEqual(TOSS_MAX);
      let raw = 0;
      for (let n = 2; n < NIGHTS; n++) if (tossRolls(`CAP${i}`, n)) raw++;
      if (raw > TOSS_MAX) capped++;
      expect(nights.length).toBe(Math.min(raw, TOSS_MAX));
    }
    expect(capped).toBeGreaterThan(0); // the cap is reached by some seeds, so it was really tested
  });

  it('is offered in the market before the Collector, and not before Dusk or Midnight', () => {
    const seed = seedFor(3, 'heads');
    const r = toCollectorMarket(seed, 3);
    expect(r.phase).toBe('shop');
    expect(r.hour).toBe(2);
    expect(tossOnOffer(r)).toBe(true);
    // the market before Midnight on the same Night has no Toss
    const r2 = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
    r2.night = 3; r2.hour = 0; r2.phase = 'play'; r2.reward = computeReward(r2); collectReward(r2);
    expect(r2.hour).toBe(1);
    expect(tossOnOffer(r2)).toBe(false);
  });

  it('does not change the shop, the bag or anything else drawn from the seed', () => {
    const seed = seedFor(4, 'tails');
    const a = toCollectorMarket(seed, 4);
    const b = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
    const rngBefore = b.rng.s;
    b.night = 4; b.hour = 2; b.phase = 'shop';
    rollToss(b);
    expect(b.rng.s).toBe(rngBefore);
    expect(a.toss?.nights).toEqual([4]);
    // Flipping draws nothing from the run's own stream either.
    const s0 = a.rng.s;
    flipToss(a);
    expect(a.rng.s).toBe(s0);
    expect(rollShop(a).length).toBeGreaterThan(0);
  });

  it('heads waives tonight’s tithe, and dawn still comes', () => {
    const night = 3;
    const r = toCollectorMarket(seedFor(night, 'heads'), night);
    const [now, ifHeads, ifTails] = tossStakes(r);
    expect(now).toBe(baseTithe(r, night));
    expect(ifHeads).toBe(0);
    expect(ifTails).toBe(2 * now);
    expect(flipToss(r)).toBe('heads');
    expect(titheFor(r, night)).toBe(0);
    expect(titheFor(r, night + 1)).toBe(baseTithe(r, night + 1)); // only tonight
    expect(tossOnOffer(r)).toBe(false);
    expect(flipToss(r)).toBeNull(); // one flip a Night
    // Play the Collector and collect: no tithe is taken, and the next Night begins.
    r.phase = 'play';
    r.reward = computeReward(r);
    expect(r.reward.tithe).toBe(0);
    const gold = r.gold + r.reward.total;
    collectReward(r);
    expect(r.phase).toBe('shop');
    expect(r.night).toBe(night + 1);
    expect(r.hour).toBe(0);
    expect(r.gold).toBe(gold);
  });

  it('tails doubles tonight’s tithe, and failing to pay it ends the run', () => {
    const night = 5;
    const r = toCollectorMarket(seedFor(night, 'tails'), night);
    const base = baseTithe(r, night);
    expect(flipToss(r)).toBe('tails');
    expect(titheFor(r, night)).toBe(2 * base);
    r.phase = 'play';
    r.reward = computeReward(r);
    expect(r.reward.tithe).toBe(2 * base);
    r.gold = 2 * base - r.reward.total - 1; // a dollar short of the doubled tithe after the round's pay
    collectReward(r);
    expect(r.phase).toBe('gameover');
    expect(r.gameOverReason).toContain("doubled by Glim's Toss");
  });

  it('"Not tonight" leaves the tithe alone and the Toss does not come back that Night', () => {
    const night = 6;
    const r = toCollectorMarket(seedFor(night, 'tails'), night);
    expect(passToss(r)).toBe(true);
    expect(tossOnOffer(r)).toBe(false);
    expect(titheFor(r, night)).toBe(baseTithe(r, night));
    expect(flipToss(r)).toBeNull();
    rollToss(r);
    expect(r.toss?.nights).toEqual([night]);
  });

  it('never turns up in a tutorial, a practice fight, Endless or the Reckoning', () => {
    const seed = seedFor(3, 'heads');
    for (const set of [(r: RunState) => (r.tutorial = 'basics'), (r: RunState) => (r.practice = true), (r: RunState) => (r.endless = true), (r: RunState) => (r.reckoning = true)]) {
      const r = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
      set(r);
      r.night = 3; r.hour = 2; r.phase = 'shop';
      rollToss(r);
      expect(r.toss?.nights ?? []).toEqual([]);
    }
  });

  it('survives saving and loading (the Night keys come back as strings)', () => {
    const night = 2;
    const r = toCollectorMarket(seedFor(night, 'tails'), night);
    flipToss(r);
    const back = JSON.parse(JSON.stringify(r)) as RunState;
    expect(titheFor(back, night)).toBe(2 * baseTithe(back, night));
    expect(tossOnOffer(back)).toBe(false);
  });

  it('the same seed always lands the same way', () => {
    for (let n = 2; n < NIGHTS; n++) expect(tossFace('SAME', n)).toBe(tossFace('SAME', n));
  });
});
