import { describe, it, expect } from 'vitest';
import { newRun, applyTally, startHour } from '../src/game/run';
import { scoreTally, rootChips } from '../src/game/scoring';
import { BOSSES } from '../src/game/bosses';
import { FORTUNE_BY_ID } from '../src/game/fortunes';
import type { RunState, Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number, extra: Partial<Tile> = {}): Tile => ({ id, suit, rank, enh: 'none', edition: 'base', ...extra });

function fresh(seed = 'RT'): RunState {
  const run = newRun(seed);
  run.trinkets = [];
  run.target = 1e9;
  return run;
}

describe('Rooted tiles', () => {
  it('stay on the Loom after a Tally, one Tally older; other tiles go to the discard pile', () => {
    const run = fresh();
    const root = tile(901, 'coin', 5, { enh: 'rooted' });
    const other = tile(902, 'coin', 5);
    run.bag.push(root, other);
    run.grid = [null, null, null, null, root, other, null, null, null];
    applyTally(run, scoreTally(run));
    expect(run.grid[4]).toBe(root);
    expect(root.rootN).toBe(1);
    expect(run.grid[5]).toBeNull();
    expect(run.discard).toContain(other);
    expect(run.discard).not.toContain(root);
    applyTally(run, scoreTally(run));
    expect(root.rootN).toBe(2);
    expect(rootChips(root)).toBe(30);
  });

  it('score +10 Chips, and +10 more for each Tally they have stayed', () => {
    const run = fresh();
    run.hand = [];
    run.grid = [tile(901, 'coin', 5, { enh: 'rooted', rootN: 2 }), tile(902, 'coin', 5), tile(903, 'coin', 5), null, null, null, null, null, null];
    const ev = scoreTally(run).events.filter((e) => e.fx === 'root');
    expect(ev.length).toBe(1);
    expect(ev[0].text).toBe('+30');
  });

  it('are cleared and reset when the next round starts', () => {
    const run = fresh();
    const root = tile(901, 'coin', 5, { enh: 'rooted' });
    run.bag.push(root);
    run.grid = [root, null, null, null, null, null, null, null, null];
    applyTally(run, scoreTally(run));
    expect(root.rootN).toBe(1);
    startHour(run);
    expect(run.grid.every((g) => g === null)).toBe(true);
    expect(root.rootN).toBeUndefined();
  });

  it('do not stay while the Ink Thief makes tiles plain', () => {
    const run = fresh();
    const thief = BOSSES.find((b) => b.plainTiles)!;
    run.bossId = thief.id; run.hour = 2;
    const root = tile(901, 'coin', 5, { enh: 'rooted' });
    run.bag.push(root);
    run.grid = [root, null, null, null, null, null, null, null, null];
    applyTally(run, scoreTally(run));
    expect(run.grid[0]).toBeNull();
  });

  it('Root Water roots up to 2 tiles', () => {
    const run = fresh();
    const a = tile(901, 'coin', 3), b = tile(902, 'moon', 4);
    expect(FORTUNE_BY_ID.root_water.use(run, [a, b])).toBeTruthy();
    expect([a.enh, b.enh]).toEqual(['rooted', 'rooted']);
  });
});
