// What a Tally shows long enough to read: a trinket's card, and the total, which lands in the debt box as the new score and rests there
// before the scale tips. The backdrop dims with the panels meanwhile.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-read'); });
afterAll(async () => { await srv?.close(); });

it.each([[1280, 716], [390, 844]])('holds the trinket card and lands the total in the score at %ix%i', async (width, height) => {
  const page = await marketPage(srv, { width, height });
  await page.evaluate(() => {
    const d = (window as any).__dttm, r = d.S.run;
    r.phase = 'play'; r.target = 1e6; r.score = 1234; d.S.ui.speed = 1; d.S.ui.fx = 'full';
    r.trinkets = [{ id: 'knotted_rope', uid: 901, n: 0, edition: 'base' }];
    d.render();
  });
  for (let k = 0; k < 9; k++) { await page.click('[data-act="hand"]'); await page.click('[data-act="cell"]:not(.filled)'); }
  await page.evaluate(() => {
    const w = window as any, d = w.__dttm;
    // One pattern (a row of nines) with one Knot in it, so the rope fires.
    const T = [['coin', 9], ['moon', 9], ['knot', 9], ['moon', 1], ['coin', 4], ['moon', 6], ['coin', 2], ['moon', 7], ['coin', 5]];
    d.S.run.grid.forEach((t: any, i: number) => { t.suit = T[i][0]; t.rank = T[i][1]; delete t.spirit; });
    d.render();
    w.__seen = { card: 0, landed: 0, rolling: 0, uneven: 0, off: 1e9, size: 0, backdrop: 1 };
    let last = performance.now();
    const look = () => {
      const now = performance.now(), dt = now - last; last = now;
      const card = document.querySelector<HTMLElement>('.ct-trinket'), total = document.querySelector<HTMLElement>('.ct-total');
      if (card && !card.hidden) w.__seen.card += dt;
      if (total && !total.hidden) {
        // Every figure and comma of the total shares one line, rolling or settled (within a pixel at any scale).
        const tops = [...total.children].map((c) => c.getBoundingClientRect()).map((r) => r.top + r.height / 2);
        w.__seen.uneven = Math.max(w.__seen.uneven, Math.max(...tops) - Math.min(...tops));
        if (total.querySelector('.reel')) w.__seen.rolling++;
        // Where its figures are against the score's own: their right edges on a wide window, their left ones on a phone.
        const score = document.querySelector<HTMLElement>('#score')!, text = (e: Element) => { const g = document.createRange(); g.selectNodeContents(e); return g.getBoundingClientRect(); };
        const a = text(total), b = text(score), right = getComputedStyle(score).textAlign === 'right';
        w.__seen.off = Math.hypot(right ? a.right - b.right : a.left - b.left, a.top + a.height / 2 - b.top - b.height / 2);
        w.__seen.size = a.height / b.height;
      }
      if (document.documentElement.classList.contains('tallying')) {
        if (!total && document.querySelector('#score')!.textContent !== '1,234') w.__seen.landed += dt;
        w.__seen.backdrop = Math.min(w.__seen.backdrop, ...[...document.querySelectorAll('.street, .loom-bg')].map((e) => Number(getComputedStyle(e).opacity)));
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await page.click('[data-act="tally"]');
  await page.waitForFunction(() => document.documentElement.classList.contains('tallying'));
  await page.waitForFunction(() => !(window as any).__dttm.S.ui.animating, undefined, { timeout: 60_000 });
  const seen = await page.evaluate(() => (window as any).__seen);
  expect(seen.card).toBeGreaterThan(900);
  expect(seen.landed).toBeGreaterThan(400);
  // The last frame drawn before it lands is at most one pose short of the score.
  expect(seen.off).toBeLessThan(120);
  expect(seen.size).toBeLessThan(1.8);
  expect(seen.backdrop).toBeCloseTo(0.25);
  expect(seen.rolling).toBeGreaterThan(0);
  expect(seen.uneven).toBeLessThan(3);
  await page.context().close();
});
