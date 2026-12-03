// Desktop app self-update, shown in the game instead of done silently.
//
// On launch the app asks the releases page for a newer version. If there is one, a banner shows the
// download's progress (the Linux AppImage is ~150 MB, so this can take a minute), then offers
// "Restart now". If the game is closed mid-download, the next launch simply starts it again.
// Failures are shown too, so a broken update is visible rather than silently skipped.
// The main menu also has "Check for updates".
import { inApp } from './native';

type Phase = 'idle' | 'checking' | 'none' | 'downloading' | 'ready' | 'error';
let phase: Phase = 'idle';
let version = '';
let pct = 0;
let error = '';
let dismissed = false;
let banner: HTMLElement | null = null;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function paint(): void {
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'update-banner';
    banner.setAttribute('role', 'status');
    banner.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-upd]');
      if (!b) return;
      if (b.dataset.upd === 'restart') void restart();
      if (b.dataset.upd === 'retry') void checkForUpdates(true);
      if (b.dataset.upd === 'hide') { dismissed = true; paint(); }
    });
    document.body.appendChild(banner);
  }
  const show = !dismissed && (phase === 'downloading' || phase === 'ready' || phase === 'error' || phase === 'none' || phase === 'checking');
  banner.hidden = !show;
  if (!show) return;
  banner.className = `upd-${phase}`;
  banner.innerHTML =
    phase === 'checking' ? '<span>Checking for updates…</span>'
    : phase === 'none' ? '<span>You have the latest version.</span><button data-upd="hide">OK</button>'
    : phase === 'downloading' ? `<span>Downloading update ${esc(version)}… ${pct}%</span><i class="upd-bar"><b style="width:${pct}%"></b></i><small>Keep playing; it installs when done.</small>`
    : phase === 'ready' ? `<span>Update ${esc(version)} is ready.</span><button class="primary" data-upd="restart">Restart now</button><button data-upd="hide">Later</button>`
    : `<span>Update failed: ${esc(error)}</span><button data-upd="retry">Try again</button><button data-upd="hide">Dismiss</button>`;
}

async function restart(): Promise<void> {
  const { relaunch } = await import('@tauri-apps/plugin-process');
  await relaunch();
}

/** Look for a newer release, download and install it with progress. `manual` also reports "up to date". */
export async function checkForUpdates(manual = false): Promise<void> {
  if (!inApp || phase === 'checking' || phase === 'downloading' || phase === 'ready') { if (phase === 'ready') { dismissed = false; paint(); } return; }
  dismissed = false;
  phase = 'checking';
  if (manual) paint();
  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const update = await check();
    if (!update) {
      phase = manual ? 'none' : 'idle';
      paint();
      if (manual) setTimeout(() => { if (phase === 'none') { phase = 'idle'; paint(); } }, 4000);
      return;
    }
    version = update.version;
    phase = 'downloading';
    pct = 0;
    paint();
    let total = 0, got = 0;
    await update.downloadAndInstall((ev) => {
      if (ev.event === 'Started') total = ev.data.contentLength ?? 0;
      else if (ev.event === 'Progress') {
        got += ev.data.chunkLength;
        const p = total ? Math.min(99, Math.floor((got / total) * 100)) : 0;
        if (p !== pct) { pct = p; paint(); }
      }
    });
    phase = 'ready';
    paint();
  } catch (e) {
    // No network at launch is normal: only report it when the player asked.
    error = e instanceof Error ? e.message : String(e);
    // The releases page answered but has no usable update file: the newest release is still being
    // built, or none is published. That means nothing newer is available, not that something broke.
    if (!version && /valid release JSON/i.test(error)) {
      phase = manual ? 'none' : 'idle';
      paint();
      if (manual) setTimeout(() => { if (phase === 'none') { phase = 'idle'; paint(); } }, 4000);
      return;
    }
    phase = manual || version ? 'error' : 'idle';
    paint();
  }
}

/** Start the launch-time check a moment after the game has drawn. */
export function initUpdater(): void {
  if (!inApp || import.meta.env.DEV) return;
  setTimeout(() => void checkForUpdates(false), 1500);
}
