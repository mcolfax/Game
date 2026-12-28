import { describe, it, expect } from 'vitest';
import { newRun, applyTally } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import { LOOM_PATTERN_BY_ID } from '../src/game/loom-patterns';
import type { RunState, Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number): Tile => ({ id, suit, rank, enh: 'none', edition: 'base' });
const loom = (spec: [Tile['suit'], number][]) => spec.map(([s, r], i) => tile(100 + i, s, r));
const fresh = (): RunState => { const r = newRun('loom-patterns'); r.trinkets = []; return r; };
const without = (run: RunState, grid: (Tile | null)[]) => { const r = fresh(); r.grid = grid; return scoreTally(r); };

const LO_SHU = loom([['coin', 4], ['moon', 9], ['knot', 2], ['knot', 3], ['coin', 5], ['moon', 7], ['moon', 8], ['knot', 1], ['coin', 6]]);
const TAPESTRY = loom([['coin', 4], ['coin', 5], ['coin', 6], ['moon', 4], ['moon', 5], ['moon', 6], ['knot', 4], ['knot', 5], ['knot', 6]]);
const PURE = loom([3, 8, 1, 6, 4, 9, 7, 2, 5].map((n) => ['moon', n] as [Tile['suit'], number]));
const FULL_ECHO = loom(Array.from({ length: 9 }, () => ['moon', 7] as [Tile['suit'], number]));

describe('secret Loom patterns', () => {
  it('finds the Lo Shu in every turn and mirror, and nothing on an ordinary Loom', () => {
    const run = fresh();
    run.grid = LO_SHU;
    expect(scoreTally(run).loom).toEqual(['loshu']);
    const rot = [6, 3, 0, 7, 4, 1, 8, 5, 2];
    const flip = [2, 1, 0, 5, 4, 3, 8, 7, 6];
    let g = LO_SHU;
    for (let k = 0; k < 4; k++) {
      g = rot.map((i) => g[i]);
      run.grid = g;
      expect(scoreTally(run).loom).toEqual(['loshu']);
      run.grid = flip.map((i) => g[i]);
      expect(scoreTally(run).loom).toEqual(['loshu']);
    }
    run.grid = loom([['coin', 4], ['moon', 9], ['knot', 2], ['knot', 3], ['coin', 5], ['moon', 7], ['moon', 8], ['knot', 1], ['coin', 7]]);
    expect(scoreTally(run).loom).toEqual([]);
  });

  it('needs every number once: nine 5s add to 15 on every line but are not a Lo Shu', () => {
    const run = fresh();
    run.grid = loom(Array.from({ length: 9 }, (_, i) => [(['coin', 'moon', 'knot'] as const)[i % 3], 5] as [Tile['suit'], number]));
    expect(scoreTally(run).loom).not.toContain('loshu');
  });

  it('lets an Omen stand in for the missing number', () => {
    const run = fresh();
    run.grid = LO_SHU.slice();
    run.grid[4] = tile(200, 'omen', 0);
    expect(scoreTally(run).loom).toContain('loshu');
  });

  it('finds a Tapestry and a Full Echo, which never overlap', () => {
    const run = fresh();
    run.grid = TAPESTRY;
    expect(scoreTally(run).loom).toEqual(['tapestry']);
    run.grid = FULL_ECHO;
    expect(scoreTally(run).loom).toEqual(['full_echo']);
    // Turned on its side (rows of Triads, columns of Chains) it is still a Tapestry.
    run.grid = [0, 3, 6, 1, 4, 7, 2, 5, 8].map((i) => TAPESTRY[i]);
    expect(scoreTally(run).loom).toEqual(['tapestry']);
  });

  it('finds a Pure Thread in any order, and only with every number once in one suit', () => {
    const run = fresh();
    run.grid = PURE;
    expect(scoreTally(run).loom).toEqual(['pure_thread']);
    run.grid = PURE.slice().sort((a, b) => a.rank - b.rank);
    expect(scoreTally(run).loom).toEqual(['pure_thread']);
    run.grid = PURE.map((t, i) => (i === 4 ? { ...t, suit: 'coin' as const } : t));
    expect(scoreTally(run).loom).toEqual([]);
    run.grid = PURE.map((t, i) => (i === 4 ? { ...t, rank: 5 } : t));
    expect(scoreTally(run).loom).toEqual([]);
    run.grid = PURE.map((t, i) => (i === 4 ? null : t));
    expect(scoreTally(run).loom).toEqual([]);
  });

  it('lets Omens fill the gaps in a Pure Thread, but not cover a repeat', () => {
    const run = fresh();
    run.grid = PURE.map((t, i) => (i === 0 || i === 4 ? tile(200 + i, 'omen', 0) : t));
    expect(scoreTally(run).loom).toContain('pure_thread');
    run.grid = run.grid.map((t, i) => (i === 1 ? { ...t!, rank: 1 } : t));
    expect(scoreTally(run).loom).not.toContain('pure_thread');
  });

  it('pays both when a Lo Shu is all one suit', () => {
    const run = fresh();
    run.grid = LO_SHU.map((t) => ({ ...t, suit: 'knot' as const }));
    expect(scoreTally(run).loom).toEqual(['pure_thread', 'loshu']);
  });

  it('can be left out, for the bot looking at a Loom padded with wild tiles', () => {
    const run = fresh();
    run.grid = LO_SHU;
    expect(scoreTally(run, { secret: false }).loom).toEqual([]);
  });

  it('adds its Chips and Mult after the lines, then multiplies the Mult', () => {
    const base = without(fresh(), LO_SHU);
    const lp = LOOM_PATTERN_BY_ID.loshu;
    const ev = base.events.find((e) => e.loom === 'loshu')!;
    expect(ev.tone).toBe('pattern');
    const i = base.events.indexOf(ev);
    const before = base.events[i - 1];
    expect(ev.chips).toBe(before.chips + lp.chips);
    expect(ev.mult).toBe(before.mult + lp.mult);
    expect(base.events[i + 1].mult).toBeCloseTo(ev.mult * lp.x);
  });

  it('cannot be made when a Collector blanks a line it needs', () => {
    const run = fresh();
    run.bossId = 'gate'; // The Gatekeeper: no columns
    run.hour = 2;
    run.grid = TAPESTRY;
    expect(scoreTally(run).loom).toEqual([]);
  });

  it('records a feat when the Tally is applied', () => {
    const run = fresh();
    run.grid = TAPESTRY;
    applyTally(run, scoreTally(run));
    expect(run.stats.feats).toContain('loom:tapestry');
  });
});
