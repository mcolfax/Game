import { describe, it, expect } from 'vitest';
import { newRun, applyTally, deathCause } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import type { Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number, extra: Partial<Tile> = {}): Tile => ({ id, suit, rank, enh: 'none', edition: 'base', ...extra });

function fill(run: ReturnType<typeof newRun>) {
  run.grid = [2, 5, 8, 2, 5, 8, 2, 5, 8].map((r, i) => tile(900 + i, (['coin', 'moon', 'knot'] as const)[Math.floor(i / 3)], r));
}

describe('end-of-run recap', () => {
  it('logs each hour and snapshots the best Tally with a per-line breakdown', () => {
    const run = newRun('RECAP');
    run.trinkets = [];
    fill(run);
    const res = scoreTally(run);
    applyTally(run, res);
    expect(run.stats.hours).toHaveLength(1);
    expect(run.stats.hours[0].tallies).toEqual([res.total]);
    const best = run.stats.best!;
    expect(best.total).toBe(res.total);
    expect(best.lines.length).toBe(res.lines.length);
    expect(best.lines.reduce((a, l) => a + l.chips, 0)).toBeCloseTo(res.chips);
    expect(best.cells.every((c) => c !== null)).toBe(true);
  });

  it('names what the Ink Thief took', () => {
    const run = newRun('RECAP2');
    run.hour = 2;
    run.bossId = 'ink_thief';
    run.bag.slice(0, 4).forEach((t) => { t.enh = 'inked'; });
    run.bag[5].seal = 'gold';
    run.score = 100;
    run.target = 1000;
    const why = deathCause(run);
    expect(why).toContain('short by 900');
    expect(why).toContain('4 Inked');
  });

  it('records a cause when the last Tally falls short', () => {
    const run = newRun('RECAP3');
    run.trinkets = [];
    run.talliesLeft = 1;
    run.target = 1e9;
    fill(run);
    applyTally(run, scoreTally(run));
    expect(run.phase).toBe('gameover');
    expect(run.stats.death).toMatch(/short by/);
    expect(run.stats.hours[0].paid).toBe(false);
  });
});

describe('final Collectors', () => {
  it('only visit on the last Night', async () => {
    const { BOSSES } = await import('../src/game/bosses');
    const { pickBoss, NIGHTS } = await import('../src/game/run');
    const run = newRun('FINALE');
    const finale = (id: string) => !!BOSSES.find((b) => b.id === id)!.finale;
    for (let i = 0; i < 30; i++) {
      run.night = 3;
      expect(finale(pickBoss(run))).toBe(false);
      run.night = NIGHTS;
      expect(finale(pickBoss(run))).toBe(true);
    }
  });

  it('the Moon Herself rests lines that just scored', () => {
    const run = newRun('FULLMOON');
    run.trinkets = [];
    run.hour = 2;
    run.bossId = 'moon_herself';
    run.talliesLeft = 3;
    run.target = 1e9;
    fill(run);
    const first = scoreTally(run);
    expect(first.lines.length).toBeGreaterThan(0);
    applyTally(run, first);
    fill(run);
    expect(scoreTally(run).lines.length).toBe(0);
  });
});
