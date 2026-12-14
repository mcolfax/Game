// The Carousel in the real game: at the Tally the outer tiles ride one step clockwise on the page as well as in the run,
// so the cells the Tally's effects light are the cells the tiles now sit in; the ↻ mark shows on the Loom all round.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { serve, marketPage, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-carousel'); }, 180_000);
afterAll(async () => { await s?.close(); });

for (const [w, h, name] of [[1280, 800, 'laptop'], [390, 844, 'phone portrait']] as const) {
  it(`the ring rides round at the Tally (${name})`, async () => {
    const errs: string[] = [];
    const page = await marketPage(s, { width: w, height: h });
    page.on('pageerror', (e) => errs.push(String(e)));
    await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: Record<string, unknown>; ui: Record<string, unknown> }; render: () => void } }).__dttm;
      Object.assign(d.S.run, { hour: 2, bossId: 'carousel', target: 999999, phase: 'play' });
      d.S.ui.speed = 3;
      d.render();
    });
    await page.waitForSelector('.carousel-mark');
    // The mark sits inside the Loom.
    const fits = await page.evaluate(() => {
      const m = document.querySelector('.carousel-mark')!.getBoundingClientRect(), l = document.querySelector('.loom')!.getBoundingClientRect();
      return m.left >= l.left - 1 && m.right <= l.right + 1;
    });
    expect(fits).toBe(true);
    for (let k = 0; k < 4; k++) { await page.click('[data-act="hand"]'); await page.click('[data-act="cell"]:not(.filled)'); }
    const ids = await page.evaluate(() => (window as unknown as { __dttm: { S: { run: { grid: ({ id: number } | null)[] } } } }).__dttm.S.run.grid.map((t) => t?.id ?? null));
    await page.click('[data-act="tally"]');
    await page.waitForFunction(() => document.querySelector('[data-lcell="5"] .tile') !== null, null, { timeout: 10_000 });
    const onPage = await page.evaluate(() => [...Array(9)].map((_, c) => Number(document.querySelector(`[data-lcell="${c}"] .tile`)?.getAttribute('data-tip')?.slice(5) ?? NaN)));
    // Cells 0-3 held tiles: top left rode to top middle, top middle to top right, top right down to the right, left up to top left.
    expect([onPage[1], onPage[2], onPage[5], onPage[0]]).toEqual([ids[0], ids[1], ids[2], ids[3]]);
    expect(errs).toEqual([]);
    await page.context().close();
  }, 120_000);
}
