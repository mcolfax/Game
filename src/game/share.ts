// Shared seeds. A seed alone does not decide a run: the Satchel, the Debt, a Challenge and which unlockable Spirit Tiles
// and trinkets can turn up in the market all change what the seed deals. A share code carries all of them, so a friend
// who types it in plays the same run.
//
//   K7P2QXM-ABAAD7KQ
//   └seed─┘ │││││  └┴ check (2 letters, so a typo or a custom seed with a dash is not taken for a code)
//           │││└┴─── open unlocks: 5 per letter, in UNLOCKS order, trailing locked ones left off
//           ││└────── challenge (A for none, then CHALLENGES order)
//           │└─────── Debt
//           └──────── Satchel (SATCHELS order)
//   (the first letter after the dash is the format: A)
//
// The orders are part of the format: new Satchels, Challenges and unlocks must be added at the end of their lists.
// An unlock missing from an older code (it did not exist yet) is read as locked. One unlock can open several items
// (Glim's kit): its one bit stands for all of them.
import { SATCHELS, SATCHEL_BY_ID, DEBTS } from './satchels';
import { CHALLENGES, CHALLENGE_BY_ID } from './challenges';
import { UNLOCKS, lockedIds } from './unlocks';
import { seedFromString } from './rng';
import type { RunState } from './types';

/** The letters used for seeds and codes: no I, O, 0 or 1, so nothing reads as something else. */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const FORMAT = 'A';

/** The unlocks a code records, one bit each, in this order. */
export const SHARE_GATES: readonly (readonly string[])[] = UNLOCKS.filter((u) => u.kind !== 'satchel').map(lockedIds);

/** Every Spirit Tile, trinket and kit item that has to be unlocked. */
export const LOCKABLE: readonly string[] = [...new Set(SHARE_GATES.flat())];

export interface SharedRun {
  seed: string;
  satchelId: string;
  debt: number;
  challenge?: string;
  /** Lockable Spirit Tiles, trinkets and kit items that could not turn up in the run (whole unlocks: see SHARE_GATES). */
  locked: string[];
}

/** The longest seed a player can type. */
export const SEED_MAX = 16;

const letter = (n: number) => CODE_ALPHABET[n];
const value = (c: string) => CODE_ALPHABET.indexOf(c);

function check(seed: string, body: string): string {
  const h = seedFromString(`${seed}-${body}|share`);
  return letter(h & 31) + letter((h >>> 5) & 31);
}

/** The share code for a run's setup. */
export function encodeShare(s: SharedRun): string {
  const satchel = Math.max(0, SATCHELS.findIndex((x) => x.id === s.satchelId));
  const ch = s.challenge ? CHALLENGES.findIndex((c) => c.id === s.challenge) + 1 : 0;
  const bits = SHARE_GATES.map((ids) => (ids.some((id) => s.locked.includes(id)) ? 0 : 1));
  let mask = '';
  for (let i = 0; i < bits.length; i += 5) {
    let n = 0;
    for (let b = 0; b < 5; b++) n |= (bits[i + b] ?? 0) << b;
    mask += letter(n);
  }
  mask = mask.replace(/A+$/, '');
  const body = FORMAT + letter(satchel) + letter(Math.max(1, Math.min(DEBTS.length, s.debt))) + letter(Math.max(0, ch)) + mask;
  return `${s.seed}-${body}${check(s.seed, body)}`;
}

/** Read a share code (any case, spaces around it ignored). Null when the text is not one: then it is a plain seed. */
export function decodeShare(text: string): SharedRun | null {
  const t = text.trim().toUpperCase();
  const dash = t.lastIndexOf('-');
  if (dash <= 0) return null;
  const seed = t.slice(0, dash), tail = t.slice(dash + 1);
  if (seed.length > SEED_MAX || seed.startsWith('@') || tail.length < 6 || [...tail].some((c) => value(c) < 0)) return null;
  const body = tail.slice(0, -2);
  if (body[0] !== FORMAT || check(seed, body) !== tail.slice(-2)) return null;
  const satchel = SATCHELS[value(body[1])];
  const debt = value(body[2]);
  const ch = value(body[3]);
  if (!satchel || debt < 1 || debt > DEBTS.length || ch > CHALLENGES.length) return null;
  const mask = body.slice(4);
  const shut = SHARE_GATES.filter((_, i) => {
    const c = mask[Math.floor(i / 5)];
    return !c || !((value(c) >> (i % 5)) & 1);
  });
  const locked = LOCKABLE.filter((id) => shut.some((ids) => ids.includes(id)));
  return { seed, satchelId: satchel.id, debt, challenge: ch ? CHALLENGES[ch - 1].id : undefined, locked };
}

/** The setup a run was started with, ready to share. Null for runs that cannot be replayed from a code. */
export function runShare(r: Pick<RunState, 'seedText' | 'satchelId' | 'debt' | 'challenge' | 'locked' | 'tutorial' | 'practice'>): SharedRun | null {
  if (r.tutorial || r.practice || r.seedText.startsWith('@')) return null;
  // A Challenge's banned items are in run.locked too; the Challenge puts them back itself, so they are left out here.
  const ban = new Set(r.challenge ? CHALLENGE_BY_ID[r.challenge]?.noItems ?? [] : []);
  return { seed: r.seedText, satchelId: r.satchelId, debt: r.debt, challenge: r.challenge, locked: LOCKABLE.filter((id) => r.locked.includes(id) && !ban.has(id)) };
}

export function runShareCode(r: Parameters<typeof runShare>[0]): string | null {
  const s = runShare(r);
  return s ? encodeShare(s) : null;
}

/** What a player can play of a shared run with their own unlocks. */
export interface ShareFit {
  share: SharedRun;
  /** Spirit Tiles and trinkets to keep out of the market: the code's and the player's own locked ones together. */
  locked: string[];
  /** The code's Satchel, Debt and Challenge are all open to this player. */
  setupOk: boolean;
  /** What stands in the way, in words ('the Ember Satchel', 'Debt 4'). */
  missing: string[];
  /** Unlockables the sharer could find that this player has not unlocked yet (the market can differ). */
  extraLocked: number;
}

/**
 * Fit a shared run to a player. Nothing locked is ever opened by a code (locked things never appear in the market):
 * the run keeps the code's locked items out as well as the player's own, so it plays exactly as shared whenever the
 * player has unlocked at least what the sharer had.
 */
export function fitShare(share: SharedRun, own: { locked: string[]; satchelOpen: (id: string) => boolean; maxDebt: number; challengesOpen: boolean }): ShareFit {
  const missing: string[] = [];
  const fixed = share.challenge ? CHALLENGE_BY_ID[share.challenge]?.satchelId : undefined; // the challenge brings its own
  if (!fixed && !own.satchelOpen(share.satchelId)) missing.push(`the ${SATCHEL_BY_ID[share.satchelId]?.name ?? share.satchelId}`);
  if (share.debt > own.maxDebt) missing.push(`Debt ${share.debt}`);
  if (share.challenge && !own.challengesOpen) missing.push(`Challenges (${CHALLENGE_BY_ID[share.challenge]?.name ?? share.challenge})`);
  const extraLocked = own.locked.filter((id) => LOCKABLE.includes(id) && !share.locked.includes(id)).length;
  return { share, locked: [...new Set([...share.locked, ...own.locked])], setupOk: missing.length === 0, missing, extraLocked };
}

/** A Daily Moon seed (DAILY-YYYY-MM-DD) for the given day or a later one: those are played from the Daily Moon only. */
export function isUpcomingDailySeed(seed: string, today: string): boolean {
  const m = /^DAILY-(\d{4}-\d{2}-\d{2})$/.exec(seed.trim().toUpperCase());
  return !!m && m[1] >= today;
}
