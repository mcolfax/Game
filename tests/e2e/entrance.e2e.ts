// A Collector's entrance (ui/collector-entrance.ts): it plays once, a press skips it without acting on the round, and
// with Motion Off there is none.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-entrance'); }, 120_000);
afterAll(async () => { await s?.close(); });

type Hook = { S: { run: { hour: number; hand: { id: number }[]; grid: unknown[] } }; render: () => void };

async function collectorRound(settings: Record<string, unknown> = {}): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true, ...settings }))});`);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.evaluate(() => {
    const d = (window as unknown as { __dttm: Hook }).__dttm;
    d.S.run.hour = 2;
    d.render();
  });
  return page;
}
const placed = (page: Page) => page.evaluate(() => (window as unknown as { __dttm: Hook }).__dttm.S.run.grid.filter(Boolean).length);

describe("a Collector's entrance", () => {
  it('reloading in the middle of it brings back the finished round', async () => {
    const page = await collectorRound();
    await page.waitForSelector('#ent');
    await page.reload();
    await page.keyboard.press('Space');
    await page.click('[data-act="continue"]', { timeout: 60_000 });
    await page.waitForSelector('.screen.play .hour-card .boss');
    expect(await page.locator('#ent').count()).toBe(0);
    await page.context().close();
  }, 120_000);

  it('plays once: it ends by itself, and a redraw does not bring it back', async () => {
    const page = await collectorRound();
    expect(await page.locator('#ent .ent-plate b').count()).toBe(1);
    await page.waitForSelector('#ent', { state: 'detached', timeout: 10_000 });
    expect(await page.locator('.screen.play .hour-card .boss').isVisible()).toBe(true);
    await page.evaluate(() => (window as unknown as { __dttm: Hook }).__dttm.render());
    expect(await page.locator('#ent').count()).toBe(0);
    await page.context().close();
  }, 120_000);

  it('a key or a click skips it, and that press does nothing to the round', async () => {
    for (const press of [(p: Page) => p.keyboard.press('1'), (p: Page) => p.mouse.click(640, 700)]) {
      const page = await collectorRound();
      await page.waitForSelector('#ent');
      await press(page);
      expect(await page.locator('#ent').count()).toBe(0);
      expect(await page.locator('html.entering').count()).toBe(0);
      expect(await page.locator('.handbar .tile.selected').count()).toBe(0);
      expect(await placed(page)).toBe(0);
      await page.context().close();
    }
  }, 120_000);

  it('a controller button skips it, and that press does nothing to the round', async () => {
    const page = await collectorRound();
    await page.waitForSelector('#ent');
    await page.evaluate(() => {
      const buttons = Array.from({ length: 16 }, () => ({ pressed: false }));
      Object.assign(window, { padButtons: buttons });
      navigator.getGamepads = () => [{ connected: true, buttons, axes: [0, 0, 0, 0] } as unknown as Gamepad];
      dispatchEvent(new Event('gamepadconnected'));
      buttons[2].pressed = true; // X: Tally / select
    });
    await page.waitForSelector('#ent', { state: 'detached', timeout: 2000 });
    await page.waitForTimeout(200);
    expect(await page.locator('.handbar .tile.selected').count()).toBe(0);
    expect(await placed(page)).toBe(0);
    await page.context().close();
  }, 120_000);

  it('Motion Off skips it altogether', async () => {
    const page = await collectorRound({ fx: 'off' });
    expect(await page.locator('#ent').count()).toBe(0);
    expect(await page.locator('.screen.play .hour-card .boss').isVisible()).toBe(true);
    await page.context().close();
  }, 120_000);
});
