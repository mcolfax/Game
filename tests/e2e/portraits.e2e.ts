import { it, expect, beforeAll, afterAll, describe } from 'vitest';
import { serve, marketPage, type Served } from './helpers';
import { wagerKind } from '../../src/game/wagers';
import { tossFace } from '../../src/game/toss';

// Glim and Wilbur are drawn 104 art pixels across: every screen shows them at 1x or 2x, never stretched between.
let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-portraits'); }, 120_000);
afterAll(async () => { await s?.close(); });

type Page = Awaited<ReturnType<typeof marketPage>>;
type Dttm = { S: { run: Record<string, unknown> }; render(): void; startHour(r: unknown): void };
const sizes = (page: Page, sel: string) => page.evaluate((q) => [...document.querySelectorAll<HTMLElement>(q)].map((e) => e.offsetWidth), sel);
const coldHands = Array.from({ length: 500 }, (_, i) => `E2EPORT${i}`).find((x) => wagerKind(x, 2, 0, null) === 'coldHands')!;
const tails = Array.from({ length: 50 }, (_, i) => `E2EPORT${i}`).find((x) => tossFace(x, 3) === 'tails')!;

describe.each([[1440, 900, 208, 208, 208], [1280, 800, 208, 104, 208], [844, 390, 208, 104, 208], [390, 844, 104, 104, 104], [360, 640, 104, 104, 104]])('portraits at %i x %i', (width, height, wilbur, offered, tossed) => {
  it('are shown at a whole-number scale, one face at a time', async () => {
    const page = await marketPage(s, { width, height });
    expect(await sizes(page, '.merchant-face')).toEqual([wilbur]);
    // a short stall may hide his coat, never his chin (150 of 208 down)
    expect(await page.locator('.merchant-face').evaluate((e) => (e as HTMLElement).offsetHeight / (e as HTMLElement).offsetWidth)).toBeGreaterThan(150 / 208);
    // he stands on the counter: a gap under him shows where his picture ends, as if he were cut off
    const at = await page.evaluate(() => {
      const box = (q: string) => document.querySelector(q)!.getBoundingClientRect();
      const back = document.querySelector<HTMLElement>('.stall-back')!, b = box('.stall-back'), f = box('.merchant-face');
      const tags = parseFloat(getComputedStyle(back, '::after').height) * (b.height / back.offsetHeight);
      return { gap: b.bottom - tags - f.bottom, nose: f.left + f.width * 0.54, good: box('.stall .ware-art').left };
    });
    expect(Math.abs(at.gap)).toBeLessThan(2);
    expect(at.good).toBeGreaterThan(at.nose); // and the first good leaves his face in view
    // his picture never makes his bubble scroll, which would shrink what he says
    await page.locator('.merchant-pic').click({ force: true, position: { x: 40, y: 40 } });
    expect(await page.locator('.merchant-face').evaluate((e) => e.getBoundingClientRect().bottom <= e.closest('.merchant-bubble')!.getBoundingClientRect().bottom + 1)).toBe(true);

    await page.evaluate((seed) => {
      const d = (window as unknown as { __dttm: Dttm }).__dttm;
      Object.assign(d.S.run, { seedText: seed, night: 2, hour: 0, gold: 9 }); d.startHour(d.S.run); d.render();
    }, coldHands);
    await page.waitForSelector('.wager-overlay .wg-offer');
    expect(await sizes(page, '.wg-offer .wg-por img')).toEqual([offered]);
    expect(await sizes(page, '.wg-offer .wg-por')).toEqual([offered]); // all of him: the frame crops nothing
    await page.waitForTimeout(800);
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    await page.keyboard.press('1'); await page.keyboard.press('s');
    await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.target = 0; d.render(); });
    await page.keyboard.press('Space');
    await page.waitForSelector('.wg-card.wg-won', { timeout: 30_000 });
    expect(await sizes(page, '.wg-card .wg-por img')).toEqual([208, 208]);
    // the second face hides the first, which would otherwise show through it (he once had four antennae)
    expect(await page.locator('.wg-card .wg-p2').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(26, 18, 48)');
    await page.context().close();

    const toss = await marketPage(s, { width, height });
    await toss.evaluate((seed) => {
      const d = (window as unknown as { __dttm: Dttm }).__dttm;
      Object.assign(d.S.run, { seedText: seed, night: 3, hour: 2, phase: 'shop', gold: 20, toss: { nights: [3], calls: {} } }); d.render();
    }, tails);
    await toss.waitForSelector('.toss-overlay .ts-offer');
    expect(await sizes(toss, '.ts-por img')).toEqual([tossed]);
    expect(await sizes(toss, '.ts-por')).toEqual([tossed]);
    await toss.context().close();
  }, 180_000);
});
