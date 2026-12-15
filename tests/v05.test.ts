import { describe, it, expect } from 'vitest';
import { newRun, place, burn, buy, useFortune, checkFortune, sellFortune, pickPack, checkPick, closePack, fortuneSlots, handSize, makeTrinket, makeSpiritTile, applyTally, interestCap } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import { FORTUNES } from '../src/game/fortunes';
import { SPIRITS } from '../src/game/spirits';
import { BOSSES } from '../src/game/bosses';
import type { RunState, Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number, extra: Partial<Tile> = {}): Tile => ({ id, suit, rank, enh: 'none', edition: 'base', ...extra });

/** A Loom of three Triads (columns) with rows as Prisms. */
function loom(run: RunState, mid?: Partial<Tile>) {
  run.grid = [
    tile(901, 'coin', 2), tile(902, 'coin', 5), tile(903, 'coin', 8),
    tile(904, 'moon', 2), tile(905, 'moon', 5, mid), tile(906, 'moon', 8),
    tile(907, 'knot', 2), tile(908, 'knot', 5), tile(909, 'knot', 8),
  ];
}

function playRun(seed = 'V05'): RunState {
  const run = newRun(seed);
  run.trinkets = [];
  return run;
}

describe('seals', () => {
  it('vermilion seal makes a tile score one extra time', () => {
    const a = playRun();
    loom(a);
    const b = playRun();
    loom(b, { seal: 'vermilion' });
    const ra = scoreTally(a);
    const rb = scoreTally(b);
    // The center tile is on 4 lines, so it scores 4 extra times (+5 chips each).
    expect(rb.chips - ra.chips).toBe(4 * 5);
  });

  it('gold seal pays $2 once per Tally', () => {
    const run = playRun();
    loom(run, { seal: 'gold' });
    expect(scoreTally(run).gold).toBe(2);
  });

  it('indigo seal adds hand size when placed', () => {
    const run = playRun();
    run.hand[0].seal = 'indigo';
    const before = handSize(run);
    place(run, 0, 0);
    expect(handSize(run)).toBe(before + 1);
    expect(run.hand.length).toBe(before + 1);
  });

  it('jade seal creates a Fortune when burned', () => {
    const run = playRun();
    run.hand[0].seal = 'jade';
    expect(run.fortunes.length).toBe(0);
    burn(run, [0]);
    expect(run.fortunes.length).toBe(1);
  });
});

describe('fortunes', () => {
  it('every fortune has a unique id', () => {
    expect(new Set(FORTUNES.map((f) => f.id)).size).toBe(FORTUNES.length);
  });

  it('brushes enhance selected hand tiles permanently', () => {
    const run = playRun();
    run.fortunes = ['ink_brush'];
    const ids = run.hand.filter((t) => !t.spirit && t.suit !== 'omen').slice(0, 2).map((t) => t.id);
    expect(useFortune(run, 0, ids)).toBeTruthy();
    for (const id of ids) expect(run.bag.find((t) => t.id === id)!.enh).toBe('inked');
    expect(run.fortunes.length).toBe(0);
    expect(run.stats.fortunesUsed).toBe(1);
  });

  it('target fortunes need the right number of tiles', () => {
    const run = playRun();
    run.fortunes = ['glass_bead'];
    expect(useFortune(run, 0, [])).toBe(false);
    expect(useFortune(run, 0, run.hand.slice(0, 2).map((t) => t.id))).toBe(false);
    expect(run.fortunes).toEqual(['glass_bead']);
  });

  it('play-only fortunes cannot be used in the market', () => {
    const run = playRun();
    run.fortunes = ['sand_glass'];
    run.phase = 'shop';
    expect(useFortune(run, 0)).toBe(false);
    run.phase = 'play';
    const t = run.talliesLeft;
    expect(useFortune(run, 0)).toBeTruthy();
    expect(run.talliesLeft).toBe(t + 1);
  });

  it('tea leaves uses its own slot for the new fortunes', () => {
    const run = playRun();
    run.fortunes = ['tea_leaves'];
    useFortune(run, 0);
    expect(run.fortunes.length).toBe(Math.min(2, fortuneSlots(run)));
  });

  it('pinch of ash removes tiles from the bag and refills the hand', () => {
    const run = playRun();
    run.fortunes = ['ash'];
    const before = run.bag.length;
    const size = run.hand.length;
    const id = run.hand.find((t) => !t.spirit)!.id;
    useFortune(run, 0, [id]);
    expect(run.bag.length).toBe(before - 1);
    expect(run.bag.some((t) => t.id === id)).toBe(false);
    expect(run.hand.length).toBe(size);
  });

  it('paper charm pays gold per fortune; cookie jar adds a slot', () => {
    const run = playRun();
    run.trinkets = [makeTrinket(run, 'paper_charm'), makeTrinket(run, 'cookie_jar')];
    expect(fortuneSlots(run)).toBe(3);
    run.fortunes = ['star_shower'];
    const g = run.gold;
    useFortune(run, 0);
    expect(run.gold).toBe(g + 2);
  });

  it('selling a fortune gives $1', () => {
    const run = playRun();
    run.fortunes = ['coin_toss'];
    const g = run.gold;
    expect(sellFortune(run, 0)).toBe(true);
    expect(run.gold).toBe(g + 1);
  });
});

describe('booster packs', () => {
  function shopWithPack(kind: 'fortune' | 'tile' | 'star' | 'spirit', big = false) {
    const run = playRun('PACKS');
    run.phase = 'shop';
    run.gold = 50;
    run.shop = [{ kind: 'pack', packKind: kind, big, cost: 4, sold: false }];
    expect(buy(run, 0)).toBe(true);
    return run;
  }

  it('opens with the right number of options and picks', () => {
    for (const k of ['fortune', 'tile', 'star', 'spirit'] as const) {
      const run = shopWithPack(k);
      expect(run.pack?.kind).toBe(k);
      expect(run.pack!.picks).toBe(1);
      const big = shopWithPack(k, true);
      expect(big.pack!.options.length).toBe(run.pack!.options.length + 2);
    }
  });

  it('fortune packs deal bag tiles and can use a fortune on them', () => {
    const run = shopWithPack('fortune');
    expect(run.pack!.dealt.length).toBe(5);
    run.pack!.options = [{ kind: 'fortune', fortuneId: 'gold_stamp' }, { kind: 'fortune', fortuneId: 'ink_brush' }];
    const target = run.pack!.dealt[0];
    expect(checkPick(run, 0, false, []).ok).toBe(false);
    expect(pickPack(run, 0, false, [target.id])).toBeTruthy();
    expect(run.bag.find((t) => t.id === target.id)!.seal).toBe('gold');
    expect(run.pack).toBeNull();
  });

  it('a fortune can be kept instead', () => {
    const run = shopWithPack('fortune');
    const id = run.pack!.options[0].fortuneId!;
    expect(pickPack(run, 0, true)).toBeTruthy();
    expect(run.fortunes).toEqual([id]);
  });

  it('tile and star packs add to the run; packs can be skipped', () => {
    const run = shopWithPack('tile', true);
    const n = run.bag.length;
    pickPack(run, 0);
    expect(run.bag.length).toBe(n + 1);
    expect(run.pack).not.toBeNull();
    closePack(run);
    expect(run.pack).toBeNull();
    const s = shopWithPack('star');
    const p = s.pack!.options[0].pattern!;
    const lv = s.levels[p];
    pickPack(s, 0);
    expect(s.levels[p]).toBe(lv + 1);
  });

  it('pack mule discounts packs', () => {
    const run = playRun();
    run.phase = 'shop';
    run.gold = 10;
    run.trinkets = [makeTrinket(run, 'pack_mule')];
    run.shop = [{ kind: 'pack', packKind: 'star', cost: 4, sold: false }];
    buy(run, 0);
    expect(run.gold).toBe(8);
  });
});

describe('new Collectors', () => {
  const withBoss = (id: string) => {
    const run = playRun();
    run.hour = 2;
    run.bossId = id;
    return run;
  };

  it('all Collectors have unique ids', () => {
    expect(new Set(BOSSES.map((b) => b.id)).size).toBe(BOSSES.length);
  });

  it('the Ink Thief ignores enhancements and seals', () => {
    const a = withBoss('ink_thief');
    loom(a);
    const b = withBoss('ink_thief');
    loom(b, { enh: 'inked', seal: 'vermilion', edition: 'gilt' });
    expect(scoreTally(b).total).toBe(scoreTally(a).total);
  });

  it('the Sleeper scores patterns at level 1', () => {
    const a = withBoss('sleeper');
    loom(a);
    const base = scoreTally(a).total;
    const b = withBoss('sleeper');
    loom(b);
    b.levels.triad = 5;
    expect(scoreTally(b).total).toBe(base);
  });

  it('the Hollow Monk silences spirits', () => {
    const a = withBoss('hollow_monk');
    loom(a);
    const base = scoreTally(a).total;
    const b = withBoss('hollow_monk');
    loom(b);
    const sp = makeSpiritTile(b, 'lantern_boy');
    b.grid[0] = { ...sp, suit: 'coin', rank: 2 };
    expect(scoreTally(b).total).toBe(base);
  });

  it('the Toll Keeper takes $2 for the first Tally', () => {
    const run = withBoss('toll_keeper');
    run.gold = 5;
    loom(run);
    applyTally(run, scoreTally(run));
    expect(run.gold).toBe(3);
  });
});

describe('new spirits', () => {
  it('all spirits have unique ids', () => {
    expect(new Set(SPIRITS.map((s) => s.id)).size).toBe(SPIRITS.length);
  });

  it('the Banker raises the interest cap and the Street Juggler adds hand size', () => {
    const run = playRun();
    const cap = interestCap(run);
    const hs = handSize(run);
    run.bag.push(makeSpiritTile(run, 'banker'), makeSpiritTile(run, 'juggler'));
    expect(interestCap(run)).toBe(cap + 3);
    expect(handSize(run)).toBe(hs + 1);
  });

  it('the Street Sweeper grows each Burn', () => {
    const run = playRun();
    const sw = makeSpiritTile(run, 'street_sweeper');
    run.bag.push(sw);
    burn(run, [0]);
    expect(sw.spirit!.n).toBe(1);
  });

  it('the Oracle grows with each Fortune used', () => {
    const run = playRun();
    const o = makeSpiritTile(run, 'oracle');
    run.bag.push(o);
    run.fortunes = ['star_shower'];
    useFortune(run, 0);
    expect(o.spirit!.n).toBe(2);
  });
});

describe('Tally and Burn maximums (for the spent sticks and flames)', () => {
  it('start each round at what you have, and grow when a Fortune adds one mid-round', () => {
    const run = playRun();
    expect(run.talliesMax).toBe(run.talliesLeft);
    expect(run.burnsMax).toBe(run.burnsLeft);
    const t = run.talliesMax!, b = run.burnsMax!;
    run.fortunes = ['sand_glass', 'kindling'];
    expect(useFortune(run, 0)).toBeTruthy();
    expect(useFortune(run, 0)).toBeTruthy();
    expect(run.talliesMax).toBe(t + 1);
    expect(run.burnsMax).toBe(b + 2);
    expect(run.talliesLeft).toBe(run.talliesMax);
  });
});

describe('fortune checks: no-op and replace', () => {
  const held = (id: string, ...tiles: Tile[]) => {
    const r = playRun('FC');
    r.phase = 'play';
    r.hand = tiles;
    r.fortunes = [id];
    return r;
  };
  const ids = (r: RunState) => r.hand.map((t) => t.id);

  it('enhancement: same blocked, other enhancement labelled Replace, plain Use', () => {
    const same = held('ink_brush', tile(1, 'coin', 3, { enh: 'inked' }));
    expect(checkFortune(same, 0, ids(same))).toEqual({ ok: false, label: 'Already Inked' });
    expect(useFortune(same, 0, ids(same))).toBe(false);
    const swap = held('ink_brush', tile(1, 'coin', 3, { enh: 'glass' }));
    expect(checkFortune(swap, 0, ids(swap))).toEqual({ ok: true, label: 'Replace Glass' });
    const fresh = held('ink_brush', tile(1, 'coin', 3));
    expect(checkFortune(fresh, 0, ids(fresh))).toEqual({ ok: true, label: 'Use' });
  });

  it('dye: tile already that suit blocked, otherwise Use', () => {
    const same = held('moon_dye', tile(1, 'moon', 3), tile(2, 'moon', 4));
    expect(checkFortune(same, 0, ids(same))).toEqual({ ok: false, label: 'Already a Moon' });
    const mixed = held('moon_dye', tile(1, 'moon', 3), tile(2, 'coin', 4));
    expect(checkFortune(mixed, 0, ids(mixed))).toEqual({ ok: true, label: 'Use' });
  });

  it('seal: same blocked, other seal labelled Replace, unsealed Use', () => {
    const same = held('gold_stamp', tile(1, 'coin', 3, { seal: 'gold' }));
    expect(checkFortune(same, 0, ids(same))).toEqual({ ok: false, label: 'Already has a Gold Seal' });
    const swap = held('gold_stamp', tile(1, 'coin', 3, { seal: 'vermilion' }));
    expect(checkFortune(swap, 0, ids(swap))).toEqual({ ok: true, label: 'Replace seal' });
    const fresh = held('gold_stamp', tile(1, 'coin', 3));
    expect(checkFortune(fresh, 0, ids(fresh))).toEqual({ ok: true, label: 'Use' });
  });
});
