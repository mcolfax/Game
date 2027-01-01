import { describe, it, expect, beforeAll } from 'vitest';
import { newRun, makeSpiritTile, place, applyTally, relinkTiles, copyRun, collectReward, pickPack } from '../src/game/run';
import { scoreTally, projectTally } from '../src/game/scoring';
import { saveRun, loadRun, clearRun } from '../src/game/profile';
import { SPIRITS } from '../src/game/spirits';
import { TRINKETS } from '../src/game/trinkets';
import type { RunState, Tile } from '../src/game/types';

// The tests run without a browser: a Map stands in for localStorage.
beforeAll(() => {
  const m = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, String(v)),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
    key: (i: number) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
});

/** A round in play with an Ox-Cart Driver (gains Mult each time it scores) in hand, and the top row and more filled. */
function roundWithGrowingSpirit(): { run: RunState; ox: Tile } {
  const run = newRun({ seedText: 'SAVELOAD', satchelId: 'plain', debt: 1, locked: [] });
  const ox = makeSpiritTile(run, 'ox_driver', 'base');
  run.bag.push(ox);
  run.hand[0] = ox;
  for (const cell of [0, 1, 2, 3, 6]) place(run, 0, cell);
  return { run, ox };
}

function saveAndContinue(run: RunState): RunState {
  saveRun(run);
  const back = loadRun();
  expect(back).not.toBeNull();
  return back!;
}

describe('saving and continuing a run', () => {
  it('a Fortune used in a pack that was open when the run was saved still changes the bag', () => {
    const run = newRun({ seedText: 'SAVELOAD', satchelId: 'plain', debt: 1, locked: [] });
    const dealt = run.bag.slice(0, 2), ids = dealt.map((t) => t.id);
    run.phase = 'shop';
    run.pack = { kind: 'fortune', name: 'Fortune Pack', options: [{ kind: 'fortune', fortuneId: 'ink_brush' }], picks: 1, taken: [], dealt };
    const back = saveAndContinue(run);
    expect(pickPack(back, 0, false, ids)).not.toBe(false);
    expect(back.bag.filter((t) => ids.includes(t.id)).map((t) => t.enh)).toEqual(['inked', 'inked']);
  });

  it('keeps one object per tile across the bag, hand, Loom and piles', () => {
    const { run } = roundWithGrowingSpirit();
    const back = saveAndContinue(run);
    const bag = new Map(back.bag.map((t) => [t.id, t]));
    for (const t of [...back.hand, ...back.drawPile, ...back.discard, ...back.grid]) {
      if (t && bag.has(t.id)) expect(t).toBe(bag.get(t.id));
    }
  });

  it('hover previews leave a continued run exactly as it was', () => {
    const { run } = roundWithGrowingSpirit();
    const back = saveAndContinue(run);
    const before = JSON.stringify(back);
    for (let i = 0; i < 5; i++) projectTally(back);
    expect(JSON.stringify(back)).toBe(before);
  });

  it("a Spirit's growth in a continued round reaches the bag the next round is dealt from", () => {
    const live = roundWithGrowingSpirit();
    applyTally(live.run, scoreTally(live.run));
    const grownLive = live.ox.spirit!.n;
    expect(grownLive).toBeGreaterThan(0);

    const back = saveAndContinue(roundWithGrowingSpirit().run);
    applyTally(back, scoreTally(back));
    const ox = back.bag.find((t) => t.spirit?.id === 'ox_driver')!;
    expect(ox.spirit!.n).toBe(grownLive);
  });

  it('an older save whose copies already drifted takes the in-play copy during a round', () => {
    const { run } = roundWithGrowingSpirit();
    const copy = JSON.parse(JSON.stringify(run)) as RunState;
    const placed = copy.grid.find((t) => t?.spirit)!;
    placed.spirit!.n = 7; // grown on the Loom; the bag's copy still says 0
    relinkTiles(copy);
    expect(copy.bag.find((t) => t.id === placed.id)!.spirit!.n).toBe(7);
    expect(copy.grid.find((t) => t?.spirit)).toBe(copy.bag.find((t) => t.id === placed.id));
  });

  it('between rounds the bag wins (upgrades and sales happen there)', () => {
    const { run } = roundWithGrowingSpirit();
    run.phase = 'shop';
    const copy = JSON.parse(JSON.stringify(run)) as RunState;
    const bagOx = copy.bag.find((t) => t.spirit?.id === 'ox_driver')!;
    bagOx.spirit!.level = 2; // upgraded at the market after an earlier continue
    relinkTiles(copy);
    expect(copy.grid.find((t) => t?.spirit)!.spirit!.level).toBe(2);
  });
});

describe('storage writes', () => {
  it('skips a save that would write what is already stored, and never skips after a clear', () => {
    clearRun(); // (an earlier test saved this very run)
    const ls = globalThis.localStorage;
    let writes = 0;
    const set = ls.setItem;
    ls.setItem = (k: string, v: string) => { writes++; set(k, v); };
    try {
      const { run } = roundWithGrowingSpirit();
      saveRun(run);
      saveRun(run);
      saveRun(run);
      expect(writes).toBe(1);
      run.gold += 1;
      saveRun(run);
      expect(writes).toBe(2);
      expect(loadRun()!.gold).toBe(run.gold);
      clearRun();
      expect(loadRun()).toBeNull();
      saveRun(run); // same contents as before the clear: must be written again
      expect(writes).toBe(3);
      expect(loadRun()).not.toBeNull();
    } finally {
      ls.setItem = set;
    }
  });
});

describe('projectTally', () => {
  it('never changes the live run, with every Spirit and trinket in play', () => {
    // Every Spirit on the Loom or in hand at once (in batches of nine), with every trinket held: whatever a Tally
    // would grow, level or spend, the preview must leave alone.
    for (let k = 0; k < SPIRITS.length; k += 9) {
      const run = newRun({ seedText: `PROJ${k}`, satchelId: 'plain', debt: 1, locked: [] });
      run.trinkets = TRINKETS.slice(0, 12).map((t, i) => ({ id: t.id, uid: 1000 + i, n: 0, edition: 'base' }));
      const batch = SPIRITS.slice(k, k + 9).map((s) => makeSpiritTile(run, s.id, 'base'));
      run.bag.push(...batch);
      run.grid = batch.concat(Array(9).fill(null)).slice(0, 9);
      run.hand = SPIRITS.slice(k + 9, k + 13).map((s) => makeSpiritTile(run, s.id, 'base'));
      run.bag.push(...run.hand);
      const before = JSON.stringify(run);
      const a = projectTally(run);
      const b = projectTally(run);
      expect(JSON.stringify(run)).toBe(before);
      expect(b.total).toBe(a.total); // the same answer every time
    }
  });

  it('gives the same total as the real Tally', () => {
    const { run } = roundWithGrowingSpirit();
    const projected = projectTally(run).total;
    expect(scoreTally(run).total).toBe(projected);
  });
});

describe('copyRun (what a preview is scored on)', () => {
  /** Runs at several points: dealt, mid-round with Spirits and trinkets, after a Tally, in the market. */
  function samples(): RunState[] {
    const out: RunState[] = [];
    const fresh = newRun({ seedText: 'COPY1', satchelId: 'plain', debt: 3, locked: [] });
    out.push(fresh);
    const { run } = roundWithGrowingSpirit();
    run.trinkets = TRINKETS.slice(0, 5).map((t, i) => ({ id: t.id, uid: 2000 + i, n: i, edition: 'base' }));
    out.push(structuredClone(run));
    applyTally(run, scoreTally(run));
    out.push(structuredClone(run));
    for (let i = 0; i < 4 && run.phase === 'play'; i++) { while (run.grid.some((c) => c === null) && run.hand.length) place(run, 0, run.grid.indexOf(null)); applyTally(run, scoreTally(run)); }
    if (run.phase === 'reward') collectReward(run);
    out.push(run);
    return out;
  }

  it('is the same as structuredClone, keeps shared tiles shared, and shares nothing with the run', () => {
    for (const run of samples()) {
      const copy = copyRun(run);
      expect(copy).toStrictEqual(structuredClone(run));
      // one tile per tile, as in the run
      const bagIds = new Map(copy.bag.map((t) => [t.id, t]));
      for (const t of [...copy.hand, ...copy.drawPile, ...copy.discard, ...copy.grid]) if (t && bagIds.has(t.id)) expect(t).toBe(bagIds.get(t.id));
      // nothing reachable from the copy is an object of the run's
      const theirs = new Set<object>();
      const walk = (v: unknown, into: Set<object>) => { if (v && typeof v === 'object' && !into.has(v)) { into.add(v); Object.values(v).forEach((x) => walk(x, into)); } };
      walk(run, theirs);
      const mine = new Set<object>();
      walk(copy, mine);
      expect([...mine].filter((o) => theirs.has(o))).toEqual([]);
    }
  });

  it('copies anything that is not plain data the way structuredClone does', () => {
    const run = newRun({ seedText: 'COPY2', satchelId: 'plain', debt: 1, locked: [] });
    const odd = run as unknown as Record<string, unknown>;
    odd.when = new Date(5);
    odd.seen = new Set([1, 2]);
    const copy = copyRun(run) as unknown as Record<string, unknown>;
    expect(copy.when).toEqual(new Date(5));
    expect(copy.when).not.toBe(odd.when);
    expect(copy.seen).toEqual(new Set([1, 2]));
    expect(copy.seen).not.toBe(odd.seen);
  });
});
