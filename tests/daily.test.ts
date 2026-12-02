import { describe, it, expect } from 'vitest';
import { newRun } from '../src/game/run';
import { dailyKey, dailySeed, dailyLocked, betterDaily } from '../src/game/daily';
import { defaultProfile, recordDaily } from '../src/game/profile';

describe('Daily Moon', () => {
  it('uses a date key and the same run for everyone', () => {
    expect(dailyKey(new Date(2026, 11, 2))).toBe('2026-12-02');
    const mk = () => newRun({ seedText: dailySeed('2026-12-02'), satchelId: 'plain', debt: 1, locked: dailyLocked(), daily: '2026-12-02' });
    const a = mk(), b = mk();
    expect(a.hand.map((t) => t.id)).toEqual(b.hand.map((t) => t.id));
    expect(a.bossId).toBe(b.bossId);
    expect(a.daily).toBe('2026-12-02');
  });

  it('ranks further runs first, then debt paid', () => {
    const base = { won: false, night: 2, hour: 1, paid: 5000, bestTally: 900 };
    expect(betterDaily({ ...base, night: 3, hour: 0, paid: 10 }, base)).toBe(true);
    expect(betterDaily({ ...base, paid: 4000 }, base)).toBe(false);
    expect(betterDaily({ ...base, won: true }, base)).toBe(true);
  });

  it('keeps the best result per day and counts tries', () => {
    const p = defaultProfile();
    const run = newRun({ seedText: dailySeed('2026-12-02'), daily: '2026-12-02' });
    run.phase = 'gameover';
    run.night = 2;
    expect(recordDaily(p, run)).toBe(true);
    run.night = 1;
    expect(recordDaily(p, run)).toBe(false);
    expect(p.daily['2026-12-02'].night).toBe(2);
    expect(p.daily['2026-12-02'].attempts).toBe(2);
  });
});
