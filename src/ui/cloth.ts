// The run's cloth (DESIGN.md "The cloth"): one band per settled round, drawn as pixel art. A keepsake: nothing here
// touches play. `weave` is a pure function from bands to pixels; `png` and the HTML helpers below turn it into markup.
import { BOSS_BY_ID } from '../game/bosses';
import { PATTERNS, REAL_SUITS } from '../game/patterns';
import { HOUR_NAMES, RECKONING_NAMES } from '../game/run';
import { SATCHEL_BY_ID } from '../game/satchels';
import { unpackBands, type SavedCloth } from '../game/profile';
import type { Band, PatternId, RealSuit } from '../game/types';
import type { ColorMode } from './colorblind';

export const CLOTH_W = 72;
/** 'loom': still on the loom; 'hem': a won run, finished in gold; 'frayed': cut loose where the run fell. */
export type ClothEnd = 'loom' | 'hem' | 'frayed';

/** Thread per suit. The colour-blind sets differ in lightness too, and count the suit in dots along the left edge. */
export const THREADS: Record<ColorMode, Record<RealSuit, string>> = {
  off: { coin: '#e8b04a', moon: '#4a6fd0', knot: '#c8402a' },
  redgreen: { coin: '#f4d35e', moon: '#4a6fd0', knot: '#8c2b14' },
  blueyellow: { coin: '#ffc4a8', moon: '#2a8c9c', knot: '#a3142a' },
};
const IVORY = '#f0e4c6', NAVY = '#1d2c5e', GOLD = '#e8b04a', EDGE = '#241c49', PLAIN = '#8a80b8';
const COLLECTOR_GROUNDS = ['#8f2616', '#1d2c5e', '#4a1a3a', '#0f4a3c'];

/** Each pattern's weave: 0 = ground, 1 = the suit's thread, 2 = ivory. */
export const MOTIFS: Record<PatternId, (x: number, y: number) => number> = {
  echo: (x, y) => +((x % 4 < 2 && y % 4 < 2) || y % 4 > 2), // twinned dots
  triad: (x) => (x >> 2) % 3, // three stripes
  chain: (x, y) => +((x + y) % 6 < 3), // links on the slant
  stair: (x, y) => +(((x >> 1) + y) % 4 < 2), // steps
  thread: (x, y) => +(y % 3 === 1 || (x % 12 === 0 && y % 3 === 2)), // long lines, one suit
  pair: (x) => +(x % 8 < 4), // two and two
  prism: (x, y) => (((x - y + 600) % 9) / 3) | 0, // three colours, slanting the other way
};
const PLAIN_MOTIF = (x: number, y: number) => +(x % 6 === 0 && y % 2 === 0); // a round that scored no line
const DIAMOND = (x: number, y: number) => +(Math.abs((x % 12) - 6) + Math.abs(y - 4) < 5);

export interface Weave {
  w: number; h: number;
  /** One colour per pixel, row by row; null is bare. */
  rows: (string | null)[][];
  bands: { y: number; h: number; label: string }[];
  /** Older bands left on the roller (not drawn). */
  rolled: number;
}

const darker = (c: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.88).toString(16).padStart(2, '0')).join('')}`;
const noise = (a: number, b: number) => (((a * 73856093) ^ (b * 19349663)) >>> 0) % 997;

export function bandLabel(b: Band): string {
  const round = b.c?.startsWith('reck_') ? RECKONING_NAMES[b.h] : b.c ? BOSS_BY_ID[b.c]?.name ?? HOUR_NAMES[b.h] : HOUR_NAMES[b.h];
  const where = b.c?.startsWith('reck_') ? 'The Reckoning' : `Night ${b.n}`;
  const what = b.p ? `${PATTERNS[b.p].name}${b.s ? ` in ${suitName(b.s)}` : ''}` : 'no line scored';
  return `${where}, ${round}: ${what}`;
}
const suitName = (s: RealSuit) => ({ coin: 'Coins', moon: 'Moons', knot: 'Knots' })[s];

export function weave(all: Band[], o: { end?: ClothEnd; colors?: ColorMode; max?: number; before?: number } = {}): Weave {
  const { end = 'loom', colors = 'off', max = 48, before = 0 } = o;
  const shown = all.slice(-max);
  const rows: (string | null)[][] = [];
  const bands: Weave['bands'] = [];
  const selvedge = (x: number) => x < 2 || x >= CLOTH_W - 2;
  const row = (at: (x: number) => string, mark?: (x: number) => boolean) => {
    const y = rows.length;
    rows.push(Array.from({ length: CLOTH_W }, (_, x) => {
      const c = mark?.(x) ? IVORY : selvedge(x) ? EDGE : at(x);
      return (x + y) % 2 ? darker(c) : c;
    }));
  };
  const hem = () => { for (let i = 0; i < 5; i++) row((x) => (i % 4 ? GOLD : x % 4 < 2 ? IVORY : GOLD)); };
  shown.forEach((b, i) => {
    const boss = !!b.c;
    const motif = boss ? DIAMOND : b.p ? MOTIFS[b.p] : PLAIN_MOTIF;
    const suit = b.s ? THREADS[colors][b.s] : PLAIN;
    const ground = boss ? COLLECTOR_GROUNDS[b.n % 4] : b.h === 0 && b.s !== undefined ? IVORY : NAVY;
    const h = boss ? 9 : b.h === 0 ? 5 : 6;
    const dots = colors !== 'off' && b.s ? REAL_SUITS.indexOf(b.s) + 1 : 0;
    const from = rows.length;
    if (boss) row(() => GOLD);
    for (let y = 0; y < h; y++) {
      row((x) => { const v = motif(x, y); return v === 2 ? IVORY : v ? suit : ground; },
        dots ? (x) => x < 2 && y % 2 === 0 && y / 2 < dots : undefined);
    }
    row(boss ? () => GOLD : (x) => (x % 2 ? '#2a2150' : '#3b3466'));
    bands.push({ y: from, h: rows.length - from, label: bandLabel(b) });
    // A run that wove on past its eighth night keeps that night's gold hem where it won.
    if (b.n === 8 && b.h === 2 && !b.c?.startsWith('reck_') && i < shown.length - 1) hem();
  });
  if (end === 'hem') hem();
  const top = rows.length;
  for (let y = 0; y < 14; y++) rows.push(Array<string | null>(CLOTH_W).fill(null));
  for (let x = 1; x < CLOTH_W; x += 2) {
    const len = end === 'hem' ? 8 : end === 'frayed' ? 2 + (noise(x, all.length) % 12) : 14;
    for (let y = 0; y < len; y++) {
      const stray = end === 'frayed' && noise(x, y + 7) % 6 === 0 ? 1 : 0;
      rows[top + y][Math.min(CLOTH_W - 1, x + stray)] = end === 'hem' ? GOLD : end === 'frayed' ? [IVORY, THREADS[colors].knot, GOLD, THREADS[colors].moon][x % 4] : PLAIN;
    }
  }
  return { w: CLOTH_W, h: rows.length, rows, bands, rolled: before + all.length - shown.length };
}

/** A short text alternative for a whole cloth. */
export function clothAlt(bands: Band[], end: ClothEnd, before = 0): string {
  const n = bands.length + before;
  const top = <T extends string>(xs: (T | undefined)[]) => {
    const count = new Map<T, number>();
    for (const x of xs) if (x) count.set(x, (count.get(x) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const p = top(bands.map((b) => b.p)), s = top(bands.map((b) => b.s));
  return `Cloth of ${n} round${n === 1 ? '' : 's'}${p ? `, mostly ${PATTERNS[p].name}${s ? ` in ${suitName(s)}` : ''}` : ''}.${end === 'hem' ? ' Finished with a gold hem.' : end === 'frayed' ? ' Left frayed.' : ''}`;
}

/** The weave as a paletted PNG data URL (stored, uncompressed: the cloth is tiny, and this needs no canvas). */
export function png(c: Weave): string {
  const palette: string[] = ['#000000']; // index 0 is bare (transparent)
  const index = new Map<string, number>();
  const raw: number[] = [];
  for (const r of c.rows) {
    raw.push(0); // no filter
    for (const px of r) {
      if (px === null) { raw.push(0); continue; }
      let i = index.get(px);
      if (i === undefined) { i = palette.push(px) - 1; index.set(px, i); }
      raw.push(i);
    }
  }
  const be = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const crc = (d: number[]) => {
    let c = ~0;
    for (const b of d) { c ^= b; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
    return ~c >>> 0;
  };
  const chunk = (type: string, data: number[]) => {
    const body = [...type].map((ch) => ch.charCodeAt(0)).concat(data);
    return [...be(data.length), ...body, ...be(crc(body))];
  };
  const zlib = [0x78, 0x01];
  for (let at = 0; at < raw.length; at += 65535) {
    const part = raw.slice(at, at + 65535), n = part.length;
    zlib.push(at + n >= raw.length ? 1 : 0, n & 255, n >> 8, ~n & 255, (~n >> 8) & 255);
    for (const b of part) zlib.push(b);
  }
  let a = 1, b = 0;
  for (const v of raw) { a = (a + v) % 65521; b = (b + a) % 65521; }
  zlib.push(...be(((b << 16) | a) >>> 0));
  const bytes = [137, 80, 78, 71, 13, 10, 26, 10,
    ...chunk('IHDR', [...be(c.w), ...be(c.h), 8, 3, 0, 0, 0]),
    ...chunk('PLTE', palette.flatMap((p) => [1, 3, 5].map((i) => parseInt(p.slice(i, i + 2), 16)))),
    ...chunk('tRNS', [0]),
    ...chunk('IDAT', zlib),
    ...chunk('IEND', [])];
  let s = '';
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.slice(i, i + 8192));
  return `data:image/png;base64,${btoa(s)}`;
}

// The screens redraw often and the same cloth comes back each time, so finished pictures are kept.
const made = new Map<string, { c: Weave; src: string }>();
function picture(bands: Band[], o: Parameters<typeof weave>[1]): { c: Weave; src: string } {
  const key = JSON.stringify([bands, o]);
  let hit = made.get(key);
  if (!hit) {
    if (made.size > 40) made.clear();
    const c = weave(bands, o);
    made.set(key, hit = { c, src: png(c) });
  }
  return hit;
}
const img = (src: string, alt: string, extra = '') => `<img class="cl-img" src="${src}" alt="${alt}"${extra}>`;
const rolledNote = (n: number) => n ? `<small class="cl-rolled">${n} earlier round${n === 1 ? '' : 's'} rolled up</small>` : '';

/** In a round: the last few bands, still, in the foot of the right panel. cloth.css shows it only if it fits. */
export function panelCloth(bands: Band[], colors: ColorMode): string {
  if (!bands.length) return '';
  const { src } = picture(bands, { colors, max: 10 });
  return `<div class="cl-foot"><div class="cl-in"><b class="cl-cap">Tonight’s cloth</b><i class="cl-roller"></i><div class="cl-hang">${img(src, clothAlt(bands, 'loom'))}</div></div></div>`;
}

/** Round settled: the new band weaves in beside the receipt. `elapsed` keeps the weave's place across redraws. */
export function rewardCloth(bands: Band[], colors: ColorMode, elapsed: number): string {
  const last = bands[bands.length - 1];
  if (!last) return '';
  const { c, src } = picture(bands, { colors, max: 14 });
  const b = c.bands[c.bands.length - 1];
  const rest = c.h - b.y; // the new band and the warp below it
  const what = last.p ? `${PATTERNS[last.p].name} was your best pattern${last.s ? `, mostly in ${suitName(last.s)}` : ''}.` : 'A plain band: no line scored.';
  return `<aside class="cl-reward" style="--el:${elapsed}ms;--rest:${(rest / c.h) * 100}%;--steps:${rest}">
    <i class="cl-roller"></i><div class="cl-hang"><div class="cl-weave">${img(src, clothAlt(bands, 'loom'))}<i class="cl-shuttle"></i></div></div>
    <p class="cl-note"><b>${bandLabel(last).split(':')[0]}</b><br>${what}</p></aside>`;
}

/** Run over: the whole cloth unrolls beside the statement (wide screens only; see cloth.css). */
export function endCloth(bands: Band[], won: boolean, colors: ColorMode): string {
  if (!bands.length) return '';
  const end: ClothEnd = won ? 'hem' : 'frayed';
  const { c, src } = picture(bands, { end, colors });
  const n = bands.length;
  return `<aside class="cl-end" aria-label="The run’s cloth"><i class="cl-roller"></i><div class="cl-unroll">${img(src, clothAlt(bands, end))}</div>
    <p class="cl-note">${won ? `All ${n} rounds, finished with a gold hem.` : `${n} round${n === 1 ? '' : 's'}, cut loose where you fell.`}</p>${rolledNote(c.rolled)}</aside>`;
}

const PER_PAGE = 7;
const outcome = (bands: Band[], won: boolean) => {
  const last = bands[bands.length - 1];
  if (!won) return `Fell on Night ${last.n}`;
  if (last.c === 'reck_penalty' || (last.n === 8 && last.h === 2)) return 'Paid in full';
  return last.c?.startsWith('reck_') ? 'Won, then fell to the Moon' : `Won, wove on to Night ${last.n}`;
};
/** How a kept cloth ends: a hem if its last round left the run won. A lost Reckoning or Endless frays past the hem. */
const endOf = (bands: Band[], won: boolean): ClothEnd => {
  const last = bands[bands.length - 1];
  return won && last.n === 8 && last.h === 2 ? 'hem' : 'frayed';
};

/** Records › Cloths: finished runs' cloths, newest first; the picked one large, each band named on hover or focus. */
export function clothsTab(cloths: SavedCloth[], pick: number, page: number, colors: ColorMode): string {
  if (!cloths.length) return '<p class="muted cl-empty">The loom is bare. Finish a run, won or lost, and its cloth is hung here.</p>';
  const pages = Math.ceil(cloths.length / PER_PAGE);
  const at = Math.max(0, Math.min(page, pages - 1));
  const sel = cloths[pick] ? pick : 0;
  const thumbs = cloths.slice(at * PER_PAGE, (at + 1) * PER_PAGE).map((k, i) => {
    const n = at * PER_PAGE + i, bands = unpackBands(k.b), end = endOf(bands, k.won);
    const { src } = picture(bands, { end, colors, max: 30 });
    const name = `${outcome(bands, k.won)}, ${new Date(k.date).toLocaleDateString()}`;
    return `<button class="cl-thumb ${n === sel ? 'on' : ''}" data-act="cloth-pick" data-n="${n}" aria-pressed="${n === sel}" aria-label="${name}. ${clothAlt(bands, end, k.x)}">${img(src, '')}</button>`;
  }).join('');
  const k = cloths[sel], bands = unpackBands(k.b), end = endOf(bands, k.won);
  const { c, src } = picture(bands, { end, colors, before: k.x ?? 0 });
  const zones = c.bands.map((b) => `<span class="cl-band" tabindex="0" role="img" aria-label="${b.label}" style="top:${(b.y / c.h) * 100}%;height:${(b.h / c.h) * 100}%"><span aria-hidden="true">${b.label}</span></span>`).join('');
  return `<div class="cl-records">
    <div class="cl-rack"><i class="cl-roller"></i><div class="cl-thumbs">${thumbs}</div>
      ${pages > 1 ? `<nav class="binder-pager"><button class="btn mini-btn" data-act="rec-page" data-n="${at - 1}" ${at <= 0 ? 'disabled' : ''}>‹ Newer</button><span>Page ${at + 1} of ${pages}</span><button class="btn mini-btn" data-act="rec-page" data-n="${at + 1}" ${at >= pages - 1 ? 'disabled' : ''}>Older ›</button></nav>` : ''}</div>
    <div class="cl-detail">
      <h3>${outcome(bands, k.won)}</h3>
      <p class="muted">${new Date(k.date).toLocaleDateString()} · ${SATCHEL_BY_ID[k.satchelId]?.name ?? k.satchelId}, Debt ${k.debt}<br>Point at a band to see its round.</p>
      <div class="cl-big">${img(src, clothAlt(bands, end, k.x))}${zones}</div>
      ${rolledNote(c.rolled)}
    </div>
  </div>`;
}
