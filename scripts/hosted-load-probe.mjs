// How long the hosted single file takes on a phone: serves it over HTTP and, in Chromium with a phone viewport, 4x CPU
// slowdown and a throttled network, reports the time to the first paint of the loading screen (#boot) and the time until the
// main menu is in the page ([data-act="setup"]).
// Usage: node scripts/hosted-load-probe.mjs [file.html]   (default dist-single/debt-to-the-moon.html)
//        Build one first: npm run build:single -- dist-single/debt-to-the-moon.html
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';

const file = process.argv[2] ?? 'dist-single/debt-to-the-moon.html';
const html = readFileSync(file);
const LINKS = [
  { name: '9 Mbps', kbps: 9000 },
  { name: '1.6 Mbps', kbps: 1600 },
];
const LATENCY_MS = 150;
const CPU_RATE = 4;

const server = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': html.length });
  res.end(html);
}).listen(0);
const port = server.address().port;

const browser = await chromium.launch();
console.log(`${file} (${(html.length / 1048576).toFixed(2)} MB raw), ${LATENCY_MS} ms latency, ${CPU_RATE}x CPU slowdown, 844x390 phone`);
for (const link of LINKS) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: LATENCY_MS, downloadThroughput: link.kbps * 1000 / 8, uploadThroughput: link.kbps * 1000 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_RATE });
  const t0 = Date.now();
  let paint = null;
  const menu = page.waitForSelector('[data-act="setup"]', { state: 'attached', timeout: 180000 }).then(() => Date.now() - t0);
  page.goto(`http://localhost:${port}/`, { waitUntil: 'commit' }).catch(() => {});
  // First paint of our own content: the loading screen when the page has one, else whatever first paint the browser reports.
  const poll = (async () => {
    while (paint === null && Date.now() - t0 < 180000) {
      const p = await page.evaluate(() => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? null).catch(() => null);
      if (p !== null) paint = Math.round(p);
      else await new Promise((r) => setTimeout(r, 100));
    }
  })();
  const toMenu = await menu.catch(() => null);
  await poll;
  console.log(`${link.name}: first contentful paint ${paint === null ? 'none' : (paint / 1000).toFixed(1) + ' s'}, menu ${toMenu === null ? 'timeout' : (toMenu / 1000).toFixed(1) + ' s'}`);
  await ctx.close();
}
await browser.close();
server.close();
