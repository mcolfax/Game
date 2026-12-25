// The short labels on buttons ("Hear Wilbur"): never the browser's own bubble, which the game can't close, and off unless
// Settings > Accessibility > Hover labels is on.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, marketPage, type Dttm, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-labels'); }, 120_000);
afterAll(async () => { await s?.close(); });

const over = async (page: Page, sel: string) => {
  const b = (await page.locator(sel).first().boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 });
};
/** What the browser would show in its own bubble for the element under the mouse. */
const nativeLabel = (page: Page) => page.evaluate(() => [...document.querySelectorAll(':hover')].map((e) => e.getAttribute('title')).filter(Boolean));
const tip = (page: Page) => page.locator('#tip-root.show');
const redraw = (page: Page) => page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.render());
/** Buy the Fortune Pack from the keyboard's side of things: the mouse stays where it is. */
const openPack = async (page: Page) => {
  await page.evaluate(() => {
    const i = (window as unknown as { __dttm: Dttm }).__dttm.S.run.shop.findIndex((it) => it.kind === 'pack');
    document.querySelector<HTMLElement>(`[data-act="ware"][data-i="${i}"]`)!.click();
    document.querySelector<HTMLElement>(`[data-act="buy"][data-i="${i}"]`)!.click();
  });
  await page.waitForSelector('.pack-overlay');
};

describe('hover labels', () => {
  it('are off by default: resting on Wilbur, or a disabled button, shows nothing, and the title comes back after', async () => {
    const page = await marketPage(s);
    await over(page, '.merchant-pic');
    expect(await nativeLabel(page)).toEqual([]);
    await redraw(page);
    expect(await nativeLabel(page)).toEqual([]); // the redraw does not bring it back under a resting mouse
    await page.waitForTimeout(700);
    expect(await tip(page).count()).toBe(0);
    await openPack(page);
    expect(await nativeLabel(page)).toEqual([]);
    await page.mouse.move(2, 2);
    expect(await page.locator('.merchant-pic').getAttribute('title')).toBeTruthy();
    await page.context().close();

    const poor = await marketPage(s);
    await poor.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.gold = 0; d.render(); });
    expect(await poor.locator('[data-act="eraser"]').isDisabled()).toBe(true);
    await over(poor, '[data-act="eraser"]');
    expect(await nativeLabel(poor)).toEqual([]);
    await poor.context().close();
  }, 120_000);

  it('switched on in Settings, show in the game\'s own box, and go when a pack opens', async () => {
    const page = await marketPage(s);
    await page.click('[data-act="pause"]');
    await page.click('.pause [data-act="settings"]');
    await page.click('[data-act="settings-tab"][data-id="access"]');
    const row = page.locator('.set-row', { hasText: 'Hover labels' });
    expect(await row.locator('[aria-pressed="true"], [aria-checked="true"], .on').first().innerText()).toBe('Off');
    await row.getByText('On', { exact: true }).click();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('dttm.settings')!).labels)).toBe(true);
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#app .overlay', { state: 'detached' });

    await over(page, '.merchant-pic');
    await tip(page).waitFor();
    expect(await tip(page).innerText()).toMatch(/Wilbur|more to say/);
    expect(await nativeLabel(page)).toEqual([]);
    await openPack(page);
    await page.waitForTimeout(700);
    expect(await tip(page).count()).toBe(0);
    await page.context().close();
  }, 120_000);
});
