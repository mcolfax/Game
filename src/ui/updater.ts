// Desktop app self-update. Nobody has to ask for it, and a failure is never silent.
//
// 1. At launch (checkAtLaunch) the game looks for a newer version, trying again for a while if it can't get through (a
//    Steam Deck's Wi-Fi is often still waking up). Only the first moment of that holds the screen back: main.ts carries on
//    to the studio card and the loading screen, and installs an update found by then on the loading screen (applyAtLaunch).
// 2. While the game stays open (initUpdater) the same check repeats quietly in the background. A found update
//    downloads while the player keeps playing, then a banner offers "Restart now" (runs are saved, so Later is safe).
// 3. "Check for updates" in the menus (checkNow) does the same at once, and says what it found.
//
// Every failure goes to the diagnostics as `update-failed`. The player sees one when they asked for the check, or when an
// update was found but could not be downloaded or installed; a background check that can't get through stays quiet.
import { inTauri } from './native';
import { setBootStatus } from './boot';
import { markClosing, record } from './diag';

/** How long the launch check may hold back the first screen. After this it goes on behind the studio card and loading screen. */
export const LAUNCH_HOLD_MS = 3000;
const LAUNCH_GIVE_UP_MS = 10_000;         // the launch check keeps trying this long in all (about as long as those screens last)
const RETRY_MS = 1000;                    // pause between its tries
const CHECK_TIMEOUT_MS = 8000;            // one try of any check
const FIRST_POLL_MS = 30 * 1000;          // first background check, shortly after the menu appears
const POLL_MS = 20 * 60 * 1000;           // then every 20 minutes
const FOCUS_RECHECK_MS = 10 * 60 * 1000;  // and when the window comes back to the front after this long
const NOTE_MS = 4000;                     // "You have the latest version" goes away by itself

type Phase = 'idle' | 'checking' | 'none' | 'downloading' | 'ready' | 'error';
let phase: Phase = 'idle';
let version = '';
let pct = 0;
let error = '';
let asked = false;      // the player pressed "Check for updates", so this check reports whatever happens
let dismissed = false;
let banner: HTMLElement | null = null;
let lastCheck = 0;
let bootUpdating = false;

const enabled = inTauri && !import.meta.env.DEV;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const errorText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Tell the diagnostics that an update step failed (docs/diagnostics.md, `update-failed`). */
function report(stage: 'launch-check' | 'launch-install' | 'check' | 'install', e: unknown, detail: Record<string, unknown> = {}): void {
  console.warn(`update ${stage}:`, e);
  record('update-failed', `${stage}: ${errorText(e)}`, { detail: { stage, online: navigator.onLine, ...detail } });
}

/** True while an update downloads on the loading screen (which must not give up on it). */
export function isBootUpdating(): boolean { return bootUpdating; }

// The buttons are `data-act`, like every other in the game (main.ts handles them), so the controller can reach them.
function paint(): void {
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'update-banner';
    banner.setAttribute('role', 'status');
    document.body.appendChild(banner);
  }
  const show = !dismissed && phase !== 'idle' && (phase !== 'checking' || asked);
  banner.hidden = !show;
  if (!show) { banner.innerHTML = ''; return; }
  const hide = (label: string) => `<button data-act="update-hide">${label}</button>`;
  banner.className = `upd-${phase}`;
  banner.innerHTML =
    phase === 'checking' ? '<span>Checking for updates…</span>'
    : phase === 'none' ? '<span>You have the latest version.</span>'
    : phase === 'downloading' ? `<span>Downloading update ${esc(version)}… ${pct}%</span><i class="upd-bar"><b style="width:${pct}%"></b></i><small>Keep playing; it installs when done.</small>`
    : phase === 'ready' ? `<span>Update ${esc(version)} is ready.</span><button class="primary" data-act="update-restart">Restart now</button>${hide('Later')}`
    : `<span>${version ? `Update ${esc(version)} didn’t install.` : 'Couldn’t check for updates.'}</span><button class="primary" data-act="update-check">Try again</button>${hide('Dismiss')}<small>${esc(error.length > 160 ? error.slice(0, 159) + '…' : error)}</small>`;
}

/** The banner's Later / Dismiss. */
export function hideUpdate(): void {
  dismissed = true;
  if (phase === 'error') { phase = 'idle'; version = ''; }
  paint();
}

/** The banner's Restart now. */
export async function restartToUpdate(): Promise<void> {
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
 * The very first thing the app does: look for a newer release, trying again until LAUNCH_GIVE_UP_MS if it can't get
 * through. Returns it if there is one, else null (nothing newer, no connection, or not the desktop app). Never throws.
 */
export async function checkAtLaunch(): Promise<Pending> {
  if (!enabled) return null;
  const t0 = Date.now();
  lastCheck = t0;
  for (let tries = 1; ; tries++) {
    try {
      const { check } = await import('@tauri-apps/plugin-updater');
      return await check({ timeout: Math.min(CHECK_TIMEOUT_MS, Math.max(1000, LAUNCH_GIVE_UP_MS - (Date.now() - t0))) });
    } catch (e) {
      if (Date.now() - t0 + RETRY_MS >= LAUNCH_GIVE_UP_MS) {
        report('launch-check', e, { tries, ms: Date.now() - t0 });
        return null; // play on: the background check tries again soon
      }
      await wait(RETRY_MS);
    }
  }
}

/** Download and install the update found at launch on the loading screen, then relaunch into it. Returns only if that failed. */
export async function applyAtLaunch(update: NonNullable<Pending>): Promise<void> {
  bootUpdating = true;
  try {
    setBootStatus(`Updating to ${update.version}…`, 0);
    await install(update, (p) => setBootStatus(`Updating to ${update.version}… ${p}%`, p));
    setBootStatus('Restarting…', 100);
    await restartToUpdate();
    await wait(6000); // relaunch normally ends the app here; if it didn't, carry on
  } catch (e) {
    report('launch-install', e, { to: update.version });
    setBootStatus('The update didn’t install. Starting the game…');
  } finally {
    bootUpdating = false;
  }
}

/** One check; downloads a found update and raises the banner when it is ready. */
async function runCheck(): Promise<void> {
  if (!enabled || bootUpdating || phase === 'checking' || phase === 'downloading' || phase === 'ready') return;
  phase = 'checking';
  version = '';
  lastCheck = Date.now();
  paint();
  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check({ timeout: CHECK_TIMEOUT_MS });
    if (!update) {
      phase = asked ? 'none' : 'idle';
      if (asked) setTimeout(() => { if (phase === 'none') { phase = 'idle'; paint(); } }, NOTE_MS);
      return;
    }
    version = update.version;
    pct = 0;
    dismissed = false;
    phase = 'downloading';
    paint();
    await install(update, (p) => { pct = p; paint(); });
    phase = 'ready';
    dismissed = false;
  } catch (e) {
    report(version ? 'install' : 'check', e, version ? { to: version, pct } : {});
    error = errorText(e);
    phase = version || asked ? 'error' : 'idle'; // the next poll tries again either way
  } finally {
    asked = false;
    paint();
  }
}

/** "Check for updates" in the menus, and the banner's Try again: check now and say what happened. */
export function checkNow(): void {
  dismissed = false;
  asked = true;
  paint(); // a check, download or finished update already there shows itself again
  if (phase === 'downloading' || phase === 'ready') asked = false;
  else void runCheck();
}

/** Start polling for updates once the game has loaded. */
export function initUpdater(): void {
  if (!enabled) return;
  setTimeout(() => void runCheck(), FIRST_POLL_MS);
  setInterval(() => void runCheck(), POLL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - lastCheck > FOCUS_RECHECK_MS) void runCheck();
  });
}
