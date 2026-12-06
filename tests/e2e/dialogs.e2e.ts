// Windows are real dialogs: named, modal, keyboard-contained, and focus goes back to what opened them.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { marketPage as openMarket, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-dialogs'); });
afterAll(async () => { await srv?.close(); });

describe('dialogs', () => {
  it('names the window, keeps Tab inside it, hides the page behind it and returns focus on close', async () => {
    const page = await openMarket(srv);
    await page.focus('[data-act="patterns"], [data-act="bag"], .side-btn');
    const opener = await page.evaluate(() => document.activeElement?.getAttribute('data-act'));
    await page.evaluate(() => (document.activeElement as HTMLElement).click());
    await page.waitForSelector('.overlay > .sheet[role="dialog"]');
    const sheet = await page.evaluate(() => {
      const s = document.querySelector('.overlay > .sheet')!;
      return { modal: s.getAttribute('aria-modal'), label: s.getAttribute('aria-label'), inside: s.contains(document.activeElement), behind: document.querySelector('#app > :first-child')?.hasAttribute('inert') };
    });
    expect(sheet.modal).toBe('true');
    expect(sheet.label).toBeTruthy();
    expect(sheet.inside).toBe(true);
    expect(sheet.behind).toBe(true);
    for (let i = 0; i < 40; i++) await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.querySelector('.overlay > .sheet')?.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.overlay > .sheet'));
    expect(await page.evaluate(() => document.activeElement?.getAttribute('data-act'))).toBe(opener);
  });
});
