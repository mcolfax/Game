// The top bar's racks: a peg for every empty Trinket slot, a notch for every empty Spirit slot, held trinkets hanging
// from the rail. Any number of slots has to stay on one line, clear of the bar's buttons, in the round and the market.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-rack'); }, 180_000);
afterAll(async () => { await s?.close(); });

/* eslint-disable @typescript-eslint/no-explicit-any */
const fill = (page: Page, phase: string, plain: number, eclipse: number, spirits: number, extraShelf = 0) => page.evaluate(([phase, plain, eclipse, spirits, extraShelf]) => {
  const d = (window as any).__dttm, r = d.S.run;
  const ids = ['abacus', 'snowball', 'jade_frog', 'coin_purse', 'night_owl'];
  r.trinkets = Array.from({ length: (plain as number) + (eclipse as number) }, (_, i) => ({ uid: 9000 + i, id: ids[i % ids.length], n: 0, edition: i < (plain as number) ? 'base' : 'eclipse' }));
  r.bag = r.bag.filter((t: any) => !t.spirit);
  r.mods.spiritSlots = extraShelf;
  for (let i = 0; i < (spirits as number); i++) r.bag.push(d.makeSpiritTile(r, 'fortune_teller', 'base', 1));
  r.phase = phase;
  d.render();
}, [phase, plain, eclipse, spirits, extraShelf] as const);

const bar = (page: Page) => page.evaluate(() => {
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width }; };
  const all = (q: string) => [...document.querySelectorAll(q)].map(box);
  const settings = box(document.querySelector('.topbar .settings')!);
  const slots = [...all('.trinket'), ...all('.sp-slot')];
  const lines = (q: string) => new Set(all(q).map((b) => Math.round(b.t))).size;
  return {
    trinkets: all('.trinket').length, pegs: all('.trinket.empty').length, cords: all('.trinket > .cord').length, notches: all('.sp-slot.empty').length,
    lines: [lines('.trinket'), lines('.sp-slot')],
    smallest: Math.min(...slots.map((b) => b.w)),
    off: slots.filter((b) => b.l < -1 || b.r > innerWidth + 1).length,
    overlaps: slots.filter((b) => b.l < settings.r && b.r > settings.l && b.t < settings.b && b.b > settings.t).length,
    collide: ['.trinket', '.sp-slot'].flatMap((q) => all(q).filter((b, i, a) => i > 0 && b.l < a[i - 1].r - 0.5)).length,
    height: box(document.querySelector('.topbar')!).b - box(document.querySelector('.topbar')!).t,
  };
});

describe('the Trinket rail and the Spirit shelf', () => {
  for (const [w, h] of [[1440, 900], [1280, 800], [667, 375], [1024, 768], [768, 1024], [390, 844]]) {
    it(`fit any number of slots at ${w}x${h}`, async () => {
      const page = await marketPage(s, { width: w, height: h });
      for (const phase of ['play', 'shop']) {
        let empty = 0;
        for (const [plain, eclipse, spirits, extra] of [[0, 0, 0, 0], [3, 0, 2, 0], [5, 0, 5, 0], [5, 7, 7, 4]]) {
          await fill(page, phase, plain, eclipse, spirits, extra);
          const b = await bar(page), what = `${phase}, ${plain}+${eclipse} trinkets, ${spirits} Spirits`;
          expect(b, what).toMatchObject({ trinkets: 5 + eclipse, pegs: 5 - plain, cords: plain + eclipse, notches: 5 + extra - spirits, lines: [1, 1], off: 0, overlaps: 0, collide: 0 });
          expect(b.smallest, `${what}: smallest slot`).toBeGreaterThan(15);
          if (!empty) { empty = b.height; if (w <= 640) expect(empty, 'an upright phone\'s bar, which the Loom sits under').toBeLessThanOrEqual(88); }
          else if (w > h) expect(b.height, `${what}: the bar's height`).toBeCloseTo(empty, 0);
        }
      }
      await page.context().close();
    });
  }

  it('a trinket still opens, moves along the rail and sells', async () => {
    const page = await marketPage(s);
    await fill(page, 'shop', 3, 0, 1);
    const order = () => page.evaluate(() => (window as any).__dttm.S.run.trinkets.map((t: any) => t.uid));
    await page.click('[data-trinket="9000"]');
    await page.click('.tr-pop [data-act="move"][data-dir="1"]');
    expect(await order()).toEqual([9001, 9000, 9002]);
    if (!(await page.$('.tr-pop'))) await page.click('[data-trinket="9000"]');
    await page.click('.tr-pop [data-act="sell"]');
    expect(await order()).toEqual([9001, 9002]);
    expect(await bar(page)).toMatchObject({ pegs: 3, cords: 2 });
    await page.context().close();
  });

  it('a controller walks along the held trinkets, skips the bare pegs and opens one', async () => {
    const page = await marketPage(s, { init: `window.__pad = -1; navigator.getGamepads = () => [{ connected: true, id: 'test pad', index: 0, mapping: 'standard',
      buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.__pad === i, value: window.__pad === i ? 1 : 0 })), axes: [0, 0, 0, 0] }];` });
    await fill(page, 'shop', 3, 0, 1);
    const tap = async (b: number) => { for (const v of [b, -1]) { await page.evaluate((v) => { (window as any).__pad = v; }, v); await page.waitForTimeout(90); } };
    const at = () => page.evaluate(() => (document.querySelector('.pad-focus') as HTMLElement | null)?.dataset.trinket ?? '');
    await tap(0); // the first press only wakes the highlight, on the Begin button
    for (let i = 0; i < 4 && !(await at()); i++) await tap(12);
    for (let i = 0; i < 4 && (await at()) !== '9000'; i++) await tap(14);
    expect(await at()).toBe('9000');
    await tap(15); await tap(15);
    expect(await at()).toBe('9002');
    await tap(0);
    await page.waitForSelector('.tr-pop');
    await tap(1);
    await tap(15);
    expect(await page.evaluate(() => !!document.querySelector('.sp-slot.pad-focus')), 'past the last trinket comes the first Spirit').toBe(true);
    await page.context().close();
  });

  it('a trinket that fires swings on its peg at Full motion and only lights up below it', async () => {
    const page = await marketPage(s);
    await fill(page, 'play', 2, 0, 0);
    for (const [fx, swing] of [['full', 'peg-swing'], ['gentle', 'none'], ['off', 'none']]) {
      const got = await page.evaluate((fx) => {
        const root = document.documentElement;
        root.dataset.motion = fx; root.classList.add('tallying');
        const [a, b] = [...document.querySelectorAll<HTMLElement>('.rail > .trinket')];
        a.classList.add('jiggle'); a.style.transition = b.style.transition = 'none';
        const seen = (e: Element | null): number => (e ? Number(getComputedStyle(e).opacity) * seen(e.parentElement) : 1); // (a dimmed parent dims it too)
        const out = [getComputedStyle(a).animationName, seen(a), seen(b)];
        a.classList.remove('jiggle'); root.classList.remove('tallying');
        return out;
      }, fx);
      expect(got, fx).toEqual([swing, 1, 0.25]);
    }
    await page.context().close();
  });

  it('empty Fortune slots in the left panel are pegs until one is held', async () => {
    const page = await marketPage(s, { width: 1440, height: 900 });
    const widths = (held: number) => page.evaluate((held) => {
      const d = (window as any).__dttm;
      d.S.run.phase = 'play'; d.S.run.fortunes = d.FORTUNES.slice(0, held).map((f: any) => f.id); d.render();
      return [...document.querySelectorAll('.panel.left .fortune')].map((e) => Math.round((e as HTMLElement).offsetWidth));
    }, held);
    expect(await widths(0)).toEqual([30, 30]);
    const one = await widths(1);
    expect(one[0]).toBeGreaterThan(100);
    expect(one[1]).toBe(30);
    expect(Math.min(...(await widths(2)))).toBeGreaterThan(100);
    await page.context().close();
  });

  it.each([[390, 844], [360, 640]])('Fortunes never squeeze the round card or cover the counters at %ix%i', async (width, height) => {
    const page = await marketPage(s, { width, height });
    const at = (slots: number, held: number, hour: number) => page.evaluate(([slots, held, hour]) => {
      const d = (window as any).__dttm, r = d.S.run;
      Object.assign(r, { phase: 'play', target: 1e6, gold: 99, night: 2, hour, bossId: 'carousel', roundFresh: false });
      r.mods.fortuneSlots = slots - 2; r.fortunes = d.FORTUNES.slice(0, held).map((f: any) => f.id);
      d.render();
      const box = (q: string) => document.querySelector(q)!.getBoundingClientRect(), tray = box('.panel.left .fortune-tray');
      const each = [...document.querySelectorAll('.panel.left .fortune')].map((e) => e.getBoundingClientRect());
      return {
        card: box('.hour-card').width, tall: box('.panel.left').height, n: each.length, page: document.documentElement.scrollWidth,
        clear: box('.panel.left .money-row').right <= tray.left && box('.hour-card').right <= box('.panel.left .ledger').left,
        inside: each.every((b, i) => b.width >= 10 && b.left >= tray.left && b.right <= tray.right && (!i || b.left >= each[i - 1].right)),
      };
    }, [slots, held, hour]);
    for (const hour of [0, 2]) {
      const two = await at(2, 2, hour);
      for (const [slots, held] of [[2, 2], [3, 3], [5, 0], [5, 4], [5, 5], [7, 6]]) {
        const m = await at(slots, held, hour), what = `${held} of ${slots} held, hour ${hour}`;
        expect(m, what).toMatchObject({ n: slots, clear: true, inside: true, page: width });
        expect(m.card, `${what}: the round card's width`).toBeGreaterThanOrEqual(two.card - 1);
        expect(m.tall, `${what}: the panel's height`).toBeLessThanOrEqual(two.tall + 1);
      }
    }
    await page.context().close();
  });
});
