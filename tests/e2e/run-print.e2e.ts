// The run's print (src/ui/run-print.ts): the button is only on a won run's screen, the card fits every screen size and
// never moves or changes a pixel it has already laid while it prints, and the finished picture is the one that is saved.
import { mkdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';
import { MOON_LINES } from '../../src/ui/moon-talk';
import { collectorMoodPool, collectorSayPool } from '../../src/ui/collector-lines';

const longest = (lines: string[]): string => lines.reduce((a, b) => (b.length > a.length ? b : a));
/** The longest thing the Moon says on a win any Collector can end, and the longest parting line of the Masked Guest (whose
 *  rule is the longest). The game deals both at random, so a test that must see the fullest screen sets them. */
const LONGEST_QUIP = longest([...MOON_LINES.winBase, ...MOON_LINES.winHard, ...MOON_LINES.winDaily].map((l) => l.replaceAll('{d}', '10')));
const LONGEST_SAY = longest([...collectorSayPool('masked_guest'), ...collectorMoodPool('masked_guest', 'close'), ...collectorMoodPool('masked_guest', 'crushed')]);

const SHOTS = process.env.SHOTS; // set to a folder to keep pictures of every case
let s: Served;
beforeAll(async () => { if (SHOTS) mkdirSync(SHOTS, { recursive: true }); s = await serve('dist-e2e-print'); });
afterAll(async () => { await s?.close(); });

/** Put a won run on screen. `over` is merged into the run; `bands` rounds of cloth are kept from the end. */
async function win(page: Page, over: Record<string, unknown> = {}, o: { bands?: number; ui?: Record<string, unknown>; full?: boolean; quip?: string } = {}): Promise<void> {
  await page.evaluate(({ over, o }) => {
    const d = (window as any).__dttm, r = d.S.run;
    const n = over.reckoning ? 27 : 24, suits = ['coin', 'moon', 'knot'], pats = ['echo', 'triad', 'chain', 'stair', 'thread', 'pair', 'prism'];
    const at = (i: number) => ({ night: 1 + Math.floor(i / 3), hour: i % 3 });
    r.stats.hours = Array.from({ length: n }, (_, i) => ({ ...at(i), target: 300 * 1.4 ** i, score: Math.round(420 * 1.4 ** i), tallies: [1], paid: true }));
    r.cloth = Array.from({ length: n }, (_, i) => ({ n: at(i).night, h: at(i).hour, p: pats[(i * 5) % 7], s: suits[(i * 2 + (i >> 2)) % 3], ...(i >= 24 ? { c: ['reck_principal', 'reck_interest', 'reck_penalty'][i - 24] } : i % 3 === 2 ? { c: 'tide' } : {}) }));
    if (o.bands !== undefined) r.cloth = o.bands ? r.cloth.slice(-o.bands) : undefined;
    Object.assign(r, { seedText: '7E4JE7M', night: over.reckoning ? 9 : 8, hour: 2, phase: 'victory', reward: null, pack: null }, over);
    if (o.quip) r.stats.quip = o.quip;
    Object.assign(d.S.ui, { modal: null }, o.ui);
    if (o.full) { d.S.unlockedNow = ['Lantern Satchel', 'Tide Satchel', 'Merchant’s Purse', 'Gambler’s Pouch', 'Ascetic’s Bowl', 'Scribe’s Case', 'Paper Tiger', 'Hollow Mask', 'Thunder Kirin'].map((name) => ({ kind: 'satchel', id: 'lantern', name, glyph: '◕', cond: 'x' })); }
    if (d.S.ui.font === 'plain') { document.documentElement.dataset.font = 'plain'; document.documentElement.dataset.contrast = ''; }
    d.render();
  }, { over, o });
  await page.waitForSelector('.screen.end');
}
const shot = async (page: Page, name: string) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };
const box = (page: Page, sel: string) => page.evaluate((q) => { const r = document.querySelector(q)!.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, sel);
const fits = async (page: Page, sel: string) => {
  const [x, y, w, h] = await box(page, sel);
  const vp = page.viewportSize()!;
  expect(x, sel).toBeGreaterThanOrEqual(-1); expect(y, sel).toBeGreaterThanOrEqual(-1);
  expect(x + w, sel).toBeLessThanOrEqual(vp.width + 1); expect(y + h, sel).toBeLessThanOrEqual(vp.height + 1);
};
const still = { ui: { fx: 'off' } };

describe('the run’s print', () => {
  it('only the ink arrives: nothing moves, and no laid pixel of the cloth or paper changes', async () => {
    const page = await marketPage(s, { width: 1440, height: 900 });
    const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e)));
    await win(page);
    await page.click('[data-act="run-print"]');
    await page.waitForSelector('.rp-card');
    const seen = await page.evaluate(async () => {
      const c = document.querySelector<HTMLCanvasElement>('.rp-img')!, g = c.getContext('2d', { willReadFrequently: true })!;
      const out: { box: string; cloth: number; rows: number; words: number; roller: boolean }[] = [];
      const t0 = performance.now();
      while (performance.now() - t0 < 6500) {
        const r = c.getBoundingClientRect();
        const cloth = g.getImageData(0, 0, 240, c.height).data; let h = 0;
        for (let i = 0; i < cloth.length; i += 4) h = (h * 31 + cloth[i] + cloth[i + 1] * 3 + cloth[i + 3]) | 0;
        // Rows of the Moon with any gold, red or ink, and rows of words below it.
        const inked = (y: number, n: number) => { const d = g.getImageData(248, y, 630, n).data; let k = 0; for (let v = 0; v < n; v++) { for (let u = 0; u < 630; u++) { const i = (v * 630 + u) * 4; if (d[i + 2] < 150) { k++; break; } } } return k; };
        out.push({ box: [r.left, r.top, r.width, r.height].join(), cloth: h, rows: inked(101, 630), words: inked(760, 700), roller: !document.querySelector<HTMLElement>('.rp-roller')!.hidden });
        await new Promise((f) => setTimeout(f, 60));
      }
      return out;
    });
    expect(new Set(seen.map((x) => x.box)).size).toBe(1);
    expect(new Set(seen.map((x) => x.cloth)).size).toBe(1);
    expect(seen[0].words).toBe(0);
    for (let i = 1; i < seen.length; i++) { expect(seen[i].rows).toBeGreaterThanOrEqual(seen[i - 1].rows); expect(seen[i].words).toBeGreaterThanOrEqual(seen[i - 1].words); }
    expect(seen.some((x) => x.roller)).toBe(true);
    expect(seen.at(-1)!.roller).toBe(false);
    expect(seen.at(-1)!.words).toBeGreaterThan(200);
    // What was printed step by step is the same picture as the card drawn whole.
    const px = () => page.evaluate(() => document.querySelector<HTMLCanvasElement>('.rp-img')!.toDataURL());
    const printed = await px();
    await page.keyboard.press('Escape');
    expect(await page.$('.rprint')).toBeNull();
    await win(page, {}, still);
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    expect(await px() === printed).toBe(true);
    expect(errors).toEqual([]);
    await page.context().close();
  }, 60_000);

  it('a click finishes it, and closing half way leaves nothing running', async () => {
    const page = await marketPage(s, { width: 1280, height: 800 });
    const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e)));
    await win(page);
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-roller:not([hidden])');
    await shot(page, 'printing');
    await page.click('.rp-card'); await page.waitForTimeout(100);
    expect(await page.$('.rp-roller:not([hidden])')).toBeNull();
    await page.click('[data-tc="close"]');
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-roller:not([hidden])');
    await page.click('[data-tc="close"]'); await page.waitForTimeout(300);
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    expect(errors).toEqual([]);
    await page.context().close();
  }, 60_000);

  it('saves the finished picture, even while it is still printing', async () => {
    const page = await marketPage(s);
    await win(page);
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-tc="save"]')]);
    expect(dl.suggestedFilename()).toBe('debt-to-the-moon-paid-7e4je7m.png');
    if (SHOTS) await dl.saveAs(`${SHOTS}/saved.png`);
    await page.click('[data-tc="close"]');
    // On the claude.ai page it goes through the page's downloads capability.
    await page.evaluate(() => { (window as any).claude = { use: async () => ({ save: async (r: any) => { (window as any).__saved = [r.filename, r.data.type]; return { status: 'saved' }; } }) }; });
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    await page.click('[data-tc="save"]');
    await page.waitForFunction(() => (window as any).__saved);
    expect(await page.evaluate(() => (window as any).__saved)).toEqual(['debt-to-the-moon-paid-7e4je7m.png', 'image/png']);
    await page.context().close();
  }, 60_000);

  it('in the desktop app the app saves it, one save window at a time; failures are told', async () => {
    // Stands in for the app: records each call, and `save_image` waits for `__answer`.
    const page = await marketPage(s, { init: `{
      const main = { label: 'main', windowLabel: 'main' }; window.__calls = [];
      window.__TAURI_INTERNALS__ = { metadata: { currentWindow: main, currentWebview: main }, transformCallback: () => 0, invoke: (cmd, args, o) => {
        if (cmd !== 'save_image') return cmd.startsWith('plugin:updater') ? Promise.resolve(null) : Promise.reject('not here');
        window.__calls.push([o.headers['file-name'], String.fromCharCode(...args.slice(1, 4))]);
        return new Promise((ok, no) => { window.__answer = { ok, no }; });
      } };
    }` });
    let downloads = 0; page.on('download', () => downloads++);
    await win(page, {}, still);
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    const note = (text: string) => page.waitForFunction((t) => document.querySelector('.tcard-note')!.textContent === t, text, { timeout: 5000 });
    const save = async (n: number) => { await page.click('[data-tc="save"]'); await page.waitForFunction((k) => (window as any).__calls.length === k, n, { timeout: 5000 }); };
    await save(1);
    await page.click('[data-tc="save"]'); // the save window is still up
    await page.evaluate(() => (window as any).__answer.ok({ file: 'debt-to-the-moon-paid-7e4je7m.png', folder: 'Downloads' }));
    await note('Saved as debt-to-the-moon-paid-7e4je7m.png in Downloads.');
    await fits(page, '.tcard-note');
    expect(await page.evaluate(() => (window as any).__calls)).toEqual([['debt-to-the-moon-paid-7e4je7m.png', 'PNG']]);
    await save(2);
    await page.evaluate(() => (window as any).__answer.no('that folder does not allow it'));
    await note('Could not save the picture: that folder does not allow it. Try again, or try Copy.');
    await fits(page, '.tcard-note');
    await save(3);
    await page.evaluate(() => (window as any).__answer.ok(null));
    await note('Not saved.');
    expect(downloads).toBe(0);
    await page.context().close();
  }, 60_000);

  it('Copy and Share say so when they fail, and a cancelled Share says nothing', async () => {
    const page = await marketPage(s, { init: `
      navigator.canShare = () => true;
      navigator.share = () => Promise.reject(new DOMException('', window.__share));
      navigator.clipboard.write = () => Promise.reject(new Error('refused'));` });
    await win(page, {}, still);
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    const press = async (b: string) => { await page.click(`[data-tc="${b}"]`); await page.waitForTimeout(100); return page.textContent('.tcard-note'); };
    await page.evaluate(() => { (window as any).__share = 'AbortError'; });
    expect(await press('share')).toBe('');
    await page.evaluate(() => { (window as any).__share = 'NotAllowedError'; });
    expect(await press('share')).toBe('Could not share here. Try Save image or Copy.');
    expect(await press('copy')).toBe('Could not copy here. Try Save image.');
    await page.context().close();
  }, 60_000);

  it('is offered after a win only', async () => {
    const page = await marketPage(s);
    expect(await page.$('[data-act="run-print"]')).toBeNull();
    await page.evaluate(() => { const d = (window as any).__dttm, r = d.S.run; r.phase = 'gameover'; r.gameOverReason = 'x'; r.stats.death = 'x'; d.render(); });
    await page.waitForSelector('.screen.end');
    expect(await page.$('[data-act="run-print"]')).toBeNull();
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.reckoning = true; d.render(); });
    expect(await page.$('[data-act="run-print"]')).toBeNull();
    await page.context().close();
  }, 60_000);

  const KINDS: [string, Record<string, unknown>, number?, Record<string, unknown>?][] = [
    ['usual', {}], ['short-cloth', {}, 9], ['no-cloth', {}, 0], ['daily', { daily: '2026-12-23' }], ['weekly', { weekly: '2026-12-28' }],
    ['challenge', { challenge: 'penny_pincher', debt: 1 }], ['reckoning', { reckoning: true, bossId: 'reck_penalty', moonSays: 'Fine.' }],
    ['plain-contrast', {}, 24, { font: 'plain', contrast: true, colorMode: 'redgreen' }], ['long-seed', { seedText: 'WWWWWWWWWWWWWWWWWWWWWWWWWWWWWW', satchelId: 'plain', debt: 8 }],
  ];
  it.each(KINDS)('has a card for: %s', async (name, over, bands, ui) => {
    const page = await marketPage(s, { width: 1440, height: 900 });
    const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e)));
    await win(page, over, { bands, ui: { fx: 'off', ...ui } });
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    await fits(page, '.rp-card'); await fits(page, '.tcard-actions');
    await shot(page, `kind-${name}`);
    expect(errors).toEqual([]);
    await page.context().close();
  }, 60_000);

  it.each([['full', 1440, 900], ['deck', 1280, 800], ['laptop', 1366, 768], ['short', 1280, 600], ['side-phone', 667, 375], ['side-phone-l', 844, 390], ['upright', 390, 844], ['small-upright', 360, 640], ['tablet', 768, 1024]] as const)('fits: %s %ix%i', async (name, width, height) => {
    const page = await marketPage(s, { width: Math.max(width, 1280), height: Math.max(height, 800) });
    await page.setViewportSize({ width, height });
    await win(page, {}, { ...still, full: true });
    await page.waitForTimeout(300);
    await shot(page, `win-${name}`);
    if (width > height) expect(await page.evaluate(() => new Set([...document.querySelectorAll('.title-actions .btn')].map((b) => Math.round(b.getBoundingClientRect().top + b.getBoundingClientRect().height / 2) >> 4)).size), 'button rows').toBe(1);
    if (width > height) for (const b of ['run-print', 'menu', 'new-run', 'retry', 'endless']) await fits(page, `.title-actions [data-act="${b}"]`);
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    await fits(page, '.rp-card'); await fits(page, '.tcard-actions');
    await shot(page, `print-${name}`);
    await page.context().close();
  }, 60_000);

  it('leaves room for every other button the win screen can hold', async () => {
    const page = await marketPage(s, { width: 1280, height: 800 });
    const bad: string[] = [];
    for (const [w, h] of [[1280, 800], [1366, 768], [1440, 900], [667, 375]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const [name, over] of [['due', {}], ['daily', { daily: '2026-12-23' }], ['weekly', { weekly: '2026-12-21' }]] as const) {
        await page.evaluate(() => { const p = (window as any).__dttm.S.profile; p.interest = 99; p.stamps = ['a', 'b', 'c', 'd', 'e', 'f']; });
        await win(page, { daily: undefined, weekly: undefined, ...over }, still);
        await page.waitForTimeout(200);
        await shot(page, `room-${name}-${w}`);
        const low = await page.evaluate(() => Math.max(...[...document.querySelectorAll('.title-actions .btn')].map((b) => b.getBoundingClientRect().bottom)));
        const without = await page.evaluate(() => { document.querySelector<HTMLElement>('[data-act="run-print"]')!.style.display = 'none'; return Math.max(...[...document.querySelectorAll('.title-actions .btn')].map((b) => b.getBoundingClientRect().bottom)); });
        if (low > h) bad.push(`${name} ${w}x${h}: ${low} (${without} without the print)`);
        await page.evaluate(() => { document.querySelector<HTMLElement>('[data-act="run-print"]')!.style.display = ''; });
      }
    }
    expect(bad).toEqual([]);
    await page.context().close();
  }, 60_000);

  it.each(['normal', 'plain'])('the PAID IN FULL stamp covers no words, and the fullest win screen is not cut off (%s font)', async (font) => {
    const page = await marketPage(s, { width: 1440, height: 900 });
    const bad: string[] = [];
    // The longest Collector rule, a first win (its Painted backdrops card), nine unlocks, the Moon's offer and the longest pair of lines; the Endless Week's
    // and the Daily Moon's line; the Reckoning.
    const full = { reckoning: false, weekly: undefined, daily: undefined, moonSays: undefined, bossId: 'masked_guest', collectorSays: { night: 8, id: 'masked_guest', say: LONGEST_SAY } };
    const kinds: [string, Record<string, unknown>][] = [['offer', full], ['weekly', { ...full, weekly: '2026-12-21' }], ['daily', { ...full, daily: '2026-12-23' }], ['reckoning', { ...full, reckoning: true, bossId: 'reck_penalty', moonSays: 'Fine.' }]];
    for (const [w, h] of [[1440, 900], [1920, 1080], [1280, 800], [1366, 768], [1280, 600], [844, 390], [667, 375], [390, 844], [360, 640], [768, 1024]]) {
      await page.setViewportSize({ width: w, height: h });
      for (const [name, over] of kinds) {
        await page.evaluate(() => { Object.assign((window as any).__dttm.S.profile, { wins: 1, reckoningWon: 0, interest: 99, stamps: ['a', 'b', 'c', 'd', 'e', 'f'] }); });
        await win(page, over, { ui: { fx: 'off', font }, full: true, quip: LONGEST_QUIP });
        await page.waitForTimeout(100);
        await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect!.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => 0))));
        await shot(page, `stamp-${font}-${name}-${w}`);
        if (name !== 'reckoning') expect(await page.evaluate(() => document.querySelector('.screen.end')!.textContent), 'the longest lines are on screen').toSatisfy((t: string) => t.includes(LONGEST_QUIP) && t.includes(LONGEST_SAY));
        const found = await page.evaluate(() => {
          const out: string[] = [], paper = document.querySelector('.stmt')!, st = paper.querySelector('.stamp')!.getBoundingClientRect(), p = paper.getBoundingClientRect();
          const words = document.createTreeWalker(document.querySelector('.screen.end')!, NodeFilter.SHOW_TEXT);
          while (words.nextNode()) {
            const n = words.currentNode; if (!n.textContent!.trim() || n.parentElement!.closest('.stmt .stamp')) continue;
            const g = document.createRange(); g.selectNodeContents(n);
            if ([...g.getClientRects()].some((b) => Math.min(b.right, st.right) - Math.max(b.left, st.left) > 0.5 && Math.min(b.bottom, st.bottom) - Math.max(b.top, st.top) > 0.5)) out.push(`stamp on "${n.textContent!.trim()}"`);
          }
          if (st.left < p.left || st.right > p.right || st.top < p.top || st.bottom > p.bottom) out.push('stamp off the paper');
          const sheet = document.querySelector('.screen.end > .sheet')!;
          if (document.documentElement.classList.contains('staged') && sheet.scrollHeight > sheet.clientHeight + 1) out.push(`sheet cut by ${sheet.scrollHeight - sheet.clientHeight}`);
          return out;
        });
        bad.push(...found.map((f) => `${name} ${w}x${h}: ${f}`));
      }
    }
    expect(bad).toEqual([]);
    await page.context().close();
  }, 120_000);

  it('works from a controller, which stays on the card', async () => {
    const page = await marketPage(s, { init: `window.__pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) }; navigator.getGamepads = () => [window.__pad];` });
    await win(page, {}, still);
    const tap = async (i: number) => { for (const on of [true, false]) { await page.evaluate(([i, on]) => { (window as any).__pad.buttons[i as number].pressed = on; }, [i, on] as const); await page.waitForTimeout(80); } };
    await page.evaluate(() => window.dispatchEvent(new Event('gamepadconnected')));
    await tap(14); // wakes the pad
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-act="run-print"]')!.click());
    await page.waitForSelector('.rp-card'); await page.waitForTimeout(100);
    const on = () => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.pad-focus')].map((e) => e.dataset.tc ?? e.dataset.act));
    expect(await on()).toEqual(['save']);
    for (let i = 0; i < 4; i++) await tap(15);
    expect(await on()).toEqual(['close']);
    await tap(9); // Start does not open the pause menu behind it
    expect(await page.$('#app .overlay')).toBeNull();
    await tap(0);
    expect(await page.$('.rprint')).toBeNull();
    await page.click('[data-act="run-print"]'); await page.waitForSelector('.rp-card');
    await tap(1); await tap(1);
    expect(await page.$('.rprint')).toBeNull();
    await page.context().close();
  }, 60_000);
});
