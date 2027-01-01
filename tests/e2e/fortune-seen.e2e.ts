// Every Fortune used in play, Fortunes given by something else, and Tags that change the bag are seen to happen.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, marketPage, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-fortune-seen'); }, 120_000);
afterAll(async () => { await s?.close(); });

/** The market page put back into a round, holding `id` open with the first `n` tiles that it can change picked. */
async function playPage(id: string | null, n = 0, fx = 'full'): Promise<{ page: Page; errors: string[] }> {
  const page = await marketPage(s);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.evaluate(({ id, n, fx }) => {
    const d = (window as any).__dttm, r = d.S.run;
    d.S.ui.fx = fx;
    document.documentElement.dataset.motion = fx;
    r.phase = 'play';
    r.gold = 12;
    r.hand.forEach((t: any, i: number) => Object.assign(t, { suit: i % 2 ? 'coin' : 'knot', rank: i + 2, enh: 'none', seal: null, edition: 'base' }));
    r.fortunes = id ? [id] : [];
    if (id) { d.S.ui.fortune = 0; d.S.ui.selected = r.hand.slice(0, n).map((t: any) => t.id); }
    d.render();
  }, { id, n, fx });
  await page.waitForSelector('.handbar');
  return { page, errors };
}
const said = (page: Page, sel = '.sf-fx') => page.waitForFunction((q) => [...document.querySelectorAll(`${q} .sf-plate`)].map((p) => p.textContent).join(' ') || null, sel).then((h) => h.jsonValue());
const over = (page: Page) => page.waitForFunction(() => !document.querySelector('.sf-fx, .sf-free'));

const USES: [string, number, RegExp][] = [
  ['mirror', 2, /^2 of Knots is now 3 of Coins/], ['ash', 2, /^2 tiles destroyed/], ['ember_coal', 2, /^2 tiles are now Ember/],
  ['moon_dye', 2, /Moon/], ['gold_stamp', 1, /Gold Seal/], ['chisel', 2, /2 of Knots is now 3 of Knots/], ['moonlight', 1, /2 of Knots is now (Silvered|Lacquered|Moonlit|Umbral)/],
  ['coin_toss', 0, /\+\$12/], ['sand_glass', 0, /\+1 Tally this round/], ['kindling', 0, /\+2 Burns this round/], ['lantern_call', 0, /joins you/], ['bookies_whistle', 0, /Glim will make an extra visit/],
];

describe('a Fortune used in play', () => {
  it('says what it did while it plays, and leaves the page as it should be', async () => {
    for (const [id, n, re] of USES) {
      const { page, errors } = await playPage(id, n);
      await page.click('[data-act="use-fortune"]');
      expect(await page.evaluate(() => (window as any).__dttm.S.run.fortunes), `${id} is spent at once`).toEqual([]);
      // (the purse and the counters count up first, so wait for the result itself)
      await page.waitForFunction((q) => new RegExp(q).test([...document.querySelectorAll('.sf-fx .sf-plate')].map((e) => e.textContent).join(' ')), re.source.replace('^', ''), { timeout: 15_000 }).catch(() => { throw new Error(`${id}: never said ${re}`); });
      if (id === 'lantern_call') { await page.waitForTimeout(400); await page.keyboard.press('Enter'); }
      await over(page);
      await page.waitForFunction(() => { const r = (window as any).__dttm.S.run; return document.querySelectorAll('[data-hand-tile]').length === r.hand.length; });
      expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-hand-tile], .fortune .fg')].every((t) => getComputedStyle(t).visibility === 'visible')), id).toBe(true);
      expect(errors, id).toEqual([]);
      await page.context().close();
    }
  });

  it('Tea Leaves and Star Shower show two cards', async () => {
    for (const id of ['tea_leaves', 'star_shower']) {
      const { page, errors } = await playPage(id);
      await page.click('[data-act="use-fortune"]');
      await page.waitForFunction(() => document.querySelectorAll('.sf-card').length === 2);
      await over(page);
      if (id === 'tea_leaves') expect(await page.locator('.fortune .fg').count()).toBe(2);
      expect(errors, id).toEqual([]);
      await page.context().close();
    }
  });

  it('with Motion off nothing plays and a message gives the result', async () => {
    for (const [id, n, re] of USES.filter(([id]) => ['ash', 'coin_toss', 'sand_glass', 'chisel'].includes(id))) {
      const { page } = await playPage(id, n, 'off');
      await page.click('[data-act="use-fortune"]');
      expect(await page.locator('.sf-fx').count(), id).toBe(0);
      await page.waitForFunction((q) => new RegExp(q).test(document.querySelector('#toast-root')?.textContent ?? ''), re.source.replace('^', ''), { timeout: 15_000 });
      await page.context().close();
    }
  });
});

describe('a tile the open Fortune cannot change', () => {
  it('is dimmed, says why, and is not picked; the others still are', async () => {
    const { page, errors } = await playPage('chisel');
    const ids = await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.hand[1].rank = 9; d.render(); return d.S.run.hand.map((t: any) => t.id); });
    expect(await page.locator('[data-hand-tile].cant').count()).toBe(1);
    await page.click(`[data-hand-tile="${ids[1]}"]`);
    expect(await page.locator('.callout.refuse').textContent()).toBe('Already a 9');
    await page.click(`[data-hand-tile="${ids[0]}"]`);
    expect(await page.evaluate(() => (window as any).__dttm.S.ui.selected)).toEqual([ids[0]]);
    expect(errors).toEqual([]);
    await page.context().close();
  });
  it('gives nothing away while a Collector hides the suits', async () => {
    const { page } = await playPage('coin_dye');
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.hour = 2; d.S.run.bossId = 'fog'; d.render(); });
    expect(await page.locator('[data-hand-tile].cant').count()).toBe(0);
    await page.context().close();
  });
});

describe('things given or changed out of sight', () => {
  it('a burned Jade Seal sends its Fortune to the slot without holding the game up', async () => {
    const { page, errors } = await playPage(null);
    await page.evaluate(() => { const d = (window as any).__dttm, r = d.S.run; r.hand[0].seal = 'jade'; d.S.ui.selected = [r.hand[0].id]; d.render(); });
    await page.click('[data-act="burn"]');
    expect(await said(page, '.sf-free')).toMatch(/from the Jade Seal$/);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.sf-free')!).pointerEvents)).toBe('none');
    await over(page);
    expect(await page.locator('.fortune .fg').count()).toBe(1);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.fortune .fg')!).visibility)).toBe('visible');
    expect(errors).toEqual([]);
    await page.context().close();
  });
  it('a Leaf Tag shows its tiles turning before the next round is drawn', async () => {
    const { page, errors } = await playPage(null);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.skipTag = 'gild'; d.S.run.hour = 0; d.render(); });
    await page.click('[data-act="skip-round"]');
    expect(await said(page)).toMatch(/now Gilded/);
    await over(page);
    await page.waitForFunction(() => document.querySelector('.gamebar, .handbar') && (window as any).__dttm.S.run.hour === 1);
    expect(errors).toEqual([]);
    await page.context().close();
  });
});

describe('erasing a tile at the Night Market', () => {
  const erase = async (fx: string) => {
    const page = await marketPage(s);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.evaluate((fx) => { const d = (window as any).__dttm; d.S.ui.fx = fx; document.documentElement.dataset.motion = fx; d.render(); }, fx);
    const bag = await page.evaluate(() => (window as any).__dttm.S.run.bag.length);
    await page.click('[data-act="eraser"]');
    await page.click('.erase-sheet .tile >> nth=2');
    return { page, errors, left: () => page.evaluate((n) => n - (window as any).__dttm.S.run.bag.length, bag), open: () => page.locator('.erase-sheet').count() };
  };
  it('the tile steps forward and is rubbed out over the window, which then closes', async () => {
    for (const fx of ['full', 'gentle']) {
      const { page, errors, left, open } = await erase(fx);
      expect(await left(), 'erased at once').toBe(1);
      expect(await open(), 'the window waits').toBe(1);
      if (fx === 'full') await page.waitForFunction(() => !!document.querySelector<HTMLElement>('.sf-fx .sf-face')?.style.getPropertyValue('mask'));
      expect(await said(page)).toMatch(/^\d of \w+ erased ?gone from your bag$/);
      await over(page);
      expect(await open()).toBe(0);
      expect(errors, fx).toEqual([]);
      await page.context().close();
    }
  });
  it('a press jumps to the result; with Motion off it is only said', async () => {
    const full = await erase('full');
    await full.page.waitForTimeout(350);
    await full.page.keyboard.press('Escape');
    expect(await full.page.evaluate(() => document.querySelector('.sf-fx .sf-plate')?.textContent)).toMatch(/erased/);
    await over(full.page);
    expect(await full.left()).toBe(1);
    await full.page.context().close();
    const off = await erase('off');
    expect(await off.page.locator('.sf-fx').count()).toBe(0);
    expect(await off.open()).toBe(0);
    await off.page.waitForFunction(() => /erased, gone from your bag/.test(document.querySelector('#toast-root')?.textContent ?? ''), null, { timeout: 15_000 });
    await off.page.context().close();
  });
});
