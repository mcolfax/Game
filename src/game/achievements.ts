// Achievements: milestones that never unlock content, only bragging rights.
// Ids use Steam's ACH_ style so they can map one-to-one onto Steamworks later.
import type { Profile } from './profile';
import type { RunState } from './types';
import { BOSSES } from './bosses';
import { SPIRITS, SPIRIT_BY_ID } from './spirits';
import { trinketSlots } from './run';
import { LESSON_COUNT } from './unlocks';
import { CHALLENGES } from './challenges';

export interface AchCtx {
  p: Profile;
  /** The run being played or just finished (not a lesson). */
  run?: RunState;
}

export interface AchDef {
  id: string;
  name: string;
  desc: string;
  glyph: string;
  group: 'Progress' | 'Scoring' | 'Building' | 'Collectors' | 'Collection';
  /** Hidden as "???" until earned: the surprising ones players should stumble on. */
  secret?: boolean;
  check(c: AchCtx): boolean;
  progress?(p: Profile): [number, number];
}

const R = (c: AchCtx, f: (r: RunState) => boolean) => !!c.run && !c.run.tutorial && f(c.run);
const feat = (c: AchCtx, f: string) => R(c, (r) => (r.stats.feats ?? []).includes(f));
const FINALES = BOSSES.filter((b) => b.finale).map((b) => b.id);

export const ACHIEVEMENTS: AchDef[] = [
  // Progress
  { id: 'ACH_FIRST_TALLY', name: 'First Thread', desc: 'Tally for the first time.', glyph: '⌇', group: 'Progress', check: (c) => R(c, (r) => r.stats.tallies >= 1) },
  { id: 'ACH_NIGHT_2', name: 'Dawn Breaks', desc: 'Survive your first Night.', glyph: '◔', group: 'Progress', check: (c) => c.p.furthestNight >= 2 },
  { id: 'ACH_NIGHT_5', name: 'Past Midnight', desc: 'Reach Night 5.', glyph: '◑', group: 'Progress', check: (c) => c.p.furthestNight >= 5 },
  { id: 'ACH_WIN', name: 'Debt-Free', desc: 'Win a run.', glyph: '●', group: 'Progress', check: (c) => c.p.wins >= 1 },
  { id: 'ACH_DEBT_3', name: 'Deep in Debt', desc: 'Win on Debt 3 or higher.', glyph: '⚖', group: 'Progress', check: (c) => c.p.maxDebtWon >= 3, progress: (p) => [Math.min(3, p.maxDebtWon), 3] },
  { id: 'ACH_DEBT_8', name: 'Paid in Full', desc: 'Win on Debt 8.', glyph: '♚', group: 'Progress', check: (c) => c.p.maxDebtWon >= 8, progress: (p) => [Math.min(8, p.maxDebtWon), 8] },
  { id: 'ACH_DEBT_6', name: "The Moon's Equal", desc: 'Win on Debt 6.', glyph: '♛', group: 'Progress', check: (c) => c.p.maxDebtWon >= 6, progress: (p) => [Math.min(6, p.maxDebtWon), 6] },
  { id: 'ACH_RECKONING', secret: true, name: 'Nothing Left Owed', desc: 'Beat the Moon in the Reckoning.', glyph: '◍', group: 'Progress', check: (c) => !!c.p.reckoningWon },
  { id: 'ACH_RECK_INTEREST', secret: true, name: 'Vig-Free', desc: "Pay the Moon's Vig round in a single Tally.", glyph: '◔', group: 'Scoring', check: (c) => feat(c, 'interestFree') },
  { id: 'ACH_RECK_DEBT4', secret: true, name: 'Square Account', desc: 'Beat the Moon on Debt 4 or higher.', glyph: '◕', group: 'Progress', check: (c) => R(c, (r) => !!r.reckoning && r.phase === 'victory' && r.debt >= 4) },
  { id: 'ACH_RECK_PERSIST', secret: true, name: 'Persistent Debtor', desc: 'Beat the Moon after she has collected from you 3 times.', glyph: '♺', group: 'Progress', check: (c) => !!c.p.reckoningWon && (c.p.reckoningLosses ?? 0) >= 3 },
  { id: 'ACH_ENDLESS_12', secret: true, name: 'Endless Night', desc: 'Reach Night 12 in Endless mode.', glyph: '∞', group: 'Progress', check: (c) => R(c, (r) => r.endless && r.night >= 12) },
  {
    id: 'ACH_SATCHELS_5', name: 'Well Travelled', desc: 'Win with 5 different satchels.', glyph: '⚘', group: 'Progress',
    check: (c) => Object.keys(c.p.satchelWins).length >= 5, progress: (p) => [Math.min(5, Object.keys(p.satchelWins).length), 5],
  },
  {
    id: 'ACH_DAILY_7', name: 'Daily Devotion', desc: 'Play the Daily Moon on 7 different days.', glyph: '☾', group: 'Progress',
    check: (c) => Object.keys(c.p.daily ?? {}).length >= 7, progress: (p) => [Math.min(7, Object.keys(p.daily ?? {}).length), 7],
  },
  { id: 'ACH_CHALLENGE', name: 'Rule Bender', desc: 'Win a Challenge run.', glyph: '⚑', group: 'Progress', check: (c) => (c.p.challengesWon ?? []).length >= 1 },
  {
    id: 'ACH_CHALLENGES_ALL', name: 'No Rule Unbroken', desc: 'Win every Challenge run.', glyph: '⚜', group: 'Progress',
    check: (c) => CHALLENGES.every((ch) => (c.p.challengesWon ?? []).includes(ch.id)),
    progress: (p) => [CHALLENGES.filter((ch) => (p.challengesWon ?? []).includes(ch.id)).length, CHALLENGES.length],
  },
  { id: 'ACH_SKIP_3', name: 'Fashionably Late', desc: 'Skip 3 rounds for Tags in one run.', glyph: '⇥', group: 'Progress', check: (c) => R(c, (r) => (r.stats.skips ?? 0) >= 3) },
  {
    id: 'ACH_TRAINING', name: 'Apprentice Weaver', desc: 'Finish every Training lesson.', glyph: '✎', group: 'Progress',
    check: (c) => c.p.lessonsDone.length >= LESSON_COUNT, progress: (p) => [Math.min(LESSON_COUNT, p.lessonsDone.length), LESSON_COUNT],
  },
  // Scoring
  { id: 'ACH_TALLY_10K', name: 'Five Figures', desc: 'Score 10,000 in one Tally.', glyph: '⁂', group: 'Scoring', check: (c) => c.p.bestTally >= 1e4 || R(c, (r) => r.stats.bestTally >= 1e4) },
  { id: 'ACH_TALLY_100K', name: 'Moonshot', desc: 'Score 100,000 in one Tally.', glyph: '✶', group: 'Scoring', check: (c) => c.p.bestTally >= 1e5 || R(c, (r) => r.stats.bestTally >= 1e5) },
  { id: 'ACH_TALLY_1M', name: 'To the Moon', desc: 'Score 1,000,000 in one Tally.', glyph: '✹', group: 'Scoring', check: (c) => c.p.bestTally >= 1e6 || R(c, (r) => r.stats.bestTally >= 1e6) },
  { id: 'ACH_ALL_LINES', name: 'Full Loom', desc: 'Score all 8 lines in one Tally.', glyph: '⊞', group: 'Scoring', check: (c) => R(c, (r) => r.stats.bestLines >= 8) },
  { id: 'ACH_ECHO', name: 'Perfect Echo', desc: 'Score an Echo (three identical tiles).', glyph: '≡', group: 'Scoring', check: (c) => feat(c, 'echo') },
  { id: 'ACH_SECRET_PATTERN', secret: true, name: 'Hidden in the Weave', desc: 'Make a secret Loom pattern.', glyph: '⌗', group: 'Scoring', check: (c) => R(c, (r) => (r.stats.feats ?? []).some((f) => f.startsWith('loom:'))) },
  { id: 'ACH_PURE_THREAD', secret: true, name: 'Cut from One Cloth', desc: 'Fill the Loom with 1 to 9 in a single suit.', glyph: '▦', group: 'Scoring', check: (c) => feat(c, 'loom:pure_thread') },
  { id: 'ACH_ECHO_3', secret: true, name: 'Hall of Mirrors', desc: 'Score 3 Echoes in one Tally.', glyph: '⧉', group: 'Scoring', check: (c) => feat(c, 'echo3') },
  { id: 'ACH_OVERKILL', secret: true, name: 'Overpaid', desc: "Score 10× a round's whole debt in one Tally.", glyph: '⇈', group: 'Scoring', check: (c) => feat(c, 'overkill') },
  { id: 'ACH_ONE_TALLY', secret: true, name: 'One and Done', desc: 'Pay a Collector round with your first Tally.', glyph: '①', group: 'Scoring', check: (c) => feat(c, 'oneTallyBoss') },
  { id: 'ACH_CLUTCH', secret: true, name: 'Just in Time', desc: 'Pay a Collector round on your very last Tally.', glyph: '⌛', group: 'Scoring', check: (c) => feat(c, 'clutch') },
  // Building
  { id: 'ACH_SPIRITS_5', name: 'Haunted Satchel', desc: 'Own 5 Spirit Tiles at once.', glyph: '✺', group: 'Building', check: (c) => R(c, (r) => r.bag.filter((t) => t.spirit).length >= 5) },
  { id: 'ACH_LEGENDARY', name: 'Legend of the Market', desc: 'Own a legendary Spirit Tile.', glyph: '❖', group: 'Building', check: (c) => R(c, (r) => r.bag.some((t) => t.spirit && SPIRIT_BY_ID[t.spirit.id].rarity === 'legendary')) },
  { id: 'ACH_SPIRIT_LV3', name: 'Master Craft', desc: 'Raise a Spirit Tile to level 3.', glyph: '⁙', group: 'Building', check: (c) => R(c, (r) => r.bag.some((t) => (t.spirit?.level ?? 0) >= 3)) },
  { id: 'ACH_FULL_RACK', name: 'Full Rack', desc: 'Fill every trinket slot.', glyph: '▤', group: 'Building', check: (c) => R(c, (r) => r.trinkets.length >= trinketSlots(r)) },
  { id: 'ACH_PATTERN_LV5', name: 'Stargazer', desc: 'Raise a pattern to level 5.', glyph: '✧', group: 'Building', check: (c) => R(c, (r) => Math.max(...Object.values(r.levels)) >= 5) },
  { id: 'ACH_FORTUNES_10', name: 'Fortune Favours', desc: 'Use 10 Fortunes in one run.', glyph: '☸', group: 'Building', check: (c) => R(c, (r) => r.stats.fortunesUsed >= 10) },
  { id: 'ACH_ALL_SEALS', secret: true, name: 'Signed and Sealed', desc: 'Own tiles with all 4 kinds of Wax Seal.', glyph: '✾', group: 'Building', check: (c) => R(c, (r) => new Set(r.bag.map((t) => t.seal).filter(Boolean)).size >= 4) },
  { id: 'ACH_RICH', secret: true, name: 'Moneybags', desc: 'Hold $50 at once.', glyph: '¤', group: 'Building', check: (c) => R(c, (r) => r.gold >= 50) },
  { id: 'ACH_THIN_BAG', secret: true, name: 'Less Is More', desc: 'Get your bag down to 20 tiles or fewer.', glyph: '◡', group: 'Building', check: (c) => R(c, (r) => r.bag.length <= 20) },
  { id: 'ACH_CHARTERED', name: 'By Royal Charter', desc: 'Sign 5 Charters in one run.', glyph: '✍', group: 'Building', check: (c) => R(c, (r) => (r.charters ?? []).length >= 5) },
  {
    id: 'ACH_EVOLVE', name: 'Fused at Dawn', desc: 'Evolve a Spirit Tile.', glyph: '⟁', group: 'Building',
    check: (c) => R(c, (r) => (r.stats.feats ?? []).some((f) => f.startsWith('evolve:'))) || (c.p.seen.evolutions ?? []).length > 0,
  },
  { id: 'ACH_FAT_BAG', secret: true, name: 'Magpie', desc: 'Grow your bag to 40 tiles or more.', glyph: '◓', group: 'Building', check: (c) => R(c, (r) => r.bag.length >= 40) },
  // Collectors
  {
    id: 'ACH_FINALES', name: 'Every Face of the Moon', desc: 'Beat all three final Collectors.', glyph: '◯', group: 'Collectors',
    check: (c) => FINALES.every((id) => (c.p.finalesBeaten ?? []).includes(id)), progress: (p) => [(p.finalesBeaten ?? []).length, FINALES.length],
  },
  {
    id: 'ACH_ALL_COLLECTORS', name: 'Seen Them All', desc: 'Meet every Collector.', glyph: '⚷', group: 'Collectors',
    check: (c) => BOSSES.every((b) => c.p.seen.bosses.includes(b.id)), progress: (p) => [p.seen.bosses.filter((id) => BOSSES.some((b) => b.id === id)).length, BOSSES.length],
  },
  // Collection
  {
    id: 'ACH_ALL_SPIRITS', name: 'Curator of Spirits', desc: 'See every Spirit Tile.', glyph: '❦', group: 'Collection',
    check: (c) => SPIRITS.every((s) => c.p.seen.spirits.includes(s.id)), progress: (p) => [p.seen.spirits.filter((id) => SPIRIT_BY_ID[id]).length, SPIRITS.length],
  },
];

export const ACH_BY_ID: Record<string, AchDef> = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

/** Record anything newly earned and return it, in list order. */
export function evaluateAchievements(c: AchCtx): AchDef[] {
  c.p.achievements ??= [];
  const fresh: AchDef[] = [];
  for (const a of ACHIEVEMENTS) {
    if (c.p.achievements.includes(a.id)) continue;
    if (a.check(c)) { c.p.achievements.push(a.id); fresh.push(a); }
  }
  return fresh;
}
