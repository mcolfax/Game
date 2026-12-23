// The market from the keyboard: Enter and Space on a ware or on a choice in an opened booster pack do what a click does,
// once per press however long the key is held, and the focus is never lost on the way.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-market-keys'); }, 180_000);
afterAll(async () => { await s?.close(); });

/* eslint-disable @typescript-eslint/no-explicit-any */
type Key = 'Enter' | 'Space';
/** Known stock: two trinkets and two Constellations on the counter, a Charter, then a Tile Pack and a Fortune Pack. */
const stock = (page: Page, o: { fx?: string; big?: boolean } = {}) => page.evaluate((o) => {
  const d = (window as any).__dttm, r = d.S.run;
  const pack = (packKind: string) => ({ kind: 'pack', packKind, big: !!o.big, cost: 4, sold: false });
  const trinket = (trinketId: string) => ({ kind: 'trinket', trinketId, edition: 'base', cost: 3, sold: false });
  const star = (pattern: string) => ({ kind: 'star', pattern, cost: 3, sold: false });
  r.shop = [trinket('abacus'), trinket('jade_frog'), star('pair'), star('triad'), pack('tile'), pack('fortune')];
  r.charterOffer = 'deep_pocket'; r.trinkets = []; r.gold = 99; r.wager = null;
  d.S.ui.wagers = false; d.S.ui.fx = o.fx ?? 'off';
  d.render();
}, o);
/** What has the focus: "ware 0", "pack-opt 1", "buy 0", "leave", or '' for nothing. */
const at = (page: Page) => page.evaluate(() => { const e = document.activeElement as HTMLElement; return [e.dataset.act, e.dataset.i].filter(Boolean).join(' '); });
const tabTo = async (page: Page, want: string) => {
  for (let i = 0; i < 60; i++) { if ((await at(page)) === want) return; await page.keyboard.press('Tab'); }
  throw new Error(`Tab never reached ${want}`);
};
const state = (page: Page) => page.evaluate(() => {
  const { S } = (window as any).__dttm, r = S.run;
  return { phase: r.phase, ware: S.ui.ware, gold: r.gold, sold: r.shop.map((x: any, i: number) => (x.sold ? i : -1)).filter((i: number) => i >= 0), taken: r.pack ? r.pack.taken : null, opt: S.ui.packOpt };
});
/** Hold a key down long enough to repeat, then let go. */
const hold = async (page: Page, key: Key) => { for (let i = 0; i < 6; i++) await page.keyboard.down(key); await page.keyboard.up(key); };

describe('the market\'s wares from the keyboard', () => {
  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} opens a ware and closes it, and buys once from its box`, async () => {
      const page = await marketPage(s);
      await stock(page);
      for (const w of ['0', '2', 'charter', '4']) {
        await tabTo(page, `ware ${w}`);
        const ring = await page.evaluate(() => { const c = getComputedStyle(document.activeElement!); return `${c.outlineStyle} ${c.outlineWidth}`; });
        expect(ring).toBe('solid 3px');
        await page.keyboard.press(key);
        expect(await state(page), `opens ${w}, and only that`).toMatchObject({ phase: 'shop', ware: w, gold: 99, sold: [] });
        expect(await page.$$('.ware-pop')).toHaveLength(1);
        expect(await at(page), 'the focus survives the redraw').toBe(`ware ${w}`);
        expect(await page.evaluate(() => document.activeElement!.getAttribute('aria-expanded'))).toBe('true');
        await page.keyboard.press(key);
        expect((await state(page)).ware, 'a second press closes it, as a second click does').toBeNull();
        await page.keyboard.press(key);
        await page.keyboard.press('Escape');
        expect((await state(page)).ware).toBeNull();
        expect(await at(page), 'and after Escape').toBe(`ware ${w}`);
      }

      await tabTo(page, 'ware 0');
      await hold(page, key);
      expect((await state(page)).ware, 'held, it opens and stays open').toBe('0');
      await page.keyboard.press('Tab');
      expect(await at(page)).toBe('buy 0');
      await page.keyboard.press('Shift+Tab');
      expect(await at(page)).toBe('ware 0');
      await page.keyboard.press('Tab');
      await hold(page, key);
      expect(await state(page), 'held on Buy, it buys one thing').toMatchObject({ phase: 'shop', gold: 96, sold: [0], ware: null });
      expect(await at(page), 'on to the next ware').toBe('ware 1');
      await page.keyboard.press('Shift+Tab');
      expect(await at(page), 'a sold ware is no stop').not.toMatch(/^ware|^$/);
      await page.context().close();
    });
  }

  it('Tab goes past an open ware to the rest of the market, and on from its Buy button', async () => {
    const page = await marketPage(s);
    await stock(page);
    await tabTo(page, 'ware 1');
    await page.keyboard.press('Enter');
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); seen.push(await at(page)); }
    expect(seen).toEqual(['buy 1', 'ware 2', 'ware 3', 'ware charter', 'ware 4', 'ware 5']);
    // One the mouse opened can be bought from the keyboard too.
    await page.click('[data-act="ware"][data-i="2"]');
    await page.keyboard.press('Tab');
    expect(await at(page)).toBe('buy 2');
    await page.context().close();
  });

  it('signing the Charter moves on to the packs', async () => {
    const page = await marketPage(s);
    await stock(page);
    await tabTo(page, 'ware charter');
    await page.keyboard.press('Enter'); await page.keyboard.press('Tab');
    expect(await at(page)).toBe('buy-charter');
    await hold(page, 'Enter');
    expect(await page.evaluate(() => (window as any).__dttm.S.run.charters.length)).toBe(1);
    expect(await state(page)).toMatchObject({ phase: 'shop', ware: null, sold: [] });
    expect(await at(page)).toBe('ware 4');
    await page.context().close();
  });

  it('the last thing sold keeps the focus: a second press neither rerolls nor leaves', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.shop.forEach((x: any, i: number) => { x.sold = i !== 3; }); d.S.run.charterOffer = null; d.render(); });
    await tabTo(page, 'ware 3');
    await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    const after = await state(page);
    expect(after).toMatchObject({ phase: 'shop', gold: 96, sold: [0, 1, 2, 3, 4, 5] });
    expect(await page.evaluate(() => document.activeElement!.closest('.ware-slot.sold') !== null)).toBe(true);
    await page.keyboard.press('Enter'); await page.keyboard.press('Space');
    await page.waitForTimeout(1500);
    expect(await state(page)).toEqual(after);
    await page.context().close();
  });

  it('the mouse and a controller\'s keys are as they were', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.click('[data-act="ware"][data-i="0"]');
    expect((await state(page)).ware).toBe('0');
    await page.click('.ware-pop [data-act="buy"]');
    expect(await state(page)).toMatchObject({ sold: [0], ware: null });
    await tabTo(page, 'ware 1');
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))); // what gamepad.ts sends for X
    expect((await state(page)).ware).toBeNull();
    await page.context().close();
  });
});

describe('an opened booster pack from the keyboard', () => {
  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} buys a pack, picks out a choice and takes it, one thing per press`, async () => {
      const page = await marketPage(s);
      await stock(page, { big: true });
      await tabTo(page, 'ware 4');
      await page.keyboard.press(key); await page.keyboard.press('Tab');
      await hold(page, key);
      expect(await state(page), 'the pack is open and nothing is taken').toMatchObject({ gold: 95, sold: [4], taken: [] });
      expect(await at(page), 'on its first choice').toBe('pack-opt 0');
      await page.keyboard.press('Tab');
      expect(await at(page)).toBe('pack-opt 1');
      await page.keyboard.press(key);
      expect(await state(page)).toMatchObject({ opt: 1, taken: [] });
      expect(await at(page), 'the focus survives the redraw').toBe('pack-opt 1');
      await tabTo(page, 'pack-pick 1');
      await hold(page, key);
      expect((await state(page)).taken, 'held, it takes one').toEqual([1]);
      expect(await at(page), 'on to the choice now showing').toBe('pack-opt 0');
      await page.keyboard.press('Tab');
      expect(await at(page), 'a taken choice is no stop').toBe('pack-opt 2');
      await tabTo(page, 'pack-pick 0');
      await hold(page, key);
      expect(await state(page), 'the last pick closes the pack, and that is all').toMatchObject({ phase: 'shop', taken: null, sold: [4], ware: null, gold: 95 });
      expect(await at(page), 'back in the market, on the next ware').toBe('ware 5');
      await page.context().close();
    });
  }

  it('Skip pack goes back to the market', async () => {
    const page = await marketPage(s);
    await stock(page);
    await tabTo(page, 'ware 5');
    await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    expect(await at(page)).toBe('pack-opt 0');
    await page.keyboard.press('Shift+Tab');
    expect(await at(page)).toBe('pack-skip');
    await hold(page, 'Enter');
    expect(await state(page)).toMatchObject({ phase: 'shop', taken: null, ware: null, sold: [5] });
    expect(await at(page), 'nothing after it is for sale: the last one before').toBe('ware 4');
    await page.context().close();
  });

  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} while the pack is opening skips the show, as a click does, and takes nothing`, async () => {
      const page = await marketPage(s);
      await stock(page, { fx: 'full' });
      const open = async (w: string) => { await tabTo(page, `ware ${w}`); await page.keyboard.press(key); await page.keyboard.press('Tab'); await hold(page, key); };
      await open('4');
      expect(await page.$('.pk-skipper'), 'the key that bought it does not skip it').not.toBeNull();
      expect(await at(page)).toBe('pack-opt 0');
      await page.keyboard.press('Tab');
      await page.keyboard.press(key);
      expect(await page.$('.pk-skipper')).toBeNull();
      expect(await state(page)).toMatchObject({ taken: [], opt: 1 });
      expect(await at(page)).toBe('pack-opt 1');
      await tabTo(page, 'pack-pick 1');
      await page.keyboard.press(key);
      expect((await state(page)).taken).toBeNull();
      // On a button behind the skip layer: the same, and the button is not pressed.
      await open('5');
      await page.keyboard.press('Shift+Tab');
      expect(await at(page)).toBe('pack-skip');
      await page.keyboard.press(key);
      expect(await page.$('.pk-skipper')).toBeNull();
      expect((await state(page)).taken, 'still open').toEqual([]);
      expect(await at(page)).toBe('pack-skip');
      await page.context().close();
    });
  }
});
