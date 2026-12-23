// Two things in a round that text once pushed out: the line names over the Loom on an upright phone, and the run's cloth
// under a Collector's long rule on small landscape screens.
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
});
