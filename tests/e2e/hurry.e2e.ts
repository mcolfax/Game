// A click, Space, Enter or the controller's A mid-Tally hurries it to 4x: same events, same result, about a quarter of the time.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-hurry'); });
afterAll(async () => { await srv?.close(); });

type D = { S: { run: Record<string, any>; ui: Record<string, any> }; render: () => void };

/** A run in its play phase with a few tiles woven into the Loom, ready to Tally. */
async function loomPage(): Promise<Page> {
  const page = await marketPage(srv, { width: 1280, height: 716 });
  await page.evaluate(() => { const d = (window as unknown as { __dttm: D }).__dttm; d.S.run.phase = 'play'; d.S.run.target = 1e9; d.S.ui.speed = 1; d.render(); });
  await page.waitForSelector('.screen.play');
  for (let k = 0; k < 9; k++) { await page.click('[data-act="hand"]'); await page.click('[data-act="cell"]:not(.filled)'); }
  return page;
}

/** Tallies the board as it stands, `how` says what hurries it (nothing, or a click / Space / Enter / the pad's A), and reports the result and the time. */
async function tallyOnce(page: Page, how: 'none' | 'click' | 'Space' | 'Enter' | 'pad' | 'bar') {
  const t0 = Date.now();
  await page.click('[data-act="tally"]');
  await page.waitForFunction(() => document.documentElement.classList.contains('tallying'));
  const started = Date.now();
  if (how === 'click') await page.mouse.click(5, 5);
  else if (how === 'Space' || how === 'Enter') await page.keyboard.press(how);
  else if (how === 'bar') await page.click('.settings [data-act="mute"]');
  else if (how === 'pad') await page.evaluate(() => window.dispatchEvent(new CustomEvent('dttm:hurry')));
  await page.waitForFunction(() => !(window as unknown as { __dttm: D }).__dttm.S.ui.animating, undefined, { timeout: 60_000 });
  const ms = Date.now() - started;
  const out = await page.evaluate(() => { const r = (window as unknown as { __dttm: D }).__dttm.S.run; return { score: r.score, gold: r.gold, phase: r.phase, tallies: r.talliesLeft }; });
  return { ...out, ms, sinceClick: Date.now() - t0 };
}

describe('hurrying a Tally', () => {
  it('ends with the same score, gold and phase in about a quarter of the time', async () => {
    const page = await loomPage();
    const saved = await page.evaluate(() => JSON.stringify((window as unknown as { __dttm: D }).__dttm.S.run));
    const slow = await tallyOnce(page, 'none');
    // Put the very same run back and play it again, hurried.
    await page.evaluate((s) => { const d = (window as unknown as { __dttm: D }).__dttm; d.S.run = JSON.parse(s); d.S.ui.selected = []; d.S.ui.scored = null; d.render(); }, saved);
    await page.waitForSelector('[data-act="tally"]');
    const fast = await tallyOnce(page, 'click');
    console.log(`Tally at 1x: ${slow.ms} ms; hurried: ${fast.ms} ms`);
    expect({ score: fast.score, gold: fast.gold, phase: fast.phase }).toEqual({ score: slow.score, gold: slow.gold, phase: slow.phase });
    expect(slow.score).toBeGreaterThan(0);
    expect(fast.ms).toBeLessThan(slow.ms * 0.45);
    expect(fast.ms).toBeGreaterThan(slow.ms * 0.12);
    await page.context().close();
  }, 120_000);

  it('Space, Enter and the pad\'s A hurry too, and the Space that starts a Tally does not', async () => {
    const page = await loomPage();
    const saved = await page.evaluate(() => JSON.stringify((window as unknown as { __dttm: D }).__dttm.S.run));
    const again = () => page.evaluate((s) => { const d = (window as unknown as { __dttm: D }).__dttm; d.S.run = JSON.parse(s); d.S.ui.selected = []; d.S.ui.scored = null; d.render(); }, saved);
    const slow = await tallyOnce(page, 'none');
    for (const how of ['Space', 'Enter', 'pad'] as const) {
      await again();
      const fast = await tallyOnce(page, how);
      expect(fast.score, how).toBe(slow.score);
      expect(fast.ms, how).toBeLessThan(slow.ms * 0.45);
    }
    // Starting a Tally with Space leaves it at its own pace.
    await again();
    const t = Date.now();
    await page.keyboard.press('Space');
    await page.waitForFunction(() => !(window as unknown as { __dttm: D }).__dttm.S.ui.animating, undefined, { timeout: 60_000 });
    expect(Date.now() - t).toBeGreaterThan(slow.ms * 0.8);
    // A press on a top-bar button (here the sound toggle) does its own job and leaves the pace alone.
    await again();
    const bar = await tallyOnce(page, 'bar');
    expect(bar.ms).toBeGreaterThan(slow.ms * 0.8);
    await page.context().close();
  }, 240_000);
});
