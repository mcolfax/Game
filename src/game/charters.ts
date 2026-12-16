import type { RunMods } from './types';

/**
 * Charters: one-time, run-long upgrades sold at their own Night Market stall (like Balatro's vouchers).
 * One Charter is offered each Night; it survives rerolls. Every tier-1 Charter has a tier-2 follow-up
 * that can only be offered once the first is owned.
 */
export interface CharterDef {
  id: string;
  name: string;
  glyph: string;
  tier: 1 | 2;
  /** The tier-1 Charter this one builds on. */
  requires?: string;
  cost: number;
  desc: string;
  apply(m: RunMods): void;
}

/** Tier-1 Charters cost $8 and their follow-ups $12 (was $10 and $12). A pair whose effect only a few runs lean on
 *  (Burns, rerolls, extra stalls and slots, a pack discount) is priced at `CHEAP_COST`, and its follow-up at `CHEAP_COST + 3`:
 *  the balance bot measured each of them near zero as a card, so at $10 they were a trap, and a tier-1 is also the way in to
 *  its tier-2 (see DESIGN.md, Spirit and Charter pricing). */
export const CHARTER_COST = 8;
export const CHARTER_TIER2_COST = 12;
export const CHEAP_COST = 6;

const pair = (
  a: Omit<CharterDef, 'tier' | 'cost'>,
  b: Omit<CharterDef, 'tier' | 'cost' | 'requires'>,
  cheap = false,
): CharterDef[] => [
  { ...a, tier: 1, cost: cheap ? CHEAP_COST : CHARTER_COST },
  { ...b, tier: 2, cost: cheap ? CHEAP_COST + 3 : CHARTER_TIER2_COST, requires: a.id },
];

export const CHARTERS: CharterDef[] = [
  ...pair(
    { id: 'deep_pocket', name: 'Deep Pocket', glyph: '◫', desc: '+1 hand size for the rest of the run.', apply: (m) => { m.handSize++; } },
    { id: 'bottomless_pocket', name: 'Bottomless Pocket', glyph: '◰', desc: '+1 more hand size.', apply: (m) => { m.handSize++; } },
  ),
  ...pair(
    { id: 'kindling', name: 'Tinderbox', glyph: '✴', desc: '+1 Burn every round.', apply: (m) => { m.burns++; } },
    { id: 'bonfire', name: 'Bonfire', glyph: '⚝', desc: '+1 more Burn every round.', apply: (m) => { m.burns++; } },
    true,
  ),
  ...pair(
    { id: 'night_owl', name: 'Long Night', glyph: '☊', desc: '+1 Tally every round.', apply: (m) => { m.tallies++; } },
    { id: 'insomniac', name: 'Insomniac', glyph: '☋', desc: '+1 more Tally every round.', apply: (m) => { m.tallies++; } },
  ),
  ...pair(
    { id: 'savings_jar', name: 'Savings Jar', glyph: '⛀', desc: 'Interest cap +$5 (up to $10 a round from $50 held).', apply: (m) => { m.interestCap += 5; } },
    { id: 'moneylender', name: "Moneylender's Seal", glyph: '⛃', desc: 'Interest cap +$5 more (up to $15 a round from $75 held).', apply: (m) => { m.interestCap += 5; } },
  ),
  ...pair(
    { id: 'haggler', name: 'Haggler', glyph: '⇄', desc: 'Rerolls cost $1 less (never below $1).', apply: (m) => { m.rerollDiscount++; } },
    { id: 'silver_tongue', name: 'Silver Tongue', glyph: '〜', desc: 'Your first reroll in every market is free.', apply: (m) => { m.freeRerolls++; } },
    true,
  ),
  ...pair(
    { id: 'lantern_row', name: 'Lantern Row', glyph: '⚴', desc: 'Spirit Tiles show up twice as often in the Night Market.', apply: (m) => { m.spiritWeight += 20; } },
    { id: 'night_bazaar', name: 'Night Bazaar', glyph: '⛫', desc: '+1 slot on the Night Market shelf.', apply: (m) => { m.marketSlots++; } },
    true,
  ),
  ...pair(
    { id: 'spirit_shelf', name: 'Spirit Shelf', glyph: '⛩', desc: '+1 Spirit Tile slot (6 total).', apply: (m) => { m.spiritSlots++; } },
    { id: 'grand_shelf', name: 'Grand Shelf', glyph: '⛪', desc: '+1 more Spirit Tile slot (7 total).', apply: (m) => { m.spiritSlots++; } },
    true,
  ),
  ...pair(
    { id: 'star_chart', name: 'Star Almanac', glyph: '☌', desc: 'Constellations show up three times as often in the Night Market.', apply: (m) => { m.starWeight += 20; } },
    { id: 'observatory', name: 'Observatory', glyph: '⎊', desc: 'Constellations and Star Pack picks raise a pattern 2 levels instead of 1.', apply: (m) => { m.starLevels++; } },
  ),
  ...pair(
    { id: 'peddlers_pass', name: "Peddler's Pass", glyph: '⊟', desc: 'Booster packs cost $1 less.', apply: (m) => { m.packDiscount++; } },
    { id: 'wholesaler', name: 'Wholesaler', glyph: '⊠', desc: '+1 booster pack stall in the Night Market.', apply: (m) => { m.packStalls++; } },
    true,
  ),
  ...pair(
    { id: 'gilded_lens', name: 'Gilded Lens', glyph: '◈', desc: 'Editions (Silvered, Lacquered, Moonlit…) show up twice as often.', apply: (m) => { m.editionBoost *= 2; } },
    { id: 'prism', name: 'Prismatic Glass', glyph: '⬙', desc: 'Editions show up twice as often again.', apply: (m) => { m.editionBoost *= 2; } },
  ),
  ...pair(
    { id: 'fortune_tent', name: 'Fortune Tent', glyph: '⛬', desc: '+1 Fortune slot.', apply: (m) => { m.fortuneSlots++; } },
    { id: 'crystal_ball', name: 'Crystal Ball', glyph: '⦾', desc: 'Gain a random Fortune at the start of every Night (if you have room).', apply: (m) => { m.nightFortune++; } },
  ),
  ...pair(
    { id: 'clemency', name: 'Clemency', glyph: '⚐', desc: "The Moon's tithe is 25% lower.", apply: (m) => { m.titheMult *= 0.75; } },
    { id: 'pardon', name: 'Pardon', glyph: '❁', desc: "The Moon's tithe is halved (instead of 25% lower).", apply: (m) => { m.titheMult *= 2 / 3; } },
  ),
  // Glim's kit (kit.ts): offered once a wager has been won, and only while Glim's offers are on.
  ...pair(
    { id: 'glims_book', name: "Glim's Book", glyph: '✎', desc: 'From the next Night on, Glim posts a wager every Night, not just some of them.', apply: (m) => { m.glimNightly++; } },
    { id: 'glims_favour', name: "Glim's Favour", glyph: '✧', desc: "Glim's wagers pay double when you win them.", apply: (m) => { m.wagerPayMult *= 2; } },
  ),
];

export const CHARTER_BY_ID: Record<string, CharterDef> = Object.fromEntries(CHARTERS.map((c) => [c.id, c]));

/** Charters that could be offered now: not owned, and any tier-1 prerequisite owned. */
export function charterPool(owned: string[]): CharterDef[] {
  return CHARTERS.filter((c) => !owned.includes(c.id) && (!c.requires || owned.includes(c.requires)));
}
