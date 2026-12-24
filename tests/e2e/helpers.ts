// Shared by the browser tests: build and serve the game, and get a page open on a Night Market with a known stock.
import { build, preview, type PreviewServer } from 'vite';
import { chromium, type Browser, type Page } from 'playwright';

export type Dttm = {
  S: { run: { phase: string; shop: Record<string, unknown>[]; gold: number; fortunes: string[]; pack: unknown }; ui: Record<string, unknown> };
  render: () => void; rollShop: (r: unknown) => Record<string, unknown>[]; FORTUNES: { id: string }[];
};

export interface Served { url: string; browser: Browser; close: () => Promise<void> }

export async function serve(outDir: string, args: string[] = []): Promise<Served> {
  await build({ logLevel: 'silent', build: { outDir, emptyOutDir: true } });
  const server: PreviewServer = await preview({ logLevel: 'silent', build: { outDir }, preview: { port: 0 } });
  const url = (server.resolvedUrls?.local[0] ?? '').replace(/\/$/, '');
  const browser = await chromium.launch({ args });
  return { url, browser, close: async () => { await browser.close(); await new Promise<void>((r) => server.httpServer.close(() => r())); } };
}

/** A run standing in its first market with $99, two Fortunes held, and a Fortune Pack and a Tile Pack for sale after the stalls. */
export async function marketPage(s: Served, opts: { width?: number; height?: number; init?: string } = {}): Promise<Page> {
  const ctx = await s.browser.newContext({ viewport: { width: opts.width ?? 1280, height: opts.height ?? 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  if (opts.init) await page.addInitScript(opts.init);
  await page.goto(`${s.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  await page.addStyleTag({ content: '#toast-root, #coach-root { display: none !important; }' });
  await page.evaluate(() => {
    const d = (window as unknown as { __dttm: Dttm }).__dttm;
    const r = d.S.run;
    r.gold = 99;
    r.fortunes = [d.FORTUNES[0].id, d.FORTUNES[1].id];
    r.shop = [...d.rollShop(r), { kind: 'pack', packKind: 'fortune', big: false, cost: 4, sold: false }, { kind: 'pack', packKind: 'tile', big: false, cost: 4, sold: false }];
    r.phase = 'shop';
    d.render();
  });
  await page.waitForSelector('.screen.shop');
  return page;
}

/** A Collector's round opens with their entrance, which holds all input: skip it (after the dither wipe, if one is
 *  running). Does nothing when there is none. */
export async function skipEntrance(page: Page): Promise<void> {
  await page.waitForFunction(() => !document.querySelector('canvas.wipe'));
  await page.evaluate(() => document.querySelector<HTMLElement>('#ent')?.click());
}
