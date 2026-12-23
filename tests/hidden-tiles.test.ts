import { describe, expect, it } from 'vitest';
import { tileHtml, tipContent } from '../src/ui/components';
import { makeSpiritTile, newRun } from '../src/game/run';
import type { Tile } from '../src/game/types';

const plain: Tile = { id: 1, suit: 'moon', rank: 5, enh: 'none', edition: 'base' };
const hand = (t: Tile, hidden: boolean) => tileHtml(t, { hidden, cls: 'in-hand' });

describe('a tile whose suit is hidden', () => {
  it('has the same markup whatever its enhancement, edition or seal', () => {
    const looks: Partial<Tile>[] = [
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
});
