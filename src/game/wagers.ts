// Glim's wagers: side bets on a round, offered by Glim, the Moon's bookie. So far: One and Done (clear the round with
// your first Tally) and Cold Hands (clear it without Burning), both taken before the deal, and Call Your Shot (your next
// Tally scores half as much again as the Loom shows), offered during the round when the fifth tile lands.
//
// The rules every wager keeps (the wager canvas, "true whatever you pick"):
// - Glim posts at most one wager a round, on Dusk and Midnight from Night 2. None on the Collector's round, and none
//   in a tutorial, a practice fight or the Reckoning. The kind comes from the seed, on its own stream, so a wager
//   never shifts the bag, the shop or the Collector, and reloading never changes it.
// - Never the same kind twice running: a round straight after one that posted a kind cannot post that kind again.
//   A kind that cannot be lost in a round (Cold Hands with no Burns to spend) is not posted in it.
// - A "before" wager is offered as the round starts. A "during" wager waits for its moment (`moment`), and is only
//   offered if the moment comes; skipping the round, or never reaching it, passes it by.
// - The offer stops play until it is answered: Take or Pass. No timer. Before the deal, the opening hand is dealt face
//   down under it and turns over when the player answers, so a "before the deal" wager is made blind.
// - Nothing the player has seen is hidden, and the bag stays open.
// - A win pays with the round, at the odds: Short $3, Fair $6, Long $9. A loss puts the stake ($3) on tonight's tithe
//   at dawn, the moment the wager is lost; Glim's Toss before the Collector then doubles or waives that too.
// - Taking a wager gives up the round's Skip: the slip takes its place.
// - The player can turn Glim's offers off in Settings (the run carries that as `wagersOff`).
import type { RunState, WagerId, WagerPost } from './types';
import { int, makeRng, seedFromString } from './rng';
import { HOUR_NAMES, gridFull, titheFor } from './run';
import { fmt, projectTally } from './scoring';

export type Odds = 'short' | 'fair' | 'long';
/** What a won wager pays, by its odds. */
export const ODDS_PAY: Record<Odds, number> = { short: 3, fair: 6, long: 9 };
export const ODDS_WORD: Record<Odds, string> = { short: 'Short', fair: 'Fair', long: 'Long' };
/** What a lost wager adds to tonight's tithe. */
export const WAGER_STAKE = 3;

export interface WagerDef {
  id: WagerId;
  name: string;
  /** When Glim offers it: as the round starts, before the deal, or during the round when its moment comes. */
  when: 'before' | 'during';
  odds: Odds;
  /** The bet in a few words, for the slip in the Skip row. `{need}` as in `bet`. */
  slip: string;
  /** The bet in a sentence, for the offer and descriptions. `{round}` becomes the round's name, `{need}` and `{base}`
   *  the numbers an in-round bet was made on. HTML. */
  bet: string;
  /** A "during" wager: after each tile placed, is this its moment? The numbers the bet is made on, or null. */
  moment?: (run: RunState) => { need: number; base: number } | null;
  /** Called after each Tally of a round the wager was taken in (the score already added, `tally` the Tally's own
   *  total): won, lost, or not yet decided. */
  judge: (run: RunState, tally: number, post: WagerPost) => 'won' | 'lost' | null;
  /** A Burn loses it on the spot. */
  lostOnBurn?: boolean;
  /** Whether it can be posted in this round (it must be possible to lose). Default: always. */
  ok?: (run: RunState) => boolean;
  /** When a loss lands, in a few words, for descriptions: "the moment you Burn". */
  loseWhen: string;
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
    loseWhen: 'if the first Tally falls short',
    sayWin: 'One Tally. Fine. Fine! I’ll win it back. I always win it back.',
    sayLose: 'Short! Short! Oh, I needed that one.',
  },
  {
    id: 'coldHands', name: 'Cold Hands', when: 'before', odds: 'short', slip: 'No Burns',
    bet: 'Clear {round} <b>without Burning</b>.',
    // Still riding after a Tally means no Burn yet: it is won when the round is paid, and waits otherwise.
    judge: (run) => (run.score >= run.target ? 'won' : null),
    lostOnBurn: true,
    ok: (run) => run.burnsLeft > 0,
    loseWhen: 'the moment you Burn',
    sayWin: 'Not one Burn? Your hands are colder than my luck. Take it.',
    sayLose: 'A Burn! My antenna twitched. It always twitches first.',
  },
  {
    id: 'callYourShot', name: 'Call Your Shot', when: 'during', odds: 'fair', slip: '{need}+',
    bet: 'Your next Tally scores at least <b class="wg-need">{need}</b>. That’s 1.5× the +{base} the Loom shows now.',
    // Offered when the fifth tile lands (or later in the build, once a line scores), with a Tally left, the round unpaid
    // and room on the Loom (a full Loom Tallies at once, so nothing could be built past what it shows).
    moment: (run) => {
      if (run.grid.filter((t) => t).length < SHOT_TILES || gridFull(run) || run.talliesLeft < 1 || run.score >= run.target) return null;
      const p = projectTally(run);
      if (!p.lines.length || p.total <= 0) return null;
      return { base: p.total, need: Math.ceil(p.total * SHOT_X) };
    },
    judge: (_run, tally, post) => (tally >= (post.need ?? Infinity) ? 'won' : 'lost'),
    loseWhen: 'if your next Tally falls short',
    sayWin: 'You called it?! Who told you? Somebody told you.',
    sayLose: 'Big talk, small Tally. My favourite kind.',
  },
];

/** Call Your Shot: how many tiles on the Loom before Glim offers it, and how far past the Loom's score the bet goes. */
export const SHOT_TILES = 5;
export const SHOT_X = 1.5;

export const WAGER_BY_ID = Object.fromEntries(WAGERS.map((w) => [w.id, w])) as Record<WagerId, WagerDef>;

/** A wager's bet with the round named, and an in-round bet's numbers filled in. */
export function wagerBet(def: WagerDef, hour: number, post?: WagerPost | null): string {
  return fill(def.bet.replace('{round}', HOUR_NAMES[hour] ?? 'the round'), post);
}

/** A wager's slip words, with an in-round bet's numbers filled in. */
export function wagerSlipWords(def: WagerDef, post?: WagerPost | null): string {
  return fill(def.slip, post);
}

const fill = (s: string, post?: WagerPost | null) =>
  s.replace('{need}', post?.need != null ? fmt(post.need) : '?').replace('{base}', post?.base != null ? fmt(post.base) : '?');

/** What a wager pays if won. */
export function wagerPay(def: WagerDef): number {
  return ODDS_PAY[def.odds];
}

/** Rounds Glim posts in: Dusk and Midnight from Night 2, outside tutorials, practice and the Reckoning, and only with offers on. */
export function wagerRoundOk(run: RunState): boolean {
  return run.hour < 2 && run.night > 1 && !run.reckoning && !run.tutorial && !run.practice && !run.wagersOff;
}

/** Which kind the seed posts this round, out of those allowed (or null when none is). `run` rules out kinds that cannot be lost in it. */
export function wagerKind(seedText: string, night: number, hour: number, prev: WagerId | null, run?: RunState): WagerId | null {
  const kinds = WAGERS.filter((w) => w.id !== prev && (!run || !w.ok || w.ok(run)));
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
  const id = wagerKind(run.seedText, run.night, run.hour, prev, run);
  if (id) w.cur = { id, night: run.night, hour: run.hour, state: WAGER_BY_ID[id].when === 'before' ? 'offer' : 'waiting' };
}

/** After a tile is placed (place()): a "during" wager whose moment has come is offered now. Returns true if one was. */
export function wagerMoment(run: RunState): boolean {
  const c = wagerNow(run);
  if (!c || c.state !== 'waiting' || run.phase !== 'play') return false;
  const at = WAGER_BY_ID[c.id].moment?.(run);
  if (!at) return false;
  Object.assign(c, at, { state: 'offer' });
  return true;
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
export function settleWager(run: RunState, tally: number): 'won' | 'lost' | null {
  const c = wagerNow(run);
  if (!c || c.state !== 'taken') return null;
  const v = WAGER_BY_ID[c.id].judge(run, tally, c);
  if (!v) return null;
  decide(run, c, v);
  return v;
}

/** After a Burn (burn(), once it has gone through): a wager that a Burn loses is lost now. Returns true if one was. */
export function settleWagerOnBurn(run: RunState): boolean {
  const c = wagerNow(run);
  if (!c || c.state !== 'taken' || !WAGER_BY_ID[c.id].lostOnBurn) return false;
  decide(run, c, 'lost');
  return true;
}

/** Settle a wager: a loss goes on tonight's tithe at once. */
function decide(run: RunState, c: WagerPost, v: 'won' | 'lost') {
  c.state = v;
  if (v === 'lost') {
    c.was = titheFor(run, run.night);
    run.wager!.tithe[run.night] = wagerTithe(run, run.night) + WAGER_STAKE;
    c.now = titheFor(run, run.night);
  }
}
