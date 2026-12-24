import { describe, expect, it } from 'vitest';
import { tileHtml, tipContent } from '../src/ui/components';
import { checkFortune, makeSpiritTile, newRun, suitHidden } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import type { Tile } from '../src/game/types';

const plain: Tile = { id: 1, suit: 'moon', rank: 5, enh: 'none', edition: 'base' };
const hand = (t: Tile, hidden: boolean) => tileHtml(t, { hidden, cls: 'in-hand' });

describe('a tile whose suit is hidden', () => {
  it('has the same markup whatever its suit, enhancement, edition or seal', () => {
    const looks: Partial<Tile>[] = [
      { suit: 'coin' }, { suit: 'knot' },
      ...(['gilded', 'inked', 'ember', 'glass', 'lucky', 'iron', 'rooted'] as const).map((enh) => ({ enh })),
      ...(['gilt', 'lacquer', 'moonlit', 'eclipse'] as const).map((edition) => ({ edition })),
      ...(['vermilion', 'gold', 'jade', 'indigo'] as const).map((seal) => ({ seal })),
    ];
    for (const l of looks) {
      expect(hand({ ...plain, ...l }, true), JSON.stringify(l)).toBe(hand(plain, true));
      expect(hand({ ...plain, ...l }, false), JSON.stringify(l)).not.toBe(hand(plain, false));
    }
  });

  it('leaves an Omen as it is: it has no suit to hide', () => {
    const omen: Tile = { ...plain, suit: 'omen', rank: 0, edition: 'moonlit' };
    expect(hand(omen, true)).toBe(hand(omen, false));
  });

  it('keeps a Spirit\'s edition and seal out of its description until it is placed', () => {
    const r = newRun('HIDDEN');
    Object.assign(r, { phase: 'play', hour: 2, bossId: 'fog' });
    const sp: Tile = { ...makeSpiritTile(r, 'lantern_boy'), edition: 'moonlit', seal: 'jade' };
    r.hand = [sp];
    expect(tipContent(`tile:${sp.id}`, r)).toContain('Lantern Boy');
    expect(tipContent(`tile:${sp.id}`, r)).not.toMatch(/moonlit|jade/i);
    r.hand = []; r.grid[0] = sp;
    expect(tipContent(`tile:${sp.id}`, r)).toMatch(/moonlit[\s\S]*jade/i);
  });

  it('is described in full in the Bag view, in the hand or not', () => {
    const r = newRun('HIDDEN');
    for (const boss of ['fog', 'eclipse', 'masked_guest']) {
      Object.assign(r, { phase: 'play', hour: 2, bossId: boss });
      const full: Tile = { ...plain, id: 501, enh: 'iron', edition: 'moonlit', seal: 'jade' };
      const sp: Tile = { ...makeSpiritTile(r, 'lantern_boy'), edition: 'moonlit', seal: 'jade' };
      r.bag = [full, sp];
      for (const t of r.bag) {
        const tip = /data-tip="([^"]+)"/.exec(tileHtml(t, { bag: true }))![1];
        r.hand = []; r.drawPile = [t];
        const drawn = tipContent(tip, r);
        r.hand = [t]; r.drawPile = [];
        expect(tipContent(tip, r), boss).toBe(drawn); // the same words, so they do not say which one is in the hand
        expect(drawn).toMatch(/moonlit[\s\S]*jade/i);
        expect(drawn).toMatch(t.spirit ? /Lantern Boy/ : /iron/i);
      }
    }
  });

  /** A round against `boss` with these tiles in hand. */
  const round = (boss: string | null, tiles: Partial<Tile>[]) => {
    const r = newRun('HIDDEN');
    Object.assign(r, { phase: 'play', hour: boss ? 2 : 0, ...(boss ? { bossId: boss } : {}) });
    r.hand = tiles.map((t, i) => ({ ...plain, id: 100 + i, ...t }));
    return r;
  };

  it('is hidden only in the hand, only by the Fog and the Eclipse, and never an Omen', () => {
    for (const boss of ['fog', 'eclipse']) {
      const r = round(boss, [{}, { suit: 'omen', rank: 0 }]);
      expect(suitHidden(r, r.hand[0])).toBe(true);
      expect(suitHidden(r, r.hand[1])).toBe(false);
      r.grid[0] = r.hand.shift()!;
      expect(suitHidden(r, r.grid[0])).toBe(false);
    }
    for (const boss of [null, 'ox']) { const r = round(boss, [{}]); expect(suitHidden(r, r.hand[0])).toBe(false); }
  });

  it('is not given away by the button of a Fortune', () => {
    const tiles: Partial<Tile>[] = [{ suit: 'coin' }, { suit: 'moon' }, { enh: 'iron' }, { enh: 'ember' }, { seal: 'gold' }, { seal: 'jade' }];
    for (const f of ['moon_dye', 'iron_filings', 'gold_stamp']) {
      const say = (boss: string | null) => {
        const r = round(boss, tiles);
        r.fortunes = [f];
        return r.hand.map((t) => checkFortune(r, 0, [t.id]));
      };
      for (const c of say('fog')) expect(c, f).toEqual({ ok: true, label: 'Use unseen' });
      expect(new Set(say(null).map((c) => c.label)).size, f).toBeGreaterThan(1);
    }
  });

  it('still counts at the Tally: an Iron tile multiplies as it does in any round', () => {
    const r = round('fog', [{}, { enh: 'iron' }]);
    r.trinkets = [];
    r.grid = r.grid.map((_, i) => (i < 3 ? { ...plain, id: 200 + i } : null));
    const iron = scoreTally(r).events.filter((e) => e.fx === 'iron');
    expect(iron.map((e) => [e.text, e.handTileId])).toEqual([['×1.5 Mult', 101]]);
  });
});
