// Glim's wagers in the real build, at Night 2's Dusk. One and Done: the offer holds the round with the hand face
// down, Enter takes it and Esc passes; a taken wager prints its slip in the Skip row; a miss stamps it and raises the
// tithe; a win shows Glim's card before the receipt, whose line pays $6. Cold Hands: while it rides the Burn button
// says a Burn loses it, and a Burn stamps the slip at once; a round cleared without one pays $3. The Wagers setting
// turns offers off. Later kinds (Call Your Shot, Let It Ride, Second Wind, Over the Line, Top That) each have their own
// block.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';
import { OVER_NIGHT, TOP_NIGHT, wagerKind } from '../../src/game/wagers';
import type { RunState, WagerId } from '../../src/game/types';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-wager'); }, 120_000);
afterAll(async () => { await s?.close(); });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dttm = { S: { run: any; ui: { animating: boolean } }; render: () => void; startHour: (r: unknown) => void };

/** A seed whose Dusk on Night `night` posts `kind` (drawn as postWager draws it, from the kinds that Night allows). */
function seedFor(kind: WagerId, night = 2): string {
  for (let i = 0; ; i++) if (wagerKind(`E2EWAGER${i}`, night, 0, null, { night, burnsLeft: 2, bag: [], trinkets: [] } as unknown as RunState) === kind) return `E2EWAGER${i}`;
}

/** A run at Night 2's Dusk (or Night `night`'s), where Glim posts `kind` (One and Done unless asked). */
async function dusk(settings: Record<string, unknown> = {}, kind: WagerId = 'oneAndDone', night = 2, kit: { trinkets?: string[]; fortunes?: string[] } = {}): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true, ...settings }))});`);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  await page.evaluate(([seedText, night, kit]) => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const r = d.S.run;
    Object.assign(r, { seedText, night, hour: 0, gold: 9 });
    for (const id of kit.trinkets ?? []) r.trinkets.push({ uid: 900 + r.trinkets.length, id, n: 0, edition: 'base' });
    r.fortunes.push(...(kit.fortunes ?? []));
    d.startHour(r);
    d.render();
  }, [seedFor(kind, night), night, kit] as const);
  return page;
}

const state = (page: Page) => page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.wager?.cur?.state ?? null);
const gold = (page: Page) => page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.gold as number);

/** Place the first tile, set what the round owes, and Tally. */
async function tally(page: Page, target: number) {
  await page.keyboard.press('1');
  await page.keyboard.press('s');
  await page.evaluate((t) => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.target = t; d.render(); }, target);
  await page.keyboard.press('Space');
  await settle(page);
}

const settle = (page: Page) => page.waitForFunction(() => !(window as unknown as { __dttm: Dttm }).__dttm.S.ui.animating, null, { timeout: 20_000 });
/** The payout receipt prints one row every TALLY_STEP, each hidden until its turn, and a stake wager's row comes last.
 *  Wait for that row to read `text`, rather than a fixed time a slow runner can outlast (its innerText is '' till then). */
const printed = (page: Page, sel: string, text: RegExp) => page.waitForFunction(([s, src]) =>
  new RegExp(src).test((document.querySelector(s) as HTMLElement | null)?.innerText ?? ''), [sel, text.source] as const, { timeout: 15_000 });

describe("Glim's wagers: One and Done", () => {
  it('holds the round with the hand face down until it is answered; Enter takes it and the slip takes the Skip row', async () => {
    const page = await dusk();
    await page.waitForSelector('.wager-overlay .wg-offer');
    expect(await page.locator('.wager h2').innerText()).toBe('One and Done');
    expect(await page.locator('.wg-term .v.win').innerText()).toContain('$6');
    expect(await page.locator('.wg-odds').innerText()).toMatch(/fair/i);
    expect(await page.locator('.wg-term .v.lose').innerText()).toContain('$6 → $9');
    expect(await page.locator('.handbar .tile.wg-back').count()).toBe(5);
    expect(await page.locator('.handbar [data-hand-tile]').count()).toBe(0); // nothing of the hand in the page
    // the round waits: keys place nothing, and Skip is closed
    await page.keyboard.press('1');
    await page.keyboard.press('q');
    expect(await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.grid.some((t: unknown) => t))).toBe(false);
    expect(await page.locator('[data-act="skip-round"]').count()).toBe(0);
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('taken');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect(await page.locator('.handbar [data-hand-tile]').count()).toBe(5);
    expect(await page.locator('.wg-slip .wg-st').innerText()).toMatch(/one and done/i);
    expect(await page.locator('[data-act="skip-round"], .skip-btn').count()).toBe(0);
  }, 120_000);

  it('a first Tally that falls short stamps the slip MISSED and puts $3 on tonight\'s tithe', async () => {
    const page = await dusk();
    await page.waitForSelector('.wager-overlay');
    await page.click('[data-act="wager-take"]');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    await tally(page, 1e9);
    expect(await state(page)).toBe('lost');
    await page.waitForSelector('.wg-slip.wg-lost .wg-missed');
    expect(await page.locator('.tithe-cell b').innerText()).toBe('$9');
    expect(await page.locator('.tn-tithe b').innerText()).toBe('$9');
    expect(await page.locator('.tithe-cell.wg-raised').count()).toBe(1);
    // clearing the round later shows Glim's card (a loss), then the receipt with the stake on the tithe
    await tally(page, 0);
    await page.waitForSelector('.wg-card.wg-lost');
    expect(await page.locator('.wg-card .wg-big').innerText()).toContain('$6 → $9');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.sheet.reward');
    // (the receipt's numbers count up as it prints: read what each one counts to)
    expect(await page.locator('.tally .tr.wg-lost span').textContent()).toBe('One and Done');
    expect(await page.locator('.tally .tr.wg-lost b').getAttribute('data-pre')).toBe('Tithe +$');
    expect(await page.locator('.tally .tr.wg-lost b').getAttribute('data-to')).toBe('3');
  }, 120_000);

  it('a first Tally that clears wins: Glim\'s card first, then the receipt pays $6 with the round', async () => {
    const page = await dusk();
    await page.waitForSelector('.wager-overlay');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    await tally(page, 0);
    expect(await state(page)).toBe('won');
    await page.waitForSelector('.wg-card.wg-won');
    expect(await page.locator('.wg-card .wg-big').innerText()).toBe('+$6');
    expect(await page.locator('[data-act="collect"]').count()).toBe(0); // the receipt waits for Glim
    expect(await page.locator('.wg-slip.wg-won').count()).toBe(1);
    await page.click('[data-act="wager-receipt"]');
    await page.waitForSelector('.sheet.reward');
    expect(await page.locator('.tally .tr.wg-line span').textContent()).toBe('One and Done');
    expect(await page.locator('.tally .tr.wg-line b').getAttribute('data-to')).toBe('6');
    expect(await page.locator('.wg-ghost').count()).toBe(1); // the card shrinking away over the receipt
    const before = await gold(page);
    const total = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.reward.total as number);
    await page.click('[data-act="collect"]');
    await page.waitForSelector('.screen.shop', { timeout: 10_000 });
    expect(await gold(page)).toBe(before + total);
  }, 120_000);

  it('Esc passes: the hand turns over and the Skip is still there', async () => {
    const page = await dusk();
    await page.waitForSelector('.wager-overlay');
    await page.keyboard.press('Escape');
    expect(await state(page)).toBe('passed');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect(await page.locator('[data-act="skip-round"]').count()).toBe(1);
    expect(await page.locator('.wg-slip').count()).toBe(0);
  }, 120_000);

  it('with Glim\'s wagers off there is no offer, and the round plays at once', async () => {
    const page = await dusk({ wagers: false });
    await page.waitForSelector('.handbar [data-hand-tile]');
    expect(await page.locator('.wager-overlay').count()).toBe(0);
    expect(await page.locator('.handbar .tile.wg-back').count()).toBe(0);
    expect(await state(page)).toBe(null);
  }, 120_000);

  it('with the Peeking Glass on the rack the opening hand shows face up under the offer, and nothing turns over', async () => {
    const page = await dusk({}, 'oneAndDone', 2, { trinkets: ['peeking_glass'] });
    await page.waitForSelector('.wager-overlay .wg-offer');
    expect(await page.locator('.handbar .tile.wg-back').count()).toBe(0);
    expect(await page.locator('.handbar [data-hand-tile]').count()).toBe(5);
    expect(await page.locator('.handbar .wg-cap').innerText()).toMatch(/peeking glass/i);
    // the round still waits for the answer
    await page.keyboard.press('1');
    await page.keyboard.press('q');
    expect(await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.grid.some((t: unknown) => t))).toBe(false);
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('taken');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect(await page.locator('.handbar .wg-turn, .handbar .wg-lid').count()).toBe(0);
    expect(await page.locator('.handbar .wg-cap').count()).toBe(0);
  }, 120_000);

  it('a Marked Coin waits for a wager to ride; used on one, the slip shows ×2 and a win pays $12', async () => {
    const page = await dusk({}, 'oneAndDone', 2, { fortunes: ['marked_coin'] });
    await page.waitForSelector('.wager-overlay .wg-offer');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    await page.click('[data-act="fortune"]');
    const use = page.locator('[data-act="use-fortune"]');
    expect(await use.isDisabled()).toBe(false);
    await use.click();
    await page.waitForSelector('.wg-slip .wg-mark');
    expect(await page.locator('.wg-slip .wg-paper b').innerText()).toContain('$12');
    expect(await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.fortunes.length)).toBe(0);
    await tally(page, 0);
    await page.waitForSelector('.wg-card.wg-won');
    expect(await page.locator('.wg-card .wg-big').innerText()).toBe('+$12');
    await page.click('[data-act="wager-receipt"]');
    await page.waitForSelector('.sheet.reward');
    expect(await page.locator('.tally .tr.wg-line span').textContent()).toBe('One and Done');
    const line = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.reward.lines.find((l: { wager?: boolean }) => l.wager));
    expect(line.amount).toBe(12);
  }, 120_000);

  it('with Motion off the answer turns the hand over at once', async () => {
    const page = await dusk({ fx: 'off' });
    await page.waitForSelector('.wager-overlay');
    await page.keyboard.press('Enter');
    expect(await page.locator('.wager-overlay').count()).toBe(0);
    expect(await page.locator('.handbar [data-hand-tile]').count()).toBe(5);
    expect(await page.locator('.handbar .wg-turn').count()).toBe(0);
    expect(await page.locator('.wg-slip.wg-printing').count()).toBe(0);
  }, 120_000);
});

describe("Glim's wagers: Cold Hands", () => {
  it('while it rides, the Burn button says a Burn loses it; a Burn stamps the slip MISSED and puts $3 on the tithe at once', async () => {
    const page = await dusk({}, 'coldHands');
    await page.waitForSelector('.wager-overlay .wg-offer');
    expect(await page.locator('.wager h2').innerText()).toBe('Cold Hands');
    expect(await page.locator('.wg-term .v.win').innerText()).toContain('$3');
    expect(await page.locator('.wg-odds').innerText()).toMatch(/short/i);
    expect(await page.locator('.wg-term .v.lose').innerText()).toContain('$6 → $9');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect(await page.locator('.wg-slip .wg-st').innerText()).toMatch(/cold hands/i);
    expect(await page.locator('.btn.burn small').innerText()).toMatch(/loses wager/i);
    expect(await page.locator('.btn.burn.wg-burn-bet').count()).toBe(1);
    expect(await page.locator('.btn.burn').getAttribute('title')).toContain('tithe goes up $3');
    await page.keyboard.press('1');
    await page.keyboard.press('b');
    expect(await state(page)).toBe('lost');
    await settle(page);
    await page.waitForSelector('.wg-slip.wg-lost .wg-missed');
    expect(await page.locator('.tithe-cell b').innerText()).toBe('$9');
    expect(await page.locator('.tithe-cell.wg-raised').count()).toBe(1);
    expect(await page.locator('.btn.burn.wg-burn-bet').count()).toBe(0); // lost already: Burn as you like
    // clearing the round shows Glim's card (a loss), then the receipt
    await tally(page, 0);
    await page.waitForSelector('.wg-card.wg-lost');
    expect(await page.locator('.wg-card .wg-big').innerText()).toContain('$6 → $9');
  }, 120_000);

  it('a round cleared without a Burn wins, however many Tallies it takes, and the receipt pays $3', async () => {
    const page = await dusk({}, 'coldHands');
    await page.waitForSelector('.wager-overlay');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    await tally(page, 1e9);
    expect(await state(page)).toBe('taken');
    expect(await page.locator('.wg-slip .wg-missed').count()).toBe(0);
    await tally(page, 0);
    expect(await state(page)).toBe('won');
    await page.waitForSelector('.wg-card.wg-won');
    expect(await page.locator('.wg-card .wg-big').innerText()).toBe('+$3');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.sheet.reward');
    expect(await page.locator('.tally .tr.wg-line span').textContent()).toBe('Cold Hands');
    expect(await page.locator('.tally .tr.wg-line b').getAttribute('data-to')).toBe('3');
  }, 120_000);
});

/** Night 2's Dusk with Call Your Shot posted, a hand of five like tiles, and eight tiles placed (the five like ones
 *  first, so the top row scores): with one cell left, Glim's box comes up. */
async function shotOffer(settings: Record<string, unknown> = {}): Promise<Page> {
  const page = await dusk(settings, 'callYourShot');
  await page.evaluate(() => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const r = d.S.run;
    const t = r.hand[0];
    r.hand = r.hand.map((x: Record<string, unknown>) => ({ ...x, suit: t.suit, rank: 5, enh: 'none', edition: 'base', seal: undefined, spirit: undefined }));
    d.render();
  });
  for (const cell of ['q', 'w', 'e', 'a', 's', 'd', 'z']) {
    await page.keyboard.press('1');
    await page.keyboard.press(cell);
    expect(await state(page)).toBe('waiting');
  }
  await page.keyboard.press('1');
  await page.keyboard.press('x');
  return page;
}

describe("Glim's wagers: Call Your Shot", () => {
  it('comes up when the eighth tile lands: the Loom\'s score is spotlit and flies into the bet, and Take waits for the box to open', async () => {
    const page = await shotOffer();
    expect(await state(page)).toBe('offer');
    await page.waitForSelector('.wager-overlay.wg-mid-ov.wg-placed');
    expect(await page.locator('.wager h2').innerText()).toBe('Call Your Shot');
    expect(await page.locator('.wager .wg-lbl').innerText()).toMatch(/a wager/i);
    expect(await page.locator('.handbar .tile.wg-back').count()).toBe(0); // the hand stays face up
    const nums = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.wager.cur as { need: number; base: number });
    expect(nums.need).toBe(Math.ceil(nums.base * 2));
    expect((await page.locator('.wg-bet .wg-need').textContent())?.replace(/,/g, '')).toBe(String(nums.need));
    expect((await page.locator('.wg-tok-b').textContent())?.replace(/,/g, '')).toBe(String(nums.need));
    expect(await page.locator('.wg-term .v.win').innerText()).toContain('$6');
    expect(await page.locator('.wg-odds').innerText()).toMatch(/fair/i);
    const spot = await page.locator('.wg-spot').boundingBox();
    expect(spot && spot.width > 50 && spot.height > 50).toBe(true);
    // an Enter straight away (meant for a Tally) does not take the bet
    expect(await page.locator('[data-act="wager-take"]').isDisabled()).toBe(true);
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('offer');
    await page.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('taken');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect((await page.locator('.wg-slip .wg-st').innerText()).replace(/,/g, '')).toMatch(new RegExp(`call your shot · ${nums.need}\\+`, 'i'));
  }, 120_000);

  it('a next Tally short of the call stamps the slip MISSED and puts $3 on the tithe; one that makes it pays $6', async () => {
    const lose = await shotOffer();
    await lose.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await lose.click('[data-act="wager-take"]');
    await lose.waitForSelector('.wager-overlay', { state: 'detached' });
    await lose.evaluate(() => { (window as unknown as { __dttm: Dttm }).__dttm.S.run.wager.cur.need = 1e12; });
    await tally(lose, 1e13);
    expect(await state(lose)).toBe('lost');
    await lose.waitForSelector('.wg-slip.wg-lost .wg-missed');
    expect(await lose.locator('.tithe-cell b').innerText()).toBe('$9');

    const win = await shotOffer();
    await win.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await win.click('[data-act="wager-take"]');
    await win.waitForSelector('.wager-overlay', { state: 'detached' });
    await win.evaluate(() => { (window as unknown as { __dttm: Dttm }).__dttm.S.run.wager.cur.need = 1; });
    await tally(win, 0);
    expect(await state(win)).toBe('won');
    await win.waitForSelector('.wg-card.wg-won');
    expect(await win.locator('.wg-card .wg-big').innerText()).toBe('+$6');
  }, 120_000);

  it('Esc passes, and the round goes on with no slip', async () => {
    const page = await shotOffer();
    await page.waitForSelector('[data-act="wager-pass"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Escape');
    expect(await state(page)).toBe('passed');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect(await page.locator('.wg-slip').count()).toBe(0);
  }, 120_000);
});

/** Night 2's Dusk with Let It Ride posted: a line of three like tiles on the Loom, the round one short of paid, and a
 *  Tally that pays it. Glim's box comes up in place of the receipt. */
async function rideOffer(settings: Record<string, unknown> = {}): Promise<Page> {
  const page = await dusk(settings, 'letItRide');
  await rowOfLikes(page);
  expect(await state(page)).toBe('waiting');
  await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.score = d.S.run.target - 1; d.render(); });
  await page.keyboard.press('Space');
  await settle(page);
  return page;
}

/** Turn the hand into like tiles and lay three of them in the Loom's top row: a line that scores. */
async function rowOfLikes(page: Page) {
  await page.evaluate(() => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const r = d.S.run;
    const t = r.hand[0];
    r.hand = r.hand.map((x: Record<string, unknown>) => ({ ...x, suit: t.suit, rank: 5, enh: 'none', edition: 'base', seal: undefined, spirit: undefined }));
    d.render();
  });
  for (const cell of ['q', 'w', 'e']) {
    await page.keyboard.press('1');
    await page.keyboard.press(cell);
  }
}

/** Riding Let It Ride: set Glim's number, place a tile and Tally. */
async function ride(page: Page, need: number) {
  await page.evaluate((n) => { (window as unknown as { __dttm: Dttm }).__dttm.S.run.wager.cur.need = n; }, need);
  await page.keyboard.press('1');
  await page.keyboard.press('s');
  await page.keyboard.press('Space');
  await settle(page);
}

const phase = (page: Page) => page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.phase as string);

describe("Glim's wagers: Let It Ride", () => {
  it('comes up on the Tally that pays the round, made from the debt: the round is held, Take waits for the box, and the round plays on', async () => {
    const page = await rideOffer();
    expect(await state(page)).toBe('offer');
    expect(await phase(page)).toBe('play');
    await page.waitForSelector('.wager-overlay.wg-mid-ov.wg-placed');
    expect(await page.locator('.sheet.reward').count()).toBe(0);
    expect(await page.locator('.wager h2').innerText()).toBe('Let It Ride');
    expect(await page.locator('.wager .wg-lbl').innerText()).toMatch(/the round is paid/i);
    const nums = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.wager.cur as { need: number; base: number; pay: number });
    const target = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.target as number);
    expect(nums.base).toBe(target);
    expect(nums.need).toBe(Math.ceil(target * 0.75));
    expect(nums.pay).toBe(3);
    expect((await page.locator('.wg-bet .wg-need').textContent())?.replace(/,/g, '')).toBe(String(nums.need));
    expect((await page.locator('.wg-tok-a').textContent())?.replace(/,/g, '')).toBe(`${target}×¾`);
    expect((await page.locator('.wg-tok-b').textContent())?.replace(/,/g, '')).toBe(String(nums.need));
    expect(await page.locator('.wg-term .v.win').innerText()).toContain('$3');
    expect(await page.locator('.wg-odds').innerText()).toMatch(/short/i);
    expect(await page.locator('.wg-term .v.lose').innerText()).toContain('$6 → $9');
    expect(await page.locator('[data-act="wager-take"]').isDisabled()).toBe(true);
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('offer');
    await page.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('taken');
    expect(await phase(page)).toBe('play');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect((await page.locator('.wg-slip .wg-st').innerText()).replace(/,/g, '')).toMatch(new RegExp(`let it ride · ${nums.need}\\+`, 'i'));
    // the Loom's projection now measures against Glim's number, not the debt
    await rowOfLikes(page);
    expect(await page.locator('#cmTotal .need').textContent()).toMatch(/Glim’s/);
  }, 120_000);

  it('Esc passes, and the round pays at once with no wager line', async () => {
    const page = await rideOffer();
    await page.waitForSelector('[data-act="wager-pass"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Escape');
    expect(await state(page)).toBe('passed');
    expect(await phase(page)).toBe('reward');
    await page.waitForSelector('.sheet.reward');
    expect(await page.locator('.wager-overlay').count()).toBe(0);
    expect(await page.locator('.tally .tr.wg-line').count()).toBe(0);
  }, 120_000);

  it('a Tally that makes Glim\'s number pays the round\'s $3 again; one short of it puts $3 on the tithe, and the round still pays', async () => {
    const win = await rideOffer();
    await win.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await win.click('[data-act="wager-take"]');
    await win.waitForSelector('.wager-overlay', { state: 'detached' });
    await ride(win, 0);
    expect(await state(win)).toBe('won');
    await win.waitForSelector('.wg-card.wg-won');
    expect(await win.locator('.wg-card .wg-big').innerText()).toBe('+$3');
    await win.keyboard.press('Enter');
    await win.waitForSelector('.sheet.reward');
    expect(await win.locator('.tally .tr.wg-line span').textContent()).toBe('Let It Ride');
    expect(await win.locator('.tally .tr.wg-line b').getAttribute('data-to')).toBe('3');

    const lose = await rideOffer();
    await lose.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await lose.click('[data-act="wager-take"]');
    await lose.waitForSelector('.wager-overlay', { state: 'detached' });
    await ride(lose, 1e12);
    expect(await state(lose)).toBe('lost');
    expect(await phase(lose)).toBe('reward');
    await lose.waitForSelector('.wg-card.wg-lost');
    expect(await lose.locator('.wg-card .wg-big').innerText()).toContain('$6 → $9');
    await lose.keyboard.press('Enter');
    await lose.waitForSelector('.sheet.reward');
    expect(await lose.locator('.tally .tr.wg-lost span').textContent()).toBe('Let It Ride');
    expect(await lose.locator('.tally .tr.wg-lost b').getAttribute('data-to')).toBe('3');
  }, 120_000);
});

/** Night 2's Dusk with Second Wind posted, down to its last Tally: a one-tile Tally far short of the debt brings Glim's box. */
async function windOffer(settings: Record<string, unknown> = {}): Promise<Page> {
  const page = await dusk(settings, 'secondWind');
  await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.talliesLeft = 1; d.render(); });
  await page.keyboard.press('1');
  await page.keyboard.press('s');
  await page.keyboard.press('Space');
  await settle(page);
  return page;
}

describe("Glim's wagers: Second Wind", () => {
  it('waits by the Tallies as a "+1"; the last Tally short brings the box with its price ladder, and taking it gives one more Tally for $3 on the tithe', async () => {
    const waiting = await dusk({}, 'secondWind');
    expect(await state(waiting)).toBe('waiting');
    expect(await waiting.locator('.counters .wg-wind').count()).toBe(1);
    expect(await waiting.locator('.wager-overlay').count()).toBe(0);

    const page = await windOffer();
    expect(await state(page)).toBe('offer');
    expect(await phase(page)).toBe('play');
    await page.waitForSelector('.wager-overlay.wg-mid-ov');
    expect(await page.locator('.wager h2').innerText()).toBe('Second Wind');
    expect(await page.locator('.wager .wg-lbl').innerText()).toMatch(/out of tallies/i);
    expect(await page.locator('.wg-term .v.win').innerText()).toBe('One more Tally');
    expect(await page.locator('.wg-term .v.lose').innerText()).toContain('$6 → $9');
    expect(await page.locator('.wg-ladder .now').innerText()).toBe('$3');
    expect(await page.locator('[data-act="wager-pass"]').innerText()).toMatch(/lose the round/i);
    expect(await page.locator('.wg-wind').count()).toBe(0);
    expect(await page.locator('[data-act="wager-take"]').isDisabled()).toBe(true);
    await page.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('lost'); // settled at once: the price is paid
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect(await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.talliesLeft)).toBe(1);
    expect(await page.locator('.tithe-cell b').innerText()).toBe('$9');
    expect(await page.locator('.wg-slip.wg-bought .wg-st').innerText()).toMatch(/second wind/i);
    expect(await page.locator('.wg-slip .wg-cost').innerText()).toMatch(/tithe \+\$3/i);
    expect(await page.locator('.wg-missed').count()).toBe(0);
  }, 120_000);

  it('an extra Tally that pays the round goes straight to the receipt (no card from Glim), with the price on the tithe', async () => {
    const page = await windOffer();
    await page.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await page.click('[data-act="wager-take"]');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    await tally(page, 0);
    expect(await phase(page)).toBe('reward');
    await page.waitForSelector('.sheet.reward');
    expect(await page.locator('.wg-card').count()).toBe(0);
    expect(await page.locator('.tally .tr.wg-lost span').textContent()).toBe('Second Wind');
    expect(await page.locator('.tally .tr.wg-lost b').getAttribute('data-to')).toBe('3');
  }, 120_000);

  it('Esc ("Lose the round") ends the run', async () => {
    const page = await windOffer();
    await page.waitForSelector('[data-act="wager-pass"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Escape');
    expect(await phase(page)).toBe('gameover');
    await page.waitForSelector('h1:has-text("The Moon Collects")', { timeout: 10_000 });
  }, 120_000);
});

/** Over the Line taken at Night OVER_NIGHT's Dusk, and a row laid on the Loom; then the round's numbers set so the Tally
 *  pays the debt short of the line, and Tallied: Glim asks. */
async function overAsk(settings: Record<string, unknown> = {}): Promise<Page> {
  const page = await dusk(settings, 'overTheLine', OVER_NIGHT);
  await page.waitForSelector('[data-act="wager-take"]:not([disabled])');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('.wager-overlay'));
  await rowOfLikes(page);
  await page.evaluate(() => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const r = d.S.run;
    r.target = 1_000_000; r.wager.cur.base = r.target; r.wager.cur.need = 1_500_000; r.score = r.target - 1;
    d.render();
  });
  await page.keyboard.press('Space');
  await settle(page);
  return page;
}

describe("Glim's wagers: Over the Line", () => {
  it('is offered before the deal on the round\'s line; taken, its slip names the line', async () => {
    const page = await dusk({}, 'overTheLine', OVER_NIGHT);
    expect(await state(page)).toBe('offer');
    expect(await page.locator('.wager h2').innerText()).toBe('Over the Line');
    const line = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.wager.cur.need as number);
    expect(await page.locator('.wager .wg-need').innerText()).toBe(line.toLocaleString('en-US'));
    expect(await page.locator('.wg-back').count()).toBeGreaterThan(0); // made blind, like every "before the deal" wager
    await page.keyboard.press('Enter');
    await page.waitForSelector('.wg-slip.wg-taken');
    expect(await page.locator('.wg-slip .wg-st').textContent()).toBe(`Over the Line · ${line.toLocaleString('en-US')}+`);
  });

  it('a Tally that pays the debt short of the line holds the round: Glim asks, Keep going plays on, and the scale reads against the line', async () => {
    const page = await overAsk();
    expect(await phase(page)).toBe('play');
    await page.waitForSelector('.wager-overlay.wg-mid-ov');
    expect(await page.locator('.sheet.reward').count()).toBe(0);
    expect(await page.locator('.wager .wg-lbl').innerText()).toMatch(/the debt is paid/i);
    expect(await page.locator('[data-act="wager-take"]').innerText()).toMatch(/keep going/i);
    expect(await page.locator('[data-act="wager-pass"]').innerText()).toMatch(/stop here/i);
    expect(await page.locator('.wg-back').count()).toBe(0); // the hand stays face up
    await page.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.querySelector('.wager-overlay'));
    expect(await phase(page)).toBe('play');
    expect(await state(page)).toBe('taken');
    expect(await page.locator('.panel.left .ledger .target.wg-line').innerText()).toBe('1,500,000');
    // reach the line: the card, then the receipt pays $6 with the round
    await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.score = 1_499_999; d.render(); });
    await rowOfLikes(page);
    await page.keyboard.press('Space');
    await settle(page);
    expect(await state(page)).toBe('won');
    await page.waitForSelector('.wg-card');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.tally .tr.wg-line', { timeout: 10_000 });
    expect(await page.locator('.tally .tr.wg-line span').textContent()).toBe('Over the Line');
    expect(await page.locator('.tally .tr.wg-line b').getAttribute('data-to')).toBe('6');
  });

  it('Esc ("Stop here") loses the wager: tithe +$3, and the round pays at once with its unused Tallies', async () => {
    const page = await overAsk();
    const left = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.talliesLeft as number);
    expect(left).toBeGreaterThan(0);
    await page.waitForSelector('[data-act="wager-pass"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Escape');
    expect(await phase(page)).toBe('reward');
    expect(await state(page)).toBe('lost');
    await page.waitForSelector('.wg-card.wg-lost');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.tally .tr.wg-lost', { timeout: 10_000 });
    expect(await page.locator('.tally .tr.wg-lost span').textContent()).toBe('Over the Line');
    expect(await page.locator('.tally .tr.wg-lost b').getAttribute('data-to')).toBe('3');
    expect(await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.reward.lines.find((l: { label: string }) => l.label.startsWith('Unused'))?.amount)).toBe(left);
  });

  it('turning Glim\'s offers off with the ask up leaves it up (it is a wager already taken)', async () => {
    const page = await overAsk();
    await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm & { S: { ui: { wagers: boolean } } } }).__dttm; d.S.ui.wagers = false; d.render(); });
    expect(await phase(page)).toBe('play');
    expect(await state(page)).toBe('taken');
    expect(await page.locator('.wager-overlay').count()).toBe(1);
  });
});

/** Top That posted at Night TOP_NIGHT's Dusk: a row laid on the Loom, the debt set so the Tally is worth more than half
 *  of it and leaves it unpaid, and Tallied: Glim's box comes up. */
async function topOffer(settings: Record<string, unknown> = {}): Promise<Page> {
  const page = await dusk(settings, 'topThat', TOP_NIGHT);
  expect(await state(page)).toBe('waiting');
  await rowOfLikes(page);
  // (the Loom's score is read from its projection: the debt is set just under twice what the row will score)
  const proj = await page.evaluate(() => Number(document.getElementById('cmTotal')?.childNodes[1]?.textContent?.replace(/,/g, '')));
  expect(proj).toBeGreaterThan(0);
  await page.evaluate((p) => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.target = 2 * p - 1; d.render(); }, proj);
  await page.keyboard.press('Space');
  await settle(page);
  return page;
}

/** Answer the box (Take), set the number to beat, lay a row and Tally. */
async function topTally(page: Page, need: number) {
  await page.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => !document.querySelector('.wager-overlay'));
  await page.evaluate((n) => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.wager.cur.need = n; d.S.run.target = 1e12; d.render(); }, need);
  await rowOfLikes(page);
  await page.keyboard.press('Space');
  await settle(page);
}

describe("Glim's wagers: Top That", () => {
  it('comes up after a big Tally that leaves the round unpaid: the Tally\'s score flies out of the round\'s into the bet, and Take waits for the box', async () => {
    const page = await topOffer();
    expect(await state(page)).toBe('offer');
    expect(await phase(page)).toBe('play');
    await page.waitForSelector('.wager-overlay.wg-mid-ov.wg-placed');
    expect(await page.locator('.wager h2').innerText()).toBe('Top That');
    expect(await page.locator('.wager .wg-lbl').innerText()).toMatch(/a big tally/i);
    expect(await page.locator('.handbar .tile.wg-back').count()).toBe(0); // the hand stays face up
    const nums = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.wager.cur as { need: number; base: number });
    const score = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.score as number);
    expect(nums.base).toBe(score); // the round's first Tally
    expect(nums.need).toBe(nums.base);
    expect((await page.locator('.wg-bet .wg-need').textContent())?.replace(/,/g, '')).toBe(String(nums.need));
    expect((await page.locator('.wg-tok-a').textContent())?.replace(/,/g, '')).toBe(`+${nums.base}`);
    expect((await page.locator('.wg-tok-b').textContent())?.replace(/,/g, '')).toBe(String(nums.need));
    expect(await page.locator('.wg-term .v.win').innerText()).toContain('$6');
    expect(await page.locator('.wg-odds').innerText()).toMatch(/fair/i);
    expect(await page.locator('[data-act="wager-take"]').isDisabled()).toBe(true);
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('offer');
    await page.waitForSelector('[data-act="wager-take"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Enter');
    expect(await state(page)).toBe('taken');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect((await page.locator('.wg-slip .wg-st').textContent())?.replace(/,/g, '')).toBe(`Top That · Beat ${nums.need}`);
  }, 120_000);

  it('a next Tally that beats it wins $6; one that does not stamps the slip MISSED and puts $3 on the tithe', async () => {
    const win = await topOffer();
    await topTally(win, 1);
    expect(await state(win)).toBe('won');
    await win.waitForSelector('.wg-slip.wg-won .wg-tick');

    const lose = await topOffer();
    const t0 = Number((await lose.locator('.tithe-cell b').innerText()).replace('$', ''));
    await topTally(lose, 1e12);
    expect(await state(lose)).toBe('lost');
    await lose.waitForSelector('.wg-slip.wg-lost .wg-missed');
    expect(await lose.locator('.tithe-cell b').innerText()).toBe(`$${t0 + 3}`);
  }, 120_000);

  it('Esc passes, and the round goes on with no slip', async () => {
    const page = await topOffer();
    await page.waitForSelector('[data-act="wager-pass"]:not([disabled])', { timeout: 5000 });
    await page.keyboard.press('Escape');
    expect(await state(page)).toBe('passed');
    expect(await phase(page)).toBe('play');
    await page.waitForSelector('.wager-overlay', { state: 'detached' });
    expect(await page.locator('.wg-slip').count()).toBe(0);
  }, 120_000);
});

// The stake wagers: the screens picked on the stake wagers canvas. SHOTS, when set, is a folder for screenshots of each step.
const SHOTS = process.env.STAKE_SHOTS;
const shot = async (page: Page, name: string) => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` }); };

/** A run at Night 2's Dusk holding a Fortune Teller (level 2) and an Abacus, on the first seed where Glim posts `kind`. */
async function stakeDusk(kind: WagerId, settings: Record<string, unknown> = {}): Promise<Page> {
  const page = await dusk(settings);
  await page.evaluate((kind) => {
    const d = (window as unknown as { __dttm: Dttm & { makeSpiritTile: (r: unknown, id: string, ed: string, lv: number) => unknown } }).__dttm;
    const r = d.S.run;
    r.bag.push(d.makeSpiritTile(r, 'fortune_teller', 'base', 2));
    r.trinkets.push({ uid: 990, id: 'abacus', n: 0, edition: 'base' });
    const keep = JSON.stringify(r);
    for (let i = 0; i < 4000; i++) {
      Object.assign(r, JSON.parse(keep), { seedText: `E2ESTAKE${i}`, night: 2, hour: 0 });
      r.wager = undefined;
      d.startHour(r);
      if (r.wager?.cur?.id === kind) break;
    }
    d.render();
  }, kind);
  await page.waitForSelector('.wager-overlay .wg-offer.wg-stake');
  await page.waitForTimeout(700);
  return page;
}

/** Tally with the staked Spirit in a scoring line (three moon 8s along the top row), or a lone tile without it,
 *  setting what the round owes. */
async function stakeTally(page: Page, target: number, withSpirit: boolean) {
  await page.evaluate((withSpirit) => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const r = d.S.run;
    const ft = r.bag.find((t: { spirit?: { id: string } }) => t.spirit?.id === 'fortune_teller');
    r.hand = r.hand.filter((t: unknown) => t !== ft);
    r.drawPile = r.drawPile.filter((t: unknown) => t !== ft);
    if (withSpirit) {
      const eight = () => ({ id: 7000 + r.hand.length, suit: 'moon', rank: 8, enh: 'none', edition: 'base' });
      r.hand.splice(0, 3, ft, eight(), eight());
    }
    d.render();
  }, withSpirit);
  for (const cell of withSpirit ? ['q', 'w', 'e'] : ['s']) { await page.keyboard.press('1'); await page.keyboard.press(cell); }
  await page.evaluate((t) => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.target = t; d.render(); }, target);
  await page.keyboard.press('Space');
  await settle(page);
}

describe("Glim's wagers: the stake wagers", () => {
  it("Spirit's Due: the offer shows both outcomes; taken, the tile flies onto the slip; won, a twin merges in and the receipt says so", async () => {
    const page = await stakeDusk('spiritsDue');
    expect(await page.locator('.wager h2').innerText()).toBe('Spirit’s Due');
    expect(await page.locator('.wg-bet').innerText()).toContain('Fortune Teller');
    expect(await page.locator('.wg-out').count()).toBe(2);
    expect(await page.locator('.wg-out.win').innerText()).toMatch(/Level 3/);
    expect(await page.locator('.wg-out.lose').innerText()).toMatch(/Glim keeps it/);
    expect(await page.locator('.wg-odds').count()).toBe(0);
    await shot(page, '1-due-offer');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(800);
    await shot(page, '2-due-flying');
    await page.waitForTimeout(650);
    await shot(page, '3-due-slip');
    expect(await page.locator('.wg-slip.wg-staked').innerText()).toMatch(/Fortune Teller/i);
    expect(await page.locator('.wg-slip .wg-to').innerText()).toMatch(/lv 3/i);
    expect(await page.locator('.sp-slot.wg-staked').count()).toBe(1);
    await stakeTally(page, 0, true);
    expect(await state(page)).toBe('won');
    await page.waitForSelector('.wg-card.wg-merge');
    await page.waitForTimeout(1250);
    await shot(page, '4-due-merge');
    await page.waitForTimeout(1600);
    await shot(page, '5-due-won');
    expect(await page.locator('.wg-card .wg-stk-lv').innerText()).toBe('Level 3');
    expect(await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.bag.find((t: { spirit?: { id: string } }) => t.spirit?.id === 'fortune_teller').spirit.level)).toBe(3);
    await page.keyboard.press('Enter');
    await printed(page, '.tally .tr.wg-line', /Fortune Teller → Lv 3/);
    await shot(page, '6-due-receipt');
    expect(await page.locator('.tally .tr.wg-line').innerText()).toMatch(/Fortune Teller → Lv 3/);
  }, 120_000);

  it("Spirit's Due lost: Glim pockets the tile, its slot stays greyed until the card closes, and it leaves the bag", async () => {
    const page = await stakeDusk('spiritsDue');
    const bag0 = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.bag.length as number);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1300);
    await stakeTally(page, 0, false);
    expect(await state(page)).toBe('lost');
    await page.waitForSelector('.wg-card.wg-pocket');
    expect(await page.locator('.sp-slot.wg-gone').count()).toBe(1);
    await page.waitForTimeout(1000);
    await shot(page, '7-due-pocket');
    await page.waitForTimeout(1500);
    await shot(page, '8-due-lost');
    expect(await page.locator('.wg-card .wg-keep').innerText()).toBe('Glim keeps the Fortune Teller');
    expect(await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.bag.length as number)).toBe(bag0 - 1);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    expect(await page.locator('.sp-slot.wg-gone').count()).toBe(0);
    await printed(page, '.tally .tr.wg-lost', /Glim keeps the Fortune Teller/);
    await shot(page, '9-due-receipt');
    expect(await page.locator('.tally .tr.wg-lost').innerText()).toMatch(/Glim keeps the Fortune Teller/);
  }, 120_000);

  it('Trade Up: the offer names the rare; won, the Abacus goes into Glim and the Jade Abacus comes out to its slot', async () => {
    const page = await stakeDusk('tradeUp');
    expect(await page.locator('.wager h2').innerText()).toBe('Trade Up');
    expect(await page.locator('.wg-trade').innerText()).toMatch(/Abacus[\s\S]*Jade Abacus/);
    expect(await page.locator('.wg-term .v.lose').innerText()).toBe('Glim keeps the Abacus');
    await shot(page, '10-trade-offer');
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1300);
    expect(await page.locator('.trinket.wg-staked').count()).toBe(1);
    await shot(page, '11-trade-slip');
    await tally(page, 0);
    expect(await state(page)).toBe('won');
    await page.waitForSelector('.wg-card.wg-swap');
    await page.waitForTimeout(1250);
    await shot(page, '12-trade-swap');
    await page.waitForTimeout(1800);
    await shot(page, '13-trade-won');
    const ids = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.trinkets.map((t: { id: string }) => t.id));
    expect(ids).toContain('jade_abacus');
    expect(ids).not.toContain('abacus');
  }, 120_000);

  it('Trade Up lost, with motion off: the card shows the end state at once', async () => {
    const page = await stakeDusk('tradeUp', { fx: 'off' });
    await page.keyboard.press('Enter');
    await page.evaluate(() => { (window as unknown as { __dttm: Dttm }).__dttm.S.run.talliesLeft = 4; });
    await tally(page, 10 ** 9);
    expect(await state(page)).toBe('lost');
    await shot(page, '14-trade-missed');
    expect(await page.locator('.wg-slip .wg-missed').count()).toBe(1);
    await tally(page, 0);
    await page.waitForSelector('.wg-card.wg-pocket.wg-done');
    await shot(page, '15-trade-lost-off');
    expect(await page.locator('.trinket.wg-gone').count()).toBe(1);
  }, 120_000);
});
