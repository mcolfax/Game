// The Moon's chatter on the title screen, in the real build (ui/moon-talk.ts): one line per menu item each time the
// menu opens, so pointing at an item again repeats it instead of running through her lines; reopening the menu brings
// a new one.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';
import { SATCHEL_STAND } from '../../src/ui/night-sky';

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
  await page.waitForFunction((k) => document.querySelector('.dawn-item.cur')?.getAttribute('data-talk') === k, talk);
  await page.waitForTimeout(400); // past the dwell
  return page.locator('.dawn-say').innerText();
}

describe("The Moon's menu chatter", () => {
  it('says one line per item while the menu is open, and a new one when it opens again', async () => {
    const page = await menu();
    expect((await page.locator('.dawn-say').innerText()).length).toBeGreaterThan(0); // she opens with a line
    const [a, b] = await page.$$eval('.dawn-list .dawn-item[data-talk]', (els) => els.slice(0, 2).map((e) => e.getAttribute('data-talk')!));
    const first = await point(page, a);
    expect(first.length).toBeGreaterThan(0);
    const other = await point(page, b);
    expect(other).not.toBe(first);
    expect(await point(page, a)).toBe(first); // back to the first item: the same line
    expect(await point(page, a)).toBe(first); // still the same line
    // A row only brushed past on the way back to this one is not spoken about.
    await item(page, b).hover();
    await item(page, a).hover();
    await page.waitForTimeout(400);
    expect(await page.locator('.dawn-say').innerText()).toBe(first);
    // Leave the menu and come back: she has something new to say.
    await page.click('.dawn-list .dawn-item[data-act="records"]');
    await page.click('[data-act="menu"]');
    await page.waitForSelector('.dawn-list .dawn-item');
    expect(await point(page, a)).not.toBe(first);
  }, 120_000);

  it('nothing moves while she talks, a saved run shows its night, and her face never changes', async () => {
    const page = await menu();
    await page.evaluate(() => {
      const d = (window as any).__dttm;
      const r = d.newRun({ seedText: 'MOONTALK', satchelId: 'plain', debt: 1 });
      r.night = 2; localStorage.setItem('dttm.run', JSON.stringify(r)); d.render();
    });
    expect(await page.locator('.dawn-item[data-act="continue"]').innerText()).toContain('Night 2');
    expect(await page.locator('.dawn-nights .done').count()).toBe(1);
    const look = () => page.evaluate(() => [...document.querySelectorAll('.dawn-head, .dawn-moon, .dawn-item, .dawn-foot')].map((e) => {
      const r = e.getBoundingClientRect(); return `${r.x},${r.y},${r.width},${r.height},${(e as HTMLImageElement).src ?? ''}`;
    }));
    for (const [width, height] of [[1440, 900], [1280, 600], [844, 390]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(300);
      const before = await look();
      for (const row of ['daily', 'weekly', 'rules']) {
        await point(page, row);
        expect(await look(), `${row} at ${width}x${height}`).toEqual(before);
        expect(await page.$eval('.dawn-say', (e) => e.scrollHeight - e.clientHeight), `${row}'s line fits`).toBeLessThan(2);
      }
    }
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

  it('stands every satchel on the counter, on whole pixels', async () => {
    const page = await menu();
    await page.click('[data-act="setup"]');
    for (const [width, height] of [[1440, 900], [1280, 800], [667, 375]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(300);
      for (const [id, [foot]] of Object.entries(SATCHEL_STAND)) {
        const at = await page.evaluate(async (id) => {
          const d = (window as any).__dttm;
          d.S.profile.unlocks.push(`satchel:${id}`); d.S.ui.setup.satchelId = id; d.render();
          const img = document.querySelector<HTMLImageElement>('.sat-big img')!;
          await img.decode();
          for (const a of img.getAnimations()) a.finish(); // it is set down with a small hop
          const c = document.createElement('canvas'); c.width = c.height = 128;
          const g = c.getContext('2d')!; g.drawImage(img, 0, 0);
          const a = g.getImageData(0, 0, 128, 128).data;
          let low = 127;
          while (low && !a.some((v, i) => i % 4 === 3 && v > 0 && i >> 9 === low)) low--;
          const r = img.getBoundingClientRect(), cv = document.querySelector<HTMLCanvasElement>('canvas.night-back')!;
          return { low, x: r.left, y: r.top, dot: r.width / 128, debts: document.querySelector('.debt')!.getBoundingClientRect().top, counter: document.querySelector('.counter')!.getBoundingClientRect().top, block: cv.getBoundingClientRect().width / cv.width };
        }, id);
        const where = `${id} at ${width}x${height}`;
        // The charms of these two hang below the bag; every other drawing stands on its lowest pixel.
        if (id === 'festival' || id === 'lantern') expect(foot, where).toBeLessThan(at.low + 1);
        else expect(foot, where).toBe(at.low + 1);
        const down = (at.y + foot * at.dot - at.counter) / at.block; // scene pixels below the counter's back edge (its top is 9 deep)
        expect(down, where).toBeGreaterThan(2.5);
        expect(down, where).toBeLessThan(5.5);
        expect(at.y + (at.low + 1) * at.dot, where).toBeLessThan(at.debts); // no charm hangs over the Debt buttons
        for (const v of [at.x, at.y, at.dot]) expect(Math.abs(v - Math.round(v)), where).toBeLessThan(0.05);
      }
    }
  }, 120_000);

  it('keeps the stars out from behind the words on an upright phone', async () => {
    const page = await menu();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => document.querySelector<HTMLElement>('#turn-phone [data-turn="upright"]')?.click());
    await page.click('[data-act="setup"]');
    await page.waitForTimeout(300);
    const seen = await page.evaluate(() => {
      const cv = document.querySelector<HTMLCanvasElement>('canvas.night-back')!, g = cv.getContext('2d')!, c = cv.getBoundingClientRect(), k = cv.width / c.width;
      const stars = (x: number, y: number, w: number, h: number) => {
        const a = g.getImageData(x, y, w, h).data;
        let n = 0;
        for (let i = 0; i < a.length; i += 4) if (['109,100,164', '239,230,210', '255,217,138'].includes([a[i], a[i + 1], a[i + 2]].join())) n++;
        return n;
      };
      const behind = ['.cabinet .sub', '.sat-text'].map((sel) => {
        const b = document.querySelector(sel)!.getBoundingClientRect();
        return b.height ? stars(Math.floor((b.left - c.left) * k), Math.floor((b.top - c.top) * k), Math.ceil(b.width * k), Math.ceil(b.height * k)) : -1;
      });
      return { behind, all: stars(0, 0, cv.width, cv.height) };
    });
    expect(seen.behind).toEqual([0, 0]);
    expect(seen.all).toBeGreaterThan(0);
  }, 60_000);

  it('holds still when Motion is off', async () => {
    const page = await menu();
    await page.click('[data-act="setup"]');
    const frame = () => page.$eval('canvas.night-back', (c) => (c as HTMLCanvasElement).toDataURL());
    const moves = async () => { const a = await frame(); await page.waitForTimeout(1500); return (await frame()) !== a; };
    expect(await moves()).toBe(true);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.ui.fx = 'off'; d.render(); });
    expect(await moves()).toBe(false);
  }, 60_000);
});
