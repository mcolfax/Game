// Toasts: at most two at once, docked in the play screen's right column (never over the Loom, hand or Tally), and a queued
// tip whose screen has passed is dropped (and not counted as seen) instead of showing late.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-toasts'); });
afterAll(async () => { await srv?.close(); });

type D = { S: { run: Record<string, any>; profile: { hintsSeen: string[] } }; render: () => void; toast: (h: string, k?: string, ms?: number) => void; hint: (k: string, h: string, s: string) => void; hintQueue: unknown[] };

async function playPage(width: number, height: number) {
  const page = await marketPage(srv, { width, height });
  await page.addStyleTag({ content: '#toast-root { display: flex !important; }' });
  await page.evaluate(() => { const d = (window as unknown as { __dttm: D }).__dttm; d.S.run.phase = 'play'; d.render(); });
  await page.waitForSelector('.screen.play');
  return page;
}

describe('toasts', () => {
  for (const [w, h] of [[1440, 900], [1024, 640]]) {
    it(`show two at most, beside the controls, at ${w}x${h}`, async () => {
      const page = await playPage(w, h);
      await page.evaluate(() => { const d = (window as unknown as { __dttm: D }).__dttm; for (let i = 0; i < 5; i++) d.toast(`<b>Achievement ${i}</b><br><small>text</small>`, 'achievement', 60000); });
      const r = await page.evaluate(() => {
        const box = (s: string) => { const e = document.querySelector(s); const b = e?.getBoundingClientRect(); return b ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null; };
        const hit = (a: { l: number; t: number; r: number; b: number }, c: { l: number; t: number; r: number; b: number } | null) => !!c && a.l < c.r && a.r > c.l && a.t < c.b && a.b > c.t;
        const toasts = [...document.querySelectorAll('#toast-root .toast:not(.held)')].map((e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; });
        return { all: document.querySelectorAll('#toast-root .toast').length, n: toasts.length, over: toasts.map((t) => ['.loom', '.handbar', '.panel.left', '.settings', '.panel.right .side-btn'].filter((s) => hit(t, box(s)))) };
      });
      expect(r.n).toBeGreaterThanOrEqual(1);
      expect(r.n).toBeLessThanOrEqual(2);
      expect(r.all).toBeLessThanOrEqual(2);
      expect(r.over.flat()).toEqual([]);
      await page.context().close();
    });
  }

  it('drops a queued tip whose screen has passed, and lets it come again', async () => {
    const page = await playPage(1280, 800);
    const r = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: D }).__dttm;
      for (let i = 0; i < 20; i++) (document.querySelector('#toast-root .toast .x') as HTMLElement | null)?.click(); // the run's own toasts and tips
      d.S.profile.hintsSeen = [];
      d.hint('t-first', 'first tip', 'play');   // shows now
      d.hint('t-late', 'stale tip', 'play');    // queued behind it
      d.S.run.phase = 'gameover';               // the play screen is gone
      (document.querySelector('#toast-root .toast .x') as HTMLElement).click(); // the first tip goes: the queue moves on
      return { shown: [...document.querySelectorAll('#toast-root .toast')].map((e) => e.textContent), seen: [...d.S.profile.hintsSeen], queued: d.hintQueue.length };
    });
    expect(r.shown.join()).not.toContain('stale tip');
    expect(r.seen).toContain('t-first');
    expect(r.seen).not.toContain('t-late');
    expect(r.queued).toBe(0);
    await page.context().close();
  });
});
