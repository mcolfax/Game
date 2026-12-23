// The desktop app (Tauri) versus a browser: fullscreen and quitting work differently in each.
import { getCurrentWindow } from '@tauri-apps/api/window';

/** Running inside the desktop app (Mac, Windows, Linux / Steam Deck). */
export const inApp = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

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
  if (inApp) return getCurrentWindow().isFullscreen().catch(() => false);
  return !!document.fullscreenElement;
}

export async function setFullscreen(on: boolean): Promise<void> {
  try {
    if (inApp) return await getCurrentWindow().setFullscreen(on);
    if (on && !document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    if (!on && document.fullscreenElement) await document.exitFullscreen();
  } catch { /* refused (no user gesture, or inside a frame that doesn't allow it) */ }
}

/** Close the desktop app. */
export async function quitApp(): Promise<void> {
  if (inApp) await getCurrentWindow().close().catch(() => undefined);
}

/**
 * Save a printed card's picture in the desktop app, which asks where and writes the file itself
 * (src-tauri/src/save_image.rs): a download link does nothing on a Mac, and never tells the page how it went.
 * Resolves to the line to show.
 */
export async function saveInApp(blob: Blob, fileName: string): Promise<string> {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    const to = await invoke<{ file: string; folder: string } | null>('save_image', new Uint8Array(await blob.arrayBuffer()), { headers: { 'file-name': fileName } });
    return to ? `Saved as ${to.file}${to.folder ? ` in ${to.folder}` : ''}.` : 'Not saved.';
  } catch (err) {
    return `Could not save the picture${typeof err === 'string' ? `: ${err}` : ''}. Try again, or try Copy.`;
  }
}
