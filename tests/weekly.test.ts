import { describe, it, expect } from 'vitest';
import { weekKey, prevWeekKey, nextWeekAt, isUpcomingWeeklySeed, weeklySeed, betterWeekly } from '../src/game/weekly';
import { newRun, canReckon } from '../src/game/run';
import { dailyLocked } from '../src/game/daily';
import { defaultProfile, recordWeekly, recordRunEnd } from '../src/game/profile';

describe('Endless Week', () => {
  it('a week is keyed by its Monday (UTC), and turns over at Monday 00:00 UTC', () => {
    expect(weekKey(Date.UTC(2026, 11, 12, 15))).toBe('2026-12-07'); // a Saturday
    expect(weekKey(Date.UTC(2026, 11, 13, 23, 59))).toBe('2026-12-07'); // Sunday night
    expect(weekKey(Date.UTC(2026, 11, 14, 0, 0))).toBe('2026-12-14'); // Monday
    expect(weekKey(Date.UTC(2027, 0, 2))).toBe('2026-12-28'); // across the new year
    expect(prevWeekKey('2027-01-04')).toBe('2026-12-28');
    expect(nextWeekAt(Date.UTC(2026, 11, 12, 15))).toBe(Date.UTC(2026, 11, 14));
  });

  it("this week's seed (and later ones) is played from the menu only; past weeks can be replayed", () => {
    expect(isUpcomingWeeklySeed(weeklySeed('2026-12-07'), '2026-12-07')).toBe(true);
    expect(isUpcomingWeeklySeed('weekly-2026-12-14', '2026-12-07')).toBe(true);
    expect(isUpcomingWeeklySeed(weeklySeed('2026-11-30'), '2026-12-07')).toBe(false);
    expect(isUpcomingWeeklySeed('MOONS', '2026-12-07')).toBe(false);
  });

  it('every player gets the same run, and a won run goes on to Endless, not the Reckoning', () => {
    const a = newRun({ seedText: weeklySeed('2026-12-07'), satchelId: 'plain', debt: 1, locked: dailyLocked(), weekly: '2026-12-07' });
    const b = newRun({ seedText: weeklySeed('2026-12-07'), satchelId: 'plain', debt: 1, locked: dailyLocked(), weekly: '2026-12-07' });
    expect(a.bag.map((t) => `${t.suit}${t.rank}`)).toEqual(b.bag.map((t) => `${t.suit}${t.rank}`));
    a.phase = 'victory';
    expect(canReckon(a)).toBe(false);
  });

  it('ranks by the biggest Tally, then the furthest Night', () => {
    expect(betterWeekly({ bestTally: 10, night: 3 }, { bestTally: 9, night: 20 })).toBe(true);
    expect(betterWeekly({ bestTally: 10, night: 12 }, { bestTally: 10, night: 9 })).toBe(true);
    expect(betterWeekly({ bestTally: 10, night: 9 }, { bestTally: 10, night: 9 })).toBe(false);
  });

  it('keeps the best Tally of the week; a won run that goes on to Endless counts as one try', () => {
    const p = defaultProfile();
    const run = newRun({ seedText: weeklySeed('2026-12-07'), weekly: '2026-12-07' });
    run.stats.bestTally = 5000; run.night = 8; run.phase = 'victory';
    expect(recordWeekly(p, run)).toBe(true);
    expect(p.weekly['2026-12-07']).toEqual({ bestTally: 5000, night: 8, attempts: 1 });
    run.endless = true; run.night = 11; run.stats.bestTally = 90000; run.phase = 'gameover';
    expect(recordWeekly(p, run)).toBe(true);
    expect(p.weekly['2026-12-07']).toEqual({ bestTally: 90000, night: 11, attempts: 1 });
    const lost = newRun({ seedText: weeklySeed('2026-12-07'), weekly: '2026-12-07' });
    lost.stats.bestTally = 300; lost.night = 2; lost.phase = 'gameover';
    expect(recordWeekly(p, lost)).toBe(false);
    expect(p.weekly['2026-12-07']).toEqual({ bestTally: 90000, night: 11, attempts: 2 });
  });

  it('an Endless run ending posts its bigger Tally through the usual run-end record', () => {
    const p = defaultProfile();
    const run = newRun({ seedText: weeklySeed('2026-12-07'), weekly: '2026-12-07' });
    run.stats.bestTally = 5000; run.night = 8; run.phase = 'victory';
    recordRunEnd(p, run);
    run.endless = true; run.night = 12; run.stats.bestTally = 777_000; run.phase = 'gameover';
    recordRunEnd(p, run);
    expect(p.weekly['2026-12-07']).toEqual({ bestTally: 777_000, night: 12, attempts: 1 });
    expect(run.weeklyNewBest).toBe(true);
  });
});
