// Glim's talk in the real build (ui/glim-talk.ts): his first offer opens his story, and poking his portrait brings
// the rest of it, then three plain chats, one "back to business", and then only a face. Taking a wager counts toward
// his story; his card says a line from the result pools; the Toss says a line from its pools on each side of the flip.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';
import { wagerKind } from '../../src/game/wagers';
import { tossFace } from '../../src/game/toss';
import { GLIM_POOLS } from '../../src/ui/glim-talk';
import { GLIM_BEATS } from '../../src/ui/glim-lines';
import { MERCHANT_LINES } from '../../src/ui/merchant-talk';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-glim'); }, 120_000);
afterAll(async () => { await s?.close(); });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dttm = { S: { run: any; profile: any; ui: any }; render: () => void; startHour: (r: unknown) => void; rollShop: (r: unknown) => unknown[] };
const d = (page: Page, fn: string) => page.evaluate(`(() => { const d = window.__dttm; return ${fn}; })()`);

/** A seed whose Night 2 Dusk posts Cold Hands. */
function wagerSeed(): string {
  for (let i = 0; ; i++) if (wagerKind(`E2EGLIM${i}`, 2, 0, null) === 'coldHands') return `E2EGLIM${i}`;
}

async function open(): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true }))});`);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  return page;
}

/** A fresh run at Night 2's Dusk, where Glim offers Cold Hands. */
async function dusk(): Promise<Page> {
  const page = await open();
  await page.evaluate((seedText) => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    Object.assign(d.S.run, { seedText, night: 2, hour: 0, gold: 9 });
    d.startHour(d.S.run);
    d.render();
  }, wagerSeed());
  await page.waitForSelector('.wager-overlay .wg-offer');
  return page;
}

const pitch = async (page: Page) => (await page.locator('.wg-pitch').innerText()).replace(/[“”▸]/g, '').trim();
const portrait = (page: Page) => page.locator('.wg-offer .wg-por img').getAttribute('src');
const poke = async (page: Page) => { await page.click('[data-act="glim"]'); };

describe("Glim's talk", () => {
  it('opens his story on his first offer; pokes bring the rest, then three chats, then "back to business", then only a face', async () => {
    const page = await dusk();
    const intro = GLIM_BEATS[0].lines.map((l) => l.say);
    expect(await pitch(page)).toBe(intro[0]);
    expect(await page.locator('.wg-pitch .more-cue').count()).toBe(1);
    expect(await page.locator('[data-act="glim"]').getAttribute('aria-label')).toBe('Hear more from Glim');
    expect(await d(page, 'd.S.profile.glim.seen')).toBe(1);
    expect(await d(page, 'd.S.profile.glim.told')).toBe(1);
    await page.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/offer-story.png` : undefined });
    await poke(page);
    expect(await pitch(page)).toBe(intro[1]);
    await poke(page);
    expect(await pitch(page)).toBe(intro[2]);
    expect(await page.locator('.wg-pitch .more-cue').count()).toBe(0);
    expect(await page.locator('[data-act="glim"]').getAttribute('aria-label')).toBe('Chat with Glim');
    const chats = new Set<string>();
    for (let i = 0; i < 3; i++) { await poke(page); const t = await pitch(page); expect(GLIM_POOLS.chat.lines).toContain(t); chats.add(t); }
    expect(chats.size).toBe(3);
    await page.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/offer-chat.png` : undefined });
    await poke(page);
    const done = await pitch(page);
    expect(GLIM_POOLS.chatDone.lines).toContain(done);
    const face = await portrait(page);
    await poke(page);
    expect(await pitch(page)).toBe(done); // nothing new to say...
    expect(await portrait(page)).not.toBe(face); // ...only a look
    // Enter still takes the wager (the portrait is not focused), and that counts toward his story
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect(await d(page, 'd.S.profile.glim.taken')).toBe(1);
  }, 120_000);

  it('says a line from the result pools on his card, and counts the result', async () => {
    const page = await dusk();
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    await page.keyboard.press('1');
    await page.keyboard.press('s');
    await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.target = 0; d.render(); });
    await page.keyboard.press('Space');
    await page.waitForFunction(() => !(window as unknown as { __dttm: Dttm }).__dttm.S.ui.animating, null, { timeout: 20_000 });
    await page.waitForSelector('.wg-card.wg-won');
    await page.waitForTimeout(1800); // his face changes (nothing redraws by itself: draw it once it has)
    await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.render());
    const say = (await page.locator('.wg-card .wg-say').innerText()).replace(/[“”]/g, '');
    expect([...GLIM_POOLS.won.lines, ...GLIM_POOLS['won:coldHands'].lines]).toContain(say);
    expect(await d(page, 'd.S.profile.glim.won')).toBe(1);
    await page.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/card.png` : undefined });
  }, 120_000);

  it('says a line from the Toss pools as the coin is offered and as it lands, and Wilbur has a word once it closes', async () => {
    const page = await open();
    let seed = '';
    for (let i = 0; !seed; i++) if (tossFace(`E2EGT${i}`, 3) === 'tails') seed = `E2EGT${i}`;
    await page.evaluate((seedText) => {
      const d = (window as unknown as { __dttm: Dttm }).__dttm;
      const r = d.S.run;
      // Wilbur between story beats, so his greeting is a plain one with nothing more to tell
      d.S.profile.wilbur = { visits: 5, spent: 0, told: 2, lastBeat: 5 };
      Object.assign(r, { seedText, night: 3, hour: 2, phase: 'shop', gold: 20, toss: { nights: [3], calls: {} } });
      r.shop = d.rollShop(r);
      d.render();
    }, seed);
    await page.waitForSelector('.toss-overlay .ts-offer');
    const offer = (await page.locator('.ts-say .q1').innerText()).replace(/[“”]/g, '');
    expect(GLIM_POOLS.tossOffer.lines).toContain(offer);
    await page.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/toss-offer.png` : undefined });
    await page.keyboard.press('Enter');
    await page.waitForSelector('.ts-skipper');
    await page.mouse.click(640, 400);
    await page.waitForSelector('.toss.ts-flip:not(.ts-flying)');
    const landed = (await page.locator('.ts-say .q2').innerText()).replace(/[“”]/g, '');
    expect(GLIM_POOLS.tossTails.lines).toContain(landed);
    expect(await d(page, 'd.S.profile.glim.flips')).toBe(1);
    await page.waitForTimeout(400);
    await page.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/toss-tails.png` : undefined });
    await page.keyboard.press('Enter');
    await page.waitForSelector('.toss-overlay', { state: 'detached' });
    // Wilbur speaks on tap: the first poke shows the line he said about the toss.
    await page.locator('.merchant-pic').click({ force: true });
    expect(MERCHANT_LINES.tossTails).toContain(await page.locator('.merchant-bubble .say p').innerText());
    await page.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/wilbur-tails.png` : undefined });
  }, 120_000);
});
