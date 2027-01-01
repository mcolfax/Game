// Spirit Tiles: named tiles with unique abilities. They sit in your bag, are drawn and
// placed like any tile (with their own suit and number), and their abilities depend on
// where they are placed, what they score with, or whether you keep them in hand.
import type { Face, LineResult, Rarity, RunState, ScoreCtx, Suit, Tile } from './types';
import { int } from './rng';
import { PATTERNS, PATTERN_ORDER, REAL_SUITS } from './patterns';
import { SEAL_IDS } from './seals';
import { gainFortune } from './fortunes';
import { wagerRides } from './wagers';

export type Impact = 'Chips' | 'Mult' | '×Mult' | 'Economy' | 'Retrigger' | 'Transform' | 'Hand' | 'Scaling' | 'Wild';

export interface SpiritDef {
  id: string;
  name: string;
  glyph: string;
  rarity: Rarity;
  cost: number;
  suit: Suit;
  rank: number;
  impact: Impact;
  /** Where the ability lives, shown as a tag: placed / scored / held / board / hour. */
  trigger: 'On place' | 'When scored' | 'While held' | 'On the Loom' | 'End of round' | 'Passive';
  flavor: string;
  desc(lv: number, n: number): string;
  faces?(lv: number): Face[];
  onPlace?(run: RunState, self: Tile, cell: number): string | void;
  onScored?(c: ScoreCtx, self: Tile, cell: number, line: LineResult): void;
  aura?(c: ScoreCtx, self: Tile, selfCell: number, tile: Tile, cell: number): void;
  retrigger?(self: Tile, selfCell: number, tile: Tile, cell: number): number;
  lineTimes?(self: Tile, selfCell: number, line: LineResult): number;
  onLine?(c: ScoreCtx, self: Tile, selfCell: number, line: LineResult): void;
  onEnd?(c: ScoreCtx, self: Tile, selfCell: number): void;
  onHeld?(c: ScoreCtx, self: Tile): void;
  onHourEnd?(run: RunState, self: Tile): number;
  protectsGlass?: boolean;
  /** Passive (anywhere in your bag): after you Burn tiles. */
  onBurn?(run: RunState, self: Tile, burned: Tile[]): string | void;
  /** Passive (anywhere in your bag): after you use a Fortune. */
  onFortune?(run: RunState, self: Tile): string | void;
  /** Passive bonuses while the spirit is in your bag. */
  handBonus?(lv: number): number;
  interestBonus?(lv: number): number;
  fortuneSlots?(lv: number): number;
}

/** Pick the value for a spirit's level (1-3). */
export const lv = (level: number, values: number[]) => values[Math.max(1, Math.min(3, level)) - 1];
const L = (t: Tile, values: number[]) => lv(t.spirit?.level ?? 1, values);
const tri = (values: number[], fmt = (n: number) => `${n}`) => values.map(fmt).join(' / ');

export const ROW = (c: number) => Math.floor(c / 3);
export const COL = (c: number) => c % 3;
export const CORNERS = [0, 2, 6, 8];
export function adjacent(c: number, diagonal = false): number[] {
  const out: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (i === c) continue;
    const dr = Math.abs(ROW(i) - ROW(c));
    const dc = Math.abs(COL(i) - COL(c));
    if (diagonal ? dr <= 1 && dc <= 1 : dr + dc === 1) out.push(i);
  }
  return out;
}

/** Permanently change up to `count` random adjacent plain tiles. */
function transformNeighbors(run: RunState, cell: number, count: number, change: (t: Tile) => boolean): number {
  const cands = adjacent(cell).map((c) => run.grid[c]).filter((t): t is Tile => !!t && !t.spirit && t.suit !== 'omen');
  let changed = 0;
  while (cands.length && changed < count) {
    const t = cands.splice(int(run.rng, cands.length), 1)[0];
    if (change(t)) changed++;
  }
  return changed;
}

const ANY_FACES: Face[] = REAL_SUITS.flatMap((suit) => Array.from({ length: 9 }, (_, i) => ({ suit, rank: i + 1 })));

export const SPIRITS: SpiritDef[] = [
  // ------------------------------------------------------------------ common
  {
    id: 'lantern_boy', name: 'Lantern Boy', glyph: '✺', rarity: 'common', cost: 2, suit: 'coin', rank: 3,
    impact: 'Mult', trigger: 'When scored', flavor: 'He lights the market one stall at a time.',
    desc: (l) => `+${lv(l, [3, 5, 8])} Mult each time it scores.`,
    onScored: (c, s, cell) => c.addMult(L(s, [3, 5, 8]), { cell }),
  },
  {
    id: 'tea_auntie', name: 'Tea Auntie', glyph: '❀', rarity: 'common', cost: 2, suit: 'moon', rank: 2,
    impact: 'Chips', trigger: 'When scored', flavor: 'Steam, gossip, and a heavy pour.',
    desc: (l) => `+${lv(l, [30, 50, 80])} Chips each time it scores.`,
    onScored: (c, s, cell) => c.addChips(L(s, [30, 50, 80]), { cell }),
  },
  {
    id: 'fishmonger', name: 'Fishmonger', glyph: '⋈', rarity: 'common', cost: 3, suit: 'knot', rank: 5,
    impact: 'Chips', trigger: 'On the Loom', flavor: 'Everything near her smells of silver.',
    desc: (l) => `Tiles next to it (not diagonal) give +${lv(l, [8, 14, 20])} Chips when they score.`,
    aura: (c, s, sc, _t, cell) => { if (adjacent(sc).includes(cell)) c.addChips(L(s, [8, 14, 20]), { cell }); },
  },
  {
    id: 'street_cat', name: 'Street Cat', glyph: '✧', rarity: 'common', cost: 3, suit: 'coin', rank: 7,
    impact: '×Mult', trigger: 'When scored', flavor: 'Lands on its feet. Usually.',
    desc: (l) => `1 in 4 chance for ×${lv(l, [2, 2.5, 3])} Mult each time it scores.`,
    onScored: (c, s, cell) => { if (int(c.run.rng, 4) === 0) c.xMult(L(s, [2, 2.5, 3]), { cell }); else c.note('miss', { cell }); },
  },
  {
    id: 'noodle_cook', name: 'Noodle Cook', glyph: '⚟', rarity: 'common', cost: 2, suit: 'knot', rank: 4,
    impact: 'Chips', trigger: 'On the Loom', flavor: 'One long noodle, many bowls.',
    desc: (l) => `+${lv(l, [15, 25, 40])} Chips for every scoring line it is part of.`,
    onLine: (c, s, sc, line) => { if (line.line.cells.includes(sc)) c.addChips(L(s, [15, 25, 40]), { cell: sc }); },
  },
  {
    id: 'paper_crane', name: 'Paper Crane', glyph: '⟑', rarity: 'common', cost: 2, suit: 'moon', rank: 1,
    impact: 'Mult', trigger: 'While held', flavor: 'Folded a thousand times, never flown.',
    desc: (l) => `If it is still in your hand when you Tally: +${lv(l, [4, 7, 10])} Mult.`,
    onHeld: (c, s) => c.addMult(L(s, [4, 7, 10]), { handTileId: s.id }),
  },
  {
    id: 'night_porter', name: 'Night Porter', glyph: '⌂', rarity: 'common', cost: 3, suit: 'moon', rank: 6,
    impact: 'Hand', trigger: 'On place', flavor: 'Carries more than he should.',
    desc: (l) => `When placed: +${lv(l, [1, 2, 3])} hand size until the next Tally.`,
    onPlace: (run, s) => { const n = L(s, [1, 2, 3]); run.bonusHand += n; return `Night Porter: +${n} hand size`; },
  },
  {
    id: 'peddler', name: 'Peddler', glyph: '¤', rarity: 'common', cost: 3, suit: 'coin', rank: 8,
    impact: 'Economy', trigger: 'When scored', flavor: 'Buys low, sells at midnight.',
    desc: (l) => `Earn $${lv(l, [1, 2, 3])} the first time it scores each Tally.`,
    onScored: (c, s, cell) => { const k = `peddler${s.id}`; if (!c.paidOnce.has(k)) { c.paidOnce.add(k); c.addGold(L(s, [1, 2, 3]), { cell }); } },
  },
  {
    id: 'drummer', name: 'Drummer', glyph: '♫', rarity: 'common', cost: 3, suit: 'knot', rank: 9,
    impact: 'Mult', trigger: 'On the Loom', flavor: 'Keeps time for the whole street.',
    desc: (l) => `+${lv(l, [2, 3, 4])} Mult for every scoring line on the Loom.`,
    onEnd: (c, s, sc) => { if (c.lines.length) c.addMult(L(s, [2, 3, 4]) * c.lines.length, { cell: sc }); },
  },
  {
    id: 'kite_flyer', name: 'Kite Flyer', glyph: '⌃', rarity: 'common', cost: 2, suit: 'moon', rank: 3,
    impact: 'Mult', trigger: 'When scored', flavor: 'Always looking up.',
    desc: (l) => `In the top row: +${lv(l, [8, 12, 18])} Mult each time it scores.`,
    onScored: (c, s, cell) => { if (ROW(cell) === 0) c.addMult(L(s, [8, 12, 18]), { cell }); },
  },
  // ------------------------------------------------------------------ uncommon
  {
    id: 'dyer', name: 'The Dyer', glyph: '⚗', rarity: 'uncommon', cost: 3, suit: 'moon', rank: 5,
    impact: 'Transform', trigger: 'On place', flavor: 'Her hands are blue to the elbow.',
    desc: (l) => `When placed: ${tri([2, 3, 5])} neighboring plain tiles permanently become Moons (by level).`,
    onPlace: (run, s, cell) => {
      const n = transformNeighbors(run, cell, L(s, [2, 3, 5]), (t) => (t.suit !== 'moon' ? ((t.suit = 'moon'), true) : false));
      return n ? `The Dyer turned ${n} tile${n > 1 ? 's' : ''} into Moons` : undefined;
    },
  },
  {
    id: 'engraver', name: 'The Engraver', glyph: '✎', rarity: 'uncommon', cost: 3, suit: 'coin', rank: 4,
    impact: 'Transform', trigger: 'On place', flavor: 'Every line is a signature.',
    desc: (l) => `When placed: ${tri([1, 2, 4])} neighboring plain tiles become Inked (+20 Chips) permanently.`,
    onPlace: (run, s, cell) => {
      const n = transformNeighbors(run, cell, L(s, [1, 2, 4]), (t) => (t.enh === 'none' ? ((t.enh = 'inked'), true) : false));
      return n ? `The Engraver inked ${n} tile${n > 1 ? 's' : ''}` : undefined;
    },
  },
  {
    id: 'bell_ringer', name: 'Bell Ringer', glyph: '♪', rarity: 'uncommon', cost: 4, suit: 'knot', rank: 6,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'The whole row hears it twice.',
    desc: (l) => (l === 1 ? 'Tiles in its row score again.' : l === 2 ? 'Tiles in its row and column score again.' : 'Tiles in its row and column score two more times.'),
    retrigger: (s, sc, _t, cell) => {
      const l = s.spirit!.level;
      const hit = ROW(cell) === ROW(sc) || (l >= 2 && COL(cell) === COL(sc));
      return hit ? (l >= 3 ? 2 : 1) : 0;
    },
  },
  {
    id: 'twin_sisters', name: 'Twin Sisters', glyph: '⚭', rarity: 'uncommon', cost: 3, suit: 'coin', rank: 2,
    impact: 'Wild', trigger: 'Passive', flavor: 'Nobody can tell which one you are talking to.',
    desc: (l) => `${l === 1 ? 'Counts as a 2 of Coins or a 2 of Moons.' : l === 2 ? 'Counts as a 2 of any suit.' : 'Counts as a 1, 2 or 3 of any suit.'} +${lv(l, [20, 30, 40])} Chips when it scores.`,
    onScored: (c, s, cell) => c.addChips(L(s, [20, 30, 40]), { cell }),
    faces: (l) => {
      const ranks = l >= 3 ? [1, 2, 3] : [2];
      const suits = l >= 2 ? REAL_SUITS : (['coin', 'moon'] as const);
      return suits.flatMap((suit) => ranks.map((rank) => ({ suit, rank })));
    },
  },
  {
    id: 'fortune_teller', name: 'Fortune Teller', glyph: '☸', rarity: 'uncommon', cost: 4, suit: 'moon', rank: 8,
    impact: '×Mult', trigger: 'When scored', flavor: 'She reads the diagonals.',
    desc: (l) => `When it scores in a diagonal line: ×${lv(l, [1.5, 2, 2.5])} Mult.`,
    onScored: (c, s, cell, line) => { if (line.line.kind === 'diag') c.xMult(L(s, [1.5, 2, 2.5]), { cell }); },
  },
  {
    id: 'ox_driver', name: 'Ox-Cart Driver', glyph: '⚒', rarity: 'uncommon', cost: 3, suit: 'knot', rank: 1,
    impact: 'Scaling', trigger: 'When scored', flavor: 'Slow start. Never stops.',
    desc: (l, n) => `Each time it scores, gains +${lv(l, [1, 2, 3])} Mult, then gives its Mult. (Now +${n})`,
    onScored: (c, s, cell) => { const g = L(s, [1, 2, 3]); s.spirit!.n += g; c.addMult(s.spirit!.n, { cell, fx: 'grow', gain: g }); },
  },
  {
    id: 'ferryman', name: 'Ferry Hand', glyph: '⌓', rarity: 'uncommon', cost: 3, suit: 'moon', rank: 9,
    impact: 'Chips', trigger: 'When scored', flavor: 'Paid in what is left over.',
    desc: (l) => `When it scores: +${lv(l, [2, 3, 5])} Chips for each tile left in your draw pile.`,
    onScored: (c, s, cell) => { const n = c.run.drawPile.length * L(s, [2, 3, 5]); if (n) c.addChips(n, { cell }); },
  },
  {
    id: 'moneylender', name: 'Moneylender', glyph: '⚜', rarity: 'uncommon', cost: 3, suit: 'coin', rank: 6,
    impact: 'Economy', trigger: 'End of round', flavor: 'He always gets paid first.',
    desc: (l) => `Earn $${lv(l, [2, 3, 5])} at the end of every round (just needs to be in your bag).`,
    onHourEnd: (_r, s) => L(s, [2, 3, 5]),
  },
  {
    id: 'acrobat', name: 'Acrobat', glyph: '⚹', rarity: 'uncommon', cost: 4, suit: 'knot', rank: 5,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Center ring or nothing.',
    desc: (l) => `If it is in the center cell when you Tally: ×${lv(l, [1.5, 1.75, 2])} Mult.`,
    onEnd: (c, s, sc) => { if (sc === 4) c.xMult(L(s, [1.5, 1.75, 2]), { cell: sc }); },
  },
  {
    id: 'gatekeeper', name: 'Gate Sweeper', glyph: '⊓', rarity: 'uncommon', cost: 3, suit: 'knot', rank: 7,
    impact: 'Mult', trigger: 'When scored', flavor: 'Stands at every corner of the market.',
    desc: (l) => `In a corner: +${lv(l, [6, 10, 15])} Mult each time it scores.`,
    onScored: (c, s, cell) => { if (CORNERS.includes(cell)) c.addMult(L(s, [6, 10, 15]), { cell }); },
  },
  {
    id: 'glassblower', name: 'Glassblower', glyph: '◬', rarity: 'uncommon', cost: 3, suit: 'knot', rank: 3,
    impact: 'Mult', trigger: 'On the Loom', flavor: 'Nothing breaks on her watch.',
    desc: (l) => `While on the Loom, Glass tiles never shatter and give +${lv(l, [3, 5, 8])} Mult when they score.`,
    protectsGlass: true,
    aura: (c, s, _sc, t, cell) => { if (t.enh === 'glass') c.addMult(L(s, [3, 5, 8]), { cell }); },
  },
  {
    id: 'pickpocket', name: 'Pickpocket', glyph: '✂', rarity: 'uncommon', cost: 3, suit: 'moon', rank: 4,
    impact: 'Economy', trigger: 'While held', flavor: 'Your purse feels lighter. Hers does not.',
    desc: (l) => `If it is still in your hand when you Tally: earn $${lv(l, [1, 2, 3])}.`,
    onHeld: (c, s) => c.addGold(L(s, [1, 2, 3]), { handTileId: s.id }),
  },
  // ------------------------------------------------------------------ rare
  {
    id: 'moons_clerk', name: "The Moon's Clerk", glyph: '⚖', rarity: 'rare', cost: 5, suit: 'coin', rank: 5,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Keeps the ledger. Admires variety.',
    desc: (l) => `×${lv(l, [1.15, 1.25, 1.4])} Mult for each different pattern scored this Tally.`,
    onEnd: (c, s, sc) => {
      const kinds = new Set(c.lines.map((x) => x.pattern)).size;
      if (kinds) c.xMult(Math.round(Math.pow(L(s, [1.15, 1.25, 1.4]), kinds) * 100) / 100, { cell: sc });
    },
  },
  {
    id: 'paper_tiger', name: 'Paper Tiger', glyph: '⚔', rarity: 'rare', cost: 5, suit: 'knot', rank: 8,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'Fierce enough to make its neighbors roar.',
    desc: (l) => (l === 1 ? 'Tiles next to it score again.' : l === 2 ? 'All 8 surrounding tiles (diagonals too) score again.' : 'All surrounding tiles score two more times.'),
    retrigger: (s, sc, _t, cell) => {
      const l = s.spirit!.level;
      return adjacent(sc, l >= 2).includes(cell) ? (l >= 3 ? 2 : 1) : 0;
    },
  },
  {
    id: 'weeping_willow', name: 'Weeping Willow', glyph: '❧', rarity: 'rare', cost: 6, suit: 'moon', rank: 2,
    impact: '×Mult', trigger: 'While held', flavor: 'Some spirits are better kept than spent.',
    desc: (l) => `If it is still in your hand when you Tally: ×${lv(l, [1.5, 2, 2.5])} Mult.`,
    onHeld: (c, s) => c.xMult(L(s, [1.5, 2, 2.5]), { handTileId: s.id }),
  },
  {
    id: 'kiln', name: 'The Kiln', glyph: '⚶', rarity: 'rare', cost: 5, suit: 'knot', rank: 6,
    impact: 'Transform', trigger: 'On place', flavor: 'Everything that touches it comes out hotter.',
    desc: (l) => `When placed: ${tri([1, 2, 4])} neighboring plain tiles become Ember (+4 Mult) permanently.`,
    onPlace: (run, s, cell) => {
      const n = transformNeighbors(run, cell, L(s, [1, 2, 4]), (t) => (t.enh === 'none' ? ((t.enh = 'ember'), true) : false));
      return n ? `The Kiln fired ${n} tile${n > 1 ? 's' : ''} into Ember` : undefined;
    },
  },
  {
    id: 'star_chart', name: 'Star Reader', glyph: '✵', rarity: 'rare', cost: 5, suit: 'coin', rank: 9,
    impact: 'Scaling', trigger: 'When scored', flavor: 'Every pattern was once a constellation.',
    desc: (l) => `Each time it scores: 1 in ${lv(l, [5, 4, 3])} chance to level up that line's pattern permanently.`,
    onScored: (c, s, cell, line) => {
      if (int(c.run.rng, L(s, [5, 4, 3])) === 0) { c.run.levels[line.pattern]++; c.note(`${line.pattern} level up!`, { cell, fx: 'grow', gain: 1 }); }
    },
  },
  {
    id: 'hollow_mask', name: 'Hollow Mask', glyph: '⍜', rarity: 'rare', cost: 5, suit: 'omen', rank: 0,
    impact: 'Wild', trigger: 'When scored', flavor: 'Wear it and become anyone.',
    desc: (l) => `Wild: counts as whatever tile is best in each line. +${lv(l, [20, 40, 60])} Chips each time it scores.`,
    faces: () => ANY_FACES,
    onScored: (c, s, cell) => c.addChips(L(s, [20, 40, 60]), { cell }),
  },
  // ------------------------------------------------------------------ legendary
  {
    id: 'old_moon', name: 'The Old Moon', glyph: '◐', rarity: 'legendary', cost: 6, suit: 'moon', rank: 7,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Your creditor, napping on the Loom.',
    desc: (l) => `While on the Loom, every scoring line gives ×${lv(l, [1.1, 1.15, 1.2])} Mult.`,
    onLine: (c, s, sc) => c.xMult(L(s, [1.1, 1.15, 1.2]), { cell: sc }),
  },
  {
    id: 'lady_lanterns', name: 'Lady of Lanterns', glyph: '✪', rarity: 'legendary', cost: 6, suit: 'coin', rank: 1,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'When she arrives, the whole market glows.',
    desc: (l) => (l === 1 ? 'Every tile on the Loom scores again.' : l === 2 ? 'Every tile scores again and gives +2 Mult.' : 'Every tile scores two more times and gives +2 Mult.'),
    retrigger: (s) => (s.spirit!.level >= 3 ? 2 : 1),
    aura: (c, s, _sc, _t, cell) => { if (s.spirit!.level >= 2) c.addMult(2, { cell }); },
  },
  {
    id: 'debt_collector', name: 'The Debt Collector', glyph: '⚷', rarity: 'legendary', cost: 6, suit: 'coin', rank: 8,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Turns your savings into a threat.',
    desc: (l) => `On the Loom at Tally: ×Mult equal to 1 + your gold ÷ ${lv(l, [20, 15, 10])}.`,
    onEnd: (c, s, sc) => { const x = Math.round((1 + c.run.gold / L(s, [20, 15, 10])) * 100) / 100; if (x > 1) c.xMult(x, { cell: sc }); },
  },
  {
    id: 'kirin', name: 'Thunder Kirin', glyph: '❖', rarity: 'legendary', cost: 6, suit: 'knot', rank: 3,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'It only appears when three agree.',
    desc: (l) => `While on the Loom, every Triad and Echo adds its pattern value ${lv(l, [2, 3, 4])} times.`,
    lineTimes: (s, _sc, line) => (line.pattern === 'triad' || line.pattern === 'echo' ? L(s, [2, 3, 4]) - 1 : 0),
  },
  // ------------------------------------------------------------------ v0.5: seals & fortunes
  {
    id: 'herbalist', name: 'The Herbalist', glyph: '☘', rarity: 'common', cost: 2, suit: 'moon', rank: 4,
    impact: 'Mult', trigger: 'When scored', flavor: 'A remedy for every omen, and a price for each.',
    desc: (l) => `Each time it scores: +${lv(l, [3, 5, 8])} Mult for each Fortune you are holding.`,
    onScored: (c, s, cell) => { const n = c.run.fortunes.length; if (n) c.addMult(n * L(s, [3, 5, 8]), { cell }); },
  },
  {
    id: 'seal_carver', name: 'Seal Carver', glyph: '✿', rarity: 'common', cost: 3, suit: 'coin', rank: 5,
    impact: 'Transform', trigger: 'On place', flavor: 'Red wax, steady hands, no questions.',
    desc: (l) => `When placed: ${l >= 3 ? 'two' : 'one'} neighboring tile${l >= 3 ? 's get' : ' gets'} a random Wax Seal${l === 1 ? ' (1 in 2 chance)' : ''}.`,
    onPlace: (run, s, cell) => {
      const l = s.spirit!.level;
      if (l === 1 && int(run.rng, 2)) return;
      const n = transformNeighbors(run, cell, l >= 3 ? 2 : 1, (t) => (t.seal ? false : ((t.seal = SEAL_IDS[int(run.rng, SEAL_IDS.length)]), true)));
      return n ? `Seal Carver stamped ${n} tile${n > 1 ? 's' : ''}` : undefined;
    },
  },
  {
    id: 'dumpling_seller', name: 'Dumpling Seller', glyph: '◓', rarity: 'common', cost: 2, suit: 'knot', rank: 6,
    impact: 'Mult', trigger: 'When scored', flavor: 'Folded with a little wax-red ribbon.',
    desc: (l) => `Each time it scores: +${lv(l, [5, 8, 12])} Mult if a sealed tile shares its line.`,
    onScored: (c, s, cell, line) => { if (line.tiles.some((t) => t !== s && t.seal)) c.addMult(L(s, [5, 8, 12]), { cell }); },
  },
  {
    id: 'street_sweeper', name: 'Street Sweeper', glyph: '⌯', rarity: 'common', cost: 2, suit: 'moon', rank: 1,
    impact: 'Scaling', trigger: 'Passive', flavor: 'Everything you throw away, she keeps.',
    desc: (l, n) => `Every time you Burn, gains +${lv(l, [1, 2, 3])} Mult (forever). When scored: +Mult it has gained (now +${n}).`,
    onBurn: (_r, s) => { s.spirit!.n += L(s, [1, 2, 3]); },
    onScored: (c, s, cell) => { if (s.spirit!.n) c.addMult(s.spirit!.n, { cell }); },
  },
  {
    id: 'cricket', name: 'Fortune Cricket', glyph: '⌘', rarity: 'common', cost: 3, suit: 'coin', rank: 2,
    impact: 'Economy', trigger: 'While held', flavor: 'It chirps once for luck, twice for trouble.',
    desc: (l) => `If it is still in your hand when you Tally: 1 in ${lv(l, [4, 3, 2])} chance to create a random Fortune (needs room).`,
    onHeld: (c, s) => {
      const run = c.run;
      if (int(run.rng, L(s, [4, 3, 2])) !== 0 || !gainFortune(run, { from: 'the Fortune Cricket', tile: s.id })) return;
      c.note('The cricket chirps: a Fortune!', { handTileId: s.id });
    },
  },
  {
    id: 'oracle', name: 'The Oracle', glyph: '◉', rarity: 'uncommon', cost: 3, suit: 'moon', rank: 7,
    impact: 'Scaling', trigger: 'Passive', flavor: 'She has already read the leaves you are about to pour.',
    desc: (l, n) => `Every Fortune you use gives it +${lv(l, [2, 3, 5])} Mult (forever). When scored: +Mult it has gained (now +${n}).`,
    onFortune: (_r, s) => { s.spirit!.n += L(s, [2, 3, 5]); },
    onScored: (c, s, cell) => { if (s.spirit!.n) c.addMult(s.spirit!.n, { cell }); },
  },
  {
    id: 'calligrapher', name: 'The Calligrapher', glyph: '✍', rarity: 'uncommon', cost: 3, suit: 'knot', rank: 4,
    impact: 'Chips', trigger: 'On the Loom', flavor: 'Each stroke is a debt repaid in ink.',
    desc: (l) => `While on the Loom, Inked tiles give an extra +${lv(l, [25, 40, 60])} Chips and +${lv(l, [1, 2, 3])} Mult.`,
    aura: (c, s, _sc, t, cell) => { if (t.enh === 'inked' && !c.plain) { c.addChips(L(s, [25, 40, 60]), { cell }); c.addMult(L(s, [1, 2, 3]), { cell }); } },
  },
  {
    id: 'banker', name: 'The Banker', glyph: '⛁', rarity: 'uncommon', cost: 3, suit: 'coin', rank: 9,
    impact: 'Economy', trigger: 'Passive', flavor: 'Patient money is the loudest money.',
    desc: (l) => `Interest cap +${lv(l, [3, 5, 8])}. When scored: +1 Mult for every $5 you hold.`,
    interestBonus: (l) => lv(l, [3, 5, 8]),
    onScored: (c, _s, cell) => { const m = Math.floor(c.run.gold / 5); if (m) c.addMult(m, { cell }); },
  },
  {
    id: 'juggler', name: 'Street Juggler', glyph: '⚬', rarity: 'uncommon', cost: 4, suit: 'knot', rank: 3,
    impact: 'Hand', trigger: 'Passive', flavor: 'Always one more in the air than you think.',
    desc: (l) => `+${lv(l, [1, 1, 2])} hand size while it is in your bag.${l >= 2 ? ' When scored: +4 Mult.' : ''}`,
    handBonus: (l) => lv(l, [1, 1, 2]),
    onScored: (c, s, cell) => { if (s.spirit!.level >= 2) c.addMult(4, { cell }); },
  },
  {
    id: 'firework_maker', name: 'Firework Maker', glyph: '✹', rarity: 'uncommon', cost: 4, suit: 'coin', rank: 6,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Saves the biggest rocket for the busiest sky.',
    desc: (l) => `On the Loom at Tally: ×${lv(l, [1.5, 2, 2.5])} Mult if 4 or more lines scored.`,
    onEnd: (c, s, sc) => { if (c.lines.length >= 4) c.xMult(L(s, [1.5, 2, 2.5]), { cell: sc }); },
  },
  {
    id: 'tailor', name: 'The Tailor', glyph: '✄', rarity: 'uncommon', cost: 3, suit: 'moon', rank: 5,
    impact: 'Transform', trigger: 'On place', flavor: 'Hems, patches, and a little gold thread.',
    desc: (l) => `When placed: ${tri([1, 2, 3])} neighboring plain tiles gain a random Enhancement permanently.`,
    onPlace: (run, s, cell) => {
      const enhs = ['inked', 'ember', 'gilded'] as const;
      const n = transformNeighbors(run, cell, L(s, [1, 2, 3]), (t) => (t.enh === 'none' ? ((t.enh = enhs[int(run.rng, 3)]), true) : false));
      return n ? `The Tailor stitched ${n} tile${n > 1 ? 's' : ''}` : undefined;
    },
  },
  {
    id: 'mountain_monk', name: 'Mountain Monk', glyph: '⛰', rarity: 'rare', cost: 5, suit: 'moon', rank: 9,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'He bows once to every seal he passes.',
    desc: (l) => `While on the Loom, sealed tiles score ${l >= 3 ? 'two more times' : 'one more time'}.${l >= 2 ? ' Sealed tiles also give +3 Mult.' : ''}`,
    retrigger: (s, _sc, t) => (t.seal ? (s.spirit!.level >= 3 ? 2 : 1) : 0),
    aura: (c, s, _sc, t, cell) => { if (t.seal && s.spirit!.level >= 2 && !c.plain) c.addMult(3, { cell }); },
  },
  {
    id: 'fox_spirit', name: 'Fox of Many Tails', glyph: '♆', rarity: 'rare', cost: 5, suit: 'knot', rank: 9,
    impact: 'Economy', trigger: 'Passive', flavor: 'It returns every gift, slightly altered.',
    desc: (l) => `After you use a Fortune: 1 in ${lv(l, [4, 3, 2])} chance to get a random Fortune back (needs room).`,
    onFortune: (run, s) => {
      if (int(run.rng, L(s, [4, 3, 2])) === 0) gainFortune(run, { from: 'the Fox', tile: s.id });
    },
  },
  {
    id: 'ghost_gambler', name: 'Ghost Gambler', glyph: '♠', rarity: 'rare', cost: 5, suit: 'coin', rank: 7,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Died owing the Moon. Still plays every night.',
    desc: (l) => `On the Loom at Tally: 1 in ${lv(l, [3, 3, 2])} chance for ×${lv(l, [3, 4, 4])} Mult. Otherwise +$1.`,
    onEnd: (c, s, sc) => {
      if (int(c.run.rng, L(s, [3, 3, 2])) === 0) c.xMult(L(s, [3, 4, 4]), { cell: sc });
      else c.addGold(1, { cell: sc });
    },
  },
  // ------------------------------------------------------------------ legendary (v0.5)
  {
    id: 'jade_emperor', name: 'The Jade Emperor', glyph: '♛', rarity: 'legendary', cost: 6, suit: 'knot', rank: 1,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Every seal in the land bears his mark.',
    desc: (l) => `While on the Loom, sealed tiles give ×${lv(l, [1.25, 1.4, 1.6])} Mult when scored.`,
    aura: (c, s, _sc, t, cell) => { if (t.seal && !c.plain) c.xMult(L(s, [1.25, 1.4, 1.6]), { cell }); },
  },
  {
    id: 'nine_tails', name: 'Nine-Tailed Fox', glyph: '❦', rarity: 'legendary', cost: 6, suit: 'moon', rank: 9,
    impact: '×Mult', trigger: 'When scored', flavor: 'Each tail is a fortune it has already spent.',
    desc: (l, _n) => `+1 Fortune slot. When scored: ×Mult of 1 + ${lv(l, [0.1, 0.15, 0.2])} for each Fortune used this run.`,
    fortuneSlots: () => 1,
    onScored: (c, s, cell) => {
      const x = Math.round((1 + c.run.stats.fortunesUsed * L(s, [0.1, 0.15, 0.2])) * 100) / 100;
      if (x > 1) c.xMult(x, { cell });
    },
  },
  // ------------------------------------------------------------------ v0.7: common
  {
    id: 'candle_maker', name: 'Candle Maker', glyph: '⟟', rarity: 'common', cost: 2, suit: 'coin', rank: 4,
    impact: 'Mult', trigger: 'When scored', flavor: 'Her wicks burn longest in the corners of the night.',
    desc: (l) => `+${lv(l, [6, 10, 15])} Mult each time it scores from a corner.`,
    onScored: (c, s, cell) => { if (CORNERS.includes(cell)) c.addMult(L(s, [6, 10, 15]), { cell }); },
  },
  {
    id: 'water_carrier', name: 'Water Carrier', glyph: '≀', rarity: 'common', cost: 2, suit: 'moon', rank: 3,
    impact: 'Chips', trigger: 'On the Loom', flavor: 'Two buckets, one long column of stairs.',
    desc: (l) => `Other tiles in its column give +${lv(l, [10, 16, 25])} Chips when they score.`,
    aura: (c, s, sc, _t, cell) => { if (cell !== sc && COL(cell) === COL(sc)) c.addChips(L(s, [10, 16, 25]), { cell }); },
  },
  {
    id: 'incense_burner', name: 'Incense Burner', glyph: '⚚', rarity: 'common', cost: 3, suit: 'coin', rank: 1,
    impact: 'Mult', trigger: 'On the Loom', flavor: 'The smoke drifts sideways, never up.',
    desc: (l) => `Other tiles in its row give +${lv(l, [2, 3, 5])} Mult when they score.`,
    aura: (c, s, sc, _t, cell) => { if (cell !== sc && ROW(cell) === ROW(sc)) c.addMult(L(s, [2, 3, 5]), { cell }); },
  },
  {
    id: 'rickshaw_runner', name: 'Rickshaw Runner', glyph: '⇶', rarity: 'common', cost: 2, suit: 'knot', rank: 7,
    impact: 'Hand', trigger: 'On place', flavor: 'Never late, never paid on time.',
    desc: (l) => `When placed: +${lv(l, [1, 1, 2])} Burn this round${l >= 2 ? ' and +1 hand size until the next Tally' : ''}.`,
    onPlace: (run, s) => {
      const b = L(s, [1, 1, 2]);
      run.burnsMax = (run.burnsMax ?? run.burnsLeft) + b;
      run.burnsLeft += b;
      if ((s.spirit?.level ?? 1) >= 2) run.bonusHand += 1;
      return `Rickshaw Runner: +${b} Burn`;
    },
  },
  {
    id: 'shadow_puppeteer', name: 'Shadow Puppeteer', glyph: '⍥', rarity: 'common', cost: 3, suit: 'moon', rank: 5,
    impact: 'Mult', trigger: 'When scored', flavor: 'Every shadow on the screen is a moon.',
    desc: (l) => `When scored: +${lv(l, [1, 2, 3])} Mult for each Moon tile on the Loom.`,
    onScored: (c, s, cell) => { const n = c.run.grid.filter((t) => t?.suit === 'moon').length; if (n) c.addMult(n * L(s, [1, 2, 3]), { cell }); },
  },
  {
    id: 'sugar_painter', name: 'Sugar Painter', glyph: '❃', rarity: 'common', cost: 3, suit: 'coin', rank: 6,
    impact: 'Chips', trigger: 'When scored', flavor: 'Dragons of spun sugar, gone by morning.',
    desc: (l) => `When scored: +${lv(l, [6, 10, 15])} Chips for each Coin tile on the Loom.`,
    onScored: (c, s, cell) => { const n = c.run.grid.filter((t) => t?.suit === 'coin').length; if (n) c.addChips(n * L(s, [6, 10, 15]), { cell }); },
  },
  {
    id: 'rope_maker', name: 'Rope Maker', glyph: '∞', rarity: 'common', cost: 3, suit: 'knot', rank: 8,
    impact: 'Mult', trigger: 'When scored', flavor: 'Every knot she ties holds the next one.',
    desc: (l) => `When scored: +${lv(l, [1, 2, 3])} Mult for each Knot tile on the Loom.`,
    onScored: (c, s, cell) => { const n = c.run.grid.filter((t) => t?.suit === 'knot').length; if (n) c.addMult(n * L(s, [1, 2, 3]), { cell }); },
  },
  {
    id: 'night_watchman', name: 'Night Watchman', glyph: '⍝', rarity: 'common', cost: 2, suit: 'moon', rank: 8,
    impact: 'Chips', trigger: 'While held', flavor: 'Keeps watch over whatever you keep.',
    desc: (l) => `If it is still in your hand when you Tally: +${lv(l, [8, 12, 20])} Chips for each tile in your hand.`,
    onHeld: (c, s) => c.addChips(c.run.hand.length * L(s, [8, 12, 20]), { handTileId: s.id }),
  },
  {
    id: 'street_musician', name: 'Street Musician', glyph: '♬', rarity: 'common', cost: 2, suit: 'knot', rank: 2,
    impact: 'Economy', trigger: 'When scored', flavor: 'Plays duets with anyone who stops.',
    desc: (l) => `When it scores in a Pair: +${lv(l, [3, 5, 8])} Mult, and earn $1 (once per Tally).`,
    onScored: (c, s, cell, line) => {
      if (line.pattern !== 'pair') return;
      c.addMult(L(s, [3, 5, 8]), { cell });
      const k = `musician${s.id}`;
      if (!c.paidOnce.has(k)) { c.paidOnce.add(k); c.addGold(1, { cell }); }
    },
  },
  {
    id: 'pot_mender', name: 'Pot Mender', glyph: '⍧', rarity: 'common', cost: 2, suit: 'moon', rank: 6,
    impact: 'Chips', trigger: 'When scored', flavor: 'Gold in the cracks, so you remember.',
    desc: (l) => `When scored: +${lv(l, [10, 15, 25])} Chips for each enhanced tile on the Loom.`,
    onScored: (c, s, cell) => {
      if (c.plain) return;
      const n = c.run.grid.filter((t) => t && t.enh !== 'none').length;
      if (n) c.addChips(n * L(s, [10, 15, 25]), { cell });
    },
  },
  {
    id: 'dice_boy', name: 'Dice Boy', glyph: '⚃', rarity: 'common', cost: 2, suit: 'coin', rank: 9,
    impact: 'Mult', trigger: 'When scored', flavor: 'He has never once rolled the same number twice. He says.',
    desc: (l) => `When scored: +0 to +${lv(l, [8, 12, 18])} Mult, at random.`,
    onScored: (c, s, cell) => { const m = int(c.run.rng, L(s, [8, 12, 18]) + 1); if (m) c.addMult(m, { cell }); else c.note('snake eyes', { cell }); },
  },
  {
    id: 'beckoning_cat', name: 'Beckoning Cat', glyph: '⍤', rarity: 'common', cost: 3, suit: 'coin', rank: 7,
    impact: 'Economy', trigger: 'End of round', flavor: 'One paw up, always. Its arm must be tired.',
    desc: (l) => `Earn $${lv(l, [2, 3, 4])} at the end of a round you clear with a Tally to spare (just needs to be in your bag).`,
    onHourEnd: (run, s) => (run.talliesLeft > 0 ? L(s, [2, 3, 4]) : 0),
  },
  // ------------------------------------------------------------------ v0.7: uncommon
  {
    id: 'puppet_master', name: 'Puppet Master', glyph: '⚇', rarity: 'uncommon', cost: 3, suit: 'knot', rank: 6,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'Pull a string here, a hand moves over there.',
    desc: (l) => `The tile in the opposite cell (mirrored through the center) scores ${tri([1, 2, 3], (n) => `${n + 1}×`)}.`,
    retrigger: (s, sc, _t, cell) => (sc !== 4 && cell === 8 - sc ? L(s, [1, 2, 3]) : 0),
  },
  {
    id: 'gold_beater', name: 'Gold Beater', glyph: '⊛', rarity: 'uncommon', cost: 3, suit: 'coin', rank: 8,
    impact: 'Transform', trigger: 'On place', flavor: 'One coin, hammered thin enough to cover a temple.',
    desc: (l) => `When placed: ${tri([1, 2, 3])} neighboring plain tiles become Gilded ($1 when scored) permanently.`,
    onPlace: (run, s, cell) => {
      const n = transformNeighbors(run, cell, L(s, [1, 2, 3]), (t) => (t.enh === 'none' ? ((t.enh = 'gilded'), true) : false));
      return n ? `The Gold Beater gilded ${n} tile${n > 1 ? 's' : ''}` : undefined;
    },
  },
  {
    id: 'mapmaker', name: 'The Mapmaker', glyph: '⌖', rarity: 'uncommon', cost: 4, suit: 'moon', rank: 4,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'Every road on her map runs through her stall.',
    desc: (l) => `Lines through it add their pattern value ${l >= 3 ? 'two extra times' : 'one extra time'}${l === 2 ? ', and +15 Chips each' : ''}.`,
    lineTimes: (s, sc, line) => (line.line.cells.includes(sc) ? L(s, [1, 1, 2]) : 0),
    onLine: (c, s, sc, line) => { if ((s.spirit?.level ?? 1) === 2 && line.line.cells.includes(sc)) c.addChips(15, { cell: sc }); },
  },
  {
    id: 'moth_collector', name: 'Moth Collector', glyph: '⊹', rarity: 'uncommon', cost: 4, suit: 'moon', rank: 7,
    impact: '×Mult', trigger: 'While held', flavor: 'Pins nothing. Just watches them circle the lamp.',
    desc: (l) => `If it is still in your hand when you Tally: ×${lv(l, [1.25, 1.4, 1.6])} Mult.`,
    onHeld: (c, s) => c.xMult(L(s, [1.25, 1.4, 1.6]), { handTileId: s.id }),
  },
  {
    id: 'smuggler', name: 'The Smuggler', glyph: '⚑', rarity: 'uncommon', cost: 3, suit: 'knot', rank: 4,
    impact: 'Mult', trigger: 'When scored', flavor: 'Knows which Collector looks the other way.',
    desc: (l) => `+${lv(l, [10, 15, 22])} Mult each time it scores in a Collector round.`,
    onScored: (c, s, cell) => { if (c.run.hour === 2) c.addMult(L(s, [10, 15, 22]), { cell }); },
  },
  {
    id: 'echo_girl', name: 'Echo Girl', glyph: '⟲', rarity: 'uncommon', cost: 3, suit: 'moon', rank: 9,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'She repeats the last thing anyone said, only kinder.',
    desc: (l) => (l === 1 ? 'The tile to its left scores twice.' : l === 2 ? 'The tiles to its left and right score twice.' : 'The tiles to its left and right score three times.'),
    retrigger: (s, sc, _t, cell) => {
      if (ROW(cell) !== ROW(sc)) return 0;
      const lvl = s.spirit?.level ?? 1;
      if (cell === sc - 1) return lvl >= 3 ? 2 : 1;
      if (cell === sc + 1 && lvl >= 2) return lvl >= 3 ? 2 : 1;
      return 0;
    },
  },
  {
    id: 'tortoise', name: 'Old Tortoise', glyph: '⬢', rarity: 'uncommon', cost: 3, suit: 'knot', rank: 1,
    impact: 'Scaling', trigger: 'When scored', flavor: 'Slow, but it has never once gone backwards.',
    desc: (l, n) => `Gains +${lv(l, [2, 3, 5])} Chips for good each time it scores, then gives them all. Currently +${n} Chips.`,
    onScored: (c, s, cell) => { s.spirit!.n += L(s, [2, 3, 5]); c.addChips(s.spirit!.n, { cell }); },
  },
  {
    id: 'cicada', name: 'Cicada', glyph: '⋇', rarity: 'uncommon', cost: 3, suit: 'moon', rank: 2,
    impact: 'Scaling', trigger: 'When scored', flavor: 'Seventeen years underground, and it still knows every song.',
    desc: (l, n) => `Gains +${lv(l, [1, 2, 3])} Mult for good at the end of every round (just needs to be in your bag). Gives it when scored. Currently +${n} Mult.`,
    onHourEnd: (_run, s) => { s.spirit!.n += L(s, [1, 2, 3]); return 0; },
    onScored: (c, s, cell) => { if (s.spirit!.n) c.addMult(s.spirit!.n, { cell }); },
  },
  {
    id: 'silk_merchant', name: 'Silk Merchant', glyph: '✣', rarity: 'uncommon', cost: 3, suit: 'coin', rank: 2,
    impact: 'Mult', trigger: 'On the Loom', flavor: 'One bolt, one colour, no haggling.',
    desc: (l) => `Single-suit lines it is part of (Thread, Chain, Echo) give +${lv(l, [5, 8, 12])} Mult.`,
    onLine: (c, s, sc, line) => {
      if (line.line.cells.includes(sc) && (line.pattern === 'thread' || line.pattern === 'chain' || line.pattern === 'echo')) c.addMult(L(s, [5, 8, 12]), { cell: sc });
    },
  },
  {
    id: 'night_heron', name: 'Night Heron', glyph: '⤒', rarity: 'uncommon', cost: 3, suit: 'moon', rank: 1,
    impact: '×Mult', trigger: 'When scored', flavor: 'Stands alone in the shallows, and likes it.',
    desc: (l) => `×${lv(l, [1.3, 1.5, 1.75])} Mult when it scores as the only Moon in its line.`,
    onScored: (c, s, cell, line) => { if (line.faces.filter((f) => f.suit === 'moon').length === 1) c.xMult(L(s, [1.3, 1.5, 1.75]), { cell }); },
  },
  // ------------------------------------------------------------------ v0.7: rare
  {
    id: 'moon_rabbit', name: 'Moon Rabbit', glyph: '◖', rarity: 'rare', cost: 5, suit: 'moon', rank: 5,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Pounds the elixir one step at a time.',
    desc: (l) => `Stairs and Chains it is part of give ×${lv(l, [2, 2.5, 3])} Mult.`,
    onLine: (c, s, sc, line) => { if (line.line.cells.includes(sc) && (line.pattern === 'stair' || line.pattern === 'chain')) c.xMult(L(s, [2, 2.5, 3]), { cell: sc }); },
  },
  {
    id: 'dragon_dancer', name: 'Dragon Dancer', glyph: '⟰', rarity: 'rare', cost: 6, suit: 'knot', rank: 9,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'The dragon is twelve people long. He is the head.',
    desc: (l) => (l === 1 ? 'Other tiles in its row score twice.' : l === 2 ? 'Other tiles in its row and column score twice.' : 'Other tiles in its row, column and diagonals score twice.'),
    retrigger: (s, sc, _t, cell) => {
      if (cell === sc) return 0;
      const lvl = s.spirit?.level ?? 1;
      if (ROW(cell) === ROW(sc)) return 1;
      if (lvl >= 2 && COL(cell) === COL(sc)) return 1;
      if (lvl >= 3 && Math.abs(ROW(cell) - ROW(sc)) === Math.abs(COL(cell) - COL(sc))) return 1;
      return 0;
    },
  },
  {
    id: 'abbot_of_ash', name: 'Abbot of Ash', glyph: '☉', rarity: 'rare', cost: 5, suit: 'coin', rank: 3,
    impact: 'Scaling', trigger: 'On the Loom', flavor: 'Everything you let go of, he keeps.',
    desc: (l, n) => `Every tile you Burn adds ×${lv(l, [0.05, 0.08, 0.12])} to its Mult for the rest of the run. On the Loom at Tally: ×${Math.round((1 + n * lv(l, [0.05, 0.08, 0.12])) * 100) / 100} Mult.`,
    onBurn: (_r, s, burned) => { s.spirit!.n += burned.length; },
    onEnd: (c, s, sc) => { const x = Math.round((1 + s.spirit!.n * L(s, [0.05, 0.08, 0.12])) * 100) / 100; if (x > 1) c.xMult(x, { cell: sc }); },
  },
  {
    id: 'lucky_koi', name: 'Lucky Koi', glyph: '⋒', rarity: 'rare', cost: 5, suit: 'coin', rank: 8,
    impact: 'Scaling', trigger: 'End of round', flavor: 'Swims upstream all night, and something always follows.',
    desc: (l) => `At the end of every round, ${l >= 3 ? 'always' : l === 2 ? '1 in 2 chance to' : '1 in 3 chance to'} level up a random pattern (just needs to be in your bag).`,
    onHourEnd: (run, s) => {
      const chanceN = L(s, [3, 2, 1]);
      if (int(run.rng, chanceN) !== 0) return 0;
      const p = PATTERN_ORDER[int(run.rng, PATTERN_ORDER.length)];
      run.levels[p]++;
      run.log.push(`Lucky Koi: ${PATTERNS[p].name} levels up`);
      return 0;
    },
  },
  {
    id: 'ghost_bride', name: 'Ghost Bride', glyph: '❅', rarity: 'rare', cost: 5, suit: 'moon', rank: 6,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'She only ever wanted a quiet wedding.',
    desc: (l) => `On the Loom at Tally: ×${lv(l, [1.75, 2.25, 3])} Mult if 4 or fewer lines score.`,
    onEnd: (c, s, sc) => { if (c.lines.length > 0 && c.lines.length <= 4) c.xMult(L(s, [1.75, 2.25, 3]), { cell: sc }); },
  },
  {
    id: 'stone_lion', name: 'Stone Lion', glyph: '⬟', rarity: 'rare', cost: 5, suit: 'knot', rank: 5,
    impact: 'Mult', trigger: 'On the Loom', flavor: 'Guards the gate, and everyone standing near it.',
    desc: (l) => `All 8 tiles around it (diagonals too) give +${lv(l, [3, 5, 8])} Mult when they score.`,
    aura: (c, s, sc, _t, cell) => { if (adjacent(sc, true).includes(cell)) c.addMult(L(s, [3, 5, 8]), { cell }); },
  },
  // ------------------------------------------------------------------ v0.7: legendary
  {
    id: 'lady_moon', name: 'Lady of the Moon', glyph: '◑', rarity: 'legendary', cost: 6, suit: 'moon', rank: 8,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'She drank the elixir, and now she lends the light.',
    desc: (l) => `On the Loom at Tally: ×Mult of 1 + ${lv(l, [0.25, 0.35, 0.5])} for each Night you have cleared.`,
    onEnd: (c, s, sc) => { const x = Math.round((1 + (c.run.night - 1) * L(s, [0.25, 0.35, 0.5])) * 100) / 100; if (x > 1) c.xMult(x, { cell: sc }); },
  },
  {
    id: 'celestial_weaver', name: 'The Celestial Weaver', glyph: '⟐', rarity: 'legendary', cost: 6, suit: 'knot', rank: 7,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'She wove the night sky, and kept a few threads.',
    desc: (l) => `While on the Loom, every scoring line adds its pattern value ${l >= 3 ? 'two extra times' : 'one extra time'}${l === 2 ? ' and +20 Chips' : ''}.`,
    lineTimes: (s) => L(s, [1, 1, 2]),
    onLine: (c, s, sc) => { if ((s.spirit?.level ?? 1) === 2) c.addChips(20, { cell: sc }); },
  },
  {
    id: 'golden_toad', name: 'The Golden Toad', glyph: '⍦', rarity: 'legendary', cost: 6, suit: 'coin', rank: 3,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Sits on a pile of coins. Grows when the pile grows.',
    desc: (l) => `On the Loom at Tally: ×Mult of 1 + ${lv(l, [0.1, 0.15, 0.2])} for every $5 you hold.`,
    onEnd: (c, s, sc) => { const x = Math.round((1 + Math.floor(c.run.gold / 5) * L(s, [0.1, 0.15, 0.2])) * 100) / 100; if (x > 1) c.xMult(x, { cell: sc }); },
  },
  {
    id: 'usurer', name: 'The Usurer', glyph: '❂', rarity: 'legendary', cost: 6, suit: 'coin', rank: 5,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Patience pays. It only ever asks for a little more.',
    desc: (l) => `On the Loom at Tally: ×Mult of 1 + ${lv(l, [0.5, 0.75, 1])} for each Tally you have already made this round.`,
    onEnd: (c, s, sc) => {
      const h = c.run.stats.hours[c.run.stats.hours.length - 1];
      const made = h && h.night === c.run.night && h.hour === c.run.hour ? h.tallies.length : 0;
      const x = Math.round((1 + made * L(s, [0.5, 0.75, 1])) * 100) / 100;
      if (x > 1) c.xMult(x, { cell: sc });
    },
  },
  {
    id: 'sleeping_dragon', name: 'The Sleeping Dragon', glyph: '∿', rarity: 'legendary', cost: 6, suit: 'knot', rank: 9,
    impact: '×Mult', trigger: 'While held', flavor: 'Let it sleep. It dreams in your favour.',
    desc: (l) => `If it is still in your hand when you Tally: ×${lv(l, [2, 2.5, 3])} Mult.`,
    onHeld: (c, s) => c.xMult(L(s, [2, 2.5, 3]), { handTileId: s.id }),
  },
  // Glim's kit (kit.ts): offered once a wager has been won, and only while Glim's offers are on.
  {
    id: 'slip_runner', name: 'The Slip Runner', glyph: '⚑', rarity: 'uncommon', cost: 3, suit: 'coin', rank: 3,
    impact: '×Mult', trigger: 'When scored', flavor: 'Carries Glim’s slips between the stalls, and a little of the luck.',
    desc: (l) => `While one of Glim’s wagers rides: ×${lv(l, [1.5, 2, 2.5])} Mult each time it scores.`,
    onScored: (c, s, cell) => { if (wagerRides(c.run)) c.xMult(L(s, [1.5, 2, 2.5]), { cell }); },
  },
];

/** Evolved Spirits: a level 3 Spirit and the right trinket, both held at dawn, fuse into one of these (evolutions.ts).
 *  They are never offered in the market or in packs, so they are not in SPIRITS; SPIRIT_BY_ID knows them. */
export const EVOLVED: SpiritDef[] = [
  {
    id: 'avalanche_cart', name: 'Avalanche Cart', glyph: '⛰', rarity: 'legendary', cost: 7, suit: 'knot', rank: 1,
    impact: 'Scaling', trigger: 'When scored', flavor: 'The ox let go of the cart a long way back.',
    desc: (_l, n) => `Each time it scores, gains +3 Mult, then gives its Mult. Its Mult doubles when you pay a Collector. (Now +${n})`,
    onScored: (c, s, cell) => { s.spirit!.n += 3; c.addMult(s.spirit!.n, { cell, fx: 'grow', gain: 3 }); },
    onHourEnd: (run, s) => { if (run.hour === 2 && !run.reckoning) s.spirit!.n *= 2; return 0; },
  },
  {
    id: 'lantern_festival', name: 'Lantern Festival', glyph: '✺', rarity: 'legendary', cost: 7, suit: 'coin', rank: 1,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'Every stall lit at once, and the Moon squints.',
    desc: () => 'Every tile on the Loom scores two more times and gives +2 Mult. The centre tile scores three more times.',
    retrigger: (_s, _sc, _t, cell) => (cell === 4 ? 3 : 2),
    aura: (c, _s, _sc, _t, cell) => c.addMult(2, { cell }),
  },
  {
    id: 'lucky_ghost', name: 'Lucky Ghost', glyph: '♤', rarity: 'legendary', cost: 7, suit: 'coin', rank: 7,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'The cat sat on the dice. The ghost stopped losing.',
    desc: () => 'On the Loom at Tally: 1 in 2 chance for ×4 Mult. Otherwise +$2.',
    onEnd: (c, _s, sc) => { if (int(c.run.rng, 2) === 0) c.xMult(4, { cell: sc }); else c.addGold(2, { cell: sc }); },
  },
  {
    id: 'high_roller', name: 'High Roller', glyph: '⚅', rarity: 'legendary', cost: 7, suit: 'coin', rank: 9,
    impact: 'Mult', trigger: 'When scored', flavor: 'Same dice. Different boy.',
    desc: () => 'When scored: +12 to +24 Mult, at random. On a 24, also ×1.5 Mult.',
    onScored: (c, _s, cell) => { const m = 12 + int(c.run.rng, 13); c.addMult(m, { cell }); if (m === 24) c.xMult(1.5, { cell }); },
  },
  {
    id: 'counting_house', name: 'Counting House', glyph: '⚖', rarity: 'legendary', cost: 7, suit: 'coin', rank: 6,
    impact: 'Economy', trigger: 'End of round', flavor: 'The purse got a desk, and then a building.',
    desc: () => 'Earn $5 at the end of every round, and $1 more for every $10 you hold (up to +$5). Just needs to be in your bag.',
    onHourEnd: (run) => 5 + Math.min(5, Math.floor(Math.max(0, run.gold) / 10)),
  },
  {
    id: 'tea_house', name: 'Tea House', glyph: '❁', rarity: 'legendary', cost: 7, suit: 'moon', rank: 2,
    impact: 'Chips', trigger: 'When scored', flavor: 'Auntie bought the building. The cups still do not match.',
    desc: () => '+120 Chips each time it scores. Earn $1 each time you Burn (just needs to be in your bag).',
    onScored: (c, _s, cell) => c.addChips(120, { cell }),
    onBurn: (run) => { run.gold += 1; return 'Tea House: +$1'; },
  },
];

export const SPIRIT_BY_ID: Record<string, SpiritDef> = Object.fromEntries([...SPIRITS, ...EVOLVED].map((s) => [s.id, s]));
export const isEvolved = (id: string | undefined): boolean => !!id && EVOLVED.some((s) => s.id === id);

export function spiritSellPrice(t: Tile): number {
  const d = SPIRIT_BY_ID[t.spirit!.id];
  return Math.max(1, Math.floor(d.cost / 2) + (t.spirit!.level - 1) * 2);
}

export function spiritUpgradeCost(t: Tile, priceAdd = 0): number {
  const d = SPIRIT_BY_ID[t.spirit!.id];
  return d.cost + 2 * t.spirit!.level + priceAdd;
}
