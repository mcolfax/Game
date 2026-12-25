// The desktop app versus a browser: fullscreen and quitting work differently in each. There are two desktop apps: the
// released one (Tauri, src-tauri/) and the Steam test build (Electron, electron/, docs/steam-test.md).
import { getCurrentWindow } from '@tauri-apps/api/window';

export interface SteamStatus { connected: boolean; name: string; error: string }

/** What the Electron app offers the page (electron/preload.cjs). */
interface Desktop {
  isFullscreen(): Promise<boolean>;
  setFullscreen(on: boolean): Promise<void>;
  quit(): Promise<void>;
  saveImage(png: Uint8Array, fileName: string): Promise<{ file: string; folder: string } | { error: string } | null>;
  lastCleanExit(): Promise<number | null>;
  steamStatus(): Promise<SteamStatus>;
  unlock(ids: string[]): Promise<void>;
}
const electron = typeof window !== 'undefined' ? (window as unknown as { dttmDesktop?: Desktop }).dttmDesktop : undefined;

/** The Tauri app, which updates itself (updater.ts). Steam updates the other one. */
export const inTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Running inside a desktop app (Mac, Windows, Linux / Steam Deck). */
export const inApp = inTauri || !!electron;

/**
 * A handheld PC like the Steam Deck: the desktop app on Linux on a 1280×800 screen. It always runs
 * fullscreen (in Game Mode Steam owns the window), so there's no fullscreen toggle.
 */
export function isHandheld(): boolean {
  return inApp && /Linux/i.test(navigator.userAgent) && Math.max(screen.width, screen.height) === 1280 && Math.min(screen.width, screen.height) === 800;
}

/** Whether this device can go fullscreen at all (iPhones can't, from a web page). */
export function canFullscreen(): boolean {
  return inApp || !!document.fullscreenEnabled;
}

export async function isFullscreen(): Promise<boolean> {
  if (electron) return electron.isFullscreen().catch(() => false);
  if (inTauri) return getCurrentWindow().isFullscreen().catch(() => false);
  return !!document.fullscreenElement;
}

export async function setFullscreen(on: boolean): Promise<void> {
  try {
    if (electron) return await electron.setFullscreen(on);
    if (inTauri) return await getCurrentWindow().setFullscreen(on);
    if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (!on && document.fullscreenElement) await document.exitFullscreen();
  } catch { /* refused (no user gesture, or inside a frame that doesn't allow it) */ }
}

/** Close the desktop app. */
export async function quitApp(): Promise<void> {
  if (electron) await electron.quit().catch(() => undefined);
  else if (inTauri) await getCurrentWindow().close().catch(() => undefined);
}

/** When the desktop app last quit cleanly (milliseconds since 1970), if ever. */
export async function lastCleanExit(): Promise<number | null> {
  if (electron) return electron.lastCleanExit();
  const { invoke } = await import('@tauri-apps/api/core');
  return invoke<number | null>('last_clean_exit');
}

/** Pass earned achievements on to Steam. Does nothing outside the Steam build; repeats are harmless. */
export function unlockOnSteam(ids: string[]): void {
  if (electron && ids.length) void electron.unlock(ids).catch(() => undefined);
}

/** Whether Steam answered, for the title screen of the Steam build. Null anywhere else. */
export async function steamStatus(): Promise<SteamStatus | null> {
  return electron ? electron.steamStatus().catch(() => null) : null;
}

/**
 * Save a printed card's picture in the desktop app, which asks where and writes the file itself
 * (src-tauri/src/save_image.rs): a download link does nothing on a Mac, and never tells the page how it went.
 * Resolves to the line to show.
 */
export async function saveInApp(blob: Blob, fileName: string): Promise<string> {
  try {
    if (electron) {
      const res = await electron.saveImage(new Uint8Array(await blob.arrayBuffer()), fileName);
      if (res && 'error' in res) throw res.error;
      return res ? `Saved as ${res.file}${res.folder ? ` in ${res.folder}` : ''}.` : 'Not saved.';
    }
    const { invoke } = await import('@tauri-apps/api/core');
    const to = await invoke<{ file: string; folder: string } | null>('save_image', new Uint8Array(await blob.arrayBuffer()), { headers: { 'file-name': fileName } });
    return to ? `Saved as ${to.file}${to.folder ? ` in ${to.folder}` : ''}.` : 'Not saved.';
  } catch (err) {
    return `Could not save the picture${typeof err === 'string' ? `: ${err}` : ''}. Try again, or try Copy.`;
  }
}
