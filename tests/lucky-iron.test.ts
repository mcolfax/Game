import { describe, it, expect } from 'vitest';
import { newRun, makeTile } from '../src/game/run';
import { scoreTally, LUCKY_MULT, LUCKY_GOLD, IRON_X } from '../src/game/scoring';
import { BOSSES } from '../src/game/bosses';
import { FORTUNE_BY_ID } from '../src/game/fortunes';
import type { RunState, Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number, extra: Partial<Tile> = {}): Tile => ({ id, suit, rank, enh: 'none', edition: 'base', ...extra });

function loom(run: RunState, first: Partial<Tile> = {}) {
  run.grid = [
    tile(901, 'coin', 2, first), tile(902, 'coin', 5), tile(903, 'coin', 8),
    tile(904, 'moon', 2), tile(905, 'moon', 5), tile(906, 'moon', 8),
    tile(907, 'knot', 2), tile(908, 'knot', 5), tile(909, 'knot', 8),
  ];
}

describe('Lucky tiles', () => {
  it('roll 1 in 5 for +20 Mult and 1 in 15 for $8, each time they score', () => {
    let rolls = 0, multHits = 0, goldHits = 0;
    for (let i = 0; i < 600; i++) {
      const run = newRun(`LK${i}`); run.trinkets = []; run.hand = [];
      loom(run, { enh: 'lucky' });
      const res = scoreTally(run);
      // The corner tile sits in a row, a column and a diagonal: it scores three times.
      rolls += 3;
      multHits += res.events.filter((e) => e.fx === 'lucky' && e.tone === 'mult').length;
      goldHits += res.events.filter((e) => e.fx === 'lucky' && e.tone === 'gold').length;
      for (const e of res.events.filter((x) => x.fx === 'lucky')) expect(e.text).toMatch(e.tone === 'mult' ? `+${LUCKY_MULT} Mult` : `+$${LUCKY_GOLD}`);
    }
    expect(multHits / rolls).toBeGreaterThan(0.16);
    expect(multHits / rolls).toBeLessThan(0.24);
    expect(goldHits / rolls).toBeGreaterThan(0.045);
    expect(goldHits / rolls).toBeLessThan(0.09);
  });
});

describe('Iron tiles', () => {
  it('give ×1.5 Mult each while held at the Tally, and nothing on the Loom', () => {
    const plainRun = newRun('IR'); plainRun.trinkets = []; plainRun.hand = []; loom(plainRun);
    const base = scoreTally(plainRun);
    const held = newRun('IR'); held.trinkets = []; loom(held);
    held.hand = [makeTile(held, 'coin', 4, 'iron'), makeTile(held, 'moon', 6, 'iron'), makeTile(held, 'knot', 1)];
    const res = scoreTally(held);
    expect(res.mult).toBeCloseTo(base.mult * IRON_X * IRON_X, 2);
    const beats = res.events.filter((e) => e.fx === 'iron');
    expect(beats.map((e) => e.handTileId)).toEqual([held.hand[0].id, held.hand[1].id]);
    const placed = newRun('IR'); placed.trinkets = []; placed.hand = []; loom(placed, { enh: 'iron' });
    expect(scoreTally(placed).mult).toBe(base.mult);
  });

  it('do nothing under a Collector that makes every tile plain', () => {
    const boss = BOSSES.find((b) => b.plainTiles)!;
    const run = newRun('IRP'); run.trinkets = []; loom(run);
    run.hour = 2; run.bossId = boss.id;
    const base = scoreTally(run).mult;
    run.hand = [makeTile(run, 'coin', 4, 'iron')];
    loom(run);
    expect(scoreTally(run).mult).toBe(base);
  });
});

describe('Brushes', () => {
  it('Dice Brush and Iron Filings enhance up to two tiles', () => {
    for (const [id, enh] of [['dice_brush', 'lucky'], ['iron_filings', 'iron']] as const) {
      const run = newRun('BR');
      const ts = run.bag.slice(0, 2);
      expect(FORTUNE_BY_ID[id].use(run, ts)).not.toBe(false);
      expect(ts.every((t) => t.enh === enh)).toBe(true);
    }
  });
});
