// Opens the Steam test build and checks that the game really runs in it: `npm run smoke` (after `npm run build` in the
// main folder), or `npm run smoke -- <packaged app> [switches]`. It uses a throwaway save folder and no network.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { _electron } = createRequire(path.join(here, '..', 'package.json'))('playwright');
const packaged = process.argv[2];
const data = mkdtempSync(path.join(tmpdir(), 'dttm-smoke-'));
const args = [...process.argv.slice(3), '--windowed', '--host-resolver-rules=MAP * ~NOTFOUND'];
if (process.platform === 'linux' && (process.getuid?.() === 0 || process.env.CI)) args.unshift('--no-sandbox'); // cloud machines only

const open = async () => {
  const app = await _electron.launch({
    ...(packaged ? { executablePath: path.resolve(packaged), args } : { executablePath: createRequire(import.meta.url)('electron'), args: [here, ...args] }),
    env: { ...process.env, DTTM_USER_DATA: data, DTTM_E2E: '1' },
  });
  const page = await app.firstWindow();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  return { app, page, errors };
};

try {
  let { app, page, errors } = await open();
  await page.waitForFunction(() => /Steam/.test(document.querySelector('.ver')?.textContent ?? ''));
  console.log('title screen:', await page.textContent('.ver'));
  assert.equal(await page.locator('[data-act="update-check"]').count(), 0, 'no self-updater here');
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.handbar');
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
  // Lay a tile and Tally: the game's first achievement.
  await page.evaluate(() => { document.querySelector('#coach-root')?.remove(); });
  await page.keyboard.press('1');
  await page.keyboard.press('S');
  await page.keyboard.press('T');
  await page.waitForFunction(() => window.__dttm.S.profile.achievements.includes('ACH_FIRST_TALLY'), undefined, { timeout: 30_000 });
  console.log('first Tally earned its achievement');
  assert.equal(await page.evaluate(() => typeof window.require), 'undefined', 'the page has no access to the computer');
  await app.close();
  assert.deepEqual(errors.filter((e) => !/ERR_NAME_NOT_RESOLVED|ERR_INTERNET/.test(e)), []);

  // Progress is still there next time.
  ({ app, page } = await open());
  assert.ok(await page.evaluate(() => window.__dttm.S.profile.achievements.includes('ACH_FIRST_TALLY')), 'progress is kept');
  console.log('progress kept after a restart');
  await page.click('[data-act="quit"]');
  await app.waitForEvent('close');
  console.log('Quit works\n' + readFileSync(path.join(data, 'steam-test.log'), 'utf8'));
} finally {
  rmSync(data, { recursive: true, force: true });
}
