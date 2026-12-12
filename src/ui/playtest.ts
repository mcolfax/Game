// Playtest feedback and run summaries, stored in the playtest link's own database
// (the claude.ai Artifact `db` capability). Everything here is optional: outside the
// hosted playtest page (local dev, a desktop build) `window.claude` is absent and the
// feature simply hides.
//
// Layout: playtest/<viewerId>            a small "player" doc (last seen, game version)
//         playtest/<viewerId>/runs/<id>  one summary per finished run
//         playtest/<viewerId>/notes/<id> one doc per feedback note
// Players write only their own subtree and cannot read anyone else's; the owner and
// editors read everything (rules declared when the page is published).
import type { RunState } from '../game/types';
import { HOUR_NAMES } from '../game/run';
import { betterDaily, type DailyResult } from '../game/daily';
import { betterWeekly, type WeeklyResult } from '../game/weekly';
import { flushDiag, type DiagRecord } from './diag';

/** Version label from package.json plus build date and commit (see vite.config.ts). */
export const GAME_VERSION = typeof __APP_VERSION__ === 'string' ? `v${__APP_VERSION__} · ${__BUILD__}` : 'dev';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = any;
type User = any;

export type PlaytestMode = 'loading' | 'on' | 'readonly' | 'off';

interface Ctx { db: Db; user: User; uid: string; owner: boolean }

let mode: PlaytestMode = 'off';
let ctx: Ctx | null = null;
let onChange: () => void = () => {};

export function playtestMode(): PlaytestMode {
  return mode;
}
export function isPlaytestOwner(): boolean {
  return !!ctx?.owner;
}

/** Connect to the hosted page's database, if there is one. Calls `changed` when the mode settles. */
export function initPlaytest(changed: () => void): void {
  onChange = changed;
  const claude = (window as any).claude;
  if (!claude?.use) return;
  mode = 'loading';
  (async () => {
    try {
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const uid = db && user ? await user.id() : null;
      if (!db || !uid) { mode = 'off'; return; }
      const owner = !!(await user.isOwner?.());
      const canWrite = await user.can?.('data.write');
      ctx = { db, user, uid, owner };
      mode = canWrite === false ? 'readonly' : 'on';
    } catch {
      mode = 'off';
    } finally {
      onChange();
      flushDiag(); // anything recorded while the store was still connecting
    }
  })();
}

const shortId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

async function touchPlayer(c: Ctx) {
  await c.db.doc(`playtest/${c.uid}`).set({ lastSeen: Date.now(), version: GAME_VERSION });
}

async function write(kind: 'runs' | 'notes', body: Record<string, unknown>): Promise<boolean> {
  if (!ctx || mode !== 'on') return false;
  try {
    await touchPlayer(ctx);
    await ctx.db.doc(`playtest/${ctx.uid}/${kind}/${shortId()}`).set({ ...body, at: Date.now(), version: GAME_VERSION });
    return true;
  } catch (e: any) {
    if (e?.code === 'invalid_argument' || e?.code === 'not_granted' || e?.code === 'revoked') { mode = 'readonly'; onChange(); }
    return false;
  }
}

let touched = false;
/**
 * Diagnostics (errors, stutters, flickers, crashes; see diag.ts) go to playtest/<uid>/diag/<id>. The same rules as
 * notes apply: the player can write their own, only the owner and editors can read. Unlike run summaries, the owner's
 * own sessions are included: the developer's bugs are the ones to fix first.
 * Returns false when the store isn't ready (the collector keeps the record and retries), and null when this page has no
 * store at all.
 */
export async function sendDiag(rec: DiagRecord): Promise<boolean | null> {
  if (mode === 'loading') return false;
  if (!ctx || mode !== 'on') return null; // no playtest store on this page (local dev, desktop app): the caller decides
  try {
    if (!touched) { await touchPlayer(ctx); touched = true; }
    await ctx.db.doc(`playtest/${ctx.uid}/diag/${rec.session}-${rec.fp}-${rec.n}`).set(rec);
    return true;
  } catch (e: any) {
    if (e?.code === 'invalid_argument' || e?.code === 'not_granted' || e?.code === 'revoked') { mode = 'readonly'; onChange(); return true; }
    return false;
  }
}

/** Owner only: how many diagnostics players have sent, newest first (for the inbox header). */
export async function loadDiagSummary(): Promise<{ total: number; byKind: Record<string, number>; latest: DiagRecord[] } | null> {
  if (!ctx?.owner) return null;
  const players = await ctx.db.collection('playtest').get();
  const all: DiagRecord[] = [];
  await Promise.all(players.docs.map(async (p: any) => {
    const snap = await ctx!.db.collection(`playtest/${p.id}/diag`).get();
    for (const d of snap.docs) all.push(d.data() as DiagRecord);
  }));
  all.sort((a, b) => b.at - a.at);
  const byKind: Record<string, number> = {};
  for (const r of all) byKind[r.kind] = (byKind[r.kind] ?? 0) + 1;
  return { total: all.length, byKind, latest: all.slice(0, 8) };
}

/** What the run looked like, in plain data (no names or personal details). */
export function runContext(r: RunState): Record<string, unknown> {
  return {
    seed: r.seedText, daily: r.daily ?? null, satchel: r.satchelId, debt: r.debt, challenge: r.challenge ?? null, endless: r.endless,
    night: r.night, round: HOUR_NAMES[r.hour], phase: r.phase, boss: r.bossId,
  };
}

const runStarted = new WeakMap<RunState, number>();
export function noteRunStart(r: RunState): void {
  if (!runStarted.has(r)) runStarted.set(r, Date.now());
}

/** Sent once when a run ends (won or lost). */
export function sendRunSummary(r: RunState): void {
  // The owner's own runs would skew the playtest numbers.
  if (r.tutorial || ctx?.owner) return;
  const cleared = (r.stats.hours ?? []).filter((h) => h.paid).length;
  void write('runs', {
    ...runContext(r),
    won: r.phase === 'victory',
    roundsCleared: cleared,
    death: r.stats.death || r.gameOverReason || '',
    bestTally: r.stats.bestTally,
    tallies: r.stats.tallies,
    goldEarned: r.stats.goldEarned,
    spirits: r.bag.filter((t) => t.spirit).map((t) => `${t.spirit!.id}:${t.spirit!.level}`),
    trinkets: r.trinkets.map((t) => t.id),
    charters: r.charters ?? [],
    bagSize: r.bag.length,
    minutes: runStarted.has(r) ? Math.round((Date.now() - runStarted.get(r)!) / 60000) : null,
  });
}

export function sendFeedback(text: string, rating: number, r: RunState | null, screen: string): Promise<boolean> {
  return write('notes', { text: text.slice(0, 2000), rating, screen, run: r && !r.tutorial ? runContext(r) : null });
}

// ---------------------------------------------------------------- owner inbox

export interface InboxNote { uid: string; name: string; at: number; rating: number; text: string; screen: string; run: any }
export interface InboxRun { uid: string; at: number; won: boolean; night: number; round: string; roundsCleared: number; boss: string; death: string; satchel: string; debt: number; minutes: number | null }
export interface Inbox { players: number; notes: InboxNote[]; runs: InboxRun[] }

/** Owner only: everything players have sent, newest first. */
export async function loadInbox(): Promise<Inbox | null> {
  if (!ctx?.owner) return null;
  const players = await ctx.db.collection('playtest').get();
  const uids: string[] = players.docs.map((d: any) => d.id);
  const notes: InboxNote[] = [];
  const runs: InboxRun[] = [];
  await Promise.all(uids.map(async (uid) => {
    const [n, r] = await Promise.all([
      ctx!.db.collection(`playtest/${uid}/notes`).get(),
      ctx!.db.collection(`playtest/${uid}/runs`).get(),
    ]);
    for (const d of n.docs) notes.push({ uid, name: '', ...(d.data() as any) });
    for (const d of r.docs) runs.push({ uid, ...(d.data() as any) });
  }));
  let names: Record<string, any> = {};
  try { names = (await ctx.user.profiles?.(uids)) ?? {}; } catch { /* names are optional */ }
  for (const n of notes) n.name = names[n.uid]?.name || 'A player';
  notes.sort((a, b) => b.at - a.at);
  runs.sort((a, b) => b.at - a.at);
  return { players: uids.length, notes, runs };
}

// ---------------------------------------------------------------- Daily Moon leaderboard
// Layout: daily/<viewerId>  { days: { "YYYY-MM-DD": DailyResult }, at }
// Everyone who can open the page may read every row; each player writes only their own
// (rules declared when the page is published). Names are never stored: they are looked up
// for the viewer with profiles() when the board is shown.

/** How many recent days each player's row keeps. */
const BOARD_DAYS = 14;

export interface BoardRow { uid: string; name: string; you: boolean; won: boolean; night: number; hour: number; paid: number; bestTally: number; attempts: number; /** Place on the board (ties share one); the row's position when absent. */ rank?: number }

/** Save this player's best result for a day to the shared board. */
export async function submitDaily(day: string, res: DailyResult): Promise<boolean> {
  if (!ctx || mode !== 'on') return false;
  try {
    const ref = ctx.db.doc(`daily/${ctx.uid}`);
    const snap = await ref.get();
    const days: Record<string, DailyResult> = { ...((snap.exists ? (snap.data() as any)?.days : null) ?? {}) };
    days[day] = { won: res.won, night: res.night, hour: res.hour, paid: res.paid, bestTally: res.bestTally, attempts: res.attempts };
    for (const k of Object.keys(days).sort().reverse().slice(BOARD_DAYS)) delete days[k];
    const weeks = (snap.exists ? (snap.data() as any)?.weeks : null) ?? {};
    await ref.set({ days, weeks, at: Date.now(), version: GAME_VERSION });
    return true;
  } catch {
    return false;
  }
}

/** Everyone's best result for a day, best first. Null when there is no shared board here. */
export async function loadDailyBoard(day: string): Promise<BoardRow[] | null> {
  if (!ctx) return null;
  const snap = await ctx.db.collection('daily').get();
  const rows: BoardRow[] = [];
  for (const d of snap.docs) {
    const r = (d.data() as any)?.days?.[day] as DailyResult | undefined;
    if (r && typeof r.night === 'number') rows.push({ uid: d.id, name: '', you: d.id === ctx.uid, ...r });
  }
  rows.sort((a, b) => (betterDaily(a, b) ? -1 : betterDaily(b, a) ? 1 : 0));
  let names: Record<string, any> = {};
  try { names = (await ctx.user.profiles?.(rows.map((r) => r.uid))) ?? {}; } catch { /* optional */ }
  for (const r of rows) r.name = r.you ? 'You' : names[r.uid]?.name || 'A player';
  return rows;
}

// Endless Week, in the same row as the Daily: daily/<viewerId>  { days, weeks: { "<Monday>": WeeklyResult } }.
// (The page's rules already let each player write only their own row, so this needed no new rules.)
const BOARD_WEEKS = 6;
export interface WeekRow { uid: string; name: string; you: boolean; bestTally: number; night: number; attempts: number; rank?: number }

/** Save this player's best Tally for a week to the shared board. */
export async function submitWeekly(week: string, res: WeeklyResult): Promise<boolean> {
  if (!ctx || mode !== 'on') return false;
  try {
    const ref = ctx.db.doc(`daily/${ctx.uid}`);
    const snap = await ref.get();
    const data = (snap.exists ? (snap.data() as any) : null) ?? {};
    const weeks: Record<string, WeeklyResult> = { ...(data.weeks ?? {}) };
    weeks[week] = { bestTally: res.bestTally, night: res.night, attempts: res.attempts };
    for (const k of Object.keys(weeks).sort().reverse().slice(BOARD_WEEKS)) delete weeks[k];
    await ref.set({ days: data.days ?? {}, weeks, at: Date.now(), version: GAME_VERSION });
    return true;
  } catch {
    return false;
  }
}

/** Everyone's best Tally for a week, best first. Null when there is no shared board here. */
export async function loadWeeklyBoard(week: string): Promise<WeekRow[] | null> {
  if (!ctx) return null;
  const snap = await ctx.db.collection('daily').get();
  const rows: WeekRow[] = [];
  for (const d of snap.docs) {
    const r = (d.data() as any)?.weeks?.[week] as WeeklyResult | undefined;
    if (r && typeof r.bestTally === 'number') rows.push({ uid: d.id, name: '', you: d.id === ctx.uid, bestTally: r.bestTally, night: r.night || 1, attempts: r.attempts || 1 });
  }
  rows.sort((a, b) => (betterWeekly(a, b) ? -1 : betterWeekly(b, a) ? 1 : 0));
  let names: Record<string, any> = {};
  try { names = (await ctx.user.profiles?.(rows.map((r) => r.uid))) ?? {}; } catch { /* optional */ }
  for (const r of rows) r.name = r.you ? 'You' : names[r.uid]?.name || 'A player';
  return rows;
}

/** Is there a shared board on this page (the hosted playtest link)? */
export function hasBoard(): boolean {
  return !!ctx;
}
