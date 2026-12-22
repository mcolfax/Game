// Persistent player profile (unlocks, collection, history) and run save/resume.
// Everything is wrapped so the game still works when storage is unavailable.
import type { Band, BestTally, RunState } from './types';
import { PATTERN_ORDER, REAL_SUITS } from './patterns';
import { BOSS_BY_ID } from './bosses';
import { betterDaily, dailyResult, type DailyResult } from './daily';
import { betterWeekly, weeklyResult, type WeeklyResult } from './weekly';
import { runShareCode } from './share';
import { RUN_VERSION, relinkTiles } from './run';
import { dropRemovedWagers } from './wagers';
import { DEBTS, baseMods } from './satchels';
import { accrueInterest, migrateLedger } from './ledger';
import { evaluateUnlocks, unlockGlyph, unlockName, type UnlockDef, type UnlockKind } from './unlocks';

/** Something just earned, ready to display. */
export interface UnlockNote {
  kind: UnlockKind | 'debt';
  id: string;
  name: string;
  glyph: string;
  cond: string;
}

const toNote = (u: UnlockDef): UnlockNote => ({ kind: u.kind, id: u.id, name: unlockName(u), glyph: unlockGlyph(u), cond: u.cond });

export interface RunSummary {
  date: number;
  seed: string;
  satchelId: string;
  debt: number;
  won: boolean;
  night: number;
  hour: number;
  bestTally: number;
  endless: boolean;
  challenge?: string;
  /** How the Moon's Reckoning went, when this win led to it. */
  reckoning?: 'won' | 'lost';
  /** The run's share code (seed, Satchel, Debt, Challenge and collection; see share.ts). Runs recorded before share codes have none. */
  code?: string;
}

export interface Profile {
  version: 1;
  runs: number;
  wins: number;
  furthestNight: number;
  /** Highest Debt level won on, across all satchels. */
  maxDebtWon: number;
  /** Highest Debt won with each satchel (only satchels with a win appear). */
  satchelWins: Record<string, number>;
  /** Win stickers: for each trinket and Spirit Tile, the highest Debt of a won run that ended holding it (no Challenges). */
  itemWins: { trinkets: Record<string, number>; spirits: Record<string, number>; /** The same, for trinkets held while Pawned. */ pawned?: Record<string, number> };
  /** Spirit Tiles bought across all finished runs. */
  spiritsBought: number;
  /** Fortunes used across all finished runs. */
  fortunesUsed: number;
  /** Permanent unlock keys, e.g. "satchel:tide" or "spirit:kirin". */
  unlocks: string[];
  bestTally: number;
  /** The five biggest single Tallies across all runs, each with its Loom, for Records and the Tally card. */
  topTallies?: TallyRecord[];
  onboarded: boolean; // saw the first-launch welcome
  lessonsDone: string[];
  hintsSeen: string[];
  /** What the player has come across (collection entries stay hidden until then). */
  seen: { spirits: string[]; trinkets: string[]; bosses: string[]; fortunes: string[]; seals: string[]; editions: string[]; enhancements: string[]; loom: string[]; evolutions: string[]; owned: string[] };
  /** Highest debt level unlocked for new runs. */
  maxDebt: number;
  history: RunSummary[];
  /** Cloths of finished runs, newest first (at most CLOTH_CAP). */
  cloths?: SavedCloth[];
  /** Achievement ids earned (see achievements.ts). */
  achievements: string[];
  /** Final Collectors beaten in a winning run. */
  finalesBeaten: string[];
  /** Personal best on each day's Daily Moon (most recent 60 days). */
  daily: Record<string, DailyResult>;
  /** Personal best on each Endless Week (by its Monday; most recent 26 weeks). */
  weekly: Record<string, WeeklyResult>;
  /** Challenge runs won (ids). */
  challengesWon: string[];
  /** The Moon's ledger (see ledger.ts): interest accrued by wins, Satchels that have won, and whether the Moon has been beaten. */
  interest: number;
  stamps: string[];
  reckoningWon: boolean;
  /** Times the Moon has collected in the Reckoning. */
  reckoningLosses: number;
  /** Wilbur Fizzlebottom, the Night Market's stallkeeper: his story carries across runs (see ui/merchant-story.ts). */
  wilbur: WilburState;
  /** Glim, the Moon's bookie: his story carries across runs (see ui/glim-talk.ts). */
  glim: GlimState;
}

export interface WilburState {
  /** Night Markets visited, across every run. */
  visits: number;
  /** Gold spent at his stall, across every run. */
  spent: number;
  /** Story beats told so far. */
  told: number;
  /** The visit count when the last beat was told. */
  lastBeat: number;
}
const freshWilbur = (): WilburState => ({ visits: 0, spent: 0, told: 0, lastBeat: 0 });

export interface GlimState {
  /** Wager offers he has made, across every run. */
  seen: number;
  /** Wagers taken. */
  taken: number;
  /** Wagers won by the player (he lost). */
  won: number;
  /** Wagers lost by the player (he won). */
  lost: number;
  /** Coins flipped in the Toss. */
  flips: number;
  /** Story beats told so far. */
  told: number;
  /** The offer count when the last beat was told. */
  lastBeat: number;
}
export const freshGlim = (): GlimState => ({ seen: 0, taken: 0, won: 0, lost: 0, flips: 0, told: 0, lastBeat: 0 });

const PROFILE_KEY = 'dttm.profile';
const RUN_KEY = 'dttm.run';

export function defaultProfile(): Profile {
  return {
    version: 1, runs: 0, wins: 0, bestTally: 0, furthestNight: 0, maxDebtWon: 0, maxDebt: 1, satchelWins: {}, itemWins: { trinkets: {}, spirits: {}, pawned: {} }, spiritsBought: 0, fortunesUsed: 0, unlocks: [],
    onboarded: false, lessonsDone: [], hintsSeen: [], seen: { spirits: [], trinkets: [], bosses: [], fortunes: [], seals: [], editions: [], enhancements: [], loom: [], evolutions: [], owned: [] }, history: [], daily: {}, weekly: {}, achievements: [], finalesBeaten: [], challengesWon: [], interest: 0, stamps: [], reckoningWon: false, reckoningLosses: 0, wilbur: freshWilbur(), glim: freshGlim(),
  };
}

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return defaultProfile();
    const p = { ...defaultProfile(), ...JSON.parse(raw) } as Profile;
    p.seen = { ...defaultProfile().seen, ...p.seen };
    p.satchelWins ??= {};
    p.itemWins = { trinkets: p.itemWins?.trinkets ?? {}, spirits: p.itemWins?.spirits ?? {}, pawned: p.itemWins?.pawned ?? {} };
    p.unlocks ??= [];
    p.daily ??= {};
    p.weekly ??= {};
    p.achievements ??= [];
    p.finalesBeaten ??= [];
    p.challengesWon ??= [];
    p.wilbur = { ...freshWilbur(), ...p.wilbur };
    p.glim = { ...freshGlim(), ...p.glim };
    migrateLedger(p);
    // Older profiles: grant anything their stats already earned.
    if (evaluateUnlocks({ p }).length) saveProfile(p);
    return p;
  } catch {
    return defaultProfile();
  }
}

/**
 * What each key last held when this page wrote it. The game saves the profile and the run after every change it draws,
 * and most draws (picking a tile, opening a description) change neither: those skip the storage write. Serializing is
 * cheap; the write is the part that reaches the disk (and, in the desktop app, crosses to another process).
 */
const written = new Map<string, string>();
function store(key: string, value: string): void {
  if (written.get(key) === value) return;
  try { localStorage.setItem(key, value); written.set(key, value); } catch { written.delete(key); }
}

export function saveProfile(p: Profile): void {
  store(PROFILE_KEY, JSON.stringify(p));
}

export function markSeen(p: Profile, kind: keyof Profile['seen'], id: string): boolean {
  if (p.seen[kind].includes(id)) return false;
  p.seen[kind].push(id);
  return true;
}

/** Profile-only checks (e.g. after finishing a lesson). Returns anything newly unlocked. */
export function checkProfileUnlocks(p: Profile): UnlockNote[] {
  return evaluateUnlocks({ p }).map(toNote);
}

/**
 * Record how far the current run has got, before it ends. Returns anything unlocked
 * mid-run (e.g. holding $40), so it can be announced straight away.
 */
export function noteProgress(p: Profile, run: RunState): UnlockNote[] {
  p.furthestNight = Math.max(p.furthestNight, run.night);
  p.bestTally = Math.max(p.bestTally, run.stats.bestTally);
  return evaluateUnlocks({ p, run, live: true }).map(toNote);
}

/** Returns everything newly unlocked by this result. */
/** A best Tally kept in the profile: the Tally, and which run it came from. */
export interface TallyRecord extends BestTally {
  seed: string; debt: number; satchelId: string; date: string;
  daily?: boolean; weekly?: boolean; endless?: boolean; won?: boolean;
}
export const TOP_TALLIES = 5;

/** Keep the run's best Tally if it is among the profile's five biggest. Returns its place (0-4), or -1. */
export function keepTopTally(p: Profile, run: RunState): number {
  const b = run.stats.best;
  if (!b || run.tutorial || run.practice) return -1;
  const list = (p.topTallies ??= []);
  if (list.some((t) => t.seed === run.seedText && t.total === b.total)) return list.findIndex((t) => t.seed === run.seedText && t.total === b.total);
  const rec: TallyRecord = {
    ...b, seed: run.seedText, debt: run.debt, satchelId: run.satchelId, date: new Date().toISOString().slice(0, 10),
    daily: !!run.daily || undefined, weekly: !!run.weekly || undefined, endless: !!run.endless || undefined, won: run.phase === 'victory' || undefined,
  };
  list.push(rec);
  list.sort((a, c) => c.total - a.total);
  list.length = Math.min(list.length, TOP_TALLIES);
  return list.indexOf(rec);
}

export const CLOTH_CAP = 60;
/** An endless cloth keeps this many of its latest bands; the rest are only counted. */
export const CLOTH_BANDS = 96;
/** A finished run's cloth. `b` is one token per band (see packBands); `x` counts older bands rolled up out of it. */
export interface SavedCloth { seed: string; date: number; satchelId: string; debt: number; won: boolean; b: string; x?: number }

const SUIT_KEY = 'cmk';
/** "night.round pattern suit[:collector]", e.g. "3.0 2c" or "1.2 6k:tide"; "-" where nothing scored. */
export const packBands = (bands: Band[]): string => bands.map((b) =>
  `${b.n}.${b.h}${b.p ? PATTERN_ORDER.indexOf(b.p) : '-'}${b.s ? SUIT_KEY[REAL_SUITS.indexOf(b.s)] : '-'}${b.c ? `:${b.c}` : ''}`).join(' ');
export function unpackBands(s: string): Band[] {
  return s.split(' ').flatMap((t) => {
    const m = /^(\d+)\.(\d)([\d-])([cmk-])(?::(.+))?$/.exec(t);
    if (!m) return [];
    const b: Band = { n: Number(m[1]), h: Number(m[2]) };
    if (m[3] !== '-') b.p = PATTERN_ORDER[Number(m[3])];
    if (m[4] !== '-') b.s = REAL_SUITS[SUIT_KEY.indexOf(m[4])];
    if (m[5]) b.c = m[5];
    return [b];
  });
}

/** Keep the finished run's cloth. A run that went on (Endless, the Reckoning) replaces the one kept at its win. */
function keepCloth(p: Profile, run: RunState): void {
  const bands = run.cloth ?? [];
  if (!bands.length) return;
  const list = (p.cloths ??= []);
  const same = (run.endless || !!run.reckoning) && list[0]?.seed === run.seedText ? list.shift() : undefined;
  const rolled = Math.max(0, bands.length - CLOTH_BANDS);
  list.unshift({
    seed: run.seedText, date: Date.now(), satchelId: run.satchelId, debt: run.debt,
    won: same?.won || run.phase === 'victory', b: packBands(bands.slice(rolled)), ...(rolled ? { x: rolled } : {}),
  });
  p.cloths = list.slice(0, CLOTH_CAP);
}

export function recordRunEnd(p: Profile, run: RunState): UnlockNote[] {
  const beforeDebt = p.maxDebt;
  keepTopTally(p, run);
  keepCloth(p, run);
  if (run.endless) {
    // The win was recorded at victory; an endless run only extends that entry.
    p.furthestNight = Math.max(p.furthestNight, run.night);
    p.bestTally = Math.max(p.bestTally, run.stats.bestTally);
    const h = p.history[0];
    if (h && h.seed === run.seedText) Object.assign(h, { night: run.night, hour: run.hour, bestTally: run.stats.bestTally, endless: true });
    // The Endless Week is ranked by the biggest Tally, and Endless is where those are made.
    if (run.weekly) run.weeklyNewBest = recordWeekly(p, run);
    const fresh = evaluateUnlocks({ p, run }).map(toNote);
    saveProfile(p);
    return fresh;
  }
  const won = run.phase === 'victory';
  if (run.reckoning) {
    // The Night 8 win was recorded already; the Reckoning only closes the ledger (or leaves it open).
    if (won) p.reckoningWon = true; else p.reckoningLosses = (p.reckoningLosses ?? 0) + 1;
    const h = p.history[0];
    if (h && h.seed === run.seedText) h.reckoning = won ? 'won' : 'lost';
    p.bestTally = Math.max(p.bestTally, run.stats.bestTally);
    const fresh = evaluateUnlocks({ p, run }).map(toNote);
    saveProfile(p);
    return fresh;
  }
  if (run.daily) run.dailyNewBest = recordDaily(p, run);
  if (run.weekly) run.weeklyNewBest = recordWeekly(p, run);
  p.runs++;
  p.furthestNight = Math.max(p.furthestNight, run.night);
  p.bestTally = Math.max(p.bestTally, run.stats.bestTally);
  p.spiritsBought += run.stats.spiritsBought;
  p.fortunesUsed += run.stats.fortunesUsed ?? 0;
  if (won) {
    p.wins++;
    if (BOSS_BY_ID[run.bossId]?.finale && !p.finalesBeaten.includes(run.bossId)) p.finalesBeaten.push(run.bossId);
    accrueInterest(p, run);
    if (run.challenge) {
      if (!p.challengesWon.includes(run.challenge)) p.challengesWon.push(run.challenge);
    } else {
      p.maxDebtWon = Math.max(p.maxDebtWon, run.debt);
      p.satchelWins[run.satchelId] = Math.max(p.satchelWins[run.satchelId] ?? 0, run.debt);
      run.stats.stickers = recordItemWins(p, run);
      p.maxDebt = Math.min(DEBTS.length, Math.max(p.maxDebt, run.debt + 1));
    }
  }
  p.history.unshift({
    date: Date.now(), seed: run.seedText, satchelId: run.satchelId, debt: run.debt, won,
    night: run.night, hour: run.hour, bestTally: run.stats.bestTally, endless: run.endless, challenge: run.challenge,
    code: runShareCode(run) ?? undefined,
  });
  p.history = p.history.slice(0, 25);
  const unlocked = evaluateUnlocks({ p, run }).map(toNote);
  if (p.maxDebt > beforeDebt) {
    const d = DEBTS[p.maxDebt - 1];
    unlocked.push({ kind: 'debt', id: String(d.level), name: `Debt ${d.level}: ${d.name}`, glyph: '☾', cond: `Win on Debt ${d.level - 1}` });
  }
  saveProfile(p);
  return unlocked;
}

export function saveRun(run: RunState): void {
  store(RUN_KEY, JSON.stringify(run));
}

export function loadRun(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const run = JSON.parse(raw) as RunState;
    // v2 saves (before Fortunes and packs) are migrated; anything older is dropped.
    if (run.version !== RUN_VERSION && run.version !== 2) return null;
    run.version = RUN_VERSION;
    run.mods = { ...baseMods(), ...run.mods };
    run.locked ??= [];
    run.fortunes ??= [];
    run.pack ??= null;
    run.charters ??= [];
    run.charterOffer ??= null;
    run.charterNight ??= 0;
    run.freeRerolls ??= 0;
    run.skipTag ??= null;
    run.roundFresh ??= false;
    run.tags ??= [];
    run.marketTags ??= [];
    run.stats.fortunesUsed ??= 0;
    run.stats.hours ??= [];
    run.stats.best ??= null;
    run.stats.death ??= '';
    dropRemovedWagers(run);
    // JSON gave the bag and the hand / Loom / piles separate copies of each tile; make them one tile again.
    return relinkTiles(run);
  } catch {
    return null;
  }
}

export function clearRun(): void {
  written.delete(RUN_KEY);
  try { localStorage.removeItem(RUN_KEY); } catch { /* ignore */ }
}

/** Keep the best result for this run's week. A won run is recorded twice (at the win and when its Endless ends): only
 *  the first counts as a try. Returns true when it is a new personal best. */
export function recordWeekly(p: Profile, run: RunState): boolean {
  if (!run.weekly) return false;
  const res = weeklyResult(run);
  const prev = p.weekly[run.weekly];
  const best = betterWeekly(res, prev);
  p.weekly[run.weekly] = { ...(best ? res : prev!), attempts: (prev?.attempts ?? 0) + (run.endless ? 0 : 1) };
  if (!p.weekly[run.weekly].attempts) p.weekly[run.weekly].attempts = 1;
  for (const k of Object.keys(p.weekly).sort().reverse().slice(26)) delete p.weekly[k];
  return best;
}

/** Keep the best result for this run's day. Returns true when it is a new personal best. */
export function recordDaily(p: Profile, run: RunState): boolean {
  if (!run.daily) return false;
  const res = dailyResult(run);
  const prev = p.daily[run.daily];
  const best = betterDaily(res, prev);
  p.daily[run.daily] = { ...(best ? res : prev!), attempts: (prev?.attempts ?? 0) + 1 };
  const keys = Object.keys(p.daily).sort().reverse();
  for (const k of keys.slice(60)) delete p.daily[k];
  return best;
}

/** Win stickers: raise each held trinket's and Spirit Tile's sticker to this run's Debt. Returns the items whose
 *  sticker went up, for the win screen (t:abacus, s:kirin). */
export function recordItemWins(p: Profile, run: RunState): string[] {
  const up: string[] = [];
  const raise = (book: Record<string, number>, key: string, id: string) => {
    if ((book[id] ?? 0) >= run.debt) return;
    book[id] = run.debt;
    if (!up.includes(`${key}:${id}`)) up.push(`${key}:${id}`);
  };
  for (const t of run.trinkets) raise(p.itemWins.trinkets, 't', t.id);
  for (const t of run.bag) if (t.spirit) raise(p.itemWins.spirits, 's', t.spirit.id);
  // Won while Pawned: the Collection marks these (no win-screen card of their own; the ☾ above covers it).
  const pawned = (p.itemWins.pawned ??= {});
  for (const t of run.trinkets) if (t.sticker === 'pawned' && (pawned[t.id] ?? 0) < run.debt) pawned[t.id] = run.debt;
  return up;
}
