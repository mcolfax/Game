// Pixel-art tiles ("Ivory"). Every tile is drawn on one 28 x 30 pixel grid and shown at a whole-number multiple, so
// the edges stay crisp (see docs/design-language.md, "Tiles"). The drawing code is pure (RGBA buffers, no DOM) so it
// can be unit-tested; `tileClass` turns a buffer into a PNG data URL on first use and returns a CSS class that carries it.

import { stillTile } from './tile-light-art';

export const TW = 28;
export const TH = 30;
const INK = '#1a1530';

export class Px {
  readonly d: Uint8ClampedArray<ArrayBuffer>;
  constructor(readonly w: number, readonly h: number) { this.d = new Uint8ClampedArray(new ArrayBuffer(w * h * 4)); }
  set(x: number, y: number, hex: string) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4, n = parseInt(hex.slice(1), 16);
    this.d[i] = (n >> 16) & 255; this.d[i + 1] = (n >> 8) & 255; this.d[i + 2] = n & 255; this.d[i + 3] = 255;
  }
  get(x: number, y: number): string | null {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    const i = (y * this.w + x) * 4;
    if (!this.d[i + 3]) return null;
    return '#' + [this.d[i], this.d[i + 1], this.d[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
  }
  opaque(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
}

/** The tile's silhouette: a rectangle with the corner pixels stair-cut. */
export function inSil(x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= TW || y >= TH) return false;
  if (x + y < 2) return false;
  if (TW - 1 - x + y < 2) return false;
  if (x + (TH - 1 - y) < 2) return false;
  if (TW - 1 - x + (TH - 1 - y) < 2) return false;
  return true;
}
function onEdge(x: number, y: number) { return inSil(x, y) && !(inSil(x - 1, y) && inSil(x + 1, y) && inSil(x, y - 1) && inSil(x, y + 1)); }

const FONT: Record<string, string[]> = {
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
};
function glyphChar(p: Px, ch: string, X: number, Y: number, col: string) {
  const rows = FONT[ch];
  if (!rows) return;
  rows.forEach((row, r) => [...row].forEach((c, i) => { if (c === '#') p.set(X + i, Y + r, col); }));
}

// ---- suit shapes, 14 x 14: 0 none, 1 body, 2 iris, 3 pupil, 4 ray
const N = 14;
const disc = (x: number, y: number, cx: number, cy: number, r: number) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r;
export type FaceSuit = 'coin' | 'moon' | 'knot' | 'omen';
function shape(suit: FaceSuit): number[][] {
  const m: number[][] = [];
  for (let y = 0; y < N; y++) {
    m.push([]);
    for (let x = 0; x < N; x++) {
      let v = 0;
      if (suit === 'coin') v = disc(x, y, 7, 7, 6.9) && !(x >= 5 && x <= 8 && y >= 5 && y <= 8) ? 1 : 0;
      else if (suit === 'moon') v = disc(x, y, 7, 7, 6.9) && !disc(x, y, 10.4, 4.6, 5.7) ? 1 : 0;
      else if (suit === 'knot') {
        const inn = [[3.7, 7], [10.3, 7], [7, 3.7], [7, 10.3]].some((c) => disc(x, y, c[0], c[1], 3.6));
        v = inn && !(x >= 6 && x <= 7 && y >= 6 && y <= 7) ? 1 : 0;
      } else {
        const t = (x + 0.5 - 7) / 7, hh = 4.6 * Math.pow(Math.max(0, 1 - t * t), 0.75);
        if (Math.abs(y + 0.5 - 7) <= hh) v = 1;
        if (disc(x, y, 7, 7, 3.1)) v = 2;
        if (disc(x, y, 7, 7, 1.25)) v = 3;
      }
      m[y].push(v);
    }
  }
  if (suit === 'omen') [[6, 0], [7, 0], [6, 1], [7, 1], [2, 1], [11, 1], [6, 12], [7, 12], [6, 13], [7, 13], [2, 12], [11, 12]].forEach(([x, y]) => { if (!m[y][x]) m[y][x] = 4; });
  return m;
}
const SHAPES: Record<FaceSuit, number[][]> = { coin: shape('coin'), moon: shape('moon'), knot: shape('knot'), omen: shape('omen') };
const solid = (m: number[][], x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && m[y][x] > 0;

interface Pal { base: string; hi: string; lo: string; out?: string; iris?: string; pupil?: string; ray?: string }
function paintSuit(p: Px, suit: FaceSuit, pal: Pal, X: number, Y: number) {
  const m = SHAPES[suit];
  if (pal.out) {
    for (let y = -1; y <= N; y++) for (let x = -1; x <= N; x++) {
      if (!solid(m, x, y) && (solid(m, x - 1, y) || solid(m, x + 1, y) || solid(m, x, y - 1) || solid(m, x, y + 1))) p.set(X + x, Y + y, pal.out);
    }
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = m[y][x];
    if (!v) continue;
    const hi = !solid(m, x - 1, y) || !solid(m, x, y - 1) || !solid(m, x - 1, y - 1);
    const lo = !solid(m, x + 1, y) || !solid(m, x, y + 1);
    let col = pal.base;
    if (hi && !lo) col = pal.hi; else if (lo && !hi) col = pal.lo;
    if (v === 2) col = pal.iris || pal.lo;
    if (v === 3) col = pal.pupil || pal.hi;
    if (v === 4) col = pal.ray || pal.base;
    p.set(X + x, Y + y, col);
  }
}

// ---- palettes (the "Ivory" option from the design mock)
interface Face { base: string; hi: string; lo: string; edgeA: string; edgeB: string; out: string }
const IVORY: Face = { base: '#f6eedc', hi: '#fffaf0', lo: '#eadfc4', edgeA: '#c9b68b', edgeB: '#87734a', out: INK };
const OMEN: Face = { base: '#2c2147', hi: '#4a3570', lo: '#1f1736', edgeA: '#120c20', edgeB: '#000000', out: '#e8b04a' };
const ENH_FACE: Record<string, Partial<Face>> = {
  gilded: { base: '#f1cf73', hi: '#fff3c4', lo: '#d9a53a', edgeA: '#b88a2a', edgeB: '#7a5810' },
  glass: { base: '#cfe6f7', hi: '#f2faff', lo: '#9bbbd6', edgeA: '#9bbbd6', edgeB: '#5f7f9a' },
  lucky: { base: '#e3f2d4', hi: '#f6fdee', lo: '#c4deab', edgeA: '#8fb873', edgeB: '#4f7a3a' },
  rooted: { base: '#eee6cf', hi: '#fbf6e6', lo: '#d9ccaa', edgeA: '#8aa36a', edgeB: '#4d6a33' },
  iron: { base: '#c9ced8', hi: '#eef1f6', lo: '#9aa1b0', edgeA: '#7b8294', edgeB: '#474c5a' },
};
const HIDDEN_RANK = '#4a4258'; // a rank whose suit is hidden: no suit colour to give it away
const RANK_COL: Record<string, string> = { coin: '#9a6410', moon: '#2d4c9c', knot: '#b4321f' };
const GLYPH: Record<string, Pal> = {
  coin: { base: '#d99a1e', hi: '#f6d067', lo: '#9a6410', out: '#3a2306' },
  moon: { base: '#3b63c4', hi: '#86a8ee', lo: '#243f86', out: '#101a46' },
  knot: { base: '#d23a26', hi: '#f6806a', lo: '#8e1f12', out: '#3d0c06' },
};
/** The dark line round a suit. */
export const suitOutline = (s: FaceSuit): string | undefined => GLYPH[s]?.out;
const OMEN_EYE: Pal = { base: '#f0c24a', hi: '#fff0b0', lo: '#b8860b', iris: '#2a2147', pupil: '#ffe9a8', ray: '#f0c24a' };

export type Enh = 'none' | 'gilded' | 'inked' | 'ember' | 'glass' | 'lucky' | 'iron' | 'rooted';
export interface TileSpec { suit: FaceSuit; rank: number; enh?: Enh; hidden?: boolean; spirit?: boolean }

export function specKey(s: TileSpec): string {
  if (s.hidden && s.suit !== 'omen') return `veiled-${s.rank}-${s.spirit ? 's' : 't'}`; // (the same sprite whatever the suit)
  return [s.suit, s.rank, s.enh ?? 'none', s.spirit ? 's' : 't'].join('-');
}

function body(p: Px, f: Face, hidden: boolean) {
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
    if (!inSil(x, y)) continue;
    let col: string;
    if (onEdge(x, y)) col = f.out;
    else if (y >= 26) col = y < 28 ? f.edgeA : f.edgeB;
    else {
      col = f.base;
      if (y === 1 || x === 1) col = f.hi;
      if (y === 25 || x === 26) col = f.lo;
      if (hidden && (x + y) % 4 === 0) col = f.lo;
    }
    p.set(x, y, col);
  }
}

// Mini suit marks for spirit tiles (5 x 5).
const MINI: Record<string, string[]> = {
  coin: ['.###.', '##.##', '#...#', '##.##', '.###.'],
  moon: ['.###.', '##...', '##...', '##...', '.###.'],
  knot: ['.#.#.', '#####', '.#.#.', '#####', '.#.#.'],
  omen: ['.###.', '#.#.#', '#####', '#.#.#', '.###.'],
};

/** The bare face of a tile: its material, with no number, suit or mark on it. */
export function buildFace(s: TileSpec): Px {
  const p = new Px(TW, TH);
  const omen = s.suit === 'omen', enh = enhOf(s);
  const face: Face = omen ? OMEN : { ...IVORY, ...(enh ? ENH_FACE[enh] : {}) };
  body(p, face, !!s.hidden);
  if (enh === 'ember') {
    for (let y = 1; y < 26; y++) for (let x = 1; x < 27; x++) {
      if (!inSil(x, y) || onEdge(x, y)) continue;
      const dd = Math.min(x, 27 - x, y, 25 - y);
      if (dd === 1) p.set(x, y, '#ffb060'); else if (dd === 2) p.set(x, y, '#ff7a3a'); else if (dd === 3 && (x + y) % 2 === 0) p.set(x, y, '#ffa070');
    }
    for (let y = 0; y < 26; y++) for (let x = 0; x < TW; x++) if (onEdge(x, y)) p.set(x, y, '#ff7a2a');
  }
  return p;
}
/** The enhancement a tile shows: none on a tile whose suit is hidden, or on an Omen. */
const enhOf = (s: TileSpec): Exclude<Enh, 'none'> | null => (!s.hidden && s.suit !== 'omen' && s.enh && s.enh !== 'none' ? s.enh : null);

export function buildTile(s: TileSpec): Px {
  const p = buildFace(s);
  const omen = s.suit === 'omen', enh = enhOf(s);
  if (s.spirit) {
    // Spirit tile: the centre is left clear for the Spirit's art; rank and a mini suit sit in the corners.
    // (A hidden suit still shows its number: the Fog hides suits, not values.)
    if (s.hidden && !omen) glyphChar(p, String(s.rank), 3, 3, HIDDEN_RANK);
    if (!s.hidden && !omen) {
      glyphChar(p, String(s.rank), 3, 3, RANK_COL[s.suit]);
      MINI[s.suit].forEach((row, r) => [...row].forEach((c, i) => { if (c === '#') p.set(20 + i, 3 + r, RANK_COL[s.suit]); }));
    }
    return p;
  }
  // Suit hidden (the Fog): the number stays in its corner in a neutral ink, and a ? stands where the suit would be.
  if (s.hidden) { glyphChar(p, '?', 11, 11, '#8b8299'); glyphChar(p, String(s.rank), 3, 3, HIDDEN_RANK); return p; }
  if (omen) { paintSuit(p, 'omen', OMEN_EYE, 7, 7); return p; }
  paintSuit(p, s.suit, GLYPH[s.suit], 8, 8);
  glyphChar(p, String(s.rank), 3, 3, enh === 'glass' ? '#33516a' : enh === 'gilded' ? '#5a4410' : RANK_COL[s.suit]);
  if (enh) paintMark(p, enh);
  return p;
}

const CORNER_W = 9, CORNER_H = 16;
const HIDDEN_MINI = ['.###.', '...#.', '..#..', '.....', '..#..'];
/** The corner of a tile that the next one covers (ui/hand-fan.ts): the same face, with the number over a small suit mark. */
export function buildCorner(s: TileSpec): Px {
  const face = buildFace(s), p = new Px(CORNER_W, CORNER_H), omen = s.suit === 'omen', enh = enhOf(s);
  for (let y = 0; y < CORNER_H; y++) for (let x = 0; x < CORNER_W; x++) {
    const col = face.get(x, y);
    if (col) p.set(x, y, col);
  }
  const ink = omen ? OMEN.out : s.hidden ? HIDDEN_RANK : enh === 'glass' ? '#33516a' : enh === 'gilded' ? '#5a4410' : RANK_COL[s.suit];
  if (!omen) glyphChar(p, String(s.rank), 2, 2, ink);
  (s.hidden && !omen ? HIDDEN_MINI : MINI[s.suit]).forEach((row, r) => [...row].forEach((c, i) => { if (c === '#') p.set(2 + i, (omen ? 6 : 10) + r, ink); }));
  // A line where the corner ends, so what shows of the suit beside it reads as another thing.
  const line = omen ? OMEN.hi : IVORY.edgeB;
  for (let y = 1; y < CORNER_H; y++) p.set(CORNER_W - 1, y, line);
  for (let x = 1; x < CORNER_W; x++) p.set(x, CORNER_H - 1, line);
  return p;
}

/** The enhancement's own mark (sparkles, streaks, clover, rivets, roots, blot), drawn over the printed face. */
export function paintMark(p: Px, enh: Enh): void {
  if (enh === 'gilded') {
    [[22, 14], [21, 15], [22, 15], [23, 15], [22, 16]].forEach(([x, y]) => p.set(x, y, '#ffffff'));
    [[5, 21], [4, 22], [5, 22], [6, 22], [5, 23]].forEach(([x, y]) => p.set(x, y, '#fff3c4'));
  }
  if (enh === 'glass') {
    for (let k = 0; k < 14; k++) { p.set(4 + k, 22 - k, '#ffffff'); if (k % 3 !== 1) p.set(8 + k, 22 - k, '#e8f6ff'); }
  }
  if (enh === 'lucky') {
    // A four-leaf clover in the lower right.
    const clover = ['.##.##.', '#######', '.#####.', '#######', '.##.##.', '...#...', '..#....'];
    clover.forEach((row, yy) => [...row].forEach((c, xx) => { if (c === '#') p.set(18 + xx, 17 + yy, (xx + yy) % 3 ? '#2f9e5e' : '#1f7a44'); }));
    p.set(19, 18, '#9fe0a8'); p.set(22, 18, '#9fe0a8');
  }
  if (enh === 'iron') {
    // Rivets in the four corners and a cold sheen across the face.
    [[3, 22], [24, 3], [24, 22]].forEach(([x, y]) => { p.set(x, y, '#5b6273'); p.set(x + 1, y, '#5b6273'); p.set(x, y + 1, '#3a3f4c'); p.set(x + 1, y + 1, '#3a3f4c'); p.set(x, y, '#f4f6fa'); });
    for (let k = 0; k < 8; k++) p.set(16 + k, 24 - k, '#f4f6fa');
  }
  if (enh === 'rooted') {
    // Roots creeping in from the bottom edge.
    const root = (x: number, steps: number[][]) => { let cx = x, cy = 25; for (const [dx, dy] of steps) { cx += dx; cy += dy; p.set(cx, cy, '#5d7f3c'); } };
    root(6, [[0, 0], [0, -1], [1, -1], [1, -1], [0, -1], [1, -1]]);
    root(21, [[0, 0], [0, -1], [-1, -1], [0, -1], [-1, -1], [-1, -1], [0, -1]]);
    root(13, [[0, 0], [1, -1], [0, -1], [-1, -1]]);
    [[7, 22], [20, 21]].forEach(([x, y]) => p.set(x, y, '#8fb56a'));
  }
  if (enh === 'inked') {
    const blot = ['..........###', '.........#####', '.......#######', '......########', '.....#########'];
    blot.forEach((row, yy) => [...row].forEach((c, xx) => { if (c === '#' && 14 + xx <= 26 && 21 + yy <= 25) p.set(14 + xx, 21 + yy, '#1d1a2d'); }));
    [[16, 20], [13, 24], [15, 25]].forEach(([x, y]) => p.set(x, y, '#1d1a2d'));
  }
}

/** The spirit rarity ring: a 1-pixel line inset from the tile's edge, drawn white so CSS can colour it with a mask. */
export function buildRing(): Px {
  const p = new Px(TW, TH);
  for (let y = 2; y < 25; y++) for (let x = 2; x < 26; x++) {
    if (!inSil(x, y)) continue;
    const ring = x === 2 || x === 25 || y === 2 || y === 24;
    const corner = (x === 2 || x === 25) && (y === 2 || y === 24);
    if (ring && !corner) p.set(x, y, '#ffffff');
  }
  return p;
}

// ---- browser side: PNG data URL + a lazily-built stylesheet
function toUrl(p: Px): string {
  const c = document.createElement('canvas');
  c.width = p.w; c.height = p.h;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.putImageData(new ImageData(p.d, p.w, p.h), 0, 0);
  return c.toDataURL('image/png');
}

// The packaged app's Content-Security-Policy (Tauri adds a nonce to style-src) blocks <style> elements created at
// runtime, so the rules are added through the CSS object model instead, which the policy does not restrict.
let target: CSSStyleSheet | null = null;
const made = new Set<string>();
function addRule(css: string) {
  if (!target) {
    for (const sh of Array.from(document.styleSheets).reverse()) {
      try { void sh.cssRules.length; target = sh; break; } catch { /* cross-origin sheet */ }
    }
    if (!target) {
      target = new CSSStyleSheet();
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, target];
    }
  }
  target.insertRule(css, target.cssRules.length);
}

/** A sprite as a CSS background, with an invisible second layer. On its own, WebKitGTK (the Linux app, so the Steam Deck)
 *  hands the picture straight to the graphics card whenever the element gets a layer of its own, as every tile does while
 *  it moves or lights up in a Tally, and there `image-rendering: pixelated` is lost: the tile went blurry and back at each
 *  beat, which showed as a flicker. With a second layer it is painted as usual. (Images: `img` in style.css.) */
const spriteBg = (p: Px): string => `background-image:url(${toUrl(p)}),linear-gradient(#0000,#0000)`;

/** CSS class that paints this tile's sprite. Built on first use, then cached. */
export function tileClass(s: TileSpec): string {
  const key = specKey(s), cls = `px-${key}`;
  if (typeof document === 'undefined' || made.has(cls)) return cls;
  made.add(cls);
  addRule(`.tile.${cls}{${spriteBg(stillTile(s))}}`);
  if (!made.has('ring')) { made.add('ring'); addRule(`html .tile.spirit>.ring{-webkit-mask-image:url(${toUrl(buildRing())});mask-image:url(${toUrl(buildRing())})}`); }
  return cls;
}

/** CSS class that paints a tile's corner (buildCorner). Built on first use, then cached. */
export function cornerClass(s: TileSpec): string {
  const cls = `pxc-${specKey(s)}`;
  if (typeof document === 'undefined' || made.has(cls)) return cls;
  made.add(cls);
  addRule(`.hand .corner.${cls}{${spriteBg(buildCorner(s))}}`);
  return cls;
}
