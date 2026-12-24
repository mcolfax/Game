import { describe, expect, it } from 'vitest';
import { FINGER, handFan } from '../src/ui/hand-fan';
import { buildCorner, type FaceSuit } from '../src/ui/pixel-tiles';

describe('a hand wider than an upright phone', () => {
  it('fits any hand, with a fingertip of every tile showing', () => {
    for (const w of [320, 360, 375, 390, 412, 430]) for (let n = 1; n <= 26; n++) {
      const f = handFan(n, w, 800);
      if (!f) { expect(n * 56 + (n - 1) * 2, `${n} at ${w}`).toBeLessThanOrEqual(w); continue; }
      expect((f.front - 1) * f.pitch + 56, `${n} at ${w}`).toBeLessThanOrEqual(w - 8 + 0.01);
      expect(f.front * f.rows).toBeGreaterThanOrEqual(n);
      expect(f.pitch, `${n} at ${w}`).toBeGreaterThanOrEqual(f.rows > 1 ? 21 : FINGER);
    }
  });
  it('leaves hands that fit, and wide windows, alone', () => {
    expect(handFan(5, 320, 640)).toBeNull();
    expect(handFan(6, 412, 732)).toBeNull();
    expect(handFan(7, 430, 932)).toBeNull();
    expect(handFan(26, 768, 1024)).toBeNull();
  });
  it('draws a corner for each suit, and one that tells nothing when the suit is hidden', () => {
    const px = (suit: FaceSuit, hidden = false) => [...buildCorner({ suit, rank: 5, hidden }).d].join();
    expect(new Set((['coin', 'moon', 'knot', 'omen'] as const).map((s) => px(s))).size).toBe(4);
    expect(px('coin', true)).toBe(px('moon', true));
    expect(px('coin', true)).not.toBe(px('coin'));
  });
});
