import { describe, expect, it } from 'vitest';
import { newRun, place, canTally, computeReward, handSize, landingCell, startHour } from '../src/game/run';
import { scoreTally, topPattern } from '../src/game/scoring';
import { BOSS_BY_ID, BOSS_TIPS } from '../src/game/bosses';
import type { RunState, Tile } from '../src/game/types';

function bossRun(id: string): RunState {
  const r = newRun('collectors');
  r.hour = 2;
  r.bossId = id;
  startHour(r);
  return r;
}
const t = (r: RunState, suit: 'coin' | 'moon' | 'knot', rank: number): Tile => ({ id: r.nextId++, suit, rank, enh: 'none', edition: 'base' });

describe('New Collectors', () => {
  it('all have tips', () => {
    for (const id of ['parrot', 'miser', 'hawker', 'juggler', 'star_eater']) {
      expect(BOSS_BY_ID[id]).toBeTruthy();
      expect(BOSS_TIPS[id]).toBeTruthy();
    }
  });

  it('the Parrot scores each pattern once per Tally', () => {
    const r = bossRun('parrot');
    // Three rows of Echo-free pairs: rows are all Pairs.
    r.grid = [t(r, 'coin', 2), t(r, 'moon', 2), t(r, 'knot', 7), t(r, 'coin', 4), t(r, 'moon', 4), t(r, 'knot', 9), t(r, 'coin', 6), t(r, 'moon', 6), t(r, 'knot', 1)];
    const res = scoreTally(r);
    const counts = new Map<string, number>();
    for (const l of res.lines) counts.set(l.pattern, (counts.get(l.pattern) ?? 0) + 1);
    for (const n of counts.values()) expect(n).toBe(1);
  });

  it('the Hawker fills the Loom in reading order', () => {
    const r = bossRun('hawker');
    expect(handSize(r)).toBe(5); // (no extra tile in hand any more)
    // Whichever cell is picked, the tile lands in the first open one: the last cell, then the center, then the corner.
    const a = r.hand[0].id;
    expect(landingCell(r, 8)).toBe(0);
    expect(place(r, 0, 8)).toBe(true);
    expect(r.grid[0]?.id).toBe(a);
    expect(r.grid[8]).toBeNull();
    const b = r.hand[0].id;
    place(r, 0, 4);
    expect(r.grid[1]?.id).toBe(b);
    expect(r.grid[4]).toBeNull();
    place(r, 0, 0); // a filled cell picked: still the next open one
    expect(r.grid[2]).not.toBeNull();
    // A part-filled Loom can still be tallied.
    expect(canTally(r)).toBe(true);
    for (let c = 3; c < 9; c++) place(r, 0, 8);
    expect(r.grid.every((t) => t)).toBe(true);
  });

  it('the Miser pays no interest', () => {
    const r = bossRun('miser');
    r.gold = 40;
    expect(computeReward(r).lines.some((l) => l.label.startsWith('Interest'))).toBe(false);
  });

  it('the Star Eater flattens the top pattern only', () => {
    const r = bossRun('star_eater');
    expect(topPattern(r)).toBe(null);
    r.levels.pair = 4; r.levels.triad = 2;
    expect(topPattern(r)).toBe('pair');
  });

  it('the Juggler trades a Tally for hand size', () => {
    const r = bossRun('juggler');
    expect(handSize(r)).toBe(7);
    expect(r.talliesLeft).toBe(2);
  });
});

describe('The Funhouse and the Masked Guest', () => {
  it('have tips and portraits', () => {
    for (const id of ['funhouse', 'masked_guest']) {
      expect(BOSS_BY_ID[id]).toBeTruthy();
      expect(BOSS_TIPS[id]).toBeTruthy();
    }
  });

  it('the Funhouse lands each tile in the opposite cell', () => {
    const r = bossRun('funhouse');
    const first = r.hand[0];
    expect(place(r, 0, 0)).toBe(true);
    expect(r.grid[8]).toBe(first);
    expect(r.grid[0]).toBeNull();
    // Picking the top-left again would land on the filled bottom-right.
    expect(place(r, 0, 0)).toBe(false);
    const mid = r.hand[0];
    expect(place(r, 0, 4)).toBe(true);
    expect(r.grid[4]).toBe(mid);
    expect(place(r, 0, 5)).toBe(true);
    expect(r.grid[3]).not.toBeNull();
  });

  it('other Collectors place where you pick', () => {
    const r = bossRun('parrot');
    const first = r.hand[0];
    place(r, 0, 0);
    expect(r.grid[0]).toBe(first);
  });
});
