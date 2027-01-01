// A Fortune used on tiles in a booster pack is seen to happen: the tiles step forward, change, and go to the Bag.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, marketPage, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-forward'); }, 120_000);
afterAll(async () => { await s?.close(); });

/** A market page with a Fortune Pack open on `fortunes`, and the first `n` dealt tiles picked. */
async function packPage(fortunes: string[], n: number, o: { fx?: string; picks?: number; held?: string; width?: number; height?: number } = {}): Promise<{ page: Page; errors: string[] }> {
  const page = await marketPage(s, o);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.evaluate(({ fortunes, n, o }) => {
    const d = (window as any).__dttm, r = d.S.run;
    d.S.ui.fx = o.fx ?? 'full';
    document.documentElement.dataset.motion = d.S.ui.fx;
    if (o.held) r.fortunes = [o.held];
    const dealt = r.bag.filter((t: any) => !t.spirit).slice(0, 5);
    r.pack = { kind: 'fortune', name: 'Fortune Pack', options: fortunes.map((id: string) => ({ kind: 'fortune', fortuneId: id })), picks: o.picks ?? 1, taken: [], dealt };
    d.S.ui.packOpt = 0;
    d.S.ui.packSel = dealt.slice(0, n).map((t: any) => t.id);
    d.render();
  }, { fortunes, n, o });
  return { page, errors };
}
const use = (page: Page) => page.click('.pack-detail.on [data-act="pack-pick"][data-keep="0"]');
const playing = (page: Page) => page.evaluate(() => !!document.querySelector('.sf-fx'));
const packOpen = (page: Page) => page.evaluate(() => !!document.querySelector('.pack-overlay'));
const said = (page: Page) => page.waitForFunction(() => document.querySelector('.sf-plate')?.firstChild?.textContent || null).then((h) => h.jsonValue());

describe('a Fortune used in a booster pack', () => {
  it('shows the change over the open window, is saved at once, then closes', async () => {
    const { page, errors } = await packPage(['ink_brush', 'ash', 'chisel'], 2);
    const ids = await page.evaluate(() => [...(window as any).__dttm.S.ui.packSel]);
    await use(page);
    expect(await playing(page)).toBe(true);
    expect(await packOpen(page), 'the window waits').toBe(true);
    expect(await page.evaluate((ids) => {
      const saved = Object.values(localStorage).map((v) => { try { return JSON.parse(v as string); } catch { return null; } }).find((v) => v?.bag && v?.shop);
      return { pack: saved.pack, enh: saved.bag.filter((t: any) => ids.includes(t.id)).map((t: any) => t.enh) };
    }, ids), 'a closed tab loses nothing').toEqual({ pack: null, enh: ['inked', 'inked'] });
    expect(await said(page)).toBe('2 tiles are now Inked');
    expect(await packOpen(page)).toBe(true);
    await page.waitForFunction(() => !document.querySelector('.sf-fx'));
    expect(await packOpen(page)).toBe(false);
    expect(errors).toEqual([]);
    await page.context().close();
  });

  it('a double tap on Use skips nothing; a press jumps to the result and another closes it', async () => {
    const { page } = await packPage(['moon_dye'], 3);
    await page.dblclick('.pack-detail.on [data-act="pack-pick"][data-keep="0"]');
    expect(await page.evaluate(() => document.querySelector('.sf-plate')), 'still changing').toBeNull();
    await page.waitForTimeout(350);
    await page.keyboard.press('Enter');
    expect(await said(page)).toMatch(/Moon/);
    expect(await packOpen(page)).toBe(true);
    await page.waitForTimeout(350);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.sf-fx'));
    expect(await packOpen(page)).toBe(false);
    expect(await page.evaluate(() => (window as any).__dttm.S.ui.modal), 'the key did nothing else').toBeNull();
    await page.context().close();
  });

  it('a held Fortune does the same, and the window stays open with the changed tiles back in the row', async () => {
    const { page, errors } = await packPage(['star_shower', 'tea_leaves'], 0, { held: 'ash' });
    const ids = await page.evaluate(() => (window as any).__dttm.S.run.pack.dealt.slice(0, 2).map((t: any) => t.id));
    await page.evaluate((ids) => { const d = (window as any).__dttm; d.S.run.pack.options[0].fortuneId = 'chisel'; d.S.ui.packSel = ids; d.S.ui.fortune = 0; d.render(); }, ids);
    await page.click('[data-act="use-fortune"]');
    expect(await said(page)).toBe('2 tiles destroyed, gone from your bag');
    await page.waitForFunction(() => !document.querySelector('.sf-fx'));
    expect(await packOpen(page)).toBe(true);
    expect(await page.locator('.pack-dealt .tile').count()).toBe(3);
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.pack-dealt .tile')].every((t) => getComputedStyle(t).visibility === 'visible'))).toBe(true);
    expect(errors).toEqual([]);
    await page.context().close();
  });

  it('a Big pack keeps its window for the next pick', async () => {
    const { page } = await packPage(['jade_stamp', 'chisel'], 1, { picks: 2 });
    await use(page);
    expect(await said(page)).toMatch(/ has a Jade Seal$/);
    await page.waitForFunction(() => !document.querySelector('.sf-fx'));
    expect(await packOpen(page)).toBe(true);
    expect(await page.locator('.pack-dealt .tile').count()).toBe(5);
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.pack-dealt .tile')].every((t) => getComputedStyle(t).visibility === 'visible'))).toBe(true);
    await page.context().close();
  });

  it('Reduced motion only fades; Off plays nothing and says the result', async () => {
    const soft = await packPage(['mirror'], 2, { fx: 'gentle' });
    await use(soft.page);
    expect(await soft.page.evaluate(() => document.querySelector('.sf-fx')!.getAnimations({ subtree: true }).every((a) => (a.effect as KeyframeEffect).getKeyframes().every((k) => !k.transform || k.transform === 'none')))).toBe(true);
    await said(soft.page);
    await soft.page.waitForFunction(() => !document.querySelector('.sf-fx'));
    expect(await packOpen(soft.page)).toBe(false);
    await soft.page.context().close();
    const off = await packPage(['ink_brush'], 2, { fx: 'off' });
    await use(off.page);
    expect(await playing(off.page)).toBe(false);
    expect(await packOpen(off.page)).toBe(false);
    await off.page.waitForFunction(() => document.querySelector('#toast-root')?.textContent?.includes('2 tiles are now Inked'));
    await off.page.context().close();
  });

  it.runIf(process.env.FILM)('film', async () => {
    for (const [name, w, h, f] of [['mirror', 1280, 800, 'mirror'], ['ash', 390, 844, 'ash'], ['dye', 844, 390, 'moon_dye']] as const) {
      const { page } = await packPage([f, 'chisel', 'tea_leaves'], f === 'moon_dye' ? 3 : 2, { width: w, height: h });
      await use(page);
      const t0 = Date.now();
      for (let i = 0; i < 14; i++) { await page.screenshot({ path: `${process.env.FILM}/${name}-${String(i).padStart(2, '0')}-${Date.now() - t0}.png` }); await page.waitForTimeout(90); }
      await page.context().close();
    }
  });
});
