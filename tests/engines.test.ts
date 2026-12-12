import { describe, it, expect } from 'vitest';
import { newRun, makeTrinket, sell, sellPrice, applyTally, collectReward, eraseTile } from '../src/game/run';
import { scoreTally, projectTally } from '../src/game/scoring';
import { MOONCAKE_CHIPS, MOONCAKE_BITE, TRINKET_BY_ID } from '../src/game/trinkets';
import type { RunState, Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number, extra: Partial<Tile> = {}): Tile => ({ id, suit, rank, enh: 'none', edition: 'base', ...extra });

/** Rows are Prisms, columns are Triads, diagonals are Prisms. */
function loom(run: RunState) {
  run.grid = [
    tile(901, 'coin', 2), tile(902, 'coin', 5), tile(903, 'coin', 8),
    tile(904, 'moon', 2), tile(905, 'moon', 5), tile(906, 'moon', 8),
    tile(907, 'knot', 2), tile(908, 'knot', 5), tile(909, 'knot', 8),
  ];
}

function rack(...ids: string[]): RunState {
  const run = newRun('ENG');
  run.trinkets = ids.map((id) => makeTrinket(run, id));
  loom(run);
  return run;
}

const base = () => scoreTally(rack());

describe('engines that compound', () => {
  it('start at ×1 and say so on the rack', () => {
    for (const id of ['shard_lamp', 'pocket_watch', 'dawn_register', 'ash_urn']) {
      const run = rack(id);
      expect(TRINKET_BY_ID[id].badge!(run.trinkets[0], run)).toBe('×1');
      expect(scoreTally(run).mult).toBeCloseTo(base().mult);
    }
  });

  it('Shard Lamp grows by ×0.2 for every Glass tile that shatters, for good', () => {
    const run = rack('shard_lamp');
    run.trinkets[0].n = 0;
    // Force shattering: every scored Glass tile breaks (glassBreak via a seeded RNG is too fiddly; call the hook path).
    run.grid[0] = tile(950, 'coin', 2, { enh: 'glass' });
    run.bag.push(run.grid[0]!);
    const res = scoreTally(run);
    res.shattered = [950];
    applyTally(run, res);
    expect(run.trinkets[0].n).toBe(1);
    expect(run.bag.some((t) => t.id === 950)).toBe(false);
    loom(run);
    const b = base();
    expect(scoreTally(run).mult).toBeCloseTo(b.mult * 1.2, 1);
  });

  it('Pocket Watch grows on every sale and winds back at the tithe', () => {
    const run = rack('pocket_watch', 'abacus', 'rice_bowl');
    run.phase = 'shop';
    sell(run, run.trinkets[1].uid);
    sell(run, run.trinkets[1].uid);
    expect(run.trinkets[0].n).toBe(2);
    expect(TRINKET_BY_ID.pocket_watch.badge!(run.trinkets[0], run)).toBe('×1.5');
    // Dawn: the tithe is paid and the Night ends.
    run.phase = 'reward'; run.hour = 2; run.gold = 999;
    run.reward = { lines: [], total: 0, tithe: 1 };
    collectReward(run);
    expect(run.trinkets[0].n).toBe(0);
  });

  it('Dawn Register grows when a Collector is paid with the first Tally, and only then', () => {
    const run = rack('dawn_register');
    run.hour = 2; run.target = 1; run.roundFresh = true;
    applyTally(run, scoreTally(run));
    expect(run.trinkets[0].n).toBe(1);
    const late = rack('dawn_register');
    late.hour = 2; late.target = 1; late.roundFresh = false;
    applyTally(late, scoreTally(late));
    expect(late.trinkets[0].n).toBe(0);
  });

  it('Ash Urn counts tiles erased from the bag', () => {
    const run = rack('ash_urn');
    run.phase = 'shop'; run.gold = 50;
    const victim = run.bag.find((t) => !t.spirit)!;
    expect(eraseTile(run, victim.id)).toBe(true);
    expect(run.trinkets[0].n).toBe(1);
  });
});

describe('trinkets that act', () => {
  it('Rubbing Paper scores as the trinket to its right', () => {
    const one = scoreTally(rack('abacus'));
    const two = scoreTally(rack('rubbing_paper', 'abacus'));
    const b = base();
    expect(two.mult - b.mult).toBe(2 * (one.mult - b.mult));
    // Nothing to its right: nothing at all.
    expect(scoreTally(rack('abacus', 'rubbing_paper')).mult).toBe(one.mult);
  });

  it('Rubbing Paper copies through another Paper, and never grows the copy twice', () => {
    const run = rack('rubbing_paper', 'rubbing_paper', 'snowball');
    run.trinkets[2].n = 4;
    const res = scoreTally(run);
    expect(res.mult - base().mult).toBe(3 * 5);
    expect(run.trinkets[2].n).toBe(5);
    expect(run.trinkets[0].n).toBe(0);
    // The Paper's beats are its own, for the rack to animate.
    expect(res.events.some((e) => e.trinketUid === run.trinkets[0].uid && e.tone === 'mult')).toBe(true);
  });

  it('Hungry Ghost eats its right neighbour at Dawn for twice its sell price', () => {
    const run = rack('hungry_ghost', 'abacus', 'rice_bowl');
    const price = sellPrice(run.trinkets[1]);
    run.phase = 'reward'; run.hour = 2; run.gold = 999;
    run.reward = { lines: [], total: 0, tithe: 1 };
    collectReward(run);
    expect(run.trinkets.map((t) => t.id)).toEqual(['hungry_ghost', 'rice_bowl']);
    expect(run.trinkets[0].n).toBe(2 * price);
    expect(run.eaten?.id).toBe('abacus');
    loom(run);
    const withGhost = scoreTally({ ...run, trinkets: [run.trinkets[0]] } as RunState);
    expect(withGhost.mult - base().mult).toBe(2 * price);
  });

  it('Sealed Bond is worth $3 more each Night', () => {
    const run = rack('sealed_bond');
    const p0 = sellPrice(run.trinkets[0]);
    run.phase = 'reward'; run.hour = 2; run.gold = 999;
    run.reward = { lines: [], total: 0, tithe: 1 };
    collectReward(run);
    expect(sellPrice(run.trinkets[0])).toBe(p0 + 3);
  });

  it('Mooncake shrinks every Tally and leaves the rack when eaten', () => {
    const run = rack('mooncake');
    run.target = 1e12;
    run.talliesLeft = 99;
    const bites = MOONCAKE_CHIPS / MOONCAKE_BITE;
    for (let i = 0; i < bites; i++) {
      loom(run);
      const b = base();
      const res = scoreTally(run);
      expect(res.chips - b.chips).toBe(MOONCAKE_CHIPS - MOONCAKE_BITE * i);
      // (projectTally scores a copy: it must not bite)
      projectTally(run);
      applyTally(run, res);
      if (run.phase !== 'play') break;
    }
    expect(run.trinkets.some((t) => t.id === 'mooncake')).toBe(false);
  });
});
