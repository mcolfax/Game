// Diagnostics (src/ui/diag.ts) in a real browser: faults are recorded with context, an ordinary play-through
// records nothing, and a session that never closed is reported as an unclean exit on the next launch.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-diag'); });
afterAll(async () => { await srv?.close(); });

const records = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('dttm_diag_v1') ?? '[]') as { kind: string; msg: string; stack?: string; ctx: Record<string, unknown>; crumbs: string[] }[]);

describe('diagnostics', () => {
  it('records nothing during ordinary play', async () => {
    const page = await marketPage(srv);
    await page.waitForTimeout(3000);
    expect(await records(page)).toEqual([]);
  });

  it('records an uncaught error, a rejection and a console.error, with where the player was and what they did', async () => {
    const page = await marketPage(srv);
    await page.evaluate(() => {
      setTimeout(() => { throw new Error('boom from a timer'); });
      void Promise.reject(new Error('lost promise'));
      console.error('something odd', { a: 1 });
    });
    await page.waitForTimeout(300);
    const rs = await records(page);
    expect(rs.map((r) => r.kind).sort()).toEqual(['console', 'error', 'rejection']);
    const err = rs.find((r) => r.kind === 'error')!;
    expect(err.msg).toBe('boom from a timer');
    expect(err.stack).toContain('boom');
    expect(err.ctx).toMatchObject({ screen: 'game' });
    expect(err.crumbs.some((c) => c.includes('start'))).toBe(true);
  });

  it('records a frozen frame and a failed picture', async () => {
    const page = await marketPage(srv);
    await page.evaluate(() => {
      const t = performance.now(); while (performance.now() - t < 900) { /* freeze */ }
      const img = new Image(); img.src = 'missing-picture.webp'; document.body.append(img);
    });
    await page.waitForTimeout(500);
    const kinds = (await records(page)).map((r) => r.kind);
    expect(kinds).toContain('stall');
    expect(kinds).toContain('resource');
  });

  it('records a stuck picture while it is stuck, when it comes back, and on the next launch if it never does', async () => {
    // Stand in for a hung display: while held, frame callbacks are kept back, and timers run on.
    const page = await marketPage(srv, { init: `{
      const raf = window.requestAnimationFrame.bind(window); let kept = null;
      window.requestAnimationFrame = (f) => (kept ? kept.push(f) : raf((t) => (kept ? kept.push(f) : f(t))));
      window.__hold = () => { kept = []; }; window.__free = () => { const k = kept; kept = null; k.forEach((f) => raf(f)); };
    }` });
    await page.evaluate(() => (window as any).__hold());
    await page.waitForTimeout(7500);
    const stuck = (await records(page)) as unknown as { kind: string; msg: string; detail: any; ctx: any }[];
    expect(stuck.map((r) => r.kind)).toEqual(['freeze']);
    expect(stuck[0].detail.ms).toBeGreaterThanOrEqual(5000);
    expect(stuck[0].ctx).toMatchObject({ screen: 'game' });
    await page.mouse.click(3, 3);
    await page.waitForTimeout(200);
    const mark = await page.evaluate(() => localStorage.getItem('dttm_diag_session_v1')!);
    expect(JSON.parse(mark).stuck.input.taps).toBe(1);
    await page.evaluate(() => (window as any).__free());
    await page.waitForTimeout(500);
    const back = (await records(page)) as unknown as { kind: string; msg: string; detail: any }[];
    expect(back.map((r) => r.msg)).toEqual(['no new picture, though the game is still running', 'the picture came back']);
    expect(back[1].detail).toMatchObject({ input: { taps: 1 } });
    // Closed while stuck: the next launch says so.
    const page2 = await page.context().newPage();
    await page2.addInitScript((m) => { localStorage.setItem('dttm_diag_v1', '[]'); localStorage.setItem('dttm_diag_session_v1', m); }, mark);
    await page2.goto(`${srv.url}/?e2e`);
    await page2.waitForTimeout(500);
    const next = (await records(page2)) as unknown as { msg: string; detail: any }[];
    expect(next.find((r) => r.msg === 'previous session ended with its picture stuck')?.detail.stuck.input.taps).toBe(1);
    await page.context().close();
  });

  it('records a redraw storm as a flicker', async () => {
    const page = await marketPage(srv);
    await page.evaluate(() => { const d = (window as unknown as { __dttm: { render: () => void } }).__dttm; for (let i = 0; i < 60; i++) d.render(); });
    expect((await records(page)).map((r) => r.kind)).toContain('render-storm');
  });

  it('reports a session that never closed as an unclean exit next time', async () => {
    const page = await marketPage(srv);
    await page.waitForTimeout(300);
    const mark = await page.evaluate(() => localStorage.getItem('dttm_diag_session_v1'));
    expect(JSON.parse(mark!).clean).toBe(false);
    // A second launch with the same storage, as after a crash.
    const page2 = await page.context().newPage();
    await page2.addInitScript((m) => { if (!localStorage.getItem('dttm_diag_v1')) localStorage.setItem('dttm_diag_session_v1', m); }, mark!);
    await page2.goto(`${srv.url}/?e2e`);
    await page2.waitForTimeout(500);
    expect((await records(page2)).map((r) => r.kind)).toContain('unclean-exit');
  });
});
