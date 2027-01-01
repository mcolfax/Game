import type { TrinketDef } from './types';
import { int, pick } from './rng';
import { REAL_SUITS } from './patterns';
import { sellPrice, trinketSlots } from './run';
import { gainFortune } from './fortunes';
import { wagerRides } from './wagers';

const CORNERS = [0, 2, 6, 8];
/** Notched Stick: Mult gained for good per wager won. Hand Warmer: ×Mult while a wager rides. */
export const STICK_MULT = 6;
export const WARMER_X = 2;

/** Engines: ×Mult that grows for good. Each step, by trinket. */
export const SHARD_STEP = 0.2;
export const WATCH_STEP = 0.25;
export const REGISTER_STEP = 0.25;
export const URN_STEP = 0.15;
export const MOONCAKE_CHIPS = 120;
export const MOONCAKE_BITE = 15;
export const BOND_STEP = 3;

const xOf = (step: number, n: number) => Math.round((1 + step * n) * 100) / 100;
const xBadge = (step: number) => (t: { n: number }) => `×${xOf(step, t.n)}`;
/** The trinket to the right of this one on the rack (past any other Rubbing Paper), if any. */
export function copyTarget<T extends { uid: number; id: string }>(rack: T[], uid: number): T | undefined {
  let j = rack.findIndex((x) => x.uid === uid) + 1;
  if (j <= 0) return undefined;
  while (j < rack.length && TRINKET_BY_ID[rack[j].id]?.copies) j++;
  return rack[j];
}
const mooncakeLeft = (t: { n: number }) => MOONCAKE_CHIPS - MOONCAKE_BITE * t.n;

export const TRINKETS: TrinketDef[] = [
  {
    id: 'jade_frog', name: 'Jade Frog', glyph: '❦', rarity: 'common', cost: 4,
    desc: '+3 Mult for each scoring line that contains a Coin.',
    onLine: (c, t, l) => { if (l.faces.some((f) => f.suit === 'coin')) c.addMult(3, { trinketUid: t.uid }); },
  },
  {
    id: 'knotted_rope', name: 'Knotted Rope', glyph: '➰', rarity: 'common', cost: 4,
    desc: 'Knot tiles give +8 Chips when scored.',
    onTile: (c, t, _tile, f) => { if (f.suit === 'knot') c.addChips(8, { trinketUid: t.uid }); },
  },
  {
    id: 'tide_jar', name: 'Tide Jar', glyph: '⚱', rarity: 'uncommon', cost: 6,
    desc: 'Fills by 1 every time a Moon tile scores, and pays +1 Mult for every 2 it holds each Tally. The tide goes out at the start of each Night.',
    liveDesc: (t) => `Fills by 1 every time a Moon scores; pays +1 Mult per 2 held; empties each Night. Currently +${Math.floor(t.n / 2)} Mult.`,
    badge: (t) => `+${Math.floor(t.n / 2)}`,
    resetEachNight: true,
    onTile: (c, t, _tile, f) => { if (f.suit === 'moon') { t.n += 1; c.note('+1 tide', { trinketUid: t.uid }); } },
    onEnd: (c, t) => { const m = Math.floor(t.n / 2); if (m > 0) c.addMult(m, { trinketUid: t.uid }); },
  },
  {
    id: 'paper_lantern', name: 'Paper Lantern', glyph: '♨', rarity: 'uncommon', cost: 6,
    desc: 'The center tile scores twice in every line.',
    retriggerTile: (_t, _f, cell) => (cell === 4 ? 1 : 0),
  },
  {
    id: 'cracked_mirror', name: 'Cracked Mirror', glyph: '⟋', rarity: 'uncommon', cost: 6,
    desc: 'Diagonal lines add their pattern value twice.',
    retriggerLine: (l) => (l.line.kind === 'diag' ? 1 : 0),
  },
  {
    id: 'abacus', name: 'Abacus', glyph: '⁂', rarity: 'common', cost: 5,
    desc: '+2 Mult for each scoring line.',
    onLine: (c, t) => c.addMult(2, { trinketUid: t.uid }),
  },
  {
    id: 'stray_cat', name: 'Stray Cat', glyph: '☙', rarity: 'common', cost: 5,
    desc: '1 in 3 chance of ×2 Mult each Tally.',
    onEnd: (c, t) => { if (int(c.run.rng, 3) === 0) c.xMult(2, { trinketUid: t.uid }); else c.note('…', { trinketUid: t.uid }); },
  },
  {
    id: 'lucky_seven', name: 'Lucky Seven', glyph: '⑦', rarity: 'common', cost: 5,
    desc: 'Every 7 gives +7 Chips and +5 Mult when scored.',
    onTile: (c, t, _tile, f) => { if (f.rank === 7) { c.addChips(7, { trinketUid: t.uid }); c.addMult(5, { trinketUid: t.uid }); } },
  },
  {
    id: 'empty_bowl', name: 'Empty Bowl', glyph: '◡', rarity: 'uncommon', cost: 5,
    desc: '+30 Chips for each empty cell when you Tally.',
    onEnd: (c, t) => { if (c.emptyCells > 0) c.addChips(30 * c.emptyCells, { trinketUid: t.uid }); },
  },
  {
    id: 'full_moon', name: 'Full Moon', glyph: '●', rarity: 'rare', cost: 8,
    desc: '×3 Mult if all 8 lines score.',
    onEnd: (c, t) => { if (c.lines.length >= 8) c.xMult(3, { trinketUid: t.uid }); },
  },
  {
    id: 'three_fates', name: 'Three Fates', glyph: '⋔', rarity: 'uncommon', cost: 6,
    desc: '×1.75 Mult for each Triad or Echo scored.',
    onLine: (c, t, l) => { if (l.pattern === 'triad' || l.pattern === 'echo') c.xMult(1.75, { trinketUid: t.uid }); },
  },
  {
    id: 'spindle', name: 'Spindle', glyph: '⧗', rarity: 'common', cost: 4,
    desc: 'Lines of a single suit (Thread, Chain, Echo) give +4 Mult.',
    onLine: (c, t, l) => {
      if (l.pattern === 'thread' || l.pattern === 'chain' || l.pattern === 'echo') c.addMult(4, { trinketUid: t.uid });
    },
  },
  {
    id: 'ladder', name: 'Rope Ladder', glyph: '☷', rarity: 'common', cost: 4,
    desc: 'Stairs and Chains give +30 Chips.',
    onLine: (c, t, l) => { if (l.pattern === 'stair' || l.pattern === 'chain') c.addChips(30, { trinketUid: t.uid }); },
  },
  {
    id: 'tin_crown', name: 'Tin Crown', glyph: '♔', rarity: 'common', cost: 5,
    desc: 'Tiles in the four corners give +15 Chips and +1 Mult when scored.',
    onTile: (c, t, _tile, _f, cell) => { if (CORNERS.includes(cell)) { c.addChips(15, { trinketUid: t.uid }); c.addMult(1, { trinketUid: t.uid }); } },
  },
  {
    id: 'old_ledger', name: 'Old Ledger', glyph: '▤', rarity: 'uncommon', cost: 5,
    desc: '+1 Mult for every $4 you hold.',
    liveDesc: (_t, run) => `+1 Mult for every $4 you hold. Currently +${Math.floor(run.gold / 4)} Mult.`,
    onEnd: (c, t) => { const m = Math.floor(c.run.gold / 4); if (m > 0) c.addMult(m, { trinketUid: t.uid }); },
  },
  {
    id: 'night_owl', name: 'Night Owl', glyph: '⊚', rarity: 'uncommon', cost: 6,
    desc: '×2 Mult on the last Tally of each round.',
    onEnd: (c, t) => { if (c.isLastTally) c.xMult(2, { trinketUid: t.uid }); },
  },
  {
    id: 'hearth', name: 'Hearth', glyph: '♆', rarity: 'common', cost: 4,
    desc: '+3 Mult for each enhanced tile scored.',
    onTile: (c, t, tile) => { if (tile.enh !== 'none') c.addMult(3, { trinketUid: t.uid }); },
  },
  {
    id: 'blank_domino', name: 'Blank Domino', glyph: '▯', rarity: 'uncommon', cost: 5,
    desc: '+1 hand size.', mods: { handSize: 1 },
  },
  {
    id: 'spare_match', name: 'Spare Match', glyph: '⸙', rarity: 'common', cost: 4,
    desc: '+1 Burn each round.', mods: { burns: 1 },
  },
  {
    id: 'hourglass', name: 'Hourglass', glyph: '⌛', rarity: 'rare', cost: 8,
    desc: '+1 Tally each round.', mods: { tallies: 1 },
  },
  {
    id: 'pawn_ticket', name: 'Pawn Ticket', glyph: '⌗', rarity: 'common', cost: 4,
    desc: 'Earn $1 for each Tally that scores 5 or more lines.',
    onEnd: (c, t) => { if (c.lines.length >= 5) c.addGold(1, { trinketUid: t.uid }); },
  },
  {
    id: 'twin_koi', name: 'Twin Koi', glyph: '♓', rarity: 'common', cost: 4,
    desc: 'Pairs give +15 Chips and +2 Mult.',
    onLine: (c, t, l) => { if (l.pattern === 'pair') { c.addChips(15, { trinketUid: t.uid }); c.addMult(2, { trinketUid: t.uid }); } },
  },
  {
    id: 'prism_moth', name: 'Prism Moth', glyph: '❈', rarity: 'common', cost: 4,
    desc: 'Prisms give +3 Mult.',
    onLine: (c, t, l) => { if (l.pattern === 'prism') c.addMult(3, { trinketUid: t.uid }); },
  },
  {
    id: 'loaded_die', name: 'Loaded Die', glyph: '⚄', rarity: 'uncommon', cost: 6,
    desc: 'Each Tally, a random suit is blessed: its tiles give +2 Mult when scored.',
    onStart: (c, t) => { c.blessed = pick(c.run.rng, REAL_SUITS); c.note(`${c.blessed}s blessed`, { trinketUid: t.uid }); },
    onTile: (c, t, _tile, f) => { if (f.suit === c.blessed) c.addMult(2, { trinketUid: t.uid }); },
  },
  {
    id: 'lone_lamp', name: 'Lone Lamp', glyph: '⚲', rarity: 'rare', cost: 7,
    desc: '×1.5 Mult for each empty trinket slot (counting this one as filled).',
    onEnd: (c, t) => {
      const empty = trinketSlots(c.run) - c.run.trinkets.length;
      if (empty > 0) c.xMult(Math.pow(1.5, empty), { trinketUid: t.uid });
    },
  },
  {
    id: 'iron_bell', name: 'Iron Bell', glyph: '⍾', rarity: 'uncommon', cost: 6,
    desc: 'Tiles numbered 1, 2 or 3 score twice.',
    retriggerTile: (_t, f) => (f.rank <= 3 ? 1 : 0),
  },
  {
    id: 'coin_purse', name: 'Coin Purse', glyph: '⚘', rarity: 'common', cost: 5,
    desc: 'Earn $2 at the end of every round.',
    onRoundEnd: () => 2,
  },
  {
    id: 'moth_wing', name: 'Moth Wing', glyph: '⌇', rarity: 'uncommon', cost: 5,
    desc: '+25 Mult on any Tally that scores 3 lines or fewer.',
    onEnd: (c, t) => { if (c.lines.length > 0 && c.lines.length <= 3) c.addMult(25, { trinketUid: t.uid }); },
  },
  // ---- v0.5: fortunes, packs & seals
  {
    id: 'cookie_jar', name: 'Fortune Cookie Jar', glyph: '⌾', rarity: 'common', cost: 4,
    desc: '+1 Fortune slot.', fortuneSlots: 1,
  },
  {
    id: 'wax_seal', name: 'Wax Seal', glyph: '✾', rarity: 'common', cost: 5,
    desc: 'Sealed tiles give +5 Mult when scored.',
    onTile: (c, t, tile) => { if (tile.seal && !c.plain) c.addMult(5, { trinketUid: t.uid }); },
  },
  {
    id: 'paper_charm', name: 'Paper Charm', glyph: '⌬', rarity: 'common', cost: 4,
    desc: 'Earn $2 every time you use a Fortune.',
    onFortune: () => 2,
  },
  {
    id: 'pack_mule', name: 'Pack Mule', glyph: '♞', rarity: 'uncommon', cost: 5,
    desc: 'Booster packs in the Night Market cost $2 less.', packDiscount: 2,
  },
  {
    id: 'stamp_album', name: 'Stamp Album', glyph: '⧉', rarity: 'uncommon', cost: 6,
    desc: '×1.25 Mult for each different kind of Wax Seal on the Loom.',
    onEnd: (c, t) => {
      if (c.plain) return;
      const kinds = new Set(c.run.grid.map((g) => g?.seal).filter(Boolean)).size;
      if (kinds) c.xMult(Math.round(Math.pow(1.25, kinds) * 100) / 100, { trinketUid: t.uid });
    },
  },
  {
    id: 'lucky_envelope', name: 'Lucky Red Envelope', glyph: '✉', rarity: 'rare', cost: 6,
    desc: 'At the end of each Night, create a random Fortune (needs room).',
    onNightEnd: (run, t) => { gainFortune(run, { from: 'the Lucky Red Envelope', uid: t.uid }); },
  },
  // ---- v0.6: a wider rack
  // Suits and numbers
  {
    id: 'brass_coin', name: 'Brass Coin', glyph: '⊕', rarity: 'common', cost: 4,
    desc: 'Coin tiles give +8 Chips when scored.',
    onTile: (c, t, _tile, f) => { if (f.suit === 'coin') c.addChips(8, { trinketUid: t.uid }); },
  },
  {
    id: 'silver_thread', name: 'Silver Thread', glyph: '⌒', rarity: 'common', cost: 5,
    desc: 'Moon tiles give +2 Mult when scored.',
    onTile: (c, t, _tile, f) => { if (f.suit === 'moon') c.addMult(2, { trinketUid: t.uid }); },
  },
  {
    id: 'red_thread', name: 'Red Thread', glyph: '⚯', rarity: 'common', cost: 4,
    desc: 'Lines with both a Knot and a Moon give +3 Mult.',
    onLine: (c, t, l) => { if (l.faces.some((f) => f.suit === 'knot') && l.faces.some((f) => f.suit === 'moon')) c.addMult(3, { trinketUid: t.uid }); },
  },
  {
    id: 'odd_sock', name: 'Odd Sock', glyph: '⁑', rarity: 'common', cost: 4,
    desc: 'Odd-numbered tiles (1, 3, 5, 7, 9) give +1 Mult when scored.',
    onTile: (c, t, _tile, f) => { if (f.rank % 2 === 1) c.addMult(1, { trinketUid: t.uid }); },
  },
  {
    id: 'even_scales', name: 'Even Scales', glyph: '♎', rarity: 'common', cost: 4,
    desc: 'Even-numbered tiles (2, 4, 6, 8) give +6 Chips when scored.',
    onTile: (c, t, _tile, f) => { if (f.rank % 2 === 0) c.addChips(6, { trinketUid: t.uid }); },
  },
  {
    id: 'fox_mask', name: 'Fox Mask', glyph: '⟡', rarity: 'common', cost: 4,
    desc: 'Omen tiles give +15 Chips and +2 Mult when scored.',
    onTile: (c, t, tile) => { if (tile.suit === 'omen') { c.addChips(15, { trinketUid: t.uid }); c.addMult(2, { trinketUid: t.uid }); } },
  },
  // Lines and the Loom
  {
    id: 'rice_bowl', name: 'Rice Bowl', glyph: '◓', rarity: 'common', cost: 4,
    desc: '+12 Chips for each scoring line.',
    onLine: (c, t) => c.addChips(12, { trinketUid: t.uid }),
  },
  {
    id: 'middle_path', name: 'Middle Path', glyph: '╋', rarity: 'common', cost: 4,
    desc: 'The middle row and middle column give +4 Mult each when they score.',
    onLine: (c, t, l) => { if (l.line.id === 'r1' || l.line.id === 'c1') c.addMult(4, { trinketUid: t.uid }); },
  },
  {
    id: 'weavers_comb', name: "Weaver's Comb", glyph: '⋿', rarity: 'uncommon', cost: 7,
    desc: 'Rows add their pattern value twice.',
    retriggerLine: (l) => (l.line.kind === 'row' ? 1 : 0),
  },
  {
    id: 'shuttle', name: 'Shuttle', glyph: '⇅', rarity: 'uncommon', cost: 7,
    desc: 'Columns add their pattern value twice.',
    retriggerLine: (l) => (l.line.kind === 'col' ? 1 : 0),
  },
  {
    id: 'stone_stair', name: 'Stone Stair', glyph: '⌸', rarity: 'uncommon', cost: 6,
    desc: '×1.5 Mult for each Stair scored.',
    onLine: (c, t, l) => { if (l.pattern === 'stair') c.xMult(1.5, { trinketUid: t.uid }); },
  },
  {
    id: 'old_compass', name: 'Old Compass', glyph: '✥', rarity: 'rare', cost: 7,
    desc: '×2 Mult if both diagonals score.',
    onEnd: (c, t) => { if (c.lines.filter((l) => l.line.kind === 'diag').length === 2) c.xMult(2, { trinketUid: t.uid }); },
  },
  {
    id: 'kaleidoscope', name: 'Kaleidoscope', glyph: '❂', rarity: 'rare', cost: 8,
    desc: '×1.25 Mult for each different pattern scored this Tally.',
    onEnd: (c, t) => {
      const kinds = new Set(c.lines.map((l) => l.pattern)).size;
      if (kinds) c.xMult(Math.round(Math.pow(1.25, kinds) * 100) / 100, { trinketUid: t.uid });
    },
  },
  {
    id: 'jade_abacus', name: 'Jade Abacus', glyph: '⁘', rarity: 'rare', cost: 8,
    desc: '×1.1 Mult for each scoring line.',
    onEnd: (c, t) => { if (c.lines.length) c.xMult(Math.round(Math.pow(1.1, c.lines.length) * 100) / 100, { trinketUid: t.uid }); },
  },
  // Tile modifiers
  {
    id: 'ember_pot', name: 'Ember Pot', glyph: '⚶', rarity: 'common', cost: 4,
    desc: 'Ember tiles give an extra +4 Mult when scored.',
    onTile: (c, t, tile) => { if (tile.enh === 'ember' && !c.plain) c.addMult(4, { trinketUid: t.uid }); },
  },
  {
    id: 'ink_stone', name: 'Ink Stone', glyph: '⬬', rarity: 'common', cost: 4,
    desc: 'Inked tiles give an extra +25 Chips when scored.',
    onTile: (c, t, tile) => { if (tile.enh === 'inked' && !c.plain) c.addChips(25, { trinketUid: t.uid }); },
  },
  {
    id: 'glass_eye', name: 'Glass Eye', glyph: '◍', rarity: 'uncommon', cost: 6,
    desc: 'Glass tiles give an extra ×1.25 Mult when scored.',
    onTile: (c, t, tile) => { if (tile.enh === 'glass' && !c.plain) c.xMult(1.25, { trinketUid: t.uid }); },
  },
  {
    id: 'gilded_frame', name: 'Gilded Frame', glyph: '▣', rarity: 'common', cost: 5,
    desc: 'Tiles with an Edition give +3 Mult when scored.',
    onTile: (c, t, tile) => { if (tile.edition !== 'base' && !c.plain) c.addMult(3, { trinketUid: t.uid }); },
  },
  // Timing
  {
    id: 'moon_dial', name: 'Moon Dial', glyph: '◔', rarity: 'common', cost: 4,
    desc: '+6 Mult on the first Tally of each round.',
    onEnd: (c, t) => { if (c.run.score === 0) c.addMult(6, { trinketUid: t.uid }); },
  },
  {
    id: 'collectors_ledger', name: "Collector's Ledger", glyph: '⍟', rarity: 'uncommon', cost: 6,
    desc: '×1.5 Mult during Collector rounds.',
    onEnd: (c, t) => { if (c.run.hour === 2) c.xMult(1.5, { trinketUid: t.uid }); },
  },
  {
    id: 'snowball', name: 'Snowball', glyph: '❄', rarity: 'uncommon', cost: 6,
    desc: 'Gains +1 Mult for good every Tally that scores 6 or more lines.',
    liveDesc: (t) => `Gains +1 Mult for good every Tally that scores 6 or more lines. Currently +${t.n} Mult.`,
    badge: (t) => `+${t.n}`,
    onEnd: (c, t) => {
      if (c.lines.length >= 6) { t.n += 1; c.note('Snowball grows', { trinketUid: t.uid }); }
      if (t.n > 0) c.addMult(t.n, { trinketUid: t.uid });
    },
  },
  {
    id: 'star_chart', name: 'Star Chart', glyph: '✶', rarity: 'uncommon', cost: 5,
    desc: '+1 Mult for every pattern level you have gained.',
    liveDesc: (_t, run) => `+1 Mult for every pattern level you have gained. Currently +${Object.values(run.levels).reduce((a, l) => a + l - 1, 0)} Mult.`,
    onEnd: (c, t) => { const m = Object.values(c.run.levels).reduce((a, l) => a + l - 1, 0); if (m > 0) c.addMult(m, { trinketUid: t.uid }); },
  },
  // Bag size
  {
    id: 'magpie', name: 'Magpie', glyph: '✤', rarity: 'uncommon', cost: 5,
    desc: '+4 Chips for each tile in your bag above 27.',
    liveDesc: (_t, run) => `+4 Chips for each tile in your bag above 27. Currently +${4 * Math.max(0, run.bag.length - 27)} Chips.`,
    onEnd: (c, t) => { const n = c.run.bag.length - 27; if (n > 0) c.addChips(4 * n, { trinketUid: t.uid }); },
  },
  {
    id: 'pruning_shears', name: 'Pruning Shears', glyph: '✂', rarity: 'uncommon', cost: 6,
    desc: '+2 Mult for each tile your bag is below 27.',
    liveDesc: (_t, run) => `+2 Mult for each tile your bag is below 27. Currently +${2 * Math.max(0, 27 - run.bag.length)} Mult.`,
    onEnd: (c, t) => { const n = 27 - c.run.bag.length; if (n > 0) c.addMult(2 * n, { trinketUid: t.uid }); },
  },
  // Burns and gold
  {
    id: 'teacup', name: 'Teacup', glyph: '◚', rarity: 'common', cost: 4,
    desc: 'Earn $1 every time you Burn.',
    onBurn: () => 1,
  },
  {
    id: 'tip_jar', name: 'Tip Jar', glyph: '⍽', rarity: 'common', cost: 4,
    desc: 'Earn $1 for each Burn you have left when a round ends.',
    onRoundEnd: (run) => run.burnsLeft,
  },
  {
    id: 'clay_pig', name: 'Clay Pig', glyph: '⊖', rarity: 'common', cost: 5,
    desc: 'Raises the interest cap by $2.', interestCap: 2,
  },
  {
    id: 'rabbit_mortar', name: "Rabbit's Mortar", glyph: '⚗', rarity: 'uncommon', cost: 5,
    desc: '+3 Chips for each tile you have Burned this Night.',
    liveDesc: (t) => `+3 Chips for each tile you have Burned this Night. Currently +${3 * t.n} Chips.`,
    badge: (t) => `+${3 * t.n}`,
    resetEachNight: true,
    onBurn: (_run, t, burned) => { t.n += burned.length; },
    onEnd: (c, t) => { if (t.n > 0) c.addChips(3 * t.n, { trinketUid: t.uid }); },
  },
  // Glim's kit (kit.ts): offered once a wager has been won, and only while Glim's offers are on. The wager engine calls
  // `onWager`; `wagerRides` is true while a wager rides on the Tally (or is up on offer, for the Loom's preview).
  {
    id: 'notched_stick', name: 'Notched Stick', glyph: '⫼', rarity: 'uncommon', cost: 6,
    desc: `Gains +${STICK_MULT} Mult for good for every one of Glim’s wagers you win.`,
    liveDesc: (t) => `Gains +${STICK_MULT} Mult for good for every one of Glim’s wagers you win. Currently +${STICK_MULT * t.n} Mult.`,
    badge: (t) => `+${STICK_MULT * t.n}`,
    onWager: (run, t, v) => { if (v === 'won') { t.n++; run.log.push(`Notched Stick: +${STICK_MULT} Mult for good`); } },
    onEnd: (c, t) => { if (t.n > 0) c.addMult(STICK_MULT * t.n, { trinketUid: t.uid }); },
  },
  {
    id: 'hand_warmer', name: 'Hand Warmer', glyph: '♨', rarity: 'uncommon', cost: 6,
    desc: `×${WARMER_X} Mult on every Tally you play while one of Glim’s wagers rides.`,
    onEnd: (c, t) => { if (wagerRides(c.run)) c.xMult(WARMER_X, { trinketUid: t.uid }); },
  },
  // ---- v0.16: engines that compound, and trinkets that act
  {
    id: 'shard_lamp', name: 'Shard Lamp', glyph: '✧', rarity: 'uncommon', cost: 6,
    desc: `×1 Mult. Gains ×${SHARD_STEP} for good every time a Glass tile shatters.`,
    liveDesc: (t) => `Gains ×${SHARD_STEP} Mult for good every time a Glass tile shatters. Currently ×${xOf(SHARD_STEP, t.n)} Mult.`,
    badge: xBadge(SHARD_STEP),
    onShatter: (run, t, n) => { t.n += n; run.log.push(`Shard Lamp: now ×${xOf(SHARD_STEP, t.n)} Mult`); },
    onEnd: (c, t) => { if (t.n > 0) c.xMult(xOf(SHARD_STEP, t.n), { trinketUid: t.uid }); },
  },
  {
    id: 'pocket_watch', name: 'Pocket Watch', glyph: '⏱', rarity: 'uncommon', cost: 6,
    desc: `×1 Mult. Gains ×${WATCH_STEP} every time you sell a trinket. Winds back to ×1 when the Moon's tithe is paid.`,
    liveDesc: (t) => `Gains ×${WATCH_STEP} Mult every time you sell a trinket; back to ×1 when the tithe is paid. Currently ×${xOf(WATCH_STEP, t.n)} Mult.`,
    badge: xBadge(WATCH_STEP),
    resetEachNight: true,
    onSell: (_run, t) => { t.n += 1; },
    onEnd: (c, t) => { if (t.n > 0) c.xMult(xOf(WATCH_STEP, t.n), { trinketUid: t.uid }); },
  },
  {
    id: 'dawn_register', name: 'Dawn Register', glyph: '⌨', rarity: 'rare', cost: 7,
    desc: `×1 Mult. Gains ×${REGISTER_STEP} for good every time you pay a Collector with your first Tally.`,
    liveDesc: (t) => `Gains ×${REGISTER_STEP} Mult for good every time you pay a Collector with your first Tally. Currently ×${xOf(REGISTER_STEP, t.n)} Mult.`,
    badge: xBadge(REGISTER_STEP),
    onQuickCollector: (run, t) => { t.n += 1; run.log.push(`Dawn Register: now ×${xOf(REGISTER_STEP, t.n)} Mult`); },
    onEnd: (c, t) => { if (t.n > 0) c.xMult(xOf(REGISTER_STEP, t.n), { trinketUid: t.uid }); },
  },
  {
    id: 'ash_urn', name: 'Ash Urn', glyph: '♁', rarity: 'uncommon', cost: 6,
    desc: `×1 Mult. Gains ×${URN_STEP} for good for every tile that leaves your bag (shattered, erased or destroyed).`,
    liveDesc: (t) => `Gains ×${URN_STEP} Mult for good for every tile that leaves your bag. Currently ×${xOf(URN_STEP, t.n)} Mult.`,
    badge: xBadge(URN_STEP),
    onTilesGone: (_run, t, n) => { t.n += n; },
    onEnd: (c, t) => { if (t.n > 0) c.xMult(xOf(URN_STEP, t.n), { trinketUid: t.uid }); },
  },
  {
    id: 'rubbing_paper', name: 'Rubbing Paper', glyph: '⎘', rarity: 'rare', cost: 8,
    desc: 'Copies the scoring of the trinket to its right.',
    liveDesc: (t, run) => {
      if (!run.trinkets.some((x) => x.uid === t.uid)) return 'Copies the scoring of the trinket to its right.';
      const r = copyTarget(run.trinkets, t.uid);
      return `Copies the scoring of the trinket to its right. ${r ? `Now copying ${TRINKET_BY_ID[r.id].name}.` : 'Nothing to its right yet.'}`;
    },
    copies: true,
  },
  {
    id: 'hungry_ghost', name: 'Hungry Ghost', glyph: '☗', rarity: 'rare', cost: 7,
    desc: 'At each Dawn, eats the trinket to its right and gains +Mult for good equal to twice its sell price.',
    liveDesc: (t) => `At each Dawn, eats the trinket to its right and gains +Mult for good equal to twice its sell price. Currently +${t.n} Mult.`,
    badge: (t) => `+${t.n}`,
    onNightEnd: (run, t) => {
      const i = run.trinkets.findIndex((x) => x.uid === t.uid);
      const food = i >= 0 ? run.trinkets[i + 1] : undefined;
      if (!food || food.sticker === 'bound') return; // a Bound trinket cannot be eaten
      const gain = 2 * sellPrice(food);
      t.n += gain;
      run.trinkets.splice(i + 1, 1);
      run.eaten = { night: run.night, ghost: t.uid, id: food.id, edition: food.edition };
      run.log.push(`Hungry Ghost eats ${TRINKET_BY_ID[food.id].name}: +${gain} Mult for good`);
    },
    onEnd: (c, t) => { if (t.n > 0) c.addMult(t.n, { trinketUid: t.uid }); },
  },
  {
    id: 'sealed_bond', name: 'Sealed Bond', glyph: '✉', rarity: 'common', cost: 4,
    desc: `Does nothing on the Loom. Sells for $${BOND_STEP} more every Night you keep it.`,
    liveDesc: (t) => `Does nothing on the Loom. Sells for $${BOND_STEP} more every Night you keep it. Sells for $${sellPrice(t)} now.`,
    badge: (t) => `$${sellPrice(t)}`,
    sellBonus: (t) => BOND_STEP * t.n,
    onNightEnd: (_run, t) => { t.n += 1; },
  },
  {
    id: 'mooncake', name: 'Mooncake', glyph: '◉', rarity: 'common', cost: 4,
    desc: `+${MOONCAKE_CHIPS} Chips, ${MOONCAKE_BITE} fewer every Tally. Gone when it is all eaten.`,
    liveDesc: (t) => `+${mooncakeLeft(t)} Chips, ${MOONCAKE_BITE} fewer every Tally. Gone when it is all eaten.`,
    badge: (t) => `+${mooncakeLeft(t)}`,
    onEnd: (c, t) => {
      const v = mooncakeLeft(t);
      if (v > 0) c.addChips(v, { trinketUid: t.uid });
      t.n += 1;
      if (mooncakeLeft(t) <= 0) c.note('All eaten', { trinketUid: t.uid });
    },
    spent: (t) => mooncakeLeft(t) <= 0,
  },
  {
    id: 'skipping_stone', name: 'Skipping Stone', glyph: '◌', rarity: 'rare', cost: 8,
    desc: 'Stairs and Chains may skip one number: 2-4-6 and 3-4-6 count.',
    bend: 'skip',
  },
  {
    id: 'muddy_water', name: 'Muddy Water', glyph: '≈', rarity: 'rare', cost: 7,
    desc: 'Moons and Knots count as one suit (for Threads, Chains and Echoes; a Prism still needs all three).',
    bend: 'muddy',
  },
  {
    id: 'peeking_glass', name: 'Peeking Glass', glyph: '⌕', rarity: 'common', cost: 4,
    desc: 'Glim’s wagers before the deal are offered with your hand face up.',
  },
  {
    id: 'calling_card', name: 'Calling Card', glyph: '✉', rarity: 'uncommon', cost: 5,
    desc: 'Glim turns up on more Nights.',
  },
];

/** Trinkets taken out of the game. They are never offered and the Collection does not list them, but a run saved while
 *  holding one still loads (the trinket sits on the rack and does nothing). */
const RETIRED: TrinketDef[] = [
  // Loose Weave (v0.18.0): an unfinished line added its numbers as Chips; nobody Tallies with a gap, so it never paid.
  { id: 'loose_weave', name: 'Loose Weave', glyph: '⋯', rarity: 'uncommon', cost: 5, desc: 'Retired: it no longer does anything.', retired: true },
];

export const TRINKET_BY_ID: Record<string, TrinketDef> = Object.fromEntries([...TRINKETS, ...RETIRED].map((t) => [t.id, t]));
