import type { Enh, PatternId, RunState, Seal } from './types';
import { pick, shuffle } from './rng';
import { PATTERN_ORDER } from './patterns';
import { SEAL_IDS } from './seals';
import { gainFortune } from './fortunes';

/**
 * Tags: the reward for skipping Dusk or Midnight (like Balatro's skip tags). Skipping gives up
 * that round's pay and the market after it. Some Tags act at once; "market" Tags wait for the
 * next Night Market and apply there.
 */
export interface TagDef {
  id: string;
  name: string;
  glyph: string;
  desc: string;
  /** Applies in the next market instead of at once. */
  market?: boolean;
  /** Immediate effect; returns a short message. */
  apply?(run: RunState): string;
}

const plainBagTiles = (run: RunState) => run.bag.filter((t) => !t.spirit && t.suit !== 'omen');

export const TAGS: TagDef[] = [
  { id: 'purse', name: 'Purse Tag', glyph: '⛁', desc: 'Gain $8 now.', apply: (run) => { run.gold += 8; run.stats.goldEarned += 8; return '+$8'; } },
  {
    id: 'fortune', name: 'Fortune Tag', glyph: '❦', desc: 'Gain 2 random Fortunes (if you have room).',
    apply: (run) => { let n = 0; for (let i = 0; i < 2; i++) if (gainFortune(run)) n++; return n ? `${n} Fortune${n > 1 ? 's' : ''} gained` : 'No room for Fortunes'; },
  },
  {
    id: 'stars', name: 'Star Tag', glyph: '✵', desc: 'Level up 2 random patterns.',
    apply: (run) => {
      const ps = shuffle(run.rng, [...PATTERN_ORDER]).slice(0, 2) as PatternId[];
      for (const p of ps) run.levels[p]++;
      return `${ps.join(' and ')} levelled up`;
    },
  },
  {
    id: 'gild', name: 'Gilt Tag', glyph: '◆', desc: '3 random plain tiles in your bag become Gilded.',
    apply: (run) => {
      const pool = shuffle(run.rng, plainBagTiles(run).filter((t) => t.enh === 'none')).slice(0, 3);
      for (const t of pool) t.enh = 'gilded' as Enh;
      return `${pool.length} tiles Gilded`;
    },
  },
  {
    id: 'seal', name: 'Wax Tag', glyph: '✾', desc: '2 random tiles in your bag gain a random Wax Seal.',
    apply: (run) => {
      const pool = shuffle(run.rng, plainBagTiles(run).filter((t) => !t.seal)).slice(0, 2);
      for (const t of pool) t.seal = pick(run.rng, SEAL_IDS) as Seal;
      return `${pool.length} tiles sealed`;
    },
  },
  { id: 'interest', name: 'Ledger Tag', glyph: '⊕', desc: 'Your next round pays double interest.', market: false },
  { id: 'coupon', name: 'Coupon Tag', glyph: '✂︎', desc: 'Next market: the first trinket and the first Spirit Tile on offer are free.', market: true },
  { id: 'reroll', name: 'Lantern Tag', glyph: '⟳', desc: 'Next market: your first 3 rerolls are free.', market: true },
  { id: 'charter', name: 'Seal of Office', glyph: '⚜︎', desc: 'Next market: the Charter costs $5 less.', market: true },
  { id: 'spirit_pack', name: 'Spirit Tag', glyph: '✺', desc: 'Next market: a free Spirit Pack.', market: true },
];

export const TAG_BY_ID: Record<string, TagDef> = Object.fromEntries(TAGS.map((t) => [t.id, t]));
