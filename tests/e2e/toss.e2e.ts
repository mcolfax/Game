// Glim's Toss in the real build: the offer in the market before the Collector, Enter / Esc, a click skipping the
// flip, the result, and the market's tithe afterwards. The Wagers setting turns the offer off.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';
import { tossFace } from '../../src/game/toss';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-toss'); }, 120_000);
afterAll(async () => { await s?.close(); });

/** A seed whose Night 3 coin lands on `face`. */
function seed(face: 'heads' | 'tails'): string {
  for (let i = 0; ; i++) if (tossFace(`E2E${i}`, 3) === face) return `E2E${i}`;
}

/** A run in the market before Night 3's Collector, with Glim's Toss on offer. */
async function tossMarket(face: 'heads' | 'tails', settings: Record<string, unknown> = {}, viewport = { width: 1280, height: 800 }): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true, ...settings }))});`);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  await page.evaluate((seedText) => {
    const d = (window as unknown as { __dttm: { S: { run: Record<string, unknown> }; render: () => void; rollShop: (r: unknown) => unknown[] } }).__dttm;
    const r = d.S.run;
    Object.assign(r, { seedText, night: 3, hour: 2, phase: 'shop', gold: 20, toss: { nights: [3], calls: {} } });
    r.shop = d.rollShop(r);
    d.render();
  }, seed(face));
  await page.waitForSelector('.screen.shop');
  return page;
}

const tithe = (page: Page) => page.locator('.mkt-notes .mkt-tithe b').innerText();
const call = (page: Page) => page.evaluate(() => (window as unknown as { __dttm: { S: { run: { toss?: { calls: Record<number, string> } } } } }).__dttm.S.run.toss?.calls[3]);

describe("Glim's Toss", () => {
  it('Enter flips, a click skips the flip, Enter goes back to a market whose tithe is waived', async () => {
    const page = await tossMarket('heads');
    await page.waitForSelector('.toss-overlay .ts-offer');
    expect(await page.locator('.toss h2').first().innerText()).toContain('Double or nothing');
    const before = await tithe(page);
    await page.keyboard.press('Enter');
    expect(await call(page)).toBe('heads');
    await page.waitForSelector('.ts-skipper');
    await page.mouse.click(640, 400);
    await page.waitForSelector('.toss.ts-flip:not(.ts-flying)');
    expect(await page.locator('.ts-result h2').innerText()).toContain('waived');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.toss-overlay', { state: 'detached' });
    expect(before).toContain('$8');
    expect(await tithe(page)).toContain('$0');
    expect(await page.locator('.mkt-notes .mkt-tithe.toss-heads').count()).toBe(1);
  }, 120_000);

  it('tails doubles the tithe; the result waits for "Back to the market"', async () => {
    const page = await tossMarket('tails');
    await page.click('[data-act="toss-flip"]');
    await page.waitForSelector('.toss.ts-flip:not(.ts-flying)', { timeout: 10_000 }); // lands by itself
    expect(await page.locator('.ts-result h2').innerText()).toContain('doubled');
    await page.click('[data-act="toss-done"]');
    await page.waitForSelector('.toss-overlay', { state: 'detached' });
    expect(await tithe(page)).toContain('$16');
  }, 120_000);

  it('Esc says "Not tonight": the tithe stays and Glim does not come back', async () => {
    const page = await tossMarket('heads');
    await page.waitForSelector('.toss-overlay');
    await page.keyboard.press('Escape');
    await page.waitForSelector('.toss-overlay', { state: 'detached' });
    expect(await call(page)).toBe('pass');
    expect(await tithe(page)).toContain('$8');
    await page.evaluate(() => (window as unknown as { __dttm: { render: () => void } }).__dttm.render());
    expect(await page.locator('.toss-overlay').count()).toBe(0);
  }, 120_000);

  it('with Glim’s wagers turned off, no offer appears', async () => {
    const page = await tossMarket('heads', { wagers: false });
    await page.waitForTimeout(300);
    expect(await page.locator('.toss-overlay').count()).toBe(0);
    expect(await tithe(page)).toContain('$8');
  }, 120_000);

  it('with Motion off, the result shows at once', async () => {
    const page = await tossMarket('tails', { fx: 'off' });
    await page.click('[data-act="toss-flip"]');
    await page.waitForSelector('.toss.ts-flip:not(.ts-flying)', { timeout: 2_000 });
    expect(await page.locator('.ts-result h2').innerText()).toContain('doubled');
  }, 120_000);

  it.each([[390, 844], [360, 640], [320, 568]])('on an upright phone both buttons can be tapped, and the stamp stays on the screen, clear of the figures (%ix%i)', async (width, height) => {
    for (const face of ['heads', 'tails'] as const) {
      const page = await tossMarket(face, { fx: 'off' }, { width, height });
      await page.click('[data-act="toss-pass"]', { trial: true, timeout: 5_000 }); // (scrolls to it if it must)
      await page.click('[data-act="toss-flip"]', { timeout: 5_000 });
      await page.waitForSelector('.toss.ts-flip:not(.ts-flying) .ts-stamp');
      await page.waitForTimeout(300);
      const box = (sel: string) => page.locator(sel).evaluate((e) => { const b = e.getBoundingClientRect(); return { left: b.left, right: b.right, top: b.top, bottom: b.bottom }; });
      const stamp = await box('.toss .ts-stamp'), figure = await box('.toss .ts-val .v2');
      expect(stamp.left, face).toBeGreaterThanOrEqual(0);
      expect(stamp.right, face).toBeLessThanOrEqual(width);
      expect(stamp.bottom, face).toBeLessThanOrEqual(figure.top);
      expect((await box('.toss .ts-card')).right, face).toBeLessThanOrEqual(width);
      await page.context().close();
    }
  }, 120_000);
});
