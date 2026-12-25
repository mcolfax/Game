// The top bar's racks from the keyboard: held trinkets and Spirits take the focus, say what they are, open on Enter or
// Space and close on Escape, without the round's own keys (1-9, QWE.., B, Space and Enter) losing or doubling anything.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-rack-keys'); }, 180_000);
afterAll(async () => { await s?.close(); });

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Three trinkets (Silvered and Pawned, Bound, plain), one of them marked by the Thief, and a Spirit. */
const fill = (page: Page, phase: 'play' | 'shop') => page.evaluate((phase) => {
  const d = (window as any).__dttm, r = d.S.run;
  r.trinkets = [
    { uid: 9000, id: 'abacus', n: 0, edition: 'gilt', sticker: 'pawned' },
    { uid: 9001, id: 'jade_frog', n: 0, edition: 'base', sticker: 'bound' },
    { uid: 9002, id: 'coin_purse', n: 0, edition: 'base' },
  ];
  r.bag = r.bag.filter((t: any) => !t.spirit);
  r.bag.push(d.makeSpiritTile(r, 'fortune_teller', 'base', 1));
  r.bossId = 'thief'; r.hour = 2; r.wager = null; d.S.ui.wagers = false;
  r.phase = phase;
  d.render();
  document.querySelector<HTMLElement>('#ent')?.click();
}, phase);
/** What has the focus: a trinket's uid, 'spirit', a button's act, or ''. */
const at = (page: Page) => page.evaluate(() => {
  const e = document.activeElement as HTMLElement;
  return e.dataset.trinket ?? (e.matches('.sp-slot') ? 'spirit' : e.dataset.act ?? '');
});
const tabTo = async (page: Page, want: string) => {
  for (let i = 0; i < 60; i++) { if ((await at(page)) === want) return; await page.keyboard.press('Tab'); }
  throw new Error(`Tab never reached ${want}`);
};
const popped = (page: Page) => page.evaluate(() => document.querySelectorAll('.tr-pop, .sp-pop').length);
const ui = (page: Page) => page.evaluate(() => { const { S } = (window as any).__dttm; return { tallies: S.run.talliesLeft, animating: S.ui.animating, selected: S.ui.selected.length, placed: S.run.grid.filter(Boolean).length }; });

describe('the racks from the keyboard', () => {
  for (const phase of ['play', 'shop'] as const) {
    it(`${phase === 'play' ? 'in a round' : 'in the market'}: Tab, a spoken name, open, close, and no stop at a bare peg`, async () => {
      const page = await marketPage(s);
      await fill(page, phase);
      const names = await page.evaluate(() => [...document.querySelectorAll('.rail > .trinket:not(.empty), .shelf > .sp-slot:not(.empty)')].map((e) => [e.getAttribute('role') ?? '', e.getAttribute('aria-label') ?? '']));
      const shop = phase === 'shop'; // (a round has the Spirits button in place of their slots)
      expect(names.map((n) => n[0])).toEqual(Array(shop ? 4 : 3).fill('button'));
      const marked = names.filter((n) => n[1].endsWith(', Disabled'));
      expect(marked, 'the one the Thief marked').toHaveLength(1);
      expect(names.map((n) => n[1].replace(', Disabled', ''))).toEqual([
        expect.stringMatching(/^.*Abacus, \w+ trinket, Silvered, Pawned$/), expect.stringMatching(/^Jade Frog, \w+ trinket, Bound$/),
        expect.stringMatching(/^Coin Purse, \w+ trinket$/), ...(shop ? [expect.stringMatching(/^.*Fortune Teller, \w+ Spirit, level 1$/)] : [])]);
      expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.trinket.empty, .sp-slot.empty')].filter((e) => e.tabIndex >= 0).length)).toBe(0);

      await tabTo(page, '9000');
      for (const next of ['9001', '9002', shop ? 'spirit' : 'spirits']) { await page.keyboard.press('Tab'); expect(await at(page)).toBe(next); }
      for (const back of ['9002', '9001', '9000']) { await page.keyboard.press('Shift+Tab'); expect(await at(page)).toBe(back); }
      const line = await page.evaluate(() => { const c = getComputedStyle(document.activeElement!); return [c.outlineStyle, c.outlineWidth, c.outlineOffset]; });
      expect(line).toEqual(['solid', '3px', '3px']);

      const before = await ui(page);
      for (const key of ['Enter', 'Space']) {
        await page.keyboard.press(key);
        expect(await popped(page), `${key} opens`).toBe(1);
        expect(await at(page), `${key}: focus survives the redraw`).toBe('9000');
        expect(await page.getAttribute('[data-trinket="9000"]', 'aria-expanded')).toBe('true');
        await page.keyboard.press('Escape');
        expect(await popped(page), 'Escape closes').toBe(0);
        expect(await at(page), 'and the focus is back').toBe('9000');
      }
      await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
      expect(await popped(page), 'a second press closes, as a second click does').toBe(0);
      expect(await ui(page), 'nothing was tallied').toEqual(before);

      // Into the details box: move it along the rail, and out again.
      await page.keyboard.press('Enter');
      await page.keyboard.press('Tab');
      expect(await at(page)).toBe('move');
      await page.keyboard.press('Enter');
      const order = () => page.evaluate(() => (window as any).__dttm.S.run.trinkets.map((t: any) => t.uid));
      expect(await order()).toEqual([9001, 9000, 9002]);
      expect(await at(page), 'still in the box after the move').toBe('move');
      await page.keyboard.press('Space');
      expect(await order(), 'Space presses the button too').not.toEqual([9001, 9000, 9002]);
      await page.keyboard.press('Escape');
      expect(await at(page), 'Escape from inside the box').toBe('9000');
      expect(await ui(page)).toEqual(before);
      await page.context().close();
    });
  }

  it('in the market: selling moves on to the trinket in its place, and Enter opens a Spirit', async () => {
    const page = await marketPage(s);
    await fill(page, 'shop');
    await tabTo(page, '9002');
    await page.keyboard.press('Enter');
    for (let i = 0; i < 4 && (await at(page)) !== 'sell'; i++) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => (window as any).__dttm.S.run.trinkets.length)).toBe(2);
    expect(await at(page)).toBe('9001');
    await page.keyboard.press('Tab');
    expect(await at(page)).toBe('spirit');
    await page.keyboard.press('Space');
    expect(await page.$$('.sp-pop')).toHaveLength(1);
    expect(await at(page)).toBe('spirit');
    await page.keyboard.press('Escape');
    expect(await page.$$('.sp-pop')).toHaveLength(0);
    expect(await at(page)).toBe('spirit');
    await page.context().close();
  });

  it('in a round: Enter or Space on the Spirits button opens the list and Tallies nothing; after a click, Space still Tallies', async () => {
    const page = await marketPage(s);
    await fill(page, 'play');
    const list = () => page.locator('.spirits-sheet').count();
    for (const key of ['Enter', 'Space']) {
      await tabTo(page, 'spirits');
      const before = await ui(page);
      await page.keyboard.press(key);
      expect(await list(), `${key} opens`).toBe(1);
      expect(await page.locator('.spirits-sheet').innerText()).toContain('Fortune Teller');
      await page.keyboard.press('Escape');
      expect(await list(), 'Escape closes').toBe(0);
      expect(await ui(page), 'nothing was tallied').toEqual(before);
    }
    await page.keyboard.press('q'); // (nothing picked: only to be sure the round's keys are awake)
    await page.keyboard.press('1'); await page.keyboard.press('q');
    await page.click('.sp-btn'); await page.keyboard.press('Escape');
    await page.keyboard.press('Space');
    expect(await list(), 'a clicked button does not keep Space').toBe(0);
    expect((await ui(page)).animating).toBe(true);
    await page.context().close();
  });

  it('the round\'s keys still play: tiles from a focused trinket, then Space Tallies once', async () => {
    const page = await marketPage(s);
    await fill(page, 'play');
    await tabTo(page, '9001');
    await page.keyboard.press('1');
    expect(await ui(page)).toMatchObject({ selected: 1, placed: 0 });
    await page.keyboard.press('q');
    expect(await ui(page)).toMatchObject({ selected: 0, placed: 1 });
    for (const c of ['w', 'e']) { await page.keyboard.press('1'); await page.keyboard.press(c); }
    const { tallies } = await ui(page);
    await page.keyboard.press('Space');
    expect(await ui(page)).toMatchObject({ animating: true });
    expect(await popped(page)).toBe(0);
    // During the count, Enter on a trinket only hurries it.
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-trinket="9001"]')!.focus());
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => (window as any).__dttm.S.ui.openTrinket)).toBe(-1);
    await page.waitForFunction(() => !(window as any).__dttm.S.ui.animating, undefined, { timeout: 60_000 });
    expect((await ui(page)).tallies, 'one press, one Tally').toBe(tallies - 1);
    await page.context().close();
  });

  it('a trinket clicked with the mouse, or a controller\'s Tally, does not take Space for itself', async () => {
    const page = await marketPage(s);
    const go = async () => { await fill(page, 'play'); for (const c of ['q', 'w', 'e']) { await page.keyboard.press('1'); await page.keyboard.press(c); } };
    await go();
    await page.click('[data-trinket="9000"]');
    expect(await popped(page)).toBe(1);
    await page.keyboard.press('Space');
    expect(await ui(page)).toMatchObject({ animating: true });
    await page.context().close();

    const pad = await marketPage(s);
    await fill(pad, 'play');
    for (const c of ['q', 'w', 'e']) { await pad.keyboard.press('1'); await pad.keyboard.press(c); }
    await tabTo(pad, '9000');
    await pad.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))); // what gamepad.ts sends for X
    expect(await ui(pad)).toMatchObject({ animating: true });
    expect(await popped(pad)).toBe(0);
    await pad.context().close();
  });
});
