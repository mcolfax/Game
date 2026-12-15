import type { Edition } from './types';
import { next, type Rng } from './rng';

export interface EditionDef {
  id: Edition;
  name: string;
  tileDesc: string;
  trinketDesc: string;
  costAdd: number;
}

export const EDITIONS: Record<Edition, EditionDef> = {
  base: { id: 'base', name: 'Base', tileDesc: '', trinketDesc: '', costAdd: 0 },
  gilt: { id: 'gilt', name: 'Silvered', tileDesc: '+40 Chips when scored.', trinketDesc: '+40 Chips every Tally.', costAdd: 2 },
  lacquer: { id: 'lacquer', name: 'Lacquered', tileDesc: '+8 Mult when scored.', trinketDesc: '+8 Mult every Tally.', costAdd: 3 },
  moonlit: { id: 'moonlit', name: 'Moonlit', tileDesc: '×1.5 Mult when scored.', trinketDesc: '×1.5 Mult every Tally.', costAdd: 5 },
  eclipse: { id: 'eclipse', name: 'Umbral', tileDesc: 'Scores one extra time.', trinketDesc: '+1 trinket slot.', costAdd: 5 },
};

/** Roll an edition for a shop offer. Most things are base. */
export function rollEdition(r: Rng, boost = 1): Edition {
  const x = next(r);
  if (x < 0.02 * boost) return 'eclipse';
  if (x < 0.05 * boost) return 'moonlit';
  if (x < 0.1 * boost) return 'lacquer';
  if (x < 0.18 * boost) return 'gilt';
  return 'base';
}
