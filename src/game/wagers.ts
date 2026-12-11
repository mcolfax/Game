// Glim's wagers: side bets on a round, offered by Glim, the Moon's actuary. So far: One and Done (clear the round with
// your first Tally) and Cold Hands (clear it without Burning), both taken before the deal; Call Your Shot (your last
// tile doubles what the Loom shows), offered during the round when the eighth tile lands; and Let It Ride
// (play the Tally you have to spare: it must score three-quarters of the debt), offered on the Tally that pays the round. And
// Second Wind, which is not a bet at all but a Tally bought on credit: when the last Tally leaves the round unpaid,
// Glim offers one more, for a price on tonight's tithe that climbs each time it is taken in a run. Over the Line (finish
// the round at three times its debt), taken before the deal, changes how the round ends: paying the debt no
// longer ends it while the line is short, and after each Tally that leaves it there Glim asks: keep going, or stop and
// lose. Top That (your next Tally beats this one), offered on the later Nights after a Tally worth half the debt or
// more that leaves the round unpaid.
//
// The rules every wager keeps (the wager canvas, "true whatever you pick"):
// - Glim turns up on about half the Nights from Night 2 (GLIM_NIGHTS), and posts one wager that Night, on Dusk or
//   Midnight: an occasion, not a pop-up every round. None on the Collector's round, and none in a tutorial, a practice
//   fight or the Reckoning. Whether Glim comes, the round and the kind come from the seed, on their own streams, so a
//   wager never shifts the bag, the shop or the Collector, and reloading never changes it. Glim's Book (a Charter)
//   brings Glim every Night.
// - Never the same kind twice running: Glim's next post is another kind than the last.
//   A kind that cannot be lost in a round (Cold Hands with no Burns to spend) is not posted in it.
// - A "before" wager is offered as the round starts. A "during" wager waits for its moment (`moment`, checked after a
//   tile is placed or, for `at: 'pay'`, on the Tally that pays the round, or for `at: 'tally'`, after a Tally that
//   leaves it unpaid), and is only offered if the moment comes;
//   skipping the round, or never reaching it, passes it by. An offer on the paying Tally holds the round open: Pass and
//   the round pays at once, Take and it is played on. Second Wind's, on the Tally that loses the round (`at: 'short'`),
//   holds it open the same way: Pass and the round is lost. A taken Over the Line holds a paid round open short of its
//   line (`chase`, `ask`): Keep going and play on, Stop here and the wager is lost and the round pays.
// - The offer stops play until it is answered: Take or Pass. No timer. Before the deal, the opening hand is dealt face
//   down under it and turns over when the player answers, so a "before the deal" wager is made blind.
// - Nothing the player has seen is hidden, and the bag stays open.
// - A win pays with the round, at the odds: Short $3, Fair $6, Long $9. A loss puts the stake ($3) on tonight's tithe
//   at dawn, the moment the wager is lost; Glim's Toss before the Collector then doubles or waives that too.
// - Taking a wager gives up the round's Skip: the slip takes its place.
// - The player can turn Glim's offers off in Settings (the run carries that as `wagersOff`).
//
// Glim's kit (kit.ts), the items that care about wagers, hooks in here: a trinket's `onWager` hears each wager decided
// (the Notched Stick), `wagerRides` tells the Hand Warmer and the Slip Runner a wager is riding, a Marked Coin marks the
// round's post (`marked`) and Glim's Favour (`wagerPayMult`) multiplies what a win pays, and Glim's Book
// (`glimNightly`) brings Glim every Night.
import type { RunState, WagerId, WagerPost } from './types';
import { int, makeRng, next, seedFromString } from './rng';
import { HOUR_NAMES, HOUR_PAY, gridFull, loseRound, payRound, titheFor } from './run';
import { fmt, projectTally } from './scoring';
import { TRINKET_BY_ID } from './trinkets';

export type Odds = 'short' | 'fair' | 'long';
/** When a "during" wager's moment is looked for (wagerMoment). */
export type WagerAt = 'place' | 'pay' | 'short' | 'tally';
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
  /** A "during" wager: is this its moment? The numbers the bet is made on, or null. Asked after each tile placed, or
   *  with `at: 'pay'`, on the Tally that pays the round, or with `at: 'short'`, on the last Tally when it leaves the
   *  round unpaid, or with `at: 'tally'`, after any other Tally that leaves it unpaid (`tally` that Tally's own total). */
  moment?: (run: RunState, tally?: number) => Pick<WagerPost, 'need' | 'base' | 'pay' | 'stake'> | null;
  at?: WagerAt;
  /** Not a bet but a purchase (Second Wind): taking it puts its price on tonight's tithe at once, the post is settled
   *  'lost' there and then (that is what the price is), and there is nothing to win. */
  bought?: boolean;
  /** A bought kind's offer: what taking it gives the player. */
  buys?: (run: RunState) => void;
  /** Called after each Tally of a round the wager was taken in (the score already added, `tally` the Tally's own
   *  total): won, lost, or not yet decided. */
  judge: (run: RunState, tally: number, post: WagerPost) => 'won' | 'lost' | null;
  /** A Burn loses it on the spot. */
  lostOnBurn?: boolean;
  /** A "before" wager made on numbers (Over the Line: the line and the debt): set when it is posted, so the offer shows
   *  them and they hold for the round. */
  numbers?: (run: RunState) => Pick<WagerPost, 'need' | 'base'>;
  /** Paying the debt does not end the round while this is riding: Glim asks after each Tally that leaves the round paid
   *  but undecided, keep going or stop (Over the Line). */
  chase?: boolean;
  /** Whether it can be posted in this round (it must be possible to lose). Default: always. */
  ok?: (run: RunState) => boolean;
  /** When a loss lands, in a few words, for descriptions: "the moment you Burn". */
  loseWhen: string;
  /** Glim's line when the player wins, and when the player loses. */
  sayWin: string;
  sayLose: string;
}

/** Over the Line: the round's line, as a multiple of its debt; and the first Night it is posted on. */
export const OVER_X = 3;
export const OVER_NIGHT = 4;
/** Top That: how big a Tally must be, as a share of the round's debt, for Glim to bet the next one won't beat it; and
 *  the first Night it is posted on. */
export const TOP_X = 0.5;
export const TOP_NIGHT = 5;
/** The line in words, for the bet: "three times its 2,600 debt". */
const OVER_WORDS: Record<number, string> = { 1.5: 'half again over', 2: 'twice', 2.5: 'two and a half times', 3: 'three times' };

export const WAGERS: readonly WagerDef[] = [
  {
    id: 'oneAndDone', name: 'One and Done', when: 'before', odds: 'fair', slip: 'First Tally',
    bet: 'Clear {round} with your <b>first Tally</b>.',
    // A "before" wager is taken before any Tally, so the first call is the round's first Tally.
    judge: (run) => (run.score >= run.target ? 'won' : 'lost'),
    loseWhen: 'if the first Tally falls short',
    sayWin: 'One Tally. Hmph. It goes on your receipt, and I will remember it.',
    sayLose: 'Close. Not close enough.',
  },
  {
    id: 'coldHands', name: 'Cold Hands', when: 'before', odds: 'short', slip: 'No Burns',
    bet: 'Clear {round} <b>without Burning</b>.',
    // Still riding after a Tally means no Burn yet: it is won when the round is paid, and waits otherwise.
    judge: (run) => (run.score >= run.target ? 'won' : null),
    lostOnBurn: true,
    ok: (run) => run.burnsLeft > 0,
    loseWhen: 'the moment you Burn',
    sayWin: 'Not one Burn. Cold hands, cold coin. Take it.',
    sayLose: 'One Burn was all it took. I felt it from here.',
  },
  {
    id: 'callYourShot', name: 'Call Your Shot', when: 'during', odds: 'fair', slip: '{need}+',
    bet: 'Your next Tally scores at least <b class="wg-need">{need}</b>. That’s twice the +{base} the Loom shows now, with one cell left.',
    // Offered when the eighth tile lands, with one cell left, a tile in hand to fill it, a Tally left and the round
    // unpaid, if a line scores: Glim bets the last tile cannot double what the Loom shows (a full Loom Tallies at once).
    moment: (run) => {
      if (run.grid.filter((t) => t).length < SHOT_TILES || gridFull(run) || !run.hand.length || run.talliesLeft < 1 || run.score >= run.target) return null;
      const p = projectTally(run);
      if (!p.lines.length || p.total <= 0) return null;
      return { base: p.total, need: Math.ceil(p.total * SHOT_X) };
    },
    judge: (_run, tally, post) => (tally >= (post.need ?? Infinity) ? 'won' : 'lost'),
    loseWhen: 'if your next Tally falls short',
    sayWin: 'You called it. I do hate it when they call it.',
    sayLose: 'Big talk. Small Tally.',
  },
  {
    id: 'letItRide', name: 'Let It Ride', when: 'during', at: 'pay', odds: 'short', slip: '{need}+',
    bet: 'The round is paid, with a Tally to spare. Play it: it must score at least <b class="wg-need">{need}</b> on its own, three-quarters of the debt. The round pays either way.',
    // Offered on the Tally that pays the round, with a Tally left and tiles to play it with. It wins or loses the
    // round's pay ("cleared"), which Unused Tallies then pays $1 less for.
    moment: (run) => {
      if (run.talliesLeft < 1 || !run.hand.length || run.score < run.target) return null;
      const pay = HOUR_PAY[run.hour] + run.mods.payAdd;
      return { base: run.target, need: Math.ceil(run.target * RIDE_X), pay, stake: pay };
    },
    judge: (_run, tally, post) => (tally >= (post.need ?? Infinity) ? 'won' : 'lost'),
    loseWhen: 'if the Tally you play falls short',
    sayWin: 'Double or nothing, and you chose double. How tiresome.',
    sayLose: 'You were paid. You could have stopped. They never stop.',
  },
  {
    id: 'secondWind', name: 'Second Wind', when: 'during', at: 'short', bought: true, odds: 'short', slip: 'One more Tally',
    bet: 'Your last Tally left {round} <b class="wg-need">{need}</b> short. Take one more Tally, on tonight’s tithe. If it falls short too, the run ends.',
    // Offered on the last Tally when it leaves the round unpaid, with tiles in hand to play one more (not when the bag
    // has run dry). One a round: taken, it is settled at once, so the moment cannot come again.
    moment: (run) => {
      const price = windPrice(run);
      if (price == null || run.talliesLeft > 0 || !run.hand.length || run.score >= run.target) return null;
      return { base: run.score, need: run.target - run.score, pay: 0, stake: price };
    },
    buys: (run) => {
      run.talliesLeft += 1;
      run.wager!.winds = (run.wager!.winds ?? 0) + 1;
    },
    judge: () => null,
    // Not posted once the price ladder is used up.
    ok: (run) => windPrice(run) != null,
    loseWhen: 'when you take it',
    sayWin: '',
    sayLose: 'Breathe. It goes on the tithe, and the tithe comes at dawn.',
  },
  {
    id: 'overTheLine', name: 'Over the Line', when: 'before', chase: true, odds: 'fair', slip: '{need}+',
    bet: `Finish {round} at <b class="wg-need">{need}</b> or more, ${OVER_WORDS[OVER_X] ?? `${OVER_X}×`} its {base} debt. Paying the debt won’t end the round: keep going, or stop and lose.`,
    numbers: (run) => ({ base: run.target, need: Math.ceil(run.target * OVER_X) }),
    // Won the moment the round's score reaches the line. Lost when the Tallies (or the tiles) run out short of it, or
    // when the player stops (stopWager, by Passing Glim's ask).
    judge: (run, _tally, post) => (run.score >= (post.need ?? Infinity) ? 'won' : run.talliesLeft <= 0 || !run.hand.length ? 'lost' : null),
    // Not on the early Nights, when a round's line is easy to reach.
    ok: (run) => run.night >= OVER_NIGHT,
    loseWhen: 'if you stop short of the line or your Tallies run out',
    sayWin: 'Over the line. I drew it there so you would not reach it.',
    sayLose: 'Paid, but short of my line. That part is mine.',
  },
  {
    id: 'topThat', name: 'Top That', when: 'during', at: 'tally', odds: 'fair', slip: 'Beat {need}',
    bet: 'Your next Tally beats this one: it scores more than <b class="wg-need">{need}</b>.',
    // Offered after a big Tally, worth half the debt or more, that leaves the round unpaid with a Tally and tiles to
    // play it with. The next Tally decides it: it must score more than this one did (a tie is a loss).
    moment: (run, tally) => {
      if (tally == null || tally < TOP_X * run.target || run.score >= run.target || run.talliesLeft < 1 || !run.hand.length) return null;
      return { base: tally, need: tally };
    },
    judge: (_run, tally, post) => (tally > (post.need ?? Infinity) ? 'won' : 'lost'),
    // Only on the later Nights: early on, the next Tally nearly always beats the last.
    ok: (run) => run.night >= TOP_NIGHT,
    loseWhen: 'if your next Tally doesn’t beat it',
    sayWin: 'Topped. I had that Tally down as your best.',
    sayLose: 'Your best was behind you. It usually is.',
  },
];

/** Second Wind's price on tonight's tithe, by how many have been taken this run. Past the last, Glim stops offering it. */
export const WIND_PRICES = [3, 5, 8, 12, 17] as const;

/** What the next Second Wind costs this run, or null when the ladder is used up. */
export function windPrice(run: RunState): number | null {
  return WIND_PRICES[run.wager?.winds ?? 0] ?? null;
}

/** Let It Ride: the share of the round's debt the Tally to spare must score on its own. */
export const RIDE_X = 0.75;

/** Call Your Shot: how many tiles on the Loom when Glim offers it (one cell left: earlier, the tiles still to come nearly
 *  always carry the Tally past any bar; see DESIGN.md), and how far past the Loom's score the bet goes. */
export const SHOT_TILES = 8;
export const SHOT_X = 2;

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

/** What a wager pays if won: its odds, or what this bet was made for (Let It Ride: the round's pay; Second Wind: none),
 *  doubled if a Marked Coin marked it, and by Glim's Favour. */
export function wagerPay(def: WagerDef, post: WagerPost | null | undefined, run: RunState | null | undefined): number {
  return (post?.pay ?? ODDS_PAY[def.odds]) * (post?.marked ? 2 : 1) * (run?.mods.wagerPayMult ?? 1);
}

/** What a lost wager puts on tonight's tithe: $3, or what this bet was made for (Let It Ride: the round's pay; Second
 *  Wind: its price). */
export function wagerStake(post?: WagerPost | null): number {
  return post?.stake ?? WAGER_STAKE;
}

/** Rounds Glim posts in: Dusk and Midnight from Night 2, outside tutorials, practice and the Reckoning, and only with offers on. */
export function wagerRoundOk(run: RunState): boolean {
  return run.hour < 2 && run.night > 1 && !run.reckoning && !run.tutorial && !run.practice && !run.wagersOff;
}

/** Glim turns up on about this share of the Nights from Night 2, and posts on one round of the Night, Dusk or Midnight:
 *  a wager is an occasion, not a pop-up every round. Glim's Book (a Charter) brings Glim every Night. */
export const GLIM_NIGHTS = 0.5;

/** The round Glim posts in on a Night (0 Dusk, 1 Midnight), or null when Glim stays away that Night. From the seed, on
 *  its own stream: both draws are always made, so Glim's Book only adds Nights and never moves a round. */
export function glimHour(seedText: string, night: number, run?: RunState): number | null {
  const r = makeRng(seedFromString(`${seedText}|glim|${night}`));
  const comes = next(r) < GLIM_NIGHTS;
  const hour = int(r, 2);
  return comes || (run?.mods?.glimNightly ?? 0) > 0 ? hour : null;
}

/** Which kind the seed posts this round, out of those allowed (or null when Glim posts none: not Glim's round this
 *  Night, or no kind allowed). `run` rules out kinds that cannot be lost in it. */
export function wagerKind(seedText: string, night: number, hour: number, prev: WagerId | null, run?: RunState): WagerId | null {
  if (glimHour(seedText, night, run) !== hour) return null;
  const kinds = WAGERS.filter((w) => w.id !== prev && (!run || !w.ok || w.ok(run)));
  if (!kinds.length) return null;
  return kinds[int(makeRng(seedFromString(`${seedText}|wager|${night}|${hour}`)), kinds.length)].id;
}

/** Called as each round starts (startHour): the last round's post is done with, and Glim may post a new one. */
export function postWager(run: RunState): void {
  if (!run.wager && !wagerRoundOk(run)) return; // nothing posted yet this run, and nothing to post: keep old saves as they were
  const w = (run.wager ??= { cur: null, tithe: {} });
  // Glim's last post (taken or not) was this kind: it cannot be posted again straight away.
  const prev = w.last ?? w.cur?.id ?? null;
  w.cur = null;
  if (!wagerRoundOk(run)) return;
  const id = wagerKind(run.seedText, run.night, run.hour, prev, run);
  if (id) w.last = id;
  if (id) w.cur = { id, night: run.night, hour: run.hour, state: WAGER_BY_ID[id].when === 'before' ? 'offer' : 'waiting', ...WAGER_BY_ID[id].numbers?.(run) };
}

/**
 * A "during" wager whose moment has come is offered now: after a tile is placed (place(), `at` 'place'), or on the Tally
 * that pays the round (applyTally, `at` 'pay', where the offer holds the round open), or on the last Tally when it
 * leaves the round unpaid (applyTally, `at` 'short', the same), or after any other Tally that leaves it unpaid
 * (applyTally, `at` 'tally', with that Tally's total). Returns true if one was.
 */
export function wagerMoment(run: RunState, at: WagerAt = 'place', tally?: number): boolean {
  const c = wagerNow(run);
  if (!c || c.state !== 'waiting' || run.phase !== 'play') return false;
  const def = WAGER_BY_ID[c.id];
  if ((def.at ?? 'place') !== at) return false;
  // Asked as if offered (wagerRides), so a bet made on the Loom's score counts the kit items that would ride with it.
  c.state = 'offer';
  const nums = def.moment?.(run, tally);
  if (!nums) { c.state = 'waiting'; return false; }
  Object.assign(c, nums);
  return true;
}

/** A wager is riding on the Tally about to be played: taken and not yet decided, or up on offer (so the Loom's preview,
 *  and the numbers Call Your Shot is offered on, already count what the Hand Warmer and the Slip Runner add if it is
 *  taken). Not a bought one: Second Wind's extra Tally rides nothing. */
export function wagerRides(run: RunState): boolean {
  const c = wagerNow(run);
  return !!c && (c.state === 'taken' || c.state === 'offer') && !WAGER_BY_ID[c.id].bought && run.phase === 'play';
}

/** This round's wager, whatever its state, or null. (In the market, the round just played.) */
export function wagerNow(run: RunState): WagerPost | null {
  const c = run.wager?.cur;
  return c && c.night === run.night && c.hour === run.hour && !run.reckoning ? c : null;
}

/** Glim's offer is up and waiting for an answer (or, with Over the Line riding on a paid round, Glim is asking: keep
 *  going or stop): play holds until it is answered. */
export function wagerOnOffer(run: RunState): boolean {
  const c = wagerNow(run);
  return run.phase === 'play' && !!c && (c.state === 'offer' || (c.state === 'taken' && !!c.ask));
}

/** Over the Line is riding and the round is paid, short of the line: Glim is asking whether to keep going or stop. */
export function wagerAsking(run: RunState): boolean {
  return wagerOnOffer(run) && !!wagerNow(run)!.ask;
}

/**
 * After a Tally that leaves the round paid (applyTally, once the wager has been judged): if a wager that chases is still
 * riding, the round is held while Glim asks, keep going or stop. Returns true if it is.
 */
export function wagerAsk(run: RunState): boolean {
  const c = wagerNow(run);
  if (!c || c.state !== 'taken' || !WAGER_BY_ID[c.id].chase || run.score < run.target) return false;
  c.ask = true;
  return true;
}

/** The player took this round's wager (still riding, or already won or lost). */
export function wagerTaken(run: RunState): boolean {
  const s = wagerNow(run)?.state;
  return s === 'taken' || s === 'won' || s === 'lost';
}

/** Take Glim's wager. */
export function takeWager(run: RunState): boolean {
  if (!wagerOnOffer(run)) return false;
  const c = wagerNow(run)!;
  // Glim asked (Over the Line, on a paid round short of the line): Take is "Keep going", and the round plays on.
  if (c.ask) { delete c.ask; return true; }
  const def = WAGER_BY_ID[c.id];
  c.state = 'taken';
  // A bought kind is paid for now: its price goes on tonight's tithe, and the player gets what it buys.
  if (def.bought) { decide(run, c, 'lost'); def.buys?.(run); }
  return true;
}

/** Pass on Glim's wager: the round plays as usual, Skip included. Passed on the paying Tally, the round pays now;
 *  passed on the Tally that lost it (Second Wind), it is lost now. Passed when Glim asks (Over the Line), it is "Stop
 *  here": the wager is lost and the round pays now. */
export function passWager(run: RunState): boolean {
  if (!wagerOnOffer(run)) return false;
  const c = wagerNow(run)!;
  if (c.ask) {
    delete c.ask;
    decide(run, c, 'lost');
    payRound(run);
    return true;
  }
  c.state = 'passed';
  const at = WAGER_BY_ID[c.id].at;
  if (at === 'pay' && run.score >= run.target) payRound(run);
  if (at === 'short' && run.score < run.target) loseRound(run);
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

/** Settle a wager: a loss goes on tonight's tithe at once. A win is counted for the run (the kit's unlock), and owned
 *  trinkets hear either (`onWager`), unless it was bought (Second Wind). */
function decide(run: RunState, c: WagerPost, v: 'won' | 'lost') {
  c.state = v;
  if (v === 'lost') {
    c.was = titheFor(run, run.night);
    run.wager!.tithe[run.night] = wagerTithe(run, run.night) + wagerStake(c);
    c.now = titheFor(run, run.night);
  }
  if (WAGER_BY_ID[c.id].bought) return;
  if (v === 'won') run.wager!.won = (run.wager!.won ?? 0) + 1;
  for (const t of run.trinkets) TRINKET_BY_ID[t.id]?.onWager?.(run, t, v);
}
