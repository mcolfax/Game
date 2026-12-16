// Opening a description box must not move or resize anything else on the screen. These came back as "the screen
// shifts a little when I open a long description", from three separate causes, each checked here:
//   - an open box, still inside its shelf when the stage's text fit measured the page, made the market look as if it
//     overflowed: the whole screen's text stepped down (and stayed down until the window was resized);
//   - a box opened without hovering its card was placed against the card mid-way through its small lift, so the next
//     redraw placed it a few pixels higher;
//   - in the Collector's market the first ware opened makes Wilbur speak, and a longer line made his bubble taller,
//     pushing every shelf down.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-steady'); });
afterAll(async () => { await srv?.close(); });

type D = {
  S: { run: Record<string, any>; ui: Record<string, any> };
  render: () => void;
  makeSpiritTile: (r: unknown, id: string, edition?: string, level?: number) => Record<string, unknown>;
  SPIRIT_BY_ID: Record<string, { id: string; desc: (lv: number, n: number) => string; flavor: string }>;
};

// Window shapes from a small laptop window to a big monitor, on both stages (compact and large).
const SIZES: [number, number][] = [[1000, 559], [1280, 716], [1512, 845], [1920, 1080]];

/** The market with the wordiest Spirit (in an Edition, which adds a line) on sale, owned on the rack, and a trinket held. */
async function wordyMarket(w: number, h: number): Promise<Page> {
  const page = await marketPage(srv, { width: w, height: h });
  await page.addStyleTag({ content: '*, *::before, *::after { transition-duration: 0s !important; }' }); // the lifts, at rest at once
  await page.evaluate(() => {
    const d = (window as unknown as { __dttm: D }).__dttm;
    const r = d.S.run;
    const len = (s: { desc: (lv: number, n: number) => string; flavor: string }) => s.desc(1, 0).length + s.desc(2, 0).length + s.flavor.length;
    const wordy = Object.values(d.SPIRIT_BY_ID).reduce((a, b) => (len(b) > len(a) ? b : a));
    // The shelf has two mixed slots: make them the wordy Spirit and a trinket, whatever they rolled.
    r.shop[0] = { kind: 'spirit', tile: d.makeSpiritTile(r, wordy.id, 'eclipse'), cost: 12, sold: false };
    r.shop[1] = { kind: 'trinket', trinketId: 'jade_frog', edition: 'base', cost: 4, sold: false };
    r.bag.push(d.makeSpiritTile(r, wordy.id, 'eclipse', 2));
    const tr = r.shop.find((x: { kind: string }) => x.kind === 'trinket');
    r.trinkets = [{ uid: r.nextId++, id: tr.trinketId, n: 0, edition: 'base' }];
    d.render();
  });
  await page.mouse.move(1, 1); // off every card (a hovered card lifts too)
  await page.waitForTimeout(250);
  return page;
}

/** Where everything on the screen is, and the text size. `open` marks the opened item (allowed to lift) and those in it. */
const layout = (page: Page) => page.evaluate(() => {
  const at = (e: Element) => { const b = e.getBoundingClientRect(); return [b.x, b.y, b.width, b.height].map((v) => Math.round(v)).join(','); };
  const open = '.ware-slot.open, .trinket.open, .sp-slot.open, .fortune.open';
  const els = [...document.querySelectorAll('.screen :is(.ware-slot, .trinket, .sp-slot, .fortune, .mkt-main, .mkt-side, .market-head, .panel, .handbar, .purse, h1)')]
    .filter((e) => !e.closest('.ware-pop, .fortune-panel'));
  return { font: document.documentElement.style.fontSize, at: els.map((e) => `${e.className.split(' ')[0]} ${at(e)}`), open: els.map((e) => !!e.closest(open)) };
});

/** The two layouts match, the opened item aside. */
function same(before: { font: string; at: string[] }, now: { font: string; at: string[]; open: boolean[] }, what: string): void {
  expect(now.font, `${what}: text size`).toBe(before.font);
  expect(now.at.length, `${what}: items`).toBe(before.at.length);
  expect(now.at.filter((_, i) => !now.open[i]), what).toEqual(before.at.filter((_, i) => !now.open[i]));
}

const set = (page: Page, ui: Record<string, unknown>) => page.evaluate((ui) => {
  const d = (window as unknown as { __dttm: D }).__dttm;
  d.S.ui.ware = null; d.S.ui.openTrinket = -1; d.S.ui.openSpirit = -1; d.S.ui.fortune = -1;
  Object.assign(d.S.ui, ui);
  d.render();
}, ui);

const boxAt = (page: Page) => page.evaluate(() => {
  const b = document.querySelector('.ware-pop, .fortune-panel')?.getBoundingClientRect();
  return b ? [b.x, b.y, b.width, b.height].map((v) => v.toFixed(1)).join(',') : 'none';
});

describe('description boxes hold the screen still', () => {
  for (const [w, h] of SIZES) {
    it(`at ${w}x${h}: no ware's, trinket's, Spirit's or Fortune's box moves or resizes anything`, async () => {
      const page = await wordyMarket(w, h);
      const ui = await page.evaluate(() => {
        const d = (window as unknown as { __dttm: D }).__dttm;
        const r = d.S.run;
        const wares = [...document.querySelectorAll<HTMLElement>('.screen.shop [data-act="ware"]')].map((e) => ({ ware: e.dataset.i }));
        const spirit = r.bag.filter((t: { spirit?: unknown }) => t.spirit).at(-1).id;
        return [...wares, { openTrinket: r.trinkets[0].uid }, { openSpirit: spirit }, { fortune: 0 }];
      });
      const before = await layout(page);
      for (const open of ui) {
        await set(page, open);
        const box = await boxAt(page);
        expect(box, `${JSON.stringify(open)} opens a box`).not.toBe('none');
        same(before, await layout(page), `with ${JSON.stringify(open)} open`);
        // Redrawn while open (anything the player does redraws the screen), the box stays exactly where it is.
        await page.evaluate(() => (window as unknown as { __dttm: D }).__dttm.render());
        expect(await boxAt(page), `${JSON.stringify(open)}: its box after a redraw`).toBe(box);
      }
      await set(page, {});
      same(before, await layout(page), 'after closing');
      await page.context().close();
    });
  }

  it('on the Loom, a trinket\'s or a Fortune\'s box leaves the board and its text size alone', async () => {
    const page = await wordyMarket(1280, 716);
    await page.evaluate(() => { const d = (window as unknown as { __dttm: D }).__dttm; d.S.run.phase = 'play'; d.render(); });
    await page.waitForSelector('.screen.play');
    const before = await layout(page);
    const uid = await page.evaluate(() => (window as unknown as { __dttm: D }).__dttm.S.run.trinkets[0].uid);
    for (const open of [{ openTrinket: uid }, { fortune: 0 }, { fortune: 1 }]) {
      await set(page, open);
      expect(await boxAt(page), `${JSON.stringify(open)} opens a box`).not.toBe('none');
      same(before, await layout(page), `with ${JSON.stringify(open)} open`);
    }
    await page.context().close();
  });

  it('a box opened from the keyboard sits where it will after the card has lifted', async () => {
    const page = await marketPage(srv, { width: 1280, height: 716 }); // transitions left on: the card rises over 0.12s
    await page.mouse.move(1, 1);
    const key = await page.evaluate(() => document.querySelector<HTMLElement>('.screen.shop [data-act="ware"]')!.dataset.i!);
    await set(page, { ware: key });
    const first = await boxAt(page);
    await page.waitForTimeout(300);
    await page.evaluate(() => (window as unknown as { __dttm: D }).__dttm.render());
    expect(await boxAt(page)).toBe(first);
    await page.context().close();
  });

  it('whatever Wilbur says, the shelves stay where they are', async () => {
    for (const [w, h] of SIZES) {
      const page = await marketPage(srv, { width: w, height: h });
      const line = 'Collectors have no sense of occasion. I once offered one a scone. He took the plate. Then the saucer. ';
      const at: string[] = [];
      for (const n of [20, 80, 120, 240, 170]) { // (the longest he really says, last)
        at.push(await page.evaluate((say) => {
          const d = (window as unknown as { __dttm: D }).__dttm;
          d.S.ui.merchant = { ...d.S.ui.merchant, say, queue: [] };
          d.render();
          const b = document.querySelector('.screen.shop .mkt')!.getBoundingClientRect();
          return `${document.documentElement.style.fontSize} ${Math.round(b.y)} ${Math.round(b.height)}`;
        }, line.repeat(3).slice(0, n)));
      }
      expect(new Set(at).size, `at ${w}x${h}: ${at.join(' | ')}`).toBe(1);
      // His longest real lines (about 170 letters) are read whole, never scrolled.
      const scrolls = await page.evaluate(() => { const b = document.querySelector<HTMLElement>('.merchant-bubble')!; return b.scrollHeight > b.clientHeight + 1; });
      expect(scrolls, `at ${w}x${h}: a 170-letter line scrolls`).toBe(false);
      await page.context().close();
    }
  });
});
