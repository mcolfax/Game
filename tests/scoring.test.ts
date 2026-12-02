import { describe, it, expect } from 'vitest';
import { classify, evaluateLine } from '../src/game/patterns';
import { newRun, place, applyTally, burn, buy, collectReward } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import type { RunState, Tile } from '../src/game/types';

const f = (suit: 'coin' | 'moon' | 'knot', rank: number) => ({ suit, rank });
const tile = (id: number, suit: Tile['suit'], rank: number, enh: Tile['enh'] = 'none'): Tile => ({ id, suit, rank, enh });

describe('patterns', () => {
  it('classifies each pattern', () => {
    expect(classify([f('coin', 4), f('coin', 4), f('coin', 4)])).toBe('echo');
    expect(classify([f('coin', 4), f('moon', 4), f('knot', 4)])).toBe('triad');
    expect(classify([f('moon', 5), f('moon', 3), f('moon', 4)])).toBe('chain');
    expect(classify([f('moon', 5), f('coin', 3), f('moon', 4)])).toBe('stair');
    expect(classify([f('knot', 1), f('knot', 5), f('knot', 9)])).toBe('thread');
    expect(classify([f('knot', 1), f('coin', 1), f('knot', 9)])).toBe('pair');
    expect(classify([f('knot', 1), f('coin', 5), f('moon', 9)])).toBe('prism');
    expect(classify([f('knot', 1), f('knot', 5), f('moon', 9)])).toBeNull();
    expect(classify([f('knot', 8), f('knot', 9), f('knot', 1)])).toBe('thread'); // no wraparound
  });

  it('omens resolve to the best possible pattern', () => {
    const r = evaluateLine([tile(1, 'coin', 4), tile(2, 'omen', 0), tile(3, 'coin', 4)]);
    expect(r?.pattern).toBe('echo');
    const r2 = evaluateLine([tile(1, 'coin', 4), tile(2, 'omen', 0), tile(3, 'moon', 6)]);
    expect(r2?.pattern).toBe('stair');
  });
});

function fillGrid(run: RunState, tiles: Tile[]) {
  run.grid = tiles.slice();
}

describe('scoring', () => {
  it('pools chips and mult across lines', () => {
    const run = newRun('TEST');
    // Rows: coin 1-2-3 chain / moon 1-2-3 chain / knot 1-2-3 chain; columns are triads; diags are stairs.
    fillGrid(run, [
      tile(1, 'coin', 1), tile(2, 'coin', 2), tile(3, 'coin', 3),
      tile(4, 'moon', 1), tile(5, 'moon', 2), tile(6, 'moon', 3),
      tile(7, 'knot', 1), tile(8, 'knot', 2), tile(9, 'knot', 3),
    ]);
    const res = scoreTally(run);
    expect(res.lines.map((l) => l.pattern)).toEqual(['chain', 'chain', 'chain', 'triad', 'triad', 'triad', 'stair', 'stair']);
    // pattern chips: 3*35 + 3*40 + 2*20 = 265; tile chips: rows 18 + cols 18 + diags (1+2+3)*2 = 48
    expect(res.chips).toBe(265 + 48);
    expect(res.mult).toBe(3 * 4 + 3 * 5 + 2 * 3);
    expect(res.total).toBe(res.chips * res.mult);
  });

  it('trinkets and enhancements apply', () => {
    const run = newRun('TEST');
    run.trinkets.push({ uid: 999, id: 'paper_lantern', n: 0 });
    fillGrid(run, [
      null, null, null,
      tile(1, 'coin', 5), tile(2, 'moon', 5, 'inked'), tile(3, 'knot', 5),
      null, null, null,
    ] as Tile[]);
    const res = scoreTally(run);
    // Triad 40 chips/5 mult; tiles 5+ (5+20)*2 + 5
    expect(res.chips).toBe(40 + 5 + 50 + 5);
    expect(res.mult).toBe(5);
  });

  it('a full hour can be played and won', () => {
    const run = newRun('TEST');
    run.target = 1;
    while (run.grid.some((g) => g === null)) place(run, 0, run.grid.indexOf(null));
    applyTally(run, scoreTally(run));
    expect(run.phase).toBe('reward');
    collectReward(run);
    expect(run.phase).toBe('shop');
    expect(run.hour).toBe(1);
  });

  it('burn replaces tiles and consumes a burn', () => {
    const run = newRun('TEST');
    const before = run.hand.map((t) => t.id);
    expect(burn(run, [0, 1])).toBe(true);
    expect(run.burnsLeft).toBe(1);
    expect(run.hand.length).toBe(5);
    expect(run.hand.map((t) => t.id)).not.toEqual(before);
  });

  it('cannot buy without gold', () => {
    const run = newRun('TEST');
    run.phase = 'shop';
    run.gold = 0;
    run.shop = [{ kind: 'star', pattern: 'pair', cost: 3, sold: false }];
    expect(buy(run, 0)).toBe(false);
    run.gold = 3;
    expect(buy(run, 0)).toBe(true);
    expect(run.levels.pair).toBe(2);
  });
});
