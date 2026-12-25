import { isBackdrop, type Backdrop } from './backdrop';
import type { RunState } from '../game/types';
import { loadProfile, type Profile, type UnlockNote } from '../game/profile';
import type { Inbox, BoardRow, WeekRow } from './playtest';
import type { ColorMode } from './colorblind';
import type { FxLevel } from './pack-fx';

export type Screen = 'menu' | 'setup' | 'game' | 'training' | 'collection' | 'records' | 'challenges';
export type Modal = null | 'bag' | 'eraser' | 'help' | 'welcome' | 'abandon' | 'patterns' | 'feedback' | 'pause' | 'run-details' | 'quick-ref' | 'inbox' | 'settings';
export type RecordsTab = 'overview' | 'leaderboard' | 'daily' | 'runs' | 'cloths';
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
    /** Motion: full, gentle ("Reduced": no flashes, shaking, sparks or looping motion) or off (nothing moves). Off by default when the system asks for reduced motion. */
    fx: ((typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'off' : 'full') as FxLevel,
    /** Higher contrast: brighter secondary text and stronger borders. */
    contrast: false,
    /** Pixel-crisp scaling: whole steps only (off = fill the window exactly). */
    crisp: true,
    /** Body font: the game's own, or a plain, very legible one (Atkinson Hyperlegible). */
    font: 'normal' as 'normal' | 'plain',
    /** Rarity shown by pips on cards as well as by colour. */
    marks: false,
    /** Keyboard hints (key badges, shortcut lines). Only offered where a keyboard exists (see input.ts). */
    kbdHints: true,
    /** Live score previews before a Tally: "+N" on the tile under the pointer, and the Chips × Mult for the Loom as it stands. Off by default: the numbers build as the Tally plays. */
    preview: false,
    /** Short labels on buttons and numbers when the mouse rests on them (hover-labels.ts). Item descriptions show either way. */
    labels: false,
    /** Glim's wagers (Cold Hands, Call Your Shot, Over the Line, Spirit's Due or Trade Up on
     *  a round, the Toss before the Collector). Off: Glim never makes an offer. */
    wagers: true,
    /** Controller: swap the X and Y buttons (Tally / Burn), for a pad whose layout arrives reversed. */
    swapXY: false,
    /** Inspecting tiles: hover or press-and-hold, or tap once to read and again to use. */
    inspect: 'hover' as 'hover' | 'tap',
    /** Behind the rounds, once a run has been won (backdrop.ts). */
    backdrop: 'collectors' as Backdrop,
    /** Which tab of the Settings window is open. */
    settingsTab: 'game' as 'game' | 'display' | 'access',
    /** Colour-blind palette. */
    colorMode: 'off' as ColorMode,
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
    /** Spirit (tile id) whose upgrade / sell box is open in the top bar (-1 for none). */
    openSpirit: -1,
    /** Market item whose details are open ('0'..'n' for stalls, 'charter'). */
    ware: null as string | null,
    /** What Wilbur is saying in the Night Market right now (null until he greets you). */
    /** Wilbur speaks when poked: whether his line is showing, and the last line you have read. */
    wilburOpen: false, wilburSeen: '',
    /** The market's Pockets drawer (the Bag) is open. */
    pockets: false,
    merchant: null as { say: string; mood: 'open' | 'glad' | 'wry' | 'sour'; bought: number; /** The rest of the story beat he is telling; poking his portrait brings the next line. */ queue: { mood: 'open' | 'glad' | 'wry' | 'sour'; say: string }[]; /** Things he has already remarked on in this market. */ once?: string[]; /** Trinkets bought in this market (selling one back gets a line). */ mine?: number[]; /** Times you have poked him for plain chat in this market (story lines do not count). */ chats?: number; /** A face he pulls for a moment without saying anything new. */ flash?: 'open' | 'glad' | 'wry' | 'sour' } | null,
    /** What Glim is saying (ui/glim-talk.ts). Each line is kept for its moment (`key`), so a redraw never changes his mind. */
    glim: {
      /** His opener on the wager offer up now; `flash` is a face he pulls for a moment when poked with nothing to say. */
      offer: null as { key: string; say: string; mood: 'open' | 'glad' | 'wry' | 'sour'; flash?: 'open' | 'glad' | 'wry' | 'sour' } | null,
      /** The rest of the story beat he is telling: pokes bring it, and what is left opens his next offers. */
      queue: [] as { mood: 'open' | 'glad' | 'wry' | 'sour'; say: string }[],
      /** His line on the card when a round with a wager pays. */
      card: null as { key: string; say: string; mood: 'open' | 'glad' | 'wry' | 'sour' } | null,
      /** His lines in the Toss: the offer, then the coin's result. */
      toss: null as { key: string; offer: string; result?: string } | null,
      /** Plain chats this Night (story lines do not count). */
      chats: { key: '', n: 0 },
      /** What became of his last offer in this run. */
      last: null as { seed: string; state: 'won' | 'lost' | 'passed' } | null,
    },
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
    /** The last Tally's total while it is still on show after the Tally (see keepScored in main.ts). */
    scored: null as { total: number; until: number } | null,
    /** Which counter was just spent ('t' Tally, 'b' Burn): its sprite hops once on the next draw. */
    justSpent: '' as '' | 't' | 'b',
    setup: { satchelId: 'plain', debt: 1 },
    collectionTab: 'unlocks' as CollectionTab,
    collectionLevel: 1,
    collectionPage: 0,
    recordsTab: 'overview' as RecordsTab,
    recordsPage: 0,
    /** Records › Cloths: which cloth is shown large (0 = newest). */
    clothPick: 0,
    /** A locked satchel the player picked out on the setup screen, to read its unlock. */
    setupPeek: null as string | null,
    collectionPick: null as string | null,
    /** Playtest feedback form. */
    fb: { rating: 0, text: '', state: 'idle' as 'idle' | 'sending' | 'sent' | 'error' },
    /** Send anonymous crash and performance reports to the developer (desktop app). */
    reports: true,
    /** Owner's diagnostics summary (errors, stutters, flickers players hit). */
    diag: null as null | { total: number; byKind: Record<string, number>; latest: import('./diag').DiagRecord[] },
    /** Owner's playtest inbox (Records screen). */
    inbox: null as null | 'loading' | 'error' | Inbox,
    /** The shared Daily Moon board for `boardDay`, when the page has one. */
    board: null as null | 'loading' | 'error' | BoardRow[],
    boardDay: '',
    /** How many players are on that board (it shows the top 10 and your own row). */
    boardTotal: 0,
    /** Which board Records › Leaderboards shows: the Daily Moon's or the Endless Week's. */
    boardKind: 'daily' as 'daily' | 'weekly',
    /** The Endless Week board for `wboardWeek` (its Monday), and how many players are on it. */
    wboard: null as null | 'loading' | 'error' | WeekRow[],
    wboardWeek: '',
    wboardTotal: 0,
    /** Your leaderboard name while it is being changed (null: not changing it). */
    nameEdit: null as string | null,
  },
};

/** A phone (not a tablet): a touch screen whose short side is phone-sized. */
export function isPhone(): boolean {
  try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 540; } catch { return false; }
}

const SETTINGS_KEY = 'dttm.settings';
// Phones start upright (the sideways stage is scaled down to ~0.6x and its text is too small); a saved choice below wins.
S.ui.portrait = isPhone();
try {
  const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
  if (typeof s.speed === 'number') S.ui.speed = Math.min(3, Math.max(1, Math.round(s.speed))); // 1-3; older saves could hold 4
  if (typeof s.muted === 'boolean') S.ui.muted = s.muted;
  if (typeof s.music === 'boolean') S.ui.music = s.music;
  if (typeof s.shake === 'boolean') S.ui.shake = s.shake;
  if (typeof s.portrait === 'boolean') S.ui.portrait = s.portrait;
  if (s.fx === 'full' || s.fx === 'gentle' || s.fx === 'off') S.ui.fx = s.fx;
  if (s.colorMode === 'off' || s.colorMode === 'redgreen' || s.colorMode === 'blueyellow') S.ui.colorMode = s.colorMode;
  if (typeof s.contrast === 'boolean') S.ui.contrast = s.contrast;
  if (typeof s.crisp === 'boolean') S.ui.crisp = s.crisp;
  if (s.font === 'normal' || s.font === 'plain') S.ui.font = s.font;
  if (typeof s.marks === 'boolean') S.ui.marks = s.marks;
  if (typeof s.kbdHints === 'boolean') S.ui.kbdHints = s.kbdHints;
  if (typeof s.preview === 'boolean') S.ui.preview = s.preview;
  if (typeof s.labels === 'boolean') S.ui.labels = s.labels;
  if (typeof s.wagers === 'boolean') S.ui.wagers = s.wagers;
  if (typeof s.swapXY === 'boolean') S.ui.swapXY = s.swapXY;
  if (typeof s.reports === 'boolean') S.ui.reports = s.reports;
  if (isBackdrop(s.backdrop)) S.ui.backdrop = s.backdrop;
  if (s.inspect === 'hover' || s.inspect === 'tap') S.ui.inspect = s.inspect;
  if (s.textSize === 'auto' || s.textSize === 'large' || s.textSize === 'normal') S.ui.textSize = s.textSize;
} catch { /* storage unavailable */ }

export function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ speed: S.ui.speed, muted: S.ui.muted, music: S.ui.music, shake: S.ui.shake, fx: S.ui.fx, colorMode: S.ui.colorMode, portrait: S.ui.portrait, textSize: S.ui.textSize, contrast: S.ui.contrast, crisp: S.ui.crisp, font: S.ui.font, marks: S.ui.marks, kbdHints: S.ui.kbdHints, preview: S.ui.preview, labels: S.ui.labels, wagers: S.ui.wagers, swapXY: S.ui.swapXY, inspect: S.ui.inspect, backdrop: S.ui.backdrop, reports: S.ui.reports })); } catch { /* ignore */ }
}
