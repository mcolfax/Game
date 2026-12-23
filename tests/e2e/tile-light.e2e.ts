// The light on special tiles (src/ui/tile-light.ts): it is drawn on canvases the tiles carry, so what can go wrong is
// how often. It must rest between swings, hold still under a window and during a Tally (but for a scoring line's flash),
// follow the pointer without touching the page's layout, and stay off below Full motion.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Dttm, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-tile-light'); });
afterAll(async () => { await srv?.close(); });

type W = { __dttm: Dttm; __draws: { at: number; key: string }[] };

/** A round with a full Loom and hand of special tiles, and every drawing on a tile counted. */
async function table(enhs: string[], fx = 'full'): Promise<Page> {
  const ctx = await srv.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const w = window as unknown as W;
    w.__draws = [];
    const put = CanvasRenderingContext2D.prototype.putImageData;
    CanvasRenderingContext2D.prototype.putImageData = function (this: CanvasRenderingContext2D, ...a: unknown[]) {
      const cv = this.canvas as HTMLCanvasElement;
      if (cv.classList?.contains('tile-light')) w.__draws.push({ at: performance.now(), key: `${cv.closest<HTMLElement>('[data-lcell]')?.dataset.lcell ?? 'hand'}:${cv.dataset.light}` });
      return (put as (...x: unknown[]) => void).apply(this, a);
    } as typeof put;
  });
  await page.goto(`${srv.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  await page.mouse.move(2, 2);
  await page.evaluate(([list, motion]) => {
    const d = (window as unknown as W).__dttm;
    const r = d.S.run as unknown as { grid: unknown[]; hand: unknown[]; discards: number };
    const tile = (i: number) => ({ id: 9000 + i, suit: ['coin', 'moon', 'knot'][i % 3], rank: 1 + (i * 4) % 9, enh: list[i % list.length], edition: 'base' });
    d.S.ui.fx = motion; document.documentElement.dataset.motion = motion;
    for (let i = 0; i < 9; i++) r.grid[i] = tile(i);
    r.hand = Array.from({ length: 8 }, (_, i) => tile(20 + i));
    d.render();
  }, [enhs, fx] as [string[], string]);
  return page;
}
const draws = (page: Page, from: number, to: number) => page.evaluate(([a, b]) => (window as unknown as W).__draws.filter((d) => d.at >= a && d.at < b), [from, to]);
const clock = (page: Page) => page.evaluate(() => performance.now());
const ALL = ['gilded', 'glass', 'ember', 'lucky', 'iron', 'inked'];

describe('special tiles catch the light', () => {
  it('swings across, then rests with nothing drawn at all', async () => {
    const page = await table(['gilded', 'glass', 'lucky', 'iron', 'inked']);
    const t0 = await clock(page);
    await page.waitForTimeout(12_500); // a swing (3.4 s), a rest (6 s), and the start of the next
    const all = await draws(page, t0, t0 + 12_500);
    expect(new Set(all.map((d) => d.key)).size, 'every special tile answered').toBeGreaterThanOrEqual(15);
    const times = all.map((d) => d.at), gaps = times.map((t, i) => t - (times[i - 1] ?? t));
    expect(Math.max(...gaps), 'the longest rest').toBeGreaterThan(5000);
    // 12 steps a second at most, for 17 tiles.
    expect(all.length / 12.5).toBeLessThan(17 * 12);
    await page.context().close();
  });

  it('holds still under an open window', async () => {
    const page = await table(['ember']);
    await page.waitForTimeout(500);
    const t0 = await clock(page);
    await page.waitForTimeout(1500);
    expect((await draws(page, t0, t0 + 1500)).length, 'embers breathe').toBeGreaterThan(20);
    await page.click('[data-act="pause"]');
    await page.waitForSelector('.overlay');
    const t1 = (await clock(page)) + 150;
    await page.mouse.move(600, 400);
    await page.waitForTimeout(1500);
    expect(await draws(page, t1, t1 + 1300)).toEqual([]);
    await page.context().close();
  });

  it('follows the pointer, and keeps the drawing when the hand is redrawn', async () => {
    const page = await table(ALL);
    const box = (await page.locator('.cell .tile-light').nth(4).boundingBox())!;
    const pixels = () => page.locator('.cell .tile-light').nth(0).evaluate((c) => (c as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 28, 30).data.join());
    const first = (await page.locator('.cell .tile-light').nth(0).boundingBox())!;
    await page.mouse.move(first.x + first.width * 0.2, box.y);
    await page.waitForTimeout(200);
    const left = await pixels();
    await page.mouse.move(first.x + first.width * 0.9, box.y);
    await page.waitForTimeout(200);
    expect(await pixels()).not.toBe(left);
    // Selecting a tile makes a new element for it: its light is drawn before it is first seen.
    await page.locator('[data-act="hand"]').nth(1).click({ force: true });
    const blank = await page.evaluate(() => [...document.querySelectorAll<HTMLCanvasElement>('#app .tile-light')].filter((c) => !c.getContext('2d')!.getImageData(0, 0, 28, 30).data.some((v) => v)).length);
    expect(blank).toBe(0);
    await page.context().close();
  });

  it('flashes the tiles of a line as it scores, and only those', async () => {
    const page = await table(['gilded']);
    await page.evaluate(() => {
      const w = window as unknown as W & { __lit: { at: number; cell: string }[] };
      w.__lit = [];
      new MutationObserver((ms) => ms.forEach((m) => { const e = m.target as HTMLElement; if (e.dataset.lcell && e.classList.contains('lit')) w.__lit.push({ at: performance.now(), cell: e.dataset.lcell }); })).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
    });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => (window as unknown as { __lit: unknown[] }).__lit.length >= 3, undefined, { timeout: 20_000 });
    await page.waitForTimeout(600);
    const { lit, drawn } = await page.evaluate(() => {
      const w = window as unknown as W & { __lit: { at: number; cell: string }[] };
      const at = w.__lit[0].at;
      return { lit: [...new Set(w.__lit.map((l) => l.cell))], drawn: [...new Set(w.__draws.filter((d) => d.at >= at).map((d) => d.key.split(':')[0]))] };
    });
    expect(drawn.length).toBeGreaterThanOrEqual(3);
    for (const c of drawn) expect(lit).toContain(c);
    await page.context().close();
  });

  it('is a still highlight below Full motion', async () => {
    for (const fx of ['gentle', 'off']) {
      const page = await table(ALL, fx);
      await page.mouse.move(600, 400);
      await page.waitForTimeout(2500);
      const n = await page.evaluate(() => (window as unknown as W).__draws.length);
      const before = await clock(page);
      await page.mouse.move(700, 300);
      await page.waitForTimeout(500);
      expect(await draws(page, before, before + 500), fx).toEqual([]);
      const lit = await page.evaluate(() => [...document.querySelectorAll<HTMLCanvasElement>('#app .tile-light')].filter((c) => c.getContext('2d')!.getImageData(0, 0, 28, 30).data.some((v) => v)).length);
      expect(lit, `${fx}: canvases left lit (${n} drawn before the setting)`).toBe(0);
      await page.context().close();
    }
  });
});
