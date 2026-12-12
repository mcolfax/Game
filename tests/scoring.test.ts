import { describe, it, expect } from 'vitest';
import { classify, evaluateLine } from '../src/game/patterns';
import { newRun, place, applyTally, burn, buy, collectReward, makeSpiritTile, checkBuy, upgradeSpirit, sellSpirit, spirits } from '../src/game/run';
import { SPIRITS } from '../src/game/spirits';
import { SATCHELS } from '../src/game/satchels';
import { scoreTally } from '../src/game/scoring';
import type { RunState, Tile } from '../src/game/types';

const f = (suit: 'coin' | 'moon' | 'knot', rank: number) => ({ suit, rank });
const tile = (id: number, suit: Tile['suit'], rank: number, enh: Tile['enh'] = 'none'): Tile => ({ id, suit, rank, enh, edition: 'base' });

describe('patterns', () => {
  it('classifies every possible three faces exactly as the original (array-sorting) version did', () => {
    // The original classify, kept here as the reference for the allocation-free one in patterns.ts.
    const reference = (fs: { suit: string; rank: number }[]) => {
      const [a, b, c] = fs;
      const sameSuit = a.suit === b.suit && b.suit === c.suit;
      const r = [a.rank, b.rank, c.rank].sort((x, y) => x - y);
      const sameRank = r[0] === r[2];
      const consecutive = r[1] === r[0] + 1 && r[2] === r[1] + 1;
      if (sameSuit && sameRank) return 'echo';
      if (sameRank) return 'triad';
      if (sameSuit && consecutive) return 'chain';
      if (consecutive) return 'stair';
      if (sameSuit) return 'thread';
      if (r[0] === r[1] || r[1] === r[2]) return 'pair';
      if (a.suit !== b.suit && b.suit !== c.suit && a.suit !== c.suit) return 'prism';
      return null;
    };
    const faces = ['moon', 'coin', 'knot', 'omen'].flatMap((suit) => Array.from({ length: 11 }, (_, rank) => ({ suit, rank })));
    let n = 0;
    for (const a of faces) for (const b of faces) for (const c of faces) {
      const got = classify([a, b, c] as Parameters<typeof classify>[0]);
      if (got !== reference([a, b, c])) throw new Error(`${JSON.stringify([a, b, c])}: ${got} vs ${reference([a, b, c])}`);
      n++;
    }
    expect(n).toBe(44 ** 3);
  });

  it('classifies each pattern', () => {
    expect(classify([f('coin', 4), f('coin', 4), f('coin', 4)])).toBe('echo');
    expect(classify([f('coin', 4), f('moon', 4), f('knot', 4)])).toBe('triad');
    expect(classify([f('moon', 5), f('moon', 3), f('moon', 4)])).toBe('chain');
    expect(classify([f('moon', 5), f('coin', 3), f('moon', 4)])).toBe('stair');
    expect(classify([f('knot', 1), f('knot', 5), f('knot', 9)])).toBe('thread');
    expect(classify([f('knot', 1), f('coin', 1), f('knot', 9)])).toBe('pair');
    expect(classify([f('knot', 1), f('coin', 5), f('moon', 9)])).toBe('prism');
    expect(classify([f('knot', 1), f('knot', 5), f('moon', 9)])).toBeNull();
    expect(classify([f('knot', 8), f('knot', 9), f('knot', 1)])).toBe('thread'); // no wraparound
  });

  it('omens resolve to the best possible pattern', () => {
    const r = evaluateLine([tile(1, 'coin', 4), tile(2, 'omen', 0), tile(3, 'coin', 4)]);
    expect(r?.pattern).toBe('echo');
    const r2 = evaluateLine([tile(1, 'coin', 4), tile(2, 'omen', 0), tile(3, 'moon', 6)]);
    expect(r2?.pattern).toBe('stair');
  });
});

function fillGrid(run: RunState, tiles: Tile[]) {
  run.grid = tiles.slice();
}

describe('scoring', () => {
  it('pools chips and mult across lines', () => {
    const run = newRun('TEST');
    // Rows: coin 1-2-3 chain / moon 1-2-3 chain / knot 1-2-3 chain; columns are triads; diags are stairs.
    fillGrid(run, [
      tile(1, 'coin', 1), tile(2, 'coin', 2), tile(3, 'coin', 3),
      tile(4, 'moon', 1), tile(5, 'moon', 2), tile(6, 'moon', 3),
      tile(7, 'knot', 1), tile(8, 'knot', 2), tile(9, 'knot', 3),
    ]);
    const res = scoreTally(run);
    expect(res.lines.map((l) => l.pattern)).toEqual(['chain', 'chain', 'chain', 'triad', 'triad', 'triad', 'stair', 'stair']);
    // pattern chips: 3*35 + 3*40 + 2*20 = 265; tile chips: rows 18 + cols 18 + diags (1+2+3)*2 = 48.
    // Every row a Chain and every column a Triad is also the secret Tapestry (+80 Chips, +8 Mult, then ×2).
    expect(res.loom).toEqual(['tapestry']);
    expect(res.chips).toBe(265 + 48 + 80);
    expect(res.mult).toBe((3 * 4 + 3 * 5 + 2 * 3 + 8) * 2);
    expect(res.total).toBe(res.chips * res.mult);
  });

  it('trinkets and enhancements apply', () => {
    const run = newRun('TEST');
    run.trinkets.push({ uid: 999, id: 'paper_lantern', n: 0, edition: 'base' });
    fillGrid(run, [
      null, null, null,
      tile(1, 'coin', 5), tile(2, 'moon', 5, 'inked'), tile(3, 'knot', 5),
      null, null, null,
    ] as Tile[]);
    const res = scoreTally(run);
    // Triad 40 chips/5 mult; tiles 5+ (5+20)*2 + 5
    expect(res.chips).toBe(40 + 5 + 50 + 5);
    expect(res.mult).toBe(5);
  });

  it('counts the complete lines it reads, scoring or not, for the preview hint', () => {
    const run = newRun('TEST');
    // Top row has no pattern (two suits, no pair, not consecutive); the middle row is a Triad; no column or diagonal is full.
    fillGrid(run, [
      tile(1, 'coin', 2), tile(2, 'coin', 7), tile(3, 'moon', 4),
      tile(4, 'coin', 5), tile(5, 'moon', 5), tile(6, 'knot', 5),
      null, null, null,
    ] as Tile[]);
    const res = scoreTally(run);
    expect(res.lines.map((l) => l.pattern)).toEqual(['triad']);
    expect(res.read).toBe(2);
    // With only the patternless row, a line is complete but nothing scores: that is what the hint tells apart.
    fillGrid(run, [tile(1, 'coin', 2), tile(2, 'coin', 7), tile(3, 'moon', 4), null, null, null, null, null, null] as Tile[]);
    expect(scoreTally(run)).toMatchObject({ lines: [], read: 1, total: 0 });
    // A line the Collector blanks is not read at all (The Crooked Mirror: rows do not score).
    run.hour = 2;
    run.bossId = 'crooked';
    expect(scoreTally(run)).toMatchObject({ lines: [], read: 0 });
  });

  it('a full hour can be played and won', () => {
    const run = newRun('TEST');
    run.target = 1;
    while (run.grid.some((g) => g === null)) place(run, 0, run.grid.indexOf(null));
    applyTally(run, scoreTally(run));
    expect(run.phase).toBe('reward');
    collectReward(run);
    expect(run.phase).toBe('shop');
    expect(run.hour).toBe(1);
  });

  it('burn replaces tiles and consumes a burn', () => {
    const run = newRun('TEST');
    const before = run.hand.map((t) => t.id);
    expect(burn(run, [0, 1])).toBe(true);
    expect(run.burnsLeft).toBe(1);
    expect(run.hand.length).toBe(5);
    expect(run.hand.map((t) => t.id)).not.toEqual(before);
  });

  it('cannot buy without gold', () => {
    const run = newRun('TEST');
    run.phase = 'shop';
    run.gold = 0;
    run.shop = [{ kind: 'star', pattern: 'pair', cost: 3, sold: false }];
    expect(buy(run, 0)).toBe(false);
    run.gold = 3;
    expect(buy(run, 0)).toBe(true);
    expect(run.levels.pair).toBe(2);
  });
});

describe('spirit tiles', () => {
  const grid9 = (run: RunState, mid: Tile) => [
    tile(101, 'coin', 9), tile(102, 'moon', 1), tile(103, 'knot', 5),
    tile(104, 'coin', 4), mid, tile(106, 'knot', 4),
    tile(107, 'moon', 8), tile(108, 'knot', 2), tile(109, 'coin', 6),
  ];

  it('every spirit scores without throwing at every level', () => {
    for (const def of SPIRITS) for (let lvl = 1; lvl <= 3; lvl++) {
      const run = newRun('SPIRITS');
      const sp = makeSpiritTile(run, def.id, 'base', lvl);
      fillGrid(run, grid9(run, sp));
      run.hand = [makeSpiritTile(run, def.id, 'base', lvl)];
      const res = scoreTally(run);
      expect(Number.isFinite(res.total)).toBe(true);
      expect(def.desc(lvl, 0).length).toBeGreaterThan(5);
    }
  });

  it('Lantern Boy adds Mult that grows with level', () => {
    const base = newRun('LB');
    fillGrid(base, grid9(base, tile(105, 'coin', 3)));
    const plain = scoreTally(base).mult;
    const run = newRun('LB');
    const lb = makeSpiritTile(run, 'lantern_boy', 'base', 2);
    fillGrid(run, grid9(run, lb));
    const res = scoreTally(run);
    const linesWithCenter = res.lines.filter((l) => l.line.cells.includes(4)).length;
    expect(res.mult).toBe(plain + 5 * linesWithCenter);
  });

  it('Twin Sisters is wild between suits', () => {
    const run = newRun('TW');
    const tw = makeSpiritTile(run, 'twin_sisters');
    run.grid = [tile(1, 'moon', 2), tw, tile(3, 'moon', 2), null, null, null, null, null, null];
    expect(scoreTally(run).lines[0].pattern).toBe('echo');
  });

  it('Dyer permanently converts neighbors when placed', () => {
    const run = newRun('DY');
    run.grid = Array(9).fill(null);
    const n1 = tile(1, 'coin', 3); const n2 = tile(2, 'knot', 4);
    run.grid[1] = n1; run.grid[3] = n2;
    run.hand = [makeSpiritTile(run, 'dyer', 'base', 2)];
    place(run, 0, 4);
    expect([n1.suit, n2.suit]).toEqual(['moon', 'moon']);
    expect(run.log.length).toBe(1);
  });

  it('held spirits fire only from the hand', () => {
    const run = newRun('WW');
    fillGrid(run, grid9(run, tile(105, 'coin', 3)));
    const without = scoreTally(run).mult;
    run.hand = [makeSpiritTile(run, 'weeping_willow')];
    expect(scoreTally(run).mult).toBeCloseTo(without * 1.5, 1);
  });

  it('buying a duplicate merges and levels up; upgrade and sell work', () => {
    const run = newRun('MERGE');
    run.phase = 'shop';
    run.gold = 100;
    run.bag.push(makeSpiritTile(run, 'peddler'));
    run.shop = [{ kind: 'spirit', tile: makeSpiritTile(run, 'peddler'), edition: 'base', cost: 5, sold: false }];
    expect(checkBuy(run, 0).label).toContain('Merge');
    expect(buy(run, 0)).toBe(true);
    const owned = spirits(run);
    expect(owned.length).toBe(1);
    expect(owned[0].spirit!.level).toBe(2);
    expect(upgradeSpirit(run, owned[0].id)).toBe(true);
    expect(owned[0].spirit!.level).toBe(3);
    expect(upgradeSpirit(run, owned[0].id)).toBe(false);
    expect(sellSpirit(run, owned[0].id)).toBe(true);
    expect(spirits(run).length).toBe(0);
  });

  it('editions apply when tiles score', () => {
    const run = newRun('ED');
    const a = tile(1, 'coin', 5); a.edition = 'lacquer';
    run.grid = [a, tile(2, 'moon', 5), tile(3, 'knot', 5), null, null, null, null, null, null];
    const res = scoreTally(run);
    expect(res.mult).toBe(5 + 8);
  });

  it('every satchel starts a valid run', () => {
    for (const s of SATCHELS) for (const debt of [1, 6]) {
      const run = newRun({ seedText: 'S', satchelId: s.id, debt });
      expect(run.hand.length).toBeGreaterThan(0);
      expect(run.target).toBeGreaterThan(0);
    }
  });
});
