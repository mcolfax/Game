// Touch input on a Steam Deck sized screen: a finger is not a mouse, so a tap can be slow, or wobble a little.
// Every one of these must still pick the tile up.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build, preview, type PreviewServer } from 'vite';
import { chromium, type Browser } from 'playwright';

let server: PreviewServer;
let browser: Browser;
let url = '';
beforeAll(async () => {
  await build({ logLevel: 'silent', build: { outDir: 'dist-e2e-touch', emptyOutDir: true } });
  server = await preview({ logLevel: 'silent', build: { outDir: 'dist-e2e-touch' }, preview: { port: 0 } });
  url = (server.resolvedUrls?.local[0] ?? '').replace(/\/$/, '');
  browser = await chromium.launch();
});
afterAll(async () => {
  await browser?.close();
  await new Promise<void>((r) => (server ? server.httpServer.close(() => r()) : r()));
});

describe('touch taps on a tile in the hand', () => {
  it('select it however the finger lands', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(`${url}/?e2e`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await page.tap('[data-act="skip-welcome"]');
    await page.tap('[data-act="setup"]');
    await page.tap('[data-act="start"]');
    await page.waitForSelector('.handbar');
    await page.waitForTimeout(1500);

    const touch = async (x: number, y: number, o: { dx?: number; dy?: number; hold?: number }) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      for (let i = 1; i <= 3 && (o.dx || o.dy); i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + ((o.dx ?? 0) * i) / 3, y: y + ((o.dy ?? 0) * i) / 3 }] });
      }
      await page.waitForTimeout(o.hold ?? 60);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(250);
    };
    const cases: [string, { dx?: number; dy?: number; hold?: number }][] = [
      ['clean tap', {}],
      ['wobbly tap (6px)', { dx: 6, dy: 4 }],
      ['wobbly tap (12px)', { dx: 12, dy: 8 }],
      ['wobbly tap (15px)', { dx: 15, dy: 5 }],
      ['slow tap (500ms)', { hold: 500 }],
      ['slow wobbly tap', { dx: 8, hold: 500 }],
    ];
    const failed: string[] = [];
    for (const [name, o] of cases) {
      await page.evaluate(() => { const d = (window as unknown as { __dttm: { S: { ui: { selected: number[] } }; render: () => void } }).__dttm; d.S.ui.selected = []; d.render(); });
      const box = (await (await page.$('.hand .tile'))!.boundingBox())!;
      await touch(box.x + box.width / 2, box.y + box.height / 2, o);
      const n = await page.evaluate(() => (window as unknown as { __dttm: { S: { ui: { selected: number[] } } } }).__dttm.S.ui.selected.length);
      if (n !== 1) failed.push(name);
    }
    await ctx.close();
    expect(failed, 'taps that did not select the tile').toEqual([]);
  });
});
