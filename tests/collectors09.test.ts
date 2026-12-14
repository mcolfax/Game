import { describe, expect, it } from 'vitest';
import { newRun, place, canTally, handSize, landingCell, startHour } from '../src/game/run';
import { topPattern } from '../src/game/scoring';
import { BOSS_BY_ID, BOSS_TIPS } from '../src/game/bosses';
import type { RunState } from '../src/game/types';

function bossRun(id: string): RunState {
  const r = newRun('collectors');
  r.hour = 2;
  r.bossId = id;
  startHour(r);
  return r;
}

describe('New Collectors', () => {
  it('all have tips', () => {
    for (const id of ['parrot', 'miser', 'hawker', 'juggler', 'star_eater']) {
      expect(BOSS_BY_ID[id]).toBeTruthy();
      expect(BOSS_TIPS[id]).toBeTruthy();
    }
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

  it('the Funhouse lands each tile in the opposite cell while the Loom is upside down', () => {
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
