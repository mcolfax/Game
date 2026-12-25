// The top bar's racks: a peg for every empty Trinket slot, held trinkets hanging from the rail, and in the market a slot for
// every Spirit (in a round, one Spirits button). Any number of slots has to stay on one line, clear of the bar's buttons, in the round and the market.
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
  const slots = [...all('.trinket'), ...all('.sp-slot'), ...all('.sp-btn')];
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

describe('the Trinket rail and the Spirit slots', () => {
  for (const [w, h] of [[1440, 900], [1280, 800], [667, 375], [1024, 768], [768, 1024], [390, 844]]) {
    it(`fit any number of slots at ${w}x${h}`, async () => {
      const page = await marketPage(s, { width: w, height: h });
      for (const phase of ['play', 'shop']) {
        let empty = 0;
        for (const [plain, eclipse, spirits, extra] of [[0, 0, 0, 0], [3, 0, 2, 0], [5, 0, 5, 0], [5, 7, 7, 4]]) {
          await fill(page, phase, plain, eclipse, spirits, extra);
          const b = await bar(page), what = `${phase}, ${plain}+${eclipse} trinkets, ${spirits} Spirits`;
          expect(b, what).toMatchObject({ trinkets: 5 + eclipse, pegs: 5 - plain, cords: plain + eclipse, notches: phase === 'play' ? 0 : 5 + extra - spirits, lines: [1, phase === 'play' ? 0 : 1], off: 0, overlaps: 0 });
          // (only a full rack on a phone overlaps its trinkets: see the packed racks below)
          if ((w <= 640 || (h < 480 && phase === 'shop')) && eclipse) expect(b.collide, what).toBeGreaterThan(0); else expect(b.collide, what).toBe(0);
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

  it('empty Fortune slots in the left panel are as big as filled ones, so holding one moves nothing', async () => {
    const page = await marketPage(s, { width: 1440, height: 900 });
    const widths = (held: number) => page.evaluate((held) => {
      const d = (window as any).__dttm;
      d.S.run.phase = 'play'; d.S.run.fortunes = d.FORTUNES.slice(0, held).map((f: any) => f.id); d.render();
      return [...document.querySelectorAll('.panel.left .fortune')].map((e) => Math.round((e as HTMLElement).offsetWidth));
    }, held);
    const none = await widths(0);
    expect(Math.min(...none)).toBeGreaterThan(100);
    expect(await widths(1)).toEqual(none);
    expect(await widths(2)).toEqual(none);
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

describe('the Spirits button in a round', () => {
  it.each([[1280, 800], [667, 375], [390, 844], [320, 568]])('at %ix%i lists every Spirit held, and is gone when there is none', async (width, height) => {
    const page = await marketPage(s, { width, height });
    await fill(page, 'play', 3, 0, 0);
    expect(await page.locator('.sp-btn, .sp-slot').count()).toBe(0);
    for (const [plain, eclipse, n, extra] of [[3, 0, 1, 0], [5, 7, 7, 2]]) {
      await fill(page, 'play', plain, eclipse, n, extra);
      expect(await page.locator('.sp-btn .tile, .sp-btn img').count(), 'no one tile stands for them all').toBe(0);
      expect(await page.getAttribute('.sp-btn', 'aria-label')).toBe(`Your Spirit Tiles, ${n} of ${5 + extra} slots`);
      await page.click('.sp-btn'); // (packed racks do not take the tap)
      expect(await page.evaluate(() => document.documentElement.classList.contains('racks-open'))).toBe(false);
      const rows = await page.locator('.spirits-sheet .sp-list li').allInnerTexts();
      expect(rows).toHaveLength(n);
      rows.forEach((r) => expect(r).toMatch(/Fortune Teller\s*Lv 1 · \w+\s+\S/));
      expect(await page.locator('.spirits-sheet [data-act="sell-spirit"], .spirits-sheet [data-act="upgrade"]').count(), 'selling waits for the market').toBe(0);
      expect(await page.evaluate(() => { const b = document.querySelector('.spirits-sheet')!.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight + 1; })).toBe(true);
      await page.keyboard.press('Escape');
      expect(await page.locator('.spirits-sheet').count()).toBe(0);
    }
    await fill(page, 'play', 5, 11, 7, 2);
    if (width < 800) { // from the opened racks it still answers, and they close
      await page.mouse.click(...(await page.evaluate(() => { const b = document.querySelector('.rail > .trinket')!.getBoundingClientRect(); return [b.left + 4, b.top + b.height / 2] as [number, number]; })));
      expect(await page.evaluate(() => document.documentElement.classList.contains('racks-open'))).toBe(true);
      await page.click('.sp-btn');
      expect(await page.locator('.spirits-sheet').count()).toBe(1);
      expect(await page.evaluate(() => document.documentElement.classList.contains('racks-open'))).toBe(false);
    }
    await page.context().close();
  });
});

describe('packed racks on a phone', () => {
  const PHONES = [[667, 375], [568, 320], [740, 360], [844, 390], [320, 640], [360, 640], [390, 844], [412, 732], [430, 932]] as const;
  const root = (page: Page) => page.evaluate(() => ['racks-packed', 'racks-open'].filter((c) => document.documentElement.classList.contains(c)).join(' '));
  const shown = (page: Page) => page.evaluate(() => document.querySelector('.trinket.open')?.getAttribute('data-uid') ?? document.querySelector('.sp-slot.open')?.getAttribute('data-id') ?? '');
  /** Each held slot: its id, its box, and what a finger on the middle of it lands on. */
  const held = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.rail > .trinket:not(.empty), .shelf > .sp-slot:not(.empty)')].map((e) => {
    const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    return { id: e.dataset.uid ?? e.dataset.id!, spirit: e.matches('.sp-slot'), x, y, w: b.width, h: b.height, l: b.left, r: b.right, t: b.top, b: b.bottom, mine: e.contains(document.elementFromPoint(x, y)) };
  }));
  const phone = (w: number, h: number, init?: string) => marketPage(s, { width: w, height: h, init });

  it.each(PHONES)('at %ix%i a tap opens them at finger size, and there every slot opens its own details', async (w, h) => {
    await Promise.all(['play', 'shop'].map(async (phase) => {
      const page = await phone(w, h);
      const at = `${phase} at ${w}x${h}`;
      const more = phase === 'play' && w > h ? (w > 700 ? 15 : 11) : 7; // (held sideways, a round has room for 12 trinkets as they are)
      await fill(page, phase, 5, more, 9, 4);
      expect(await root(page), at).toBe('racks-packed');
      const closed = await held(page), board = () => page.evaluate(() => document.querySelector('.loom, .mkt')!.getBoundingClientRect().top), top = await board();
      expect(closed).toHaveLength(5 + more + (phase === 'play' ? 0 : 9)); // (a round has the Spirits button in place of their slots)
      // Wherever the finger lands, it opens the racks and never some trinket's details.
      for (const c of closed.filter((_, i) => i % 4 === 0)) {
        await page.mouse.click(c.x, c.y);
        expect([await root(page), await shown(page)], `${at}: ${c.id}`).toEqual(['racks-packed racks-open', '']);
        await page.mouse.click(w / 2, h - 8); // the shade over the board
        expect(await root(page), at).toBe('racks-packed');
      }
      await page.mouse.click(closed[3].x, closed[3].y);
      const open = await held(page);
      expect(await board(), `${at}: nothing under the racks moves`).toBeCloseTo(top, 1);
      for (const [i, c] of open.entries()) {
        const what = `${at}: slot ${i}`;
        expect(Math.min(c.w, c.h), what).toBeGreaterThanOrEqual(40);
        expect(c.mine && c.l >= 0 && c.r <= w && c.t >= 0 && c.b <= h, `${what} is in reach`).toBe(true);
        expect(open.some((o, j) => j !== i && o.l < c.r && o.r > c.l && o.t < c.b && o.b > c.t), `${what} overlaps`).toBe(false);
        await page.mouse.click(c.x, c.y);
        expect(await shown(page), what).toBe(c.id);
        const box = await page.evaluate(() => { const p = document.querySelector('.tr-pop, .sp-pop')!, b = p.getBoundingClientRect(); return { on: b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight, small: [...p.querySelectorAll('.tip-actions button')].filter((x) => { const q = x.getBoundingClientRect(); return q.width < 40 || q.height < 40 || q.right > b.right; }).length }; });
        expect(box, what).toEqual({ on: true, small: 0 });
        await page.keyboard.press('Escape'); // the details first, the racks stay
        expect(await root(page), what).toBe('racks-packed racks-open');
      }
      await page.keyboard.press('Escape');
      expect(await root(page), at).toBe('racks-packed');
      await page.context().close();
    }));
  });

  it('racks that fit, and every larger screen, are left alone', async () => {
    await Promise.all(([[667, 375, 5, 3], [568, 320, 5, 3], [844, 390, 5, 3], [1280, 800, 5, 15], [1024, 600, 5, 15], [768, 1024, 5, 7], [390, 844, 5, 1], [412, 915, 5, 0], [360, 640, 5, 0], [320, 640, 5, 0]] as const).map(async ([w, h, plain, more]) => {
      const page = await phone(w, h), what = `${w}x${h}`;
      for (const phase of ['play', 'shop']) { await fill(page, phase, 0, 0, 0); expect(await root(page), `${what}, nothing held, ${phase}`).toBe(''); }
      await fill(page, 'shop', plain, more, 5);
      expect(await root(page), what).toBe('');
      expect((await bar(page)).collide, what).toBe(0);
      await page.click('[data-trinket="9002"]');
      expect([await root(page), await shown(page)], what).toEqual(['', '9002']);
      await page.context().close();
    }));
  });

  it('a finger works them too: a tap or a long press opens the racks, and a hold there reads a trinket', async () => {
    const touch = await s.browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true });
    const page = await touch.newPage();
    await page.goto(`${s.url}/?e2e`);
    await page.keyboard.press('Space');
    await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
    if (await page.$('[data-act="skip-welcome"]')) await page.tap('[data-act="skip-welcome"]');
    await page.tap('[data-act="setup"]');
    await page.tap('[data-act="start"]');
    await page.waitForSelector('.handbar');
    await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
    await fill(page, 'shop', 5, 7, 9, 4);
    await page.waitForFunction(() => !document.querySelector('canvas.wipe'));
    const cdp = await touch.newCDPSession(page);
    const press = async (x: number, y: number, ms: number, during?: () => Promise<void>) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await page.waitForTimeout(ms); await during?.();
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(200);
    };
    const tip = () => page.evaluate(() => !!document.querySelector('#tip-root.show'));
    const first = (await held(page))[6];
    await press(first.x, first.y, 900, async () => { expect(await tip(), 'a hold on a packed trinket reads nothing').toBe(false); });
    expect(await root(page), 'letting go opens the racks').toBe('racks-packed racks-open');
    await page.touchscreen.tap(333, 367);
    expect(await root(page)).toBe('racks-packed');
    await press(first.x, first.y, 50);
    expect(await root(page)).toBe('racks-packed racks-open');
    const big = (await held(page))[6];
    await press(big.x, big.y, 900, async () => { expect(await tip()).toBe(true); });
    expect(await shown(page)).toBe('');
    await press(big.x, big.y, 50);
    expect(await shown(page)).toBe(big.id);
    await touch.close();
  });

  it.each([[320, 568], [360, 640], [412, 732], [390, 844]] as const)('upright at %ix%i they keep their size closed, and the round under them does not move', async (w, h) => {
    const page = await phone(w, h);
    const look = () => page.evaluate(() => ({ loom: document.querySelector('.loom')!.getBoundingClientRect().top, page: document.documentElement.scrollWidth,
      each: [...document.querySelectorAll('.rail > .trinket')].map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, w: b.width }; }) }));
    await fill(page, 'play', 5, 2, 7, 2);
    const seven = await look();
    await fill(page, 'play', 5, 9, 10, 5);
    const full = await look();
    expect(await root(page)).toBe('racks-packed');
    expect(full.loom, 'the Loom stays put').toBeCloseTo(seven.loom, 0);
    expect(full.page).toBe(w);
    expect(full.each).toHaveLength(14);
    full.each.forEach((b, i) => {
      expect(b.w, `trinket ${i}`).toBeGreaterThanOrEqual(30);
      expect(b.l >= 0 && b.r <= w, `trinket ${i} is on screen`).toBe(true);
      if (i) expect(b.l - full.each[i - 1].l, `trinket ${i - 1} shows`).toBeGreaterThan(w <= 360 ? 8 : 12);
    });
    const at = (await held(page))[2];
    await page.mouse.click(at.x, at.y);
    expect(await root(page)).toBe('racks-packed racks-open');
    expect((await look()).loom).toBeCloseTo(full.loom, 0);
    await page.context().close();
  });

  it('reorder and sell from there, with every mark on show, and close once the board is needed', async () => {
    const page = await phone(667, 375);
    await fill(page, 'shop', 5, 7, 9, 4);
    await page.evaluate(() => {
      const d = (window as any).__dttm, r = d.S.run;
      Object.assign(r.trinkets[1], { sticker: 'pawned' }); Object.assign(r.trinkets[2], { sticker: 'bound' });
      r.bossId = 'thief'; r.hour = 2; r.gold = 99; d.render();
    });
    const order = () => page.evaluate(() => (window as any).__dttm.S.run.trinkets.map((t: any) => t.uid));
    for (const look of ['racks-packed', 'racks-packed racks-open']) {
      if (look.includes('open')) await page.mouse.click(60, 14);
      expect(await root(page)).toBe(look);
      const marks = await page.evaluate(() => [...document.querySelectorAll('.trinket .stk-badge')].map((e) => { const b = e.getBoundingClientRect(); const at = (e as HTMLElement).closest('.trinket')!; return [b.width > 5, getComputedStyle(at).outlineStyle, b.left < at.getBoundingClientRect().left + 6]; }));
      expect(marks, look).toEqual([[true, 'solid', true], [true, 'solid', true]]);
      expect(await page.evaluate(() => { const e = document.querySelector('.trinket.disabled'); return e ? getComputedStyle(e).filter : ''; }), look).toContain('grayscale');
    }
    await page.click('[data-trinket="9000"]');
    await page.click('.tr-pop [data-act="move"][data-dir="1"]');
    expect((await order()).slice(0, 3)).toEqual([9001, 9000, 9002]);
    expect(await root(page)).toBe('racks-packed racks-open');
    if ((await shown(page)) !== '9000') await page.click('[data-trinket="9000"]');
    await page.click('.tr-pop [data-act="sell"]');
    expect(await order()).toHaveLength(11);
    expect(await root(page)).toBe('racks-packed racks-open');
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.ui.modal = 'help'; d.render(); });
    expect(await root(page)).not.toContain('racks-open');
    await page.context().close();
  });

  it('the keyboard and a controller open the very trinket they are on, in one press', async () => {
    const page = await phone(667, 375, `window.__pad = -1; navigator.getGamepads = () => window.__pad === -2 ? [] : [{ connected: true, id: 'test pad', index: 0, mapping: 'standard',
      buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: window.__pad === i, value: window.__pad === i ? 1 : 0 })), axes: [0, 0, 0, 0] }];`);
    await fill(page, 'shop', 5, 7, 9, 4);
    const focus = () => page.evaluate(() => (document.activeElement as HTMLElement).dataset.trinket ?? '');
    for (let i = 0; i < 60 && (await focus()) !== '9004'; i++) await page.keyboard.press('Tab');
    expect(await focus()).toBe('9004');
    await page.keyboard.press('Enter');
    expect([await root(page), await shown(page), await focus()]).toEqual(['racks-packed racks-open', '9004', '9004']);
    await page.keyboard.press('Escape'); await page.keyboard.press('Tab');
    expect([await root(page), await focus()]).toEqual(['racks-packed racks-open', '9005']);
    await page.keyboard.press('Escape');
    expect(await root(page)).toBe('racks-packed');

    const tap = async (b: number) => { for (const v of [b, -1]) { await page.evaluate((v) => { (window as any).__pad = v; }, v); await page.waitForTimeout(90); } };
    const at = () => page.evaluate(() => (document.querySelector('.pad-focus') as HTMLElement | null)?.dataset.trinket ?? '');
    await tap(0);
    for (let i = 0; i < 6 && !(await at()); i++) await tap(12);
    for (let i = 0; i < 14 && (await at()) !== '9000'; i++) await tap(14);
    expect(await at()).toBe('9000');
    await tap(15); await tap(15);
    expect(await at()).toBe('9002');
    await tap(0);
    expect([await root(page), await shown(page)]).toEqual(['racks-packed racks-open', '9002']);
    await tap(1);
    // Down from the last row of Spirits there is nothing: what is under the shade is out of reach.
    for (let i = 0; i < 5; i++) await tap(13);
    expect(await page.evaluate(() => !!document.querySelector('.pad-focus')?.closest('.topbar'))).toBe(true);
    await tap(1);
    expect(await root(page)).toBe('racks-packed');
    await page.context().close();
  });

  it('a Tally closes them, and a trinket that fires comes forward at full size, lit', async () => {
    const page = await phone(667, 375);
    await fill(page, 'play', 5, 11, 9, 4);
    await page.mouse.click(60, 14);
    expect(await root(page)).toBe('racks-packed racks-open');
    await page.evaluate(() => { const d = (window as any).__dttm, r = d.S.run; r.target = 1e9; r.bag.filter((t: any) => !t.spirit).slice(0, 9).forEach((t: any, i: number) => { r.grid[i] = t; }); r.hand = []; d.S.ui.speed = 1; d.render(); });
    await page.keyboard.press('Space'); // (the racks were opened by a click, so Space still Tallies)
    await page.waitForSelector('html.tallying .rail > .trinket.jiggle', { timeout: 60_000 });
    const got = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('.rail > .trinket.jiggle')!; el.style.animation = 'none';
      const rest = document.querySelector<HTMLElement>('.rail > .trinket:not(.jiggle)')!; rest.style.transition = 'none';
      const b = el.getBoundingClientRect(), on = [0.1, 0.5, 0.9].map((x) => el.contains(document.elementFromPoint(b.left + b.width * x, b.top + b.height / 2)));
      return { open: document.documentElement.classList.contains('racks-open'), wide: b.width > 26, on, lit: getComputedStyle(el).opacity + getComputedStyle(el).filter, rest: getComputedStyle(rest).filter };
    });
    expect(got).toEqual({ open: false, wide: true, on: [true, true, true], lit: '1none', rest: 'brightness(0.3)' });
    await page.context().close();
  });
});
