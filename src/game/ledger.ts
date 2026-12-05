// The Moon's ledger: every won run pays the principal and quietly accrues Interest. When enough has piled up
// (and the player has won with enough different Satchels), the Moon comes to collect it in person.
import type { Profile } from './profile';

/** Interest the ledger must hold before the Moon comes. */
export const INTEREST_NEEDED = 12;
/** Distinct Satchels that must have a stamp (a win) before the Moon comes. */
export const STAMPS_NEEDED = 3;

/** What one counted win adds: 1, plus 1 more the first time that Satchel has won. */
export const interestFor = (isNewSatchel: boolean): number => 1 + (isNewSatchel ? 1 : 0);

export interface LedgerStatus {
  interest: number;
  interestNeeded: number;
  stamps: number;
  stampsNeeded: number;
  /** Both bars are full: the next winning run ends with the Moon's visit. */
  due: boolean;
  /** The Moon has already been beaten; the ledger is closed. */
  paid: boolean;
}

export function ledgerStatus(p: Pick<Profile, 'interest' | 'stamps' | 'reckoningWon'>): LedgerStatus {
  const interest = p.interest ?? 0;
  const stamps = (p.stamps ?? []).length;
  const paid = !!p.reckoningWon;
  return {
    interest, interestNeeded: INTEREST_NEEDED, stamps, stampsNeeded: STAMPS_NEEDED,
    due: !paid && interest >= INTEREST_NEEDED && stamps >= STAMPS_NEEDED, paid,
  };
}

/**
 * Add a finished win to the ledger. Only real runs count: Daily Moons, Challenges and Endless
 * continuations never add interest. Returns the interest added (0 when the run does not count).
 */
export function accrueInterest(p: Profile, run: { satchelId: string; daily?: string; challenge?: string; endless: boolean }): number {
  if (run.daily || run.challenge || run.endless) return 0;
  const isNew = !p.stamps.includes(run.satchelId);
  if (isNew) p.stamps.push(run.satchelId);
  const add = interestFor(isNew);
  p.interest += add;
  return add;
}

/** Older profiles: one interest per win, plus one for each Satchel they have already won with. */
export function migrateLedger(p: Profile): void {
  if (typeof p.interest !== 'number') {
    p.stamps = Object.keys(p.satchelWins ?? {});
    p.interest = (p.wins ?? 0) + p.stamps.length;
  }
  p.stamps ??= [];
  p.reckoningWon ??= false;
  p.reckoningLosses ??= 0;
}
