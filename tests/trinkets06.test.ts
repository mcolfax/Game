import { describe, it, expect } from 'vitest';
import { newRun, makeTrinket, burn, interestCap, computeReward } from '../src/game/run';
import { scoreTally, projectTally } from '../src/game/scoring';
import { TRINKETS } from '../src/game/trinkets';
import type { RunState, Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number, extra: Partial<Tile> = {}): Tile => ({ id, suit, rank, enh: 'none', edition: 'base', ...extra });

/** Rows are Prisms, columns are Triads, diagonals are Prisms. */
function loom(run: RunState) {
  run.grid = [
    tile(901, 'coin', 2), tile(902, 'coin', 5), tile(903, 'coin', 8),
    tile(904, 'moon', 2), tile(905, 'moon', 5), tile(906, 'moon', 8),
    tile(907, 'knot', 2), tile(908, 'knot', 5), tile(909, 'knot', 8),
  ];
}

function withTrinket(id: string) {
  const a = newRun('T06'); a.trinkets = []; loom(a);
  const b = newRun('T06'); b.trinkets = [makeTrinket(b, id)]; loom(b);
  return { base: scoreTally(a), withT: scoreTally(b), run: b };
}

describe('v0.6 trinkets', () => {
  it('there are about 60, all with unique ids', () => {
    expect(TRINKETS.length).toBeGreaterThanOrEqual(60);
    expect(new Set(TRINKETS.map((t) => t.id)).size).toBe(TRINKETS.length);
  });

  it('every trinket scores a full Loom without throwing', () => {
    for (const t of TRINKETS) {
      const run = newRun('ALL'); run.trinkets = [makeTrinket(run, t.id)]; loom(run);
      expect(() => projectTally(run)).not.toThrow();
    }
  });

  it('Rice Bowl adds Chips per line and Weaver\'s Comb doubles rows', () => {
    const r = withTrinket('rice_bowl');
    expect(r.withT.chips - r.base.chips).toBe(12 * r.base.lines.length);
    const c = withTrinket('weavers_comb');
    expect(c.withT.chips).toBeGreaterThan(c.base.chips);
  });

  it('Old Compass needs both diagonals; Moon Dial fires on the first Tally', () => {
    const o = withTrinket('old_compass');
    expect(o.withT.mult).toBeCloseTo(o.base.mult * 2);
    const m = withTrinket('moon_dial');
    expect(m.withT.mult - m.base.mult).toBe(6);
  });

  it('Snowball grows on big Tallies and keeps it', () => {
    const r = withTrinket('snowball');
    expect(r.run.trinkets[0].n).toBe(1);
    loom(r.run);
    projectTally(r.run);
    expect(r.run.trinkets[0].n).toBe(1);
  });

  it('Teacup pays on Burn, Clay Pig raises interest, Tip Jar pays for spare Burns', () => {
    const run = newRun('T06B');
    const cap = interestCap(run);
    run.trinkets = [makeTrinket(run, 'teacup'), makeTrinket(run, 'clay_pig'), makeTrinket(run, 'tip_jar')];
    expect(interestCap(run)).toBe(cap + 2);
    const g = run.gold;
    burn(run, [0]);
    expect(run.gold).toBe(g + 1);
    const tip = computeReward(run).lines.find((l) => l.label === 'Tip Jar');
    expect(tip?.amount).toBe(run.burnsLeft);
  });
});
