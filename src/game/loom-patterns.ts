import type { Face, LineResult, Tile } from './types';

/** Secret Loom patterns: whole-Loom patterns, read after the eight lines. They are listed as ??? in Patterns until
 *  the player first makes one (profile.seen.loom). Each adds its Chips and Mult, then multiplies the Mult. */
export type LoomPatternId = 'loshu' | 'tapestry' | 'full_echo';

export interface LoomPatternDef {
  id: LoomPatternId;
  name: string;
  rule: string;
  /** Shown in place of the rule while the pattern is still secret. */
  hint: string;
  chips: number;
  mult: number;
  x: number;
}

export const LOOM_PATTERNS: LoomPatternDef[] = [
  {
    id: 'tapestry', name: 'Tapestry', rule: 'Every row is a Chain and every column a Triad, or the other way round',
    hint: 'Three runs, stacked so they agree', chips: 80, mult: 8, x: 2,
  },
  {
    id: 'loshu', name: 'Lo Shu', rule: '1 to 9 once each, and every row, column and diagonal adds to 15',
    hint: 'The old turtle carried it on his shell', chips: 40, mult: 4, x: 3,
  },
  {
    id: 'full_echo', name: 'Full Echo', rule: 'Nine identical tiles: every line an Echo',
    hint: 'One tile, nine times over', chips: 200, mult: 20, x: 3,
  },
];

export const LOOM_PATTERN_BY_ID = Object.fromEntries(LOOM_PATTERNS.map((p) => [p.id, p])) as Record<LoomPatternId, LoomPatternDef>;

/** The eight 3×3 magic squares of 1 to 9 (the Lo Shu, turned and mirrored), cell by cell. */
const LO_SHU: number[][] = (() => {
  const base = [4, 9, 2, 3, 5, 7, 8, 1, 6];
  const rot = (s: number[]) => [6, 3, 0, 7, 4, 1, 8, 5, 2].map((i) => s[i]);
  const flip = (s: number[]) => [2, 1, 0, 5, 4, 3, 8, 7, 6].map((i) => s[i]);
  const out: number[][] = [];
  let s = base;
  for (let k = 0; k < 4; k++) { out.push(s, flip(s)); s = rot(s); }
  return out;
})();

/** Which secret Loom patterns the Loom makes. `lines` are the lines that scored (a line a Collector blanks is not
 *  among them, so it cannot count toward a pattern); `faces` gives what a tile may count as (wilds count as anything). */
export function findLoomPatterns(grid: (Tile | null)[], lines: LineResult[], faces: (t: Tile) => Face[]): LoomPatternId[] {
  const out: LoomPatternId[] = [];
  const pat = (id: string) => lines.find((l) => l.line.id === id)?.pattern;
  const all = (ids: string[], ok: (p: string | undefined) => boolean) => ids.every((id) => ok(pat(id)));
  const chains = (ids: string[]) => all(ids, (p) => p === 'chain');
  const triads = (ids: string[]) => all(ids, (p) => p === 'triad' || p === 'echo');
  const ROWS = ['r0', 'r1', 'r2'], COLS = ['c0', 'c1', 'c2'];
  if ((chains(ROWS) && triads(COLS)) || (chains(COLS) && triads(ROWS))) out.push('tapestry');
  if (grid.every((t) => t !== null)) {
    const ranks = (grid as Tile[]).map((t) => new Set(faces(t).map((f) => f.rank)));
    if (LO_SHU.some((sq) => sq.every((n, i) => ranks[i].has(n)))) out.push('loshu');
  }
  if (lines.length === 8 && lines.every((l) => l.pattern === 'echo')) out.push('full_echo');
  return out;
}
