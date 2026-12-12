// Endless Week: one seed per week, the same run for everyone, ranked by the best single Tally.
// Like the Daily Moon it is the Plain Satchel, Debt 1 and the starting collection, so every player faces the same deal.
// Unlike the Daily it is made for going long: win the eight nights, keep weaving into Endless, and post the biggest
// Tally the run ever makes. A week runs Monday 00:00 UTC to the next Monday, keyed by that Monday's date.
import type { RunState } from './types';
import { dailyKey, dailyNow } from './daily';

export interface WeeklyResult {
  /** The biggest single Tally in any run of this week's seed. */
  bestTally: number;
  /** The furthest Night that run reached (past 8 is Endless). */
  night: number;
  /** Runs of this week's seed started and finished. */
  attempts: number;
}

/** The week a moment falls in, as its Monday's date (YYYY-MM-DD, UTC). */
export function weekKey(t = dailyNow()): string {
  const d = new Date(t);
  const back = (d.getUTCDay() + 6) % 7; // Monday 0 ... Sunday 6
  return dailyKey(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back)));
}

/** The week before a week key. */
export function prevWeekKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return dailyKey(new Date(Date.UTC(y, m - 1, d - 7)));
}

/** When the next Endless Week begins (Monday 00:00 UTC), as a time stamp. */
export function nextWeekAt(t = dailyNow()): number {
  const [y, m, d] = weekKey(t).split('-').map(Number);
  return Date.UTC(y, m - 1, d + 7);
}

export const weeklySeed = (key: string) => `WEEKLY-${key}`;

/** Is this seed this week's (or a later) Endless Week? Those are played from the menu only. */
export function isUpcomingWeeklySeed(seed: string, thisWeek: string): boolean {
  const m = /^WEEKLY-(\d{4}-\d{2}-\d{2})$/.exec(seed.trim().toUpperCase());
  return !!m && m[1] >= thisWeek;
}

export function weeklyResult(run: RunState): Omit<WeeklyResult, 'attempts'> {
  return { bestTally: Math.floor(run.stats.bestTally), night: run.night };
}

/** Is a better than b? The bigger Tally; ties go to the run that went further. */
export function betterWeekly(a: Omit<WeeklyResult, 'attempts'>, b: Omit<WeeklyResult, 'attempts'> | undefined): boolean {
  if (!b) return true;
  if (a.bestTally !== b.bestTally) return a.bestTally > b.bestTally;
  return a.night > b.night;
}
