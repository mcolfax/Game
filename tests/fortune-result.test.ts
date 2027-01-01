// What the game says a Fortune did, and the size tiles step forward at in a booster pack.
import { describe, expect, it } from 'vitest';
import type { Tile } from '../src/game/types';
import { FORTUNE_BY_ID, FORTUNES, cannotChange } from '../src/game/fortunes';
import { fortuneResult, resultNote, unseenResult } from '../src/ui/fortune-result';
import { forwardPixel } from '../src/ui/fortune-fx';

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

describe('what a Collector hides stays hidden', () => {
  it('never names a suit, a material or a count of what really changed', () => {
    for (const f of FORTUNES.filter((x) => x.target)) {
      const said = unseenResult(f.id, [T('moon', 3), T('coin', 4, { enh: 'inked' })]).join(' ');
      expect(said.replace(f.name, '')).not.toMatch(/Moon|Coin|Knot|Inked|Ember|Glass|Lucky|Iron|Rooted|Gilded|Seal/);
      expect(cannotChange(f.id, T('moon', 3, { enh: 'inked', seal: 'jade', edition: 'gilt' }), true)).toBeNull();
    }
  });
});

describe('tiles a Fortune cannot change', () => {
  it('says why, and agrees with what using it does', () => {
    expect(cannotChange('chisel', T('coin', 9))).toBe('Already a 9');
    expect(cannotChange('moon_dye', T('moon', 3))).toBe('Already a Moon');
    expect(cannotChange('moon_dye', T('omen', 0))).toBe('An Omen cannot change');
    expect(cannotChange('ink_brush', T('moon', 3, { enh: 'inked' }))).toBe('Already Inked');
    expect(cannotChange('indigo_stamp', T('moon', 3, { seal: 'indigo' }))).toBe('Already has an Indigo Seal');
    expect(cannotChange('moonlight', T('moon', 3, { edition: 'gilt' }))).toBe('Already Silvered');
    const spirit = T('coin', 3, { spirit: { id: 'lantern_boy', level: 1, n: 0 } });
    const kinds = [T('coin', 3), T('moon', 9), T('knot', 2, { enh: 'inked' }), T('coin', 4, { seal: 'gold' }), T('moon', 5, { edition: 'gilt' }), T('omen', 0), spirit];
    for (const f of FORTUNES.filter((x) => x.target?.min === 1)) for (const k of kinds) {
      const t = { ...k }, was = { ...t }, bag = [t, ...Array.from({ length: 20 }, () => T('coin', 1))];
      const run = { bag, hand: [], pack: null, rng: { s: 1 } } as any;
      const did = f.use(run, [t]) !== false && (!run.bag.includes(t) || JSON.stringify(t) !== JSON.stringify(was));
      expect(cannotChange(f.id, was) === null, `${f.id} on ${JSON.stringify(was)}`).toBe(did);
    }
  });
  it('adds what a new material is worth, and nothing when the tiles differ', () => {
    expect(resultNote([T('moon', 3)], [T('moon', 3, { enh: 'inked' })])).toBe('+20 Chips each time it scores.');
    expect(resultNote([T('moon', 3)], [T('moon', 4)])).toBe('');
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
