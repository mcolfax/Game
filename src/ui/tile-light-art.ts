// How each special tile answers the light, as pixels on the tile's own 28 x 30 art grid. Pure, like pixel-tiles.ts, so it
// can be unit-tested; tile-light.ts moves the light and puts the pixels on screen.
import { buildFace, buildTile, paintMark, Px, suitOutline, TH, TW, type Enh, type FaceSuit, type TileSpec } from './pixel-tiles';

const LIT = ['gilded', 'glass', 'ember', 'lucky', 'iron', 'inked'] as const;
export type LitEnh = (typeof LIT)[number];
export const isLit = (e: Enh | undefined): e is LitEnh => (LIT as readonly string[]).includes(e ?? '');

/** What the light has to respect on each pixel of a tile. */
export enum Keep { Face, Suit, Print }
interface Sheet { face: Px; art: Px; keep: Uint8Array; still: Uint8ClampedArray | null }
const sheets = new Map<string, Sheet>();

/** A tile's art, and which of its pixels are bare face (take any light), suit colour (take a tint, inside its outline)
 *  or print (number, outlines, the mark and the pixels round it: never touched). */
export function sheetOf(suit: FaceSuit, rank: number, enh: LitEnh): Sheet {
  const key = `${suit}-${rank}-${enh}`;
  const had = sheets.get(key);
  if (had) return had;
  const face = buildFace({ suit, rank, enh }), art = buildTile({ suit, rank, enh });
  const mark = new Px(TW, TH);
  paintMark(mark, enh);
  const keep = new Uint8Array(TW * TH);
  const printed = (x: number, y: number) => art.get(x, y) !== face.get(x, y);
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const near = (hit: (x: number, y: number) => boolean) => hit(x, y) || hit(x - 1, y) || hit(x + 1, y) || hit(x, y - 1) || hit(x, y + 1);
    const number = (nx: number, ny: number) => nx < 8 && ny < 10 && printed(nx, ny);
    const inner = x > 7 && y > 7 && art.get(x, y) !== suitOutline(suit) && printed(x, y) && printed(x - 1, y) && printed(x + 1, y) && printed(x, y - 1) && printed(x, y + 1);
    // (the sparks are as dark as the number, so they keep a pixel away from it)
    keep[y * TW + x] = near((mx, my) => mark.opaque(mx, my)) || (enh === 'ember' && near(number)) ? Keep.Print
      : !printed(x, y) ? Keep.Face : inner ? Keep.Suit : Keep.Print;
  }
  const sheet: Sheet = { face, art, keep, still: null };
  sheets.set(key, sheet);
  return sheet;
}

/** The light's place over one tile, in steps the art is drawn at: FAR_L and FAR_R are off either side. */
export const FAR_L = -30, FAR_R = 50;
/** Which way the light lies in a still picture. */
export const STILL = 12;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const noise = (i: number, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Steps in an ember's breath, after which it repeats. */
export const BREATH = 52;

/**
 * The light on one tile, as TW x TH RGBA pixels laid over its art (clear where the art shows as it is).
 * `o` is where the light is (FAR_L to FAR_R; about 0 to 26 is over the tile), `t` the step of an ember's breath, and
 * `flash` true while the tile's line scores.
 */
export function tileLight(suit: FaceSuit, rank: number, enh: LitEnh, o: number, t = 0, flash = false): Uint8ClampedArray<ArrayBuffer> {
  const { keep, art } = sheetOf(suit, rank, enh);
  const out = new Px(TW, TH);
  const mix = (x: number, y: number, hex: string, a: number) => {
    const i = (y * TW + x) * 4, n = parseInt(hex.slice(1), 16), from = out.d[i + 3] ? out.d : art.d;
    for (let c = 0; c < 3; c++) out.d[i + c] = Math.round(from[i + c] * (1 - a) + ((n >> (16 - 8 * c)) & 255) * a);
    out.d[i + 3] = 255;
  };
  /** Light on the flat of the tile: full on bare face, a tint on the suit's colour, none on print. */
  const lay = (x: number, y: number, hex: string, a = 1) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 1 || x > 26 || y < 1 || y > 25) return;
    const k = keep[y * TW + x];
    if (k === Keep.Face) mix(x, y, hex, a); else if (k === Keep.Suit) mix(x, y, hex, a * 0.35);
  };
  const near = Math.abs(o - 13) < 12;
  if (enh === 'gilded') {
    for (let y = 1; y < 26; y++) for (let k = 0; k < 5; k++) if ((BAYER[(y & 3) * 4 + (k & 3)] + 0.5) / 16 > 0.2) lay(Math.round(o + 12 - y / 2) + k, y, k === 2 ? '#ffffff' : '#fff3c4');
    if (flash) for (const [x, y] of [[22, 14], [21, 15], [22, 15], [23, 15], [22, 16]]) for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) if (art.get(x + dx, y + dy) === '#f1cf73') mix(x + dx, y + dy, '#ffffff', 0.7);
  } else if (enh === 'glass') {
    for (let y = 1; y < 26; y++) for (const k of flash ? [0, 1, 2, 5, 6] : [0, 1, 5]) lay(Math.round(26 - o * 0.6 - y * 0.7) + k, y, '#ffffff', 0.85);
    // The light it splits falls along the slab's own edge.
    if (o > FAR_L && o < FAR_R) for (let k = 0; k < 16; k++) {
      const x = 6 + k + Math.round((13 - o) * 0.2);
      if (x > 1 && x < 26) for (const y of [26, 27]) mix(x, y, ['#ff9a9a', '#ffe08a', '#9affc8', '#7ab0ff'][k >> 2], flash ? 0.9 : 0.6);
    }
  } else if (enh === 'ember') {
    // The rim glows and dims, and sparks climb from the base.
    const breath = flash ? 2 : Math.round(Math.sin((t / BREATH) * 2 * Math.PI) * 1.4) + (near ? 1 : 0);
    const RIM = breath > 0 ? [['#ffd98a', '#ffa050'], ['#ffe9b0', '#ffc070']][Math.min(breath, 2) - 1] : ['#e8893c', '#e0602a'];
    if (breath) for (let y = 1; y < 25; y++) for (let x = 1; x < 27; x++) {
      const d = Math.min(x, 27 - x, y, 25 - y);
      if (d === 1 || d === 2) lay(x, y, RIM[d - 1], 0.8);
    }
    for (let k = 0; k < 14; k++) {
      const q = (t + k * 5) % 26;
      const x = 2 + noise(k) * 23 + Math.sin(q / 3), y = 24 - q * (0.6 + noise(k, 2) * 0.9);
      const c = q < 9 ? '#ffd98a' : q < 17 ? '#ff7a3a' : '#c8542a';
      lay(x, y, c); if (q < 9) lay(x + 1, y, c);
    }
  } else if (enh === 'lucky') {
    // Beads of dew on the leaf green, one more on the clover; each catches the light as it passes.
    for (const [x, y, at] of [[4, 20, 4], [24, 13, 22], [11, 24, 11], [4, 13, 5]]) {
      const w = flash || Math.abs(o - at) < 5;
      lay(x, y, w ? '#ffffff' : '#f6fdee'); lay(x + 1, y, '#9fe0a8'); lay(x, y + 1, '#9fe0a8'); lay(x + 1, y + 1, '#6fb878');
      if (w) for (const [dx, dy] of [[-1, 0], [-2, 0], [2, 0], [3, 0], [0, -1], [0, -2], [0, 2], [0, 3]]) lay(x + dx, y + dy, '#ffffff');
    }
    if (near || flash) { mix(19, 18, '#ffffff', 0.8); mix(22, 18, '#ffffff', 0.8); }
  } else if (enh === 'iron') {
    const side = o < 13 ? 1 : 26;
    for (let y = 2; y < 25; y++) { lay(side, y, '#ffffff'); if (flash) lay(27 - side, y, '#ffffff'); }
    const top = Math.max(3, Math.min(17, 10 + Math.round((o - 13) * 0.4)));
    for (let k = 0; k < 3; k++) for (let x = 3; x < 25; x++) if ((x + k) % 3) lay(x, top + k * 3, '#ffffff', flash ? 1 : 0.6);
  } else {
    // A wet highlight slides along the blot (inside it, so its shape stays), and a drop runs down the tile's edge.
    const wet = (x: number, y: number, hex: string) => { if (art.get(x, y) === '#1d1a2d') mix(x, y, hex, 1); };
    const x = 20 + Math.max(0, Math.min(5, Math.round(o * 0.2)));
    for (let k = 0; k < (flash ? 5 : 3); k++) wet(x + k, 24, '#7a86c8');
    wet(x + 1, 24, '#ffffff'); wet(x + 2, 23, '#7a86c8');
    if (flash) wet(x + 3, 23, '#ffffff');
    const run = Math.max(0, Math.min(3, Math.floor((o + 6) / 9)));
    if (o < 40) for (let y = 26; y < 26 + run; y++) { mix(22, y, '#1d1a2d', 1); mix(23, y, '#1d1a2d', 1); }
  }
  return out.d;
}

/** A tile's sprite as it looks when nothing moves: special tiles hold a still highlight. */
export function stillTile(s: TileSpec): Px {
  const p = buildTile(s);
  if (s.hidden || s.spirit || s.suit === 'omen' || !isLit(s.enh)) return p;
  const d = tileLight(s.suit, s.rank, s.enh, STILL);
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) p.d.set(d.subarray(i, i + 4), i);
  return p;
}

/** Markup of the layer the light is drawn on, for a tile in the Loom or the hand ('' for a tile that has none). */
export function lightLayer(s: TileSpec): string {
  if (s.hidden || s.spirit || s.suit === 'omen' || !isLit(s.enh)) return '';
  return `<canvas class="tile-light" width="${TW}" height="${TH}" data-light="${s.suit}-${s.rank}-${s.enh}" aria-hidden="true"></canvas>`;
}
