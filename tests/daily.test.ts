import { describe, it, expect } from 'vitest';
import { newRun } from '../src/game/run';
import { dailyKey, dailySeed, dailyLocked, betterDaily, prevDailyKey, nextDailyAt, dailyNow, setClockSkew } from '../src/game/daily';
import { defaultProfile, recordDaily } from '../src/game/profile';
import { rollShop } from '../src/game/run';
import { LOCKABLE } from '../src/game/share';

describe('Daily Moon', () => {
  it('is the same day for every player in the world: the UTC date', () => {
    // 23:30 UTC on Dec 2 is already Dec 3 in Tokyo and still Dec 2 in Los Angeles: everyone plays Dec 2's Moon.
    const t = Date.UTC(2026, 11, 2, 23, 30);
    expect(dailyKey(new Date(t))).toBe('2026-12-02');
    expect(dailyKey(new Date(Date.UTC(2026, 11, 3, 0, 0)))).toBe('2026-12-03');
    expect(nextDailyAt(t)).toBe(Date.UTC(2026, 11, 3));
    expect(prevDailyKey('2026-12-01')).toBe('2026-11-30');
    expect(prevDailyKey('2027-01-01')).toBe('2026-12-31');
  });

  it('takes the server clock when it is known', () => {
    const before = dailyNow();
    setClockSkew(36 * 3600_000); // this device is a day and a half slow
    expect(dailyNow() - before).toBeGreaterThanOrEqual(36 * 3600_000 - 1000);
    expect(dailyKey()).toBe(dailyKey(new Date(Date.now() + 36 * 3600_000)));
    setClockSkew(Number.NaN); // ignored
    expect(dailyNow() - Date.now()).toBeGreaterThan(35 * 3600_000);
    setClockSkew(0);
  });

  it('deals the same run for everyone, whatever they have unlocked', () => {
    const mk = () => newRun({ seedText: dailySeed('2026-12-02'), satchelId: 'plain', debt: 1, locked: dailyLocked(), daily: '2026-12-02' });
    const deal = (r: ReturnType<typeof mk>) => JSON.stringify({ bag: r.bag, hand: r.hand, boss: r.bossId, shop: rollShop(r), rng: r.rng });
    expect(deal(mk())).toBe(deal(mk()));
    // The Daily never uses a player's unlocks: it locks everything that can be locked.
    expect([...dailyLocked()].sort()).toEqual([...LOCKABLE].sort());
  });

  it('uses a date key and the same run for everyone', () => {
    expect(dailyKey(new Date(Date.UTC(2026, 11, 2, 12)))).toBe('2026-12-02');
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
