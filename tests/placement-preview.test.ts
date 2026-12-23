// The placement preview (projectPlacement) says what the Tally really pays once the picked tile is placed: the tile leaves
// the hand, so whatever it did from there stops, and its "when placed" effects happen.
import { describe, expect, it } from 'vitest';
import { copyRun, handFace, landingCell, makeSpiritTile, makeTrinket, newRun, openCells, place } from '../src/game/run';
import { projectPlacement, projectTally, scoreTally } from '../src/game/scoring';
import { BOSSES } from '../src/game/bosses';
import { SPIRITS, SPIRIT_BY_ID } from '../src/game/spirits';
import { TRINKETS } from '../src/game/trinkets';
import { PATTERN_ORDER } from '../src/game/patterns';
import { chance, int, makeRng, pick } from '../src/game/rng';
import type { RunState, Tile } from '../src/game/types';

const plain = (id: number, over: Partial<Tile> = {}): Tile => ({ id, suit: 'moon', rank: 5, enh: 'none', edition: 'base', ...over });
const countsHeld = (t: Tile) => t.enh === 'iron' || !!(t.spirit && SPIRIT_BY_ID[t.spirit.id].onHeld);
const HELD = SPIRITS.filter((s) => s.onHeld).map((s) => s.id);

/** A round with two of a Triad's three tiles down, and this hand. */
function round(hand: Tile[], boss: string | null = null): RunState {
  const r = newRun('PLACED');
  Object.assign(r, { phase: 'play', hour: boss ? 2 : 0, trinkets: [], hand, discard: [], ...(boss ? { bossId: boss } : {}) });
  r.wager = undefined;
  r.grid = [plain(901), plain(902, { suit: 'coin' }), null, null, null, null, null, null, null];
  r.drawPile = Array.from({ length: 12 }, (_, i) => plain(800 + i, { rank: 1 + (i % 9) }));
  r.bag = [...r.hand, ...r.drawPile, ...(r.grid.filter(Boolean) as Tile[])];
  return r;
}
/** What really happens: the tile is placed and the Loom Tallied. */
function played(run: RunState, i: number, cell: number) {
  const r = copyRun(run);
  expect(place(r, i, cell)).toBe(true);
  const drawn = r.hand.filter((t) => !run.hand.some((h) => h.id === t.id));
  return { drawn, res: scoreTally(copyRun(r)), run: r };
}
const said = (r: { total: number; chips: number; mult: number; gold: number } | null) => r && [r.total, r.chips, r.mult, r.gold];

describe('the preview of a placement', () => {
  it('stops counting a placed Iron tile as held, and goes on counting one that stays', () => {
    const r = round([plain(1, { suit: 'knot', enh: 'iron' }), plain(2), plain(3), plain(4), plain(5)]);
    const p = projectPlacement(r, 0, 2)!;
    expect(p.events.some((e) => e.fx === 'iron')).toBe(false);
    expect(said(p)).toEqual(said(played(r, 0, 2).res));
    r.hand[1].enh = 'iron';
    expect(projectPlacement(r, 0, 2)!.mult).toBeCloseTo(p.mult * 1.5, 1);
    expect(said(projectPlacement(r, 0, 2))).toEqual(said(played(r, 0, 2).res));
  });

  it.each(HELD)('stops counting a placed Spirit as held (%s)', (id) => {
    for (const level of [1, 2, 3]) {
      const r = round([plain(2), plain(3), plain(4), plain(5)]);
      const sp = makeSpiritTile(r, id, 'base', level);
      r.hand.unshift(sp); r.bag.push(sp);
      const p = projectPlacement(r, 0, 2)!;
      expect(p.events.filter((e) => e.handTileId === sp.id)).toEqual([]);
      expect(said(p)).toEqual(said(played(r, 0, 2).res));
    }
  });

  it('is the real Tally over random hands, Looms, Spirits, trinkets and Collectors, and leaves the run alone', () => {
    const rng = makeRng(20261223);
    const enhs = ['none', 'none', 'none', 'iron', 'iron', 'inked', 'ember', 'glass', 'gilded', 'rooted', 'lucky'] as const;
    const eds = ['base', 'base', 'base', 'gilt', 'lacquer', 'moonlit', 'eclipse'] as const;
    const seals = [undefined, undefined, undefined, 'vermilion', 'gold', 'jade', 'indigo'] as const;
    const bosses = new Set<string>(), held = new Set<string>(), placedSpirits = new Set<string>();
    let exact = 0, blanked = 0, iron = 0;
    for (let k = 0; k < 6000; k++) {
      const r = newRun(`PP${k % 40}`);
      r.wager = undefined;
      const boss = chance(rng, 0.7) ? pick(rng, BOSSES) : null;
      Object.assign(r, { phase: 'play', night: 1 + int(rng, 8), hour: 0, gold: int(rng, 30), score: 0, talliesLeft: 1 + int(rng, 3), tallied: int(rng, 3) });
      if (boss?.reckoning) { r.reckoning = true; r.hour = ['reck_principal', 'reck_interest', 'reck_penalty'].indexOf(boss.id); r.bossId = boss.id; }
      else if (boss) { r.hour = 2; r.bossId = boss.id; }
      if (boss?.restLines && chance(rng, 0.5)) r.restLines = ['r0', 'c0', 'd0'];
      if (boss?.repeatsHalve) r.played = { pair: int(rng, 3), triad: int(rng, 3) } as RunState['played'];
      for (const p of PATTERN_ORDER) r.levels[p] = 1 + int(rng, 4);
      const some = (): Tile => {
        if (chance(rng, 0.3)) {
          const t = makeSpiritTile(r, chance(rng, 0.4) ? pick(rng, HELD) : pick(rng, SPIRITS).id, pick(rng, eds), 1 + int(rng, 3));
          t.seal = pick(rng, seals); t.spirit!.n = int(rng, 6);
          return t;
        }
        // (few suits and numbers, so that most Looms make patterns)
        if (chance(rng, 0.05)) return plain(r.nextId++, { suit: 'omen', rank: 0 });
        return plain(r.nextId++, { suit: pick(rng, ['moon', 'moon', 'coin', 'knot'] as const), rank: 4 + int(rng, 3), enh: pick(rng, enhs), edition: pick(rng, eds), seal: pick(rng, seals) });
      };
      r.trinkets = Array.from({ length: int(rng, 6) }, () => { const t = makeTrinket(r, pick(rng, TRINKETS).id, pick(rng, eds)); t.n = int(rng, 5); return t; });
      r.hand = Array.from({ length: 1 + int(rng, 6) }, some);
      r.drawPile = Array.from({ length: pick(rng, [0, 1, 6, 15]) }, some);
      r.discard = Array.from({ length: int(rng, 5) }, some);
      r.grid = Array(9).fill(null);
      for (const c of openCells(r)) if (chance(rng, 0.65)) r.grid[c] = some();
      r.bag = [...r.hand, ...r.drawPile, ...r.discard, ...(r.grid.filter(Boolean) as Tile[])];
      const open = openCells(r);
      if (!open.length) continue;
      const i = int(rng, r.hand.length), t = r.hand[i];
      if (handFace(r, t) !== t) continue; // (the Masked Guest's false faces lie on purpose: below)
      const cell = pick(rng, [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((c) => open.includes(landingCell(r, c))));

      const before = JSON.stringify(r);
      const p = projectPlacement(r, i, cell);
      expect(JSON.stringify(r)).toBe(before);
      const real = played(r, i, cell);
      const what = `case ${k}: ${boss?.id ?? 'no Collector'}, ${t.spirit?.id ?? t.enh} to ${cell}, trinkets ${r.trinkets.map((x) => x.id)}`;
      if (real.drawn.some(countsHeld)) {
        // The new tile adds something from the hand. The preview must not say so: it is the Tally had a plain tile come.
        real.run.hand = real.run.hand.map((h) => (real.drawn.includes(h) ? plain(h.id) : h));
        expect(said(p), what).toEqual(said(scoreTally(real.run)));
        blanked++;
        continue;
      }
      expect(said(p), what).toEqual(said(real.res));
      exact++;
      if (boss) bosses.add(boss.id);
      if (t.enh === 'iron' && p!.lines.length) iron++;
      if (t.spirit) (SPIRIT_BY_ID[t.spirit.id].onHeld ? held : placedSpirits).add(t.spirit.id);
    }
    // Enough of everything was seen.
    expect(exact).toBeGreaterThan(2000);
    expect(blanked).toBeGreaterThan(500);
    expect(iron).toBeGreaterThan(100);
    expect([...bosses].sort()).toEqual(BOSSES.map((b) => b.id).sort());
    expect([...held].sort()).toEqual([...HELD].sort());
    expect(placedSpirits.size).toBeGreaterThan(40);
  });

  it('does not give away the tile drawn next', () => {
    const next = (over: Partial<Tile>) => {
      const r = round([plain(1, { suit: 'knot' }), plain(2), plain(3), plain(4), plain(5)]);
      Object.assign(r.drawPile[r.drawPile.length - 1], over);
      return said(projectPlacement(r, 0, 2));
    };
    expect(next({ enh: 'iron' })).toEqual(next({}));
    expect(next({ spirit: { id: HELD[0], level: 1, n: 0 } })).toEqual(next({}));
  });

  it('keeps a masked Spirit\'s false face: it previews as a plain tile leaving the hand', () => {
    for (const id of HELD) {
      const r = round([plain(2), plain(3), plain(4), plain(5)], 'masked_guest');
      const sp = makeSpiritTile(r, id);
      r.hand.unshift(sp); r.bag.push(sp);
      // Beside a plain tile with the same face, where the Spirit it could have been stays in the hand.
      const twin = copyRun(r);
      twin.hand[1] = { ...handFace(r, sp), id: 2 };
      expect(said(projectPlacement(r, 0, 2)), id).toEqual(said(projectPlacement(twin, 1, 2)));
    }
  });

  it('does not count on a wager Glim has yet to offer', () => {
    const r = round([plain(1, { suit: 'knot' }), plain(2), plain(3), plain(4), plain(5)]);
    r.grid = [plain(901), plain(902, { suit: 'coin' }), null, plain(903), plain(904), plain(905), plain(906), plain(907), null];
    r.trinkets = [makeTrinket(r, 'hand_warmer')];
    const without = said(projectPlacement(r, 0, 2));
    r.wager = { cur: { id: 'callYourShot', night: r.night, hour: r.hour, state: 'waiting' } as never, tithe: {} };
    expect(said(projectPlacement(r, 0, 2))).toEqual(without);
    expect(r.wager.cur!.state).toBe('waiting');
  });

  it('is null where the tile cannot go', () => {
    const r = round([plain(1)]);
    expect(projectPlacement(r, 0, 0)).toBeNull();
    expect(projectPlacement(r, 3, 2)).toBeNull();
    expect(projectTally(r).lines).toEqual([]);
  });
});
