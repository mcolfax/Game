import { describe, it, expect } from 'vitest';
import { newRun, makeSpiritTile, burn, place, computeReward } from '../src/game/run';
import { scoreTally, projectTally } from '../src/game/scoring';
import { SPIRITS } from '../src/game/spirits';
import type { RunState, Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number): Tile => ({ id, suit, rank, enh: 'none', edition: 'base' });

/** Rows are Prisms, columns are Triads, diagonals are Prisms. */
function loom(run: RunState) {
  run.grid = [
    tile(901, 'coin', 2), tile(902, 'coin', 5), tile(903, 'coin', 8),
    tile(904, 'moon', 2), tile(905, 'moon', 5), tile(906, 'moon', 8),
    tile(907, 'knot', 2), tile(908, 'knot', 5), tile(909, 'knot', 8),
  ];
}

/** Put a spirit in a cell, keeping the face that cell needs so the lines still score. */
function withSpirit(id: string, cell = 4, seed = 'S07') {
  const run = newRun(seed);
  run.trinkets = [];
  loom(run);
  const face = run.grid[cell]!;
  const sp = makeSpiritTile(run, id);
  run.grid[cell] = { ...sp, suit: face.suit, rank: face.rank };
  run.bag.push(run.grid[cell]!);
  return run;
}

describe('v0.7 spirits', () => {
  it('there are 80, with unique ids', () => {
    expect(SPIRITS.length).toBe(80);
    expect(new Set(SPIRITS.map((s) => s.id)).size).toBe(80);
  });

  it('every spirit scores on the Loom without throwing, and the projection changes nothing', () => {
    for (const s of SPIRITS) {
      const run = withSpirit(s.id);
      const before = JSON.stringify({ n: run.grid[4]!.spirit, levels: run.levels, rng: run.rng.s });
      const a = projectTally(run);
      expect(JSON.stringify({ n: run.grid[4]!.spirit, levels: run.levels, rng: run.rng.s })).toBe(before);
      expect(projectTally(run).total).toBe(a.total);
    }
  });

  it('Puppet Master retriggers the mirrored cell', () => {
    const base = newRun('S07'); base.trinkets = []; loom(base);
    const run = withSpirit('puppet_master', 0);
    // Cell 8 (an 8 of Knots) is on 3 lines and scores once more on each.
    expect(scoreTally(run).chips - scoreTally(base).chips).toBe(3 * 8);
  });

  it('the Old Tortoise grows each time it scores and keeps it', () => {
    const run = withSpirit('tortoise');
    scoreTally(run);
    expect(run.grid[4]!.spirit!.n).toBe(2 * 4);
  });

  it('the Cicada and Beckoning Cat act at the end of a round', () => {
    const run = newRun('S07B');
    const cicada = makeSpiritTile(run, 'cicada');
    const cat = makeSpiritTile(run, 'beckoning_cat');
    run.bag.push(cicada, cat);
    run.talliesLeft = 2;
    const reward = computeReward(run);
    expect(cicada.spirit!.n).toBe(1);
    expect(reward.lines.find((l) => l.label === 'Beckoning Cat')?.amount).toBe(2);
  });

  it('the Abbot of Ash counts every Burned tile', () => {
    const run = newRun('S07C');
    const abbot = makeSpiritTile(run, 'abbot_of_ash');
    run.bag.push(abbot);
    burn(run, [0, 1]);
    expect(abbot.spirit!.n).toBe(2);
  });

  it('the Rickshaw Runner adds a Burn when placed', () => {
    const run = newRun('S07D');
    run.hand[0] = makeSpiritTile(run, 'rickshaw_runner');
    const b = run.burnsLeft;
    place(run, 0, 0);
    expect(run.burnsLeft).toBe(b + 1);
  });
});
