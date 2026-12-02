import { describe, expect, it } from 'vitest';
import { newRun, place, canTally, computeReward, handSize, startHour } from '../src/game/run';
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

  it('the Hawker only takes a full Loom', () => {
    const r = bossRun('hawker');
    expect(handSize(r)).toBe(6);
    place(r, 0, 0);
    expect(canTally(r)).toBe(false);
    for (let c = 1; c < 9; c++) place(r, 0, c);
    expect(canTally(r)).toBe(true);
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
