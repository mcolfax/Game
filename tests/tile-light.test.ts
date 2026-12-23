import { describe, expect, it } from 'vitest';
import { buildFace, buildTile, paintMark, Px, TH, TW, type FaceSuit } from '../src/ui/pixel-tiles';
import { BREATH, FAR_L, FAR_R, STILL, lightLayer, stillTile, tileLight, type LitEnh } from '../src/ui/tile-light-art';

const ENHS: LitEnh[] = ['gilded', 'glass', 'ember', 'lucky', 'iron', 'inked'];
const SUITS = ['coin', 'moon', 'knot'] as const;
const hex = (d: Uint8ClampedArray, x: number, y: number) => { const i = (y * TW + x) * 4; return d[i + 3] ? '#' + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('') : null; };
const lum = (h: string) => { const f = (i: number) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5); };
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** Every picture of the effect: each place of the light, each step of an ember's breath, and the flash. */
function* pictures(suit: FaceSuit, rank: number, enh: LitEnh) {
  for (const flash of [false, true]) for (let o = FAR_L; o <= FAR_R; o += 1) for (let t = 0; t < (enh === 'ember' ? BREATH : 1); t += 2) {
    if (enh === 'ember' && o % 10) continue;
    yield { d: tileLight(suit, rank, enh, o, t, flash), at: `${suit} ${rank} ${enh} o${o} t${t}${flash ? ' flash' : ''}` };
  }
}

describe('special tiles in the light', () => {
  it('never touches the number, and keeps it readable against the lit face', () => {
    for (const enh of ENHS) for (const suit of SUITS) for (const rank of [1, 4, 8]) {
      const art = buildTile({ suit, rank, enh }), face = buildFace({ suit, rank, enh });
      const ink: [number, number][] = [];
      for (let y = 3; y < 10; y++) for (let x = 3; x < 8; x++) if (art.get(x, y) !== face.get(x, y)) ink.push([x, y]);
      expect(ink.length).toBeGreaterThan(5);
      const col = art.get(...ink[0])!;
      let worst = 99, where = '';
      const plain = contrast(col, face.get(12, 12)!);
      for (const { d, at } of pictures(suit, rank, enh)) {
        for (const [x, y] of ink) expect(hex(d, x, y), at).toBeNull();
        for (const [x, y] of ink) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const c = hex(d, x + dx, y + dy);
          if (c && contrast(col, c) < worst) { worst = contrast(col, c); where = at; }
        }
      }
      expect(worst, where).toBeGreaterThanOrEqual(Math.min(3, plain));
    }
  });

  it('keeps the outline of the suit and only tints inside it', () => {
    for (const enh of ENHS) for (const suit of SUITS) {
      const art = buildTile({ suit, rank: 5, enh });
      const outline = { coin: '#3a2306', moon: '#101a46', knot: '#3d0c06' }[suit];
      for (const { d, at } of pictures(suit, 5, enh)) for (let y = 7; y < 23; y++) for (let x = 7; x < 23; x++) {
        if (art.get(x, y) === outline) expect(hex(d, x, y), at).toBeNull();
      }
    }
  });

  it("leaves the enhancement's mark in its own shape", () => {
    for (const enh of ENHS) {
      const mark = new Px(TW, TH);
      paintMark(mark, enh);
      let cells = 0;
      for (let i = 3; i < mark.d.length; i += 4) if (mark.d[i]) cells++;
      let most = 0;
      for (const { d } of pictures('knot', 5, enh)) {
        let hit = 0;
        for (let y = 0; y < 26; y++) for (let x = 0; x < TW; x++) if (mark.opaque(x, y) && hex(d, x, y)) hit++;
        most = Math.max(most, hit);
      }
      expect(most / Math.max(1, cells), enh).toBeLessThan(0.3); // (dew on the clover, the shine on wet ink)
    }
  });

  it('stays inside the tile, and moves with the light', () => {
    for (const enh of ENHS) {
      const art = buildTile({ suit: 'coin', rank: 7, enh });
      const seen = new Set<string>();
      for (const { d } of pictures('coin', 7, enh)) {
        for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (hex(d, x, y)) expect(art.opaque(x, y)).toBe(true);
        seen.add(d.join());
      }
      expect(seen.size, enh).toBeGreaterThan(5);
    }
  });

  it('has an ember breathe in a loop with no jump', () => {
    expect(tileLight('coin', 3, 'ember', FAR_L, BREATH)).toEqual(tileLight('coin', 3, 'ember', FAR_L, 0));
  });

  it('holds a still highlight on special tiles only', () => {
    for (const enh of ENHS) expect(stillTile({ suit: 'moon', rank: 2, enh }).d, enh).not.toEqual(buildTile({ suit: 'moon', rank: 2, enh }).d);
    for (const s of [{ suit: 'moon', rank: 2 }, { suit: 'moon', rank: 2, enh: 'rooted' }, { suit: 'moon', rank: 2, enh: 'gilded', hidden: true }, { suit: 'moon', rank: 2, enh: 'gilded', spirit: true }, { suit: 'omen', rank: 0, enh: 'gilded' }] as const) {
      expect(stillTile(s).d).toEqual(buildTile(s).d);
      expect(lightLayer(s)).toBe('');
    }
    expect(STILL).toBeGreaterThan(0);
  });
});
