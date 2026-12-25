// Every screen, on every screen size we expect players to have (Steam Deck, laptops, desktops, tablets, phones).
// For each size it opens the title menu, each menu page, the Settings tabs, Rules, a run's Loom, the pause menu, the
// payout after each Collector and the market, and checks that nothing runs off the screen, nothing spills out of the
// hand bar (the Tally button once touched its border on the Steam Deck), and the page throws no errors.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build, preview, type PreviewServer } from 'vite';
import { chromium, type Browser, type Page } from 'playwright';
import { COLLECTOR_EXIT, collectorMoodPool, collectorSayPool } from '../../src/ui/collector-lines';

/** Each Collector's longest parting line, the longest first. */
const LONGEST_SAY: [string, string][] = Object.keys(COLLECTOR_EXIT)
  .map((id): [string, string] => [id, [...collectorSayPool(id), ...collectorMoodPool(id, 'close'), ...collectorMoodPool(id, 'crushed')].reduce((a, b) => (b.length > a.length ? b : a))])
  .sort((a, b) => b[1].length - a[1].length);

type VP = { name: string; w: number; h: number; touch?: boolean; phone?: boolean };
const VIEWPORTS: VP[] = [
  { name: 'steam-deck 1280x800', w: 1280, h: 800 },
  { name: 'laptop 1366x768', w: 1366, h: 768 },
  { name: 'laptop 1440x900', w: 1440, h: 900 },
  { name: 'short window 1280x600', w: 1280, h: 600 },
  { name: 'full-hd 1920x1080', w: 1920, h: 1080 },
  { name: 'qhd 2560x1440', w: 2560, h: 1440 },
  { name: 'ipad landscape 1024x768', w: 1024, h: 768, touch: true },
  { name: 'ipad pro landscape 1366x1024', w: 1366, h: 1024, touch: true },
  { name: 'phone landscape 844x390', w: 844, h: 390, touch: true, phone: true },
  { name: 'small phone landscape 667x375', w: 667, h: 375, touch: true, phone: true },
  { name: 'tablet portrait 768x1024', w: 768, h: 1024, touch: true },
  { name: 'phone portrait 390x844', w: 390, h: 844, touch: true, phone: true },
];

let server: PreviewServer;
let browser: Browser;
let url = '';

beforeAll(async () => {
  await build({ logLevel: 'silent', build: { outDir: 'dist-e2e', emptyOutDir: true } });
  server = await preview({ logLevel: 'silent', build: { outDir: 'dist-e2e' }, preview: { port: 0 } });
  url = (server.resolvedUrls?.local[0] ?? '').replace(/\/$/, '');
  browser = await chromium.launch();
});
afterAll(async () => {
  await browser?.close();
  await new Promise<void>((r) => (server ? server.httpServer.close(() => r()) : r()));
});

/** Problems with what is on screen right now (empty when it looks right). */
async function audit(page: Page, vp: VP, where: string): Promise<string[]> {
  const landscape = vp.w > vp.h && !(vp.w >= 768 && vp.h >= 1000);
  const found = await page.evaluate((landscape) => {
    const out: string[] = [];
    const doc = document.documentElement;
    if (landscape && (doc.scrollWidth > innerWidth + 1 || doc.scrollHeight > innerHeight + 1)) {
      out.push(`page scrolls (${doc.scrollWidth}x${doc.scrollHeight} in ${innerWidth}x${innerHeight})`);
    }
    // Buttons must be on screen, unless they sit inside something that scrolls.
    const scrolls = (el: Element | null): boolean => {
      for (; el && el !== document.body; el = el.parentElement) {
        const o = getComputedStyle(el);
        if (/(auto|scroll)/.test(o.overflowY + o.overflowX)) return true;
      }
      return false;
    };
    for (const b of document.querySelectorAll<HTMLElement>('.btn, .tab, .seg-btn')) {
      const r = b.getBoundingClientRect();
      if (!r.width || !r.height || getComputedStyle(b).visibility === 'hidden' || scrolls(b)) continue;
      if (landscape && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) {
        out.push(`"${b.textContent?.trim().slice(0, 20)}" is off screen`);
      }
    }
    // Every challenge card must end on screen: the stage shows them all at once (a seventh card once fell off the
    // bottom, its Play button skipped above because the list can scroll).
    for (const card of document.querySelectorAll<HTMLElement>('.lessons.challenges > li')) {
      const r = card.getBoundingClientRect();
      if (landscape && r.bottom > innerHeight + 1) out.push(`challenge "${card.querySelector('b')?.firstChild?.textContent?.trim()}" runs off the bottom (${Math.round(r.bottom)} in ${innerHeight})`);
    }
    // The market's side column (with the Collector's notes) must end on screen.
    const side = document.querySelector('.mkt-side');
    if (side) {
      const r = side.getBoundingClientRect();
      if (landscape && r.bottom > innerHeight + 1) out.push(`market side column runs off the bottom (${Math.round(r.bottom)} in ${innerHeight})`);
    }
    // Nothing inside the market's notes may be wider than the box (a long Collector name once ran out of it).
    const notes = document.querySelector<HTMLElement>('.mkt-notes');
    if (notes && notes.scrollWidth > notes.clientWidth + 1) out.push(`market notes are wider than their box (${notes.scrollWidth} > ${notes.clientWidth})`);
    // Drop-down detail boxes must be wholly on screen.
    for (const pop of document.querySelectorAll<HTMLElement>('.ware-pop, .fortune-panel, #tip-root.show')) {
      const r = pop.getBoundingClientRect();
      if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) {
        out.push(`details box "${pop.textContent?.trim().slice(0, 16)}" runs off screen (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)} in ${innerWidth}x${innerHeight})`);
      }
    }
    // The hand bar: Burn and Tally need breathing room inside the panel, not touching its border.
    const hb = document.querySelector('.handbar');
    if (hb) {
      const h = hb.getBoundingClientRect();
      for (const b of hb.querySelectorAll<HTMLElement>('.burn, .tally-btn')) {
        const r = b.getBoundingClientRect();
        const gaps = { left: r.left - h.left, right: h.right - r.right, top: r.top - h.top, bottom: h.bottom - r.bottom };
        for (const [side, g] of Object.entries(gaps)) {
          if (g < 6) out.push(`${b.classList.contains('burn') ? 'Burn' : 'Tally'} button is ${Math.round(g)}px from the hand bar's ${side} edge`);
        }
      }
    }
    return out;
  }, landscape);
  return found.map((f) => `${where}: ${f}`);
}

async function boot(page: Page): Promise<void> {
  await page.goto(`${url}/?e2e`);
  await page.keyboard.press('Space'); // skips the studio card
  // A phone held upright is asked to turn sideways; a player can choose to play upright, so do that.
  const turn = await page.waitForSelector('#turn-phone [data-turn="upright"]', { timeout: 3000 }).catch(() => null);
  await turn?.click();
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
}

const settle = (page: Page) => page.waitForTimeout(500);

describe.each(VIEWPORTS)('screens fit at $name', (vp) => {
  it('every screen and window', async () => {
    const ctx = await browser.newContext({
      viewport: { width: vp.w, height: vp.h }, hasTouch: !!vp.touch, isMobile: !!vp.phone, deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|favicon/.test(m.text())) errors.push(m.text()); });
    const problems: string[] = [];
    const check = async (where: string) => { await settle(page); problems.push(...(await audit(page, vp, where))); };
    const shot = process.env.E2E_SHOTS;
    const snap = async (name: string) => { if (shot) await page.screenshot({ path: `${shot}/${vp.name.split(' ')[0]}-${vp.w}x${vp.h}-${name}.png` }); };

    await boot(page);
    await check('title menu'); await snap('menu');

    // Menu pages, each reached from the title and left with the Menu button.
    for (const act of ['setup', 'challenges', 'training', 'collection', 'records']) {
      // A fresh profile has some pages locked; those are opened directly so their layout is still checked.
      const open = await page.$(`.screen.dawn [data-act="${act}"]:not([aria-disabled="true"])`);
      if (open) await open.click();
      else await page.evaluate((a) => { const d = (window as unknown as { __dttm: { S: { screen: string }; render: () => void } }).__dttm; d.S.screen = a; d.render(); }, act);
      await check(act); await snap(act);
      await page.click('[data-act="menu"]');
    }

    // Overlays from the title: Rules and the three Settings tabs.
    await page.click('[data-act="help"]');
    await check('rules'); await snap('rules');
    await page.click('.sheet.help [data-act="close"]');
    await page.click('[data-act="settings"]');
    for (const tab of ['game', 'display', 'access']) {
      await page.click(`[data-act="settings-tab"][data-id="${tab}"]`);
      await check(`settings/${tab}`); await snap(`settings-${tab}`);
    }
    await page.click('.sheet.prefs [data-act="close"]');

    // A run: the Loom with a full hand, the pause menu, and the market.
    await page.click('[data-act="setup"]');
    await page.click('[data-act="start"]');
    await page.waitForSelector('.handbar');
    await check('loom'); await snap('loom');
    // (Holding Spirits earns achievement pop-ups that cover the top bar on a phone; they are not what is tested here.)
    await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
    // Fill every Spirit slot (the most a run can reach: 5 + both Shelf Charters). Their details must stay on screen,
    // both as the hover box on the Loom and as the upgrade / sell box in the market.
    await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { bag: unknown[]; mods: { spiritSlots: number } } }; render: () => void; makeSpiritTile: (r: unknown, id: string) => unknown; SPIRIT_BY_ID: Record<string, { rarity: string }> } }).__dttm;
      const r = d.S.run;
      r.mods.spiritSlots = 2;
      const ids = Object.keys(d.SPIRIT_BY_ID).filter((i) => d.SPIRIT_BY_ID[i].rarity !== 'legendary').slice(0, 7);
      for (const id of ids) r.bag.push(d.makeSpiritTile(r, id));
      d.render();
    });
    const nSpirits = await page.$$eval('.sp-slot:not(.empty)', (els) => els.length);
    if (nSpirits !== 7) problems.push(`loom: ${nSpirits} Spirit slots drawn instead of 7`);
    for (let i = 0; i < nSpirits; i++) {
      await page.locator('.sp-slot:not(.empty) .tile').nth(i).hover({ force: true });
      await settle(page);
      if (!(await page.$('#tip-root.show'))) problems.push(`loom Spirit ${i + 1}: no details box on hover`);
      await check(`loom Spirit ${i + 1} details`);
    }
    await page.mouse.move(2, 2);
    await page.keyboard.press('Escape');
    if (await page.$('.sheet.pause')) { await check('pause menu'); await snap('pause'); await page.keyboard.press('Escape'); }
    // The payout after each Collector, with their longest parting line over a long receipt (a line for every Trinket
    // and Spirit that paid): on the stage it must fit without scrolling. Fixed widths once wrapped receipt lines under
    // the compact stage's bigger text and pushed "Pay the Tithe" off the bottom of a windowed Mac app.
    const before = await page.evaluate(() => {
      const r = (window as unknown as { __dttm: { S: { run: Record<string, unknown> } } }).__dttm.S.run;
      return { night: r.night, hour: r.hour, bossId: r.bossId, score: r.score, target: r.target, gold: r.gold, phase: r.phase, collectorSays: r.collectorSays, reward: r.reward, cloth: r.cloth };
    });
    for (const [id, say] of LONGEST_SAY) {
      await page.evaluate(({ id, say }) => {
        const d = (window as unknown as { __dttm: { S: { run: Record<string, unknown> }; render: () => void } }).__dttm;
        const lines = [['The Collector cleared', 6], ['Unused Tallies ×2', 2], ['Interest ($1 per $5, max 5)', 5], ['Ledger Tag: interest again', 5],
          ['Iron Bell', 2], ['Coin Purse', 2], ['Beckoning Cat', 3], ['Moneylender', 4]].map(([label, amount]) => ({ label, amount }));
        Object.assign(d.S.run, { night: 1, hour: 2, bossId: id, score: 1908, target: 1450, gold: 63, phase: 'reward', collectorSays: { night: 1, id, say },
          cloth: [{ n: 1, h: 0, p: 'chain', s: 'coin' }, { n: 1, h: 1, p: 'triad', s: 'moon' }, { n: 1, h: 2, p: 'echo', s: 'knot', c: id }],
          reward: { lines, total: lines.reduce((a, l) => a + (l.amount as number), 0), tithe: 8 } });
        d.render();
      }, { id, say });
      const fit = await page.evaluate(() => {
        const s = document.querySelector<HTMLElement>('.sheet.reward');
        // The run's cloth on its loom hangs beside every payout on the stage: whole, on screen and clear of the sheet.
        const loom = document.querySelector('.cl-reward')?.getBoundingClientRect(), box = s?.getBoundingClientRect();
        const beside = !!loom?.width && !!box && box.left >= 0 && loom.left >= box.right && loom.right <= innerWidth && loom.top >= 0 && loom.bottom <= innerHeight;
        return { staged: document.documentElement.classList.contains('staged'), client: s?.clientHeight ?? 0, scroll: s?.scrollHeight ?? 0, beside };
      });
      if (!fit.client) problems.push(`payout for ${id}: no payout sheet`);
      else if (fit.staged && fit.scroll > fit.client + 1) problems.push(`payout for ${id}: the sheet scrolls (${fit.scroll}px in ${fit.client}px)`);
      if (fit.staged && !fit.beside) problems.push(`payout for ${id}: the loom is not beside the sheet`);
      if (id === LONGEST_SAY[0][0]) { await check(`payout for ${id}`); await snap('payout'); }
    }
    await page.evaluate((before) => {
      const d = (window as unknown as { __dttm: { S: { run: Record<string, unknown> }; render: () => void } }).__dttm;
      Object.assign(d.S.run, before);
      d.render();
    }, before);
    await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { phase: string; shop: unknown } }; render: () => void; rollShop: (r: unknown) => unknown } }).__dttm;
      d.S.run.shop = d.rollShop(d.S.run); d.S.run.phase = 'shop'; d.render();
    });
    await page.waitForSelector('.screen.shop');
    await check('market'); await snap('market');
    // Open each Spirit in the top bar in turn: one details box at a time, wholly on screen, with Upgrade and Sell.
    for (let i = 0; i < nSpirits; i++) {
      await page.locator('.sp-slot[data-act="spirit-slot"]').nth(i).click({ force: true });
      await settle(page);
      await check(`market Spirit ${i + 1}`);
      const boxes = await page.evaluate(() => document.querySelectorAll('.sp-pop').length);
      if (boxes !== 1) problems.push(`market Spirit ${i + 1}: ${boxes} details boxes open at once`);
      if (!(await page.$('.sp-pop [data-act="sell-spirit"]'))) problems.push(`market Spirit ${i + 1}: no Sell button`);
      if (i === 0 || i === nSpirits - 1) await snap(`market-spirit-${i + 1}`);
    }
    await page.locator('.screen.shop h1').first().click({ force: true, position: { x: 3, y: 3 } }); // (its left edge: a details box can sit over the middle of it)
    await settle(page);
    if (await page.$('.sp-pop')) problems.push('Spirit details box stayed open after clicking away');
    // A market on a Collector night shows the Collector's notes: the tallest the side column gets.
    await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { hour: number } }; render: () => void } }).__dttm;
      d.S.run.hour = 2; d.render();
    });
    await check('market with Collector'); await snap('market-collector');
    // ...and every Collector's name and description must fit that box.
    const bossIds = await page.evaluate(() => Object.keys((window as unknown as { __dttm: { BOSS_BY_ID: object } }).__dttm.BOSS_BY_ID));
    for (const id of bossIds) {
      await page.evaluate((b) => {
        const d = (window as unknown as { __dttm: { S: { run: { bossId: string } }; render: () => void } }).__dttm;
        d.S.run.bossId = b; d.render();
      }, id);
      await check(`market with Collector ${id}`);
    }
    // Open each ware in turn: its details box must stay on screen wherever the ware sits.
    // The count is read again each time round: opening a ware can sell it when the click lands on its Buy button, and how much gold the run
    // has decides that, so a fixed count made this step flaky.
    const waresNow = () => page.$$eval('.screen.shop [data-act="ware"]', (els) => els.length);
    for (let i = 0; i < await waresNow(); i++) {
      const wares = await waresNow();
      await page.keyboard.press('Escape'); // close the last ware's details first: its box can sit over the next ware, and a click there would press its Buy button
      await page.locator('.screen.shop [data-act="ware"]').nth(i).click({ force: true });
      await check(`market ware ${i + 1}`);
      // Hovering another ware while one is open must not stack a second box; exactly one details box at a time.
      const left = await waresNow();
      await page.locator('.screen.shop [data-act="ware"]').nth((i + 1) % left).hover({ force: true });
      // The box opens a moment after the pointer arrives, so give it a moment before counting (a slow machine was reading it too early).
      const countBoxes = () => page.evaluate(() => document.querySelectorAll('.ware-pop').length + document.querySelectorAll('#tip-root.show').length);
      await page.waitForFunction(() => document.querySelectorAll('.ware-pop').length + document.querySelectorAll('#tip-root.show').length >= 1, undefined, { timeout: 3000 }).catch(() => undefined);
      const boxes = await countBoxes();
      if (boxes !== 1) problems.push(`market ware ${i + 1}: ${boxes} details boxes open at once`);
      if (i === 0 || i === wares - 1) await snap(`market-ware-${i + 1}`);
    }

    // Clicking away from an open ware closes its details.
    const firstWare = page.locator('.screen.shop [data-act="ware"]').first();
    await firstWare.scrollIntoViewIfNeeded();
    await firstWare.click({ force: true });
    await page.locator('.screen.shop h1').first().scrollIntoViewIfNeeded();
    await page.locator('.screen.shop h1').first().click({ force: true, position: { x: 3, y: 3 } }); // (its left edge: a details box can sit over the middle of it) // a heading: nothing to press
    await settle(page);
    if (await page.$('.ware-pop')) problems.push('details box stayed open after clicking away');

    // Picking inside an opened booster pack must not redraw the market behind it (that showed as a flicker).
    await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { gold: number } }; render: () => void } }).__dttm;
      d.S.run.gold = 99; d.render();
    });
    // (Holding $99 earns achievement pop-ups that cover the market; they are not what is being tested here.)
    await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
    const packWare = page.locator('.screen.shop .pack-card[data-act="ware"]').first();
    await packWare.scrollIntoViewIfNeeded();
    await packWare.click({ force: true });
    await page.waitForSelector('.ware-pop [data-act="buy"]');
    await page.click('.ware-pop [data-act="buy"]');
    await page.waitForSelector('.pack-overlay');
    if (await page.$('[data-act="pack-skip-anim"]')) await page.click('[data-act="pack-skip-anim"]');
    await page.waitForSelector('.pack-overlay [data-act="pack-opt"], .pack-overlay [data-act="pack-tile"]');
    await check('open pack'); await snap('pack');
    await page.evaluate(() => { document.querySelector('.screen.shop')!.setAttribute('data-mark', 'same'); });
    const opts = await page.$$('.pack-overlay [data-act="pack-opt"]');
    if (opts.length > 1) await opts[1].click({ force: true });
    else await page.click('.pack-overlay [data-act="pack-tile"]', { force: true });
    await settle(page);
    const kept = await page.evaluate(() => document.querySelector('.screen.shop')?.getAttribute('data-mark'));
    if (kept !== 'same') problems.push('open pack: picking a tile redrew the market behind it');

    await ctx.close();
    expect(errors, 'console / page errors').toEqual([]);
    expect(problems).toEqual([]);
  });
});
