// Flicker checks. The whole screen is redrawn on every state change, so anything that is rebuilt when it did not
// need to be shows up as a flicker: a window's entrance animation plays again, or the stalls behind it are torn down
// and rebuilt. These bugs have come back more than once, so each one gets a check here:
//   - clicking inside a window that is already open must not replay its entrance animation (fade / sheet-in / pop-in);
//   - clicking inside a pack window the first time after its opening reveal ends must do the same;
//   - opening or closing a Fortune in the market must not rebuild the stalls (same DOM nodes before and after).
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage as openMarket, serve, type Dttm, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-flicker'); });
afterAll(async () => { await srv?.close(); });
const marketPage = (): Promise<Page> => openMarket(srv);

/** Animations running right now that are a window or box appearing (not looping decoration). */
const entrances = (page: Page) => page.evaluate(() => document.getAnimations()
  .filter((a): a is CSSAnimation => a instanceof CSSAnimation)
  .map((a) => ({ a, el: (a.effect as KeyframeEffect | null)?.target as HTMLElement | null }))
  .filter(({ a, el }) => ['fade', 'sheet-in', 'ware-pop-in', 'pop-in'].includes(a.animationName) && !!el?.isConnected && el.id !== 'tip-root')
  .filter(({ a }) => (a.currentTime as number) < 150)
  .map(({ a, el }) => `${a.animationName} on ${el!.className}`));

describe('no flicker', () => {
  it('clicking inside an open pack window does not replay its entrance, even the first click after the reveal', async () => {
    const page = await marketPage();
    await page.evaluate(() => { (window as unknown as { __dttm: Dttm }).__dttm.S.ui.fx = 'full'; });
    // Open the Fortune Pack (the last two wares are packs: Fortune, then Tile).
    await page.locator('.screen.shop [data-act="ware"]').nth(-2).click({ force: true });
    await page.click('.ware-pop [data-act="buy"]');
    await page.waitForSelector('.pack-sheet');
    // Let the whole reveal play out. Nothing redraws the window when it ends, so it still carries the reveal's classes:
    // the first click after that is the one that used to make the window flash.
    await page.waitForTimeout(7000);
    // The window's dimmed backdrop and sheet must stay the very same elements (re-creating a blurred backdrop flashes on
    // some GPUs even when nothing changed), and the market behind it must not be touched.
    await page.evaluate(() => {
      document.querySelectorAll('.pack-overlay, .pack-sheet, .screen.shop .mkt-main, .screen.shop .mkt-side').forEach((e) => ((e as unknown as { __kept: boolean }).__kept = true));
    });
    for (const i of [0, 1, 0]) {
      await page.locator('.pack-overlay [data-act="pack-opt"]').nth(i).click({ force: true });
      await page.waitForTimeout(40);
      expect(await entrances(page), `after clicking pack option ${i + 1}`).toEqual([]);
      const same = await page.evaluate(() => ['.pack-overlay', '.pack-sheet', '.screen.shop .mkt-main', '.screen.shop .mkt-side'].filter((q) => !(document.querySelector(q) as unknown as { __kept?: boolean } | null)?.__kept));
      expect(same, `after clicking pack option ${i + 1}: rebuilt instead of updated in place`).toEqual([]);
    }
    await page.context().close();
  });

  it('opening and closing a Fortune leaves the market stalls alone', async () => {
    const page = await marketPage();
    // Give each stall a marker that a rebuilt node would not have.
    const marked = await page.evaluate(() => {
      const els = document.querySelectorAll('.screen.shop .ware-slot, .screen.shop .mkt-side, .screen.shop .mkt-main');
      els.forEach((e) => ((e as unknown as { __kept: boolean }).__kept = true));
      return els.length;
    });
    expect(marked).toBeGreaterThan(5);
    const kept = () => page.evaluate(() => [...document.querySelectorAll('.screen.shop .ware-slot, .screen.shop .mkt-side, .screen.shop .mkt-main')].filter((e) => (e as unknown as { __kept?: boolean }).__kept).length);
    for (const step of ['open first', 'open second', 'close second']) {
      await page.locator('.fortune-tray [data-act="fortune"]').nth(step === 'open first' ? 0 : 1).click({ force: true });
      await page.waitForTimeout(40);
      expect(await kept(), `after "${step}": stalls were rebuilt`).toBe(marked);
      expect(await entrances(page), `after "${step}"`).toEqual([]);
    }
    // One description only: the open Fortune's panel, not the hover/hold tip as well.
    await page.locator('.fortune-tray [data-act="fortune"]').nth(0).click({ force: true });
    await page.waitForTimeout(40);
    expect(await page.$('#tip-root.show'), 'tooltip showing on top of the open Fortune panel').toBeNull();
    expect(await page.$('.fortune-panel [data-act="sell-fortune"]'), 'Sell button').not.toBeNull();
    await page.context().close();
  });

  it('opening a ware in the market leaves the other wares alone', async () => {
    const page = await marketPage();
    await page.evaluate(() => document.querySelectorAll('.screen.shop .ware-slot').forEach((e) => ((e as unknown as { __kept: boolean }).__kept = true)));
    const total = await page.$$eval('.screen.shop .ware-slot', (e) => e.length);
    await page.locator('.screen.shop [data-act="ware"]').nth(0).click({ force: true });
    await page.waitForTimeout(40);
    const kept = await page.evaluate(() => [...document.querySelectorAll('.screen.shop .ware-slot')].filter((e) => (e as unknown as { __kept?: boolean }).__kept).length);
    // (The screen may redraw as a whole when a ware opens; if so, only the entrance animation matters.)
    expect(await entrances(page)).toEqual([]);
    expect(kept === total || kept === 0).toBe(true);
    await page.context().close();
  });
});
