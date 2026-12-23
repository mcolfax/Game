import { describe, expect, it } from 'vitest';
import { BOSSES } from '../src/game/bosses';
import { existsSync, readdirSync } from 'node:fs';
import { COLLECTOR_SCENES, MARKET_SWIRL, makeRenderer, makeSwirlRenderer, sceneFor } from '../src/ui/loom-scenes';
import { COLLECTOR_PAINTINGS, SPRITED } from '../src/ui/collector-paintings';
import { paintLayout } from '../src/ui/loom-bg';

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

describe("the Collectors' paintings", () => {
  it('has one for every Collector, and none for ids that do not exist', () => {
    expect(Object.keys(COLLECTOR_PAINTINGS).sort()).toEqual(BOSSES.map((b) => b.id).sort());
  });

  it('has the portrait of every scene that shows one, and no spare ones', () => {
    const uses = Object.keys(COLLECTOR_PAINTINGS).filter((id) => /\bsp\(/.test(COLLECTOR_PAINTINGS[id])).sort();
    expect([...SPRITED].sort()).toEqual(uses);
    for (const id of uses) expect(existsSync(`src/assets/art/backdrop/${id}.webp`), id).toBe(true);
    expect(readdirSync('src/assets/art/backdrop').length).toBe(uses.length);
  });

  it('always leaves the subject its strip of sky above the Loom, and says where the Loom is', () => {
    // Where the Loom's panel really sits at each window size (measured in the game).
    const at = (w: number, h: number, l: number, t: number, r: number, b: number) => ({ w, h, l: paintLayout(w, h, { left: l, top: t, width: r - l, height: b - t }) });
    for (const { w, h, l } of [at(1280, 800, 399, 148, 891, 548), at(1440, 900, 413, 134, 1037, 666), at(1430, 890, 408, 127, 1032, 659), at(1920, 1080, 653, 207, 1277, 739), at(844, 390, 291, 66, 559, 277), at(1024, 768, 276, 139, 758, 529), at(2560, 1080, 973, 207, 1597, 739), at(820, 1180, 187, 134, 633, 522)]) {
      const [cx, cy, hw, hh] = l.loom;
      expect(Math.abs(l.W / l.H - w / h), `${w}x${h} shape`).toBeLessThan(0.03);
      expect(cy - hh, `${w}x${h} sky`).toBeGreaterThan(0.225); // units of 240 pixels
      expect(hw, `${w}x${h} Loom`).toBeGreaterThan(0.37);
      expect(Math.abs(cx)).toBeLessThan(0.02);
      expect(l.W * l.H).toBeLessThan(330_000);
    }
    expect(paintLayout(1280, 800, null)).toEqual({ W: 480, H: 300, loom: [0, 0.545, 0.385, 0.311] });
  });
});
