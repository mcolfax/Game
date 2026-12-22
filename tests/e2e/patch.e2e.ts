// A redraw patches the page into its new state instead of rebuilding it (main.ts, patchPage): elements that come out
// exactly the same are kept, everything else is replaced. These check that the result is always exactly the page a
// rebuild would give, on real screens captured from a game, and that in the game what changed is replaced (so it plays
// its entrance animation) while what did not stays put, with the keyboard focus and typed text behaving as before.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-patch'); });
afterAll(async () => { await srv?.close(); });

type D = { S: { screen: string; run: { phase: string; hand: { id: number }[]; shop: unknown[]; gold: number } | null; ui: Record<string, unknown> }; render: () => void; rollShop: (r: unknown) => unknown[]; patchPage: (parent: Node, fresh: DocumentFragment) => void };
const dttm = 'window.__dttm';

async function title(): Promise<Page> {
  const ctx = await srv.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(`${srv.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  return page;
}
async function play(page: Page, seed?: string): Promise<void> {
  await page.click('[data-act="setup"]');
  if (seed) await page.fill('#seedInput', seed);
  await page.click('[data-act="start"]');
  await page.waitForSelector('.screen.play .handbar');
  await page.waitForTimeout(500);
}
const snap = (page: Page) => page.evaluate(() => document.getElementById('app')!.innerHTML);
const poke = (page: Page, f: string) => page.evaluate(`(() => { const d = ${dttm}; ${f}; d.render(); })()`);

describe('patching the page instead of rebuilding it', () => {
  it('turns any real screen into any other exactly as a fresh build would', async () => {
    const page = await title();
    const shots: [string, string][] = [];
    const take = async (name: string) => { await page.waitForTimeout(250); shots.push([name, await snap(page)]); };
    await take('title');
    await page.click('[data-act="setup"]'); await take('new run');
    await page.fill('#seedInput', 'ABC'); await take('new run, seed typed');
    await page.click('[data-act="start"]'); await page.waitForSelector('.screen.play .handbar'); await take('round');
    await page.click('[data-act="hand"]'); await take('tile picked');
    await page.click('[data-act="cell"]:not(.filled)'); await take('tile placed');
    await page.keyboard.press('1'); await take('another picked');
    await page.keyboard.press('b'); await page.waitForTimeout(600); await take('burned');
    await page.keyboard.press('p'); await take('patterns open');
    await page.keyboard.press('Escape'); await take('patterns closed');
    await poke(page, 'const r = d.S.run; r.gold = 99; r.shop = d.rollShop(r); r.phase = "shop"'); await page.waitForSelector('.screen.shop'); await take('market');
    await page.click('[data-act="ware"]'); await take('ware open');
    await poke(page, 'd.S.ui.ware = null; d.S.ui.modal = "settings"'); await take('settings');
    await poke(page, 'd.S.ui.modal = null');
    await poke(page, 'd.S.screen = "collection"'); await take('collection');
    await poke(page, 'd.S.screen = "records"'); await take('records');
    await poke(page, 'd.S.screen = "menu"'); await take('menu');

    const res = await page.evaluate((shots) => {
      const d = (window as unknown as { __dttm: D }).__dttm;
      const parse = (html: string) => { const t = document.createElement('template'); t.innerHTML = html; return t; };
      const bad: string[] = [];
      let kept = 0, pairs = 0;
      for (const [from, a] of shots) for (const [to, b] of shots) {
        const box = document.createElement('div');
        box.innerHTML = a;
        const before = new Set(box.querySelectorAll('*'));
        d.patchPage(box, parse(b).content);
        if (box.innerHTML !== parse(b).innerHTML) bad.push(`${from} -> ${to}`);
        if (from !== to) { pairs++; kept += [...box.querySelectorAll('*')].filter((e) => before.has(e)).length / Math.max(1, box.querySelectorAll('*').length); }
      }
      return { bad, avgKept: kept / pairs, n: shots.length };
    }, shots);
    expect(res.n).toBe(16);
    expect(res.bad).toEqual([]);
    expect(res.avgKept).toBeGreaterThan(0.05); // (it really did reuse parts, across screens as different as these)
  });

  it('replaces a text field rather than keep what was typed in it, as a rebuild did', async () => {
    const page = await title();
    const out = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: D }).__dttm;
      const box = document.createElement('div');
      box.innerHTML = '<p>x</p><input value="saved"><textarea>saved</textarea>';
      const [input, area] = [box.querySelector('input')!, box.querySelector('textarea')!];
      input.value = 'typed'; area.value = 'typed';
      const t = document.createElement('template'); t.innerHTML = '<p>x</p><input value="saved"><textarea>saved</textarea>';
      d.patchPage(box, t.content);
      return [box.querySelector('input') !== input, box.querySelector('input')!.value, box.querySelector('textarea')!.value];
    });
    expect(out).toEqual([true, 'saved', 'saved']);
  });

  it('on a round, picking a tile swaps that tile and leaves the board, the panels and the other tiles in place', async () => {
    const page = await title();
    await play(page);
    const out = await page.evaluate(async () => {
      (window as unknown as { __dttm: D }).__dttm.render(); // (the first redraw after a deal drops the tiles' one-time deal class)
      const keep = ['.board .loom', '.panel.left', '.panel.right', '.handbar'].map((s) => document.querySelector(s));
      const cells = [...document.querySelectorAll('[data-act="cell"]')];
      const tiles = [...document.querySelectorAll('.tile.in-hand')];
      (tiles[2] as HTMLElement).click();
      await new Promise((r) => setTimeout(r, 100));
      const now = [...document.querySelectorAll('.tile.in-hand')];
      return {
        keptParts: keep.map((e) => !!e && e.isConnected),
        keptCells: cells.every((c) => c.isConnected),
        picked: [now[2] !== tiles[2], now[2].classList.contains('sel')],
        othersKept: now.filter((t, i) => i !== 2 && t === tiles[i]).length,
      };
    });
    expect(out.keptParts).toEqual([true, true, true, true]);
    expect(out.keptCells).toBe(true);
    expect(out.picked).toEqual([true, true]);
    expect(out.othersKept).toBe(4);
  });

  it('an effect that finished holding its end pose lets go of it at a redraw that keeps its element; one still playing carries on', async () => {
    const page = await title();
    await play(page);
    const out = await page.evaluate(async () => {
      const d = (window as unknown as { __dttm: D }).__dttm;
      d.render();
      const loom = document.querySelector<HTMLElement>('.board .loom')!, panel = document.querySelector<HTMLElement>('.panel.right')!;
      const held = loom.animate([{ opacity: 1 }, { opacity: 0.2 }], { duration: 20, fill: 'forwards' });
      await held.finished;
      const playing = panel.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }], { duration: 5000 });
      const during = getComputedStyle(loom).opacity;
      document.querySelectorAll<HTMLElement>('.tile.in-hand')[2].click(); // a pick: the round redraws (a redraw that changes
      await new Promise((r) => setTimeout(r, 100)); //                     nothing leaves the screen alone, as it always did)
      return { kept: loom.isConnected && panel.isConnected, during, after: getComputedStyle(loom).opacity, playing: playing.playState };
    });
    // (a rebuild dropped both with the old elements; the one still playing is the in-place update's gain)
    expect(out).toEqual({ kept: true, during: '0.2', after: '1', playing: 'running' });
  });

  it('after a Tally with every effect (the count at the Loom, the rolling total, the gold frame, the coins), the round redraws exactly as a fresh build', async () => {
    const page = await title();
    // A fixed deal: the first three tiles dealt on this seed, laid along the top row, weave a pattern. On a random seed
    // they often weave nothing ("Nothing woven…", a total of 0), and then no plates rise however small the debt.
    await play(page, 'ABC');
    for (let k = 0; k < 3; k++) { await page.click('[data-act="hand"]'); await page.click('[data-act="cell"]:not(.filled)'); }
    // A tiny debt: every hit is a blow, the total rolls, the gold flies to the purse, and the hour is paid.
    await poke(page, 'const r = d.S.run; r.target = r.score + 1; d.S.ui.fx = "full"; d.S.ui.speed = 3');
    await page.click('[data-act="tally"]');
    await page.waitForSelector('.count .ct-total:not([hidden]) .reel', { timeout: 20_000 });
    await page.waitForFunction(() => {
      const d = (window as unknown as { __dttm: D }).__dttm;
      return !d.S.ui.animating && d.S.run?.phase === 'reward';
    }, null, { timeout: 30_000 });
    const out = await page.evaluate(async () => {
      const d = (window as unknown as { __dttm: D }).__dttm;
      const app = document.getElementById('app')!;
      const settle = async () => { d.render(); await new Promise((r) => setTimeout(r, 300)); }; // (and let the text fitting run)
      const screen = () => {
        const s = app.querySelector('.screen.play')!.cloneNode(true) as HTMLElement;
        s.querySelectorAll('.overlay').forEach((o) => o.remove()); // (the receipt plays on its own clock)
        return s.outerHTML.replace(/\bmp\d+c\b/g, 'mpc');
      };
      const leftovers = document.querySelectorAll('.paid-frame').length + app.querySelectorAll('.count, .reel').length;
      await settle();
      const patched = screen();
      app.innerHTML = '';
      await settle(); // drawn into an empty page: a fresh build
      return { leftovers, same: patched === screen(), size: patched.length };
    });
    expect(out.leftovers).toBe(0);
    expect(out.size).toBeGreaterThan(2000);
    expect(out.same).toBe(true);
  });

  it('a tile drawn after a Burn is pulled out of the Bag instead of the plain deal', async () => {
    const page = await title();
    await play(page);
    await poke(page, 'd.S.ui.fx = "full"');
    const before = await page.$$eval('.tile.in-hand', (ts) => ts.map((t) => (t as HTMLElement).dataset.id));
    await page.keyboard.press('1');
    await page.keyboard.press('b'); // burn it: a new tile is drawn
    await page.waitForFunction((ids) => [...document.querySelectorAll<HTMLElement>('.tile.in-hand')].some((t) => !ids.includes(t.dataset.id!)), before);
    const dealt = await page.evaluate((ids) => {
      const t = [...document.querySelectorAll<HTMLElement>('.tile.in-hand')].find((e) => !ids.includes(e.dataset.id!))!;
      const a = t.getAnimations();
      const first = a[0]?.effect instanceof KeyframeEffect ? a[0].effect.getKeyframes()[0] : null;
      return { fresh: t.classList.contains('fresh'), n: a.length, from: String(first?.transform ?? '') };
    }, before);
    expect(dealt.fresh).toBe(false);
    expect(dealt.n).toBe(1);
    expect(dealt.from).toMatch(/translate\(/); // starts away from its slot, at the Bag
  });

  it('a redraw takes the keyboard focus off the page, as a rebuild did (so Space cannot press the last button clicked)', async () => {
    const page = await title();
    await play(page);
    const out = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: D }).__dttm;
      const b = document.querySelector<HTMLElement>('.panel.right button, .panel.right [tabindex]') ?? document.querySelector<HTMLElement>('#app button')!;
      b.focus();
      const had = document.activeElement === b;
      d.render();
      return { had, stillThere: b.isConnected, focus: document.activeElement === document.body };
    });
    expect(out.had).toBe(true);
    expect(out.stillThere).toBe(true); // (kept, not rebuilt)
    expect(out.focus).toBe(true);
  });

  it('text typed in the seed field survives redraws, and the field still follows typing', async () => {
    const page = await title();
    await page.click('[data-act="setup"]');
    await page.fill('#seedInput', 'AB');
    await poke(page, '');
    await poke(page, '');
    await page.press('#seedInput', 'End'); // (the field is a new one after each redraw, as it always was: the caret starts at the front)
    await page.type('#seedInput', 'C');
    const out = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: D }).__dttm;
      return { fields: document.querySelectorAll('#seedInput').length, value: document.querySelector<HTMLInputElement>('#seedInput')!.value, state: d.S.ui.seedInput };
    });
    expect(out).toEqual({ fields: 1, value: 'ABC', state: 'ABC' });
  });
});
