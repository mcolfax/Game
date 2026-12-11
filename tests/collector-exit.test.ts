import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import {
  collectorExit, collectorSayPool, collectorMoodPool, collectorMood, collectorLine, collectorSaysFor, _forgetCollectorBags, COLLECTOR_EXIT,
  type CollectorMood,
} from '../src/ui/collector-lines';
import { BOSSES } from '../src/game/bosses';

// The tests run without a browser: a Map stands in for localStorage (the bags are saved there).
const store = new Map<string, string>();
beforeAll(() => {
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
});
beforeEach(() => { store.clear(); _forgetCollectorBags(); });

const ids = Object.keys(COLLECTOR_EXIT);
const moods: CollectorMood[] = ['close', 'crushed'];

describe('Collector exit lines', () => {
  it('gives every Collector distinct lines in every pool, none too long for the sheet, none shared', () => {
    const seen = new Set<string>();
    for (const id of ids) {
      const pools = [collectorSayPool(id), ...moods.map((m) => collectorMoodPool(id, m))];
      expect(pools[0].length, id).toBeGreaterThanOrEqual(11);
      for (const m of moods) expect(collectorMoodPool(id, m).length, `${id}:${m}`).toBeGreaterThanOrEqual(2);
      for (const pool of pools) {
        expect(new Set(pool).size, id).toBe(pool.length);
        for (const l of pool) {
          expect(l.length, `${l}: over two lines of the desktop sheet`).toBeLessThanOrEqual(90);
          expect(l).not.toMatch(/[{}<>&]/);
          expect(l, 'a line should not assume the player is a she or a he').not.toMatch(/\b(she|he|her|his)\b.*\b(done|won|paid)\b/i);
          expect(seen.has(l), l).toBe(false);
          seen.add(l);
        }
      }
    }
  });

  it('covers every Collector that can be sent home', () => {
    for (const b of BOSSES.filter((b) => !('reckoning' in b && b.reckoning))) {
      expect(collectorSayPool(b.id).length, b.id).toBeGreaterThanOrEqual(11);
      for (const m of moods) expect(collectorMoodPool(b.id, m).length, `${b.id}:${m}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('reads how the Collector was paid', () => {
    expect(collectorMood({ score: 2000, target: 1000, talliesLeft: 0 })).toBe('crushed');
    expect(collectorMood({ score: 1050, target: 1000, talliesLeft: 0 })).toBe('close');
    expect(collectorMood({ score: 1050, target: 1000, talliesLeft: 2 })).toBe('');
    expect(collectorMood({ score: 1999, target: 1000, talliesLeft: 1 })).toBe('');
  });

  it('plays every line in a pool once before any repeats, and never the same line twice in a row', () => {
    for (const id of ids) {
      const n = collectorSayPool(id).length;
      let prev = '';
      for (let round = 0; round < 2; round++) {
        const seen = new Set<string>();
        for (let i = 0; i < n; i++) {
          const line = collectorLine(id);
          expect(line, id).not.toBe(prev);
          seen.add(line);
          prev = line;
        }
        expect(seen.size, id).toBe(n);
      }
    }
  });

  it('often says how it was paid, and otherwise speaks from the general pool', () => {
    expect(collectorMoodPool('fog', 'close')).toContain(collectorLine('fog', 'close', () => 0));
    expect(collectorMoodPool('fog', 'crushed')).toContain(collectorLine('fog', 'crushed', () => 0));
    expect(collectorSayPool('fog')).toContain(collectorLine('fog', 'close', () => 0.9));
    expect(collectorSayPool('fog')).toContain(collectorLine('fog', '', () => 0));
    expect(collectorLine('nobody', 'close')).toBe('Paid. Go.');
  });

  it('keeps its bags across a relaunch, and drops a bag whose pool has changed size', () => {
    const first = Array.from({ length: 5 }, () => collectorLine('ox'));
    _forgetCollectorBags(); // a relaunch: the bags come back from storage
    const rest = Array.from({ length: collectorSayPool('ox').length - 5 }, () => collectorLine('ox'));
    expect(new Set([...first, ...rest]).size).toBe(collectorSayPool('ox').length);
    store.set('dttm.collectortalk', JSON.stringify({ ox: { rest: [99], last: 0 } }));
    _forgetCollectorBags();
    expect(collectorSayPool('ox')).toContain(collectorLine('ox'));
  });

  it('keeps the chosen line on the run for that night and Collector', () => {
    const r: Parameters<typeof collectorSaysFor>[0] = { night: 3, score: 1200, target: 1000, talliesLeft: 0 };
    const said = collectorSaysFor(r, 'fog', () => 0);
    expect(collectorMoodPool('fog', 'close')).toContain(said);
    expect(r.collectorSays).toEqual({ night: 3, id: 'fog', say: said });
    for (let i = 0; i < 5; i++) expect(collectorSaysFor(r, 'fog')).toBe(said);
    r.night = 4;
    expect(collectorSaysFor(r, 'tide')).not.toBe(said);
    expect(r.collectorSays?.id).toBe('tide');
  });

  it('keeps the lifted rule, and has a plain line for an unknown Collector', () => {
    expect(collectorExit('ox').lifted).toBe(COLLECTOR_EXIT.ox.lifted);
    expect(collectorExit('fog').say).toBe(COLLECTOR_EXIT.fog.say);
    expect(collectorExit('nobody').say).toBe('Paid. Go.');
  });
});
