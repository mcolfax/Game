// Steam, from the page's side: achievements and Steam Cloud, through the desktop app's commands (src-tauri/src/steam.rs).
//
// Everything here is a quiet no-op unless this is the Steam build (VITE_STEAM=1, see docs/steam.md) AND Steam is
// running, so the same code runs everywhere. Steam never blocks or breaks the game: any failure is swallowed.
import { invoke } from '@tauri-apps/api/core';
import { inApp } from './native';
import { saveProfile, setProfileSaveHook, type Profile } from '../game/profile';
import { mergeProfiles, sameProfile } from '../game/profile-merge';

/** This copy of the game was built for Steam (it never self-updates: Steam delivers updates). */
export const isSteamBuild = inApp && import.meta.env.VITE_STEAM === '1';

const CLOUD_FILE = 'profile.json';
const CLOUD_VERSION = 1;
const PUSH_DELAY_MS = 8000; // saves come in bursts (every round); upload once they settle

interface Status { available: boolean; cloud: boolean }
let status: Status = { available: false, cloud: false };
let ready = false; // the cloud copy has been merged in; until then local saves must not overwrite it
let pushTimer: ReturnType<typeof setTimeout> | undefined;
let latest: Profile | null = null;
let unlockedSent = new Set<string>();

/** Steam is connected right now. */
export const steamAvailable = (): boolean => status.available;

const call = <T>(cmd: string, args?: Record<string, unknown>): Promise<T> => invoke<T>(cmd, args);

/** Tell Steam about achievements (ids like ACH_WIN). Safe to call with ones it already has. */
export async function steamUnlock(ids: string[]): Promise<void> {
  if (!status.available) return;
  const fresh = ids.filter((id) => !unlockedSent.has(id));
  if (!fresh.length) return;
  try {
    await call<number>('steam_unlock', { ids: fresh });
    fresh.forEach((id) => unlockedSent.add(id));
  } catch { /* Steam hiccup: the next call (or the next launch) sends them again */ }
}

async function pushNow(): Promise<void> {
  pushTimer = undefined;
  if (!status.available || !status.cloud || !ready || !latest) return;
  try {
    await call('steam_cloud_write', { name: CLOUD_FILE, text: JSON.stringify({ v: CLOUD_VERSION, savedAt: Date.now(), profile: latest }) });
  } catch { /* try again on the next save */ }
}

/** Called after every local profile save: mirror it to Steam Cloud once things settle. */
function onSaved(p: Profile): void {
  if (!status.available || !status.cloud || !ready) return;
  latest = p;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => void pushNow(), PUSH_DELAY_MS);
}

/** Read the cloud copy. null when there is none or it is unreadable. */
async function pullCloud(): Promise<Profile | null> {
  try {
    const text = await call<string | null>('steam_cloud_read', { name: CLOUD_FILE });
    if (!text) return null;
    const data = JSON.parse(text);
    if (!data || data.v !== CLOUD_VERSION || typeof data.profile !== 'object' || !data.profile) return null;
    return data.profile as Profile;
  } catch { return null; }
}

/**
 * Connect to Steam, merge the cloud profile into the one in `target` (in place, so every holder of it sees it),
 * and send Steam the achievements already earned. Resolves whether or not anything changed.
 */
export async function initSteam(target: Profile): Promise<void> {
  if (!isSteamBuild) return;
  try { status = await call<Status>('steam_status'); } catch { return; }
  if (!status.available) return;
  setProfileSaveHook(onSaved);
  if (status.cloud) {
    const cloud = await pullCloud();
    if (cloud) {
      const merged = mergeProfiles(target, cloud);
      if (!sameProfile(merged, target)) {
        Object.assign(target, merged);
        saveProfile(target);
      }
    }
    ready = true;
    latest = target;
    // Upload straight away when the local copy has something the cloud lacked (or there was no cloud copy).
    if (!cloud || !sameProfile(cloud, target)) void pushNow();
  }
  // Achievements: anything earned before Steam was connected (a first Steam launch with an old save) is sent now.
  void steamUnlock(target.achievements);
}

/** A last upload when the game is closing (best effort: the page may go before it finishes). */
export function flushSteam(): void {
  if (pushTimer !== undefined) { clearTimeout(pushTimer); void pushNow(); }
}

