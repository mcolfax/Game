import { describe, it, expect } from 'vitest';
import { newRun, makeSpiritTile, makeTrinket } from '../src/game/run';
import { RECIPES, evolveAtDawn, halfHeld } from '../src/game/evolutions';
import { EVOLVED, SPIRITS, SPIRIT_BY_ID } from '../src/game/spirits';
import { TRINKET_BY_ID } from '../src/game/trinkets';
import { scoreTally } from '../src/game/scoring';
import { EVO_LINES } from '../src/ui/merchant-lines';
import { evaluateAchievements } from '../src/game/achievements';
import { defaultProfile } from '../src/game/profile';
import type { RunState, Tile } from '../src/game/types';

function withHalves(spirit: string, trinket: string, level = 3): { run: RunState; tile: Tile } {
  const run = newRun('EVO');
  run.trinkets = [makeTrinket(run, trinket, 'base')];
  const tile = makeSpiritTile(run, spirit);
  tile.spirit!.level = level;
  run.bag.push(tile);
  return { run, tile };
}

describe('Evolutions', () => {
  it('every recipe names a real Spirit, trinket and evolved Spirit, with a Wilbur hint', () => {
    for (const r of RECIPES) {
      expect(SPIRIT_BY_ID[r.spirit], r.spirit).toBeTruthy();
      expect(TRINKET_BY_ID[r.trinket], r.trinket).toBeTruthy();
      expect(EVOLVED.some((e) => e.id === r.into), r.into).toBe(true);
      expect(EVO_LINES[r.into]?.length).toBeGreaterThan(0);
      for (const l of EVO_LINES[r.into]) expect(l.length).toBeLessThanOrEqual(200);
    }
    expect(EVOLVED.length).toBe(RECIPES.length);
  });

  it('evolved Spirits are never offered: they are not in SPIRITS', () => {
    for (const e of EVOLVED) expect(SPIRITS.some((s) => s.id === e.id)).toBe(false);
  });

  it('a level 3 Spirit and its trinket fuse at dawn, freeing the trinket slot', () => {
    const { run, tile } = withHalves('ox_driver', 'snowball');
    tile.spirit!.n = 12;
    const done = evolveAtDawn(run);
    expect(done.map((d) => d.into)).toEqual(['avalanche_cart']);
    expect(tile.spirit).toEqual({ id: 'avalanche_cart', level: 3, n: 12 });
    expect(run.trinkets.length).toBe(0);
    expect(run.evolvedNow?.length).toBe(1);
    expect(run.stats.feats).toContain('evolve:avalanche_cart');
  });

  it('does not fuse below level 3, or without the trinket', () => {
    const a = withHalves('ox_driver', 'snowball', 2);
    expect(evolveAtDawn(a.run)).toEqual([]);
    expect(a.run.trinkets.length).toBe(1);
    const b = withHalves('ox_driver', 'jade_frog');
    expect(evolveAtDawn(b.run)).toEqual([]);
  });

  it('Wilbur hints at a recipe when exactly one half is held', () => {
    const { run } = withHalves('tea_auntie', 'jade_frog');
    run.bag = run.bag.filter((t) => !t.spirit || t.spirit.id === 'tea_auntie');
    expect(halfHeld(run)).toBe('tea_house');
  });

  it('Avalanche Cart doubles its Mult when a Collector is paid', () => {
    const { run, tile } = withHalves('ox_driver', 'snowball');
    tile.spirit!.n = 10;
    evolveAtDawn(run);
    run.hour = 2;
    SPIRIT_BY_ID.avalanche_cart.onHourEnd!(run, tile);
    expect(tile.spirit!.n).toBe(20);
    run.hour = 1;
    SPIRIT_BY_ID.avalanche_cart.onHourEnd!(run, tile);
    expect(tile.spirit!.n).toBe(20);
  });

  it('Lantern Festival makes the centre tile score three more times', () => {
    const run = newRun('EVL');
    run.trinkets = []; run.hand = [];
    const mk = (id: number, rank: number): Tile => ({ id, suit: 'coin', rank, enh: 'none', edition: 'base' });
    const fest = makeSpiritTile(run, 'lady_lanterns');
    fest.spirit = { id: 'lantern_festival', level: 3, n: 0 };
    run.grid = [fest, null, null, null, mk(905, 5), null, null, null, null];
    run.grid[3] = mk(904, 5); run.grid[5] = mk(906, 5);
    const res = scoreTally(run);
    const centre = res.events.filter((e) => e.cell === 4 && e.tone === 'chips').length;
    const side = res.events.filter((e) => e.cell === 3 && e.tone === 'chips').length;
    expect(centre).toBeGreaterThan(side);
  });

  it('evolving earns Fused at Dawn, once', () => {
    const p = defaultProfile();
    const { run } = withHalves('ox_driver', 'snowball');
    expect(evaluateAchievements({ p, run }).map((a) => a.id)).not.toContain('ACH_EVOLVE');
    evolveAtDawn(run);
    expect(evaluateAchievements({ p, run }).map((a) => a.id)).toContain('ACH_EVOLVE');
    expect(evaluateAchievements({ p, run }).map((a) => a.id)).not.toContain('ACH_EVOLVE');
  });
});
