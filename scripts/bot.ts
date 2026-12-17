// A heuristic bot that plays whole runs (placement, burns, shopping, upgrades) for balance testing.
// It is deliberately "decent, not optimal": a median human should do at least as well.
import {
  newRun, copyRun, place, landingCell, activeBoss, burn, applyTally, collectReward, buy, checkBuy, leaveShop, openCells, reroll, buyCharter, charterCost,
  upgradeSpirit, spirits, titheFor, spiritUpgradeCost, MAX_SPIRIT_LEVEL, trinketSlots,
  beginReckoning, useFortune, pickPack, checkPick, closePack, fortuneSlots, spiritSlots, fortuneTargets, makeTrinket, makeSpiritTile, handFace,
} from '../src/game/run';
import { CHARTER_BY_ID } from '../src/game/charters';
import { KIT_ITEMS } from '../src/game/kit';
import { FORTUNE_BY_ID } from '../src/game/fortunes';
import { scoreTally, projectTally } from '../src/game/scoring';
import { SPIRIT_BY_ID } from '../src/game/spirits';
import { TRINKET_BY_ID } from '../src/game/trinkets';
import { makeRng, next, type Rng } from '../src/game/rng';
import { WAGER_BY_ID, passWager, takeWager, wagerNow, wagerOnOffer, wagerPay, wagerRoundOk, wagerStake } from '../src/game/wagers';
import { flipToss, tossOnOffer } from '../src/game/toss';
import type { PatternId, RunState, Tile, WagerId, WagerPost } from '../src/game/types';

export interface RunRecord {
  satchel: string;
  debt: number;
  won: boolean;
  night: number;
  hour: number;
  /** 0-based count of hours cleared (24 = won). */
  hoursCleared: number;
  cause: 'score' | 'tithe' | 'won';
  /** Collector of the night the run ended on. */
  boss: string;
  spirits: string[];
  trinkets: string[];
  /** Best tally per night (index night-1) and the target of that night's Dusk. */
  bestByNight: number[];
  ratioByHour: Array<{ night: number; hour: number; ratio: number }>;
  bought: string[];
  offered: string[];
  gold: number[];
  /** Per Spirit Tile id owned at any Tally: Tallies it was in the bag for, Tallies it sat on the Loom, Tallies it was in a
   *  scoring line, Tallies it was held in hand with a "while held" ability, and the $ spent buying and upgrading it. */
  spiritUse?: Record<string, { owned: number; placed: number; scored: number; held: number; paid: number; levelEnd: number }>;
  /** Set when the run went on into the Reckoning: rounds paid (0-3) and the ratio reached in the last one. */
  reck?: { paid: number; won: boolean; ratio: number[] };
  /** Toss coins flipped (playRun's `toss` mode). */
  tosses?: number;
  /** Each Over the Line taken (playRun's `over` mode): where, whether it was won, and the Tallies spent chasing the line
   *  after the debt was paid (each one $1 off the receipt). */
  lastOffers?: Array<{ night: number; hour: number; gap: number; target: number; got: number }>;
  lasts?: Array<{ night: number; hour: number; won: boolean }>;
  overs?: Array<{ night: number; hour: number; won: boolean; chased: number; paid: boolean }>;
  /** Every Tally of a Dusk or Midnight from Night 2 (playRun's `tallies` mode): lines scored, its total, and the round
   *  as it stood after it (for the Hot Hand probe and Over the Line's line scan). */
  tallies?: Array<{ night: number; hour: number; lines: number; total: number; paid: boolean; left: number; hand: number; target: number;
    /** Spirit Tiles that scored in this Tally, and those in the bag below level 3 (what Spirit's Due could stake). */
    scored?: number[]; own?: number[] }>;
  /** playRun's `overScan` mode: for each paid Dusk and Midnight, the round's score after its paying Tally and after
   *  each Tally played past it; `same` is false if the copy's paying Tally did not score what the real one did. */
  lineScan?: Array<{ night: number; hour: number; target: number; cum: number[]; same: boolean }>;
  /** Every wager Glim posted (playRun's `log` mode), as the round ended: its kind, and how it stood (never offered:
   *  'waiting'; passed; won; lost). `pay` is what a win paid and `stake` what a loss cost. */
  /** Feats the run recorded (run.stats.feats): achievements' one-offs and secret Loom patterns ('loom:tapestry'). */
  feats?: string[];
  /** playRun's `rounds` mode: every Dusk, Midnight and Collector as it ended: Tallies used and whether the debt was paid. */
  rounds?: Array<{ night: number; hour: number; used: number; paid: boolean }>;
  bets?: Array<{ id: WagerId; night: number; hour: number; state: WagerPost['state']; pay: number; stake: number }>;
  /** `log` mode: each Call Your Shot taken: the Loom's projection it was made on, and the Tally that decided it. */
  shots?: Array<{ night: number; tiles: number; base: number; total: number; target: number; left: number }>;
  /** `log` mode: Tallies played with a wager riding, by Night (index night-1). */
  ridden?: number[];
}

/** Score the grid without leaving side effects on the run. `secret: false` for a Loom padded with wild tiles: the bot
 *  plays like a newcomer who has not heard of the secret Loom patterns, so it takes one it lands on but never chases
 *  one (wild tiles in every gap make a Lo Shu look close on almost any Loom). */
function evalGrid(run: RunState, secret = true): number {
  return projectTally(run, { secret }).total;
}

let ghostId = -1;
const ghost = (): Tile => ({ id: ghostId--, suit: 'omen', rank: 0, enh: 'none', edition: 'base' });

/** Value of a partial grid: what it scores now, plus an optimistic estimate with wild tiles in the gaps. */
function valueOf(run: RunState): number {
  const now = evalGrid(run);
  const open = openCells(run);
  if (!open.length) return now;
  for (const c of open) run.grid[c] = ghost();
  const hope = evalGrid(run, false);
  for (const c of open) run.grid[c] = null;
  return now + 0.5 * hope;
}

const isHeldSpirit = (t: Tile) => !!(t.spirit && SPIRIT_BY_ID[t.spirit.id].onHeld);

function bestMove(run: RunState): [number, number] | null {
  const open = openCells(run);
  if (!open.length || !run.hand.length) return null;
  // Keep "while held" spirits in hand unless they are all we have.
  // The Masked Guest: Spirits in hand look plain, so a fair bot judges them as plain tiles.
  const masked = !!activeBoss(run)?.maskSpirits;
  const seen = (t: Tile): Tile => handFace(run, t); // the Masked Guest: a Spirit in hand is judged by its false face
  const playable = run.hand.map((t, i) => i).filter((i) => masked || !isHeldSpirit(run.hand[i]));
  const choices = playable.length ? playable : run.hand.map((_, i) => i);
  let best: [number, number] | null = null;
  let bestV = -Infinity;
  const tried = new Set<string>();
  for (const h of choices) {
    const t = seen(run.hand[h]);
    const key = t.spirit ? `s${t.id}` : `${t.suit}${t.rank}${t.enh}${t.edition}`;
    if (tried.has(key)) continue;
    tried.add(key);
    for (const c of activeBoss(run)?.inOrder ? open.slice(0, 1) : open) { // the Hawker: only the next cell in reading order
      run.grid[c] = t;
      const v = valueOf(run);
      run.grid[c] = null;
      if (v > bestV) { bestV = v; best = [h, c]; }
    }
  }
  return best;
}

/** Burn weak tiles at the start of a tally when the hand looks poor (low numbers, no spirits). */
function maybeBurn(run: RunState) {
  if (run.burnsLeft <= 0 || openCells(run).length < 9) return;
  const weak = run.hand.map((t, i) => [t, i] as const).filter(([t]) => !t.spirit && t.suit !== 'omen' && t.enh === 'none' && t.rank <= 3);
  if (weak.length >= 2) burn(run, weak.map(([, i]) => i));
}

// ---------------------------------------------------------------- fortunes

const plainOf = (ts: Tile[]) => ts.filter((t) => !t.spirit && t.suit !== 'omen');
const byRank = (ts: Tile[], desc = true) => [...ts].sort((a, b) => (desc ? b.rank - a.rank : a.rank - b.rank));

/** Pick target tile ids for a fortune from `pool`, or null if it should not be used now. */
function fortunePlan(run: RunState, id: string, pool: Tile[]): number[] | null {
  const f = FORTUNE_BY_ID[id];
  if (!f.target) {
    switch (id) {
      case 'sand_glass': return run.phase === 'play' && run.talliesLeft === 1 && run.score < run.target ? [] : null;
      case 'kindling': return run.phase === 'play' && run.burnsLeft === 0 && openCells(run).length === 9 ? [] : null;
      case 'coin_toss': return run.gold >= 8 ? [] : null;
      case 'lantern_call': return spirits(run).length < spiritSlots(run) ? [] : null;
      case 'tea_leaves': return fortuneSlots(run) - run.fortunes.length >= 1 ? [] : null;
      default: return [];
    }
  }
  const plain = plainOf(pool);
  const max = f.target.max;
  let pick: Tile[] = [];
  if (f.group === 'Dye') {
    // Dye minority-suit tiles into the bag's most common suit.
    const counts: Record<string, number> = {};
    for (const t of plainOf(run.bag)) counts[t.suit] = (counts[t.suit] ?? 0) + 1;
    const main = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];
    const want = { moon_dye: 'moon', coin_dye: 'coin', knot_dye: 'knot' }[id as 'moon_dye'];
    if (want !== main) return null;
    pick = plain.filter((t) => t.suit !== want).slice(0, max);
  } else if (id === 'ash') {
    if (run.bag.length <= 16) return null;
    pick = byRank(plain.filter((t) => t.enh === 'none' && !t.seal), false).filter((t) => t.rank <= 3).slice(0, max);
  } else if (id === 'mirror') {
    const hi = byRank(plain.filter((t) => t.enh !== 'none' || t.seal))[0] ?? byRank(plain)[0];
    const lo = byRank(plain.filter((t) => t !== hi), false)[0];
    if (!hi || !lo) return null;
    pick = [lo, hi];
  } else if (id === 'moonlight') {
    pick = byRank(plain.filter((t) => t.edition === 'base')).slice(0, 1);
  } else if (id === 'chisel') {
    pick = byRank(plain.filter((t) => t.rank < 9)).slice(0, max);
  } else if (f.group === 'Stamp') {
    pick = byRank(plain.filter((t) => !t.seal)).slice(0, 1);
  } else {
    pick = byRank(plain.filter((t) => t.enh === 'none')).slice(0, max);
  }
  return pick.length >= f.target.min ? pick.map((t) => t.id) : null;
}

/** Use every held fortune that has a sensible target right now. */
function useFortunes(run: RunState) {
  for (let i = run.fortunes.length - 1; i >= 0; i--) {
    const plan = fortunePlan(run, run.fortunes[i], fortuneTargets(run));
    if (plan) useFortune(run, i, plan);
  }
}

/** `take`: an offer on a placed tile (Call Your Shot) is taken, and the bot holds its Burns while Cold Hands rides. */
export function playTally(run: RunState, take = false) {
  useFortunes(run);
  const cold = take && wagerNow(run)?.id === 'coldHands' && wagerNow(run)?.state === 'taken';
  if (!cold) maybeBurn(run);
  for (;;) {
    if (wagerOnOffer(run)) { shotTiles = run.grid.filter((t) => t).length; if (take) takeWager(run); else passWager(run); } // an offer on a placed tile (Call Your Shot) holds play
    const m = bestMove(run);
    if (!m) break;
    place(run, m[0], landingCell(run, m[1]));
  }
  rode = wagerNow(run)?.state === 'taken';
  const heldNow = run.hand.filter(isHeldSpirit).map((t) => t.id);
  const placedNow = run.grid.filter((t): t is Tile => !!t?.spirit).map((t) => t.id);
  const res = scoreTally(run);
  lastUse = { held: heldNow, placed: placedNow, scored: [...new Set(res.lines.flatMap((l) => l.tiles.filter((t) => t.spirit).map((t) => t.id)))] };
  applyTally(run, res);
  return res;
}
/** Which Spirit Tiles (by tile id) were held, placed and in a scoring line in the last Tally (for RunRecord.spiritUse). */
let lastUse: { held: number[]; placed: number[]; scored: number[] } = { held: [], placed: [], scored: [] };
/** Whether a wager was riding on the last Tally playTally played, and the tiles on the Loom at its last in-round offer. */
let rode = false, shotTiles = 0;

// ---------------------------------------------------------------- shopping

/** What the bot thinks a Charter is worth, on the same scale as SPIRIT_TIER (a common Spirit is 3). A player reads the card: a
 *  Charter whose effect the bot does not use (Burns, rerolls, extra Spirit stalls and slots, Glim) is not worth the gold, and a
 *  tier-1 whose follow-up is strong is worth a little extra as a way in. Measured by giving each Charter free (scripts/pricing-probe.ts). */
const CHARTER_WORTH: Record<string, number> = {
  deep_pocket: 5, bottomless_pocket: 5, night_owl: 4.5, insomniac: 6, savings_jar: 3, moneylender: 6, star_chart: 3, observatory: 6,
  gilded_lens: 3, prism: 5, fortune_tent: 3, crystal_ball: 6, clemency: 4.5, pardon: 5, peddlers_pass: 2.5, wholesaler: 4,
  lantern_row: 1, night_bazaar: 4, kindling: 1, bonfire: 1, haggler: 1, silver_tongue: 1, spirit_shelf: 1, grand_shelf: 1, glims_book: 0, glims_favour: 0,
};
const SPIRIT_TIER = { common: 3, uncommon: 4, rare: 5.5, legendary: 7.5 } as const;
const TRINKET_TIER = { common: 3, uncommon: 4, rare: 5.5 } as const;

function reserve(run: RunState): number {
  // Next shop is before run.hour; the tithe falls due after hour 2 of this night.
  const tithe = titheFor(run, run.night);
  return run.hour === 2 ? tithe : run.hour === 1 ? Math.ceil(tithe * 0.6) : Math.ceil(tithe * 0.3);
}

/** Note $ spent on a Spirit Tile (RunRecord.spiritUse). */
function spend(rec: RunRecord, id: string, cost: number) {
  const u = ((rec.spiritUse ??= {})[id] ??= { owned: 0, placed: 0, scored: 0, held: 0, paid: 0, levelEnd: 1 });
  u.paid += cost;
}

function openedPack(run: RunState, favPatterns: PatternId[], rec: RunRecord) {
  const p = run.pack;
  if (!p) return;
  rec.bought.push('p:' + p.kind);
  for (let guard = 0; guard < 6 && run.pack; guard++) {
    // Held fortunes can target the dealt tiles too.
    if (p.dealt.length) useFortunes(run);
    let best = -1, bestV = -1, keep = false, targets: number[] = [];
    p.options.forEach((o, i) => {
      if (p.taken.includes(i)) return;
      let v = 0, k = false, tg: number[] = [];
      if (o.kind === 'fortune') {
        const plan = fortunePlan(run, o.fortuneId!, p.dealt);
        if (plan && checkPick(run, i, false, plan).ok) { v = 3; tg = plan; }
        else if (checkPick(run, i, true).ok) { v = 2; k = true; }
      } else if (o.kind === 'tile') {
        const t = o.tile!;
        v = (t.enh !== 'none' ? 1.5 : 0.5) + (t.seal ? 1.5 : 0) + (t.edition !== 'base' ? 1.5 : 0) + t.rank / 9;
      } else if (o.kind === 'star') {
        v = favPatterns.slice(0, 2).includes(o.pattern!) ? 4 : 1;
      } else if (checkPick(run, i).ok) {
        v = SPIRIT_TIER[SPIRIT_BY_ID[o.tile!.spirit!.id].rarity];
      }
      if (v > bestV) { bestV = v; best = i; keep = k; targets = tg; }
    });
    if (best < 0 || bestV <= 0 || pickPack(run, best, keep, targets) === false) break;
  }
  closePack(run);
}

/** Optional observer for probes: called with the run as the bot walks into each shop, and the reserve it will keep. */
export const shopHook: { fn?: (run: RunState, reserve: number) => void } = {};

function shop(run: RunState, r: Rng, favPatterns: PatternId[], rec: RunRecord) {
  useFortunes(run);
  shopHook.fn?.(run, reserve(run));
  for (const it of run.shop) {
    if (it.kind === 'spirit') rec.offered.push('s:' + it.tile!.spirit!.id);
    if (it.kind === 'trinket') rec.offered.push('t:' + it.trinketId);
  }
  if (run.charterOffer) rec.offered.push('c:' + run.charterOffer);
  const noise = () => 1 + 0.6 * next(r);
  for (let round = 0; round < 2; round++) {
    // The Charter stall competes with the shelves: ranked by what the bot thinks the card is worth, bought like any item.
    const cid = run.charterOffer;
    const charter = cid ? { i: -1, v: (CHARTER_WORTH[cid] ?? 2) * noise() } : null;
    const scored = run.shop.map((it, i) => {
      let v = 0;
      if (it.sold) return { i, v: -1 };
      if (it.kind === 'spirit') {
        const d = SPIRIT_BY_ID[it.tile!.spirit!.id];
        v = SPIRIT_TIER[d.rarity] + (run.bag.some((t) => t.spirit?.id === d.id) ? 2 : 0);
      } else if (it.kind === 'trinket') {
        v = TRINKET_TIER[TRINKET_BY_ID[it.trinketId!].rarity];
      } else if (it.kind === 'star') {
        v = favPatterns.slice(0, 2).includes(it.pattern!) ? 5 : 1.5;
      } else if (it.kind === 'tile') {
        const t = it.tile!;
        v = t.suit === 'omen' ? 3 : t.enh !== 'none' ? 2 : 0.5;
        if (t.edition !== 'base') v += 1.5;
      } else if (it.kind === 'pack') {
        v = { fortune: 3, tile: 2, star: 2.5, spirit: 3.5 }[it.packKind!] + (it.big ? 1 : 0);
        if (it.packKind === 'spirit' && spirits(run).length >= spiritSlots(run)) v = 0;
      }
      if (it.edition && it.edition !== 'base') v += 1.5;
      return { i, v: v * noise() };
    });
    if (charter) scored.push(charter);
    scored.sort((a, b) => b.v - a.v);
    for (const { i, v } of scored) {
      if (v < 2) continue;
      if (i < 0) {
        if (run.charterOffer && run.gold - charterCost(run) >= reserve(run) && buyCharter(run)) rec.bought.push('c:' + cid);
        continue;
      }
      const it = run.shop[i];
      if (run.gold - it.cost < reserve(run)) continue;
      if (!checkBuy(run, i).ok) continue;
      if (buy(run, i)) {
        if (it.kind === 'spirit') { rec.bought.push('s:' + it.tile!.spirit!.id); spend(rec, it.tile!.spirit!.id, it.cost); }
        if (it.kind === 'trinket') rec.bought.push('t:' + it.trinketId);
        if (it.kind === 'pack') openedPack(run, favPatterns, rec);
      }
    }
    // Upgrade spirits with spare money.
    for (const t of spirits(run)) {
      const cost = spiritUpgradeCost(t, run.mods.priceAdd);
      if (t.spirit!.level < MAX_SPIRIT_LEVEL && run.gold - cost >= reserve(run) + 6 && upgradeSpirit(run, t.id)) spend(rec, t.spirit!.id, cost);
    }
    // One reroll when rich and there is room.
    const room = run.trinkets.length < trinketSlots(run) || spirits(run).length < 5;
    if (round === 0 && room && run.gold - run.rerollCost >= reserve(run) + 10) reroll(run);
    else break;
  }
}

// ---------------------------------------------------------------- full run

/** Glim's offers for the wager probes. `over`:
 *  take every Over the Line and always keep going to the line; `overEvery` posts it in every round Glim posts in, past
 *  the Night it starts on and whatever the seed would post (scripts/over-probe.ts). `overScan`: the run plays as if
 *  with no wagers, but each Dusk and Midnight from Night 2 that is paid is played again on a copy from its paying
 *  Tally, with Over the Line riding on a line out of reach, so every Tally left is played (rec.lineScan: the round's
 *  score after each). `tallies`: record every Tally.
 *  `every`: take every wager Glim offers, and always keep going to Over the Line's line (scripts/bet-probe.ts). `log`:
 *  record every wager posted (rec.bets). Every other wager is passed. `true` is `{}`.
 *  `toss`: flip every Toss Glim offers before the Collector (otherwise the bot never answers it, and the tithe stands).
 *  On the Hook (run.mustBet) plays as `every` and `toss` whatever is asked, since it allows nothing else.
 *  `noKit`: Glim's kit (the wager items) is locked, as on a profile that has not won a wager yet. `give`: items the bot
 *  holds from the start (trinket, Spirit Tile or Charter ids: scripts/kit-probe.ts). */
export interface BotBets {
  over?: boolean; overEvery?: boolean; last?: boolean; lastX?: number; overX?: number; overScan?: boolean; tallies?: boolean; rounds?: boolean; every?: boolean; toss?: boolean; log?: boolean; noKit?: boolean; give?: string[];
  /** Called as the bot leaves each market that leads to a Collector round, before the round starts (scripts/collector-bite.ts). */
  atCollector?: (run: RunState) => void;
}

/** `forceBoss`: every night before the last brings this Collector (scripts/collector-probe.ts). `bets`: Glim's offers
 *  are on, and the bot answers them as BotBets says; off, the run has no wagers at all. */
export function playRun(seed: string, satchelId: string, debt: number, botSeed = 1, challenge?: string, forceBoss?: string, reckon = false, bets: boolean | BotBets = false): RunRecord {
  const b0: BotBets = bets === true ? {} : bets || {};
  const run = newRun({ seedText: seed, satchelId, debt, challenge, locked: b0.noKit ? [...KIT_ITEMS] : [] });
  const b = b0;
  run.wagersOff = !bets; // the balance runs measure the game without Glim's side bets
  for (const id of b.give ?? []) {
    if (TRINKET_BY_ID[id]) run.trinkets.push(makeTrinket(run, id));
    else if (SPIRIT_BY_ID[id]) run.bag.push(makeSpiritTile(run, id)); // (drawn from the next round on)
    else if (CHARTER_BY_ID[id]) { CHARTER_BY_ID[id].apply(run.mods); run.charters.push(id); }
  }
  let paidAt = -1; // Over the Line: Tallies left when the debt was paid
  const r = makeRng(botSeed);
  const patternCount: Partial<Record<PatternId, number>> = {};
  const rec: RunRecord = {
    satchel: satchelId, debt, won: false, night: 1, hour: 0, hoursCleared: 0, cause: 'score', boss: '',
    spirits: [], trinkets: [], bestByNight: [], ratioByHour: [], bought: [], offered: [], gold: [],
  };
  // `log`: this round's wager as the round ends (once a round).
  const logBet = () => {
    const c = wagerNow(run);
    if (!b.log || !c || (rec.bets ?? []).some((x) => x.night === c.night && x.hour === c.hour)) return;
    const def = WAGER_BY_ID[c.id];
    (rec.bets ??= []).push({ id: c.id, night: c.night, hour: c.hour, state: c.state,
      pay: c.state === 'won' ? wagerPay(def, c, run) : 0, stake: c.state === 'lost' ? wagerStake(c) : 0 });
  };
  let guard = 0;
  while (guard++ < 2000) {
    if (forceBoss && run.hour < 2 && run.night < 8) run.bossId = forceBoss;
    if (b.overEvery && run.phase === 'play' && run.roundFresh && wagerRoundOk(run) && wagerNow(run)?.id !== 'overTheLine') {
      run.wager!.cur = { id: 'overTheLine', night: run.night, hour: run.hour, state: 'offer', ...WAGER_BY_ID.overTheLine.numbers!(run) };
      if (b.overX) run.wager!.cur.need = Math.ceil(run.target * b.overX); // a line of the probe's own
    }
    if (wagerOnOffer(run)) {
      const id = wagerNow(run)!.id;
      if (id === 'lastCall') {
        // Glim's Last Call, on a run about to end: `last` takes it (`lastX`: a markup of the probe's own).
        // What one more Tally scores from here, played on a copy, so any markup can be judged from the one pass.
        const cp = copyRun(run);
        cp.wager!.cur = null;
        cp.talliesLeft = 1;
        const before = cp.score;
        playTally(cp);
        (rec.lastOffers ??= []).push({ night: run.night, hour: run.hour, gap: run.target - run.score, target: run.target, got: cp.score - before });
        if (b.last) {
          if (b.lastX) { const c = wagerNow(run)!; c.need = run.score + Math.ceil((run.target - run.score) * b.lastX); }
          takeWager(run);
        } else passWager(run);
        continue;
      }
      // (On the Hook takes every wager: Pass does nothing there.)
      if (b.every || run.mustBet) takeWager(run);
      else if (id === 'overTheLine' && b.over) { if (!wagerNow(run)!.ask) paidAt = -1; else if (paidAt < 0) paidAt = run.talliesLeft; takeWager(run); }
      else passWager(run);
      continue;
    }
    if (run.phase === 'play') {
      const scan = b.overScan && run.hour < 2 && run.night > 1 && !run.reckoning ? copyRun(run) : null;
      const res = playTally(run, !!b.every || !!run.mustBet);
      for (const t of run.bag) if (t.spirit) {
        const u = ((rec.spiritUse ??= {})[t.spirit.id] ??= { owned: 0, placed: 0, scored: 0, held: 0, paid: 0, levelEnd: 1 });
        u.owned++;
        if (lastUse.placed.includes(t.id)) u.placed++;
        if (lastUse.scored.includes(t.id)) u.scored++;
        if (lastUse.held.includes(t.id)) u.held++;
        u.levelEnd = t.spirit.level;
      }
      const cs = wagerNow(run);
      if (b.log && cs?.id === 'callYourShot' && (cs.state === 'won' || cs.state === 'lost') && !(rec.shots ?? []).some((x) => x.night === run.night && x.base === cs.base)) {
        (rec.shots ??= []).push({ night: run.night, tiles: shotTiles, base: cs.base ?? 0, total: res.total, target: run.target, left: run.target - (run.score - res.total) });
      }
      if (b.log && rode) (rec.ridden ??= [])[run.night - 1] = (rec.ridden?.[run.night - 1] ?? 0) + 1;
      if (scan && (run.phase as RunState['phase']) === 'reward') {
        // The round is paid: play it again on the copy from this Tally, held open by a line no Tally can reach.
        scan.wager = { cur: { id: 'overTheLine', night: scan.night, hour: scan.hour, state: 'taken', base: scan.target, need: Infinity }, tithe: {} };
        const cum: number[] = [];
        for (let g = 0; g < 30 && scan.phase === 'play'; g++) {
          if (wagerOnOffer(scan)) { takeWager(scan); continue; }
          playTally(scan);
          cum.push(scan.score);
        }
        (rec.lineScan ??= []).push({ night: run.night, hour: run.hour, target: run.target, cum, same: cum[0] === run.score });
      }
      if (b.tallies && run.hour < 2 && run.night > 1 && !run.reckoning) {
        (rec.tallies ??= []).push({ night: run.night, hour: run.hour, lines: res.lines.length, total: res.total, paid: run.score >= run.target, left: run.talliesLeft, hand: run.hand.length, target: run.target,
          scored: [...new Set(res.lines.flatMap((l) => l.tiles.filter((t) => t.spirit).map((t) => t.id)))],
          own: run.bag.filter((t) => t.spirit && t.spirit.level < 3).map((t) => t.id) });
      }
      const lc = wagerNow(run);
      if (lc?.id === 'lastCall' && (lc.state === 'won' || lc.state === 'lost') && run.phase !== 'play') (rec.lasts ??= []).push({ night: run.night, hour: run.hour, won: lc.state === 'won' });
      const ol = wagerNow(run);
      if (ol?.id === 'overTheLine' && (ol.state === 'won' || ol.state === 'lost') && run.phase !== 'play') {
        (rec.overs ??= []).push({ night: run.night, hour: run.hour, won: ol.state === 'won', chased: paidAt < 0 ? 0 : paidAt - run.talliesLeft, paid: run.score >= run.target });
      }
      for (const l of res.lines) patternCount[l.pattern] = (patternCount[l.pattern] ?? 0) + 1;
      rec.bestByNight[run.night - 1] = Math.max(rec.bestByNight[run.night - 1] ?? 0, res.total);
      if (b.rounds && run.phase !== 'play' && !run.reckoning) (rec.rounds ??= []).push({ night: run.night, hour: run.hour, used: (run.talliesMax ?? run.talliesLeft) - run.talliesLeft, paid: run.score >= run.target });
      if (run.phase !== 'play') rec.ratioByHour.push({ night: run.night, hour: run.hour, ratio: run.score / run.target });
      if (rec.reck && run.phase !== 'play') rec.reck.ratio[run.hour] = run.score / run.target;
    } else if (run.phase === 'reward') {
      logBet();
      if (rec.reck) rec.reck.paid++; else rec.hoursCleared++;
      const tithe = run.reward!.tithe;
      collectReward(run);
      const after = run.phase as RunState['phase'];
      if (after === 'gameover') { rec.cause = 'tithe'; break; }
      if (after === 'victory') {
        if (rec.reck) { rec.reck.won = true; break; }
        rec.won = true; rec.cause = 'won';
        if (reckon && beginReckoning(run)) { rec.reck = { paid: 0, won: false, ratio: [] }; continue; }
        break;
      }
      void tithe;
    } else if (run.phase === 'shop') {
      if ((b.toss || run.mustBet) && tossOnOffer(run)) { flipToss(run); rec.tosses = (rec.tosses ?? 0) + 1; }
      rec.gold.push(run.gold);
      const fav = (Object.entries(patternCount) as [PatternId, number][]).sort((a, b) => b[1] - a[1]).map(([p]) => p);
      shop(run, r, fav, rec);
      if (b.atCollector && run.hour === 2 && !run.reckoning) b.atCollector(run);
      leaveShop(run);
    } else break;
  }
  logBet();
  rec.boss = run.bossId;
  rec.night = run.night;
  rec.hour = run.hour;
  rec.spirits = spirits(run).map((t) => t.spirit!.id);
  rec.trinkets = run.trinkets.map((t) => t.id);
  rec.feats = [...(run.stats.feats ?? [])];
  return rec;
}
