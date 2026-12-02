// Run setup options: Satchels are starting decks, Debts are stacking difficulty levels.
import type { RunMods, Suit } from './types';

export interface UnlockStats {
  furthestNight: number;
  wins: number;
  maxDebtWon: number;
}

export interface SatchelDef {
  id: string;
  name: string;
  glyph: string;
  desc: string;
  unlockText: string;
  unlocked(p: UnlockStats): boolean;
  tiles: Array<[Suit, number]>;
  gold?: number;
  mods?: Partial<RunMods>;
  trinkets?: string[];
  /** Start with a random spirit of this rarity, optionally with an edition. */
  spirit?: { rarity: 'common' | 'uncommon'; edition?: 'eclipse' };
}

const range = (suit: Suit, from: number, to: number): Array<[Suit, number]> =>
  Array.from({ length: to - from + 1 }, (_, i) => [suit, from + i] as [Suit, number]);
const STANDARD = [...range('coin', 1, 9), ...range('moon', 1, 9), ...range('knot', 1, 9)];

export const SATCHELS: SatchelDef[] = [
  {
    id: 'plain', name: 'Plain Satchel', glyph: '◇',
    desc: 'Coins, Moons and Knots, 1 to 9. The honest way to owe the Moon.',
    unlockText: '', unlocked: () => true, tiles: STANDARD,
  },
  {
    id: 'lantern', name: 'Lantern Satchel', glyph: '✺',
    desc: 'Start with a random common Spirit Tile and +1 Spirit slot.',
    unlockText: 'Reach Night 2', unlocked: (p) => p.furthestNight >= 2,
    tiles: STANDARD, spirit: { rarity: 'common' }, mods: { spiritSlots: 1 },
  },
  {
    id: 'tide', name: 'Tide Satchel', glyph: '☾',
    desc: 'No Knots. Two of every Moon. Threads, Chains and Echoes come easily.',
    unlockText: 'Reach Night 3', unlocked: (p) => p.furthestNight >= 3,
    tiles: [...range('coin', 1, 9), ...range('moon', 1, 9), ...range('moon', 1, 9)],
  },
  {
    id: 'merchant', name: "Merchant's Purse", glyph: '¤',
    desc: 'Start with $14, but every tithe is $3 higher.',
    unlockText: 'Reach Night 4', unlocked: (p) => p.furthestNight >= 4,
    tiles: STANDARD, gold: 14, mods: { titheAdd: 3 },
  },
  {
    id: 'gambler', name: "Gambler's Pouch", glyph: '⚄',
    desc: 'Adds 3 wild Omen tiles and starts with the Stray Cat trinket. Hand size −1.',
    unlockText: 'Reach Night 5', unlocked: (p) => p.furthestNight >= 5,
    tiles: [...STANDARD, ['omen', 0], ['omen', 0], ['omen', 0]], trinkets: ['stray_cat'], mods: { handSize: -1 },
  },
  {
    id: 'ascetic', name: "Ascetic's Bowl", glyph: '◡',
    desc: 'Only tiles 1 to 6 (18 tiles), but +1 Tally every hour.',
    unlockText: 'Win a run', unlocked: (p) => p.wins >= 1,
    tiles: [...range('coin', 1, 6), ...range('moon', 1, 6), ...range('knot', 1, 6)], mods: { tallies: 1 },
  },
  {
    id: 'eclipse', name: 'Eclipse Satchel', glyph: '◐',
    desc: 'Start with a random uncommon Spirit in the Eclipse edition. All debts ×1.2.',
    unlockText: 'Win on Debt 2 or higher', unlocked: (p) => p.maxDebtWon >= 2,
    tiles: STANDARD, spirit: { rarity: 'uncommon', edition: 'eclipse' }, mods: { targetMult: 1.2 },
  },
];

export const SATCHEL_BY_ID: Record<string, SatchelDef> = Object.fromEntries(SATCHELS.map((s) => [s.id, s]));

export interface DebtDef {
  level: number;
  name: string;
  desc: string;
  apply(m: RunMods): void;
}

// Each Debt level includes every level below it.
export const DEBTS: DebtDef[] = [
  { level: 1, name: 'Small Debt', desc: 'The standard run.', apply: () => {} },
  { level: 2, name: 'Interest', desc: 'Collector hours demand 25% more.', apply: (m) => { m.bossTargetMult *= 1.25; } },
  { level: 3, name: 'Short Fuse', desc: '−1 Burn every hour.', apply: (m) => { m.burns -= 1; } },
  { level: 4, name: 'Usury', desc: 'Tithes ×1.5.', apply: (m) => { m.titheMult *= 1.5; } },
  { level: 5, name: 'Inflation', desc: 'Everything at the Night Market costs $1 more.', apply: (m) => { m.priceAdd += 1; } },
  { level: 6, name: 'Blood Moon', desc: 'Every debt ×1.3.', apply: (m) => { m.targetMult *= 1.3; } },
];

export function baseMods(): RunMods {
  return { handSize: 0, tallies: 0, burns: 0, spiritSlots: 0, targetMult: 1, bossTargetMult: 1, titheMult: 1, titheAdd: 0, priceAdd: 0 };
}
