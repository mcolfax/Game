// The cloth curtain between scenes, the gold light of a paid debt, and the panel's Chips x Mult pair during a Tally.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-scenes'); });
afterAll(async () => { await srv?.close(); });

const SIZES = [[1440, 900], [1280, 800], [844, 390], [390, 844]];

/** Press the button that leaves this scene (the market's as if something was bought, so Wilbur holds nobody up) and
 *  report what the curtain did. */
const leave = (page: Page, fx: string, act = 'leave') => page.evaluate(async ({ level, act: name }) => {
  const d = (window as any).__dttm;
  d.S.ui.fx = level;
  if (d.S.ui.merchant) d.S.ui.merchant.bought = true;
  const root = document.documentElement;
  const out = { seen: false, strips: false, fills: false, holesAtChange: -1, wait: '', ms: 0, onTop: false };
  const holes = (c: HTMLCanvasElement) => {
    const px = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 255) n++;
    return n;
  };
  const inShop = () => !!document.querySelector('.screen.shop'), was = inShop(), changed = () => inShop() !== was;
  const mo = new MutationObserver(() => {
    const c = document.querySelector<HTMLCanvasElement>('canvas.wipe');
    if (c && changed() && out.holesAtChange < 0) { out.holesAtChange = holes(c); out.wait = root.style.getPropertyValue('--deal-wait'); }
  });
  mo.observe(document.getElementById('app')!, { childList: true, subtree: true, attributes: true });
  document.querySelector<HTMLElement>(`[data-act="${name}"]`)!.click();
  let from = 0;
  for (const t0 = performance.now(); performance.now() - t0 < 6000;) {
    const c = document.querySelector<HTMLCanvasElement>('canvas.wipe');
    if (c) {
      from ||= performance.now();
      out.seen = true;
      const r = c.getBoundingClientRect(), n = holes(c);
      out.fills = r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight;
      out.onTop ||= document.elementFromPoint(innerWidth / 2, innerHeight / 2) === c;
      if (n > 0 && n < c.width * c.height) out.strips = true;
    } else if (changed()) { if (from) out.ms = performance.now() - from; break; }
    await new Promise((r) => requestAnimationFrame(r));
  }
  mo.disconnect();
  return out;
}, { level: fx, act });

describe('the curtain between scenes', () => {
  it.each(SIZES)('covers the whole window while the screen changes at %ix%i', async (width, height) => {
    const page = await marketPage(srv, { width, height });
    const out = await leave(page, 'full');
    expect(out).toMatchObject({ seen: true, strips: true, fills: true, onTop: true, holesAtChange: 0, wait: '438ms' });
    expect(out.ms).toBeGreaterThan(750); // 13 beats of 62.5 ms, as the dither took
    await page.context().close();
  });

  it('is a plain fade at Reduced and nothing at Off', async () => {
    const page = await marketPage(srv);
    expect(await leave(page, 'gentle')).toMatchObject({ seen: true, strips: false, fills: true, wait: '160ms' });
    await page.context().close();
    const still = await marketPage(srv);
    expect(await leave(still, 'off')).toMatchObject({ seen: false, wait: '' });
    await still.context().close();
  });
});

/** Fill the Loom (a row of nines in three suits, or nothing that weaves), Tally, and watch it frame by frame. */
async function tally(page: Page, weaves: boolean, target: number) {
  await page.evaluate(() => {
    const d = (window as any).__dttm;
    d.S.run.phase = 'play'; d.S.run.target = 1e6; d.S.ui.speed = 1; d.S.ui.fx = 'full';
    d.render();
  });
  for (let k = 0; k < (weaves ? 9 : 1); k++) { await page.click('[data-act="hand"]'); await page.click('[data-act="cell"]:not(.filled)'); }
  await page.evaluate(({ weaves: w9, target: owed }) => {
    const w = window as any, d = w.__dttm;
    const T = [['coin', 9], ['moon', 9], ['knot', 9], ['moon', 1], ['coin', 4], ['moon', 6], ['coin', 2], ['moon', 7], ['coin', 5]];
    if (w9) d.S.run.grid.forEach((t: any, i: number) => { t.suit = T[i][0]; t.rank = T[i][1]; delete t.spirit; });
    d.S.run.target = owed; d.S.run.score = 0;
    d.render();
    w.__seen = { dimmed: 0, least: 1, light: 0, onButtons: 0, frames: 0 };
    // The share of it inside the window: a plate hops as a hit lands, and on an upright phone its rim may cross the edge.
    const shown = (e: Element | null) => {
      if (!e || getComputedStyle(e).visibility !== 'visible') return 0;
      const r = e.getBoundingClientRect();
      const w0 = Math.min(r.right, innerWidth) - Math.max(r.left, 0), h0 = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      return (Math.max(0, w0) * Math.max(0, h0)) / Math.max(1, r.width * r.height);
    };
    const look = () => {
      if (document.documentElement.classList.contains('tallying')) {
        w.__seen.frames++;
        const dim = Number(getComputedStyle(document.querySelector('.panel.left .cm')!).opacity) < 0.5;
        if (dim) w.__seen.dimmed++;
        // A dimmed pair with neither the big plates nor the big total in the window would leave nothing to read.
        if (dim) w.__seen.least = Math.min(w.__seen.least, Math.max(shown(document.querySelector('.ct-plate.m')), shown(document.querySelector('.ct-total:not([hidden])'))));
      }
      const c = document.querySelector<HTMLCanvasElement>('.paid-frame');
      if (c) {
        w.__seen.light++;
        const b = document.querySelector('.topbar .settings')!.getBoundingClientRect(), u = c.getBoundingClientRect().width / c.width;
        const px = c.getContext('2d')!.getImageData(Math.floor(b.left / u), Math.floor(b.top / u), Math.ceil(b.width / u), Math.ceil(b.height / u)).data;
        for (let i = 3; i < px.length; i += 4) if (px[i]) w.__seen.onButtons++;
      }
      requestAnimationFrame(look);
    };
    look();
  }, { weaves, target });
  await page.click('[data-act="tally"]');
  await page.waitForFunction(() => !(window as any).__dttm.S.ui.animating, undefined, { timeout: 60_000 });
  await page.waitForFunction(() => !document.querySelector('.paid-frame'));
  await page.waitForTimeout(300);
  return page.evaluate(() => ({ ...(window as any).__seen, after: getComputedStyle(document.querySelector('.panel.left .cm')!).opacity }));
}

describe('a Tally', () => {
  it('that pays the round leads to the market through the slower curtain', async () => {
    const page = await marketPage(srv);
    await tally(page, true, 100);
    const out = await leave(page, 'full', 'collect');
    expect(out).toMatchObject({ seen: true, strips: true, fills: true, holesAtChange: 0, wait: '1000ms' });
    expect(out.ms).toBeGreaterThan(1650); // 21 beats of 83 ms
    await page.context().close();
  });

  it.each(SIZES)('dims the panel\'s pair only while another count shows, and lights the edges but not the buttons, at %ix%i', async (width, height) => {
    const page = await marketPage(srv, { width, height });
    const seen = await tally(page, true, 100);
    expect(seen.dimmed).toBeGreaterThan(5);
    expect(seen.light).toBeGreaterThan(2);
    expect(seen.least).toBeGreaterThan(0.85);
    expect(seen).toMatchObject({ onButtons: 0, after: '1' });
    await page.context().close();
  });

  it('leaves the pair lit when nothing is woven', async () => {
    const page = await marketPage(srv);
    const seen = await tally(page, false, 1e6);
    expect(seen.frames).toBeGreaterThan(5);
    expect(seen).toMatchObject({ dimmed: 0, light: 0, after: '1' });
    await page.context().close();
  });
});
