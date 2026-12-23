// The line drawn through the tiles when a pattern scores (traceLine in ui/juice.ts) runs through their centres: measured
// on the page for all eight lines, on every stage, at any border width of the Loom, and while the screen shakes.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-trace'); });
afterAll(async () => { await srv?.close(); });

type Case = { at: [number, number]; border?: string; shake?: boolean };
const CASES: Case[] = [
  { at: [1440, 900] }, // the full stage, unscaled
  { at: [2560, 1440] }, // scaled up
  { at: [1280, 800] }, // a Steam Deck
  { at: [1366, 768] },
  { at: [844, 390] }, // a small phone on its side, scaled down
  { at: [390, 844] }, // an upright phone: no stage, a thinner border
  { at: [412, 915] }, // and one whose cells are not whole pixels
  { at: [1440, 900], border: '0' },
  { at: [844, 390], border: '3px 5px 17px 11px' },
  { at: [1440, 900], shake: true },
  { at: [844, 390], shake: true },
];

it.each(CASES)('runs through the tile centres: $at border $border shake $shake', async ({ at: [width, height], border, shake }) => {
  const page = await marketPage(srv, { width, height });
  if (border) await page.addStyleTag({ content: `.loom { border-width: ${border} !important; }` });
  await page.evaluate(() => {
    const d = (window as any).__dttm, r = d.S.run;
    r.phase = 'play'; r.target = 1e6; r.trinkets = []; d.S.ui.speed = 1;
    // A Lo Shu square: its reveal draws all eight lines.
    const ranks = [2, 7, 6, 9, 5, 1, 4, 3, 8], suits = ['coin', 'moon', 'knot'];
    ranks.forEach((rank, i) => { r.grid[i] = { ...r.drawPile[i], suit: suits[i % 3], rank, spirit: undefined }; });
    r.drawPile = r.drawPile.slice(9);
    d.render();
  });
  await page.waitForTimeout(500);
  // Where each tile rests in its cell (on some stages it is taller than the cell and sits low). While a line scores its
  // tiles hop, so the line is measured against this place in the cell instead of the moving tile.
  await page.evaluate(() => {
    (window as any).__rest = [...Array(9).keys()].map((c) => {
      const a = document.querySelector(`[data-lcell="${c}"]`)!.getBoundingClientRect(), b = document.querySelector(`[data-lcell="${c}"] .tile`)!.getBoundingClientRect();
      return [b.left + b.width / 2 - a.left, b.top + b.height / 2 - a.top];
    });
  });
  await page.evaluate((shaking) => {
    const w = window as any, off: Record<string, number> = {};
    w.__off = off; w.__moved = 0;
    // On top of the game's own jolts, keep the play area moving, and have the window report a new size mid-Tally, which
    // makes rects.ts drop the positions it took and measure again while everything moves.
    if (shaking) document.querySelector('.play')!.animate([{ translate: '-14px 9px' }, { translate: '14px -9px' }], { duration: 130, iterations: Infinity, direction: 'alternate' });
    const LINES: Record<string, number[]> = { r0: [0, 1, 2], r1: [3, 4, 5], r2: [6, 7, 8], c0: [0, 3, 6], c1: [1, 4, 7], c2: [2, 5, 8], d0: [0, 4, 8], d1: [2, 4, 6] };
    const mid = (e: Element) => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    let x0: number | null = null, threads = 0;
    const look = () => {
      const cells = (w.__rest as number[][]).map(([x, y], c) => { const b = document.querySelector(`[data-lcell="${c}"]`)!.getBoundingClientRect(); return [b.left + x, b.top + y]; });
      x0 ??= cells[0][0];
      w.__moved = Math.max(w.__moved, Math.abs(cells[0][0] - x0));
      const wraps = [...document.querySelectorAll('.thread-wrap')];
      for (const wrap of wraps) {
        // The wrapper is a point at the line's start, and the core stroke is centred on the line.
        const a = mid(wrap), m = mid(wrap.children[1]), dx = m[0] - a[0], dy = m[1] - a[1], half = Math.hypot(dx, dy);
        // How far each of a line's three centres is from the stroke, and the middle one from its middle.
        const miss = (l: number[]) => Math.max(...l.map((c) => Math.abs((cells[c][0] - a[0]) * dy - (cells[c][1] - a[1]) * dx) / half), Math.hypot(cells[l[1]][0] - m[0], cells[l[1]][1] - m[1]));
        const [id, by] = Object.entries(LINES).map(([k, l]) => [k, miss(l)] as const).sort((p, q) => p[1] - q[1])[0];
        off[id] = Math.max(off[id] ?? 0, by);
      }
      if (shaking && wraps.length > threads) { threads = wraps.length; dispatchEvent(new Event('resize')); }
      requestAnimationFrame(look);
    };
    look();
    document.querySelector<HTMLElement>('[data-act="tally"]')!.click();
  }, !!shake);
  await page.waitForFunction(() => Object.keys((window as any).__off).length === 8, undefined, { timeout: 60_000 });
  const m = await page.evaluate(() => {
    const loom = document.querySelector<HTMLElement>('.loom')!, screen = document.querySelector<HTMLElement>('.screen.play')!;
    return { off: (window as any).__off as Record<string, number>, moved: (window as any).__moved as number, k: loom.getBoundingClientRect().width / loom.offsetWidth, border: [loom.clientLeft, loom.clientTop], screen: [screen.clientLeft, screen.clientTop] };
  });
  const worst = Math.max(...Object.values(m.off));
  if (process.env.TRACE_LOG) console.log(width, height, JSON.stringify(m));
  if (shake) expect(m.moved).toBeGreaterThan(5);
  // The browser rounds layout positions to whole pixels, so up to one layout pixel is rounding; the Loom's thinnest border is 4.
  expect(worst).toBeLessThan(Math.max(1, m.k));
  await page.context().close();
});
