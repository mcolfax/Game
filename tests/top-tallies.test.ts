import { describe, it, expect } from 'vitest';
import { newRun } from '../src/game/run';
import { defaultProfile, keepTopTally, TOP_TALLIES } from '../src/game/profile';
import type { BestTally } from '../src/game/types';

const best = (total: number): BestTally => ({ total, chips: total / 10, mult: 10, night: 2, hour: 1, cells: Array(9).fill(null), lines: [] });

describe('Biggest Tallies in Records', () => {
  it('keeps the five biggest, biggest first, and does not keep the same Tally twice', () => {
    const p = defaultProfile();
    for (const [i, t] of [500, 9000, 120, 3000, 7000, 40, 8000].entries()) {
      const run = newRun(`TT${i}`);
      run.stats.best = best(t);
      keepTopTally(p, run);
      keepTopTally(p, run);
    }
    expect(p.topTallies!.map((t) => t.total)).toEqual([9000, 8000, 7000, 3000, 500]);
    expect(p.topTallies!.length).toBe(TOP_TALLIES);
    expect(p.topTallies![0].seed).toBe('TT1');
  });

  it('ignores practice and tutorial runs', () => {
    const p = defaultProfile();
    const run = newRun('TTP');
    run.stats.best = best(100);
    run.practice = true;
    expect(keepTopTally(p, run)).toBe(-1);
    expect(p.topTallies ?? []).toEqual([]);
  });
});
