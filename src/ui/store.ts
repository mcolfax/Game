import type { RunState } from '../game/types';
import { loadProfile, type Profile, type UnlockNote } from '../game/profile';
import type { Inbox, BoardRow } from './playtest';

export type Screen = 'menu' | 'setup' | 'game' | 'training' | 'collection' | 'records' | 'challenges';
export type Modal = null | 'bag' | 'eraser' | 'help' | 'welcome' | 'abandon' | 'patterns' | 'feedback' | 'pause' | 'run-details' | 'quick-ref' | 'inbox';
export type RecordsTab = 'overview' | 'leaderboard' | 'daily' | 'runs';
export type CollectionTab = 'achievements' | 'spirits' | 'trinkets' | 'collectors' | 'variants' | 'satchels' | 'unlocks' | 'fortunes';

export interface TutState {
  lessonId: string;
  step: number;
  count: Record<string, number>;
  complete: boolean;
}

export const S = {
  screen: 'menu' as Screen,
  run: null as RunState | null,
  profile: loadProfile() as Profile,
  tut: null as TutState | null,
  unlockedNow: [] as UnlockNote[],
  ui: {
    selected: [] as number[],
    animating: false,
    modal: null as Modal,
    speed: 1,
    muted: false,
    music: true,
    shake: true,
    /** Phones: play held upright instead of being asked to turn sideways. */
    portrait: false,
    /** Rules were opened from the pause menu, so closing them goes back there. */
    helpFromPause: false,
    /** How big the game is drawn on the stage (see stage.ts). */
    textSize: 'auto' as 'auto' | 'large' | 'normal',
    /** Fullscreen right now (kept in sync by main.ts, for the menu's label). */
    fullscreen: false,
    seedInput: '',
    /** A challenge waiting for the player to abandon their saved run. */
    pendingChallenge: null as string | null,
    openTrinket: -1,
    /** Market item whose details are open ('0'..'n' for stalls, 'charter'). */
    ware: null as string | null,
    /** Pack option whose details are showing (-1: the first one on offer). */
    packOpt: -1,
    /** Held Fortune whose card is open (-1 for none). */
    fortune: -1,
    /** Tiles selected inside an open Fortune Pack. */
    packSel: [] as number[],
    /** Bag view: only tiles still to be drawn this hour, or the whole bag. */
    bagView: 'remaining' as 'remaining' | 'all',
    /** Reset-progress asks again in place (no browser confirm dialog, which embeds can block). */
    confirmReset: false,
    lastTotal: null as number | null,
    setup: { satchelId: 'plain', debt: 1 },
    collectionTab: 'spirits' as CollectionTab,
    collectionLevel: 1,
    collectionPage: 0,
    recordsTab: 'overview' as RecordsTab,
    recordsPage: 0,
    /** A locked satchel the player picked out on the setup screen, to read its unlock. */
    setupPeek: null as string | null,
    collectionPick: null as string | null,
    /** Playtest feedback form. */
    fb: { rating: 0, text: '', state: 'idle' as 'idle' | 'sending' | 'sent' | 'error' },
    /** Owner's playtest inbox (Records screen). */
    inbox: null as null | 'loading' | 'error' | Inbox,
    /** The shared Daily Moon board for `boardDay`, when the page has one. */
    board: null as null | 'loading' | 'error' | BoardRow[],
    boardDay: '',
  },
};

const SETTINGS_KEY = 'dttm.settings';
try {
  const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
  if (typeof s.speed === 'number') S.ui.speed = s.speed;
  if (typeof s.muted === 'boolean') S.ui.muted = s.muted;
  if (typeof s.music === 'boolean') S.ui.music = s.music;
  if (typeof s.shake === 'boolean') S.ui.shake = s.shake;
  if (typeof s.portrait === 'boolean') S.ui.portrait = s.portrait;
  if (s.textSize === 'auto' || s.textSize === 'large' || s.textSize === 'normal') S.ui.textSize = s.textSize;
} catch { /* storage unavailable */ }

export function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ speed: S.ui.speed, muted: S.ui.muted, music: S.ui.music, shake: S.ui.shake, portrait: S.ui.portrait, textSize: S.ui.textSize })); } catch { /* ignore */ }
}
