// Settings rows: one stop each for a controller and the keyboard, a press steps to the next choice, and a click on a
// choice picks exactly that one.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-setrows'); });
afterAll(async () => { await srv?.close(); });

const FAKE_PAD = `
  window.__padDown = {};
  navigator.getGamepads = () => [{ connected: true, id: 'test pad', index: 0, mapping: 'standard',
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!window.__padDown[i], value: window.__padDown[i] ? 1 : 0 })), axes: [0, 0, 0, 0] }];
`;
const BTN = { A: 0, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

async function tap(page: Page, b: number): Promise<void> {
  for (const on of [true, false]) {
    await page.evaluate(([i, v]) => { (window as unknown as { __padDown: Record<number, boolean> }).__padDown[i as number] = v as boolean; }, [b, on]);
    await page.waitForTimeout(90);
  }
}
async function openDisplay(page: Page): Promise<void> {
  await page.evaluate(() => {
    const d = (window as unknown as { __dttm: { S: { ui: Record<string, unknown> }; render: () => void } }).__dttm;
    d.S.ui.modal = 'settings'; d.S.ui.settingsTab = 'display'; d.render();
  });
  await page.waitForSelector('.sheet.prefs');
}
const row = (key: string) => `.set-row[data-key="${key}"]`;
const lit = (page: Page, key: string) => page.getAttribute(`${row(key)} .seg-btn.on`, 'data-val');
const padAt = (page: Page) => page.evaluate(() => (document.querySelector('.pad-focus') as HTMLElement | null)?.dataset.key ?? null);

describe('settings rows', () => {
  it('controller: one stop per row, A cycles and wraps, Left / Right stop at the ends', async () => {
    const page = await marketPage(srv, { init: FAKE_PAD });
    await openDisplay(page);
    await tap(page, BTN.UP); // the first press only wakes the highlight
    for (let n = 0; n < 12 && (await padAt(page)) !== 'textSize'; n++) await tap(page, BTN.UP);
    expect(await padAt(page)).toBe('textSize');
    expect(await page.$('.seg-btn.pad-focus')).toBeNull();
    if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
    const seen = [await lit(page, 'textSize')];
    for (let n = 0; n < 3; n++) { await tap(page, BTN.A); seen.push(await lit(page, 'textSize')); expect(await padAt(page)).toBe('textSize'); }
    expect(seen).toEqual(['auto', 'normal', 'large', 'auto']);
    await tap(page, BTN.LEFT);
    expect(await lit(page, 'textSize')).toBe('auto');
    await tap(page, BTN.RIGHT);
    expect(await lit(page, 'textSize')).toBe('normal');
    expect(await padAt(page)).toBe('textSize');
    await tap(page, BTN.DOWN);
    expect(await padAt(page)).toBe('font');
    await page.context().close();
  });

  it('mouse: a choice picks that one, the rest of the row steps on', async () => {
    const page = await marketPage(srv);
    await openDisplay(page);
    await page.click(`${row('textSize')} [data-val="large"]`);
    expect(await lit(page, 'textSize')).toBe('large');
    await page.click(`${row('textSize')} [data-val="large"]`);
    expect(await lit(page, 'textSize')).toBe('large');
    await page.click(`${row('textSize')} .set-text b`);
    expect(await lit(page, 'textSize')).toBe('auto');
    await page.context().close();
  });

  it('keyboard: Tab stops once per row, Enter and Space step on and keep the focus', async () => {
    const page = await marketPage(srv);
    await openDisplay(page);
    await page.focus(`${row('textSize')} .seg-btn.on`);
    const seen: (string | null)[] = [];
    for (const k of ['Enter', 'Space', 'Enter', 'ArrowRight']) { await page.keyboard.press(k); seen.push(await lit(page, 'textSize')); }
    expect(seen).toEqual(['normal', 'large', 'auto', 'normal']);
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => (document.activeElement as HTMLElement).dataset.key)).toBe('font');
    await page.context().close();
  });
});
