// What text and held things once pushed out or covered: the line names over the Loom on an upright phone, the run's cloth
// under a Collector's long rule on small landscape screens, the Loom's bottom rows under the hand on short phones, and
// the names of packs beside their prices in the market.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';

let s: Served;
// With full hinting text is up to 1px a word wider, as on some devices (and GitHub's machines): what fits then fits everywhere.
beforeAll(async () => { s = await serve('dist-e2e-fit', process.env.PLAIN_TEXT ? [] : ['--font-render-hinting=full']); });
afterAll(async () => { await s?.close(); });

async function roundPage(width: number, height: number, phone: boolean, font = 'pixel'): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
  await page.addInitScript((font) => localStorage.setItem('dttm.settings', JSON.stringify({ music: false, muted: true, font })), font);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  if (phone) await (await page.waitForSelector('#turn-phone [data-turn="upright"]', { timeout: 4000 }).catch(() => null))?.click();
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  return page;
}

describe('a round fits', () => {
  for (const [w, h] of [[320, 640], [360, 640], [360, 740], [390, 844], [412, 700], [430, 932]]) {
    it(`every line name reads whole over the Loom on an upright phone (${w}x${h})`, async () => {
      const page = await roundPage(w, h, true);
      const bad = await page.evaluate(() => {
        const out: string[] = [];
        const loom = document.querySelector('.loom')!.getBoundingClientRect();
        const cells = [...document.querySelectorAll('.loom .cell')].map((c) => c.getBoundingClientRect());
        const marks = [...document.querySelectorAll<HTMLElement>('.loom .marker')];
        for (const m of marks) m.querySelector('.mt')!.textContent = 'Thread'; // the longest name
        const boxes = marks.map((m) => {
          const r = document.createRange();
          r.selectNodeContents(m.querySelector('.mt')!);
          return { id: m.dataset.line, b: r.getBoundingClientRect() };
        });
        for (const { id, b } of boxes) {
          if (b.left < loom.left + 4 || b.right > loom.right - 4 || b.top < loom.top + 3) out.push(`${id} is on the frame`);
          if (cells.some((c) => c.left < b.right - 1 && c.right > b.left + 1 && c.top < b.bottom - 3 && c.bottom > b.top)) out.push(`${id} is under a cell`);
          for (const o of boxes) if (o.id !== id && o.b.left < b.right && o.b.right > b.left && o.b.top < b.bottom && o.b.bottom > b.top) out.push(`${id} touches ${o.id}`);
        }
        return boxes.length === 8 ? out : [`${boxes.length} names`];
      });
      expect(bad).toEqual([]);
      await page.context().close();
    });
  }

  for (const [w, h] of [[1280, 720], [1280, 800], [1366, 768], [1440, 900], [1920, 1080]]) {
    it(`the cloth shows a band under every Collector's rule, and the rule is whole (${w}x${h})`, async () => {
      const page = await roundPage(w, h, false);
      const bad = await page.evaluate(async () => {
        const d = (window as unknown as { __dttm: { S: { run: Record<string, unknown> }; render: () => void; BOSS_BY_ID: Record<string, unknown> } }).__dttm;
        const r = d.S.run;
        const suits = ['coin', 'moon', 'knot'];
        Object.assign(r, { night: 5, hour: 0, target: 37800, cloth: Array.from({ length: 12 }, (_, i) => ({ n: Math.floor(i / 3) + 1, h: i % 3, p: 'chain', s: suits[i % 3] })) });
        const out: string[] = [];
        for (const id of Object.keys(d.BOSS_BY_ID)) {
          r.bossId = id;
          d.render();
          await document.querySelector<HTMLImageElement>('.cl-foot img')!.decode();
          await new Promise((f) => requestAnimationFrame(f));
          const panel = document.querySelector('.panel.right')!;
          const hang = document.querySelector('.cl-foot .cl-hang')!.getBoundingClientRect();
          if (hang.height < 14) out.push(`${id}: cloth ${Math.round(hang.height)}px`);
          if (panel.scrollHeight > panel.clientHeight + 1) out.push(`${id}: panel overflows`);
        }
        return out;
      });
      expect(bad).toEqual([]);
      await page.context().close();
    });
  }

  // A tile is rounded to whole art pixels, so it can be bigger than the cell size it came from.
  it('every Loom tile sits inside its cell, evenly, at every stage size', async () => {
    const page = await roundPage(1280, 800, false);
    const bad: string[] = [];
    for (const [w, h] of [[1280, 720], [1280, 800], [1366, 768], [1440, 900], [1920, 1080], [1024, 768], [1100, 830], [844, 390], [768, 1024], [390, 844], [407, 880], [412, 915], [430, 932], [360, 640]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate((phone) => {
        const d = (window as any).__dttm, r = d.S.run;
        d.S.ui.portrait = phone; // (upright play)
        for (let i = 0; i < 9; i++) r.grid[i] = { ...r.bag[i], spirit: undefined };
        d.render();
      }, w < h);
      await page.waitForTimeout(300);
      bad.push(...await page.evaluate((at) => {
        const out: string[] = [], u = document.querySelector<HTMLElement>('.cell .tile')!.offsetWidth / 28;
        if (!Number.isInteger(u)) out.push(`${at}: an art pixel is ${u}px`);
        if (at === '1440x900' && document.querySelector<HTMLElement>('.loom')!.offsetHeight !== 532) out.push(`${at}: the approved Loom changed`);
        document.querySelectorAll('.cell').forEach((cell, i) => {
          const c = cell.getBoundingClientRect(), t = cell.querySelector('.tile')!.getBoundingClientRect();
          const l = t.left - c.left, r = c.right - t.right, a = t.top - c.top, b = c.bottom - t.bottom;
          if (Math.min(l, r, a, b) < 0.3 || Math.abs(l - r) > 0.6 || Math.abs(a - b) > 0.6) out.push(`${at} cell ${i}: ${[l, r, a, b].map((n) => n.toFixed(1))}`);
        });
        return out;
      }, `${w}x${h}`));
    }
    expect(bad).toEqual([]);
    await page.context().close();
  });

  // Kindling adds 2 Burns: the longer row of marks once pushed the Purse and Tithe behind the Fortunes.
  for (const [w, h] of [[390, 844], [360, 740], [844, 390]] as const) {
    it(`the Purse and Tithe stay clear of the Fortunes with up to 6 Tallies and Burns (${w}x${h})`, async () => {
      const page = await roundPage(w, h, true);
      const bad = await page.evaluate(async () => {
        const d = (window as any).__dttm, r = d.S.run, out: string[] = [];
        r.fortunes = d.FORTUNES.slice(0, 2).map((f: any) => f.id);
        for (let t = 1; t <= 6; t++) for (let b = 0; b <= 6; b++) for (const gold of [12, 999]) {
          Object.assign(r, { talliesLeft: t, talliesMax: t, burnsLeft: b, burnsMax: b, gold, night: 8 });
          d.render();
          await new Promise((f) => requestAnimationFrame(f));
          const what = `${t} Tallies, ${b} Burns, $${gold}`;
          const tray = document.querySelector('.panel.left .fortune-tray')!.getBoundingClientRect();
          const cells = [...document.querySelectorAll<HTMLElement>('.panel.left .counters > div:not(.money-row), .panel.left .money-row > div')];
          if (cells.length !== 4) out.push(`${what}: ${cells.length} counters`);
          for (const c of cells) {
            const range = document.createRange();
            range.selectNodeContents(c);
            const own = c.getBoundingClientRect(), text = range.getBoundingClientRect(), name = c.querySelector('label')!.textContent;
            if (text.right > own.right + 1) out.push(`${what}: ${name} leaves its box`);
            if (text.right > tray.left && text.left < tray.right && text.bottom > tray.top + 1 && text.top < tray.bottom) out.push(`${what}: ${name} is behind the Fortunes`);
          }
          const marks = [...document.querySelectorAll<HTMLElement>('.panel.left .pip-row')].map((e) => [...e.children].filter((p) => p.getClientRects().length).length);
          if (!marks[0] || (b && !marks[1])) out.push(`${what}: no mark`);
        }
        return out;
      });
      expect(bad).toEqual([]);
      await page.context().close();
    });
  }

  // Upright phones: the hand is pinned to the bottom and must not cover the Loom, with both racks full too.
  for (const [w, h] of [[390, 844], [412, 915], [430, 932]] as const) {
    it(`the whole Loom shows above the hand without scrolling (${w}x${h})`, async () => {
      const page = await roundPage(w, h, true);
      const bad = await page.evaluate(async () => {
        const d = (window as any).__dttm, r = d.S.run, out: string[] = [];
        const look = async (what: string) => {
          d.render();
          await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
          const over = document.querySelector('.loom')!.getBoundingClientRect().bottom - document.querySelector('.handbar')!.getBoundingClientRect().top;
          if (scrollY) out.push(`${what}: scrolled`);
          if (over > 0.5) out.push(`${what}: ${Math.round(over)}px covered`);
          for (const e of document.querySelectorAll<HTMLElement>('.panel.left .skip-btn, .handbar .btn')) if (e.getBoundingClientRect().height < 39.9) out.push(`${what}: "${e.textContent!.trim()}" is ${e.getBoundingClientRect().height}px high`);
          for (const e of document.querySelectorAll<HTMLElement>('.panel.left *')) if (e.offsetWidth && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()) && parseFloat(getComputedStyle(e).fontSize) < 13) out.push(`${what}: "${e.textContent}" is under 13px`);
        };
        for (const full of [false, true]) {
          if (full) {
            r.mods.spiritSlots = 2;
            // Two Eclipse trinkets bring two more pegs, which puts the rail on a row of its own.
            r.trinkets = ['coin_purse', 'coin_purse'].map((id, i) => ({ uid: 900 + i, id, n: 0, edition: 'eclipse' }));
            for (const id of Object.keys(d.SPIRIT_BY_ID).slice(0, 7)) r.bag.push(d.makeSpiritTile(r, id));
          }
          Object.assign(r, { night: 2, hour: 0, target: 37800, roundFresh: false });
          await look(`Skip${full ? ', full racks' : ''}`);
          if (!document.querySelector('.panel.left .skip-btn')) out.push('no Skip');
          if (full && document.querySelectorAll('.rail > *').length < 7) out.push('the trinket rail is not full');
          { // the tallest the panel gets: a score preview under the Skip
            d.S.ui.preview = true;
            for (let i = 0; i < 3; i++) r.grid[i] = { ...r.bag[i], suit: 'moon', rank: 9, spirit: undefined };
            await look(`Skip and a score preview${full ? ', full racks' : ''}`);
            if (!document.querySelector('.panel.left .cm-total .need')) out.push('no score preview');
            d.S.ui.preview = false; r.grid.fill(null);
          }
          r.hour = 2;
          for (const id of Object.keys(d.BOSS_BY_ID)) { r.bossId = id; await look(`${id}${full ? ', full racks' : ''}`); }
        }
        return out;
      });
      expect(bad).toEqual([]);
      await page.context().close();
    });
  }

  // Phones shorter than 844px (short-phone.css) hold everything a run can put over the Loom at once.
  for (const [w, h, font] of [[360, 640, 'pixel'], [360, 640, 'plain'], [375, 667, 'pixel'], [390, 664, 'pixel'], [412, 732, 'pixel'], [412, 732, 'plain'], [412, 700, 'pixel'], [360, 740, 'pixel'], [412, 800, 'pixel'], [390, 843, 'pixel'], [320, 640, 'pixel'], [320, 568, 'pixel'], [320, 568, 'plain'], [360, 568, 'pixel'], [375, 553, 'pixel'], [375, 553, 'plain']] as const) {
    it.concurrent(`a short phone shows the whole round, whatever is held (${w}x${h}, ${font})`, async () => {
      const page = await roundPage(w, h, true, font);
      await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' });
      const bad = await page.evaluate(async (w) => {
        const d = (window as any).__dttm, r = d.S.run, bag = r.bag.slice(), spiritIds = Object.keys(d.SPIRIT_BY_ID), out = new Set<string>();
        const all = (q: string) => [...document.querySelectorAll<HTMLElement>(q)].filter((e) => e.offsetWidth);
        const box = (q: string) => document.querySelector(q)!.getBoundingClientRect();
        const hit = (a: DOMRect, b: DOMRect) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
        const look = async (what: string, held: number) => {
          d.render();
          await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
          const over = box('.loom').bottom - box('.handbar').top;
          if (over > 0.5) out.add(`${what}: ${Math.round(over)}px of the Loom covered`);
          if (scrollY || document.documentElement.scrollWidth > w || innerWidth > w) out.add(`${what}: the page is wider than the phone, or scrolled`);
          // Nothing on the round card covers anything else, or leaves its own box.
          const parts = all('.panel.left > :not(.counters), .panel.left .counters > div:not(.money-row), .panel.left .money-row > div');
          parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { if (hit(a.getBoundingClientRect(), b.getBoundingClientRect())) out.add(`${what}: ${a.className} is over ${b.className}`); }));
          for (const e of all('.panel.left *')) {
            if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
            const range = document.createRange(), own = e.closest('.panel.left > *')!.getBoundingClientRect();
            range.selectNodeContents(e);
            const t = range.getBoundingClientRect(), cut = getComputedStyle(e).textOverflow === 'ellipsis';
            if (!cut && (t.left < own.left - 1 || t.right > own.right + 1)) out.add(`${what}: "${e.textContent}" leaves its box`);
            if (parseFloat(getComputedStyle(e).fontSize) < 12.9) out.add(`${what}: "${e.textContent}" is under 13px`);
          }
          for (const e of all('.panel.left .skip-btn, .wg-slip, .handbar .btn, .panel.left .fortune:not(.empty)')) if (e.getBoundingClientRect().height < 39.9) out.add(`${what}: ${e.className} is ${e.getBoundingClientRect().height}px high`);
          // Every held trinket and the Spirits button are on screen, and a trinket answers a finger over 40px of height.
          const trinkets = all('.rail > .trinket:not(.empty)');
          if (trinkets.length !== held || all('.sp-btn').length !== (r.bag.length > bag.length ? 1 : 0)) out.add(`${what}: a held piece is missing`);
          for (const e of [...trinkets, ...all('.sp-btn')]) {
            const b = e.getBoundingClientRect();
            // (a packed rack's trinkets overlap: the left edge of each shows, and any tap opens the racks: rack.e2e.ts)
            const packed = e.matches('.trinket') && document.documentElement.classList.contains('racks-packed');
            if (b.left < 0 || b.right > w || b.top < 0 || !e.contains(document.elementFromPoint(b.left + (packed ? 6 : b.width / 2), b.top + b.height / 2))) out.add(`${what}: ${e.className} cannot be tapped`);
          }
          for (const e of trinkets) {
            const b = e.getBoundingClientRect();
            let n = 0;
            for (let y = Math.ceil(b.top) - 12; y < b.bottom + 12; y++) if (e.contains(document.elementFromPoint(b.left + b.width / 2, y))) n++;
            if (!document.documentElement.classList.contains('racks-packed') && n < 39) out.add(`${what}: a trinket answers over ${n}px`);
          }
        };
        const wager = (id: string) => ({ id, night: 2, hour: 0, state: 'taken', need: 37800, base: 37800, pay: 6, lv: 1,
          ...(id === 'callYourShot' ? { marked: true } : {}), ...(id === 'spiritsDue' ? { item: spiritIds[0], tile: r.bag.find((t: any) => t.spirit)?.id } : {}) });
        for (const [held, slots, sp] of [[0, 5, 0], [5, 5, 5], [5, 7, 7], [12, 14, 10]]) {
          r.bag = bag.slice(); r.mods.spiritSlots = Math.max(0, sp - 5);
          for (const id of spiritIds.slice(0, sp)) r.bag.push(d.makeSpiritTile(r, id));
          const eclipse = slots - 5; // each brings a slot of its own
          r.trinkets = Array.from({ length: held }, (_, i) => ({ uid: 900 + i, id: 'coin_purse', n: 0, edition: i < eclipse ? 'eclipse' : 'base' }));
          for (const preview of [false, true]) {
            d.S.ui.preview = preview; r.grid.fill(null);
            if (preview) for (let i = 0; i < 3; i++) r.grid[i] = { ...bag[i], suit: 'moon', rank: 9, spirit: undefined };
            // An empty tray, a full one, and one with extra slots beside a long debt.
            for (const [fortunes, extra, gold, score, target] of [[0, 0, 4, 0, 800], [2, 0, 123, 12480, 37800], [4, 2, 123, 1234567, 3780000]]) {
              r.mods.fortuneSlots = extra; r.fortunes = d.FORTUNES.slice(0, fortunes).map((f: any) => f.id);
              Object.assign(r, { night: 2, hour: 0, gold, score, target, roundFresh: false });
              const what = `${held} trinkets, ${sp} Spirits, ${fortunes} Fortunes${preview ? ', previews' : ''}`;
              r.wager = { cur: null, tithe: {} };
              await look(`${what}, Skip`, held);
              if (!all('.panel.left .skip-btn').length) out.add('no Skip');
              if (preview && !all('#ledgerGain').some((e) => /^\+\d/.test(e.textContent!) && !hit(e.getBoundingClientRect(), box('.ledger .pscale')) && !hit(e.getBoundingClientRect(), box('#score')))) out.add(`${what}: no clear score preview`);
              for (const id of ['coldHands', 'callYourShot', ...(sp ? ['spiritsDue'] : [])]) {
                r.wager.cur = wager(id);
                await look(`${what}, ${id}`, held);
                if (!all('.panel.left .wg-slip').length) out.add('no wager slip');
              }
              r.wager.cur = null;
              if (fortunes === 2 && (!held || slots === 7)) { r.hour = 2; for (const id of Object.keys(d.BOSS_BY_ID)) { r.bossId = id; await look(`${what}, ${id}`, held); }
                r.wager.cur = { ...wager('lastCall'), hour: 2, stake: 6 }; r.bossId = 'carousel';
                await look(`${what}, carousel and Last Call`, held);
                const tag = r.skipTag;
                r.wager.cur = null; r.skipTag = null; r.reckoning = true; r.hour = 1;
                await look(`${what}, the Reckoning`, held);
                r.reckoning = false; r.skipTag = tag;
              }
            }
          }
        }
        return [...out].slice(0, 25);
      }, w);
      expect(bad).toEqual([]);
      await page.context().close();
    });
  }

  // Hands wider than an upright phone (ui/hand-fan.ts), up to the most the rules allow.
  it('the largest hand is 26 tiles, 13 before anything is placed', async () => {
    const page = await roundPage(412, 732, true);
    const got = await page.evaluate(() => {
      const d = (window as any).__dttm, r = d.S.run;
      // The Ashless challenge and both Pocket charters (+3), the Blank Domino, a level 3 Street Juggler, the Juggler's round.
      r.mods.handSize = 3; r.trinkets = [{ uid: 900, id: 'blank_domino', n: 0, edition: 'base' }];
      Object.assign(r, { hour: 2, bossId: 'juggler', target: 1e9 });
      const plain = r.bag.filter((t: any) => !t.spirit), spare = (i: number) => ({ ...plain[i % plain.length], id: 7000 + i, seal: 'indigo' });
      const [juggler, porter, runner] = ['juggler', 'night_porter', 'rickshaw_runner'].map((id) => ({ ...d.makeSpiritTile(r, id, 'base', 3), seal: 'indigo' }));
      const first = [porter, runner, ...Array.from({ length: 11 }, (_, i) => spare(i))];
      r.drawPile = Array.from({ length: 40 }, (_, i) => spare(20 + i));
      r.bag = [juggler, ...first, ...r.drawPile]; r.hand = first; r.grid.fill(null); r.bonusHand = 0;
      d.S.ui.preview = true; // (so the full Loom waits for the Tally button)
      d.render();
      const hint = () => Number(/Hand \d+\/(\d+)/.exec(document.querySelector('.hand-hint')!.textContent!)![1]);
      const sizes = [hint()];
      for (let tries = 0; r.grid.includes(null) && tries < 20; tries++) {
        const n = r.grid.indexOf(null);
        document.querySelector<HTMLElement>('.hand .tile')!.click();
        document.querySelector<HTMLElement>(`.cell[data-i="${n}"]`)!.click();
        d.S.ui.selected = []; d.render();
        if (r.grid[n]) sizes.push(hint());
      }
      return { sizes, held: r.hand.length, shown: document.querySelectorAll('.hand > .tile').length };
    });
    expect(got.sizes[0]).toBe(13);
    expect(got.sizes[9]).toBe(26);
    expect(got.shown).toBe(got.held);
    await page.context().close();
  });

  it.concurrent.each([[320, 568], [375, 553], [360, 640]] as const)('once a Tally has its total, nothing is left over the round card (%ix%i)', async (w, h) => {
    const page = await roundPage(w, h, true);
    await page.evaluate(() => {
      const d = (window as any).__dttm, r = d.S.run, plain = r.bag.filter((t: any) => !t.spirit);
      r.target = 37800; r.grid = r.grid.map((_: unknown, i: number) => (i % 2 ? null : { ...plain[i] })); d.render();
    });
    await page.click('[data-act="tally"]');
    await page.waitForSelector('.count .ct-total:not([hidden])', { timeout: 20_000 });
    expect(await page.evaluate(() => {
      const card = document.querySelector('.panel.left')!.getBoundingClientRect();
      return [...document.querySelectorAll<HTMLElement>('.count > :not(.ct-total)')].filter((e) => { const b = e.getBoundingClientRect(); return b.height && b.top < card.bottom - 1 && getComputedStyle(e).opacity !== '0'; }).map((e) => e.className);
    })).toEqual([]);
    await page.context().close();
  });

  for (const [w, h] of [[320, 568], [320, 640], [360, 640], [390, 844], [412, 732], [412, 915], [430, 932]] as const) {
    it.concurrent(`every tile of any hand shows, reads and answers its own tap (${w}x${h})`, async () => {
      const page = await roundPage(w, h, true);
      await page.mouse.move(1, 1); // (off the hand: a phone has no pointer to leave a tile raised)
      await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' });
      const deal = (n: number) => page.evaluate(async (n) => {
        const d = (window as any).__dttm, r = d.S.run, plain = r.bag.filter((t: any) => !t.spirit);
        r.hand = Array.from({ length: n }, (_, i) => ({ ...plain[(i * 5) % 27], id: 5000 + i, enh: ['none', 'gilded', 'glass', 'ember', 'iron'][i % 5] }));
        d.S.ui.selected = []; d.render();
        await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
        const hand = document.querySelector('.hand')!, box = (q: string) => document.querySelector(q)!.getBoundingClientRect();
        const top = hand.getBoundingClientRect().top;
        return {
          cls: hand.className, bar: box('.handbar').height, over: box('.loom').bottom - box('.handbar').top, page: document.documentElement.scrollWidth,
          tiles: [...hand.querySelectorAll<HTMLElement>('.tile')].map((e) => {
            const b = e.getBoundingClientRect();
            const mine = (x: number, y: number) => e.contains(document.elementFromPoint(x, y));
            // The part of it a finger can hit.
            let cols = 0, rows = 0;
            for (let x = Math.ceil(b.left); x < b.right; x++) if (mine(x, b.top + 15)) cols++;
            for (let y = Math.ceil(b.top); y < b.bottom; y++) if (mine(b.left + 9, y)) rows++;
            const u = b.width / 28, corner = e.querySelector('.corner');
            // Its number (x 3-7, y 3-9), and its suit: the corner's mark, or enough of the big one (past the coin's square hole).
            const number = mine(b.left + 3 * u, b.top + 3 * u) && mine(b.left + 8 * u - 1, b.top + 10 * u - 1);
            const suit = corner ? mine(b.left + 7 * u - 1, b.top + 15 * u - 1) : mine(b.left + 17 * u - 1, b.top + 15 * u);
            return { id: Number(e.dataset.id), l: b.left, r: b.right, t: b.top - top, cols, rows, number, suit, u };
          }),
        };
      }, n);
      const five = await deal(5);
      expect(five.cls).toBe('hand');
      for (let n = 1; n <= 26; n++) {
        const m = await deal(n), what = `${n} tiles`;
        expect(m.tiles, what).toHaveLength(n);
        expect(m.page, `${what}: the page's width`).toBe(w);
        expect(m.bar, `${what}: the hand's height`).toBeCloseTo(five.bar, 0);
        expect(m.over, `${what}: over the Loom`).toBeLessThanOrEqual(five.over + 0.5);
        // Side by side, exactly as before, for as long as they fit.
        const gap = w < 360 && h < 844 ? 2 : 5, fits = n * 56 + (n - 1) * gap <= w - 8;
        expect(m.cls === 'hand', `${what}: ${m.cls}`).toBe(fits);
        if (fits) m.tiles.slice(1).forEach((t, i) => expect(t.l - m.tiles[i].r, what).toBeCloseTo(gap, 1));
        const bad = m.tiles.filter((t) => t.l < 0 || t.r > w || t.u !== 2 || !t.number || !t.suit || t.cols < 20 || t.rows < 29);
        expect(bad, what).toEqual([]);
      }
      // A finger on each tile picks that tile, whichever others are up.
      for (const n of [w < 360 ? 6 : 8, 13, 26]) {
        const { tiles } = await deal(n);
        for (const t of tiles) {
          const at = await page.evaluate((id) => { const b = document.querySelector(`[data-hand-tile="${id}"]`)!.getBoundingClientRect(); return { x: b.left + 10, y: b.top + 15 }; }, t.id);
          await page.touchscreen.tap(at.x, at.y);
          expect(await page.evaluate(() => (window as any).__dttm.S.ui.selected.at(-1)), `${n} tiles`).toBe(t.id);
        }
        expect(await page.evaluate(() => document.querySelectorAll('.hand .tile.sel').length)).toBe(n);
      }
      await page.context().close();
    });
  }

  it('a crowded hand still drags to the Loom, burns, hides its suits and lights up in a Tally', async () => {
    const page = await roundPage(360, 640, true);
    const deal = (n: number, boss = '') => page.evaluate(([n, boss]) => {
      const d = (window as any).__dttm, r = d.S.run, plain = r.bag.filter((t: any) => !t.spirit);
      Object.assign(r, { hour: boss ? 2 : 0, bossId: boss || r.bossId, target: 1e9, burnsLeft: 3 }); r.mods.handSize = (n as number) - 5; r.grid.fill(null);
      r.hand = Array.from({ length: n as number }, (_, i) => ({ ...plain[i], id: 5000 + i, enh: i === 2 ? 'iron' : 'none' }));
      d.S.ui.selected = []; d.render();
    }, [n, boss] as const);
    const cdp = await page.context().newCDPSession(page);
    for (const n of [9, 18]) {
      await deal(n);
      await page.waitForTimeout(1400);
      const id = 5000 + n - 3;
      const [from, to] = await page.evaluate((id) => [`[data-hand-tile="${id}"]`, '.cell[data-i="4"]'].map((q) => { const b = document.querySelector(q)!.getBoundingClientRect(); return { x: b.left + 9, y: b.top + 15, h: b.height }; }), id);
      const touch = (type: string, x?: number, y?: number) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: x === undefined ? [] : [{ x, y: y! }] });
      await touch('touchStart', from.x, from.y);
      // At a finger's pace: after a drag that takes no time at all Chromium sees a flick, and gives the next tap no click.
      for (let i = 1; i <= 8; i++) { await page.waitForTimeout(25); await touch('touchMove', from.x + ((to.x + 15 - from.x) * i) / 8, from.y + ((to.y + 35 - from.y) * i) / 8); }
      await page.waitForTimeout(80);
      const ghost = await page.evaluate(() => { const g = document.querySelector<HTMLElement>('body > .drag-ghost')!, c = g.querySelector('.corner'); return { h: g.offsetHeight, w: g.offsetWidth, clip: getComputedStyle(g).clipPath, corner: !!c && getComputedStyle(c).position === 'absolute' }; });
      expect(ghost, 'the tile in the air is a whole, plain one').toEqual({ h: 60, w: 56, clip: 'none', corner: false });
      await touch('touchEnd');
      expect(await page.evaluate(() => (window as any).__dttm.S.run.grid[4]?.id), `${n} tiles`).toBe(id);
      await page.waitForTimeout(300); // (for 50 ms after a drop the game drops clicks, so letting go presses nothing; a finger takes longer)
      // Burn two: they go, and the hand is drawn up again.
      await page.evaluate(() => { const d = (window as any).__dttm; d.S.ui.selected = [5000, 5001]; d.render(); });
      await page.tap('[data-act="burn"]');
      expect(await page.evaluate(() => [5000, 5001].some((id) => (window as any).__dttm.S.run.hand.some((t: any) => t.id === id)))).toBe(false);
      await page.waitForTimeout(2500);
      expect(await page.evaluate(() => [...document.querySelectorAll('.hand > .tile')].filter((e) => { const b = e.getBoundingClientRect(); return b.left < 0 || b.right > innerWidth; }).length)).toBe(0);
    }
    // The Eclipse hides the suits: the corners give the numbers only.
    await deal(13, 'eclipse');
    const veiled = await page.evaluate(() => [...document.querySelectorAll('.hand .corner')].map((c) => c.className));
    expect(veiled).toHaveLength(13);
    expect(veiled.filter((c) => !/^corner pxc-veiled-\d-t$/.test(c))).toEqual([]);
    // In a Tally the waiting tiles darken but stay solid, and the iron one comes forward.
    await deal(13);
    const lit = await page.evaluate(() => {
      const root = document.documentElement, [a, b] = ['5002', '5003'].map((id) => document.querySelector<HTMLElement>(`[data-hand-tile="${id}"]`)!);
      for (const e of [a, b]) { e.style.transition = 'none'; e.style.animation = 'none'; }
      root.classList.add('tallying'); a.classList.add('ping');
      const at = a.getBoundingClientRect(), out = [a, b].map((e) => getComputedStyle(e).opacity + getComputedStyle(e).filter).concat(String(a.contains(document.elementFromPoint(at.right - 4, at.top + 20))));
      root.classList.remove('tallying');
      return out;
    });
    expect(lit).toEqual(['1none', '1brightness(0.3)', 'true']);
    await page.context().close();
  });
});

describe('the market fits', () => {
  for (const [w, h] of [[1024, 768], [1280, 720], [1280, 800], [1366, 768], [1440, 900], [1920, 1080]]) {
    it(`no pack's price covers its name or its picks (${w}x${h})`, async () => {
      const page = await roundPage(w, h, false);
      const bad = await page.evaluate(async () => {
        const d = (window as unknown as { __dttm: { S: { run: Record<string, unknown> }; render: () => void } }).__dttm;
        const r = d.S.run;
        const out: string[] = [];
        r.phase = 'shop';
        for (const n of [3, 4, 5]) for (const big of [false, true]) for (const cost of [6, 12]) {
          r.shop = ['fortune', 'star', 'tile', 'spirit', 'fortune'].slice(5 - n).map((packKind) => ({ kind: 'pack', packKind, big, cost, sold: false }));
          d.render();
          await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
          const slots = [...document.querySelectorAll('.mkt-packs.rows .ware-slot')];
          if (slots.length !== n) out.push(`${slots.length} rows for ${n} packs`);
          for (const s of slots) {
            const p = s.querySelector('.price-tag')!.getBoundingClientRect();
            for (const line of ['.ware-name', '.ware-kind']) {
              const range = document.createRange();
              range.selectNodeContents(s.querySelector(line)!);
              const t = range.getBoundingClientRect();
              // The box of a line is taller than its letters: three pixels of it may pass under the price's edge.
              if (p.left < t.right + 3 && p.right > t.left && p.top < t.bottom - 3 && p.bottom > t.top + 3) out.push(`${n} packs, $${cost}: price on "${range.toString()}"`);
            }
          }
        }
        return out;
      });
      expect(bad).toEqual([]);
      await page.context().close();
    });
  }
});
