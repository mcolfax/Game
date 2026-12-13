// The Daily Moon leaderboard: everyone's best result for a day, shared across players and devices.
//
// Two stores, by where the game is running:
// - The hosted claude.ai page keeps its board in the page's own database (playtest.ts: daily/<viewer id>), with names
//   from claude.ai. That page cannot reach any other host.
// - Everywhere else (the desktop app on Mac, Windows, Linux and Steam Deck, and a web build served outside claude.ai)
//   uses the developer's Supabase project: tables daily_players and daily_scores, reached only through the functions
//   daily_submit, daily_board, daily_rename and daily_clock (see docs/leaderboard.md). Each install has a random player
//   id that never leaves the device except to sign its own results, and a name the player can change.
//
// A result is sent when a Daily Moon ends; one that could not be sent (offline) is sent on the next launch or the next
// time the board is opened, as long as its day is still open (today or yesterday, UTC).
import type { DailyResult } from '../game/daily';
import { dailyKey, prevDailyKey, setClockSkew } from '../game/daily';
import { hasBoard as pageBoard, submitDaily as pageSubmit, loadDailyBoard as pageLoad, submitWeekly as pageSubmitWeek, loadWeeklyBoard as pageLoadWeek, playtestMode, GAME_VERSION, type BoardRow, type WeekRow } from './playtest';
import { weekKey, prevWeekKey, type WeeklyResult } from '../game/weekly';
import { rpc } from './supabase';
import { inApp } from './native';

/* eslint-disable @typescript-eslint/no-explicit-any */
const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;

/** Whether this copy of the game may use the shared server board. */
function remoteAllowed(): boolean {
  if (typeof window === 'undefined' || (window as any).claude) return false; // the hosted page: its own store
  if (params?.get('board') === 'remote') return true; // browser tests, with the server mocked
  if (params?.has('e2e')) return false; // test runs never touch the real board
  return inApp || import.meta.env.PROD;
}

export type BoardSource = 'page' | 'remote' | null;
export function boardSource(): BoardSource {
  if (pageBoard()) return 'page';
  if (remoteAllowed()) return 'remote';
  return null;
}
export function boardAvailable(): boolean {
  return boardSource() !== null;
}
/** The hosted page is still connecting to its store: the board will be there in a moment. */
export function boardConnecting(): boolean {
  return playtestMode() === 'loading';
}

// ---------------------------------------------------------------- this player (server board only)

const PLAYER_KEY = 'dttm.player';
const ADJ = ['Gilded', 'Inked', 'Ember', 'Glass', 'Moonlit', 'Lacquered', 'Lucky', 'Crooked', 'Midnight', 'Velvet', 'Paper', 'Jade', 'Copper', 'Sleepy', 'Restless', 'Silver', 'Smoky', 'Wandering', 'Tidal', 'Waning'];
const NOUN = ['Moth', 'Tanuki', 'Heron', 'Magpie', 'Toad', 'Fox', 'Owl', 'Crane', 'Ferret', 'Carp', 'Badger', 'Hare', 'Weaver', 'Debtor', 'Tinker', 'Gambler', 'Pilgrim', 'Lamplighter', 'Peddler', 'Stargazer'];
export const NAME_MAX = 24;

export interface BoardPlayer { id: string; name: string; post: boolean }

function uuid(): string {
  const c = (globalThis as any).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = new Uint8Array(16);
  if (c?.getRandomValues) c.getRandomValues(b); else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function randomBoardName(rand = Math.random): string {
  return `${ADJ[Math.floor(rand() * ADJ.length)]} ${NOUN[Math.floor(rand() * NOUN.length)]}`;
}

/** A name as the board stores it: one line, no control characters, at most NAME_MAX characters. */
export function cleanName(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u001f\u007f-\u009f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
}

let player: BoardPlayer | null = null;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function boardPlayer(): BoardPlayer {
  if (player) return player;
  let p: Partial<BoardPlayer> = {};
  try { p = JSON.parse(localStorage.getItem(PLAYER_KEY) ?? '{}') ?? {}; } catch { /* storage unavailable */ }
  player = {
    id: typeof p.id === 'string' && UUID_RE.test(p.id) ? p.id : uuid(),
    name: typeof p.name === 'string' && cleanName(p.name) ? cleanName(p.name) : randomBoardName(),
    post: p.post !== false,
  };
  savePlayer();
  return player;
}
function savePlayer() {
  try { localStorage.setItem(PLAYER_KEY, JSON.stringify(player)); } catch { /* storage unavailable: this session only */ }
}

/** Change the name shown on the board. Returns false when the server could not be told (it is kept and sent later). */
export async function renameBoardPlayer(name: string): Promise<boolean> {
  const me = boardPlayer();
  const clean = cleanName(name);
  if (!clean || clean === me.name) return true;
  me.name = clean;
  savePlayer();
  if (boardSource() !== 'remote' || !me.post) return true;
  try {
    await rpc('daily_rename', { p_player: me.id, p_name: clean });
    return true;
  } catch {
    return false;
  }
}

/** Turn posting Daily results to the shared board on or off (off also takes nothing down that was already posted). */
export function setBoardPosting(on: boolean): void {
  boardPlayer().post = on;
  savePlayer();
}

// ---------------------------------------------------------------- results

const SENT_KEY = 'dttm.dailySent';
type Sent = Record<string, string>;
function sentMap(): Sent {
  try { return JSON.parse(localStorage.getItem(SENT_KEY) ?? '{}') ?? {}; } catch { return {}; }
}
function markSent(day: string, sig: string) {
  const m = sentMap();
  m[day] = sig;
  for (const k of Object.keys(m).sort().reverse().slice(6)) delete m[k];
  try { localStorage.setItem(SENT_KEY, JSON.stringify(m)); } catch { /* ignore */ }
}
const sigOf = (r: DailyResult, name: string) => JSON.stringify([r.won, r.night, r.hour, r.paid, r.bestTally, r.attempts, name]);

export type SubmitOutcome = 'sent' | 'closed' | 'failed' | 'off';

/** Send this player's best result for a day to the board. */
export async function submitDailyResult(day: string, res: DailyResult): Promise<SubmitOutcome> {
  const src = boardSource();
  if (src === 'page') return (await pageSubmit(day, res)) ? 'sent' : 'failed';
  if (src !== 'remote') return 'off';
  const me = boardPlayer();
  if (!me.post) return 'off';
  const sig = sigOf(res, me.name);
  try {
    const out = await rpc<{ ok: boolean; reason?: string }>('daily_submit', {
      p_player: me.id, p_name: me.name, p_day: day,
      p_won: !!res.won, p_night: res.night, p_hour: res.hour,
      p_paid: Math.max(0, Math.floor(res.paid)), p_best_tally: Math.max(0, Math.floor(res.bestTally)),
      p_attempts: Math.max(1, res.attempts), p_version: GAME_VERSION.slice(0, 64),
    });
    // A day that has closed will never be accepted: stop trying.
    markSent(day, sig);
    return out?.ok ? 'sent' : 'closed';
  } catch {
    return 'failed';
  }
}

/** Send any of today's or yesterday's results that have not reached the server board yet (one send at a time). */
let flushing: Promise<string[]> | null = null;
export function flushDailyResults(daily: Record<string, DailyResult>): Promise<string[]> {
  flushing ??= flushNow(daily).finally(() => { flushing = null; });
  return flushing;
}
async function flushNow(daily: Record<string, DailyResult>): Promise<string[]> {
  if (boardSource() !== 'remote' || !boardPlayer().post) return [];
  const today = dailyKey();
  const sent = sentMap();
  const done: string[] = [];
  for (const day of [today, prevDailyKey(today)]) {
    const r = daily[day];
    if (!r || sent[day] === sigOf(r, boardPlayer().name)) continue;
    if ((await submitDailyResult(day, r)) === 'sent') done.push(day);
  }
  return done;
}

export interface Board { rows: BoardRow[]; total: number }

/** Everyone's best result for a day, best first: the top `limit`, plus this player's own row. Null when there is no board here. */
export async function loadBoard(day: string, limit = 10): Promise<Board | null> {
  const src = boardSource();
  if (src === 'page') {
    const rows = await pageLoad(day);
    return rows ? { rows, total: rows.length } : null;
  }
  if (src !== 'remote') return null;
  const t0 = Date.now();
  const out = await rpc<{ total: number; now_ms?: number; rows: any[] }>('daily_board', { p_day: day, p_player: boardPlayer().id, p_limit: limit });
  if (typeof out?.now_ms === 'number') setClockSkew(out.now_ms - (t0 + Date.now()) / 2);
  const rows: BoardRow[] = (Array.isArray(out?.rows) ? out.rows : []).map((r) => ({
    uid: '', rank: Number(r.rank) || undefined, name: String(r.name ?? 'A player'), you: !!r.you,
    won: !!r.won, night: Number(r.night) || 1, hour: Number(r.hour) || 0, paid: Number(r.paid) || 0, bestTally: Number(r.bestTally) || 0, attempts: Number(r.attempts) || 1,
  }));
  return { rows, total: Number(out?.total) || rows.length };
}

/** Set the Daily's clock from the server's, so a device with a wrong clock still plays the right day. */
export async function syncDailyClock(): Promise<boolean> {
  if (boardSource() !== 'remote') return false;
  try {
    const t0 = Date.now();
    const out = await rpc<{ now_ms: number }>('daily_clock', {}, 5000);
    if (typeof out?.now_ms !== 'number') return false;
    setClockSkew(out.now_ms - (t0 + Date.now()) / 2);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------- Endless Week (best single Tally of the week's seed)
// The same two stores and the same player as the Daily. The server functions are weekly_submit and weekly_board
// (docs/leaderboard-weekly.sql); this week and last week take posts.

const WSENT_KEY = 'dttm.weeklySent';
function wsentMap(): Sent {
  try { return JSON.parse(localStorage.getItem(WSENT_KEY) ?? '{}') ?? {}; } catch { return {}; }
}
function markWeekSent(week: string, sig: string) {
  const m = wsentMap();
  m[week] = sig;
  for (const k of Object.keys(m).sort().reverse().slice(4)) delete m[k];
  try { localStorage.setItem(WSENT_KEY, JSON.stringify(m)); } catch { /* ignore */ }
}
const wsigOf = (r: WeeklyResult, name: string) => JSON.stringify([r.bestTally, r.night, r.attempts, name]);

/** Send this player's best Tally for a week to the board. */
export async function submitWeeklyResult(week: string, res: WeeklyResult): Promise<SubmitOutcome> {
  const src = boardSource();
  if (src === 'page') return (await pageSubmitWeek(week, res)) ? 'sent' : 'failed';
  if (src !== 'remote') return 'off';
  const me = boardPlayer();
  if (!me.post) return 'off';
  try {
    const out = await rpc<{ ok: boolean }>('weekly_submit', {
      p_player: me.id, p_name: me.name, p_week: week,
      p_best_tally: Math.max(0, Math.floor(res.bestTally)), p_night: Math.max(1, Math.min(1000, Math.floor(res.night))),
      p_attempts: Math.max(1, res.attempts), p_version: GAME_VERSION.slice(0, 64),
    });
    markWeekSent(week, wsigOf(res, me.name));
    return out?.ok ? 'sent' : 'closed';
  } catch {
    return 'failed';
  }
}

/** Send this week's and last week's results that have not reached the server board yet. */
let wflushing: Promise<string[]> | null = null;
export function flushWeeklyResults(weekly: Record<string, WeeklyResult>): Promise<string[]> {
  wflushing ??= (async () => {
    if (boardSource() !== 'remote' || !boardPlayer().post) return [];
    const now = weekKey();
    const sent = wsentMap();
    const done: string[] = [];
    for (const week of [now, prevWeekKey(now)]) {
      const r = weekly[week];
      if (!r || sent[week] === wsigOf(r, boardPlayer().name)) continue;
      if ((await submitWeeklyResult(week, r)) === 'sent') done.push(week);
    }
    return done;
  })().finally(() => { wflushing = null; });
  return wflushing;
}

export interface WeekBoard { rows: WeekRow[]; total: number }

/** Everyone's best Tally for a week, best first: the top `limit`, plus this player's own row. Null when there is no board here. */
export async function loadWeekBoard(week: string, limit = 10): Promise<WeekBoard | null> {
  const src = boardSource();
  if (src === 'page') {
    const rows = await pageLoadWeek(week);
    return rows ? { rows, total: rows.length } : null;
  }
  if (src !== 'remote') return null;
  const out = await rpc<{ total: number; rows: any[] }>('weekly_board', { p_week: week, p_player: boardPlayer().id, p_limit: limit });
  const rows: WeekRow[] = (Array.isArray(out?.rows) ? out.rows : []).map((r) => ({
    uid: '', rank: Number(r.rank) || undefined, name: String(r.name ?? 'A player'), you: !!r.you,
    bestTally: Number(r.bestTally) || 0, night: Number(r.night) || 1, attempts: Number(r.attempts) || 1,
  }));
  return { rows, total: Number(out?.total) || rows.length };
}
