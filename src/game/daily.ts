// The Daily Moon: one seed per calendar day, the same run for everyone.
// Daily runs always use the Plain Satchel, Debt 1 and the starting collection
// (nothing from a player's unlocks), so every player faces exactly the same run.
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

/** Local calendar day as YYYY-MM-DD. */
export function dailyKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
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
