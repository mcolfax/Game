// Spirit Tiles: named tiles with unique abilities. They sit in your bag, are drawn and
// placed like any tile (with their own suit and number), and their abilities depend on
// where they are placed, what they score with, or whether you keep them in hand.
import type { Face, LineResult, Rarity, RunState, ScoreCtx, Suit, Tile } from './types';
import { int } from './rng';
import { REAL_SUITS } from './patterns';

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
  trigger: 'On place' | 'When scored' | 'While held' | 'On the Loom' | 'End of hour' | 'Passive';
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
    id: 'lantern_boy', name: 'Lantern Boy', glyph: '✺', rarity: 'common', cost: 4, suit: 'coin', rank: 3,
    impact: 'Mult', trigger: 'When scored', flavor: 'He lights the market one stall at a time.',
    desc: (l) => `+${lv(l, [3, 5, 8])} Mult each time it scores.`,
    onScored: (c, s, cell) => c.addMult(L(s, [3, 5, 8]), { cell }),
  },
  {
    id: 'tea_auntie', name: 'Tea Auntie', glyph: '❀', rarity: 'common', cost: 4, suit: 'moon', rank: 2,
    impact: 'Chips', trigger: 'When scored', flavor: 'Steam, gossip, and a heavy pour.',
    desc: (l) => `+${lv(l, [30, 50, 80])} Chips each time it scores.`,
    onScored: (c, s, cell) => c.addChips(L(s, [30, 50, 80]), { cell }),
  },
  {
    id: 'fishmonger', name: 'Fishmonger', glyph: '⋈', rarity: 'common', cost: 5, suit: 'knot', rank: 5,
    impact: 'Chips', trigger: 'On the Loom', flavor: 'Everything near her smells of silver.',
    desc: (l) => `Tiles next to it (not diagonal) give +${lv(l, [8, 14, 20])} Chips when they score.`,
    aura: (c, s, sc, _t, cell) => { if (adjacent(sc).includes(cell)) c.addChips(L(s, [8, 14, 20]), { cell }); },
  },
  {
    id: 'street_cat', name: 'Street Cat', glyph: '✧', rarity: 'common', cost: 5, suit: 'coin', rank: 7,
    impact: '×Mult', trigger: 'When scored', flavor: 'Lands on its feet. Usually.',
    desc: (l) => `1 in 4 chance for ×${lv(l, [2, 2.5, 3])} Mult each time it scores.`,
    onScored: (c, s, cell) => { if (int(c.run.rng, 4) === 0) c.xMult(L(s, [2, 2.5, 3]), { cell }); else c.note('miss', { cell }); },
  },
  {
    id: 'noodle_cook', name: 'Noodle Cook', glyph: '⚟', rarity: 'common', cost: 4, suit: 'knot', rank: 4,
    impact: 'Chips', trigger: 'On the Loom', flavor: 'One long noodle, many bowls.',
    desc: (l) => `+${lv(l, [15, 25, 40])} Chips for every scoring line it is part of.`,
    onLine: (c, s, sc, line) => { if (line.line.cells.includes(sc)) c.addChips(L(s, [15, 25, 40]), { cell: sc }); },
  },
  {
    id: 'paper_crane', name: 'Paper Crane', glyph: '⟑', rarity: 'common', cost: 4, suit: 'moon', rank: 1,
    impact: 'Mult', trigger: 'While held', flavor: 'Folded a thousand times, never flown.',
    desc: (l) => `If it is still in your hand when you Tally: +${lv(l, [4, 7, 10])} Mult.`,
    onHeld: (c, s) => c.addMult(L(s, [4, 7, 10]), { handTileId: s.id }),
  },
  {
    id: 'night_porter', name: 'Night Porter', glyph: '⌂', rarity: 'common', cost: 5, suit: 'moon', rank: 6,
    impact: 'Hand', trigger: 'On place', flavor: 'Carries more than he should.',
    desc: (l) => `When placed: +${lv(l, [1, 2, 3])} hand size until the next Tally.`,
    onPlace: (run, s) => { const n = L(s, [1, 2, 3]); run.bonusHand += n; return `Night Porter: +${n} hand size`; },
  },
  {
    id: 'peddler', name: 'Peddler', glyph: '¤', rarity: 'common', cost: 5, suit: 'coin', rank: 8,
    impact: 'Economy', trigger: 'When scored', flavor: 'Buys low, sells at midnight.',
    desc: (l) => `Earn $${lv(l, [1, 2, 3])} the first time it scores each Tally.`,
    onScored: (c, s, cell) => { const k = `peddler${s.id}`; if (!c.paidOnce.has(k)) { c.paidOnce.add(k); c.addGold(L(s, [1, 2, 3]), { cell }); } },
  },
  {
    id: 'drummer', name: 'Drummer', glyph: '♫', rarity: 'common', cost: 5, suit: 'knot', rank: 9,
    impact: 'Mult', trigger: 'On the Loom', flavor: 'Keeps time for the whole street.',
    desc: (l) => `+${lv(l, [2, 3, 4])} Mult for every scoring line on the Loom.`,
    onEnd: (c, s, sc) => { if (c.lines.length) c.addMult(L(s, [2, 3, 4]) * c.lines.length, { cell: sc }); },
  },
  {
    id: 'kite_flyer', name: 'Kite Flyer', glyph: '⌃', rarity: 'common', cost: 4, suit: 'moon', rank: 3,
    impact: 'Mult', trigger: 'When scored', flavor: 'Always looking up.',
    desc: (l) => `In the top row: +${lv(l, [8, 12, 18])} Mult each time it scores.`,
    onScored: (c, s, cell) => { if (ROW(cell) === 0) c.addMult(L(s, [8, 12, 18]), { cell }); },
  },
  // ------------------------------------------------------------------ uncommon
  {
    id: 'dyer', name: 'The Dyer', glyph: '⚗', rarity: 'uncommon', cost: 6, suit: 'moon', rank: 5,
    impact: 'Transform', trigger: 'On place', flavor: 'Her hands are blue to the elbow.',
    desc: (l) => `When placed: ${tri([2, 3, 5])} neighboring plain tiles permanently become Moons (by level).`,
    onPlace: (run, s, cell) => {
      const n = transformNeighbors(run, cell, L(s, [2, 3, 5]), (t) => (t.suit !== 'moon' ? ((t.suit = 'moon'), true) : false));
      return n ? `The Dyer turned ${n} tile${n > 1 ? 's' : ''} into Moons` : undefined;
    },
  },
  {
    id: 'engraver', name: 'The Engraver', glyph: '✎', rarity: 'uncommon', cost: 6, suit: 'coin', rank: 4,
    impact: 'Transform', trigger: 'On place', flavor: 'Every line is a signature.',
    desc: (l) => `When placed: ${tri([1, 2, 4])} neighboring plain tiles become Inked (+20 Chips) permanently.`,
    onPlace: (run, s, cell) => {
      const n = transformNeighbors(run, cell, L(s, [1, 2, 4]), (t) => (t.enh === 'none' ? ((t.enh = 'inked'), true) : false));
      return n ? `The Engraver inked ${n} tile${n > 1 ? 's' : ''}` : undefined;
    },
  },
  {
    id: 'bell_ringer', name: 'Bell Ringer', glyph: '♪', rarity: 'uncommon', cost: 7, suit: 'knot', rank: 6,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'The whole row hears it twice.',
    desc: (l) => (l === 1 ? 'Tiles in its row score again.' : l === 2 ? 'Tiles in its row and column score again.' : 'Tiles in its row and column score two more times.'),
    retrigger: (s, sc, _t, cell) => {
      const l = s.spirit!.level;
      const hit = ROW(cell) === ROW(sc) || (l >= 2 && COL(cell) === COL(sc));
      return hit ? (l >= 3 ? 2 : 1) : 0;
    },
  },
  {
    id: 'twin_sisters', name: 'Twin Sisters', glyph: '⚭', rarity: 'uncommon', cost: 6, suit: 'coin', rank: 2,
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
    id: 'fortune_teller', name: 'Fortune Teller', glyph: '☸', rarity: 'uncommon', cost: 7, suit: 'moon', rank: 8,
    impact: '×Mult', trigger: 'When scored', flavor: 'She reads the diagonals.',
    desc: (l) => `When it scores in a diagonal line: ×${lv(l, [1.5, 2, 2.5])} Mult.`,
    onScored: (c, s, cell, line) => { if (line.line.kind === 'diag') c.xMult(L(s, [1.5, 2, 2.5]), { cell }); },
  },
  {
    id: 'ox_driver', name: 'Ox-Cart Driver', glyph: '⚒', rarity: 'uncommon', cost: 6, suit: 'knot', rank: 1,
    impact: 'Scaling', trigger: 'When scored', flavor: 'Slow start. Never stops.',
    desc: (l, n) => `Each time it scores, gains +${lv(l, [1, 2, 3])} Mult, then gives its Mult. (Now +${n})`,
    onScored: (c, s, cell) => { s.spirit!.n += L(s, [1, 2, 3]); c.addMult(s.spirit!.n, { cell }); },
  },
  {
    id: 'ferryman', name: 'Ferryman', glyph: '⌓', rarity: 'uncommon', cost: 6, suit: 'moon', rank: 9,
    impact: 'Chips', trigger: 'When scored', flavor: 'Paid in what is left over.',
    desc: (l) => `When it scores: +${lv(l, [2, 3, 5])} Chips for each tile left in your draw pile.`,
    onScored: (c, s, cell) => { const n = c.run.drawPile.length * L(s, [2, 3, 5]); if (n) c.addChips(n, { cell }); },
  },
  {
    id: 'moneylender', name: 'Moneylender', glyph: '⚜', rarity: 'uncommon', cost: 6, suit: 'coin', rank: 6,
    impact: 'Economy', trigger: 'End of hour', flavor: 'He always gets paid first.',
    desc: (l) => `Earn $${lv(l, [2, 3, 5])} at the end of every hour (just needs to be in your bag).`,
    onHourEnd: (_r, s) => L(s, [2, 3, 5]),
  },
  {
    id: 'acrobat', name: 'Acrobat', glyph: '⚹', rarity: 'uncommon', cost: 7, suit: 'knot', rank: 5,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Center ring or nothing.',
    desc: (l) => `If it is in the center cell when you Tally: ×${lv(l, [1.5, 1.75, 2])} Mult.`,
    onEnd: (c, s, sc) => { if (sc === 4) c.xMult(L(s, [1.5, 1.75, 2]), { cell: sc }); },
  },
  {
    id: 'gatekeeper', name: 'Gatekeeper', glyph: '⊓', rarity: 'uncommon', cost: 6, suit: 'knot', rank: 7,
    impact: 'Mult', trigger: 'When scored', flavor: 'Stands at every corner of the market.',
    desc: (l) => `In a corner: +${lv(l, [6, 10, 15])} Mult each time it scores.`,
    onScored: (c, s, cell) => { if (CORNERS.includes(cell)) c.addMult(L(s, [6, 10, 15]), { cell }); },
  },
  {
    id: 'glassblower', name: 'Glassblower', glyph: '◬', rarity: 'uncommon', cost: 6, suit: 'knot', rank: 3,
    impact: 'Mult', trigger: 'On the Loom', flavor: 'Nothing breaks on her watch.',
    desc: (l) => `While on the Loom, Glass tiles never shatter and give +${lv(l, [3, 5, 8])} Mult when they score.`,
    protectsGlass: true,
    aura: (c, s, _sc, t, cell) => { if (t.enh === 'glass') c.addMult(L(s, [3, 5, 8]), { cell }); },
  },
  {
    id: 'pickpocket', name: 'Pickpocket', glyph: '✂', rarity: 'uncommon', cost: 5, suit: 'moon', rank: 4,
    impact: 'Economy', trigger: 'While held', flavor: 'Your purse feels lighter. Hers does not.',
    desc: (l) => `If it is still in your hand when you Tally: earn $${lv(l, [1, 2, 3])}.`,
    onHeld: (c, s) => c.addGold(L(s, [1, 2, 3]), { handTileId: s.id }),
  },
  // ------------------------------------------------------------------ rare
  {
    id: 'moons_clerk', name: "The Moon's Clerk", glyph: '⚖', rarity: 'rare', cost: 8, suit: 'coin', rank: 5,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Keeps the ledger. Admires variety.',
    desc: (l) => `×${lv(l, [1.15, 1.25, 1.4])} Mult for each different pattern scored this Tally.`,
    onEnd: (c, s, sc) => {
      const kinds = new Set(c.lines.map((x) => x.pattern)).size;
      if (kinds) c.xMult(Math.round(Math.pow(L(s, [1.15, 1.25, 1.4]), kinds) * 100) / 100, { cell: sc });
    },
  },
  {
    id: 'paper_tiger', name: 'Paper Tiger', glyph: '⚔', rarity: 'rare', cost: 8, suit: 'knot', rank: 8,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'Fierce enough to make its neighbors roar.',
    desc: (l) => (l === 1 ? 'Tiles next to it score again.' : l === 2 ? 'All 8 surrounding tiles (diagonals too) score again.' : 'All surrounding tiles score two more times.'),
    retrigger: (s, sc, _t, cell) => {
      const l = s.spirit!.level;
      return adjacent(sc, l >= 2).includes(cell) ? (l >= 3 ? 2 : 1) : 0;
    },
  },
  {
    id: 'weeping_willow', name: 'Weeping Willow', glyph: '❧', rarity: 'rare', cost: 9, suit: 'moon', rank: 2,
    impact: '×Mult', trigger: 'While held', flavor: 'Some spirits are better kept than spent.',
    desc: (l) => `If it is still in your hand when you Tally: ×${lv(l, [1.5, 2, 2.5])} Mult.`,
    onHeld: (c, s) => c.xMult(L(s, [1.5, 2, 2.5]), { handTileId: s.id }),
  },
  {
    id: 'kiln', name: 'The Kiln', glyph: '⚶', rarity: 'rare', cost: 8, suit: 'knot', rank: 6,
    impact: 'Transform', trigger: 'On place', flavor: 'Everything that touches it comes out hotter.',
    desc: (l) => `When placed: ${tri([1, 2, 4])} neighboring plain tiles become Ember (+4 Mult) permanently.`,
    onPlace: (run, s, cell) => {
      const n = transformNeighbors(run, cell, L(s, [1, 2, 4]), (t) => (t.enh === 'none' ? ((t.enh = 'ember'), true) : false));
      return n ? `The Kiln fired ${n} tile${n > 1 ? 's' : ''} into Ember` : undefined;
    },
  },
  {
    id: 'star_chart', name: 'Star Chart', glyph: '✵', rarity: 'rare', cost: 8, suit: 'coin', rank: 9,
    impact: 'Scaling', trigger: 'When scored', flavor: 'Every pattern was once a constellation.',
    desc: (l) => `Each time it scores: 1 in ${lv(l, [5, 4, 3])} chance to level up that line's pattern permanently.`,
    onScored: (c, s, cell, line) => {
      if (int(c.run.rng, L(s, [5, 4, 3])) === 0) { c.run.levels[line.pattern]++; c.note(`${line.pattern} level up!`, { cell }); }
    },
  },
  {
    id: 'hollow_mask', name: 'Hollow Mask', glyph: '⍜', rarity: 'rare', cost: 8, suit: 'omen', rank: 0,
    impact: 'Wild', trigger: 'When scored', flavor: 'Wear it and become anyone.',
    desc: (l) => `Wild: counts as whatever tile is best in each line. +${lv(l, [20, 40, 60])} Chips each time it scores.`,
    faces: () => ANY_FACES,
    onScored: (c, s, cell) => c.addChips(L(s, [20, 40, 60]), { cell }),
  },
  // ------------------------------------------------------------------ legendary
  {
    id: 'old_moon', name: 'The Old Moon', glyph: '◐', rarity: 'legendary', cost: 10, suit: 'moon', rank: 7,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Your creditor, napping on the Loom.',
    desc: (l) => `While on the Loom, every scoring line gives ×${lv(l, [1.1, 1.15, 1.2])} Mult.`,
    onLine: (c, s, sc) => c.xMult(L(s, [1.1, 1.15, 1.2]), { cell: sc }),
  },
  {
    id: 'lady_lanterns', name: 'Lady of Lanterns', glyph: '✪', rarity: 'legendary', cost: 10, suit: 'coin', rank: 1,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'When she arrives, the whole market glows.',
    desc: (l) => (l === 1 ? 'Every tile on the Loom scores again.' : l === 2 ? 'Every tile scores again and gives +2 Mult.' : 'Every tile scores two more times and gives +2 Mult.'),
    retrigger: (s) => (s.spirit!.level >= 3 ? 2 : 1),
    aura: (c, s, _sc, _t, cell) => { if (s.spirit!.level >= 2) c.addMult(2, { cell }); },
  },
  {
    id: 'debt_collector', name: 'The Debt Collector', glyph: '⚷', rarity: 'legendary', cost: 10, suit: 'coin', rank: 8,
    impact: '×Mult', trigger: 'On the Loom', flavor: 'Turns your savings into a threat.',
    desc: (l) => `On the Loom at Tally: ×Mult equal to 1 + your gold ÷ ${lv(l, [20, 15, 10])}.`,
    onEnd: (c, s, sc) => { const x = Math.round((1 + c.run.gold / L(s, [20, 15, 10])) * 100) / 100; if (x > 1) c.xMult(x, { cell: sc }); },
  },
  {
    id: 'kirin', name: 'Thunder Kirin', glyph: '❖', rarity: 'legendary', cost: 10, suit: 'knot', rank: 3,
    impact: 'Retrigger', trigger: 'On the Loom', flavor: 'It only appears when three agree.',
    desc: (l) => `While on the Loom, every Triad and Echo adds its pattern value ${lv(l, [2, 3, 4])} times.`,
    lineTimes: (s, _sc, line) => (line.pattern === 'triad' || line.pattern === 'echo' ? L(s, [2, 3, 4]) - 1 : 0),
  },
];

export const SPIRIT_BY_ID: Record<string, SpiritDef> = Object.fromEntries(SPIRITS.map((s) => [s.id, s]));

export function spiritSellPrice(t: Tile): number {
  const d = SPIRIT_BY_ID[t.spirit!.id];
  return Math.max(1, Math.floor(d.cost / 2) + (t.spirit!.level - 1) * 2);
}

export function spiritUpgradeCost(t: Tile, priceAdd = 0): number {
  const d = SPIRIT_BY_ID[t.spirit!.id];
  return d.cost + 2 * t.spirit!.level + priceAdd;
}
