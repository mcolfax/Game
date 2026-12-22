// The v0.16 features on every screen size the game supports: compounding trinket badges and sticker frames on the rack,
// a Rooted tile's badge on the Loom, stickered wares and their details in the market, the Evolution and Tally card
// windows, Records' Biggest Tallies, the Collection's Evolutions, the run-end Best Tally and the achievement toast.
// For each it checks that nothing runs off the screen or spills out of its box, that labels do not wrap where they
// should sit on one line, that the page itself does not scroll on a landscape screen, and that the page throws no errors.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { SPIRITS } from '../../src/game/spirits';
import { serve, type Served } from './helpers';

/** The Spirits with the two longest names: the worst case for a market card's name line. */
const LONGEST_SPIRITS = [...SPIRITS].sort((a, b) => b.name.length - a.name.length).slice(0, 2);

type VP = { name: string; w: number; h: number; touch?: boolean; phone?: boolean };
const VIEWPORTS: VP[] = [
  { name: 'steam-deck', w: 1280, h: 800 },
  { name: 'laptop', w: 1366, h: 768 },
  { name: 'laptop', w: 1440, h: 900 },
  { name: 'short-window', w: 1280, h: 600 },
  { name: 'full-hd', w: 1920, h: 1080 },
  { name: 'qhd', w: 2560, h: 1440 },
  { name: 'ipad-landscape', w: 1024, h: 768, touch: true },
  { name: 'ipad-pro-landscape', w: 1366, h: 1024, touch: true },
  { name: 'phone-landscape', w: 844, h: 390, touch: true, phone: true },
  { name: 'small-phone-landscape', w: 667, h: 375, touch: true, phone: true },
  { name: 'tablet-portrait', w: 768, h: 1024, touch: true },
  { name: 'phone-portrait', w: 390, h: 844, touch: true, phone: true },
];

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-new'); }, 180_000);
afterAll(async () => { await s?.close(); });

/* eslint-disable @typescript-eslint/no-explicit-any */
const dttm = (page: Page, fn: string, arg?: unknown) => page.evaluate(`(${fn})(window.__dttm, ${JSON.stringify(arg ?? null)})`);

/** Problems on screen right now. `boxes`: selectors that must be wholly on screen; `oneLine`: labels that must not wrap. */
async function audit(page: Page, vp: VP, where: string, o: { boxes?: string[]; oneLine?: string[]; inside?: [string, string][]; onTop?: [string, string][] } = {}): Promise<string[]> {
  const landscape = vp.w > vp.h && !(vp.w >= 768 && vp.h >= 1000);
  const found = await page.evaluate(({ landscape, o }) => {
    const out: string[] = [];
    const doc = document.documentElement;
    const scrolls = (el: Element | null): boolean => {
      for (; el && el !== document.body; el = el.parentElement) { const c = getComputedStyle(el); if (/(auto|scroll)/.test(c.overflowY + c.overflowX)) return true; }
      return false;
    };
    const vis = (el: Element) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'; };
    const name = (el: Element) => `${el.className.toString().split(' ')[0] || el.tagName} "${(el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 24)}"`;
    if (landscape && (doc.scrollWidth > innerWidth + 1 || doc.scrollHeight > innerHeight + 1)) out.push(`page scrolls (${doc.scrollWidth}x${doc.scrollHeight} in ${innerWidth}x${innerHeight})`);
    for (const b of document.querySelectorAll<HTMLElement>('.btn, .tab')) {
      if (!vis(b) || scrolls(b)) continue;
      const r = b.getBoundingClientRect();
      if (landscape && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) out.push(`${name(b)} is off screen`);
    }
    for (const sel of o.boxes ?? []) for (const el of document.querySelectorAll(sel)) {
      if (!vis(el) || (scrolls(el) && !el.closest('.evo-fx, .tcard-fx'))) continue;
      const r = el.getBoundingClientRect();
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`${name(el)} runs off screen (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`);
    }
    for (const sel of o.oneLine ?? []) for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      if (!vis(el)) continue;
      const lh = parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.25;
      if (el.offsetHeight > lh * 1.6) out.push(`${name(el)} wraps onto two lines`); // layout px: the stage scales the page
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') out.push(`${name(el)} is cut off`);
    }
    for (const [childSel, parentSel] of o.inside ?? []) for (const el of document.querySelectorAll(childSel)) {
      const p = el.closest(parentSel);
      if (!p || !vis(el)) continue;
      const a = el.getBoundingClientRect(), b = p.getBoundingClientRect();
      // Badges sit over a corner on purpose; they may overhang by up to 10 layout px (more on screen when the stage scales up).
      const k = 10 * (b.width / ((p as HTMLElement).offsetWidth || b.width));
      if (a.left < b.left - k || a.right > b.right + k || a.top < b.top - k || a.bottom > b.bottom + k) out.push(`${name(el)} spills out of its ${parentSel}`);
    }
    // Nothing (a toast, a panel) may sit over the middle of these: what is drawn there must belong to the window.
    for (const [sel, owner] of o.onTop ?? []) for (const el of document.querySelectorAll(sel)) {
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if (hit && !hit.closest(owner)) out.push(`${name(el)} is covered by ${name(hit)}`);
    }
    return out;
  }, { landscape, o });
  return found.map((f) => `${where}: ${f}`);
}

async function boot(page: Page) {
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  const turn = await page.waitForSelector('#turn-phone [data-turn="upright"]', { timeout: 3000 }).catch(() => null);
  await turn?.click();
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#coach-root { display: none !important; }' });
}

const RACK = `(d) => {
  const r = d.S.run;
  const mk = (id, extra) => Object.assign({ uid: Math.floor(Math.random() * 1e9), id, n: 0, edition: 'base' }, extra);
  r.trinkets = [mk('shard_lamp', { n: 7 }), mk('snowball', { n: 12, sticker: 'bound' }), mk('jade_frog', { sticker: 'borrowed', left: 5 }), mk('coin_purse', { sticker: 'pawned' }), mk('rubbing_paper')];
}`;

describe.each(VIEWPORTS)('new features fit at $name $w x $h', (vp) => {
  it('every new window and badge', async () => {
    const page = await (await s.browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: !!vp.touch, isMobile: !!vp.phone, deviceScaleFactor: 1 })).newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const problems: string[] = [];
    const shot = process.env.E2E_SHOTS;
    const snap = async (n: string) => { if (shot) await page.screenshot({ path: `${shot}/${vp.name}-${vp.w}x${vp.h}-${n}.png` }); };
    const check = async (where: string, o?: Parameters<typeof audit>[3]) => { await page.waitForTimeout(400); problems.push(...(await audit(page, vp, where, o))); await snap(where); };
    await boot(page);

    // The Loom with a Rooted tile two Tallies old, and a rack of trinkets with badges and every sticker.
    await dttm(page, RACK);
    await dttm(page, `(d) => { const r = d.S.run; const t = r.hand.shift(); t.enh = 'rooted'; t.rootN = 2; r.grid[4] = t; d.render(); }`);
    await check('loom', { inside: [['.rootbadge', '.loom'], ['.stk-n', '.trinket'], ['.tval', '.trinket']], boxes: ['.rootbadge'] });

    // The market with every kind of stickered trinket, then one opened.
    await dttm(page, `(d) => { const r = d.S.run; r.gold = 99; r.shop = d.rollShop(r);
      const ts = r.shop.filter((x) => x.kind === 'trinket');
      ['pawned', 'borrowed', 'bound'].forEach((k, i) => { if (ts[i]) ts[i].sticker = k; });
      for (const x of r.shop) if (x.kind === 'tile') { x.tile.suit = 'knot'; x.tile.enh = 'rooted'; }
      // Long trinket names (the longest Spirit names get a market of their own below).
      const tr = ['collectors_ledger', 'lucky_envelope'];
      for (const x of ts.slice(3)) x.trinketId = tr.shift() ?? x.trinketId;
      if (ts[0]) ts[0].trinketId = 'collectors_ledger';
      r.shop.push({ kind: 'pack', packKind: 'fortune', big: true, cost: 6, sold: false }, { kind: 'pack', packKind: 'spirit', big: true, cost: 6, sold: false }, { kind: 'pack', packKind: 'tile', big: true, cost: 6, sold: false });
      r.phase = 'shop'; d.render(); }`);
    await page.waitForSelector('.screen.shop');
    await check('market', { oneLine: ['.screen.shop .mkt .ware-kind', '.screen.shop .mkt .ware-name'], boxes: ['.ware.stk-pawned', '.ware.stk-borrowed', '.ware.stk-bound'] });
    const ware = await page.$('.ware.stk-borrowed');
    if (ware) { await ware.click(); await check('market-detail', { boxes: ['.ware-pop'] }); await page.keyboard.press('Escape'); }

    // The same market with the longest Spirit names on the shelf, stocked by hand so it never depends on the roll: the
    // usual two cards, then the three and five that extra market slots can bring.
    for (const n of [2, 3, 5]) {
      const stock = Array.from({ length: n }, (_, i) => LONGEST_SPIRITS[i % LONGEST_SPIRITS.length]);
      await dttm(page, `(d, ids) => { const r = d.S.run; d.S.ui.ware = null;
        const shelf = ids.map((id, i) => ({ kind: 'spirit', edition: 'base', cost: 6, sold: false, tile: { ...structuredClone(r.bag[i]), id: 900001 + i, spirit: { id, level: 1 } } }));
        r.shop = [...shelf, ...r.shop.filter((x) => x.kind === 'pack')]; d.render(); }`, stock.map((x) => x.id));
      expect(await page.locator('.screen.shop .spirit-card .ware-name').allTextContents()).toEqual(stock.map((x) => x.name));
      await check(`market-long-names-${n}`, { oneLine: ['.screen.shop .mkt .ware-kind', '.screen.shop .mkt .ware-name'] });
    }

    // An Evolution at dawn, landed.
    await dttm(page, `(d) => { d.S.run.evolvedNow = [{ spirit: 'lady_lanterns', trinket: 'paper_lantern', into: 'lantern_festival', tileId: 1 }]; d.render(); }`);
    await page.waitForSelector('.evo-fx');
    await page.click('.evo-fx'); // skip to the end
    await dttm(page, `(d) => d.toast('<b>Achievement:</b> a toast that must not cover the card', 'achievement', 60000)`).catch(() => {});
    await check('evolution', { boxes: ['.evo-banner', '.evo-card.new', '.evo-desc', '.evo-ok'], onTop: [['.evo-card.new', '.evo-fx'], ['.evo-ok', '.evo-fx']] });
    await page.click('.evo-fx'); await page.waitForTimeout(150);
    expect(await page.$('.evo-fx')).toBeNull();

    // Records with a full Biggest Tallies table, then a card printed from it.
    await dttm(page, `(d) => { const r = d.S.run;
      const best = { total: 12840000, chips: 3210, mult: 4000, night: 8, hour: 2, cells: r.bag.slice(0, 9).map((t) => ({ ...t })), lines: [{ lineId: 'r0', label: 'Top row', pattern: 'echo', chips: 100, mult: 10 }, { lineId: 'd0', label: 'Diagonal', pattern: 'triad', chips: 90, mult: 8 }] };
      d.S.profile.topTallies = [0, 1, 2, 3, 4].map((i) => ({ ...best, total: best.total - i * 999999, seed: 'MOON-4417', debt: 8, satchelId: 'plain', date: '2026-12-12', daily: i === 2 }));
      r.stats.best = best; d.S.screen = 'records'; d.S.ui.recordsTab = 'overview'; d.render(); }`);
    await check('records', { inside: [['.top-tallies .tt-wrap', '.records']] });
    // On the claude.ai page, Save image goes through the page's downloads capability (a plain link does nothing there).
    await page.evaluate(() => { (window as any).claude = { use: async (n: string) => n === 'downloads' ? { save: async (r: { filename: string; data: Blob }) => { (window as any).__saved = [r.filename, r.data.type, r.data.size]; return { status: 'saved' }; } } : null }; });
    await page.click('[data-act="tally-card"]');
    await page.waitForSelector('.tcard-img');
    await page.waitForTimeout(2200);
    await check('tally-card', { boxes: ['.tcard-img', '.tcard-actions'] });
    await page.click('[data-tc="save"]');
    await page.waitForFunction(() => (window as any).__saved);
    const saved = await page.evaluate(() => (window as any).__saved);
    expect(saved[0]).toMatch(/^debt-to-the-moon-tally-\d+\.png$/);
    expect(saved[1]).toBe('image/png');
    expect(saved[2]).toBeGreaterThan(1000);
    expect(await page.textContent('.tcard-note')).toBe('Saved.');
    await page.evaluate(() => { delete (window as any).claude; delete (window as any).__saved; });
    await page.click('[data-tc="close"]');

    // The Collection's Spirit Tiles tab, scrolled to the Evolutions.
    await dttm(page, `(d) => { const p = d.S.profile; p.seen.evolutions = ['avalanche_cart', 'lucky_ghost']; p.seen.owned = ['dice_boy', 'loaded_die']; d.S.screen = 'collection'; d.S.ui.collectionTab = 'spirits'; d.render(); }`);
    await check('collection');
    // A trinket won with while Pawned: the dashed pawn frame on its card and the Pawned ☾ chip in its details.
    await dttm(page, `(d) => { d.S.ui.collectionTab = 'trinkets'; d.S.ui.collectionPage = 0; d.render(); }`);
    const pawnId = await page.getAttribute('.binder-item:not(.locked)', 'data-id');
    await dttm(page, `(d) => { const p = d.S.profile; const id = ${JSON.stringify(pawnId)}; if (!p.seen.trinkets.includes(id)) p.seen.trinkets.push(id); p.itemWins.trinkets[id] = 5; p.itemWins.pawned = { [id]: 5 }; d.S.ui.collectionPick = id; d.render(); }`);
    expect(pawnId).toBeTruthy();
    expect(await page.$('.binder-item.pawn-won')).not.toBeNull();
    expect(await page.$('.sticker.pawn-won')).not.toBeNull();
    await check('collection-pawned', { boxes: ['.sticker.pawn-won'] });

    // The run's end, with the Best Tally and its Print card button, and an achievement toast with its art.
    await dttm(page, `(d) => { const r = d.S.run; d.S.screen = 'game'; r.phase = 'gameover'; r.gameOverReason = 'Test'; r.stats.death = 'Test'; d.render(); }`);
    await check('run-end', { oneLine: ['.best-tally h3 .bt-card-btn'] });

    // An Endless Week run won: its panel on the win screen, with Keep Weaving first.
    await dttm(page, `(d) => { const r = d.S.run; r.weekly = '2026-12-07'; r.night = 8; r.phase = 'victory'; r.stats.bestTally = 1234567; d.S.profile.weekly = { '2026-12-07': { bestTally: 1234567, night: 8, attempts: 3 } }; d.render(); }`);
    await page.waitForSelector('.weekly-end');
    await page.locator('.weekly-end').scrollIntoViewIfNeeded();
    await check('weekly-win', { boxes: ['.weekly-end b'] });

    // The title screen now has nine items: all of them on screen, none wrapping.
    await dttm(page, `(d) => { d.S.run = null; d.S.screen = 'menu'; d.render(); }`);
    await page.waitForSelector('[data-act="weekly"]');
    await check('menu', { boxes: ['.dawn-item'], oneLine: ['.dawn-item b'] });

    expect(errors, errors.join('\n')).toEqual([]);
    expect(problems, problems.join('\n')).toEqual([]);
  }, 120_000);
});
