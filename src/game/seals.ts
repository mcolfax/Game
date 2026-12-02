// Wax Seals: a third tile modifier (alongside enhancements and Editions). One per tile.
import type { Seal } from './types';

export const SEALS: Record<Seal, { name: string; desc: string; color: string }> = {
  vermilion: { name: 'Vermilion Seal', desc: 'This tile scores one extra time.', color: '#d8432f' },
  gold: { name: 'Gold Seal', desc: 'Earns $2 the first time it scores each Tally.', color: '#e8b04a' },
  jade: { name: 'Jade Seal', desc: 'When you Burn this tile, gain a random Fortune (if you have room).', color: '#3fae8c' },
  indigo: { name: 'Indigo Seal', desc: 'When placed: +1 hand size until the next Tally.', color: '#6a6ee0' },
};

export const SEAL_IDS = Object.keys(SEALS) as Seal[];
