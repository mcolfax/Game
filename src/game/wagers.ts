// Glim's wagers: side bets on a round, offered by Glim, the Moon's bookie. So far: One and Done (clear the round with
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
// Two stake wagers put one of the player's items on the line instead of money, taken before the deal, and only posted
// to a player who has something to stake. Glim names the item. Spirit's Due: a Spirit Tile below level 3 must score
// before the round is paid; win and it goes up a level, as a merge would. Trade Up: clear the round with its first Tally;
// win and a common or uncommon trinket becomes the rare Glim named when posting it (one that fits it where one can).
// Lose either and Glim keeps the item, taking it when the round is paid. They pay no money and cost no tithe.
//
// The rules every wager keeps (the wager canvas, "true whatever you pick"):
// - Glim's Nights are random, with a memory (glimVisits). Each Night rolls his chance, GLIM_NIGHTS less a little for
//   each time he was seen before (a visit or his Toss), fading over the Nights since (glimChance), so he seldom
//   comes back straight away, though now and then he comes every Night. The run is cut into chunks (glimChunk:
//   Nights 2-3, 4-5, 6 on, then threes in Endless), and a chunk where he never came up still gets one visit, so no
//   part of a run is without him. Night 1 has a rare roll of its own (GLIM_NIGHT_ONE), at Midnight only. He posts one
//   wager that Night, on Dusk or Midnight: an occasion, not a pop-up every round. None on the Collector's round, and
//   none in a tutorial, a practice fight or the Reckoning. Whether Glim comes, the round and the kind come from the
//   seed, on their own streams, so a wager never shifts the bag, the shop or the Collector, and reloading never
//   changes it.
// - Extra visits: a wager offered during the round whose moment never came (the round was played, not skipped) is
//   owed (`owe`), and so is one the Bookie's Whistle (a Fortune) calls for; Glim makes each up on the next Night he
//   was not coming. The Calling Card (a trinket) adds CARD_BONUS to his chance each Night, and Glim's Book (a Charter)
//   brings him every Night from Night 2.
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
// - The player can turn Glim's offers off in Settings (the run carries that as `wagersOff`). The Closed Book challenge
//   keeps him away for the whole run (`noGlim`), whatever Settings say; On the Hook (`mustBet`) brings him every Night
//   and takes Pass away (mustTake): every wager he posts is taken, and every Toss flipped.
//
// Glim's kit (kit.ts), the items that care about wagers, hooks in here: a trinket's `onWager` hears each wager decided
// (the Notched Stick), `wagerRides` tells the Hand Warmer and the Slip Runner a wager is riding, a Marked Coin marks the
// round's post (`marked`) and Glim's Favour (`wagerPayMult`) multiplies what a win pays, and Glim's Book
// (`glimNightly`) brings Glim every Night.
import type { RunState, Tile, TrinketInst, WagerId, WagerPost } from './types';
import { int, makeRng, next, seedFromString } from './rng';
import { HOUR_NAMES, HOUR_PAY, MAX_SPIRIT_LEVEL, NIGHTS, gridFull, loseRound, makeTrinket, payRound, spirits, titheFor } from './run';
import { fmt, projectTally, type ScoreResult } from './scoring';
import { TRINKETS, TRINKET_BY_ID } from './trinkets';
import { SPIRIT_BY_ID } from './spirits';
import { glimAway, isKit, offerable } from './kit';
import { TOSS_MAX, tossRolls } from './toss';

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
   *  total, `res` the Tally itself): won, lost, or not yet decided. */
  judge: (run: RunState, tally: number, post: WagerPost, res?: ScoreResult) => 'won' | 'lost' | null;
  /** A Burn loses it on the spot. */
  lostOnBurn?: boolean;
  /** A "before" wager made on numbers (Over the Line: the line and the debt), or on an item (a stake wager: the item
   *  Glim names): set when it is posted, so the offer shows them and they hold for the round. */
  numbers?: (run: RunState) => Partial<WagerPost>;
  /** A stake wager: what it puts on the line, a Spirit Tile or a trinket. It pays and costs no money (wagerPay and
   *  wagerStake are 0): a win improves the item (winStake), a loss gives it to Glim (takeStake). */
  stakes?: 'spirit' | 'trinket';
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
    sayWin: 'You called it?! Who told you? Somebody told you.',
    sayLose: 'Big talk, small Tally. My favourite kind.',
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
  {
    id: 'spiritsDue', name: 'Spirit’s Due', when: 'before', stakes: 'spirit', odds: 'fair', slip: '{item}',
    bet: 'Your <b>{item}</b> is due. Let it score before {round} is paid and I’ll raise it a level. If it sits idle, it’s mine.',
    numbers: (run) => {
      const t = pickStake(run, stakeableSpirits(run));
      return t ? { tile: t.id, item: t.spirit!.id, lv: t.spirit!.level, pay: 0, stake: 0 } : {};
    },
    // Won the moment the staked Spirit scores in a line (the Tally that pays the round counts). Lost when the round is
    // paid without it.
    judge: (run, _tally, post, res) =>
      res?.lines.some((l) => l.tiles.some((t) => t.id === post.tile)) ? 'won' : run.score >= run.target ? 'lost' : null,
    ok: (run) => stakeableSpirits(run).length > 0,
    loseWhen: 'if the round is paid before it scores',
    sayWin: 'It scored. A level, as promised. Don’t let it go to its head.',
    sayLose: 'It sat there the whole round. It can sit with me now.',
  },
  {
    id: 'tradeUp', name: 'Trade Up', when: 'before', stakes: 'trinket', odds: 'fair', slip: '{item}',
    bet: 'Clear {round} with your first Tally and I’ll trade your <b>{item}</b> up to the <b>{prize}</b>. Miss, and the {item} is mine.',
    numbers: (run) => {
      const t = pickStake(run, stakeableTrinkets(run));
      return t ? { uid: t.uid, item: t.id, prize: tradePrize(run, t)!, pay: 0, stake: 0 } : {};
    },
    // Won when the first Tally pays the round; lost when it leaves the round unpaid. (TRADE_TALLIES: how many Tallies
    // the bet allows. It was two at first, and the bot won 86–87% of them: close to a free rare.)
    judge: (run) => {
      const played = talliesPlayed(run);
      return run.score >= run.target ? (played <= TRADE_TALLIES ? 'won' : 'lost') : played >= TRADE_TALLIES ? 'lost' : null;
    },
    // Not in a round of fewer Tallies than the bet allows: there it would be a different bet.
    ok: (run) => run.talliesLeft >= TRADE_TALLIES && stakeableTrinkets(run).length > 0,
    loseWhen: 'if your first Tally leaves the round unpaid',
    sayWin: 'A fair trade. I’d have liked it fairer.',
    sayLose: 'Mine now. It’ll count my winnings.',
  },
];

/** Trade Up: the round must be cleared within this many Tallies. */
export const TRADE_TALLIES = 1;

/** Tallies played in this round so far (its hour log). */
function talliesPlayed(run: RunState): number {
  const h = run.stats.hours[run.stats.hours.length - 1];
  return h && h.night === run.night && h.hour === run.hour ? h.tallies.length : 0;
}

/** Spirit's Due can stake any Spirit Tile below the top level. */
export function stakeableSpirits(run: RunState): Tile[] {
  return spirits(run).filter((t) => t.spirit!.level < MAX_SPIRIT_LEVEL);
}

/** Trade Up's rares, and the trinkets each one fits: what the trinket does, done bigger (the Abacus's Mult for each
 *  line becomes the Jade Abacus's ×Mult for each line). A trinket not listed, or whose rare is held or locked, trades for
 *  another rare (tradePrize). */
export const TRADE_FITS: Record<string, readonly string[]> = {
  jade_abacus: ['abacus', 'rice_bowl', 'jade_frog', 'pawn_ticket', 'brass_coin'],
  full_moon: ['silver_thread', 'tide_jar', 'snowball', 'moon_dial'],
  old_compass: ['cracked_mirror', 'tin_crown', 'middle_path', 'shuttle', 'paper_lantern'],
  kaleidoscope: ['prism_moth', 'twin_koi', 'ladder', 'spindle', 'three_fates', 'stone_stair', 'star_chart', 'red_thread', 'loaded_die'],
  hourglass: ['night_owl', 'spare_match', 'teacup', 'tip_jar'],
  lone_lamp: ['empty_bowl', 'pruning_shears', 'moth_wing', 'blank_domino'],
  lucky_envelope: ['cookie_jar', 'paper_charm', 'coin_purse', 'clay_pig', 'old_ledger', 'pack_mule', 'magpie'],
};
const FIT_OF: Record<string, string> = Object.fromEntries(Object.entries(TRADE_FITS).flatMap(([rare, ids]) => ids.map((id) => [id, rare])));

/** The rare a trinket trades up to: the one it fits, else one picked by the seed from the rares this run could be
 *  offered that the player does not hold. Null if there is none. */
export function tradePrize(run: RunState, t: TrinketInst): string | null {
  const free = (id: string) => offerable(run, id) && !run.trinkets.some((x) => x.id === id);
  const fit = FIT_OF[t.id];
  if (fit && free(fit)) return fit;
  const rares = TRINKETS.filter((d) => d.rarity === 'rare' && !isKit(d.id) && free(d.id)).map((d) => d.id);
  if (!rares.length) return null;
  return rares[int(makeRng(seedFromString(`${run.seedText}|trade|${run.night}|${run.hour}|${t.id}`)), rares.length)];
}

/** Trade Up can stake a common or uncommon trinket (not one of Glim's kit) that has a rare to trade up to. */
export function stakeableTrinkets(run: RunState): TrinketInst[] {
  return run.trinkets.filter((t) => {
    const r = TRINKET_BY_ID[t.id]?.rarity;
    return (r === 'common' || r === 'uncommon') && !isKit(t.id) && tradePrize(run, t) != null;
  });
}

/** The item Glim names for a stake wager, from the seed on its own stream. */
function pickStake<T>(run: RunState, xs: T[]): T | null {
  return xs.length ? xs[int(makeRng(seedFromString(`${run.seedText}|stake|${run.night}|${run.hour}`)), xs.length)] : null;
}

/** A stake wager's item by name (the Spirit or the trinket), and the rare Trade Up pays. */
export function stakeName(post: Pick<WagerPost, 'item'> | null | undefined): string {
  const id = post?.item ?? '';
  return SPIRIT_BY_ID[id]?.name ?? TRINKET_BY_ID[id]?.name ?? '';
}
export function prizeName(post: Pick<WagerPost, 'prize'> | null | undefined): string {
  return TRINKET_BY_ID[post?.prize ?? '']?.name ?? '';
}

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
  s.replace('{need}', post?.need != null ? fmt(post.need) : '?').replace('{base}', post?.base != null ? fmt(post.base) : '?')
    .replaceAll('{item}', stakeName(post) || 'item').replace('{prize}', prizeName(post) || 'a rare');

/** What a wager pays if won: its odds, or what this bet was made for (Let It Ride: the round's pay; Second Wind: none),
 *  doubled if a Marked Coin marked it, and by Glim's Favour. */
export function wagerPay(def: WagerDef, post: WagerPost | null | undefined, run: RunState | null | undefined): number {
  if (def.stakes) return 0; // a stake wager pays its item, not money
  return (post?.pay ?? ODDS_PAY[def.odds]) * (post?.marked ? 2 : 1) * (run?.mods.wagerPayMult ?? 1);
}

/** What a lost wager puts on tonight's tithe: $3, or what this bet was made for (Let It Ride: the round's pay; Second
 *  Wind: its price). */
export function wagerStake(post?: WagerPost | null): number {
  return post?.item ? 0 : post?.stake ?? WAGER_STAKE; // a stake wager costs its item, not money
}

/** Rounds Glim posts in: Dusk and Midnight (Night 1 only now and then: GLIM_NIGHT_ONE), outside the Reckoning, and
 *  only while nothing keeps him away (glimAway: offers off in Settings, Closed Book, a tutorial or a practice fight). */
export function wagerRoundOk(run: RunState): boolean {
  return run.hour < 2 && run.night >= 1 && !run.reckoning && !glimAway(run);
}

/** Glim's chance of coming on a Night before his history counts. */
export const GLIM_NIGHTS = 0.74;
/** What one sighting of Glim (a visit, or his Toss before the Collector) takes off the next Night's chance... */
export const GLIM_SEEN = 0.15;
/** ...and how much of that is left for each Night further on: a sighting two Nights back takes half that. */
export const GLIM_FADE = 0.5;
/** His chance never drops below this. */
export const GLIM_FLOOR = 0.1;
/** Night 1 is not in a chunk: Glim comes on it only now and then, on a roll of its own, and at Midnight. */
export const GLIM_NIGHT_ONE = 0.1;

/** The run's Nights from Night 2, in chunks: early (2-3), middle (4-5) and late (6 to the last), then threes in
 *  Endless. Every chunk sees Glim at least once. */
export function glimChunk(night: number): number[] {
  if (night < 2) return [];
  if (night <= 3) return [2, 3];
  if (night <= 5) return [4, 5];
  if (night <= NIGHTS) return Array.from({ length: NIGHTS - 5 }, (_, i) => i + 6);
  const first = NIGHTS + 1 + Math.floor((night - NIGHTS - 1) / 3) * 3;
  return [first, first + 1, first + 2];
}

/** Glim's chance on `night`, given the Nights he was seen before it: GLIM_NIGHTS, less GLIM_SEEN for each sighting,
 *  fading by GLIM_FADE for each Night since (seen last Night: 74% becomes 59%; seen two and four Nights back: about 65%). */
export function glimChance(night: number, seen: number[]): number {
  const less = seen.filter((n) => n < night).reduce((a, n) => a + GLIM_SEEN * GLIM_FADE ** (night - n - 1), 0);
  return Math.max(GLIM_FLOOR, GLIM_NIGHTS - less);
}

/** The Nights the Toss comes on by the seed (the first TOSS_MAX it rolls), as sightings of Glim. */
const tossNights = (seedText: string): number[] => {
  const out: number[] = [];
  for (let n = 2; n < NIGHTS && out.length < TOSS_MAX; n++) if (tossRolls(seedText, n)) out.push(n);
  return out;
};

/** Each seed's plan of Glim's visits, worked out Night by Night (each Night's roll depends on the ones before it). */
const plans = new Map<string, { upTo: number; on: Set<number> }>();

/** Whether Glim visits this Night by the seed. Night by Night, chunk by chunk: each Night rolls his chance given his
 *  history (glimChance: earlier visits and Tosses make him less likely soon after), and a chunk where none came up
 *  still gets one visit, on a Night of it picked from the seed. Make-up visits and Glim's Book come on top. */
export function glimVisits(seedText: string, night: number): boolean {
  if (night < 1) return false;
  const one = next(makeRng(seedFromString(`${seedText}|glim|1`))) < GLIM_NIGHT_ONE;
  if (night === 1) return one;
  let plan = plans.get(seedText);
  if (!plan || plan.upTo < night) {
    if (plans.size > 64) plans.clear();
    const on = new Set<number>(one ? [1] : []), tosses = tossNights(seedText);
    const last = glimChunk(night).at(-1)!;
    for (let first = 2; first <= last; first = glimChunk(first).at(-1)! + 1) {
      const chunk = glimChunk(first);
      let got = false;
      for (const n of chunk) {
        const seen = [...on, ...tosses];
        if (next(makeRng(seedFromString(`${seedText}|glim|${n}`))) < glimChance(n, seen)) { on.add(n); got = true; }
      }
      if (!got) on.add(chunk[int(makeRng(seedFromString(`${seedText}|glim-chunk|${chunk[0]}`)), chunk.length)]);
    }
    plan = { upTo: last, on };
    plans.set(seedText, plan);
  }
  return plan.on.has(night);
}

/** What the Calling Card (a trinket of Glim's kit) adds to Glim's chance each Night from Night 2. */
export const CARD_BONUS = 0.15;

/** Whether the Calling Card brings Glim on a Night he was not coming by the seed: the Night's same roll, against his
 *  chance plus CARD_BONUS. */
function cardBrings(run: RunState, night: number): boolean {
  if (night < 2 || !run.trinkets?.some((t) => t.id === 'calling_card')) return false;
  if (glimVisits(run.seedText, night)) return false; // (and the seed's plan is now worked out to this Night)
  const seen = [...plans.get(run.seedText)!.on].filter((n) => n < night).concat(tossNights(run.seedText));
  return next(makeRng(seedFromString(`${run.seedText}|glim|${night}`))) < glimChance(night, seen) + CARD_BONUS;
}

/** The Nights Glim visits by the seed, Night 2 to the last. */
export function glimNights(seedText: string): number[] {
  return Array.from({ length: NIGHTS - 1 }, (_, i) => i + 2).filter((n) => glimVisits(seedText, n));
}

/** The round Glim posts in on a Night (0 Dusk, 1 Midnight), or null when Glim stays away that Night. From the seed, on
 *  its own stream: both draws are always made, so Glim's Book and a make-up visit only add Nights and never move a
 *  round. With `run`, a make-up visit owed (`owe`) brings him on a Night he was not coming. */
export function glimHour(seedText: string, night: number, run?: RunState): number | null {
  const r = makeRng(seedFromString(`${seedText}|glim|${night}`));
  next(r);
  const hour = night === 1 ? 1 : int(r, 2); // (Night 1: at Midnight, never the run's first round)
  return glimVisits(seedText, night) || (night >= 2 && (run?.mods?.glimNightly ?? 0) > 0) || (run?.wager?.owe ?? 0) > 0
    || (!!run && cardBrings(run, night)) ? hour : null;
}

/** Whether Glim comes on this Night without a make-up visit: his own Nights, or every Night with Glim's Book. */
function glimPlanned(run: RunState, night: number): boolean {
  return (night >= 2 && (run.mods?.glimNightly ?? 0) > 0) || glimVisits(run.seedText, night) || cardBrings(run, night);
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
  // A wager whose moment never came in a round that was played (not skipped) is owed: Glim makes it up on the next
  // Night he was not coming.
  const was = w.cur, played = run.stats?.hours?.at(-1);
  if (was?.state === 'waiting' && !(played?.skipped && played.night === was.night && played.hour === was.hour)) w.owe = (w.owe ?? 0) + 1;
  w.cur = null;
  if (!wagerRoundOk(run)) return;
  const id = wagerKind(run.seedText, run.night, run.hour, prev, run);
  if (id) w.last = id;
  if (id && w.owe && !glimPlanned(run, run.night)) w.owe--;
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

/** On the Hook: Glim's offer is up and must be taken (no Pass). Only his ask on a paid round (Over the Line: keep going
 *  or stop) is still the player's to answer, since that wager is already taken. */
export function mustTake(run: RunState): boolean {
  return !!run.mustBet && wagerOnOffer(run) && !wagerAsking(run);
}

/** Pass on Glim's wager: the round plays as usual, Skip included. Passed on the paying Tally, the round pays now;
 *  passed on the Tally that lost it (Second Wind), it is lost now. Passed when Glim asks (Over the Line), it is "Stop
 *  here": the wager is lost and the round pays now. */
export function passWager(run: RunState): boolean {
  if (!wagerOnOffer(run) || mustTake(run)) return false;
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
export function settleWager(run: RunState, tally: number, res?: ScoreResult): 'won' | 'lost' | null {
  const c = wagerNow(run);
  if (!c || c.state !== 'taken') return null;
  const v = WAGER_BY_ID[c.id].judge(run, tally, c, res);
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
  const def = WAGER_BY_ID[c.id];
  // A stake wager: a win improves the item now; a loss costs no tithe, and Glim takes the item when the round is paid.
  if (def.stakes && v === 'won') winStake(run, c);
  if (v === 'lost' && !def.stakes) {
    c.was = titheFor(run, run.night);
    run.wager!.tithe[run.night] = wagerTithe(run, run.night) + wagerStake(c);
    c.now = titheFor(run, run.night);
  }
  if (def.bought) return;
  if (v === 'won') run.wager!.won = (run.wager!.won ?? 0) + 1;
  for (const t of run.trinkets) TRINKET_BY_ID[t.id]?.onWager?.(run, t, v);
}

/** A stake wager won: Spirit's Due raises the Spirit a level (as a merge does); Trade Up puts the rare in the trinket's
 *  place, in the same slot and with the same Edition. */
function winStake(run: RunState, c: WagerPost) {
  if (c.tile != null) {
    const t = run.bag.find((x) => x.id === c.tile && x.spirit);
    if (t && t.spirit!.level < MAX_SPIRIT_LEVEL) t.spirit!.level++;
  }
  if (c.uid != null && c.prize) {
    const i = run.trinkets.findIndex((x) => x.uid === c.uid);
    if (i >= 0) run.trinkets[i] = makeTrinket(run, c.prize, run.trinkets[i].edition);
  }
}

/** When a round is paid (payRound, after its receipt is drawn up, so the item still counts for this round's end): a
 *  stake wager lost in it gives its item to Glim. The Spirit Tile leaves the bag; the trinket leaves its slot. */
export function takeStake(run: RunState): void {
  const c = wagerNow(run);
  if (!c || c.state !== 'lost' || c.gone || !WAGER_BY_ID[c.id].stakes) return;
  c.gone = true;
  c.slot = c.tile != null ? spirits(run).findIndex((t) => t.id === c.tile) : run.trinkets.findIndex((t) => t.uid === c.uid);
  if (c.tile != null) {
    const kept = (t: Tile) => t.id !== c.tile;
    run.bag = run.bag.filter(kept);
    run.hand = run.hand.filter(kept);
    run.discard = run.discard.filter(kept);
    run.drawPile = run.drawPile.filter(kept);
  }
  if (c.uid != null) run.trinkets = run.trinkets.filter((t) => t.uid !== c.uid);
}
