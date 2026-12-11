// Glim's talk: which of his lines he says, and when (the lines are in glim-lines.ts).
//
// He speaks at three moments: an opener on each wager offer, a line on his card when the round pays, and a line on
// each side of the Toss (the offer, then heads or tails). The same rules hold as for Wilbur (merchant-talk.ts):
// - Lines come from shuffled bags: every line in a pool once before any repeats, a new bag never opens on the line
//   played last, and the bags are saved, so relaunching the game does not bring the same lines back.
// - One line per moment, kept while it lasts (main.ts holds it in S.ui.glim), so a redraw never changes his mind.
// - Poking his portrait on an offer brings the rest of a story beat first. After that it is plain chat, three lines a
//   Night, then one to say he is busy, then only a look.
// - His opener knows the situation: the first offer of a run (and how the last run ended), what happened to his last
//   offer this run (passed, won, lost), the Collector next, a heavy or light purse, a late Night, the kind of wager.
// - His story (GLIM_BEATS) carries across runs in profile.glim, paced by the offers he has made and how they went.

import type { Mood, StoryLine } from './merchant-story';
import type { WagerId } from '../game/types';
import { WAGERS } from '../game/wagers';
import {
  CHAT, CHAT_DONE, GLIM_BEATS, PITCH, PITCH_AFTER_LOST, PITCH_AFTER_PASS, PITCH_AFTER_WON, PITCH_BOSS, PITCH_BROKE,
  PITCH_FIRST, PITCH_KIND, PITCH_LATE, PITCH_RICH, PITCH_RUN_LOST, PITCH_RUN_WON, RESULT_LOST, RESULT_LOST_KIND,
  RESULT_WON, RESULT_WON_KIND, TOSS_HEADS, TOSS_OFFER, TOSS_TAILS, type GlimBeat, type GlimStoryCtx,
} from './glim-lines';

export interface GlimSay { say: string; mood: Mood }

export type GlimPool =
  | 'pitch' | `pitch:${WagerId}` | 'pitchAfterPass' | 'pitchAfterWon' | 'pitchAfterLost' | 'pitchLate' | 'pitchBroke'
  | 'pitchRich' | 'pitchFirst' | 'pitchRunLost' | 'pitchRunWon' | 'pitchBoss'
  | 'won' | 'lost' | `won:${WagerId}` | `lost:${WagerId}`
  | 'tossOffer' | 'tossHeads' | 'tossTails' | 'chat' | 'chatDone';

const byKind = (f: (id: WagerId) => string[], prefix: string) =>
  Object.fromEntries(WAGERS.map((w) => [`${prefix}:${w.id}`, f(w.id)]));

/** Every pool, and the face he says it with. */
export const GLIM_POOLS: Record<GlimPool, { lines: string[]; mood: Mood }> = Object.fromEntries(Object.entries({
  pitch: [PITCH, 'open'], pitchAfterPass: [PITCH_AFTER_PASS, 'wry'], pitchAfterWon: [PITCH_AFTER_WON, 'wry'],
  pitchAfterLost: [PITCH_AFTER_LOST, 'glad'], pitchLate: [PITCH_LATE, 'open'], pitchBroke: [PITCH_BROKE, 'wry'],
  pitchRich: [PITCH_RICH, 'glad'], pitchFirst: [PITCH_FIRST, 'open'], pitchRunLost: [PITCH_RUN_LOST, 'wry'],
  pitchRunWon: [PITCH_RUN_WON, 'glad'], pitchBoss: [PITCH_BOSS, 'wry'],
  won: [RESULT_WON, 'sour'], lost: [RESULT_LOST, 'glad'],
  tossOffer: [TOSS_OFFER, 'wry'], tossHeads: [TOSS_HEADS, 'sour'], tossTails: [TOSS_TAILS, 'glad'],
  chat: [CHAT, 'wry'], chatDone: [CHAT_DONE, 'open'],
  ...Object.fromEntries(Object.entries(byKind((id) => PITCH_KIND[id], 'pitch')).map(([k, v]) => [k, [v, 'open']])),
  // Each kind's own line from game/wagers.ts leads its pool.
  ...Object.fromEntries(Object.entries(byKind((id) => [WAGERS.find((w) => w.id === id)!.sayWin, ...RESULT_WON_KIND[id]], 'won')).map(([k, v]) => [k, [v, 'sour']])),
  ...Object.fromEntries(Object.entries(byKind((id) => [WAGERS.find((w) => w.id === id)!.sayLose, ...RESULT_LOST_KIND[id]], 'lost')).map(([k, v]) => [k, [v, 'glad']])),
} as Record<string, [string[], Mood]>).map(([k, [lines, mood]]) => [k, { lines, mood }])) as Record<GlimPool, { lines: string[]; mood: Mood }>;

// ---------------------------------------------------------------- the shuffle bag

type Bag = { rest: number[]; last: number };
const BAGS_KEY = 'dttm.glimtalk';
let bags: Record<string, Bag> | null = null;

function loadBags(): Record<string, Bag> {
  if (bags) return bags;
  bags = {};
  try {
    const raw = JSON.parse(localStorage.getItem(BAGS_KEY) ?? '{}') as Record<string, Bag>;
    for (const [key, b] of Object.entries(raw)) {
      const size = GLIM_POOLS[key as GlimPool]?.lines.length;
      // Ignore a saved bag that no longer matches its pool (lines were added or removed).
      if (size && Array.isArray(b?.rest) && b.rest.every((i) => Number.isInteger(i) && i >= 0 && i < size)
        && Number.isInteger(b.last) && b.last < size) bags[key] = { rest: [...b.rest], last: b.last };
    }
  } catch { /* no saved bags */ }
  return bags;
}
function saveBags(): void {
  try { localStorage.setItem(BAGS_KEY, JSON.stringify(bags)); } catch { /* ignore */ }
}

/** Test hook: forget the in-memory bags so they are reloaded from storage. */
export function _forgetGlimBags(): void { bags = null; }

export interface GlimCtx { night?: number; gold?: number; tithe?: number; beaten?: number }

/** Fill in a line's placeholders. */
export function fillGlim(say: string, c: GlimCtx = {}): string {
  return say.replaceAll('{n}', String(c.night ?? 1)).replaceAll('{gold}', `$${c.gold ?? 0}`)
    .replaceAll('{tithe}', `$${c.tithe ?? 0}`).replaceAll('{beaten}', String(c.beaten ?? 0));
}

/** The next line from a pool. Every line plays once before any repeats; a new bag never opens on the last line played. */
export function pickGlimLine(id: GlimPool, ctx: GlimCtx = {}, rnd: () => number = Math.random): GlimSay {
  const pool = GLIM_POOLS[id];
  if (!pool) throw new Error(`No Glim lines for ${id}`);
  const all = loadBags();
  const bag = all[id] ?? (all[id] = { rest: [], last: -1 });
  if (!bag.rest.length) {
    const order = pool.lines.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const n = order.length;
    if (n > 1 && order[n - 1] === bag.last) [order[n - 1], order[0]] = [order[0], order[n - 1]]; // pop() takes from the end
    bag.rest = order;
  }
  bag.last = bag.rest.pop()!;
  saveBags();
  return { say: fillGlim(pool.lines[bag.last], ctx), mood: pool.mood };
}

// ---------------------------------------------------------------- which pool

export interface PitchCtx {
  kind: WagerId; night: number; hour: number; gold: number;
  /** His first offer of this run. */
  first: boolean;
  /** How the run before this one ended, when there was one. */
  lastRun?: 'won' | 'lost';
  /** What became of his last offer this run. */
  last?: 'won' | 'lost' | 'passed';
}

/** Which pool an offer's opener comes from: the special occasions often win; otherwise the wager's own or any. */
export function pitchKey(c: PitchCtx, rnd: () => number = Math.random): GlimPool {
  if (c.first) {
    if (c.lastRun && rnd() < 0.5) return c.lastRun === 'won' ? 'pitchRunWon' : 'pitchRunLost';
    if (rnd() < 0.6) return 'pitchFirst';
  }
  if (c.last && rnd() < 0.5) return c.last === 'passed' ? 'pitchAfterPass' : c.last === 'won' ? 'pitchAfterWon' : 'pitchAfterLost';
  if (c.hour === 1 && rnd() < 0.3) return 'pitchBoss';
  if (c.gold >= 25 && rnd() < 0.4) return 'pitchRich';
  if (c.gold <= 3 && rnd() < 0.4) return 'pitchBroke';
  if (c.night >= 6 && rnd() < 0.3) return 'pitchLate';
  return rnd() < 0.4 ? `pitch:${c.kind}` : 'pitch';
}

/** Which pool his card's line comes from: the wager's own half the time (a stake wager's, always). `state` is how it went for the player. */
export function resultKey(state: 'won' | 'lost', kind: WagerId, rnd: () => number = Math.random): GlimPool {
  // (a stake wager always speaks for itself: the general lines are about money and the tithe)
  if (WAGERS.find((w) => w.id === kind)?.stakes) return `${state}:${kind}`;
  return rnd() < 0.5 ? `${state}:${kind}` : state;
}

/** Plain chats a Night before he says he is busy. */
export const CHATS_A_NIGHT = 3;

/** A poke with no story left to tell: plain chat, then "back to business" once, then nothing (only a look). */
export function chatPool(chatsTonight: number): GlimPool | null {
  return chatsTonight < CHATS_A_NIGHT ? 'chat' : chatsTonight === CHATS_A_NIGHT ? 'chatDone' : null;
}

// ---------------------------------------------------------------- his story

/** Offers that must pass between one beat and the next. */
export const GLIM_BEAT_GAP = 4;

/**
 * The next beat to tell, if one is due (the very first is told at once), and how many beats are told once it is: beats
 * that no longer make sense (the side bet, once the Moon has already been beaten) are passed over on the way.
 */
export function dueGlimBeat(c: GlimStoryCtx): { beat: GlimBeat; told: number } | null {
  let i = c.told;
  while (GLIM_BEATS[i]?.skip?.(c)) i++;
  const next = GLIM_BEATS[i];
  if (!next) return null;
  if (c.told > 0 && c.since < GLIM_BEAT_GAP) return null;
  return next.due(c) ? { beat: next, told: i + 1 } : null;
}

export type { StoryLine };
