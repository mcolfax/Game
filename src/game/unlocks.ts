// Permanent unlocks: satchels, Spirit Tiles and trinkets earned by winning runs and hitting milestones, and Glim's kit
// (the wager items, kit.ts), which opens all at once the first time the player wins one of Glim's wagers.
// Once unlocked, an entry stays unlocked forever (stored in profile.unlocks).
import type { Profile } from './profile';
import type { RunState } from './types';
import { SATCHEL_BY_ID } from './satchels';
import { SPIRIT_BY_ID } from './spirits';
import { TRINKET_BY_ID } from './trinkets';
import { KIT_ITEMS, KIT_UNLOCK, isKit } from './kit';

export type UnlockKind = 'satchel' | 'spirit' | 'trinket' | 'kit';

export interface UnlockCtx {
  p: Profile;
  /** A run in progress or just finished (already counted in the profile when finished). */
  run?: RunState;
  /** True while the run is still being played (its stats are not yet in the profile). */
  live?: boolean;
}

export interface UnlockDef {
  kind: UnlockKind;
  id: string;
  cond: string;
  check(c: UnlockCtx): boolean;
  /** Optional [current, goal] for a progress bar. */
  progress?(p: Profile): [number, number];
}

export const LESSON_COUNT = 8;
const satchelWon = (p: Profile, id: string) => (p.satchelWins[id] ?? 0) >= 1;
const winsWith = (id: string, name: string): Pick<UnlockDef, 'cond' | 'check' | 'progress'> => ({
  cond: `Win a run with the ${name}`,
  check: ({ p }) => satchelWon(p, id),
  progress: (p) => [Math.min(1, p.satchelWins[id] ?? 0), 1],
});
const runStat = (c: UnlockCtx, f: (r: RunState) => boolean) => !!c.run && !c.run.tutorial && f(c.run);
const maxLevel = (r: RunState) => Math.max(...Object.values(r.levels));
const spiritCount = (r: RunState) => r.bag.filter((t) => t.spirit).length;
const sealCount = (r: RunState) => r.bag.filter((t) => t.seal).length;
const sealKinds = (r: RunState) => new Set(r.bag.map((t) => t.seal).filter(Boolean)).size;

export const UNLOCKS: UnlockDef[] = [
  // ---------------------------------------------------------------- satchels
  { kind: 'satchel', id: 'lantern', cond: 'Reach Night 2', check: ({ p }) => p.furthestNight >= 2, progress: (p) => [Math.min(2, p.furthestNight), 2] },
  { kind: 'satchel', id: 'tide', cond: 'Reach Night 3', check: ({ p }) => p.furthestNight >= 3, progress: (p) => [Math.min(3, p.furthestNight), 3] },
  { kind: 'satchel', id: 'merchant', cond: 'Reach Night 4', check: ({ p }) => p.furthestNight >= 4, progress: (p) => [Math.min(4, p.furthestNight), 4] },
  { kind: 'satchel', id: 'gambler', cond: 'Reach Night 5', check: ({ p }) => p.furthestNight >= 5, progress: (p) => [Math.min(5, p.furthestNight), 5] },
  { kind: 'satchel', id: 'ascetic', cond: 'Win a run', check: ({ p }) => p.wins >= 1, progress: (p) => [Math.min(1, p.wins), 1] },
  { kind: 'satchel', id: 'eclipse', cond: 'Win on Debt 2 or higher', check: ({ p }) => p.maxDebtWon >= 2, progress: (p) => [Math.min(2, p.maxDebtWon), 2] },
  { kind: 'satchel', id: 'scribe', ...winsWith('plain', 'Plain Satchel') },
  { kind: 'satchel', id: 'festival', ...winsWith('lantern', 'Lantern Satchel') },
  { kind: 'satchel', id: 'pearl', ...winsWith('tide', 'Tide Satchel') },
  { kind: 'satchel', id: 'pawn', ...winsWith('merchant', "Merchant's Purse") },
  { kind: 'satchel', id: 'fool', ...winsWith('gambler', "Gambler's Pouch") },
  { kind: 'satchel', id: 'collector', cond: 'Win on Debt 4 or higher', check: ({ p }) => p.maxDebtWon >= 4, progress: (p) => [Math.min(4, p.maxDebtWon), 4] },

  // ---------------------------------------------------------------- spirits
  { kind: 'spirit', id: 'bell_ringer', cond: 'Finish every Training lesson', check: ({ p }) => p.lessonsDone.length >= LESSON_COUNT, progress: (p) => [Math.min(LESSON_COUNT, p.lessonsDone.length), LESSON_COUNT] },
  {
    kind: 'spirit', id: 'weeping_willow', cond: 'Own 5 Spirit Tiles at once',
    check: (c) => runStat(c, (r) => spiritCount(r) >= 5),
  },
  {
    kind: 'spirit', id: 'moons_clerk', cond: 'Buy 15 Spirit Tiles (across all runs)',
    check: (c) => c.p.spiritsBought + (c.live && c.run ? c.run.stats.spiritsBought : 0) >= 15,
    progress: (p) => [Math.min(15, p.spiritsBought), 15],
  },
  {
    kind: 'spirit', id: 'paper_tiger', cond: 'Score 50,000 in a single Tally',
    check: (c) => c.p.bestTally >= 50000 || runStat(c, (r) => r.stats.bestTally >= 50000),
    progress: (p) => [Math.min(50000, p.bestTally), 50000],
  },
  {
    kind: 'spirit', id: 'star_chart', cond: 'Raise a pattern to level 5 in one run',
    check: (c) => runStat(c, (r) => maxLevel(r) >= 5),
  },
  {
    kind: 'spirit', id: 'debt_collector', cond: 'Hold $40 at once',
    check: (c) => runStat(c, (r) => r.gold >= 40),
  },
  { kind: 'spirit', id: 'hollow_mask', cond: 'Reach Night 6', check: ({ p }) => p.furthestNight >= 6, progress: (p) => [Math.min(6, p.furthestNight), 6] },
  { kind: 'spirit', id: 'usurer', cond: 'Beat the Moon in the Reckoning', check: ({ p }) => !!p.reckoningWon },
  { kind: 'spirit', id: 'kirin', cond: 'Win a run', check: ({ p }) => p.wins >= 1, progress: (p) => [Math.min(1, p.wins), 1] },
  { kind: 'spirit', id: 'old_moon', cond: 'Win on Debt 3 or higher', check: ({ p }) => p.maxDebtWon >= 3, progress: (p) => [Math.min(3, p.maxDebtWon), 3] },
  {
    kind: 'spirit', id: 'lady_lanterns', cond: 'Win with 3 different Satchels',
    check: ({ p }) => Object.keys(p.satchelWins).length >= 3,
    progress: (p) => [Math.min(3, Object.keys(p.satchelWins).length), 3],
  },
  {
    kind: 'spirit', id: 'fox_spirit', cond: 'Hold 4 Fortunes at once',
    check: (c) => runStat(c, (r) => r.fortunes.length >= 4),
  },
  {
    kind: 'spirit', id: 'jade_emperor', cond: 'Have 6 sealed tiles in your bag',
    check: (c) => runStat(c, (r) => sealCount(r) >= 6),
  },
  {
    kind: 'spirit', id: 'nine_tails', cond: 'Use 30 Fortunes (across all runs)',
    check: (c) => c.p.fortunesUsed + (c.live && c.run ? c.run.stats.fortunesUsed : 0) >= 30,
    progress: (p) => [Math.min(30, p.fortunesUsed), 30],
  },

  // ---------------------------------------------------------------- trinkets
  { kind: 'trinket', id: 'loaded_die', cond: 'Play 5 runs', check: ({ p }) => p.runs >= 5, progress: (p) => [Math.min(5, p.runs), 5] },
  {
    kind: 'trinket', id: 'full_moon', cond: 'Score all 8 lines in one Tally',
    check: (c) => runStat(c, (r) => r.stats.bestLines >= 8),
  },
  {
    kind: 'trinket', id: 'lone_lamp', cond: 'Win a run with 2 or fewer trinkets',
    check: (c) => runStat(c, (r) => r.phase === 'victory' && r.trinkets.length <= 2),
  },
  {
    kind: 'trinket', id: 'stamp_album', cond: 'Have all 4 kinds of Wax Seal in your bag',
    check: (c) => runStat(c, (r) => sealKinds(r) >= 4),
  },
  {
    kind: 'trinket', id: 'lucky_envelope', cond: 'Use 8 Fortunes in one run',
    check: (c) => runStat(c, (r) => r.stats.fortunesUsed >= 8),
  },
  { kind: 'trinket', id: 'hourglass', ...winsWith('ascetic', "Ascetic's Bowl") },

  // ---------------------------------------------------------------- Glim's kit
  {
    kind: 'kit', id: KIT_UNLOCK, cond: 'Win one of Glim’s wagers',
    check: (c) => runStat(c, (r) => (r.wager?.won ?? 0) >= 1),
  },
];

export const unlockKey = (u: { kind: UnlockKind; id: string }) => `${u.kind}:${u.id}`;
const LOCKABLE = new Set(UNLOCKS.map(unlockKey));

const KIT_KEY = `kit:${KIT_UNLOCK}`;

/** Content with no entry in the registry is available from the start. A kit item (a trinket or Spirit Tile of Glim's
 *  kit) is unlocked with the kit. */
export function isUnlocked(p: Profile, kind: UnlockKind, id: string): boolean {
  if (kind !== 'satchel' && isKit(id)) return p.unlocks.includes(KIT_KEY);
  const key = `${kind}:${id}`;
  return !LOCKABLE.has(key) || p.unlocks.includes(key);
}

/** The unlock an item waits on (a kit item: the kit's). */
export function unlockFor(kind: UnlockKind, id: string): UnlockDef | undefined {
  if (kind !== 'satchel' && isKit(id)) return UNLOCKS.find((u) => u.kind === 'kit');
  return UNLOCKS.find((u) => u.kind === kind && u.id === id);
}

/** The item ids an unlock holds back from a run's pools: its own, or for the kit, every kit item. */
export const lockedIds = (u: UnlockDef): string[] => (u.kind === 'kit' ? [...KIT_ITEMS] : [u.id]);

/** Spirit, trinket and kit item ids a new run must leave out of its pools. */
export function lockedContent(p: Profile): string[] {
  return UNLOCKS.filter((u) => u.kind !== 'satchel' && !p.unlocks.includes(unlockKey(u))).flatMap(lockedIds);
}

/** Check every locked entry; newly earned ones are recorded and returned. */
export function evaluateUnlocks(c: UnlockCtx): UnlockDef[] {
  const fresh: UnlockDef[] = [];
  for (const u of UNLOCKS) {
    const key = unlockKey(u);
    if (c.p.unlocks.includes(key)) continue;
    if (u.check(c)) {
      c.p.unlocks.push(key);
      fresh.push(u);
    }
  }
  return fresh;
}

export function unlockName(u: { kind: UnlockKind; id: string }): string {
  if (u.kind === 'kit') return 'Glim’s kit';
  if (u.kind === 'satchel') return SATCHEL_BY_ID[u.id].name;
  if (u.kind === 'spirit') return SPIRIT_BY_ID[u.id].name;
  return TRINKET_BY_ID[u.id].name;
}

export function unlockGlyph(u: { kind: UnlockKind; id: string }): string {
  if (u.kind === 'kit') return '✎';
  if (u.kind === 'satchel') return SATCHEL_BY_ID[u.id].glyph;
  if (u.kind === 'spirit') return SPIRIT_BY_ID[u.id].glyph;
  return TRINKET_BY_ID[u.id].glyph;
}

export const KIND_LABEL: Record<UnlockKind, string> = { satchel: 'Satchel', spirit: 'Spirit Tile', trinket: 'Trinket', kit: 'Wager items' };
