// Glim's wagers: side bets on a round, offered by Glim, the Moon's actuary. The first is One and Done.
//
// The rules every wager keeps (the wager canvas, "true whatever you pick"):
// - Glim posts at most one wager a round, on Dusk and Midnight from Night 2. None on the Collector's round, and none
//   in a tutorial, a practice fight or the Reckoning. The kind comes from the seed, on its own stream, so a wager
//   never shifts the bag, the shop or the Collector, and reloading never changes it.
// - Never the same kind twice running: a round straight after one that posted a kind cannot post that kind again.
//   With One and Done the only kind so far, that puts it on every Dusk from Night 2 (and on Midnight when Dusk had none).
// - The offer stops play until it is answered: Take or Pass. No timer. The opening hand is dealt face down under it
//   and turns over when the player answers, so a "before the deal" wager is made blind.
// - Nothing the player has seen is hidden, and the bag stays open.
// - A win pays with the round, at the odds: Short $3, Fair $6, Long $9. A loss puts the stake ($3) on tonight's tithe
//   at dawn, the moment the wager is lost; Glim's Toss before the Collector then doubles or waives that too.
// - Taking a wager gives up the round's Skip: the slip takes its place.
// - The player can turn Glim's offers off in Settings (the run carries that as `wagersOff`).
import type { RunState, WagerId, WagerPost } from './types';
import { int, makeRng, seedFromString } from './rng';
import { HOUR_NAMES, titheFor } from './run';

export type Odds = 'short' | 'fair' | 'long';
/** What a won wager pays, by its odds. */
export const ODDS_PAY: Record<Odds, number> = { short: 3, fair: 6, long: 9 };
export const ODDS_WORD: Record<Odds, string> = { short: 'Short', fair: 'Fair', long: 'Long' };
/** What a lost wager adds to tonight's tithe. */
export const WAGER_STAKE = 3;

export interface WagerDef {
  id: WagerId;
  name: string;
  /** When Glim posts it. Only "before the deal" so far. */
  when: 'before';
  odds: Odds;
  /** The bet in a few words, for the slip in the Skip row. */
  slip: string;
  /** The bet in a sentence, for the offer and descriptions. `{round}` becomes the round's name. HTML. */
  bet: string;
  /** Called after each Tally of a round the wager was taken in (the score already added): won, lost, or not yet decided. */
  judge: (run: RunState) => 'won' | 'lost' | null;
  /** Glim's line when the player wins, and when the player loses. */
  sayWin: string;
  sayLose: string;
}

export const WAGERS: readonly WagerDef[] = [
  {
    id: 'oneAndDone', name: 'One and Done', when: 'before', odds: 'long', slip: 'First Tally',
    bet: 'Clear {round} with your <b>first Tally</b>.',
    // A "before" wager is taken before any Tally, so the first call is the round's first Tally.
    judge: (run) => (run.score >= run.target ? 'won' : 'lost'),
    sayWin: 'One Tally. Hmph. It goes on your receipt, and I will remember it.',
    sayLose: 'Close. Not close enough.',
  },
];

export const WAGER_BY_ID = Object.fromEntries(WAGERS.map((w) => [w.id, w])) as Record<WagerId, WagerDef>;

/** A wager's bet with the round named. */
export function wagerBet(def: WagerDef, hour: number): string {
  return def.bet.replace('{round}', HOUR_NAMES[hour] ?? 'the round');
}

/** What a wager pays if won. */
export function wagerPay(def: WagerDef): number {
  return ODDS_PAY[def.odds];
}

/** Rounds Glim posts in: Dusk and Midnight from Night 2, outside tutorials, practice and the Reckoning, and only with offers on. */
export function wagerRoundOk(run: RunState): boolean {
  return run.hour < 2 && run.night > 1 && !run.reckoning && !run.tutorial && !run.practice && !run.wagersOff;
}

/** Which kind the seed posts this round, out of those allowed (or null when none is). */
export function wagerKind(seedText: string, night: number, hour: number, prev: WagerId | null): WagerId | null {
  const kinds = WAGERS.filter((w) => w.when === 'before' && w.id !== prev);
  if (!kinds.length) return null;
  return kinds[int(makeRng(seedFromString(`${seedText}|wager|${night}|${hour}`)), kinds.length)].id;
}

/** Called as each round starts (startHour): the last round's post is done with, and Glim may post a new one. */
export function postWager(run: RunState): void {
  if (!run.wager && !wagerRoundOk(run)) return; // nothing posted yet this run, and nothing to post: keep old saves as they were
  const w = (run.wager ??= { cur: null, tithe: {} });
  // The round before this one posted this kind (taken or not): it cannot be posted again straight away.
  const prev = w.cur?.id ?? null;
  w.cur = null;
  if (!wagerRoundOk(run)) return;
  const id = wagerKind(run.seedText, run.night, run.hour, prev);
  if (id) w.cur = { id, night: run.night, hour: run.hour, state: 'offer' };
}

/** This round's wager, whatever its state, or null. (In the market, the round just played.) */
export function wagerNow(run: RunState): WagerPost | null {
  const c = run.wager?.cur;
  return c && c.night === run.night && c.hour === run.hour && !run.reckoning ? c : null;
}

/** Glim's offer is up and waiting for an answer: play holds until it is answered. */
export function wagerOnOffer(run: RunState): boolean {
  return run.phase === 'play' && wagerNow(run)?.state === 'offer';
}

/** The player took this round's wager (still riding, or already won or lost). */
export function wagerTaken(run: RunState): boolean {
  const s = wagerNow(run)?.state;
  return s === 'taken' || s === 'won' || s === 'lost';
}

/** Take Glim's wager. */
export function takeWager(run: RunState): boolean {
  if (!wagerOnOffer(run)) return false;
  wagerNow(run)!.state = 'taken';
  return true;
}

/** Pass on Glim's wager: the round plays as usual, Skip included. */
export function passWager(run: RunState): boolean {
  if (!wagerOnOffer(run)) return false;
  wagerNow(run)!.state = 'passed';
  return true;
}

/** What lost wagers have added to a Night's tithe (before Glim's Toss doubles or waives it). */
export function wagerTithe(run: RunState, night: number): number {
  return run.wager?.tithe[night] ?? 0;
}

/**
 * After a Tally (applyTally, with the score added and before the round is judged paid): settle a wager riding on
 * this round if the Tally decides it. A loss goes on tonight's tithe at once. Returns the outcome, or null.
 */
export function settleWager(run: RunState): 'won' | 'lost' | null {
  const c = wagerNow(run);
  if (!c || c.state !== 'taken') return null;
  const v = WAGER_BY_ID[c.id].judge(run);
  if (!v) return null;
  c.state = v;
  if (v === 'lost') {
    c.was = titheFor(run, run.night);
    run.wager!.tithe[run.night] = wagerTithe(run, run.night) + WAGER_STAKE;
    c.now = titheFor(run, run.night);
  }
  return v;
}
