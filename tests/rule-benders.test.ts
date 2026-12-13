import { describe, it, expect } from 'vitest';
import { newRun, makeTrinket } from '../src/game/run';
import { scoreTally, previewLines, lineRules } from '../src/game/scoring';
import { classify } from '../src/game/patterns';
import type { Face, RunState, Tile } from '../src/game/types';

const f = (suit: Face['suit'], rank: number): Face => ({ suit, rank });
const tile = (id: number, suit: Tile['suit'], rank: number): Tile => ({ id, suit, rank, enh: 'none', edition: 'base' });

function run(...ids: string[]): RunState {
  const r = newRun('BEND');
  r.trinkets = ids.map((id) => makeTrinket(r, id));
  r.grid = Array(9).fill(null);
  return r;
}

describe('rule-benders', () => {
  it('Skipping Stone: Stairs and Chains may skip one number', () => {
    const skip = { skip: true };
    expect(classify([f('coin', 2), f('moon', 4), f('knot', 6)])).toBe('prism');
    expect(classify([f('coin', 2), f('moon', 4), f('knot', 6)], skip)).toBe('stair');
    expect(classify([f('moon', 3), f('moon', 4), f('moon', 6)], skip)).toBe('chain');
    expect(classify([f('moon', 3), f('moon', 4), f('moon', 5)], skip)).toBe('chain');
    // Two gaps in one step, or a repeated number, still do not count.
    expect(classify([f('coin', 2), f('moon', 5), f('knot', 6)], skip)).toBe('prism');
    expect(classify([f('coin', 2), f('coin', 2), f('coin', 4)], skip)).toBe('thread');
  });

  it('Muddy Water: Moons and Knots count as one suit, and a Prism still reads the printed suits', () => {
    const muddy = { muddy: true };
    expect(classify([f('moon', 1), f('knot', 5), f('moon', 9)], muddy)).toBe('thread');
    expect(classify([f('moon', 4), f('knot', 5), f('knot', 6)], muddy)).toBe('chain');
    expect(classify([f('moon', 7), f('knot', 7), f('knot', 7)], muddy)).toBe('echo');
    expect(classify([f('coin', 1), f('moon', 5), f('knot', 9)], muddy)).toBe('prism');
    expect(classify([f('coin', 1), f('moon', 5), f('moon', 9)], muddy)).toBeNull();
  });

  it('the trinkets bend the real Tally and the line preview', () => {
    const r = run('skipping_stone');
    r.grid[0] = tile(1, 'coin', 2); r.grid[1] = tile(2, 'moon', 4); r.grid[2] = tile(3, 'knot', 6);
    expect(lineRules(r)).toEqual({ skip: true });
    expect(previewLines(r)[0].pattern).toBe('stair');
    expect(scoreTally(r).lines.map((l) => l.pattern)).toEqual(['stair']);
    r.trinkets = [];
    expect(scoreTally(r).lines.map((l) => l.pattern)).toEqual(['prism']);
  });

  it('Loose Weave: an unfinished line adds its tiles’ numbers as Chips', () => {
    const r = run('loose_weave');
    r.grid[0] = tile(1, 'coin', 3); r.grid[4] = tile(2, 'moon', 7);
    const res = scoreTally(r);
    // Top row 3, left column 3, middle row 7, middle column 7, falling diagonal 3+7, rising diagonal 7.
    expect(res.chips).toBe(3 + 3 + 7 + 7 + 10 + 7);
    expect(res.lines).toHaveLength(0);
    // No scoring line, but the loose Chips still count at ×1.
    expect(res.total).toBe(res.chips);
    r.trinkets = [];
    expect(scoreTally(r).total).toBe(0);
  });

  it('Loose Weave leaves full lines alone', () => {
    const r = run('loose_weave');
    r.grid = [
      tile(1, 'coin', 1), tile(2, 'coin', 2), tile(3, 'coin', 3),
      tile(4, 'moon', 1), tile(5, 'moon', 2), tile(6, 'moon', 3),
      tile(7, 'knot', 1), tile(8, 'knot', 2), tile(9, 'knot', 3),
    ];
    const bare = run();
    bare.grid = r.grid;
    expect(scoreTally(r).chips).toBe(scoreTally(bare).chips);
  });
});
