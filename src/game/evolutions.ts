// Evolutions: a level 3 Spirit Tile and the right trinket, both held at dawn, fuse into one evolved Spirit
// (spirits.ts, EVOLVED). The trinket leaves the rack, which frees its slot; the tile keeps its number, suit, Edition
// and Seal and becomes the evolved Spirit at level 3. Recipes are not listed in the game: the Collection shows a
// silhouette once a player has owned both halves, and Wilbur drops hints.
import type { RunState } from './types';
import { SPIRIT_BY_ID } from './spirits';
import { TRINKET_BY_ID } from './trinkets';

export interface Recipe { spirit: string; trinket: string; into: string; hint: string }

export const RECIPES: Recipe[] = [
  { spirit: 'ox_driver', trinket: 'snowball', into: 'avalanche_cart', hint: 'a slow cart and something that only grows as it rolls' },
  { spirit: 'lady_lanterns', trinket: 'paper_lantern', into: 'lantern_festival', hint: 'the lady who lights the market, and one more lantern' },
  { spirit: 'ghost_gambler', trinket: 'stray_cat', into: 'lucky_ghost', hint: 'a ghost at the dice table, and a cat that will not move off them' },
  { spirit: 'dice_boy', trinket: 'loaded_die', into: 'high_roller', hint: 'a boy who rolls, and a die that cheats' },
  { spirit: 'moneylender', trinket: 'coin_purse', into: 'counting_house', hint: 'a moneylender, and a purse to keep it in' },
  { spirit: 'tea_auntie', trinket: 'teacup', into: 'tea_house', hint: 'Auntie, and a cup that pays for every Burn' },
];
export const RECIPE_BY_INTO: Record<string, Recipe> = Object.fromEntries(RECIPES.map((r) => [r.into, r]));

/** A recipe the player holds exactly one half of (what it becomes), for Wilbur to hint at; the first such, or undefined. */
export function halfHeld(run: RunState): string | undefined {
  for (const r of RECIPES) {
    const s = run.bag.some((t) => t.spirit?.id === r.spirit), t = run.trinkets.some((x) => x.id === r.trinket);
    if (s !== t) return r.into;
  }
  return undefined;
}

/** One fusion that happened at dawn, for the UI to play ("Slam and flash"). */
export interface Evolution { spirit: string; trinket: string; into: string; tileId: number }

/** At dawn: fuse every recipe whose halves are both held. Returns what fused (also queued on run.evolvedNow). */
export function evolveAtDawn(run: RunState): Evolution[] {
  const done: Evolution[] = [];
  for (const r of RECIPES) {
    const tile = run.bag.find((t) => t.spirit?.id === r.spirit && t.spirit.level >= 3);
    const ti = run.trinkets.findIndex((t) => t.id === r.trinket);
    if (!tile || ti < 0) continue;
    run.trinkets.splice(ti, 1);
    tile.spirit = { id: r.into, level: 3, n: r.into === 'avalanche_cart' ? tile.spirit!.n : 0 };
    done.push({ spirit: r.spirit, trinket: r.trinket, into: r.into, tileId: tile.id });
    run.log.push(`${SPIRIT_BY_ID[r.spirit].name} and ${TRINKET_BY_ID[r.trinket].name} evolved into ${SPIRIT_BY_ID[r.into].name}`);
    (run.stats.feats ??= []).push(`evolve:${r.into}`);
  }
  if (done.length) run.evolvedNow = [...(run.evolvedNow ?? []), ...done];
  return done;
}
