import { describe, it, expect, beforeAll } from 'vitest';
import { newRun, makeSpiritTile, place, applyTally, relinkTiles } from '../src/game/run';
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
