// One shuffle-bag store, shared by every talk module (merchant, collector, Glim, Moon, reckoning). Every line in a pool
// plays once before any repeats, a new bag never opens on the line played last, and the bags are saved to localStorage
// under the module's own key, so a relaunch does not bring the same lines back.

export type Bag = { rest: number[]; last: number };

export interface BagStore {
  /**
   * Deal the index of the next line from a pool of `size` lines, and save the bags. With `ok`, only lines it accepts are
   * dealt (see dialogue-gates.ts): a new bag holds just the eligible lines, so every eligible line plays once before
   * any repeats, and a line that has become ineligible since the bag was shuffled is dropped from it when it comes up.
   * If no line is eligible the pool is dealt whole rather than left silent.
   */
  deal(key: string, size: number, rnd: () => number, ok?: (i: number) => boolean): number;
  /** Test hook: forget the in-memory bags so they are reloaded from storage. */
  forget(): void;
}

/**
 * @param storageKey localStorage key the bags are saved under.
 * @param sizeOf     how many lines the pool for a bag key has now (0 or undefined if there is no such pool); a saved
 *                   bag that no longer fits its pool (lines were added or removed) is ignored.
 * @param distinct   also reject a saved bag whose `rest` repeats an index.
 */
export function createBagStore(storageKey: string, sizeOf: (key: string) => number | undefined, distinct = false): BagStore {
  let bags: Record<string, Bag> | null = null;

  function load(): Record<string, Bag> {
    if (bags) return bags;
    bags = {};
    try {
      const raw = JSON.parse(localStorage.getItem(storageKey) ?? '{}') as Record<string, Bag>;
      for (const [key, b] of Object.entries(raw)) {
        const size = sizeOf(key);
        if (size && Array.isArray(b?.rest) && b.rest.every((i) => Number.isInteger(i) && i >= 0 && i < size)
          && (!distinct || new Set(b.rest).size === b.rest.length)
          && Number.isInteger(b.last) && b.last < size) bags[key] = { rest: [...b.rest], last: b.last };
      }
    } catch { /* no storage, or nothing saved */ }
    return bags;
  }

  return {
    deal(key, size, rnd, ok) {
      const all = load();
      const bag = all[key] ?? (all[key] = { rest: [], last: -1 });
      // Eligibility is decided once per call: if nothing in the pool fits, ignore `ok` altogether (so the bag is neither
      // drained nor filtered) and deal the whole pool, each line once.
      if (ok && !Array.from({ length: size }, (_, i) => i).some(ok)) ok = undefined;
      if (ok) while (bag.rest.length && !ok(bag.rest[bag.rest.length - 1])) bag.rest.pop();
      if (!bag.rest.length) {
        let order = Array.from({ length: size }, (_, i) => i);
        if (ok) order = order.filter(ok);
        for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
        const n = order.length;
        if (n > 1 && order[n - 1] === bag.last) [order[n - 1], order[0]] = [order[0], order[n - 1]]; // pop() takes from the end
        bag.rest = order;
      }
      bag.last = bag.rest.pop()!;
      try { localStorage.setItem(storageKey, JSON.stringify(all)); } catch { /* ignore */ }
      return bag.last;
    },
    forget() { bags = null; },
  };
}
