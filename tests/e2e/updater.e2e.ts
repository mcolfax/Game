// The desktop app's self-update (src/ui/updater.ts), with a stand-in for the Tauri shell: the launch check keeps trying while
// the network wakes up, failures are shown and recorded, and a controller can use the menu button and the banner.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => {
  // The updater is off in development builds, and vitest's NODE_ENV=test would make this one: build it as it ships.
  const env = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  try { srv = await serve('dist-e2e-updater'); } finally { process.env.NODE_ENV = env; }
});
afterAll(async () => { await srv?.close(); });

/** `checks`: what each update check answers, in turn (the last one repeats). `install`: whether installing works. */
type Shell = { checks: ('none' | 'fail' | 'found' | 'hang')[]; install?: 'ok' | 'fail' };
type Win = { __calls: string[]; __shell: Shell; __padDown: Record<number, boolean> };

const shellScript = (shell: Shell) => `
  window.__shell = ${JSON.stringify(shell)};
  window.__calls = [];
  window.__padDown = {};
  window.__cbs = {};
  let cb = 0;
  window.__TAURI_INTERNALS__ = {
    metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main', windowLabel: 'main' } },
    transformCallback: (f) => { window.__cbs[++cb] = f; return cb; },
    unregisterCallback: () => {},
    invoke: async (cmd) => {
      window.__calls.push(cmd);
      if (cmd === 'plugin:updater|check') {
        const s = window.__shell.checks;
        const what = s.length > 1 ? s.shift() : s[0];
        if (what === 'fail') throw 'error sending request';
        if (what === 'hang') return new Promise(() => {});
        return what === 'found' ? { rid: 1, currentVersion: '0.1.0', version: '99.0.0', rawJson: {} } : null;
      }
      if (cmd === 'plugin:updater|download_and_install' && window.__shell.install === 'fail') throw 'Permission denied (os error 13)';
      if (cmd === 'restart_app') return false;
      return null;
    },
  };
`;
const FAKE_PAD = `
  navigator.getGamepads = () => [{ connected: true, id: 'test pad', index: 0, mapping: 'standard',
    buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: !!window.__padDown[i], value: window.__padDown[i] ? 1 : 0 })), axes: [0, 0, 0, 0] }];
`;
const BTN = { A: 0, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };

async function open(shell: Shell, extra = ''): Promise<Page> {
  const ctx = await srv.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 201, body: '' })); // reports never leave the test
  const page = await ctx.newPage();
  await page.addInitScript(shellScript(shell) + extra);
  await page.goto(`${srv.url}/?e2e`);
  return page;
}
async function menu(page: Page): Promise<void> {
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  await page.waitForSelector('#boot', { state: 'detached' });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
}
async function tap(page: Page, b: number): Promise<void> {
  await page.evaluate((i) => { (window as unknown as Win).__padDown[i] = true; }, b);
  await page.waitForTimeout(90);
  await page.evaluate((i) => { (window as unknown as Win).__padDown[i] = false; }, b);
  await page.waitForTimeout(90);
}
const calls = (page: Page, cmd: string) => page.evaluate((c) => (window as unknown as Win).__calls.filter((x) => x === c).length, cmd);
const failures = (page: Page) => page.evaluate(() => (JSON.parse(localStorage.getItem('dttm_diag_v1') ?? '[]') as { kind: string; msg: string; detail: Record<string, unknown> }[]).filter((r) => r.kind === 'update-failed'));

const INSTALL = 'plugin:updater|download_and_install', RELAUNCH = 'plugin:process|restart', CHECK = 'plugin:updater|check';

describe('updates at launch', () => {
  it('a check that fails at first is tried again, and the update then installs and restarts the game', async () => {
    const page = await open({ checks: ['fail', 'fail', 'found'] });
    await page.waitForFunction((c) => (window as unknown as Win).__calls.includes(c), RELAUNCH, { timeout: 20_000 });
    expect(await calls(page, CHECK)).toBe(3);
    expect(await calls(page, INSTALL)).toBe(1);
    expect(await failures(page)).toEqual([]);
    await page.context().close();
  });

  it('a check that hangs does not hold the game back', async () => {
    const page = await open({ checks: ['hang'] });
    await page.waitForSelector('html:not(.pre) #studio', { timeout: 6000 });
    await menu(page);
    await page.context().close();
  });

  it('a check that never gets through is recorded, and the menu opens with no banner', async () => {
    const page = await open({ checks: ['fail'] });
    await menu(page);
    await page.waitForFunction(() => (localStorage.getItem('dttm_diag_v1') ?? '').includes('update-failed'));
    const f = await failures(page);
    expect(f[0].msg).toBe('launch-check: error sending request');
    expect(f[0].detail.tries).toBeGreaterThan(3);
    expect(await page.isVisible('#update-banner')).toBe(false);
    await page.context().close();
  });

  it('an install that fails is recorded and the game still opens', async () => {
    const page = await open({ checks: ['found', 'none'], install: 'fail' });
    await menu(page);
    expect((await failures(page)).map((r) => r.msg)).toEqual(['launch-install: Permission denied (os error 13)']);
    expect(await calls(page, INSTALL)).toBe(1);
    await page.context().close();
  });
});

describe('Check for updates', () => {
  it('says when there is nothing newer, when it could not check, and why an install failed', async () => {
    const page = await open({ checks: ['none'] });
    await menu(page);
    await page.click('.dawn-foot [data-act="update-check"]');
    await page.waitForSelector('#update-banner.upd-none');
    await page.waitForSelector('#update-banner', { state: 'hidden' });

    await page.evaluate(() => { (window as unknown as Win).__shell.checks = ['fail']; });
    await page.click('.dawn-foot [data-act="update-check"]');
    await page.waitForSelector('#update-banner.upd-error');
    expect(await page.textContent('#update-banner')).toContain('Couldn’t check for updates');

    await page.evaluate(() => { const s = (window as unknown as Win).__shell; s.checks = ['found']; s.install = 'fail'; });
    await page.click('#update-banner [data-act="update-check"]');
    await page.waitForFunction(() => document.querySelector('#update-banner')?.textContent?.includes('Permission denied'));
    expect(await page.textContent('#update-banner')).toContain('Update 99.0.0 didn’t install');
    expect((await failures(page)).map((r) => r.detail.stage)).toEqual(['check', 'install']);
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/error.png` });

    await page.click('#update-banner [data-act="update-hide"]');
    expect(await page.isVisible('#update-banner')).toBe(false);
    await page.context().close();
  });

  it('a controller reaches Restart now, over a sheet too, but never starts on it', async () => {
    const page = await open({ checks: ['none'] }, FAKE_PAD);
    await menu(page);
    await page.evaluate(() => { (window as unknown as Win).__shell.checks = ['found']; });
    await page.click('.dawn-foot [data-act="update-check"]');
    await page.waitForSelector('#update-banner.upd-ready');
    await tap(page, BTN.DOWN); // wakes the controller: the highlight appears
    expect(await page.$('#update-banner .pad-focus')).toBeNull();
    // The pause sheet (as Start opens it): walk up out of it to the banner.
    await page.evaluate(() => { const d = (window as unknown as { __dttm: { S: { ui: Record<string, unknown> }; render: () => void } }).__dttm; d.S.ui.modal = 'pause'; d.render(); });
    await page.waitForSelector('.sheet.pause');
    if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/pause.png` });
    await tap(page, BTN.UP);
    for (let n = 0; n < 8 && !(await page.$('#update-banner .pad-focus')); n++) await tap(page, BTN.UP);
    for (let n = 0; n < 2 && !(await page.$('[data-act="update-restart"].pad-focus')); n++) await tap(page, BTN.LEFT);
    expect(await page.$('[data-act="update-restart"].pad-focus')).not.toBeNull();
    await tap(page, BTN.A);
    await page.waitForFunction((c) => (window as unknown as Win).__calls.includes(c), RELAUNCH);
    await page.context().close();
  });
});
