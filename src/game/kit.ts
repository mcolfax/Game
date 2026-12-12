// Glim's kit: the items that care about Glim's wagers. They unlock together the first time the player wins a wager
// (the unlock 'kit:glims_kit' in unlocks.ts), and a run's pools offer them only while Glim's offers are on: never with
// wagers turned off in Settings, in a tutorial or in a practice fight, where Glim posts nothing.
import type { RunState } from './types';

export const KIT_UNLOCK = 'glims_kit';

/** Every kit item, by id: trinkets, a Spirit Tile, Fortunes and a Charter pair. */
export const KIT_ITEMS = ['notched_stick', 'hand_warmer', 'peeking_glass', 'calling_card', 'slip_runner', 'marked_coin', 'bookies_whistle', 'glims_book', 'glims_favour'] as const;

const KIT = new Set<string>(KIT_ITEMS);
export const isKit = (id: string): boolean => KIT.has(id);

/** May this run's market, packs and gifts offer the item? Not if it is locked, nor a kit item while Glim posts nothing. */
export function offerable(run: Pick<RunState, 'locked' | 'wagersOff' | 'tutorial' | 'practice'>, id: string): boolean {
  if (run.locked.includes(id)) return false;
  return !KIT.has(id) || !(run.wagersOff || run.tutorial || run.practice);
}
