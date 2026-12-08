import { describe, expect, it } from 'vitest';
import { BOSSES } from '../src/game/bosses';
import { COLLECTOR_SCENES, MARKET_SWIRL, makeRenderer, makeSwirlRenderer, sceneFor } from '../src/ui/loom-scenes';

describe('loom background scenes', () => {
  it('has a scene for every Collector, and none for ids that do not exist', () => {
    const ids = BOSSES.map((b) => b.id).sort();
    expect(Object.keys(COLLECTOR_SCENES).sort()).toEqual(ids);
  });

  it('falls back to the standard scene for no Collector, and deepens it with the Night', () => {
    const early = sceneFor(null, 1), late = sceneFor('', 8);
    expect(early.field).toBe('loom');
    expect(late.pal).not.toEqual(early.pal);
    expect(sceneFor('nobody', 3).field).toBe('loom');
  });

  it("the market swirl's own JS loop draws exactly what the shared renderer (and so the GPU) draws", () => {
    for (const [w, h] of [[240, 150], [240, 427], [97, 61]]) {
      const shared = makeRenderer(MARKET_SWIRL, w, h), own = makeSwirlRenderer(w, h);
      const a = new Uint32Array(w * h), b = new Uint32Array(w * h);
      for (const t of [0, 2000, 2911.5, 31337.25]) {
        shared.draw(a, t); own.draw(b, t);
        expect(b).toEqual(a);
      }
    }
  });

  it('renders every scene into opaque pixels at landscape and portrait sizes, at any time', () => {
    const scenes = [sceneFor(null, 1), sceneFor(null, 8), ...Object.values(COLLECTOR_SCENES)];
    for (const [w, h] of [[96, 54], [60, 130]]) {
      for (const sc of scenes) {
        const r = makeRenderer(sc, w, h), buf = new Uint32Array(w * h);
        for (const t of [0, 2000, 31337.5]) {
          r.draw(buf, t);
          for (let i = 0; i < buf.length; i++) if (buf[i] >>> 24 !== 255) throw new Error(`transparent pixel in ${sc.field} at t=${t}`);
        }
      }
    }
  });

  it('animates the Reckoning scenes, each differently', () => {
    const frames = ['reck_principal', 'reck_interest', 'reck_penalty'].map((id) => {
      const r = makeRenderer(COLLECTOR_SCENES[id], 96, 54), a = new Uint32Array(96 * 54), b = new Uint32Array(96 * 54);
      r.draw(a, 3); r.draw(b, 40);
      let moved = 0;
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) moved++;
      expect(moved, id).toBeGreaterThan(100);
      return a.join(',');
    });
    expect(new Set(frames).size).toBe(3);
  });
});
