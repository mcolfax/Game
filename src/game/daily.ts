// The Daily Moon: one seed per day, the same run for everyone.
// Daily runs always use the Plain Satchel, Debt 1 and the starting collection
// (nothing from a player's unlocks), so every player faces exactly the same run.
// The day is the UTC calendar day, so every player in the world is on the same Daily at the same moment, and a new
// one rises at 00:00 UTC. The seed comes from the date alone (`dailySeed`), so it needs no server and works offline;
// when the leaderboard server is reachable its clock corrects a device whose clock is wrong (`setClockSkew`).
import type { RunState } from './types';
import { NIGHTS } from './run';
import { UNLOCKS, lockedIds } from './unlocks';

export interface DailyResult {
  won: boolean;
  night: number;
  hour: number;
  /** Total debt paid across every round. */
  paid: number;
  bestTally: number;
  attempts: number;
}

let skew = 0;
/** How far this device's clock is behind the server's, in ms (from the leaderboard server; 0 until then). */
export function setClockSkew(ms: number): void {
  if (Number.isFinite(ms)) skew = Math.round(ms);
}
/** Now, by the server's clock when it is known. */
export function dailyNow(): number {
  return Date.now() + skew;
}

/** The Daily Moon's day for a moment, as YYYY-MM-DD: the UTC calendar day. */
export function dailyKey(d = new Date(dailyNow())): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}`;
}

/** The day before a day key. */
export function prevDailyKey(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return dailyKey(new Date(Date.UTC(y, m - 1, d - 1)));
}

/** When the next Daily Moon rises (00:00 UTC), as a time stamp. */
export function nextDailyAt(t = dailyNow()): number {
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1);
}

export const dailySeed = (key: string) => `DAILY-${key}`;

/** Everything a fresh profile has locked: the same for every player. */
export function dailyLocked(): string[] {
  return UNLOCKS.filter((u) => u.kind !== 'satchel').flatMap(lockedIds);
}

export function dailyResult(run: RunState): Omit<DailyResult, 'attempts'> {
  return {
    won: run.phase === 'victory',
    night: run.night,
    hour: run.hour,
    paid: (run.stats.hours ?? []).reduce((a, h) => a + Math.min(h.score, h.target), 0),
    bestTally: run.stats.bestTally,
  };
}

/** Rounds cleared, as a single number to rank runs by. */
export function roundsCleared(r: Pick<DailyResult, 'won' | 'night' | 'hour'>): number {
  return r.won ? NIGHTS * 3 : (r.night - 1) * 3 + r.hour;
}

/** Is a better than b? Further wins; ties go to more debt paid, then the best Tally. */
export function betterDaily(a: Omit<DailyResult, 'attempts'>, b: Omit<DailyResult, 'attempts'> | undefined): boolean {
  if (!b) return true;
  const ra = roundsCleared(a), rb = roundsCleared(b);
  if (ra !== rb) return ra > rb;
  if (a.paid !== b.paid) return a.paid > b.paid;
  return a.bestTally > b.bestTally;
}
