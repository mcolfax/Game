// A Collector who hides the suits in your hand (the Fog, the Eclipse) hides everything else about those tiles too: an
// enhancement's glow or pane, an edition's frame, a seal and the light must not give away what the label leaves out.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, skipEntrance, type Served } from './helpers';

/** What a script on the page wrote down while a Tally played: what moved on each hand tile, and what popped up. */
interface Watch { tiles: Record<string, string[]>; pops: string[]; hand: string[]; mults: string[] }

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-hidden-tiles'); }, 120_000);
afterAll(async () => { await s?.close(); });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Dttm = { S: { run: any; ui: Record<string, unknown> }; render: () => void; startHour: (r: unknown) => void; makeSpiritTile: (r: unknown, id: string) => any };

/** The first is plain; every other differs from it in one thing. */
const LOOKS: Record<string, string>[] = [
  {}, { enh: 'ember' }, { enh: 'gilded' }, { enh: 'glass' }, { enh: 'lucky' }, { enh: 'iron' }, { enh: 'inked' }, { enh: 'rooted' },
  { edition: 'gilt' }, { edition: 'lacquer' }, { edition: 'moonlit' }, { edition: 'eclipse' }, { seal: 'gold' },
];

/** A round (against `boss`, or an ordinary one) with a hand of fives, one of each look, and a Moonlit sealed Spirit. */
async function hand(boss: string | null): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.addInitScript(`localStorage.setItem('dttm.settings', ${JSON.stringify(JSON.stringify({ music: false, muted: true, wagers: false }))});`);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  await page.evaluate(([id, looks]) => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm, r = d.S.run;
    Object.assign(r, { night: 1, hour: id ? 2 : 0, ...(id ? { bossId: id } : {}) });
    d.startHour(r);
    const sp = { ...d.makeSpiritTile(r, 'lantern_boy'), id: 9100, edition: 'moonlit', seal: 'jade' };
    r.hand = [...looks.map((l, i) => ({ id: 9000 + i, suit: 'moon', rank: 5, enh: 'none', edition: 'base', ...l })), sp];
    d.render();
  }, [boss, LOOKS] as [string | null, typeof LOOKS]);
  if (boss) await skipEntrance(page);
  await page.waitForSelector('[data-hand-tile="9100"]');
  await page.mouse.move(2, 2);
  await page.waitForTimeout(700);
  return page;
}

/** All that is drawn for each tile in hand. */
const drawn = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.handbar [data-hand-tile]')].map((el) => {
  const c = getComputedStyle(el), b = getComputedStyle(el, '::before'), a = getComputedStyle(el, '::after');
  return { shadow: c.boxShadow, opacity: c.opacity, filter: c.filter, face: c.backgroundImage, before: b.content, after: a.content,
    inside: [...el.children].map((k) => k.getAttribute('class')).join(), label: el.getAttribute('aria-label') };
}));

describe('a tile whose suit is hidden', () => {
  it.each(['fog', 'eclipse'])('looks the same whatever it is (%s)', async (boss) => {
    const page = await hand(boss);
    const all = await drawn(page), plain = all[0], sp = all[all.length - 1];
    expect(plain.label).toBe('5, suit hidden');
    LOOKS.forEach((l, i) => expect.soft(all[i], JSON.stringify(l)).toEqual(plain));
    // A Spirit is named, with its level: its edition and seal are not, on the tile or in its description.
    expect(sp.shadow).toBe('none');
    expect(sp.after).toBe('none');
    expect(sp.inside).not.toContain('seal');
    await page.hover('[data-hand-tile="9100"]');
    await page.waitForSelector('#tip-root.show, .show .spirit-info');
    const tip = await page.locator('.show .spirit-info').innerText();
    expect(tip).toContain('Lantern Boy');
    expect(tip).not.toMatch(/moonlit|jade/i);
    // On the Loom it is itself again.
    await page.click('[data-hand-tile="9001"]');
    await page.click('.cell:not(.filled):not(.sealed)');
    await page.waitForSelector('.cell .tile.enh-ember .tile-light');
    await page.context().close();
  });

  it('is only the Collector\'s doing: in any other round each look shows', async () => {
    const page = await hand(null);
    const all = await drawn(page);
    expect(new Set(all.map((d) => JSON.stringify(d))).size).toBe(all.length);
    await page.hover('[data-hand-tile="9100"]');
    expect(await page.locator('.show .spirit-info').innerText()).toMatch(/moonlit/i);
    await page.context().close();
  });
});

/** Put a scoring row on the Loom and `tiles` in the hand (each a five of Moons unless it says otherwise). */
async function lay(page: Page, tiles: Record<string, string>[], grid: (Record<string, unknown> | null)[]): Promise<void> {
  await page.evaluate(([tiles, grid]) => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm, r = d.S.run;
    const five = { suit: 'moon', rank: 5, enh: 'none', edition: 'base' };
    r.trinkets = [];
    // A small debt, so an Iron tile's hit is a blow (the hit-stop's white flash plays too); far from paid, so the round goes on.
    Object.assign(r, { target: 100, score: -1e6 });
    d.S.ui.speed = 3;
    r.hand = tiles.map((t, i) => ({ id: 9200 + i, ...five, ...t }));
    r.grid = grid.map((t, i) => (t ? { id: 9300 + i, ...five, ...t } : null));
    d.S.ui.selected = [];
    d.render();
  }, [tiles, grid] as [typeof tiles, typeof grid]);
}
const TRIAD = [{ suit: 'moon' }, { suit: 'coin' }, { suit: 'knot' }, null, null, null, null, null, null];

/** Play a Tally and write down all that happens to each tile in the hand. */
async function watchTally(page: Page): Promise<Watch> {
  await page.evaluate(() => {
    const w: Watch = { tiles: {}, pops: [], hand: [], mults: [] };
    (window as unknown as { __watch: Watch }).__watch = w;
    const note = (el: Element | null, what: string) => {
      const t = el?.closest<HTMLElement>('[data-hand-tile]');
      if (t) (w.tiles[t.dataset.handTile!] ??= []).push(what);
      else if (el?.matches('.hand')) w.hand.push(what);
    };
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (this: Element, ...a) { note(this, `animate ${JSON.stringify(a[0])}`); return animate.apply(this, a); };
    new MutationObserver((ms) => ms.forEach((m) => {
      if (m.type === 'attributes') { note(m.target as Element, `class ${/\bping\b/.test((m.target as Element).className) ? 'ping' : '-'}`); return; }
      m.addedNodes.forEach((n) => {
        if (!(n instanceof HTMLElement) || !/\b(pop|tfx-ring|tfx-band|callout)\b/.test(n.className)) return;
        if (n.classList.contains('pop')) w.pops.push(n.textContent ?? '');
        // A mark drawn round one tile's middle points at that tile (one round the whole hand is as wide as the hand).
        const b = n.getBoundingClientRect(), one = document.querySelector('[data-hand-tile]')!.getBoundingClientRect();
        if (n.classList.contains('pop') || b.width > one.width * 2) return;
        const hit = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2).find((e) => e.closest('[data-hand-tile]'));
        note(hit ?? null, `mark ${n.className}`);
      });
    })).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
    const m = document.querySelector('#mult')!;
    new MutationObserver(() => w.mults.push(m.textContent ?? '')).observe(m, { childList: true, characterData: true, subtree: true });
  });
  await page.click('[data-act="tally"]');
  await page.waitForFunction(() => document.documentElement.classList.contains('tallying'));
  await page.waitForFunction(() => !document.documentElement.classList.contains('tallying'), null, { timeout: 30_000 });
  return page.evaluate(() => (window as unknown as { __watch: Watch }).__watch);
}

describe('an Iron tile held at the Tally', () => {
  it.each(['fog', 'eclipse'])('multiplies from the hand as a whole while suits are hidden (%s)', async (boss) => {
    const page = await hand(boss);
    await lay(page, [{}, {}, { enh: 'iron' }, {}, { enh: 'iron' }], TRIAD);
    const w = await watchTally(page);
    const ids = [9200, 9201, 9202, 9203, 9204];
    for (const id of ids) expect.soft(w.tiles[id] ?? [], `tile ${id}`).toEqual(w.tiles[9200] ?? []);
    // The multiplier is still seen, once for each Iron tile, and counted.
    expect(w.pops.filter((t) => t.includes('×1.5 Mult'))).toEqual(['Your hand ×1.5 Mult', 'Your hand ×1.5 Mult']);
    expect(w.hand.join()).toContain('translateX'); // it shudders as one
    expect(w.hand.join()).toContain('invert'); // and flashes as one
    const mults = [...new Set(w.mults)].map(Number).slice(-3);
    expect(mults[1] / mults[0]).toBeCloseTo(1.5, 1);
    expect(mults[2] / mults[1]).toBeCloseTo(1.5, 1);
    await page.context().close();
  });

  it('is pointed at in any other round', async () => {
    const page = await hand(null);
    await lay(page, [{}, {}, { enh: 'iron' }, {}], TRIAD);
    const w = await watchTally(page);
    expect(Object.keys(w.tiles)).toEqual(['9202']);
    expect(w.tiles['9202'].join()).toContain('invert');
    expect(w.hand).toEqual([]);
    expect(w.pops).toContain('×1.5 Mult');
    await page.context().close();
  });
});

describe('the Bag view while suits are hidden', () => {
  it.each(['fog', 'eclipse'])('describes a tile in the hand in full (%s)', async (boss) => {
    const page = await hand(boss);
    await page.evaluate(() => {
      const d = (window as unknown as { __dttm: Dttm }).__dttm, r = d.S.run;
      const look = { suit: 'moon', rank: 5, enh: 'iron', edition: 'moonlit', seal: 'jade' };
      const [inHand, inPile] = [{ id: 9400, ...look }, { id: 9401, ...look }];
      r.hand = [inHand]; r.drawPile.push(inPile); r.bag.push(inHand, inPile);
      Object.assign(d.S.ui, { modal: 'bag', bagView: 'all' });
      d.render();
    });
    const tips: string[] = [];
    for (const id of [9400, 9401]) {
      await page.locator(`.sheet.bag [data-tip^="tile:${id}"]`).scrollIntoViewIfNeeded();
      await page.mouse.move(2, 2);
      await page.waitForSelector('#tip-root.show', { state: 'detached' }).catch(() => null);
      await page.hover(`.sheet.bag [data-tip^="tile:${id}"]`);
      tips.push(await page.locator('.show .info').innerText());
    }
    expect(tips[0]).toMatch(/iron[\s\S]*moonlit[\s\S]*jade/i);
    expect(tips[1]).toBe(tips[0]);
    await page.context().close();
  });
});

describe('what else could tell a hidden tile apart', () => {
  // The Loom needs one more tile for a row of Moons: a Moon there makes a better pattern than a Coin.
  const ROW = [{ rank: 3 }, { rank: 4 }, null, null, null, null, null, null, null];
  const TILES: Record<string, string>[] = [{ suit: 'moon' }, { suit: 'coin' }, { suit: 'moon', enh: 'ember' }, { suit: 'moon', edition: 'lacquer' }];

  /** What the score preview says with each tile picked and the pointer over the empty cell. */
  async function previews(page: Page): Promise<string[]> {
    await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.ui.preview = true; });
    await lay(page, TILES, ROW);
    const out: string[] = [];
    for (let i = 0; i < TILES.length; i++) {
      await page.click(`[data-hand-tile="${9200 + i}"]`);
      await page.hover('[data-lcell="2"]');
      await page.waitForSelector('.cell-proj');
      out.push(await page.evaluate(() => ['.cell-proj', '#cmWrap', '#ledgerGain'].map((q) => document.querySelector(q)?.outerHTML ?? '').join('')));
      await page.mouse.move(2, 2);
      await page.click(`[data-hand-tile="${9200 + i}"]`);
      await page.mouse.move(2, 2);
    }
    return out;
  }

  it('the score preview of a placement says ? for each of them', async () => {
    const page = await hand('fog');
    const all = await previews(page);
    expect(new Set(all).size).toBe(1);
    expect(all[0]).toContain('>?<');
    await page.context().close();
  });

  it('the score preview still tells them apart in any other round', async () => {
    const page = await hand(null);
    expect(new Set(await previews(page)).size).toBe(TILES.length);
    await page.context().close();
  });

  it('a Fortune\'s button does not say what the tile already is', async () => {
    const page = await hand('fog');
    await lay(page, TILES, ROW);
    await page.evaluate(() => { const d = (window as unknown as { __dttm: Dttm }).__dttm; d.S.run.fortunes = ['moon_dye']; d.render(); });
    await page.click('[data-act="fortune"]');
    const said: string[] = [];
    for (let i = 0; i < TILES.length; i++) {
      await page.click(`[data-hand-tile="${9200 + i}"]`);
      said.push(await page.evaluate(() => document.querySelector('[data-act="use-fortune"]')!.outerHTML));
      await page.click(`[data-hand-tile="${9200 + i}"]`);
    }
    expect(new Set(said).size).toBe(1);
    expect(said[0]).toContain('Use unseen');
    await page.context().close();
  });

  it('the Masked Guest\'s disguised Spirit wears no HELD badge', async () => {
    const badges = async (boss: string | null) => {
      const page = await hand(boss);
      const n = await page.evaluate(() => {
        const d = (window as unknown as { __dttm: Dttm }).__dttm, r = d.S.run;
        r.hand = ['paper_crane', 'pickpocket'].map((id) => d.makeSpiritTile(r, id)); // Spirits that work from the hand
        d.render();
        return document.querySelectorAll('.hand .tile.held-power').length;
      });
      await page.context().close();
      return n;
    };
    expect(await badges(null)).toBeGreaterThan(0);
    expect(await badges('masked_guest')).toBe(0);
  });
});
