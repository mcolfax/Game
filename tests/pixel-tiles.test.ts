import { describe, expect, it } from 'vitest';
import { buildTile, buildRing, inSil, specKey, TH, TW } from '../src/ui/pixel-tiles';

describe('pixel tiles', () => {
  it('draws 28 x 30 sprites with cut corners and an outline', () => {
    const p = buildTile({ suit: 'coin', rank: 5 });
    expect([p.w, p.h]).toEqual([TW, TH]);
    expect(p.opaque(0, 0)).toBe(false);
    expect(p.opaque(TW - 1, TH - 1)).toBe(false);
    expect(p.get(14, 0)).toBe('#1a1530');
    expect(p.get(14, 12)).not.toBeNull();
  });
  it('is deterministic and varies by suit, rank and enhancement', () => {
    const a = buildTile({ suit: 'moon', rank: 3 }), b = buildTile({ suit: 'moon', rank: 3 });
    expect(Array.from(a.d)).toEqual(Array.from(b.d));
    const same = (x: ReturnType<typeof buildTile>, y: ReturnType<typeof buildTile>) => Array.from(x.d).join() === Array.from(y.d).join();
    expect(same(a, buildTile({ suit: 'moon', rank: 4 }))).toBe(false);
    expect(same(a, buildTile({ suit: 'knot', rank: 3 }))).toBe(false);
    for (const enh of ['gilded', 'inked', 'ember', 'glass'] as const) expect(same(a, buildTile({ suit: 'moon', rank: 3, enh }))).toBe(false);
  });
  it('draws hidden, omen and spirit tiles', () => {
    for (const s of [{ suit: 'knot', rank: 2, hidden: true }, { suit: 'omen', rank: 0 }, { suit: 'coin', rank: 7, spirit: true }] as const) {
      const p = buildTile(s);
      expect(p.opaque(14, 15)).toBe(true);
    }
  });
  it('hides the suit but not the number (the Fog)', () => {
    const same = (x: ReturnType<typeof buildTile>, y: ReturnType<typeof buildTile>) => Array.from(x.d).join() === Array.from(y.d).join();
    // Different suits, same number: identical, so nothing gives the suit away...
    expect(same(buildTile({ suit: 'coin', rank: 6, hidden: true }), buildTile({ suit: 'knot', rank: 6, hidden: true }))).toBe(true);
    expect(same(buildTile({ suit: 'coin', rank: 6, hidden: true, spirit: true }), buildTile({ suit: 'moon', rank: 6, hidden: true, spirit: true }))).toBe(true);
    // ...but a different number shows, and a hidden tile is not the plain tile.
    expect(same(buildTile({ suit: 'coin', rank: 6, hidden: true }), buildTile({ suit: 'coin', rank: 7, hidden: true }))).toBe(false);
    expect(same(buildTile({ suit: 'coin', rank: 6, hidden: true }), buildTile({ suit: 'coin', rank: 6 }))).toBe(false);
  });
  it('keys the cache by what changes the picture', () => {
    expect(specKey({ suit: 'coin', rank: 5 })).toBe(specKey({ suit: 'coin', rank: 5, enh: 'none' }));
    // (a hidden suit still shows its number, so the number is part of the picture)
    expect(specKey({ suit: 'coin', rank: 5, hidden: true })).not.toBe(specKey({ suit: 'coin', rank: 9, hidden: true }));
    expect(specKey({ suit: 'coin', rank: 5, hidden: true })).not.toBe(specKey({ suit: 'coin', rank: 5 }));
    expect(specKey({ suit: 'coin', rank: 5, enh: 'ember' })).not.toBe(specKey({ suit: 'coin', rank: 5 }));
  });
  it('ring pixels stay inside the silhouette', () => {
    const r = buildRing();
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (r.opaque(x, y)) expect(inSil(x, y)).toBe(true);
  });
});
