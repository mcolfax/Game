// Touch input on a Steam Deck sized screen: a finger is not a mouse, so a tap can be slow, or wobble a little.
// Every one of these must still pick the tile up.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build, preview, type PreviewServer } from 'vite';
import { chromium, type Browser } from 'playwright';

let server: PreviewServer;
let browser: Browser;
let url = '';
beforeAll(async () => {
  await build({ logLevel: 'silent', build: { outDir: 'dist-e2e-touch', emptyOutDir: true } });
  server = await preview({ logLevel: 'silent', build: { outDir: 'dist-e2e-touch' }, preview: { port: 0 } });
  url = (server.resolvedUrls?.local[0] ?? '').replace(/\/$/, '');
  browser = await chromium.launch();
});
afterAll(async () => {
  await browser?.close();
  await new Promise<void>((r) => (server ? server.httpServer.close(() => r()) : r()));
});

describe('touch taps on a tile in the hand', () => {
  it('select it however the finger lands', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(`${url}/?e2e`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await page.tap('[data-act="skip-welcome"]');
    await page.tap('[data-act="setup"]');
    await page.tap('[data-act="start"]');
    await page.waitForSelector('.handbar');
    await page.waitForTimeout(1500);

    const touch = async (x: number, y: number, o: { dx?: number; dy?: number; hold?: number }) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      const down = Date.now();
      for (let i = 1; i <= 3 && (o.dx || o.dy); i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + ((o.dx ?? 0) * i) / 3, y: y + ((o.dy ?? 0) * i) / 3 }] });
      }
      // The finger stays down `hold` ms in all, counted from touchStart: each move above can take a frame or more, and on a
      // busy machine a "500 ms" tap that waited 500 ms after its moves ran past the 650 ms press-and-hold and read the tile.
      await page.waitForTimeout(Math.max(0, (o.hold ?? 60) - (Date.now() - down)));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(250);
    };
    const cases: [string, { dx?: number; dy?: number; hold?: number }][] = [
      ['clean tap', {}],
      ['wobbly tap (6px)', { dx: 6, dy: 4 }],
      ['wobbly tap (12px)', { dx: 12, dy: 8 }],
      ['wobbly tap (15px)', { dx: 15, dy: 5 }],
      ['slow tap (500ms)', { hold: 500 }],
      ['slow wobbly tap', { dx: 8, hold: 500 }],
    ];
    const failed: string[] = [];
    for (const [name, o] of cases) {
      await page.evaluate(() => { const d = (window as unknown as { __dttm: { S: { ui: { selected: number[] } }; render: () => void } }).__dttm; d.S.ui.selected = []; d.render(); });
      const box = (await (await page.$('.hand .tile'))!.boundingBox())!;
      await touch(box.x + box.width / 2, box.y + box.height / 2, o);
      const n = await page.evaluate(() => (window as unknown as { __dttm: { S: { ui: { selected: number[] } } } }).__dttm.S.ui.selected.length);
      if (n !== 1) failed.push(name);
    }
    await ctx.close();
    expect(failed, 'taps that did not select the tile').toEqual([]);
  });
});

describe('reading a tile', () => {
  it('shows what it does only while it is held, in the hand, on the Loom and in the bag', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(`${url}/?e2e`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await page.tap('[data-act="skip-welcome"]');
    await page.tap('[data-act="setup"]');
    await page.tap('[data-act="start"]');
    await page.waitForSelector('.handbar');
    await page.waitForTimeout(1500);
    // Make the first two tiles in the hand special: an Ember tile and a Gilded one.
    const ids = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { hand: { id: number; enh: string }[] } }; render: () => void } }).__dttm;
      d.S.run.hand[0].enh = 'ember'; d.S.run.hand[1].enh = 'gilded'; d.render();
      return d.S.run.hand.slice(0, 2).map((t) => t.id);
    });
    const tipText = () => page.evaluate(() => { const t = document.getElementById('tip-root'); return t?.classList.contains('show') ? t.textContent ?? '' : ''; });
    const problems: string[] = [];
    /** Put a finger on the element and keep it there; returns a function that lifts it. */
    const press = async (sel: string) => {
      const box = (await (await page.$(sel))!.boundingBox())!;
      const pt = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pt] });
      return () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const hold = async (sel: string, want: RegExp, where: string) => {
      const lift = await press(sel);
      await page.waitForTimeout(900);
      if (!want.test(await tipText())) problems.push(`${where}: no description while held`);
      await lift();
      await page.waitForTimeout(300);
      if (await tipText()) problems.push(`${where}: description stayed up after letting go`);
    };

    // A quick tap in the hand only selects the tile: no description.
    await page.tap(`[data-hand-tile="${ids[0]}"]`);
    await page.waitForTimeout(300);
    if (await tipText()) problems.push('hand: a quick tap showed the description');
    if (!(await page.$(`[data-hand-tile="${ids[0]}"].sel`))) problems.push('hand: tapping no longer selects the tile');
    await hold(`[data-hand-tile="${ids[1]}"]`, /Gilded|\$1/, 'hand');

    // On the Loom, once played.
    await page.tap('[data-act="cell"][data-i="0"]');
    await page.waitForTimeout(500);
    await hold(`.cell .tile[data-tip="tile:${ids[0]}"]`, /Mult/, 'loom');

    // In the bag.
    const bagId = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { bag: { id: number; enh: string }[]; drawPile: { id: number }[] } } } }).__dttm;
      // (a tile still to draw: the bag opens on "Left to draw", and bag[0] may be in the hand already)
      const id = d.S.run.drawPile[0].id;
      const t = d.S.run.bag.find((x) => x.id === id)!;
      t.enh = 'inked';
      return id;
    });
    await page.tap('[data-act="bag"]');
    await page.waitForSelector('.overlay .bag-tiles');
    if (!(await page.$(`.overlay [data-tip="tile:${bagId}:bag"]`))) problems.push('bag: the special tile is not listed');
    else await hold(`.overlay [data-tip="tile:${bagId}:bag"]`, /Chips/, 'bag');
    await ctx.close();
    expect(problems).toEqual([]);
  });
});

describe('the B button (Escape)', () => {
  it('puts picked tiles back', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${url}/?e2e`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
    await page.click('[data-act="setup"]');
    await page.click('[data-act="start"]');
    await page.waitForSelector('.handbar');
    await page.waitForTimeout(1500);
    const selected = () => page.evaluate(() => (window as unknown as { __dttm: { S: { ui: { selected: number[] } } } }).__dttm.S.ui.selected.length);
    await page.click('.hand .tile');
    await page.click('.hand .tile >> nth=1');
    const before = await selected();
    await page.keyboard.press('Escape');
    const after = await selected();
    await ctx.close();
    expect([before, after]).toEqual([2, 0]);
  });
});

describe('the Burn button', () => {
  it('says so when every Burn is used', async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${url}/?e2e`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
    await page.click('[data-act="setup"]');
    await page.click('[data-act="start"]');
    await page.waitForSelector('.handbar');
    const before = await page.textContent('.handbar .burn');
    await page.evaluate(() => { const d = (window as unknown as { __dttm: { S: { run: { burnsLeft: number } }; render: () => void } }).__dttm; d.S.run.burnsLeft = 0; d.render(); });
    const after = await page.textContent('.handbar .burn');
    await ctx.close();
    expect(before).not.toMatch(/none left/);
    expect(after).toMatch(/none left/);
  });

  // A Mac full-screen window (1512 x 949 at 2x) with Large text: the compact stage is drawn at 1.25x, with its text
  // zoomed up to make up for the snapped scale. That is where both of these went wrong.
  async function scaledRound() {
    const ctx = await browser.newContext({ viewport: { width: 1512, height: 949 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    await page.goto(`${url}/?e2e`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
    await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
    await page.evaluate(() => { (window as unknown as { __dttm: { S: { ui: { textSize: string } } } }).__dttm.S.ui.textSize = 'large'; window.dispatchEvent(new Event('resize')); });
    await page.click('[data-act="setup"]');
    await page.fill('#seedInput', 'ABC');
    await page.click('[data-act="start"]');
    await page.waitForSelector('.screen.play .handbar');
    expect(await page.evaluate(() => document.getElementById('app')!.style.transform)).toBe('scale(1.25)');
    return { ctx, page };
  }

  it('keeps its size and its one-line label whatever the label says, on a scaled-up stage', async () => {
    const { ctx, page } = await scaledRound();
    const shapes = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { burnsLeft: number; hand: { id: number }[] }; ui: { selected: number[] } }; render: () => void } }).__dttm;
      const out: string[] = [];
      for (const set of [() => { d.S.run.burnsLeft = 2; d.S.ui.selected = []; }, () => { d.S.ui.selected = d.S.run.hand.slice(0, 2).map((t) => t.id); }, () => { d.S.ui.selected = []; d.S.run.burnsLeft = 0; }]) {
        set();
        d.render();
        const b = document.querySelector<HTMLElement>('.handbar .burn')!;
        const small = b.querySelector('small')!;
        const range = document.createRange();
        range.selectNodeContents(small);
        const r = b.getBoundingClientRect(), t = range.getBoundingClientRect();
        const lines = range.getClientRects().length;
        const inside = t.left >= r.left - 0.5 && t.right <= r.right + 0.5 && t.bottom <= r.bottom + 0.5;
        out.push(`${Math.round(r.width)}x${Math.round(r.height)} ${lines} line${lines > 1 ? 's' : ''}${inside ? '' : ' (spills)'}`);
      }
      return out;
    });
    await ctx.close();
    expect(shapes).toEqual([shapes[0], shapes[0], shapes[0]]);
    expect(shapes[0]).toMatch(/ 1 line$/);
  });

  it('burns tiles away while the tiles kept stand still, then slides them only left, on a scaled-up stage', async () => {
    const { ctx, page } = await scaledRound();
    await page.locator('[data-act="hand"]').nth(1).click();
    await page.locator('[data-act="hand"]').nth(3).click();
    const before = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-hand-tile]')].map((t) => [t.dataset.handTile, t.getBoundingClientRect().left])));
    // Where every tile in the hand stands on each frame from the Burn until the hand has settled.
    await page.evaluate(() => {
      const w = window as unknown as { trace: Record<string, number>[] };
      w.trace = [];
      const t0 = performance.now();
      const frame = () => {
        w.trace.push(Object.fromEntries([...document.querySelectorAll<HTMLElement>('[data-hand-tile]')].map((t) => [t.dataset.handTile, t.getBoundingClientRect().left])));
        if (performance.now() - t0 < 2000) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    await page.keyboard.press('b');
    await page.waitForTimeout(2200);
    const trace = await page.evaluate(() => (window as unknown as { trace: Record<string, number>[] }).trace);
    const settled = trace[trace.length - 1];
    await ctx.close();
    const kept = Object.keys(before).filter((id) => id in settled);
    const drawn = Object.keys(settled).filter((id) => !(id in before));
    expect(kept.length).toBe(3);
    expect(drawn.length).toBe(2);
    const problems: string[] = [];
    for (const id of kept) {
      let last = before[id];
      for (const f of trace) {
        if (f[id] > before[id] + 0.5) { problems.push(`tile ${id} stood right of where it was (${Math.round(f[id])} > ${Math.round(before[id])})`); break; }
        if (f[id] > last + 0.5) { problems.push(`tile ${id} moved right during the slide`); break; }
        last = f[id];
      }
    }
    // The new tiles only leave the Bag once the kept tiles have finished closing the gaps.
    const slideEnd = trace.findIndex((f) => kept.every((id) => Math.abs(f[id] - settled[id]) < 0.5));
    const firstFlight = trace.findIndex((f, i) => i > 0 && drawn.some((id) => Math.abs(f[id] - trace[0][id]) >= 0.5));
    if (firstFlight >= 0 && firstFlight < slideEnd) problems.push('a new tile left the Bag before the kept tiles had finished sliding');
    expect(problems).toEqual([]);
  });
});
