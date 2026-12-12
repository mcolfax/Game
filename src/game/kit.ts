// Glim's kit: the items that care about Glim's wagers. They unlock together the first time the player wins a wager
// (the unlock 'kit:glims_kit' in unlocks.ts), and a run's pools offer them only while Glim's offers are on: never with
// wagers turned off in Settings (unless a challenge makes his wagers a must: On the Hook), in a challenge that keeps
// Glim away (Closed Book), in a tutorial or in a practice fight, where Glim posts nothing.
import type { RunState } from './types';

export const KIT_UNLOCK = 'glims_kit';

/** Every kit item, by id: trinkets, a Spirit Tile, Fortunes and a Charter pair. */
export const KIT_ITEMS = ['notched_stick', 'hand_warmer', 'peeking_glass', 'calling_card', 'slip_runner', 'marked_coin', 'bookies_whistle', 'glims_book', 'glims_favour'] as const;

const KIT = new Set<string>(KIT_ITEMS);
export const isKit = (id: string): boolean => KIT.has(id);

type GlimFlags = Pick<RunState, 'wagersOff' | 'noGlim' | 'mustBet' | 'tutorial' | 'practice'>;

/** Glim posts nothing in this run: his offers are off in Settings (On the Hook overrides that), a challenge keeps him
 *  away, or it is a tutorial or a practice fight. */
export function glimAway(run: GlimFlags): boolean {
  return !!((run.wagersOff && !run.mustBet) || run.noGlim || run.tutorial || run.practice);
}

/** May this run's market, packs and gifts offer the item? Not if it is locked, nor a kit item while Glim posts nothing. */
export function offerable(run: Pick<RunState, 'locked'> & GlimFlags, id: string): boolean {
  if (run.locked.includes(id)) return false;
  return !KIT.has(id) || !glimAway(run);
}
