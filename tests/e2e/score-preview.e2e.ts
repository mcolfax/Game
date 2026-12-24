// The score preview on phones (Settings > Accessibility > Score previews, switched on here). Once a line is complete, the left panel shows what the Loom would score if you Tallied
// now, and dragging a tile over an empty cell shows it for that placement. The compact stage (a phone held sideways, most
// windows) writes it on the scale as "+N"; a phone held upright, or a big screen, writes it under the plates. The Steam
// Deck is the control: the compact stage with room to spare.
// A phone upright and shorter than 844px writes it on the scale too (short-phone.css).
//
// The rows are dealt on purpose. Three tiles in a row only score if they make a pattern, and a random hand often makes
// none: then the Loom scores nothing and the plates read 0 × 0, which was once taken for the preview missing on phones.
// So each layout says which it is, no line yet or a line with no pattern: the compact stage with a grey "+0" on the scale
// (nothing at all until a line is complete), and the layouts with room under the plates with a hint there.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CDPSession, Page } from 'playwright';
import { serve, type Served } from './helpers';

type VP = { name: string; w: number; h: number; phone?: boolean; shows: 'scale' | 'plates' };
const VIEWPORTS: VP[] = [
  { name: 'phone landscape 844x390', w: 844, h: 390, phone: true, shows: 'scale' },
  { name: 'small phone landscape 667x375', w: 667, h: 375, phone: true, shows: 'scale' },
  { name: 'phone portrait 390x844', w: 390, h: 844, phone: true, shows: 'plates' },
  { name: 'short phone portrait 360x640', w: 360, h: 640, phone: true, shows: 'scale' },
  { name: 'steam-deck 1280x800', w: 1280, h: 800, shows: 'scale' },
  { name: 'full-hd 1920x1080', w: 1920, h: 1080, shows: 'plates' },
];

type HandTile = { id: number; suit: string; rank: number; enh: string; edition: string; seal?: unknown; spirit?: unknown };
type Dttm = { S: { run: { hand: HandTile[] }; ui: { animating: boolean } }; render: () => void };

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-preview'); });
afterAll(async () => { await s?.close(); });

/** Makes the first hand tiles plain ones with these faces (nothing on them that changes a score) and returns their ids. */
function deal(page: Page, faces: [string, number][]): Promise<number[]> {
  return page.evaluate((faces) => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const tiles = d.S.run.hand.slice(0, faces.length);
    tiles.forEach((t, i) => { [t.suit, t.rank] = faces[i]; t.enh = 'none'; t.edition = 'base'; delete t.seal; delete t.spirit; });
    d.render();
    return tiles.map((t) => t.id);
  }, faces);
}

const settled = (page: Page) => page.waitForFunction(() => !(window as unknown as { __dttm: Dttm }).__dttm.S.ui.animating).then(() => page.waitForTimeout(300));

/** What the left panel shows: the plates, and the preview wherever this layout writes it. The preview only counts as
 *  shown if a player can see it: drawn, on screen, not covered, and (on the scale) inside the debt box. */
function panel(page: Page) {
  return page.evaluate(() => {
    const num = (t: string | null | undefined) => Number((t ?? '').replace(/[^\d]/g, '') || 0);
    const seen = (el: HTMLElement | null, box?: Element | null): el is HTMLElement => {
      if (!el || getComputedStyle(el).display === 'none') return false;
      const b = el.getBoundingClientRect();
      const x = b.left + b.width / 2, y = b.top + b.height / 2;
      if (!b.width || !b.height || x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
      const top = document.elementFromPoint(x, y);
      if (!top || !el.contains(top)) return false;
      const c = box?.getBoundingClientRect();
      return !c || (b.left >= c.left - 1 && b.right <= c.right + 1 && b.top >= c.top - 1 && b.bottom <= c.bottom + 1);
    };
    const hint = document.querySelector<HTMLElement>('#cmTotal .cm-hint');
    const gain = document.querySelector<HTMLElement>('#ledgerGain');
    const total = document.querySelector<HTMLElement>('#cmTotal.proj');
    let shows = 'nowhere';
    let value = 0;
    let text = '';
    if (seen(gain, document.querySelector('.panel.left .ledger'))) { shows = 'scale'; value = num(gain.textContent); text = gain.textContent ?? ''; }
    else if (seen(total)) {
      shows = 'plates';
      // (the total is the box's own text; its small print around it says what it is and how much is still owed)
      value = num(Array.from(total.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(''));
    }
    return {
      cls: document.documentElement.className,
      chips: num(document.querySelector('#chips')?.textContent), mult: num(document.querySelector('#mult')?.textContent),
      shows, value, text, hint: seen(hint) ? hint.textContent : '',
    };
  });
}

describe.each(VIEWPORTS)('score preview at $name', (vp) => {
  it('shows what the Loom would score, at rest and while placing', async () => {
    const ctx = await s.browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: !!vp.phone, isMobile: !!vp.phone, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const press = (sel: string) => (vp.phone ? page.tap(sel) : page.click(sel));
    await page.addInitScript(() => localStorage.setItem('dttm.settings', JSON.stringify({ preview: true }))); // previews are an Accessibility setting, off by default
    await page.goto(`${s.url}/?e2e`);
    await page.keyboard.press('Space');
    const turn = await page.waitForSelector('#turn-phone [data-turn="upright"]', { timeout: 3000 }).catch(() => null);
    await turn?.click();
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await press('[data-act="skip-welcome"]');
    await press('[data-act="setup"]');
    await press('[data-act="start"]');
    await page.waitForSelector('.handbar');
    await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
    await settled(page);
    const cls = await page.evaluate(() => document.documentElement.className);
    // The layout under test: landscape phones are on the compact stage, without the Deck's extra room.
    expect(cls.includes('stage-small'), cls).toBe(vp.shows === 'scale' && vp.w > vp.h);
    if (vp.phone && vp.shows === 'scale') expect(cls).not.toContain('roomy');

    const place = async (ids: number[], cells: number[]) => {
      for (let i = 0; i < ids.length; i++) {
        await press(`[data-hand-tile="${ids[i]}"]`);
        await press(`[data-act="cell"][data-i="${cells[i]}"]`);
        await settled(page);
      }
      await page.mouse.move(1, 1);
    };

    // Only the layouts that write the score under the plates have room for a hint there; the compact stage has none.
    const hint = (text: string) => (vp.shows === 'plates' ? text : '');
    expect(await panel(page), 'an empty Loom').toMatchObject({ chips: 0, mult: 0, shows: 'nowhere', hint: hint('complete a line to see its score') });

    // A complete row with no pattern scores nothing, in every layout. The compact stage writes that on the scale as "+0";
    // the others say it under the plates, instead of asking for a line that is already there.
    await place(await deal(page, [['coin', 2], ['coin', 7], ['moon', 4]]), [0, 1, 2]);
    expect(await panel(page), 'a row with no pattern').toMatchObject(vp.shows === 'scale'
      ? { chips: 0, mult: 0, shows: 'scale', value: 0, text: '+0', hint: '' }
      : { chips: 0, mult: 0, shows: 'nowhere', hint: 'no complete line makes a pattern' });

    // A Triad in the middle row: the preview shows its score, Chips × Mult, where this layout writes it.
    await place(await deal(page, [['coin', 5], ['moon', 5], ['knot', 5]]), [3, 4, 5]);
    const rest = await panel(page);
    expect(rest.chips, 'Chips on the plate').toBeGreaterThan(0);
    expect(rest.mult, 'Mult on the plate').toBeGreaterThan(0);
    expect(rest, 'a Triad in the middle row').toMatchObject({ shows: vp.shows, value: rest.chips * rest.mult, hint: '' });

    // Dragging a 5 over the corner below the row (completing a column and a diagonal) previews that placement, and
    // letting go there scores exactly what was previewed.
    const [id] = await deal(page, [['moon', 5]]);
    const tile = (await page.locator(`[data-hand-tile="${id}"]`).boundingBox())!;
    const cell = (await page.locator('[data-act="cell"][data-i="6"]').boundingBox())!;
    const from = { x: tile.x + tile.width / 2, y: tile.y + tile.height / 2 };
    // A finger's tile rides above the fingertip and aims a little above it (src/main.ts), so the finger goes below the cell's middle.
    const to = { x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 + (vp.phone ? tile.height * 0.4 : 0) };
    let cdp: CDPSession | undefined;
    if (vp.phone) {
      cdp = await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
      for (let i = 1; i <= 8; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }] });
      }
    } else {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 8 });
    }
    await page.waitForTimeout(150);
    const over = await panel(page);
    if (cdp) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    else await page.mouse.up();
    await settled(page);
    await page.mouse.move(1, 1);
    const placed = await panel(page);
    expect(over.shows, 'preview while dragging over the corner').toBe(vp.shows);
    expect(over.value, 'the corner adds to the score').toBeGreaterThan(rest.value);
    expect(placed, 'after letting go there').toMatchObject({ shows: vp.shows, value: over.value });

    // An Iron tile leaves the hand when it is placed, so its preview leaves out what it adds from there: picked and held
    // over a cell where no line comes to score, it says what is lost, and placed it scores what was previewed.
    const ironId = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: Dttm }).__dttm;
      d.S.run.hand.forEach((t) => { t.enh = 'none'; t.edition = 'base'; delete t.seal; delete t.spirit; });
      Object.assign(d.S.run.hand[0], { enh: 'iron', suit: 'moon', rank: 1 }); // (Coin 7, Moon 5, Moon 1 down the middle column: no pattern)
      (d.S.run as unknown as { drawPile: HandTile[] }).drawPile.forEach((t) => { t.enh = 'none'; delete t.spirit; });
      d.render();
      return d.S.run.hand[0].id;
    });
    const withIron = await panel(page);
    expect(withIron.value, 'an Iron tile held').toBeGreaterThan(placed.value);
    await press(`[data-hand-tile="${ironId}"]`);
    await page.hover('[data-act="cell"][data-i="7"]');
    const ironOver = await panel(page);
    expect(ironOver, 'the Iron tile over a cell').toMatchObject({ shows: vp.shows, value: placed.value });
    if (!vp.phone) expect(await page.textContent('.cell-proj')).toBe(`−${(withIron.value - placed.value).toLocaleString('en-US')}`);
    await press('[data-act="cell"][data-i="7"]');
    await settled(page);
    await page.mouse.move(1, 1);
    expect((await panel(page)).value, 'the Iron tile placed').toBe(placed.value);

    await ctx.close();
    expect(errors, 'page errors').toEqual([]);
  });
});

describe('the score preview of an Iron tile', () => {
  it('is what the Loom then scores, and says so when that is less than holding it gives', async () => {
    const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true, preview: true }))});`);
    await page.goto(`${s.url}/?e2e`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
    await page.click('[data-act="setup"]');
    await page.click('[data-act="start"]');
    await page.waitForSelector('.handbar');
    await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
    // A Triad on the Loom, one Iron tile in a plain hand, and nothing left to draw.
    const id = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { hand: HandTile[]; grid: unknown[]; drawPile: unknown[] } }; render: () => void } }).__dttm;
      const r = d.S.run;
      r.hand.forEach((t) => { t.enh = 'none'; t.edition = 'base'; delete t.seal; delete t.spirit; });
      ['coin', 'moon', 'knot'].forEach((suit, i) => { r.grid[i] = { id: 9001 + i, suit, rank: 5, enh: 'none', edition: 'base' }; });
      r.drawPile = [];
      r.hand[0].enh = 'iron';
      d.render();
      return r.hand[0].id;
    });
    const held = (await panel(page)).value;
    await page.click(`[data-hand-tile="${id}"]`);
    await page.hover('[data-act="cell"][data-i="7"]');
    const over = await panel(page), tag = await page.locator('.cell-proj').innerText();
    await page.click('[data-act="cell"][data-i="7"]');
    await settled(page);
    await page.mouse.move(1, 1);
    const placed = await panel(page);
    expect(held).toBeGreaterThan(over.value);
    expect(placed.value).toBe(over.value);
    expect(Number(tag.replace(/[^\d]/g, ''))).toBe(held - over.value);
    expect(tag).toMatch(/^\u2212/);
    await ctx.close();
  });
});
