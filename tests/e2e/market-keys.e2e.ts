// The market from the keyboard: Enter and Space on a ware or on a choice in an opened booster pack do what a click does,
// once per press however long the key is held, and the focus is never lost on the way.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-market-keys'); }, 180_000);
afterAll(async () => { await s?.close(); });

/* eslint-disable @typescript-eslint/no-explicit-any */
type Key = 'Enter' | 'Space';
/** Known stock: two trinkets and two Constellations on the counter, a Charter, then a Tile Pack and a Fortune Pack. */
const stock = (page: Page, o: { fx?: string; big?: boolean } = {}) => page.evaluate((o) => {
  const d = (window as any).__dttm, r = d.S.run;
  const pack = (packKind: string) => ({ kind: 'pack', packKind, big: !!o.big, cost: 4, sold: false });
  const trinket = (trinketId: string) => ({ kind: 'trinket', trinketId, edition: 'base', cost: 3, sold: false });
  const star = (pattern: string) => ({ kind: 'star', pattern, cost: 3, sold: false });
  r.shop = [trinket('abacus'), trinket('jade_frog'), star('pair'), star('triad'), pack('tile'), pack('fortune')];
  r.charterOffer = 'deep_pocket'; r.trinkets = []; r.gold = 99; r.wager = null;
  d.S.ui.wagers = false; d.S.ui.fx = o.fx ?? 'off';
  d.render();
}, o);
/** What has the focus: "ware 0", "pack-opt 1", "buy 0", "leave", or '' for nothing. */
const at = (page: Page) => page.evaluate(() => { const e = document.activeElement as HTMLElement; return [e.dataset.act, e.dataset.i].filter(Boolean).join(' '); });
const tabTo = async (page: Page, want: string) => {
  for (let i = 0; i < 60; i++) { if ((await at(page)) === want) return; await page.keyboard.press('Tab'); }
  throw new Error(`Tab never reached ${want}`);
};
const state = (page: Page) => page.evaluate(() => {
  const { S } = (window as any).__dttm, r = S.run;
  return { phase: r.phase, ware: S.ui.ware, gold: r.gold, sold: r.shop.map((x: any, i: number) => (x.sold ? i : -1)).filter((i: number) => i >= 0), taken: r.pack ? r.pack.taken : null, opt: S.ui.packOpt };
});
/** Hold a key down long enough to repeat, then let go. */
const hold = async (page: Page, key: Key) => { for (let i = 0; i < 6; i++) await page.keyboard.down(key); await page.keyboard.up(key); };

describe('the market\'s wares from the keyboard', () => {
  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} opens a ware and closes it, and buys once from its box`, async () => {
      const page = await marketPage(s);
      await stock(page);
      for (const w of ['0', '2', 'charter', '4']) {
        await tabTo(page, `ware ${w}`);
        // On the stall the line hugs the good and its price tag (a box would cross Wilbur); elsewhere it goes round the card.
        const ring = await page.evaluate(() => {
          const e = document.activeElement!, c = getComputedStyle(e.closest('.stall') ? e.querySelector('.price-tag')! : e);
          return `${c.outlineStyle} ${c.outlineWidth} ${c.outlineColor}`;
        });
        expect(ring).toBe('solid 3px rgb(255, 217, 138)');
        await page.keyboard.press(key);
        expect(await state(page), `opens ${w}, and only that`).toMatchObject({ phase: 'shop', ware: w, gold: 99, sold: [] });
        expect(await page.$$('.ware-pop')).toHaveLength(1);
        expect(await at(page), 'the focus survives the redraw').toBe(`ware ${w}`);
        expect(await page.evaluate(() => document.activeElement!.getAttribute('aria-expanded'))).toBe('true');
        await page.keyboard.press(key);
        expect((await state(page)).ware, 'a second press closes it, as a second click does').toBeNull();
        await page.keyboard.press(key);
        await page.keyboard.press('Escape');
        expect((await state(page)).ware).toBeNull();
        expect(await at(page), 'and after Escape').toBe(`ware ${w}`);
      }

      await tabTo(page, 'ware 0');
      await hold(page, key);
      expect((await state(page)).ware, 'held, it opens and stays open').toBe('0');
      await page.keyboard.press('Tab');
      expect(await at(page)).toBe('buy 0');
      await page.keyboard.press('Shift+Tab');
      expect(await at(page)).toBe('ware 0');
      await page.keyboard.press('Tab');
      await hold(page, key);
      expect(await state(page), 'held on Buy, it buys one thing').toMatchObject({ phase: 'shop', gold: 96, sold: [0], ware: null });
      expect(await at(page), 'on to the next ware').toBe('ware 1');
      await page.keyboard.press('Shift+Tab');
      expect(await at(page), 'a sold ware is no stop').not.toMatch(/^ware|^$/);
      await page.context().close();
    });
  }

  it('Tab goes past an open ware to the rest of the market, and on from its Buy button', async () => {
    const page = await marketPage(s);
    await stock(page);
    await tabTo(page, 'ware 1');
    await page.keyboard.press('Enter');
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); seen.push(await at(page)); }
    expect(seen).toEqual(['buy 1', 'ware 2', 'ware 3', 'ware charter', 'ware 4', 'ware 5']);
    // One the mouse opened can be bought from the keyboard too.
    await page.click('[data-act="ware"][data-i="2"]');
    await page.keyboard.press('Tab');
    expect(await at(page)).toBe('buy 2');
    await page.context().close();
  });

  it('signing the Charter moves on to the packs', async () => {
    const page = await marketPage(s);
    await stock(page);
    await tabTo(page, 'ware charter');
    await page.keyboard.press('Enter'); await page.keyboard.press('Tab');
    expect(await at(page)).toBe('buy-charter');
    await hold(page, 'Enter');
    expect(await page.evaluate(() => (window as any).__dttm.S.run.charters.length)).toBe(1);
    expect(await state(page)).toMatchObject({ phase: 'shop', ware: null, sold: [] });
    expect(await at(page)).toBe('ware 4');
    await page.context().close();
  });

  it('the last thing sold keeps the focus: a second press neither rerolls nor leaves', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.shop.forEach((x: any, i: number) => { x.sold = i !== 3; }); d.S.run.charterOffer = null; d.render(); });
    await tabTo(page, 'ware 3');
    await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    const after = await state(page);
    expect(after).toMatchObject({ phase: 'shop', gold: 96, sold: [0, 1, 2, 3, 4, 5] });
    expect(await page.evaluate(() => document.activeElement!.closest('.ware-slot.sold') !== null)).toBe(true);
    await page.keyboard.press('Enter'); await page.keyboard.press('Space');
    await page.waitForTimeout(1500);
    expect(await state(page)).toEqual(after);
    await page.context().close();
  });

  it('the mouse and a controller\'s keys are as they were', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.click('[data-act="ware"][data-i="0"]');
    expect((await state(page)).ware).toBe('0');
    await page.click('.ware-pop [data-act="buy"]');
    expect(await state(page)).toMatchObject({ sold: [0], ware: null });
    await tabTo(page, 'ware 1');
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))); // what gamepad.ts sends for X
    expect((await state(page)).ware).toBeNull();
    await page.context().close();
  });
});

describe('an opened booster pack from the keyboard', () => {
  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} buys a pack, picks out a choice and takes it, one thing per press`, async () => {
      const page = await marketPage(s);
      await stock(page, { big: true });
      await tabTo(page, 'ware 4');
      await page.keyboard.press(key); await page.keyboard.press('Tab');
      await hold(page, key);
      expect(await state(page), 'the pack is open and nothing is taken').toMatchObject({ gold: 95, sold: [4], taken: [] });
      expect(await at(page), 'on its first choice').toBe('pack-opt 0');
      await page.keyboard.press('Tab');
      expect(await at(page)).toBe('pack-opt 1');
      await page.keyboard.press(key);
      expect(await state(page)).toMatchObject({ opt: 1, taken: [] });
      expect(await at(page), 'the focus survives the redraw').toBe('pack-opt 1');
      await tabTo(page, 'pack-pick 1');
      await hold(page, key);
      expect((await state(page)).taken, 'held, it takes one').toEqual([1]);
      expect(await at(page), 'on to the choice now showing').toBe('pack-opt 0');
      await page.keyboard.press('Tab');
      expect(await at(page), 'a taken choice is no stop').toBe('pack-opt 2');
      await tabTo(page, 'pack-pick 0');
      await hold(page, key);
      expect(await state(page), 'the last pick closes the pack, and that is all').toMatchObject({ phase: 'shop', taken: null, sold: [4], ware: null, gold: 95 });
      expect(await at(page), 'back in the market, on the next ware').toBe('ware 5');
      await page.context().close();
    });
  }

  it('Skip pack goes back to the market', async () => {
    const page = await marketPage(s);
    await stock(page);
    await tabTo(page, 'ware 5');
    await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
    expect(await at(page)).toBe('pack-opt 0');
    await page.keyboard.press('Shift+Tab');
    expect(await at(page)).toBe('pack-skip');
    await hold(page, 'Enter');
    expect(await state(page)).toMatchObject({ phase: 'shop', taken: null, ware: null, sold: [5] });
    expect(await at(page), 'nothing after it is for sale: the last one before').toBe('ware 4');
    await page.context().close();
  });

  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} while the pack is opening skips the show, as a click does, and takes nothing`, async () => {
      const page = await marketPage(s);
      await stock(page, { fx: 'full' });
      const open = async (w: string) => { await tabTo(page, `ware ${w}`); await page.keyboard.press(key); await page.keyboard.press('Tab'); await hold(page, key); };
      await open('4');
      expect(await page.$('.pk-skipper'), 'the key that bought it does not skip it').not.toBeNull();
      expect(await at(page)).toBe('pack-opt 0');
      await page.keyboard.press('Tab');
      await page.keyboard.press(key);
      expect(await page.$('.pk-skipper')).toBeNull();
      expect(await state(page)).toMatchObject({ taken: [], opt: 1 });
      expect(await at(page)).toBe('pack-opt 1');
      await tabTo(page, 'pack-pick 1');
      await page.keyboard.press(key);
      expect((await state(page)).taken).toBeNull();
      // On a button behind the skip layer: the same, and the button is not pressed.
      await open('5');
      await page.keyboard.press('Shift+Tab');
      expect(await at(page)).toBe('pack-skip');
      await page.keyboard.press(key);
      expect(await page.$('.pk-skipper')).toBeNull();
      expect((await state(page)).taken, 'still open').toEqual([]);
      expect(await at(page)).toBe('pack-skip');
      await page.context().close();
    });
  }
});

/** Two different Spirits on the shelf and two Fortunes held, on top of the known stock. */
const holdings = (page: Page) => page.evaluate(() => {
  const d = (window as any).__dttm, r = d.S.run;
  r.bag = r.bag.filter((t: any) => !t.spirit);
  r.bag.push(d.makeSpiritTile(r, 'fortune_teller', 'base', 1));
  r.trinkets = ['abacus', 'jade_frog', 'coin_purse'].map((id, i) => ({ uid: 9000 + i, id, n: 0, edition: 'base' }));
  r.fortunes = ['star_shower', 'star_shower'];
  r.rerollCost = 2;
  d.render();
});
const run = (page: Page) => page.evaluate(() => {
  const r = (window as any).__dttm.S.run;
  return { gold: r.gold, reroll: r.rerollCost, trinkets: r.trinkets.length, spirits: r.bag.filter((t: any) => t.spirit).map((t: any) => t.spirit.level), fortunes: r.fortunes.length };
});

describe('a held key spends and sells once', () => {
  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} held on Reroll rerolls once, and a second press rerolls again`, async () => {
      const page = await marketPage(s);
      for (const fx of ['off', 'full']) {
        await stock(page, { fx }); await holdings(page);
        await tabTo(page, 'reroll');
        for (let i = 0; i < 10; i++) { await page.keyboard.down(key); await page.waitForTimeout(40); }
        await page.keyboard.up(key);
        await page.waitForTimeout(300);
        expect(await run(page), `${fx}: one reroll`).toMatchObject({ gold: 97, reroll: 3 });
        expect(await at(page)).toBe('reroll');
        await page.keyboard.press(key);
        await page.waitForTimeout(300);
        expect(await run(page), `${fx}: and one more`).toMatchObject({ gold: 94, reroll: 4 });
      }
      await page.context().close();
    });

    it(`${key} held on a Spirit's Upgrade buys one level, and the last level does not leave the focus on Sell`, async () => {
      const page = await marketPage(s);
      await stock(page); await holdings(page);
      const upgrade = () => page.evaluate(() => (document.activeElement as HTMLElement).dataset.act);
      await page.evaluate(() => document.querySelector<HTMLElement>('.sp-slot[data-id]')!.focus());
      await page.keyboard.press(key); await page.keyboard.press('Tab');
      expect(await upgrade()).toBe('upgrade');
      await hold(page, key);
      const once = await run(page);
      expect(once.spirits).toEqual([2]);
      expect(await upgrade()).toBe('upgrade');
      await hold(page, key);
      const twice = await run(page);
      expect(twice.spirits).toEqual([3]);
      expect(twice.gold).toBeLessThan(once.gold);
      expect(await upgrade(), 'on the Spirit, not on its Sell button').toBe('spirit-slot');
      await page.context().close();
    });
  }

  it('Enter held on Sell sells one trinket, one Spirit or one Fortune', async () => {
    const page = await marketPage(s);
    for (const [open, sell, left] of [
      ['.trinket[data-uid]', 'sell', { trinkets: 2, spirits: [1], fortunes: 2 }],
      ['.sp-slot[data-id]', 'sell-spirit', { trinkets: 3, spirits: [], fortunes: 2 }],
      ['.fortune[data-i="0"]', 'sell-fortune', { trinkets: 3, spirits: [1], fortunes: 1 }],
      ['.fortune[data-i="0"]', 'use-fortune', { trinkets: 3, spirits: [1], fortunes: 1 }],
    ] as const) {
      await stock(page); await holdings(page);
      await page.click(open);
      await page.focus(`[data-act="${sell}"]`);
      await hold(page, 'Enter');
      expect(await run(page), sell).toMatchObject(left);
    }
    await page.context().close();
  });

  it('Enter held on "Erase a tile" opens the bag and erases nothing', async () => {
    const page = await marketPage(s);
    await stock(page);
    const bag = () => page.evaluate(() => { const { S } = (window as any).__dttm; return [S.run.bag.length, S.run.eraserUsed, S.ui.modal]; });
    const [n] = await bag();
    await tabTo(page, 'eraser');
    await hold(page, 'Enter');
    expect(await bag()).toEqual([n, false, 'eraser']);
    await page.context().close();
  });

  it('a key still held when Glim\'s Toss comes up does not flip his coin; a new press does', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.keyboard.down('Enter');
    await page.evaluate(() => { const d = (window as any).__dttm; Object.assign(d.S.run, { night: 3, hour: 2, toss: { nights: [3], calls: {} } }); d.S.ui.wagers = true; d.render(); });
    await page.waitForSelector('.toss-overlay');
    const call = () => page.evaluate(() => (window as any).__dttm.S.run.toss.calls[3] ?? null);
    for (let i = 0; i < 4; i++) await page.keyboard.down('Enter');
    expect(await call()).toBeNull();
    await page.keyboard.up('Enter');
    await page.keyboard.press('Enter');
    expect(await call()).toMatch(/heads|tails/);
    await page.context().close();
  });
});

/** Open the Fortune Pack from the keyboard, with an Ink Brush (1 or 2 tiles) first and a Fortune that takes none second. */
const openFortunes = async (page: Page) => {
  await tabTo(page, 'ware 5');
  await page.keyboard.press('Enter'); await page.keyboard.press('Tab'); await page.keyboard.press('Enter');
  await page.evaluate(() => {
    const d = (window as any).__dttm, p = d.S.run.pack, id = (n: string) => d.FORTUNES.find((f: any) => f.name === n).id;
    p.options = [{ kind: 'fortune', fortuneId: id('Ink Brush') }, { kind: 'fortune', fortuneId: d.FORTUNES.find((f: any) => !f.target && !f.playOnly).id }];
    Object.assign(p.dealt[0], { enh: 'iron', edition: 'lacquer', seal: 'jade' });
    d.render();
  });
};
const tiles = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.pack-dealt .tile')].map((t) => ({ id: Number(t.dataset.id), role: t.getAttribute('role'), name: t.getAttribute('aria-label'), pressed: t.getAttribute('aria-pressed'), tab: t.tabIndex })));
const chosen = (page: Page) => page.evaluate(() => (window as any).__dttm.S.ui.packSel as number[]);
const focusId = (page: Page) => page.evaluate(() => { const e = document.activeElement as HTMLElement; return e.dataset.act === 'pack-tile' ? Number(e.dataset.id) : (e.dataset.act ?? ''); });

describe('the tiles of a Fortune Pack from the keyboard', () => {
  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} picks tiles out and puts them back, and the Fortune is used on them`, async () => {
      const page = await marketPage(s);
      await stock(page);
      await openFortunes(page);
      const all = await tiles(page);
      expect(all.length).toBeGreaterThan(2);
      expect(all.every((t) => t.role === 'button' && t.tab === 0 && t.pressed === 'false')).toBe(true);
      expect(all[0].name).toMatch(/^\d of \w+, Iron, Lacquered, Jade Seal$/);
      for (let i = 0; i < 12 && (await focusId(page)) !== all[0].id; i++) await page.keyboard.press('Tab');
      expect(await focusId(page)).toBe(all[0].id);
      expect(await page.evaluate(() => { const c = getComputedStyle(document.activeElement!); return `${c.outlineStyle} ${c.outlineWidth}`; })).toBe('solid 3px');
      await hold(page, key);
      expect(await chosen(page), 'held, it is picked once').toEqual([all[0].id]);
      expect((await tiles(page))[0].pressed).toBe('true');
      expect(await focusId(page), 'the focus survives the redraw').toBe(all[0].id);
      await page.keyboard.press(key);
      expect(await chosen(page), 'a second press puts it back').toEqual([]);
      await page.keyboard.press(key);
      await page.keyboard.press('Tab');
      expect(await focusId(page)).toBe(all[1].id);
      await page.keyboard.press(key);
      expect(await chosen(page)).toEqual([all[0].id, all[1].id]);
      await tabTo(page, 'pack-pick 0');
      await page.keyboard.press(key);
      expect((await state(page)).taken, 'used, and the pack is closed').toBeNull();
      expect(await page.evaluate((ids) => (window as any).__dttm.S.run.bag.filter((t: any) => ids.includes(t.id)).map((t: any) => t.enh), [all[0].id, all[1].id])).toEqual(['inked', 'inked']);
      await page.context().close();
    });
  }

  it('they are no stop for a Fortune that takes no tile, and the mouse picks them as before', async () => {
    const page = await marketPage(s);
    await stock(page);
    await openFortunes(page);
    await page.click('.pack-dealt .tile >> nth=1');
    expect(await chosen(page)).toEqual([(await tiles(page))[1].id]);
    await page.click('[data-act="pack-opt"][data-i="1"]');
    expect((await tiles(page)).every((t) => t.role === 'img' && t.tab === -1 && t.pressed === null)).toBe(true);
    await page.context().close();
  });
});

describe('Tab stays inside an open pack', () => {
  it('goes round the pack both ways, and comes in from outside', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.fortunes = ['star_shower', 'star_shower']; d.render(); });
    await openFortunes(page);
    const inside = () => page.evaluate(() => !!document.activeElement!.closest('.pack-overlay, .fortune-panel'));
    const walk = async (key: string) => { const seen: string[] = []; for (let i = 0; i < 26; i++) { await page.keyboard.press(key); expect(await inside(), `${key} ${i}`).toBe(true); seen.push(String(await focusId(page))); } return seen; };
    const there = await walk('Tab'), back = await walk('Shift+Tab');
    for (const seen of [there, back]) for (const want of ['pack-skip', 'pack-opt', 'fortune', String((await tiles(page))[0].id)]) expect(seen).toContain(want);
    const n = there.indexOf(there[0], 1) > 0 ? new Set(there).size : 0;
    expect(n, 'it goes round').toBeGreaterThan(5);
    // From nowhere, and from a button behind the pack.
    for (const from of ['blur', 'reroll']) {
      await page.evaluate((f) => { if (f === 'blur') (document.activeElement as HTMLElement).blur(); else document.querySelector<HTMLElement>('[data-act="reroll"]')!.focus(); }, from);
      await page.keyboard.press('Tab');
      expect(await at(page), from).toBe('pack-opt 0');
    }
    // Closed, the market has Tab back.
    await tabTo(page, 'pack-skip');
    await page.keyboard.press('Enter');
    await tabTo(page, 'reroll');
    await page.context().close();
  });

  it('a held Fortune opened in the pack is reached, sold once, and leaves the focus in the pack', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.fortunes = ['star_shower', 'star_shower']; d.render(); });
    await openFortunes(page);
    await tabTo(page, 'fortune 0');
    await page.keyboard.press('Enter');
    expect(await at(page)).toBe('fortune 0');
    await page.keyboard.press('Tab');
    expect(await at(page), 'its box comes right after it').toMatch(/^(use|sell)-fortune 0$/);
    await page.keyboard.press('Escape');
    expect(await at(page), 'Escape closes the box').toBe('fortune 0');
    await page.keyboard.press('Enter');
    await tabTo(page, 'sell-fortune 0');
    await hold(page, 'Enter');
    expect(await page.evaluate(() => (window as any).__dttm.S.run.fortunes.length)).toBe(1);
    expect(await at(page)).toBe('fortune 0');
    await page.context().close();
  });
});

/** What the eraser and the keyboard are at: tiles in the bag, used or not, the gold, the window, and the focus. */
const eraser = (page: Page) => page.evaluate(() => {
  const { S } = (window as any).__dttm, e = document.activeElement as HTMLElement;
  return { bag: S.run.bag.length, used: S.run.eraserUsed, gold: S.run.gold, modal: S.ui.modal, on: e.matches('.erase-sheet') ? 'window' : [e.dataset.act, e.dataset.id].filter(Boolean).join(' ') };
});
const eraseTiles = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.erase-sheet .tile')].map((t) => ({ id: Number(t.dataset.id), role: t.getAttribute('role'), name: t.getAttribute('aria-label'), pressed: t.getAttribute('aria-pressed'), tab: t.tabIndex })));
/** The known stock, with a first tile (a 1 of Coins) that has everything on it. */
const eraserStock = async (page: Page) => {
  await stock(page);
  await page.evaluate(() => { const d = (window as any).__dttm; Object.assign(d.S.run.bag.find((t: any) => !t.spirit && t.suit === 'coin' && t.rank === 1), { enh: 'iron', edition: 'lacquer', seal: 'jade' }); d.render(); });
};

describe('the window that erases a tile, from the keyboard', () => {
  for (const key of ['Enter', 'Space'] as const) {
    it(`${key} opens it on no tile, and erases the one tile it is pressed on`, async () => {
      const page = await marketPage(s);
      await eraserStock(page);
      const before = await eraser(page);
      await tabTo(page, 'eraser');
      await hold(page, key);
      expect(await eraser(page), 'held, it opens').toEqual({ ...before, modal: 'eraser', on: 'window' });
      await page.keyboard.press(key); await page.keyboard.press(key);
      expect(await eraser(page), 'pressed again, it erases nothing').toEqual({ ...before, modal: 'eraser', on: 'window' });
      const all = await eraseTiles(page);
      expect(all.every((t) => t.role === 'button' && t.tab === 0 && t.pressed === 'false')).toBe(true);
      expect(all.map((t) => t.name)).toContain('1 of Coins, Iron, Lacquered, Jade Seal');
      await page.keyboard.press('Tab');
      expect((await eraser(page)).on).toBe(`erase ${all[0].id}`);
      expect(await page.evaluate(() => { const c = getComputedStyle(document.activeElement!); return `${c.outlineStyle} ${c.outlineWidth}`; })).toBe('solid 3px');
      await page.keyboard.press('Tab');
      await page.evaluate(() => (window as any).__dttm.render());
      expect((await eraser(page)).on, 'the focus survives a redraw').toBe(`erase ${all[1].id}`);
      await hold(page, key);
      await page.waitForFunction(() => !document.querySelector('.sf-fx')); // (it is rubbed out first: erase-fx.ts)
      const after = { bag: before.bag - 1, used: true, gold: before.gold - 3, modal: null, on: 'bag' };
      expect(await eraser(page), 'held, it erases one, and the focus is on nothing that spends').toEqual(after);
      expect(await page.evaluate((id) => (window as any).__dttm.S.run.bag.some((t: any) => t.id === id), all[1].id)).toBe(false);
      await page.keyboard.press(key);
      expect(await eraser(page), 'one more press only opens the Bag').toEqual({ ...after, modal: 'bag', on: '' });
      await page.context().close();
    });
  }

  it('Tab goes round inside it both ways, in view, and Escape or Close goes back to the button', async () => {
    const page = await marketPage(s, { width: 844, height: 390 });
    await eraserStock(page);
    // A big bag on a small screen: the window has to scroll.
    await page.evaluate(() => { const d = (window as any).__dttm, bag = d.S.run.bag; bag.push(...bag.filter((t: any) => !t.spirit).flatMap((t: any) => [1, 2].map((n) => ({ ...t, id: t.id + n * 10000 })))); d.render(); });
    const before = await eraser(page);
    await tabTo(page, 'eraser');
    await page.keyboard.press('Enter');
    expect(await page.$eval('.erase-sheet', (e) => e.scrollHeight - e.clientHeight)).toBeGreaterThan(50);
    const want = [...(await eraseTiles(page)).map((t) => `erase ${t.id}`), 'close'];
    const seen: string[] = [];
    for (let i = 0; i < want.length; i++) {
      await page.keyboard.press('Tab');
      seen.push((await eraser(page)).on);
      // Not under the Close button that is pinned to the foot of the window, nor off its edge.
      expect(await page.evaluate(() => { const b = document.activeElement!.getBoundingClientRect(); return [b.top + 2, b.bottom - 2].every((y) => document.activeElement!.contains(document.elementFromPoint(b.left + b.width / 2, y))); }), `${seen[i]} in view`).toBe(true);
    }
    expect(seen).toEqual(want);
    await page.keyboard.press('Tab');
    expect((await eraser(page)).on, 'round to the first').toBe(want[0]);
    await page.keyboard.press('Shift+Tab');
    expect((await eraser(page)).on, 'and back to the last').toBe('close');
    await page.keyboard.press('Enter');
    expect(await eraser(page), 'Close').toEqual({ ...before, on: 'eraser' });
    for (const tabs of [0, 3]) {
      await page.keyboard.press('Enter');
      for (let i = 0; i < tabs; i++) await page.keyboard.press('Tab');
      await page.keyboard.press('Escape');
      expect(await eraser(page), `Escape after ${tabs} Tabs`).toEqual({ ...before, on: 'eraser' });
    }
    await page.context().close();
  });

  it('the mouse erases as before, and Tab comes into a window the mouse opened', async () => {
    const page = await marketPage(s);
    await eraserStock(page);
    const before = await eraser(page);
    await page.click('[data-act="eraser"]');
    expect(await eraser(page), 'a click moves no focus').toEqual({ ...before, modal: 'eraser', on: '' });
    await page.keyboard.press('Tab');
    expect((await eraser(page)).on).toBe(`erase ${(await eraseTiles(page))[0].id}`);
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))); // a controller's X
    expect((await eraser(page)).bag).toBe(before.bag);
    await page.click('.erase-sheet .tile >> nth=2');
    await page.waitForFunction(() => !document.querySelector('.sf-fx'));
    expect(await eraser(page)).toEqual({ bag: before.bag - 1, used: true, gold: before.gold - 3, modal: null, on: '' });
    await page.context().close();
  });

  it('the Bag only shows its tiles: a click there does nothing, and they are no stop', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.ui.modal = 'bag'; d.render(); });
    expect(await page.$$eval('.sheet.bag .tile', (ts) => ts.length > 0 && ts.every((t) => (t as HTMLElement).tabIndex === -1 && !(t as HTMLElement).dataset.act))).toBe(true);
    await page.context().close();
  });
});

describe('the Fortunes held in the market, from the keyboard', () => {
  for (const key of ['Enter', 'Space'] as const) {
    for (const what of ['use-fortune', 'sell-fortune'] as const) {
      it(`${key} on ${what} goes on to the next Fortune, then to the wares`, async () => {
        const page = await marketPage(s);
        await stock(page);
        await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.fortunes = ['star_shower', 'star_shower', 'star_shower']; d.render(); });
        const left = () => page.evaluate(() => (window as any).__dttm.S.run.fortunes.length);
        // The middle one: the one after it takes its place. Then the last: the one before it. Then the only one: a ware.
        for (const [i, to, n] of [[1, 'fortune 1', 2], [1, 'fortune 0', 1], [0, 'ware 0', 0]] as const) {
          await tabTo(page, `fortune ${i}`);
          await page.keyboard.press(key);
          expect(await at(page), 'opening one keeps the focus on it').toBe(`fortune ${i}`);
          await page.keyboard.press('Escape');
          expect(await at(page), 'and so does closing it').toBe(`fortune ${i}`);
          await page.keyboard.press(key);
          await page.keyboard.press('Tab');
          expect(await at(page), 'its box comes right after it').toBe(`use-fortune ${i}`);
          if (what === 'sell-fortune') await page.keyboard.press('Tab');
          expect(await at(page)).toBe(`${what} ${i}`);
          await hold(page, key);
          expect(await left(), 'held, one goes').toBe(n);
          expect(await at(page)).toBe(to);
          expect(await page.evaluate(() => (window as any).__dttm.S.ui.fortune), 'and the next is not opened').toBe(-1);
        }
        const before = await state(page);
        await page.keyboard.press(key);
        expect(await state(page), 'one more press only shows the ware').toEqual({ ...before, ware: '0' });
        await page.context().close();
      });
    }
  }

  it('Tab goes on from an open Fortune\'s box to what follows its Fortune, and the mouse moves no focus', async () => {
    const page = await marketPage(s);
    await stock(page);
    await page.evaluate(() => { const d = (window as any).__dttm; d.S.run.fortunes = ['star_shower', 'star_shower']; d.render(); });
    await tabTo(page, 'fortune 0');
    await page.keyboard.press('Enter');
    const seen: string[] = [];
    for (let i = 0; i < 3; i++) { await page.keyboard.press('Tab'); seen.push(await at(page)); }
    expect(seen).toEqual(['use-fortune 0', 'sell-fortune 0', 'fortune 1']);
    await page.keyboard.press('Escape');
    await page.click('.fortune[data-i="0"]');
    await page.click('[data-act="sell-fortune"]');
    expect(await page.evaluate(() => (window as any).__dttm.S.run.fortunes.length)).toBe(1);
    expect(await at(page)).toBe('');
    await page.context().close();
  });
});
