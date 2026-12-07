import { describe, it, expect } from 'vitest';
import { collectorExit, collectorSayPool, COLLECTOR_EXIT } from '../src/ui/collector-lines';
import { BOSSES } from '../src/game/bosses';

describe('Collector exit lines', () => {
  it('gives every Collector a pool of distinct lines, none too long for the sheet', () => {
    const seen = new Set<string>();
    for (const id of Object.keys(COLLECTOR_EXIT)) {
      const pool = collectorSayPool(id);
      expect(pool.length, id).toBeGreaterThanOrEqual(8);
      expect(new Set(pool).size, id).toBe(pool.length);
      for (const l of pool) { expect(l.length, l).toBeLessThanOrEqual(140); expect(l).not.toMatch(/[{}]/); expect(seen.has(l), l).toBe(false); seen.add(l); }
    }
  });

  it('covers every Collector that can be sent home', () => {
    for (const b of BOSSES.filter((b) => !('reckoning' in b && b.reckoning))) expect(collectorSayPool(b.id).length, b.id).toBeGreaterThanOrEqual(8);
  });

  it('is stable for a run and night, and varies across them', () => {
    expect(collectorExit('fog', 'ABC|3').say).toBe(collectorExit('fog', 'ABC|3').say);
    const says = new Set<string>();
    for (let n = 0; n < 60; n++) says.add(collectorExit('fog', `SEED${n}|2`).say);
    expect(says.size).toBeGreaterThan(3);
    expect(collectorExit('fog').say).toBe(COLLECTOR_EXIT.fog.say);
  });

  it('keeps the lifted rule whatever line is said', () => {
    expect(collectorExit('ox', 'X|1').lifted).toBe(COLLECTOR_EXIT.ox.lifted);
    expect(collectorExit('nobody', 'X|1').say).toBe('Paid. Go.');
  });
});
