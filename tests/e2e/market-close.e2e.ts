// Esc (a controller's B) closes whatever description box is open, and poking Wilbur redraws only his bubble.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serve, marketPage, type Dttm, type Served } from './helpers';

let s: Served;
beforeAll(async () => { s = await serve('dist-e2e-close'); }, 120_000);
afterAll(async () => { await s?.close(); });

describe('Night Market descriptions', () => {
  it('Esc closes a ware, a Fortune and a Spirit/trinket details box', async () => {
    const page = await marketPage(s);
    const open = () => page.evaluate(() => document.querySelectorAll('.ware-pop, .fortune-panel, #tip-root.show').length);
    await page.locator('.screen.shop [data-act="ware"]').first().click({ force: true });
    expect(await open()).toBeGreaterThan(0);
    await page.keyboard.press('Escape');
    expect(await open()).toBe(0);
    const fortune = page.locator('[data-act="fortune"]').first();
    if (await fortune.count()) {
      await fortune.click({ force: true });
      expect(await open()).toBeGreaterThan(0);
      await page.keyboard.press('Escape');
      expect(await open()).toBe(0);
    }
    const slot = page.locator('[data-act="spirit-slot"]').first();
    if (await slot.count()) {
      await slot.click({ force: true });
      expect(await open()).toBeGreaterThan(0);
      await page.keyboard.press('Escape');
      expect(await open()).toBe(0);
    }
  }, 120_000);

  it('hovering a good that was bought shows no description, on its slot or its tile', async () => {
    const page = await marketPage(s);
    const tipAfterHover = async (kind: string) => {
      await page.mouse.move(2, 2);
      await page.locator(`.stall .ware.t-${kind}`).first().hover({ force: true });
      return page.evaluate(() => document.querySelectorAll('#tip-root.show').length);
    };
    // Stock a trinket (its slot has the description) and a tile or Spirit (its picture has its own).
    await page.evaluate(() => {
      const d = (window as unknown as { __dttm: Dttm }).__dttm;
      const has = (...kinds: string[]) => d.S.run.shop.some((it) => kinds.includes(it.kind as string));
      for (let n = 0; n < 500 && !(has('trinket') && has('tile', 'spirit')); n++) d.S.run.shop = d.rollShop(d.S.run);
      d.render();
    });
    expect(await tipAfterHover('trinket')).toBe(1); // still for sale: described
    const buy = async (i: number) => {
      await page.locator(`.stall [data-act="ware"][data-i="${i}"]`).click({ force: true });
      await page.locator(`[data-act="buy"][data-i="${i}"]`).click({ force: true });
    };
    const kinds = await page.evaluate(() => (window as unknown as { __dttm: Dttm }).__dttm.S.run.shop.map((it) => it.kind as string).filter((k) => k !== 'pack'));
    for (let i = 0; i < kinds.length; i++) {
      await buy(i);
      const ware = page.locator('.stall .ware-slot').nth(i);
      expect(await ware.getAttribute('class')).toContain('sold');
      await page.mouse.move(2, 2);
      await ware.locator('.ware-art').hover({ force: true });
      expect(await page.locator('#tip-root.show').count(), kinds[i]).toBe(0);
    }
  }, 120_000);

  it('Wilbur is drawn once, in his stall', async () => {
    const page = await marketPage(s);
    // (behind the counter of his stall: see stall.css)
    const where = await page.evaluate(() => [...document.querySelectorAll('.merchant-bubble')].map((e) => `${e.parentElement?.className} in ${e.parentElement?.parentElement?.className}`));
    expect(where).toEqual(['merchant-slot in stall-back']);
  }, 120_000);

  it('a sold good stays solid, in front of Wilbur', async () => {
    const page = await marketPage(s);
    await page.evaluate(() => {
      const d = (window as unknown as { __dttm: Dttm }).__dttm;
      d.S.run.shop[0].sold = true;
      d.render();
    });
    const seen = await page.locator('.stall .ware-slot.sold .ware-art').first().evaluate((art) => {
      let opacity = 1;
      for (let el: Element | null = art; el && !el.matches('.stall'); el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity);
      const face = document.querySelector('.merchant-pic')!.getBoundingClientRect(), a = art.getBoundingClientRect();
      const x = (Math.max(face.left, a.left) + Math.min(face.right, a.right)) / 2, y = (a.top + Math.min(face.bottom, a.bottom)) / 2;
      return { opacity, overlaps: a.top < face.bottom && a.left < face.right, onTop: !!document.elementFromPoint(x, y)?.closest('.ware-slot.sold') };
    });
    expect(seen).toEqual({ opacity: 1, overlaps: true, onTop: true });
  }, 120_000);

  it('poking Wilbur changes his line without redrawing the rest of the market', async () => {
    const page = await marketPage(s);
    await page.evaluate(() => { for (const el of document.querySelectorAll('.screen.shop .ware-slot, .screen.shop .btn')) (el as unknown as { __kept: boolean }).__kept = true; });
    await page.locator('.merchant-pic').click({ force: true }); // on tap: the first poke shows his line
    const before = await page.locator('.merchant-bubble p').innerText();
    for (let i = 0; i < 4; i++) await page.locator('.merchant-pic').click({ force: true });
    const after = await page.locator('.merchant-bubble p').innerText();
    expect(after).not.toBe(before);
    const lost = await page.evaluate(() => [...document.querySelectorAll('.screen.shop .ware-slot, .screen.shop .btn')].filter((el) => !(el as unknown as { __kept?: boolean }).__kept).length);
    expect(lost).toBe(0);
  }, 120_000);

  it('clicking wares updates the market in place (no whole-screen rebuild)', async () => {
    const page = await marketPage(s);
    await page.evaluate(() => { for (const el of document.querySelectorAll('.screen.shop *')) (el as unknown as { __kept: boolean }).__kept = true; });
    const n = await page.evaluate(() => document.querySelectorAll('.screen.shop *').length);
    for (const i of [0, 1, 4, 0]) {
      await page.locator('.screen.shop [data-act="ware"]').nth(i).click({ force: true });
      const lost = await page.evaluate(() => [...document.querySelectorAll('.screen.shop img, .screen.shop .ware-slot, .screen.shop .mkt-main')].filter((el) => !(el as unknown as { __kept?: boolean }).__kept).map((e) => e.className || e.tagName));
      expect(lost, `after clicking ware ${i + 1}`).toEqual([]);
    }
    expect(n).toBeGreaterThan(50);
  }, 120_000);

  it('a scale that broke stays broken when the screen is redrawn (the success window opens over it)', async () => {
    const page = await marketPage(s);
    const cls = await page.evaluate(() => {
      const d = (window as unknown as { __dttm: { S: { run: { phase: string; score: number; target: number } }; render: () => void } }).__dttm;
      d.S.run.phase = 'play'; d.S.run.score = Math.ceil(d.S.run.target * 2); d.render();
      return document.querySelector('.pscale')?.className ?? 'none';
    });
    expect(cls).toContain('broke');
    expect(cls).toContain('settled');
    expect(cls).not.toContain('is-paid');
  }, 120_000);

  it('The Funhouse turns the Loom round: the tile lands where you click and shows there', async () => {
    const page = await marketPage(s);
    const out = await page.evaluate(() => {
      type R = { phase: string; hour: number; bossId: string; tallied?: number; hand: { id: number }[]; grid: ({ id: number } | null)[]; sealed?: unknown };
      const d = (window as unknown as { __dttm: { S: { run: R; ui: { selected: number[] } }; render: () => void } }).__dttm;
      const r = d.S.run;
      r.phase = 'play'; r.hour = 2; r.bossId = 'funhouse'; r.tallied = 0; r.grid = Array(9).fill(null); d.S.ui.selected = [r.hand[0].id];
      d.render();
      document.querySelector<HTMLElement>('#ent')?.click(); // skip the Collector's entrance (see skipEntrance in helpers.ts)
      (document.querySelector('[data-cell="0"]') as HTMLElement).click();
      return { atVisual0: !!document.querySelector('[data-cell="0"] .tile'), logical: r.grid.findIndex((t) => t !== null) };
    });
    expect(out.atVisual0).toBe(true);
    expect(out.logical).toBe(8);
  }, 120_000);
});
