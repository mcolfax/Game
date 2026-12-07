// Esc (a controller's B) closes whatever description box is open, and poking Wilbur redraws only his bubble.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serve, marketPage, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-close'); }, 120_000);
afterAll(async () => { await s?.close(); });

describe('Night Market descriptions', () => {
  it('Esc closes a ware, a Fortune and a Spirit/trinket details box', async () => {
    const page = await marketPage(s);
    const open = () => page.evaluate(() => document.querySelectorAll('.ware-pop, .fortune-panel, #tip-root.show').length);
    await page.locator('.screen.shop [data-act="ware"]').first().click({ force: true });
    expect(await open()).toBeGreaterThan(0);
    await page.keyboard.press('Escape');
    expect(await open()).toBe(0);
    const fortune = page.locator('[data-act="fortune"]').first();
    if (await fortune.count()) {
      await fortune.click({ force: true });
      expect(await open()).toBeGreaterThan(0);
      await page.keyboard.press('Escape');
      expect(await open()).toBe(0);
    }
    const slot = page.locator('[data-act="spirit-slot"]').first();
    if (await slot.count()) {
      await slot.click({ force: true });
      expect(await open()).toBeGreaterThan(0);
      await page.keyboard.press('Escape');
      expect(await open()).toBe(0);
    }
  }, 120_000);

  it('Wilbur is drawn once, in the title row', async () => {
    const page = await marketPage(s);
    const where = await page.evaluate(() => [...document.querySelectorAll('.merchant-bubble')].map((e) => e.parentElement?.className));
    expect(where).toEqual(['market-head']);
  }, 120_000);

  it('poking Wilbur changes his line without redrawing the rest of the market', async () => {
    const page = await marketPage(s);
    await page.evaluate(() => { for (const el of document.querySelectorAll('.screen.shop .ware-slot, .screen.shop .btn')) (el as unknown as { __kept: boolean }).__kept = true; });
    const before = await page.locator('.merchant-bubble p').innerText();
    for (let i = 0; i < 4; i++) await page.locator('.merchant-pic').click({ force: true });
    const after = await page.locator('.merchant-bubble p').innerText();
    expect(after).not.toBe(before);
    const lost = await page.evaluate(() => [...document.querySelectorAll('.screen.shop .ware-slot, .screen.shop .btn')].filter((el) => !(el as unknown as { __kept?: boolean }).__kept).length);
    expect(lost).toBe(0);
  }, 120_000);

  it('clicking wares updates the market in place (no whole-screen rebuild)', async () => {
    const page = await marketPage(s);
    await page.evaluate(() => { for (const el of document.querySelectorAll('.screen.shop *')) (el as unknown as { __kept: boolean }).__kept = true; });
    const n = await page.evaluate(() => document.querySelectorAll('.screen.shop *').length);
    for (const i of [0, 1, 4, 0]) {
      await page.locator('.screen.shop [data-act="ware"]').nth(i).click({ force: true });
      const lost = await page.evaluate(() => [...document.querySelectorAll('.screen.shop img, .screen.shop .ware-slot, .screen.shop .mkt-main')].filter((el) => !(el as unknown as { __kept?: boolean }).__kept).map((e) => e.className || e.tagName));
      expect(lost, `after clicking ware ${i + 1}`).toEqual([]);
    }
    expect(n).toBeGreaterThan(50);
  }, 120_000);
});
