// The preview of a placement must be the score the tile really gives there: once placed it is no longer held.
import { describe, expect, it } from 'vitest';
import { makeSpiritTile, newRun, place } from '../src/game/run';
import { projectPlacement, projectTally } from '../src/game/scoring';
import { SPIRITS } from '../src/game/spirits';
import type { RunState, Tile } from '../src/game/types';

/** A round with two 5s in the top row and `third` in hand, among plain tiles. */
function round(third: (r: RunState) => Tile): { r: RunState; tile: Tile } {
  const r = newRun('PLACED');
  r.hand.forEach((t) => { t.enh = 'none'; t.edition = 'base'; delete t.seal; delete t.spirit; });
  r.drawPile = []; // (placing draws a new tile, which no preview can know)
  const five = (id: number, suit: Tile['suit']): Tile => ({ id, suit, rank: 5, enh: 'none', edition: 'base' });
  r.grid[0] = five(9001, 'coin'); r.grid[1] = five(9002, 'moon');
  const tile = third(r);
  r.hand[0] = tile;
  return { r, tile };
}

describe('the preview of a placement', () => {
  it('does not count an Iron tile as held once it is on the Loom', () => {
    const { r } = round(() => ({ id: 9003, suit: 'knot', rank: 5, enh: 'iron', edition: 'base' }));
    const plain = round(() => ({ id: 9003, suit: 'knot', rank: 5, enh: 'none', edition: 'base' }));
    const want = projectPlacement(plain.r, 0, 2)!.total;
    expect(want).toBeGreaterThan(0);
    expect(projectPlacement(r, 0, 2)!.total).toBe(want);
    // Another Iron tile, still held, does count.
    r.hand[1].enh = 'iron';
    expect(projectPlacement(r, 0, 2)!.mult).toBeCloseTo(projectPlacement(plain.r, 0, 2)!.mult * 1.5);
  });

  // (A Spirit that does something the moment it is placed is left out: the preview shows the Loom without it.)
  it.each(SPIRITS.filter((s) => !s.onPlace).map((s) => s.id))('is what the Tally then gives (%s)', (id) => {
    const { r, tile } = round((r) => makeSpiritTile(r, id));
    const seen = projectPlacement(r, 0, 2)!;
    expect(r.hand).toContain(tile); // looking changes nothing
    expect(r.grid[2]).toBeNull();
    expect(place(r, 0, 2)).not.toBe(false);
    expect(r.grid[2]?.id).toBe(tile.id);
    expect(seen.total).toBe(projectTally(r).total);
  });
});
