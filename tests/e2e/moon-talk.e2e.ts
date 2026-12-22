// The Moon's chatter on the title screen, in the real build (ui/moon-talk.ts): one line per menu item each time the
// menu opens, so pointing at an item again repeats it instead of running through her lines; reopening the menu brings
// a new one.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-moon'); }, 120_000);
afterAll(async () => { await s?.close(); });

async function menu(): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true }))});`);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.waitForSelector('.dawn-list .dawn-item');
  return page;
}

const item = (page: Page, talk: string) => page.locator(`.dawn-list .dawn-item[data-talk="${talk}"]`).first();
async function point(page: Page, talk: string): Promise<string> {
  await item(page, talk).hover();
  await page.waitForFunction((k) => document.querySelector('.dawn-bubble.show') && document.querySelector('.dawn-item.cur')?.getAttribute('data-talk') === k, talk);
  await page.waitForTimeout(400); // past the dwell
  return page.locator('.dawn-bubble p').innerText();
}

describe("The Moon's menu chatter", () => {
  it('says one line per item while the menu is open, and a new one when it opens again', async () => {
    const page = await menu();
    const [a, b] = await page.$$eval('.dawn-list .dawn-item[data-talk]', (els) => els.slice(0, 2).map((e) => e.getAttribute('data-talk')!));
    const first = await point(page, a);
    expect(first.length).toBeGreaterThan(0);
    const other = await point(page, b);
    expect(other).not.toBe(first);
    expect(await point(page, a)).toBe(first); // back to the first item: the same line
    await page.mouse.move(5, 5);
    await page.waitForSelector('.dawn-bubble:not(.show)', { timeout: 8000 }); // the bubble fades by itself
    expect(await point(page, a)).toBe(first); // still the same line
    // Leave the menu and come back: she has something new to say.
    await page.click('.dawn-list .dawn-item[data-act="records"]');
    await page.click('[data-act="menu"]');
    await page.waitForSelector('.dawn-list .dawn-item');
    expect(await point(page, a)).not.toBe(first);
  }, 120_000);

  it('draws the Moon at a whole multiple of her art, and never changes her face as the player points at rows', async () => {
    const page = await menu();
    const moon = () => page.$eval('.night-moon', (e) => { const r = e.getBoundingClientRect(); return { src: (e as HTMLImageElement).src, w: r.width * devicePixelRatio, art: (e as HTMLImageElement).naturalWidth }; });
    for (const [width, height] of [[1440, 900], [1280, 800], [1280, 600], [1024, 768]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(300);
      const m = await moon();
      expect(Math.abs(m.w / m.art - Math.round(m.w / m.art)), `${width}x${height}: ${m.w}px`).toBeLessThan(0.01);
    }
    const before = await moon();
    for (const row of ['daily', 'training', 'rules']) await point(page, row);
    expect((await moon()).src).toBe(before.src);
  }, 120_000);
});

describe("New Run's cabinet", () => {
  it('stands the picked satchel on the counter, reads a locked one without choosing it, and begins with the pick', async () => {
    const page = await menu();
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.profile.unlocks.push('satchel:tide'); d.S.profile.maxDebt = 3; });
    await page.click('[data-act="setup"]');
    expect(await page.locator('.satchels .satchel').count()).toBe(13);
    const name = () => page.locator('.satchel-detail b').innerText();
    await page.click('.satchel[data-id="tide"]');
    expect(await name()).toBe('Tide Satchel');
    expect(await page.$eval('.satchel[data-id="tide"] .sat-pic', (e) => getComputedStyle(e).visibility)).toBe('hidden'); // its niche is empty
    await page.click('.satchel[data-id="collector"]');
    expect(await page.locator('.satchel-detail').innerText()).toMatch(/Locked[\s\S]*Unlock: Win on Debt 4[\s\S]*Begin takes the Tide Satchel/);
    expect(await page.getAttribute('.satchel[data-id="tide"]', 'aria-pressed')).toBe('true');
    // Choosing a Debt never moves anything: the rules box is already as tall as the longest list open.
    const top = () => page.$eval('.counter', (e) => e.getBoundingClientRect().top);
    const before = await top();
    await page.click('[data-act="pick-debt"][data-lv="3"]');
    expect(await top()).toBe(before);
    expect(await page.locator('.debt-rules p').first().innerText()).toContain('Burn every round');
    await page.click('[data-act="start"]');
    await page.waitForSelector('.handbar');
    expect(await page.evaluate(() => { const r = (window as any).__dttm.S.run; return [r.satchelId, r.debt]; })).toEqual(['tide', 3]);
  }, 120_000);

  it('holds still when Motion is off', async () => {
    const page = await menu();
    const frame = () => page.$eval('canvas.night-back', (c) => (c as HTMLCanvasElement).toDataURL());
    const moves = async () => { const a = await frame(); await page.waitForTimeout(1500); return (await frame()) !== a; };
    expect(await moves()).toBe(true);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.ui.fx = 'off'; d.render(); });
    expect(await moves()).toBe(false);
  }, 60_000);
});
