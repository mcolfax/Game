// The big Loom: 4 screen pixels to the art pixel on the full stage and wherever a smaller stage has the room. Its tiles
// stay on whole art pixels, it stays inside its board, and what measures it (drag and drop, the line trace, the count's
// plates) follows it. Also the round card's portrait and the panels, which must fit without shrinking or scrolling.
import { afterAll, beforeAll, expect, it } from 'vitest';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-loom'); });
afterAll(async () => { await srv?.close(); });

// Window size, the tile's art pixel in layout px, and the portrait's width in the Collector's round.
it.each([[1440, 900, 4, 128], [1920, 1080, 4, 128], [1430, 890, 4, 128], [1280, 800, 3, 128], [1366, 768, 3, 64], [844, 390, 2, 64]])('fits the Loom at %ix%i', async (width, height, u, portrait) => {
  const page = await marketPage(srv, { width, height });
  await page.evaluate(() => {
    const d = (window as any).__dttm, r = d.S.run;
    // The longest standing line a Collector has, with both Fortunes held.
    Object.assign(r, { phase: 'play', target: 1e6, night: 2, hour: 2, bossId: 'carousel', roundFresh: false });
    const T = [['coin', 9], ['moon', 9], ['knot', 9], ['moon', 1], ['moon', 2], ['moon', 3], ['coin', 2], ['moon', 7]];
    T.forEach(([suit, rank], i) => { r.grid[i] = { ...r.drawPile[i], suit, rank, spirit: undefined }; });
    r.drawPile = r.drawPile.slice(8);
    d.render();
  });
  await page.waitForTimeout(500);
  const m = await page.evaluate(() => {
    const el = (s: string) => document.querySelector<HTMLElement>(s)!, box = (s: string) => el(s).getBoundingClientRect();
    const loom = box('.loom'), board = box('.board'), panels = [...document.querySelectorAll<HTMLElement>('.panel')];
    return {
      tile: el('.cell .tile').offsetWidth, loom: [el('.loom').offsetWidth, el('.loom').offsetHeight], at: [loom.left, loom.top],
      inside: loom.top >= board.top - 1 && loom.bottom <= board.bottom + 1 && loom.left >= board.left - 1 && loom.right <= board.right + 1,
      markers: [...document.querySelectorAll('.marker .mt')].every((e) => e.getBoundingClientRect().right <= loom.right && e.getBoundingClientRect().left >= loom.left),
      portrait: el('.hour-card .collector-art').offsetWidth,
      scroll: Math.max(...panels.map((p) => p.scrollHeight - p.clientHeight)),
    };
  });
  expect(m.tile).toBe(28 * u);
  expect(m.portrait).toBe(portrait);
  expect(m.inside).toBe(true);
  expect(m.markers).toBe(true);
  expect(m.scroll).toBeLessThanOrEqual(1);
  if (u === 4) expect(m.loom).toEqual([624, 532]);
  if (width === 1440) expect(m.at.map(Math.round)).toEqual([413, 134]); // the approved design
  await page.context().close();
});

it('takes a dragged tile, traces its lines and counts under itself at 1440x900', async () => {
  const page = await marketPage(srv, { width: 1440, height: 900 });
  await page.evaluate(() => {
    const d = (window as any).__dttm, r = d.S.run;
    r.phase = 'play'; r.target = 1e6; d.S.ui.speed = 1;
    const T = [['coin', 9], ['moon', 9], ['knot', 9], ['moon', 1], ['coin', 4], ['moon', 6], ['coin', 2], ['moon', 7]];
    T.forEach(([suit, rank], i) => { r.grid[i] = { ...r.drawPile[i], suit, rank, spirit: undefined }; });
    r.drawPile = r.drawPile.slice(8);
    d.render();
  });
  await page.waitForTimeout(500);
  const from = (await page.locator('.in-hand').first().boundingBox())!, to = (await page.locator('[data-cell="8"]').boundingBox())!;
  await page.mouse.move(from.x + 40, from.y + 40);
  await page.mouse.down();
  await page.mouse.move(from.x + 90, from.y - 40, { steps: 4 });
  await page.mouse.move(to.x + to.width - 6, to.y + to.height - 6, { steps: 5 }); // the far corner of the bigger cell
  expect(await page.locator('.cell.drag-over').getAttribute('data-cell')).toBe('8');
  await page.mouse.up();
  expect(await page.evaluate(() => !!(window as any).__dttm.S.run.grid[8])).toBe(true);
  // A full Loom may Tally by itself; if it waits, ask it to.
  await page.waitForTimeout(200);
  await page.evaluate(() => { if (!document.documentElement.classList.contains('tallying')) document.querySelector<HTMLElement>('[data-act="tally"]')?.click(); });
  await page.waitForSelector('.thread-wrap', { state: 'attached' });
  const m = await page.evaluate(() => {
    const box = (s: string) => document.querySelector(s)!.getBoundingClientRect(), mid = (s: string) => { const b = box(s); return [b.left + b.width / 2, b.top + b.height / 2]; };
    const loom = document.querySelector<HTMLElement>('.loom')!, wrap = document.querySelector<HTMLElement>('.thread-wrap')!;
    const l = loom.getBoundingClientRect(), a = mid('[data-lcell="0"]');
    // The first line is the top row: its thread starts 22px before the middle of the first cell.
    return {
      dx: l.left + loom.clientLeft + parseFloat(wrap.style.left) + 22 - a[0], dy: l.top + loom.clientTop + parseFloat(wrap.style.top) - a[1],
      py: parseFloat(document.querySelector<HTMLElement>('.count')!.style.getPropertyValue('--py')) - l.bottom,
      foot: parseFloat(document.querySelector<HTMLElement>('.count')!.style.getPropertyValue('--py')) + parseFloat(document.querySelector<HTMLElement>('.count')!.style.getPropertyValue('--ph')),
      hand: document.querySelector('.hand')!.getBoundingClientRect().top + 14,
    };
  });
  expect(Math.abs(m.dx)).toBeLessThan(1);
  expect(Math.abs(m.dy)).toBeLessThan(1);
  expect(Math.round(m.py)).toBe(15);
  expect(m.foot).toBeLessThanOrEqual(m.hand); // the plates leave the hand's tiles in view
  await page.context().close();
});

// Upright phones: the marker row is one line high, and a stacked arrow and name once ran down behind the tiles.
it.each([[390, 844], [360, 640]])('keeps every pattern name clear of the tiles at %ix%i', async (width, height) => {
  const page = await marketPage(srv, { width, height });
  // The longest name, Thread, on every line; then with the middle tile of another suit; then all Threads again under the
  // Parrot, whose repeats add their share ("Thread 1/32").
  for (const [odd, parrot] of [[false, false], [true, false], [false, true]]) {
    const bad = await page.evaluate(([odd, parrot]) => {
      const d = (window as any).__dttm, r = d.S.run;
      Object.assign(r, { phase: 'play', target: 1e6, hour: parrot ? 2 : 0, bossId: 'parrot', roundFresh: false });
      [1, 5, 9, 9, 1, 5, 5, 9, 3].forEach((rank, i) => { r.grid[i] = { ...r.bag[i], suit: odd && i === 4 ? 'coin' : 'moon', rank, spirit: undefined }; });
      d.render();
      const loom = document.querySelector<HTMLElement>('.loom')!, l = loom.getBoundingClientRect(), edge = loom.clientLeft;
      const names = [...document.querySelectorAll<HTMLElement>('.marker')].map((m) => ({ id: m.dataset.line!, text: m.textContent!, b: m.querySelector('.mt')!.getBoundingClientRect(), size: parseFloat(getComputedStyle(m).fontSize) }));
      const cells = [...document.querySelectorAll('.cell')].map((c) => c.getBoundingClientRect());
      const hit = (a: DOMRect, b: DOMRect) => a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
      const out: string[] = [];
      if (names.length !== 8 || names.filter((n) => /Thread/.test(n.text)).length !== (odd ? 4 : 8)) out.push(`wrong names: ${names.map((n) => n.text)}`);
      if (parrot !== names.some((n) => /1\/128/.test(n.text))) out.push('the Parrot\'s shares are not as expected');
      names.forEach((n, i) => {
        if (n.size < 13) out.push(`${n.id} is ${n.size}px`);
        if (cells.some((c) => hit(n.b, c))) out.push(`${n.id} "${n.text}" is over a tile`);
        if (names.some((o, j) => j > i && hit(n.b, o.b))) out.push(`${n.id} "${n.text}" is over another name`);
        if (n.b.left < l.left + edge - 1 || n.b.right > l.right - edge + 1 || n.b.top < l.top + edge - 1) out.push(`${n.id} "${n.text}" leaves the Loom`);
      });
      return out;
    }, [odd, parrot]);
    expect(bad).toEqual([]);
  }
  await page.context().close();
});
