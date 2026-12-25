// A controller (Steam Deck) in the Night Market, driven through a stand-in gamepad that the test presses buttons on.
//   - A on a card picks it (details open); A again presses its Open / Buy button.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-pad'); });
afterAll(async () => { await srv?.close(); });

const FAKE_PAD = `
  window.__padDown = {};
  navigator.getGamepads = () => [{ connected: true, id: 'test pad', index: 0, mapping: 'standard',
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!window.__padDown[i], value: window.__padDown[i] ? 1 : 0 })), axes: [0, 0, 0, 0] }];
`;
const BTN = { A: 0, B: 1, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

async function tap(page: Page, b: number): Promise<void> {
  await page.evaluate((i) => { (window as unknown as { __padDown: Record<number, boolean> }).__padDown[i] = true; }, b);
  await page.waitForTimeout(90);
  await page.evaluate((i) => { (window as unknown as { __padDown: Record<number, boolean> }).__padDown[i] = false; }, b);
  await page.waitForTimeout(90);
}

/** Walk the highlight as a player would (out of the side column, onto the first stall, then down) until it sits on `sel`. */
async function walkTo(page: Page, sel: string): Promise<boolean> {
  for (const b of [BTN.DOWN, BTN.DOWN, BTN.RIGHT]) await tap(page, b);
  for (let n = 0; n < 12; n++) {
    if (await page.$(`${sel}.pad-focus`)) return true;
    await tap(page, BTN.DOWN);
  }
  return !!(await page.$(`${sel}.pad-focus`));
}

describe('controller in the market', () => {
  it('marks a good on the stall by its own shape and price tag, with no box across Wilbur', async () => {
    const page = await marketPage(srv, { init: FAKE_PAD });
    await tap(page, BTN.A);
    expect(await walkTo(page, '.stall .ware')).toBe(true);
    const look = await page.evaluate(() => {
      const e = document.querySelector('.stall .ware.pad-focus')!, c = getComputedStyle(e);
      return { box: c.outlineColor, glow: c.boxShadow, tag: getComputedStyle(e.querySelector('.price-tag')!).outlineColor };
    });
    expect(look).toEqual({ box: 'rgba(0, 0, 0, 0)', glow: 'none', tag: 'rgb(255, 217, 138)' });
    await page.context().close();
  });

  it('marks Wilbur by his own shape too, and keeps him behind the goods', async () => {
    const page = await marketPage(srv, { init: FAKE_PAD });
    await tap(page, BTN.A);
    expect(await walkTo(page, '.stall .ware')).toBe(true);
    for (let n = 0; n < 4 && !(await page.$('.merchant-pic.pad-focus')); n++) await tap(page, BTN.UP);
    const look = await page.evaluate(() => {
      const e = document.querySelector('.merchant-pic.pad-focus')!, c = getComputedStyle(e);
      // Slide a good over the middle of him: it must be what is on top there.
      const row = document.querySelector<HTMLElement>('.stall .ware-row')!, art = row.querySelector('.ware-art')!;
      const a = e.getBoundingClientRect(), b = art.getBoundingClientRect();
      row.style.transform = `translate(${a.x + a.width / 2 - b.x - b.width / 2}px, ${a.y + a.height / 2 - b.y - b.height / 2}px)`;
      const top = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2);
      return { box: c.outlineColor, glow: c.boxShadow, line: getComputedStyle(e.querySelector('.merchant-face')!).filter.includes('drop-shadow'), goodOnTop: !!top?.closest('.ware') };
    });
    expect(look).toEqual({ box: 'rgba(0, 0, 0, 0)', glow: 'none', line: true, goodOnTop: true });
    await page.context().close();
  });

  it('while a pack opens, the highlight is never on the skip layer (a thin gold bar), and A skips the show', async () => {
    const page = await marketPage(srv, { init: FAKE_PAD });
    await tap(page, BTN.A);
    expect(await walkTo(page, '.screen.shop .pack-card[data-act="ware"]')).toBe(true);
    await tap(page, BTN.A);
    await tap(page, BTN.A);
    await page.waitForSelector('.pack-sheet.revealing');
    // Walk the highlight around inside the window; at no point may it be on something wide and thin.
    for (const b of [BTN.RIGHT, BTN.DOWN, BTN.LEFT, BTN.UP, BTN.DOWN]) {
      const f = await page.evaluate(() => { const e = document.querySelector('.pad-focus') as HTMLElement | null; const r = e?.getBoundingClientRect(); return { cls: e?.className ?? '', h: r?.height ?? 0 }; });
      expect(f.cls, 'highlight on the reveal skip layer').not.toContain('pk-skipper');
      expect(f.h, `highlight is ${f.h}px tall: ${f.cls}`).toBeGreaterThan(20);
      await tap(page, b);
      if (!(await page.$('.pack-sheet.revealing'))) break;
    }
    await page.context().close();
  });

  it('A skips the pack opening show while it plays', async () => {
    const page = await marketPage(srv, { init: FAKE_PAD });
    await page.evaluate(() => { (window as unknown as { __dttm: { S: { ui: Record<string, unknown> } } }).__dttm.S.ui.fx = 'full'; });
    await tap(page, BTN.A);
    expect(await walkTo(page, '.screen.shop .pack-card[data-act="ware"]')).toBe(true);
    await tap(page, BTN.A);
    await tap(page, BTN.A);
    await page.waitForSelector('.pack-sheet.revealing');
    await tap(page, BTN.A);
    await page.waitForSelector('.pack-sheet:not(.revealing)', { timeout: 2000 });
    await page.context().close();
  });

  it('A picks a pack, and a quick second A opens it', async () => {
    const page = await marketPage(srv, { init: FAKE_PAD });
    await tap(page, BTN.A); // the first press only wakes the highlight
    const target = '.screen.shop .pack-card[data-act="ware"]';
    expect(await walkTo(page, target), 'could not move the highlight onto a pack with the D-pad').toBe(true);
    await tap(page, BTN.A);
    expect(await page.$('.ware-pop [data-act="buy"]'), 'first A should open the details with an Open button').not.toBeNull();
    await tap(page, BTN.A);
    await page.waitForSelector('.pack-sheet', { timeout: 3000 });
    await page.context().close();
  });

  it('A on a card whose Buy button is disabled does not close it or buy it', async () => {
    const page = await marketPage(srv, { init: FAKE_PAD });
    await page.evaluate(() => { (window as unknown as { __dttm: { S: { run: { gold: number } }; render: () => void } }).__dttm.S.run.gold = 0; (window as unknown as { __dttm: { render: () => void } }).__dttm.render(); });
    await tap(page, BTN.A);
    const target = '.screen.shop .pack-card[data-act="ware"]';
    expect(await walkTo(page, target)).toBe(true);
    await tap(page, BTN.A);
    await tap(page, BTN.A);
    expect(await page.$('.pack-sheet')).toBeNull();
    expect(await page.$('.ware-pop')).not.toBeNull();
    await page.context().close();
  });
});
