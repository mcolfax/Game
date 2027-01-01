// What the game says a Fortune did, and the size tiles step forward at in a booster pack.
import { describe, expect, it } from 'vitest';
import type { Tile } from '../src/game/types';
import { FORTUNE_BY_ID } from '../src/game/fortunes';
import { fortuneResult } from '../src/ui/fortune-result';
import { forwardPixel } from '../src/ui/pack-forward';

let id = 0;
const T = (suit: Tile['suit'], rank: number, o: Partial<Tile> = {}): Tile => ({ id: ++id, suit, rank, enh: 'none', edition: 'base', ...o });
const use = (fortune: string, ...tiles: Tile[]) => {
  const before = tiles.map((t) => ({ ...t }));
  const bag = [...tiles, ...Array.from({ length: 20 }, () => T('coin', 1))];
  const run = { bag, hand: [], pack: null, rng: { s: 1 } } as any;
  expect(FORTUNE_BY_ID[fortune].use(run, tiles)).not.toBe(false);
  return fortuneResult(before, tiles.map((t) => (run.bag.includes(t) ? t : null)));
};

describe('the result of a Fortune, in words', () => {
  it('names the tile a mirror made, with all it copied and all it lost', () => {
    expect(use('mirror', T('knot', 3), T('coin', 7))).toEqual(['3 of Knots is now 7 of Coins']);
    expect(use('mirror', T('knot', 3), T('coin', 7, { enh: 'inked', seal: 'jade' }))).toEqual(['3 of Knots is now 7 of Coins and Inked and has a Jade Seal']);
    expect(use('mirror', T('knot', 3, { enh: 'glass' }), T('coin', 7))).toEqual(['3 of Knots is now 7 of Coins and lost its Glass']);
    expect(use('mirror', T('coin', 7), T('coin', 7))).toEqual(['Nothing changed: the tiles already matched']);
  });
  it('counts tiles that changed the same way, and only those that changed', () => {
    expect(use('ink_brush', T('knot', 3), T('coin', 7))).toEqual(['2 tiles are now Inked']);
    expect(use('ink_brush', T('knot', 3), T('coin', 7, { enh: 'inked' }))).toEqual(['3 of Knots is now Inked']);
    expect(use('moon_dye', T('knot', 3), T('coin', 7), T('coin', 2))).toEqual(['3 tiles are now Moons']);
  });
  it('covers numbers, seals and destroyed tiles', () => {
    expect(use('chisel', T('knot', 3), T('coin', 9))).toEqual(['3 of Knots is now 4 of Knots']);
    expect(use('chisel', T('knot', 3), T('coin', 8))).toEqual(['3 of Knots is now 4 of Knots', '8 of Coins is now 9 of Coins']);
    expect(use('indigo_stamp', T('moon', 5))).toEqual(['5 of Moons has an Indigo Seal']);
    expect(use('ash', T('moon', 5), T('moon', 6))).toEqual(['2 tiles destroyed, gone from your bag']);
  });
});

describe('the size tiles step forward at', () => {
  it('is whole art pixels, twice the tile where it fits, and never wider than the screen', () => {
    expect(forwardPixel(2, 2, 1280, 800)).toBe(4);
    for (const [w, h] of [[1920, 1080], [1280, 800], [844, 390], [390, 844], [360, 640]]) for (const n of [1, 2, 3]) {
      const u = forwardPixel(2, n, w, h);
      expect(Number.isInteger(u) && u >= 1).toBe(true);
      expect(n * u * 28 + (n - 1) * 16).toBeLessThanOrEqual(w);
    }
  });
});
