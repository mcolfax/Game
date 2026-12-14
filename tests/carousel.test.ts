import { describe, it, expect } from 'vitest';
import { newRun, turnedGrid, RING, pickBoss } from '../src/game/run';
import { scoreTally, projectTally, previewLines } from '../src/game/scoring';
import { BOSSES, BOSS_BY_ID } from '../src/game/bosses';
import type { RunState, Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number): Tile => ({ id, suit, rank, enh: 'none', edition: 'base' });

/** Under The Carousel, with a Loom whose left column only becomes a Triad (5, 5, 5) once the ring has turned. */
function carouselRun(): RunState {
  const r = newRun('CAROUSEL');
  r.hour = 2;
  r.bossId = 'carousel';
  r.grid = [
    tile(1, 'moon', 6), tile(2, 'coin', 2), tile(3, 'knot', 9),
    tile(4, 'coin', 5), tile(5, 'knot', 3), tile(6, 'moon', 1),
    tile(7, 'moon', 5), tile(8, 'knot', 5), tile(9, 'coin', 4),
  ];
  return r;
}

describe('The Carousel', () => {
  it('turns each outer cell one step clockwise and keeps the center', () => {
    const g = Array.from({ length: 9 }, (_, i) => tile(i, 'coin', i + 1));
    const t = turnedGrid(g);
    expect(t[4]).toBe(g[4]);
    RING.forEach((c, i) => expect(t[RING[(i + 1) % 8]]).toBe(g[c]));
    // Top left goes to top middle, top right down the right side, bottom left up the left side.
    expect(t[1]).toBe(g[0]);
    expect(t[5]).toBe(g[2]);
    expect(t[0]).toBe(g[3]);
    // Empty cells ride too.
    const holes = g.map((x, i) => (i === 0 ? null : x));
    expect(turnedGrid(holes)[1]).toBeNull();
  });

  it('scores the Loom after the turn, and the line tags show it beforehand', () => {
    const r = carouselRun();
    expect(previewLines(r).find((p) => p.line.id === 'c0')!.pattern).toBe('triad');
    const before = r.grid.slice();
    const proj = projectTally(r);
    expect(r.grid).toEqual(before); // the projection only looks
    const res = scoreTally(r);
    expect(res.lines.find((l) => l.line.id === 'c0')?.pattern).toBe('triad');
    expect(res.total).toBe(proj.total);
    expect(r.grid).toEqual(turnedGrid(before)); // the real Tally leaves the tiles where they rode to
  });

  it('does nothing outside its round', () => {
    const r = carouselRun();
    r.hour = 0;
    const before = r.grid.slice();
    expect(previewLines(r).find((p) => p.line.id === 'c0')!.pattern).not.toBe('triad');
    scoreTally(r);
    expect(r.grid).toEqual(before);
  });

  it('stands where The Tide stood, and The Tide is retired but still known to old saves', () => {
    expect(BOSSES.some((b) => b.id === 'tide')).toBe(false);
    expect(BOSS_BY_ID.tide?.retired).toBe(true);
    expect(BOSS_BY_ID.carousel.targetMult).toBe(0.95);
    // Seeds that met The Tide now meet The Carousel: it took the Tide's place in the draw.
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) { const r = newRun(`C${i}`); seen.add(pickBoss(r)); }
    expect(seen.has('carousel')).toBe(true);
    expect(seen.has('tide')).toBe(false);
  });
});
