// Text that was once pushed out or covered: the line names over the Loom on an upright phone, the run's cloth under a
// Collector's long rule on small landscape screens, and the names of packs beside their prices in the market.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-fit'); });
afterAll(async () => { await s?.close(); });

async function roundPage(width: number, height: number, phone: boolean): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width, height }, hasTouch: phone, isMobile: phone });
  const page = await ctx.newPage();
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
  for (const [w, h] of [[360, 740], [390, 844], [430, 932]]) {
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

  // Upright phones: the hand is pinned to the bottom and must not cover the Loom. `racks`: also with both racks full.
  for (const [w, h, racks] of [[390, 844, true], [412, 915, true], [430, 932, true], [360, 740, false], [390, 664, false], [360, 640, false]] as const) {
    it(`the whole Loom shows above the hand without scrolling (${w}x${h})`, async () => {
      const page = await roundPage(w, h, true);
      const bad = await page.evaluate(async (racks) => {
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
        for (const full of racks ? [false, true] : [false]) {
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
          if (racks) { // the tallest the panel gets: a score preview under the Skip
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
      }, racks);
      expect(bad).toEqual([]);
      await page.context().close();
    });
  }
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
