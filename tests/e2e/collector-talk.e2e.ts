// The Collector's parting line in the real build (ui/collector-lines.ts): chosen as the paying Tally lands, from the
// Collector's own lines (a crushing payment often gets one of its "twice over" lines), kept on the run, so the
// "Collector paid" sheet shows the same line after a redraw and after a reload.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, skipEntrance, type Served } from './helpers';
import { collectorSayPool, collectorMoodPool } from '../../src/ui/collector-lines';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-collector'); }, 120_000);
afterAll(async () => { await s?.close(); });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dttm = { S: { run: any; ui: { animating: boolean } }; render: () => void; startHour: (r: unknown) => void };

/** A run at Night 1's Collector round, against `bossId`, with Glim's offers off. */
async function collectorRound(bossId: string): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true, wagers: false }))});`);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  await page.evaluate((id) => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const r = d.S.run;
    Object.assign(r, { night: 1, hour: 2, bossId: id });
    d.startHour(r);
    d.render();
  }, bossId);
  await skipEntrance(page);
  return page;
}

const said = (page: Page) => page.locator('.sheet.reward.rw-collector .rw-say').innerText();
const kept = (page: Page) => page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.collectorSays as { night: number; id: string; say: string });

describe("The Collector's parting line", () => {
  it('is one of their lines, chosen as the round is paid, and the same after a redraw and a reload', async () => {
    const page = await collectorRound('fog');
    // One tile on the Loom, nothing owed (so it counts as paid twice over), and Tally.
    await page.keyboard.press('1');
    await page.keyboard.press('s');
    await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.target = 0; d.render(); });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => !(window as unknown as { __dttm: Dttm }).__dttm.S.ui.animating, null, { timeout: 20_000 });
    await page.waitForSelector('.sheet.reward.rw-collector .rw-say');
    const line = (await said(page)).replace(/^“|”$/g, '');
    expect([...collectorSayPool('fog'), ...collectorMoodPool('fog', 'crushed')]).toContain(line);
    expect(await kept(page)).toEqual({ night: 1, id: 'fog', say: line });
    await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.render());
    expect(await said(page)).toBe(`“${line}”`);
    await page.reload();
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="continue"]')) await page.click('[data-act="continue"]');
    await page.waitForSelector('.sheet.reward.rw-collector .rw-say', { timeout: 20_000 });
    expect(await said(page)).toBe(`“${line}”`);
  }, 120_000);
});
