import type { Face, LineDef, PatternId, RealSuit, Tile } from './types';

export const REAL_SUITS: RealSuit[] = ['coin', 'moon', 'knot'];

export const LINES: LineDef[] = [
  { id: 'r0', kind: 'row', cells: [0, 1, 2], label: 'Top row' },
  { id: 'r1', kind: 'row', cells: [3, 4, 5], label: 'Middle row' },
  { id: 'r2', kind: 'row', cells: [6, 7, 8], label: 'Bottom row' },
  { id: 'c0', kind: 'col', cells: [0, 3, 6], label: 'Left column' },
  { id: 'c1', kind: 'col', cells: [1, 4, 7], label: 'Middle column' },
  { id: 'c2', kind: 'col', cells: [2, 5, 8], label: 'Right column' },
  { id: 'd0', kind: 'diag', cells: [0, 4, 8], label: 'Falling diagonal' },
  { id: 'd1', kind: 'diag', cells: [2, 4, 6], label: 'Rising diagonal' },
];

export interface PatternDef {
  id: PatternId;
  name: string;
  rule: string;
  chips: number;
  mult: number;
  chipsPer: number;
  multPer: number;
  star: string; // constellation that levels it up
}

// Ordered best -> worst. A line scores only its best pattern.
export const PATTERNS: Record<PatternId, PatternDef> = {
  echo: { id: 'echo', name: 'Echo', rule: 'Three identical tiles', chips: 60, mult: 7, chipsPer: 30, multPer: 3, star: 'The Twin Mirrors' },
  triad: { id: 'triad', name: 'Triad', rule: 'Three of the same number', chips: 40, mult: 5, chipsPer: 25, multPer: 2, star: 'The Three Sisters' },
  chain: { id: 'chain', name: 'Chain', rule: 'Consecutive numbers, one suit', chips: 35, mult: 4, chipsPer: 20, multPer: 2, star: 'The Serpent' },
  stair: { id: 'stair', name: 'Stair', rule: 'Consecutive numbers, any suits', chips: 20, mult: 3, chipsPer: 15, multPer: 1, star: 'The Ladder' },
  thread: { id: 'thread', name: 'Thread', rule: 'All one suit', chips: 15, mult: 2, chipsPer: 10, multPer: 1, star: 'The Loom' },
  pair: { id: 'pair', name: 'Pair', rule: 'Two of the same number', chips: 10, mult: 2, chipsPer: 10, multPer: 1, star: 'The Lovers' },
  prism: { id: 'prism', name: 'Prism', rule: 'One of each suit', chips: 5, mult: 1, chipsPer: 5, multPer: 1, star: 'The Lantern' },
};

export const PATTERN_ORDER: PatternId[] = ['echo', 'triad', 'chain', 'stair', 'thread', 'pair', 'prism'];

export function patternValue(id: PatternId, level: number): { chips: number; mult: number } {
  const p = PATTERNS[id];
  return { chips: p.chips + (level - 1) * p.chipsPer, mult: p.mult + (level - 1) * p.multPer };
}

/** Rule-benders (rare trinkets) that change what counts as a pattern. */
export interface LineRules {
  /** Skipping Stone: Stairs and Chains may skip one number (2-4-6, 3-4-6). */
  skip?: boolean;
  /** Muddy Water: Moons and Knots count as one suit. */
  muddy?: boolean;
}

export function classify(f: Face[], rules: LineRules = {}): PatternId | null {
  return classify3(f[0], f[1], f[2], rules);
}

/** classify for three faces given one by one. It runs thousands of times a Tally when wild tiles are about (each can be any
 *  of 27 faces), so it makes no arrays: the ranks are put in order by hand. */
function classify3(a: Face, b: Face, c: Face, rules: LineRules = NO_RULES): PatternId | null {
  const sa = rules.muddy && a.suit === 'knot' ? 'moon' : a.suit;
  const sb = rules.muddy && b.suit === 'knot' ? 'moon' : b.suit;
  const sc = rules.muddy && c.suit === 'knot' ? 'moon' : c.suit;
  const sameSuit = sa === sb && sb === sc;
  let lo = a.rank, mid = b.rank, hi = c.rank, t: number;
  if (lo > mid) { t = lo; lo = mid; mid = t; }
  if (mid > hi) { t = mid; mid = hi; hi = t; }
  if (lo > mid) { t = lo; lo = mid; mid = t; }
  const sameRank = lo === hi;
  const consecutive = rules.skip
    ? lo < mid && mid < hi && mid - lo <= 2 && hi - mid <= 2
    : mid === lo + 1 && hi === mid + 1;
  if (sameSuit && sameRank) return 'echo';
  if (sameRank) return 'triad';
  if (sameSuit && consecutive) return 'chain';
  if (consecutive) return 'stair';
  if (sameSuit) return 'thread';
  if (lo === mid || mid === hi) return 'pair';
  // Prism reads the printed suits, so Muddy Water never costs a Prism.
  if (a.suit !== b.suit && b.suit !== c.suit && a.suit !== c.suit) return 'prism';
  return null;
}

const NO_RULES: LineRules = {};

export const ALL_FACES: Face[] = REAL_SUITS.flatMap((suit) =>
  Array.from({ length: 9 }, (_, i) => ({ suit, rank: i + 1 })),
);

export function plainFaces(t: Tile): Face[] {
  return t.suit === 'omen' ? ALL_FACES : [{ suit: t.suit, rank: t.rank }];
}

const ORDER_OF = Object.fromEntries(PATTERN_ORDER.map((p, i) => [p, i])) as Record<PatternId, number>;

/** Best pattern for three tiles; wild tiles resolve to whatever helps most. */
export function evaluateLine(tiles: Tile[], facesOf: (t: Tile) => Face[] = plainFaces, rules: LineRules = NO_RULES): { pattern: PatternId; faces: Face[] } | null {
  const options: Face[][] = tiles.map(facesOf);
  let best: { pattern: PatternId; faces: Face[] } | null = null;
  let bestIdx = 99;
  for (const a of options[0])
    for (const b of options[1])
      for (const c of options[2]) {
        const p = classify3(a, b, c, rules);
        if (!p) continue;
        const idx = ORDER_OF[p];
        if (idx < bestIdx) {
          bestIdx = idx;
          best = { pattern: p, faces: [a, b, c] };
          if (idx === 0) return best;
        }
      }
  return best;
}
