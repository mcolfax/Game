// Desktop app self-update. Nobody has to ask for it.
//
// 1. At launch (checkAtLaunch) a quick check runs BEFORE any screen is drawn. If there is a newer version it is
//    downloaded and installed on the loading screen (applyAtLaunch) and the app relaunches into it, so the studio
//    card is never shown twice. No network, or no newer release, just carries on to the studio card and menu.
// 2. While the game stays open (initUpdater) the same check repeats quietly in the background. A found update
//    downloads while the player keeps playing, then a banner offers "Restart now" (runs are saved, so Later is safe).
import { inApp } from './native';
import { setBootStatus } from './boot';
import { markClosing } from './diag';

const LAUNCH_CHECK_MS = 3000;             // the launch check is quick: it only delays the first screen this long if the network is slow
const CHECK_TIMEOUT_MS = 8000;            // background checks may take longer
const FIRST_POLL_MS = 90 * 1000;          // first background check, shortly after the menu appears
const POLL_MS = 20 * 60 * 1000;           // then every 20 minutes
const FOCUS_RECHECK_MS = 10 * 60 * 1000;  // and when the window comes back to the front after this long

type Phase = 'idle' | 'checking' | 'downloading' | 'ready';
let phase: Phase = 'idle';
let version = '';
let pct = 0;
let dismissed = false;
let banner: HTMLElement | null = null;
let lastCheck = 0;
let bootUpdating = false;

const enabled = inApp && !import.meta.env.DEV;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** True while the launch check or download is running (the loading screen must not give up on it). */
export function isBootUpdating(): boolean { return bootUpdating; }

function paint(): void {
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'update-banner';
    banner.setAttribute('role', 'status');
    banner.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-upd]');
      if (!b) return;
      if (b.dataset.upd === 'restart') void restart();
      if (b.dataset.upd === 'hide') { dismissed = true; paint(); }
    });
    document.body.appendChild(banner);
  }
  const show = !dismissed && (phase === 'downloading' || phase === 'ready');
  banner.hidden = !show;
  if (!show) return;
  banner.className = `upd-${phase}`;
  banner.innerHTML =
    phase === 'downloading' ? `<span>Downloading update ${esc(version)}… ${pct}%</span><i class="upd-bar"><b style="width:${pct}%"></b></i><small>Keep playing; it installs when done.</small>`
    : `<span>Update ${esc(version)} is ready.</span><button class="primary" data-upd="restart">Restart now</button><button data-upd="hide">Later</button>`;
}

async function restart(): Promise<void> {
  const { relaunch } = await import('@tauri-apps/plugin-process');
  markClosing(); // (or the next launch would report this restart as a crash)
  // On a Mac the native command reopens the .app through the system, so the Dock keeps one icon (relaunch()
  // starts the bare executable, which leaves a second tile). It returns false elsewhere, and we fall through.
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    if (await invoke<boolean>('restart_app')) return;
  } catch { /* fall back to the stock relaunch */ }
  await relaunch();
}

/** Download + install with a 0-99 progress callback. */
async function install(update: { downloadAndInstall: (cb: (ev: any) => void) => Promise<void> }, onPct: (p: number) => void): Promise<void> {
  let total = 0, got = 0, last = -1;
  await update.downloadAndInstall((ev) => {
    if (ev.event === 'Started') total = ev.data.contentLength ?? 0;
    // Downloaded: the Windows installer runs next and closes the game itself.
    else if (ev.event === 'Finished') markClosing();
    else if (ev.event === 'Progress') {
      got += ev.data.chunkLength;
      const p = total ? Math.min(99, Math.floor((got / total) * 100)) : 0;
      if (p !== last) { last = p; onPct(p); }
    }
  });
}

type Pending = Awaited<ReturnType<typeof import('@tauri-apps/plugin-updater')['check']>>;

/**
 * The very first thing the app does, before any screen is drawn: a quick look for a newer release.
 * Returns it if there is one, else null (nothing newer, offline, slow, or not the desktop app), so the
 * game carries on to the studio card as normal and players never see it twice.
 */
export async function checkAtLaunch(): Promise<Pending> {
  if (!enabled) return null;
  bootUpdating = true;
  lastCheck = Date.now();
  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check({ timeout: LAUNCH_CHECK_MS });
    if (!update) bootUpdating = false;
    return update;
  } catch (e) {
    // Offline, or the newest release is still being built: play on. The background check tries again later.
    console.warn('launch update check:', e);
    bootUpdating = false;
    return null;
  }
}

/** Download and install the update found at launch on the loading screen, then relaunch into it. Returns only if that failed. */
export async function applyAtLaunch(update: NonNullable<Pending>): Promise<void> {
  try {
    setBootStatus(`Updating to ${update.version}…`, 0);
    await install(update, (p) => setBootStatus(`Updating to ${update.version}… ${p}%`, p));
    setBootStatus('Restarting…', 100);
    await restart();
    await new Promise((r) => setTimeout(r, 6000)); // relaunch normally ends the app here; if it didn't, carry on
  } catch (e) {
    console.warn('launch update install:', e);
  } finally {
    bootUpdating = false;
  }
}

/** One quiet background check; downloads a found update and raises the banner when it is ready. */
async function backgroundCheck(): Promise<void> {
  if (!enabled || bootUpdating || phase !== 'idle') return;
  phase = 'checking';
  lastCheck = Date.now();
  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check({ timeout: CHECK_TIMEOUT_MS });
    if (!update) { phase = 'idle'; return; }
    version = update.version;
    pct = 0;
    dismissed = false;
    phase = 'downloading';
    paint();
    await install(update, (p) => { pct = p; paint(); });
    phase = 'ready';
    dismissed = false;
    paint();
  } catch (e) {
    console.warn('background update check:', e);
    phase = 'idle';
    version = '';
    paint(); // hides the banner; the next poll retries
  }
}

/** Start polling for updates once the game has loaded. */
export function initUpdater(): void {
  if (!enabled) return;
  setTimeout(() => void backgroundCheck(), FIRST_POLL_MS);
  setInterval(() => void backgroundCheck(), POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck > FOCUS_RECHECK_MS) void backgroundCheck();
  });
}
