// A Collector who hides the suits in your hand (the Fog, the Eclipse) hides everything else about those tiles too: an
// enhancement's glow or pane, an edition's frame, a seal and the light must not give away what the label leaves out.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, skipEntrance, type Served } from './helpers';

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
