// Fortunes: one-shot consumables. Most change tiles you select (permanently, since tiles are
// shared between your hand and your bag); others act on the whole run. Hold a few at a time.
import type { Enh, PatternId, RealSuit, RunState, Seal, Tile } from './types';
import { CHALLENGE_BY_ID } from './challenges';
import { int, pick } from './rng';
import { PATTERN_ORDER } from './patterns';
import { SPIRITS, SPIRIT_BY_ID } from './spirits';
import { TRINKET_BY_ID } from './trinkets';
import { SEALS } from './seals';
import { EDITIONS } from './editions';
import { glimAway, offerable } from './kit';

export interface FortuneDef {
  id: string;
  name: string;
  glyph: string;
  /** Which kind of fortune, shown as a tag. */
  group: 'Brush' | 'Dye' | 'Stamp' | 'Craft' | 'Omen';
  desc: string;
  /** Tile targets: how many tiles must be selected. Omit for fortunes with no target. */
  target?: { min: number; max: number };
  /** What a targeted Brush, Dye or Stamp leaves on each tile (lets the Use button say it would do nothing or replace something). */
  makes?: { enh: Enh } | { suit: RealSuit } | { seal: Seal };
  /** Only usable while an hour is being played (e.g. +1 Tally). */
  playOnly?: boolean;
  /** Why it cannot be used right now (the button's label), or false when it can. */
  blocked?(run: RunState): string | false;
  /** Returns a message on success, or false if it cannot be used right now. */
  use(run: RunState, tiles: Tile[]): string | false;
}

/** This round's wager from Glim, taken and not yet decided (a post still waiting for its moment is not shown to the
 *  player, so the Marked Coin cannot reach it). */
const ridingPost = (run: RunState) => {
  const c = run.wager?.cur;
  return c && c.night === run.night && c.hour === run.hour && !run.reckoning && c.state === 'taken' ? c : null;
};
const plain = (t: Tile) => !t.spirit;
const enhance = (enh: Enh, label: string) => (run: RunState, tiles: Tile[]) => {
  const ok = tiles.filter((t) => plain(t) && t.suit !== 'omen');
  if (!ok.length) return false;
  for (const t of ok) t.enh = enh;
  return `${ok.length} tile${ok.length > 1 ? 's' : ''} became ${label}`;
};
const dye = (suit: RealSuit, label: string) => (_run: RunState, tiles: Tile[]) => {
  const ok = tiles.filter((t) => plain(t) && t.suit !== 'omen');
  if (!ok.length) return false;
  for (const t of ok) t.suit = suit;
  return `${ok.length} tile${ok.length > 1 ? 's' : ''} dyed into ${label}`;
};
const stamp = (seal: Seal) => (_run: RunState, tiles: Tile[]) => {
  tiles[0].seal = seal;
  return `${SEALS[seal].name} stamped`;
};

export const FORTUNES: FortuneDef[] = [
  // ---- Brushes: enhancements
  { id: 'ink_brush', name: 'Ink Brush', glyph: '✒', group: 'Brush', desc: 'Up to 2 selected tiles become Inked (+20 Chips).', target: { min: 1, max: 2 }, makes: { enh: 'inked' }, use: enhance('inked', 'Inked') },
  { id: 'ember_coal', name: 'Ember Coal', glyph: '♨', group: 'Brush', desc: 'Up to 2 selected tiles become Ember (+4 Mult).', target: { min: 1, max: 2 }, makes: { enh: 'ember' }, use: enhance('ember', 'Ember') },
  { id: 'glass_bead', name: 'Glass Bead', glyph: '◇', group: 'Brush', desc: '1 selected tile becomes Glass (×1.5 Mult, may shatter).', target: { min: 1, max: 1 }, makes: { enh: 'glass' }, use: enhance('glass', 'Glass') },
  { id: 'dice_brush', name: 'Dice Brush', glyph: '⚂', group: 'Brush', desc: 'Up to 2 selected tiles become Lucky (1 in 5 for +20 Mult, 1 in 15 for $8).', target: { min: 1, max: 2 }, makes: { enh: 'lucky' }, use: enhance('lucky', 'Lucky') },
  { id: 'iron_filings', name: 'Iron Filings', glyph: '⛓', group: 'Brush', desc: 'Up to 2 selected tiles become Iron (×1.5 Mult while held in hand at the Tally).', target: { min: 1, max: 2 }, makes: { enh: 'iron' }, use: enhance('iron', 'Iron') },
  { id: 'root_water', name: 'Root Water', glyph: '⚘', group: 'Brush', desc: 'Up to 2 selected tiles become Rooted (stay on the Loom after a Tally, +10 Chips more each Tally they stay).', target: { min: 1, max: 2 }, makes: { enh: 'rooted' }, use: enhance('rooted', 'Rooted') },
  { id: 'gold_leaf', name: 'Gold Leaf', glyph: '❂', group: 'Brush', desc: 'Up to 2 selected tiles become Gilded (+$1 when scored).', target: { min: 1, max: 2 }, makes: { enh: 'gilded' }, use: enhance('gilded', 'Gilded') },
  // ---- Dyes: change suits
  { id: 'moon_dye', name: 'Moon Dye', glyph: '☾', group: 'Dye', desc: 'Up to 3 selected tiles become Moons.', target: { min: 1, max: 3 }, makes: { suit: 'moon' }, use: dye('moon', 'Moons') },
  { id: 'coin_dye', name: 'Coin Dye', glyph: '◎', group: 'Dye', desc: 'Up to 3 selected tiles become Coins.', target: { min: 1, max: 3 }, makes: { suit: 'coin' }, use: dye('coin', 'Coins') },
  { id: 'knot_dye', name: 'Knot Dye', glyph: '∞', group: 'Dye', desc: 'Up to 3 selected tiles become Knots.', target: { min: 1, max: 3 }, makes: { suit: 'knot' }, use: dye('knot', 'Knots') },
  // ---- Stamps: seals
  { id: 'vermilion_stamp', name: 'Vermilion Stamp', glyph: '✿', group: 'Stamp', desc: 'Stamp a Vermilion Seal on 1 tile: it scores one extra time.', target: { min: 1, max: 1 }, makes: { seal: 'vermilion' }, use: stamp('vermilion') },
  { id: 'gold_stamp', name: 'Gold Stamp', glyph: '✪', group: 'Stamp', desc: 'Stamp a Gold Seal on 1 tile: +$2 when it scores.', target: { min: 1, max: 1 }, makes: { seal: 'gold' }, use: stamp('gold') },
  { id: 'jade_stamp', name: 'Jade Stamp', glyph: '❀', group: 'Stamp', desc: 'Stamp a Jade Seal on 1 tile: burning it creates a Fortune.', target: { min: 1, max: 1 }, makes: { seal: 'jade' }, use: stamp('jade') },
  { id: 'indigo_stamp', name: 'Indigo Stamp', glyph: '✦', group: 'Stamp', desc: 'Stamp an Indigo Seal on 1 tile: +1 hand size when placed.', target: { min: 1, max: 1 }, makes: { seal: 'indigo' }, use: stamp('indigo') },
  // ---- Crafts: reshape tiles
  {
    id: 'chisel', name: 'Chisel', glyph: '⚒', group: 'Craft', desc: 'Up to 2 selected tiles get +1 to their number (up to 9).', target: { min: 1, max: 2 },
    use: (_r, tiles) => {
      const ok = tiles.filter((t) => plain(t) && t.suit !== 'omen' && t.rank < 9);
      if (!ok.length) return false;
      for (const t of ok) t.rank++;
      return 'Chiseled';
    },
  },
  {
    id: 'mirror', name: 'Bronze Mirror', glyph: '⧉', group: 'Craft', desc: 'Select 2 tiles: the first becomes a copy of the second (number, suit, enhancement, seal).', target: { min: 2, max: 2 },
    use: (_r, [a, b]) => {
      if (!plain(a) || !plain(b)) return false;
      Object.assign(a, { suit: b.suit, rank: b.rank, enh: b.enh, seal: b.seal });
      return 'Reflected';
    },
  },
  {
    id: 'moonlight', name: 'Moonlight', glyph: '✧', group: 'Craft', desc: '1 selected tile gains a random Edition (Silvered, Lacquered or Moonlit; rarely Umbral).', target: { min: 1, max: 1 },
    use: (run, [t]) => {
      if (t.edition !== 'base') return false;
      t.edition = int(run.rng, 8) === 0 ? 'eclipse' : pick(run.rng, ['gilt', 'lacquer', 'moonlit'] as const);
      return `A ${t.edition} sheen`;
    },
  },
  {
    id: 'ash', name: 'Pinch of Ash', glyph: '⁂', group: 'Craft', desc: 'Destroy up to 2 selected plain tiles forever (thins your bag). Not Spirits.', target: { min: 1, max: 2 },
    use: (run, tiles) => {
      const ok = tiles.filter(plain);
      if (!ok.length || run.bag.length - ok.length < 12) return false;
      const ids = new Set(ok.map((t) => t.id));
      run.bag = run.bag.filter((t) => !ids.has(t.id));
      run.hand = run.hand.filter((t) => !ids.has(t.id));
      if (run.pack) run.pack.dealt = run.pack.dealt.filter((t) => !ids.has(t.id));
      return `${ok.length} tile${ok.length > 1 ? 's' : ''} turned to ash`;
    },
  },
  // ---- Omens: whole-run effects
  {
    id: 'star_shower', name: 'Star Shower', glyph: '✵', group: 'Omen', desc: 'Level up 2 random patterns.',
    use: (run) => {
      const ps = [...PATTERN_ORDER];
      const a = ps.splice(int(run.rng, ps.length), 1)[0] as PatternId;
      const b = ps[int(run.rng, ps.length)] as PatternId;
      run.levels[a]++;
      run.levels[b]++;
      return `Stars fall on ${a} and ${b}`;
    },
  },
  {
    id: 'coin_toss', name: 'Coin Toss', glyph: '¤', group: 'Omen', desc: 'Double your gold (up to +$15).',
    use: (run) => {
      const gain = Math.min(15, run.gold);
      if (!gain) return false;
      run.gold += gain;
      return `+$${gain}`;
    },
  },
  {
    id: 'tea_leaves', name: 'Tea Leaves', glyph: '❦', group: 'Omen', desc: 'Create 2 random Fortunes (needs room).',
    use: (run) => {
      // useFortune frees this fortune's own slot before it runs.
      const room = fortuneSlots(run) - run.fortunes.length;
      if (room <= 0) return false;
      const made: string[] = [];
      for (let i = 0; i < Math.min(2, room); i++) made.push(randomFortune(run, ['tea_leaves']));
      run.fortunes.push(...made);
      return `Read: ${made.map((f) => FORTUNE_BY_ID[f].name).join(', ')}`;
    },
  },
  {
    id: 'sand_glass', name: 'Sand Glass', glyph: '⌛', group: 'Omen', desc: '+1 Tally this round.', playOnly: true,
    use: (run) => { run.talliesMax = (run.talliesMax ?? run.talliesLeft) + 1; run.talliesLeft++; return '+1 Tally'; },
  },
  {
    id: 'kindling', name: 'Kindling', glyph: '⸙', group: 'Omen', desc: '+2 Burns this round.', playOnly: true,
    use: (run) => { run.burnsMax = (run.burnsMax ?? run.burnsLeft) + 2; run.burnsLeft += 2; return '+2 Burns'; },
  },
  {
    id: 'lantern_call', name: 'Lantern Call', glyph: '✺', group: 'Omen', desc: 'A random common Spirit Tile joins your bag (needs a free Spirit slot).',
    use: (run) => {
      if (spiritCount(run) >= spiritCap(run)) return false;
      const pool = SPIRITS.filter((s) => s.rarity === 'common' && offerable(run, s.id) && !run.bag.some((t) => t.spirit?.id === s.id));
      if (!pool.length) return false;
      const d = pick(run.rng, pool);
      run.bag.push(newSpiritTile(run, d.id));
      return `${d.name} answers the call`;
    },
  },
  // Glim's kit (kit.ts): offered once a wager has been won, and only while Glim's offers are on.
  {
    id: 'marked_coin', name: 'Marked Coin', glyph: '⊛', group: 'Omen', playOnly: true,
    desc: 'Use it while one of Glim’s wagers rides: if you win it, it pays double.',
    blocked: (run) => {
      const c = ridingPost(run);
      return !c ? 'No wager riding' : c.item ? 'This wager pays an item, not coin' : c.marked ? 'Already marked' : false;
    },
    use: (run) => {
      const c = ridingPost(run);
      if (!c || c.marked || c.item) return false;
      c.marked = true;
      return 'Glim’s wager is marked: it pays double';
    },
  },
  {
    id: 'bookies_whistle', name: 'Bookie’s Whistle', glyph: '♪', group: 'Omen',
    desc: 'Whistle for Glim: he pays you an extra visit on a coming Night.',
    blocked: (run) => (glimAway(run) ? 'Glim’s wagers are off' : (run.wager?.owe ?? 0) >= 2 ? 'Glim is already on his way' : false),
    use: (run) => {
      if (glimAway(run) || (run.wager?.owe ?? 0) >= 2) return false; // (checked here too: the market skips `blocked`; glimAway: On the Hook ignores Settings)
      const w = (run.wager ??= { cur: null, tithe: {} });
      w.owe = (w.owe ?? 0) + 1;
      return 'Glim heard you: he will make an extra visit';
    },
  },
];

export const FORTUNE_BY_ID: Record<string, FortuneDef> = Object.fromEntries(FORTUNES.map((f) => [f.id, f]));

// Small local helpers (kept here to avoid a runtime import cycle with run.ts).
export const BASE_FORTUNE_SLOTS = 2;
export function fortuneSlots(run: RunState): number {
  return BASE_FORTUNE_SLOTS + run.mods.fortuneSlots
    + run.trinkets.reduce((a, t) => a + (TRINKET_BY_ID[t.id].fortuneSlots ?? 0), 0)
    + run.bag.reduce((a, t) => a + (t.spirit ? SPIRIT_BY_ID[t.spirit.id].fortuneSlots?.(t.spirit.level) ?? 0 : 0), 0);
}
const spiritCount = (run: RunState) => run.bag.filter((t) => t.spirit).length;
const spiritCap = (run: RunState) => 5 + run.mods.spiritSlots;
function newSpiritTile(run: RunState, id: string): Tile {
  const d = SPIRIT_BY_ID[id];
  return { id: run.nextId++, suit: d.suit, rank: d.rank, enh: 'none', edition: 'base', spirit: { id, level: 1, n: 0 } };
}

export function randomFortune(run: RunState, exclude: string[] = []): string {
  const banned = run.challenge ? CHALLENGE_BY_ID[run.challenge]?.noFortunes ?? [] : [];
  return pick(run.rng, FORTUNES.filter((f) => !exclude.includes(f.id) && !banned.includes(f.id) && offerable(run, f.id))).id;
}

/** Add a random Fortune if there is room. Returns true if it was added. `src` says what gave it, so it can be shown arriving. */
export function gainFortune(run: RunState, src?: { from: string; tile?: number; uid?: number }): boolean {
  const room = run.fortunes.length < fortuneSlots(run);
  if (room) run.fortunes.push(randomFortune(run));
  if (src) (run.gained ??= []).push({ f: room ? run.fortunes[run.fortunes.length - 1] : null, slot: run.fortunes.length - 1, ...src });
  return room;
}

/** Why a Fortune can do nothing to a tile, or null when it can. `t` is the tile as the player sees it; with its suit
 *  hidden, only what still shows (a Spirit, an Omen, the number) may be said. */
export function cannotChange(id: string, t: Tile, hidden = false): string | null {
  const f = FORTUNE_BY_ID[id];
  if (!f?.target) return null;
  const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
  if (f.group === 'Stamp') return !hidden && f.makes && 'seal' in f.makes && t.seal === f.makes.seal ? `Already has a${/^i/.test(t.seal!) ? 'n' : ''} ${SEALS[t.seal!].name}` : null;
  if (id === 'moonlight') return !hidden && t.edition !== 'base' ? `Already ${EDITIONS[t.edition].name}` : null;
  if (t.spirit) return id === 'ash' ? 'Spirits cannot be destroyed' : 'Spirits cannot change';
  if (id === 'ash' || id === 'mirror') return null;
  if (t.suit === 'omen') return 'An Omen cannot change';
  if (id === 'chisel') return t.rank >= 9 ? 'Already a 9' : null;
  if (hidden || !f.makes) return null;
  if ('enh' in f.makes) return t.enh === f.makes.enh ? `Already ${cap(t.enh)}` : null;
  return 'suit' in f.makes && t.suit === f.makes.suit ? `Already a ${cap(t.suit)}` : null;
}

/** Whether `n` selected tiles is a valid target count (fortunes without a target ignore the selection). */
export function canTarget(f: FortuneDef, n: number): boolean {
  return !f.target || (n >= f.target.min && n <= f.target.max);
}
