// Challenge runs: fixed rule sets played at Debt 1 on a set satchel. Each one bends a single
// system hard so the run plays differently. Unlocked once the player reaches Night 4.
import type { PackKind, RunMods, RunState } from './types';
import { gainFortune } from './fortunes';
import { CHARTER_BY_ID } from './charters';

export interface ChallengeDef {
  id: string;
  name: string;
  glyph: string;
  /** One line for the card. */
  blurb: string;
  /** The rules, shown as a list. */
  rules: string[];
  satchelId: string;
  mods?: Partial<RunMods>;
  /** Starting gold (replaces the satchel's). */
  gold?: number;
  /** Patterns always score at level 1 (and nothing that levels them is offered). */
  flatLevels?: boolean;
  /** Booster pack kinds that never appear. */
  noPacks?: PackKind[];
  /** Charters never offered. */
  noCharters?: string[];
  /** Spirit Tiles and trinkets that never appear. */
  noItems?: string[];
  /** Fortunes that never appear. */
  noFortunes?: string[];
  /** Skip Tags never offered. */
  noTags?: string[];
  /** Chance a scored Glass tile shatters (normally 1 in 4). */
  glassBreak?: number;
  /** Glim stays away all run: no wagers, no Toss, and none of his kit (kit.ts) is offered. Settings cannot change it. */
  noGlim?: boolean;
  /** Every wager Glim posts must be taken and every Toss flipped (mustTake, wagers.ts). Settings cannot send him away. */
  mustBet?: boolean;
  /** Runs after the bag is built, before the first hand is drawn. */
  setup?(run: RunState): void;
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'ashless', name: 'Ashless', glyph: '✧',
    blurb: 'No Burns, ever. Play the hand you are dealt.',
    rules: ['You have no Burns in any round.', '+1 hand size to make up for it.', 'Burn Charters are never offered.'],
    satchelId: 'plain', mods: { burns: -99, handSize: 1 }, noCharters: ['kindling', 'bonfire'],
  },
  {
    id: 'spirits_only', name: 'Spirits Only', glyph: '✺',
    blurb: 'The trinket stalls are shut. Your Spirit Tiles must carry you.',
    rules: ['No trinkets are sold in the Night Market.', 'Three market slots, every one a Spirit Tile, and +2 Spirit slots.', 'Start with a random common Spirit Tile.', 'Every debt is 25% lighter.'],
    satchelId: 'lantern', mods: { marketSlots: 1, trinketWeight: -50, tileWeight: -20, starWeight: -10, spiritSlots: 2, targetMult: 0.75 }, noCharters: ['night_bazaar'], noTags: ['coupon'],
  },
  {
    id: 'paper_moon', name: 'Paper Moon', glyph: '◯',
    blurb: 'Patterns never level up. Win on tiles, Spirits and trinkets.',
    rules: ['Every pattern always scores at level 1.', 'No Constellations or Star Packs are sold.', 'Every debt is 5% lighter.'],
    satchelId: 'plain', mods: { starWeight: -10, targetMult: 0.95 }, flatLevels: true, noPacks: ['star'],
    noCharters: ['star_chart', 'observatory'], noTags: ['stars'],
    noItems: ['star_chart', 'lucky_koi'], noFortunes: ['star_shower'],
  },
  {
    id: 'penny_pincher', name: 'Penny Pincher', glyph: '¤',
    blurb: 'Start broke and earn no interest. Every coin is earned.',
    rules: ['Start with $0.', 'No interest, ever.', 'Every cleared round pays $1 more.'],
    satchelId: 'plain', gold: 0, mods: { interestCap: 0, payAdd: 1 }, noCharters: ['savings_jar', 'moneylender'], noTags: ['interest'],
  },
  {
    id: 'glass_loom', name: 'Glass Loom', glyph: '◇',
    blurb: 'Every tile is Glass: huge Mult, but your bag breaks as you play.',
    rules: ['Every starting tile is Glass (×1.5 Mult, may shatter when it scores).', 'Glass shatters 1 time in 5 instead of 1 in 4.', 'Market tiles are always Glass too.', 'Every debt is 30% heavier.'],
    satchelId: 'plain', glassBreak: 0.2, mods: { targetMult: 1.3 },
    setup: (run) => { for (const t of run.bag) if (!t.spirit && t.suit !== 'omen') t.enh = 'glass'; },
  },
  {
    id: 'fortunes_fool', name: "Fortune's Fool", glyph: '❦',
    blurb: 'A Fortune for every Night, but a smaller hand.',
    rules: ['+2 Fortune slots, and start with 2 Fortunes.', 'Gain a Fortune at the start of every Night.', 'Hand size −1.', 'Every debt is 25% heavier.'],
    satchelId: 'plain', mods: { fortuneSlots: 2, nightFortune: 1, handSize: -1, targetMult: 1.25 }, noCharters: ['crystal_ball'],
    setup: (run) => { gainFortune(run); gainFortune(run); },
  },
  {
    // Glim's kit (the Notched Stick, Hand Warmer, Peeking Glass, Slip Runner, Marked Coin, Glim's Book and Glim's
    // Favour) does nothing without his wagers, so `noGlim` keeps it out of every pool too (offerable, kit.ts).
    id: 'closed_book', name: 'Closed Book', glyph: '⊘',
    blurb: 'Glim has shut his book. No side bets and no coin: just you and the Moon’s debts.',
    rules: ['Glim never turns up: no wagers on any round.', 'No Toss before the Collector, so no tithe is waived or doubled.', 'Glim’s wager items and Charters are never offered.'],
    satchelId: 'plain', noGlim: true,
  },
  {
    // Closed Book's opposite. It starts with Glim's Book, so the Charter Office can offer Glim's Favour (its tier 2).
    // By the bot, forced wagers and a forced Toss cost about as much as Ashless or Spirits Only (see DESIGN.md).
    id: 'on_the_hook', name: 'On the Hook', glyph: '⚓',
    blurb: 'Glim posts, you take. No Pass, and no “Not tonight”.',
    rules: ['Start with Glim’s Book: Glim posts a wager every Night.', 'Every wager he posts must be taken.', 'His Toss before the Collector must be flipped.'],
    satchelId: 'plain', mustBet: true,
    setup: (run) => { run.charters.push('glims_book'); CHARTER_BY_ID.glims_book.apply(run.mods); },
  },
];

export const CHALLENGE_BY_ID: Record<string, ChallengeDef> = Object.fromEntries(CHALLENGES.map((c) => [c.id, c]));

export function challengeOf(run: RunState): ChallengeDef | undefined {
  return run.challenge ? CHALLENGE_BY_ID[run.challenge] : undefined;
}

/** Challenges open once the player has reached this Night in any run. */
export const CHALLENGE_UNLOCK_NIGHT = 4;
