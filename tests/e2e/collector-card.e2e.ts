// The Collector card in the left panel: whatever the Collector, its text fits the card at every common window size.
// A Collector whose rule changes from Tally to Tally shows only where it stands now; the full rule is in its description
// (hover, press and hold, or the controller's A), which the card carries as data-tip.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, skipEntrance, type Served } from './helpers';
import { BOSSES } from '../../src/game/bosses';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-collector-card'); }, 120_000);
afterAll(async () => { await s?.close(); });

const IDS = BOSSES.filter((b) => !b.reckoning).map((b) => b.id);
const SIZES = [
  { w: 1280, h: 800 },
  { w: 1000, h: 560 },
  { w: 1920, h: 1080 },
  { w: 844, h: 390 },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dttm = { S: { run: any }; render: () => void; startHour: (r: unknown) => void };

async function openRun(w: number, h: number): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true, wagers: false, motion: 'off' }))});`);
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

/** How many pixels of the Collector card's text are hidden: clamped ("…") or clipped by its own box or by the panel. */
async function cutOff(page: Page, id: string): Promise<{ hidden: number; tip: string | null; text: string }> {
  await page.evaluate((bid) => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const r = d.S.run;
    Object.assign(r, { night: 1, hour: 2, bossId: bid, reckoning: false });
    d.startHour(r);
    d.render();
  }, id);
  await skipEntrance(page);
  return page.evaluate(() => {
    const card = document.querySelector<HTMLElement>('.panel.left .boss')!;
    let hidden = 0;
    for (const el of card.querySelectorAll<HTMLElement>('p, .boss-now')) {
      hidden = Math.max(hidden, el.scrollHeight - el.clientHeight);
    }
    // Clipped by an ancestor that hides overflow (the hour card or the panel)?
    const box = card.getBoundingClientRect();
    for (let a = card.parentElement; a; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (cs.overflowY === 'visible') continue;
      hidden = Math.max(hidden, Math.round(box.bottom - a.getBoundingClientRect().bottom));
      break;
    }
    return { hidden, tip: card.dataset.tip ?? null, text: card.innerText };
  });
}

describe('The Collector card', () => {
  for (const { w, h } of SIZES) {
    it(`shows every Collector's text uncut at ${w}x${h}`, async () => {
      const page = await openRun(w, h);
      const bad: string[] = [];
      for (const id of IDS) {
        const { hidden, tip } = await cutOff(page, id);
        expect(tip).toBe(`collector:${id}`);
        if (hidden > 1) bad.push(`${id} (${hidden}px)`);
      }
      expect(bad).toEqual([]);
      await page.context().close();
    }, 180_000);
  }

  it('shows the Tax Man where he stands now, not his whole rule', async () => {
    const page = await openRun(1280, 800);
    const { text } = await cutOff(page, 'tax_man');
    expect(text).toContain('This Tally: the center is barred.');
    expect(text).not.toContain('then a new cell after every Tally');
    // The whole rule is a hover away.
    await page.hover('.panel.left .boss');
    await expect.poll(() => page.evaluate(() => document.body.innerText)).toContain('then a new cell after every Tally');
    await page.context().close();
  }, 120_000);

  it('opens no description that only repeats the card; one that adds to it, or a rule cut short, still opens', async () => {
    const shown = (page: Page) => page.evaluate(() => { const t = document.querySelector<HTMLElement>('#tip-root')!; return t.classList.contains('show') ? t.innerText : ''; });
    const page = await openRun(1280, 800);
    const asks = BOSSES.find((b) => !b.reckoning && /^Hand size \+2/.test(b.desc))!; // (the Juggler: the card leaves out "Asks for 10% less")
    await cutOff(page, asks.id);
    await page.hover('.panel.left .boss');
    await expect.poll(() => shown(page)).toContain('Asks for');
    await page.mouse.move(640, 790);
    await cutOff(page, 'wanderer');
    await page.hover('.panel.left .boss');
    await page.waitForTimeout(400);
    expect(await shown(page)).toBe('');
    await page.context().close();

    // A short phone cuts a rule to two lines beside a wager's slip: holding the card still reads it all.
    const phone = await openRun(320, 568);
    const long = BOSSES.find((b) => b.id === 'wanderer')!;
    await cutOff(phone, long.id);
    const hold = async () => {
      await phone.evaluate(() => document.querySelector('.panel.left .boss')!.dispatchEvent(new CustomEvent('padhold', { bubbles: true })));
      return shown(phone);
    };
    expect(await hold()).toBe(''); // (all of it shows while there is no slip)
    await phone.evaluate(() => {
      const d = (window as unknown as { __dttm: Dttm }).__dttm;
      d.S.run.wager = { cur: { id: 'coldHands', night: 1, hour: 2, state: 'taken' }, tithe: {} };
      d.render();
    });
    expect(await hold()).toContain(long.desc);
    await phone.context().close();
  }, 120_000);

  it("keeps the Parrot's list in the card late in a round", async () => {
    for (const { w, h } of SIZES) {
      const page = await openRun(w, h);
      await cutOff(page, 'parrot');
      // Three Tallies in, five kinds of pattern have scored, some more than once.
      const hidden = await page.evaluate(() => {
        const d = (window as unknown as { __dttm: Dttm }).__dttm;
        d.S.run.played = { echo: 3, triad: 2, chain: 1, stair: 2, thread: 1 };
        d.render();
        const now = document.querySelector<HTMLElement>('.panel.left .boss .boss-now')!;
        const card = document.querySelector<HTMLElement>('.panel.left .hour-card')!;
        return Math.max(now.scrollHeight - now.clientHeight, Math.round(now.getBoundingClientRect().bottom - card.getBoundingClientRect().bottom));
      });
      expect(hidden, `${w}x${h}`).toBeLessThanOrEqual(1);
      await page.context().close();
    }
  }, 120_000);
});
