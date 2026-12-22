// The game has five sizes of type (--t13 to --t36, src/style.css). The stylesheets may use no other font size, except
// for the few things listed below, which are pictures or big moments rather than text to be read.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dir = new URL('../src/', import.meta.url);
const sheets = readdirSync(dir).filter((f) => f.endsWith('.css') && f !== 'fonts.css');
const css = (f: string) => readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

/** Selectors that may set their own size. Matched against the selector of the rule that sets it. */
const EXEMPT: RegExp[] = [
  /\.title h1$/, // the logo
  // Glyphs used as pictures: suit marks, icon fallbacks, arrows, stars and the like.
  /(\.tg|-glyph(\.star)?|\.fg|\.bg|\.imp|\.sg|\.seal|\.fare-mark|\.cm-ar|\.fortune-fly|\.coach::before|\.fb-star|\.wg-arrow|\.wg-tick|\.ws-icon|\.coin-fallback|\.merchant-face\.fallback|\.merchant-bang|\.sat-big|\.pic \.g|\.bi-icon|\.cab-hero|\.goal-pic)$/,
  // Digits and marks drawn on a tile, a die or a rack: part of the drawing.
  /(\.tval i|\.rub|\.rmark|\.slot-lv|\.tfx-die b|\.rootbadge|\.stk-n)$/,
  // Large moments already bigger than 36 on purpose: the count's plates and total, entrance names, the wager and toss figures.
  /(\.ct-plate|\.ct-total|\.ct-trinket \.tg|\.ent-plate b|\.wg-big|\.ts-val b)$/,
];

/** Every font size set in a sheet, with the selector it belongs to. */
function sizes(text: string): { sel: string; size: string }[] {
  const out: { sel: string; size: string }[] = [];
  // Innermost blocks only: an @media or nesting wrapper is stepped over, and its rules are matched on their own.
  for (const m of text.matchAll(/([^{};]+)\{([^{}]*)(?=[{}])/g)) {
    const sel = m[1].trim().replace(/\s+/g, ' ');
    for (const d of m[2].matchAll(/(?:^|;)\s*(font-size|font)\s*:\s*([^;]+)/g)) out.push({ sel, size: d[2].trim() });
  }
  return out;
}

/** A size from the scale (an entrance's may grow with its board, never under it), or none of its own. */
const onScale = (v: string) => /var\(--t(13|15|18|24|36)\)/.test(v) || /^(inherit|0)$/.test(v);

describe('type scale', () => {
  it.each(sheets)('%s uses only the five sizes', (f) => {
    const raw = sizes(css(f)).filter((s) => !onScale(s.size) && !s.sel.split(',').every((one) => EXEMPT.some((re) => re.test(one.trim()))));
    expect(raw.map((s) => `${s.sel} { ${s.size} }`)).toEqual([]);
  });

  it('defines the five sizes once, with the floor built in', () => {
    const all = sheets.map(css).join('\n');
    expect(css('style.css')).toContain('--t13: max(calc(13 * var(--spx, 1px)), .767rem); --t15: max(calc(15 * var(--spx, 1px)), .885rem);');
    expect(sheets.filter((f) => /--t13\s*:/.test(css(f)))).toEqual(['style.css']);
    expect(all).not.toMatch(/font-size:\s*[\d.]+em\b/);
  });
});
