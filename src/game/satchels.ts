// Run setup options: Satchels are starting decks, Debts are stacking difficulty levels.
// Which satchels are available is decided by the unlock registry (unlocks.ts).
import type { Enh, RunMods, Suit } from './types';

export interface SatchelDef {
  id: string;
  name: string;
  glyph: string;
  desc: string;
  tiles: Array<[Suit, number]>;
  /** Enhancement applied to every starting tile. */
  enh?: Enh;
  gold?: number;
  mods?: Partial<RunMods>;
  trinkets?: string[];
  /** Start with a random spirit of this rarity, optionally with an edition. */
  spirit?: { rarity: 'common' | 'uncommon' | 'rare'; edition?: 'eclipse' };
}

const range = (suit: Suit, from: number, to: number): Array<[Suit, number]> =>
  Array.from({ length: to - from + 1 }, (_, i) => [suit, from + i] as [Suit, number]);
const STANDARD = [...range('coin', 1, 9), ...range('moon', 1, 9), ...range('knot', 1, 9)];

export const SATCHELS: SatchelDef[] = [
  {
    id: 'plain', name: 'Plain Satchel', glyph: '◇',
    desc: 'Coins, Moons and Knots, 1 to 9. The honest way to owe the Moon.',
    tiles: STANDARD,
  },
  {
    id: 'lantern', name: 'Lantern Satchel', glyph: '✺',
    desc: 'Start with a random common Spirit Tile and +1 Spirit slot.',
    tiles: STANDARD, spirit: { rarity: 'common' }, mods: { spiritSlots: 1 },
  },
  {
    id: 'tide', name: 'Tide Satchel', glyph: '☾',
    desc: 'No Knots. Two of every Moon. Threads, Chains and Echoes come easily.',
    tiles: [...range('coin', 1, 9), ...range('moon', 1, 9), ...range('moon', 1, 9)],
  },
  {
    id: 'merchant', name: "Merchant's Purse", glyph: '¤',
    desc: 'Start with $14, but every tithe is $3 higher.',
    tiles: STANDARD, gold: 14, mods: { titheAdd: 3 },
  },
  {
    id: 'gambler', name: "Gambler's Pouch", glyph: '⚄',
    desc: 'Adds 2 wild Omen tiles and starts with the Stray Cat trinket. Hand size −1.',
    tiles: [...STANDARD, ['omen', 0], ['omen', 0]], trinkets: ['stray_cat'], mods: { handSize: -1 },
  },
  {
    id: 'ascetic', name: "Ascetic's Bowl", glyph: '◡',
    desc: 'Only tiles 1 to 6 (18 tiles): a thin bag that redraws your best tiles often. +1 Burn every round. All debts ×1.25.',
    tiles: [...range('coin', 1, 6), ...range('moon', 1, 6), ...range('knot', 1, 6)], mods: { burns: 1, targetMult: 1.25 },
  },
  {
    id: 'eclipse', name: 'Eclipse Satchel', glyph: '◐',
    desc: 'Start with a random uncommon Spirit in the Eclipse edition. All debts ×1.1.',
    tiles: STANDARD, spirit: { rarity: 'uncommon', edition: 'eclipse' }, mods: { targetMult: 1.1 },
  },
  // ---- unlocked by winning with a specific satchel (or at a high Debt)
  {
    id: 'scribe', name: "Scribe's Case", glyph: '✎',
    desc: 'Every starting tile is Inked (+20 Chips when it scores). All debts ×1.45.',
    tiles: STANDARD, enh: 'inked', mods: { targetMult: 1.45 },
  },
  {
    id: 'festival', name: 'Festival Satchel', glyph: '❋',
    desc: 'Spirit Tiles show up twice as often in the Night Market and cost $2 less. +1 Spirit slot.',
    tiles: STANDARD, mods: { spiritWeight: 20, spiritSlots: 1, spiritPriceAdd: -2 },
  },
  {
    id: 'pearl', name: 'Pearl Satchel', glyph: '◎',
    desc: 'Editions turn up three times as often, on everything.',
    tiles: STANDARD, mods: { editionBoost: 3 },
  },
  {
    id: 'pawn', name: "Pawnbroker's Chest", glyph: '⌗',
    desc: 'Start with $2, but interest is capped at $10 instead of $5.',
    tiles: STANDARD, gold: 2, mods: { interestCap: 10 },
  },
  {
    id: 'fool', name: "Fool's Cup", glyph: '☽',
    desc: 'Market rerolls always cost $1. One extra Omen in the bag.',
    tiles: [...STANDARD, ['omen', 0]], mods: { rerollFlat: 1 },
  },
  {
    id: 'collector', name: "Collector's Box", glyph: '▣',
    desc: 'Start with a random Rare Spirit Tile. −1 Burn every round.',
    tiles: STANDARD, spirit: { rarity: 'rare' }, mods: { burns: -1 },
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
  // Debt 1 is a gentler first climb; Debt 2 restores full debts, so Debts 2+ are unchanged by it.
  // Most Debt 1 runs ended on a late Collector, so Debt 1 eases those rounds most.
  { level: 1, name: 'Small Debt', desc: 'The standard run, with every debt 10% lighter and Collector rounds 20% lighter again.', apply: (m) => { m.targetMult *= 0.9; m.bossTargetMult *= 0.8; } },
  { level: 2, name: 'Interest', desc: 'Debts are back to full, and Collector rounds demand 15% more.', apply: (m) => { m.targetMult /= 0.9; m.bossTargetMult *= 1.15 / 0.8; } },
  { level: 3, name: 'Short Fuse', desc: '−1 Burn every round. Some market trinkets come Bound: they can never be sold.', apply: (m) => { m.burns -= 1; } },
  { level: 4, name: 'Usury', desc: 'Tithes ×1.5. Some market trinkets come Borrowed: half price, gone after five rounds.', apply: (m) => { m.titheMult *= 1.5; } },
  { level: 5, name: 'Tight Purse', desc: 'Interest is capped at $3. Some market trinkets come Pawned: $1 now, then $1 a round to keep.', apply: (m) => { m.interestCap = Math.min(m.interestCap, 3); } },
  { level: 6, name: 'Blood Moon', desc: 'Every debt ×1.2.', apply: (m) => { m.targetMult *= 1.2; } },
  { level: 7, name: 'Lean Market', desc: 'Everything in the Night Market costs $1 more.', apply: (m) => { m.priceAdd += 1; } },
  { level: 8, name: 'The Long Night', desc: 'Collector rounds demand 30% more again.', apply: (m) => { m.bossTargetMult *= 1.3; } },
];

export function baseMods(): RunMods {
  return {
    handSize: 0, tallies: 0, burns: 0, spiritSlots: 0, targetMult: 1, bossTargetMult: 1, titheMult: 1, titheAdd: 0, priceAdd: 0,
    marketSlots: 0, trinketWeight: 0, spiritWeight: 0, tileWeight: 0, starWeight: 0, editionBoost: 1, interestCap: 5, rerollFlat: 0, spiritPriceAdd: 0, fortuneSlots: 0,
    packStalls: 0, starLevels: 0, packDiscount: 0, rerollDiscount: 0, freeRerolls: 0, nightFortune: 0, payAdd: 0,
    glimNightly: 0, wagerPayMult: 1,
  };
}
