// A heuristic bot that plays whole runs (placement, burns, shopping, upgrades) for balance testing.
// It is deliberately "decent, not optimal": a median human should do at least as well.
import {
  newRun, place, landingCell, activeBoss, burn, applyTally, collectReward, buy, checkBuy, leaveShop, openCells, reroll, buyCharter, charterCost,
  upgradeSpirit, spirits, titheFor, spiritUpgradeCost, MAX_SPIRIT_LEVEL, trinketSlots,
  makeSpiritTile, useFortune, pickPack, checkPick, closePack, fortuneSlots, spiritSlots, fortuneTargets,
} from '../src/game/run';
import { FORTUNE_BY_ID } from '../src/game/fortunes';
import { scoreTally, projectTally } from '../src/game/scoring';
import { SPIRIT_BY_ID } from '../src/game/spirits';
import { TRINKET_BY_ID } from '../src/game/trinkets';
import { BOSS_BY_ID } from '../src/game/bosses';
import { makeRng, next, type Rng } from '../src/game/rng';
import type { PatternId, RunState, Tile } from '../src/game/types';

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
}

/** Score the grid without leaving side effects on the run. */
function evalGrid(run: RunState): number {
  return projectTally(run).total;
}

/** Bot play styles. `reckless` overspends (tests the tithe); `legend` hunts Legendary Spirits (tests those). */
export type BotProfile = 'standard' | 'reckless' | 'legend';

const SUITS = ['moon', 'coin', 'knot'] as const;

let ghostId = -1;
const ghost = (): Tile => ({ id: ghostId--, suit: 'omen', rank: 0, enh: 'none', edition: 'base' });

/** Value of a partial grid: what it scores now, plus an optimistic estimate with wild tiles in the gaps. */
function valueOf(run: RunState): number {
  const now = evalGrid(run);
  const open = openCells(run);
  if (!open.length) return now;
  for (const c of open) run.grid[c] = ghost();
  const hope = evalGrid(run);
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
  // The Fog / Eclipse: suits in hand are hidden, so a fair bot judges a plain tile by the average over its possible suits.
  const fogged = !!activeBoss(run)?.hideSuits;
  const seen = (t: Tile): Tile => (masked && t.spirit ? { ...t, spirit: undefined, enh: 'none', edition: 'base', seal: undefined } : t);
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
    const blind = fogged && !t.spirit && t.suit !== 'omen';
    for (const c of open) {
      let v: number;
      if (blind) {
        v = 0;
        for (const suit of SUITS) { run.grid[c] = { ...t, suit }; v += valueOf(run) / SUITS.length; }
      } else {
        run.grid[c] = t;
        v = valueOf(run);
      }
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

export function playTally(run: RunState) {
  useFortunes(run);
  maybeBurn(run);
  for (;;) {
    const m = bestMove(run);
    if (!m) break;
    place(run, m[0], landingCell(run, m[1]));
  }
  const res = scoreTally(run);
  applyTally(run, res);
  return res;
}

// ---------------------------------------------------------------- shopping

const SPIRIT_TIER = { common: 3, uncommon: 4, rare: 5.5, legendary: 7.5 } as const;
const TRINKET_TIER = { common: 3, uncommon: 4, rare: 5.5 } as const;

let profile: BotProfile = 'standard';
/** `legend` profile: with BOT_HUNT=<spirit id> only that Legendary is hunted; otherwise every Legendary is. */
const isHunted = (d: { id: string; rarity: string }) => (process.env.BOT_HUNT ? d.id === process.env.BOT_HUNT : d.rarity === 'legendary');

function reserve(run: RunState): number {
  // Next shop is before run.hour; the tithe falls due after hour 2 of this night.
  if (profile === 'reckless') return 0;
  const tithe = titheFor(run, run.night);
  return run.hour === 2 ? tithe : run.hour === 1 ? Math.ceil(tithe * 0.6) : Math.ceil(tithe * 0.3);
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

function shop(run: RunState, r: Rng, favPatterns: PatternId[], rec: RunRecord) {
  useFortunes(run);
  for (const it of run.shop) {
    if (it.kind === 'spirit') rec.offered.push('s:' + it.tile!.spirit!.id);
    if (it.kind === 'trinket') rec.offered.push('t:' + it.trinketId);
  }
  // Charters are permanent: sign one whenever it leaves the tithe reserve intact.
  if (run.charterOffer) {
    rec.offered.push('c:' + run.charterOffer);
    const id = run.charterOffer;
    if (run.gold - charterCost(run) >= reserve(run) && buyCharter(run)) rec.bought.push('c:' + id);
  }
  const noise = () => 1 + 0.6 * next(r);
  for (let round = 0; round < 2; round++) {
    const scored = run.shop.map((it, i) => {
      let v = 0;
      if (it.sold) return { i, v: -1 };
      if (it.kind === 'spirit') {
        const d = SPIRIT_BY_ID[it.tile!.spirit!.id];
        v = SPIRIT_TIER[d.rarity] + (run.bag.some((t) => t.spirit?.id === d.id) ? 2 : 0);
        if (profile === 'legend' && isHunted(d)) v += 10;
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
    }).sort((a, b) => b.v - a.v);
    for (const { i, v } of scored) {
      if (v < (profile === 'reckless' ? 1 : 2)) continue;
      const it = run.shop[i];
      const hunted = profile === 'legend' && it.kind === 'spirit' && isHunted(SPIRIT_BY_ID[it.tile!.spirit!.id]);
      if (run.gold - it.cost < (hunted ? 0 : reserve(run))) continue;
      if (!checkBuy(run, i).ok) continue;
      if (buy(run, i)) {
        if (it.kind === 'spirit') rec.bought.push('s:' + it.tile!.spirit!.id);
        if (it.kind === 'trinket') rec.bought.push('t:' + it.trinketId);
        if (it.kind === 'pack') openedPack(run, favPatterns, rec);
      }
    }
    // Upgrade spirits with spare money.
    for (const t of spirits(run)) {
      const cost = spiritUpgradeCost(t, run.mods.priceAdd);
      if (t.spirit!.level < MAX_SPIRIT_LEVEL && run.gold - cost >= reserve(run) + 6) upgradeSpirit(run, t.id);
    }
    // One reroll when rich and there is room.
    const room = run.trinkets.length < trinketSlots(run) || spirits(run).length < 5;
    if (profile === 'legend' && run.night >= 3 && run.gold - run.rerollCost >= reserve(run) + 4 && round < 1) reroll(run);
    else if (profile === 'reckless' && run.gold >= run.rerollCost && round < 1) reroll(run);
    else if (round === 0 && room && run.gold - run.rerollCost >= reserve(run) + 10) reroll(run);
    else break;
  }
}

// ---------------------------------------------------------------- full run

/** `forceBoss`: every night before the last brings this Collector (scripts/collector-probe.ts). */
export function playRun(seed: string, satchelId: string, debt: number, botSeed = 1, challenge?: string, forceBoss?: string, style: BotProfile = 'standard'): RunRecord {
  profile = style;
  const run = newRun({ seedText: seed, satchelId, debt, challenge });
  // BOT_GIVE=<spirit id>: the run starts owning that Spirit (in the bag and the draw pile), for fixed-sample item probes.
  if (process.env.BOT_GIVE) {
    const t = makeSpiritTile(run, process.env.BOT_GIVE);
    run.bag.push(t);
    run.drawPile.push(t);
  }
  const r = makeRng(botSeed);
  const patternCount: Partial<Record<PatternId, number>> = {};
  const rec: RunRecord = {
    satchel: satchelId, debt, won: false, night: 1, hour: 0, hoursCleared: 0, cause: 'score', boss: '',
    spirits: [], trinkets: [], bestByNight: [], ratioByHour: [], bought: [], offered: [], gold: [],
  };
  let guard = 0;
  while (guard++ < 2000) {
    // Finale Collectors only come on Night 8, so forcing one leaves the earlier nights alone.
    if (forceBoss && run.hour < 2 && (BOSS_BY_ID[forceBoss]?.finale ? run.night === 8 : run.night < 8)) run.bossId = forceBoss;
    if (run.phase === 'play') {
      const res = playTally(run);
      for (const l of res.lines) patternCount[l.pattern] = (patternCount[l.pattern] ?? 0) + 1;
      rec.bestByNight[run.night - 1] = Math.max(rec.bestByNight[run.night - 1] ?? 0, res.total);
      if (run.phase !== 'play') rec.ratioByHour.push({ night: run.night, hour: run.hour, ratio: run.score / run.target });
    } else if (run.phase === 'reward') {
      rec.hoursCleared++;
      const tithe = run.reward!.tithe;
      collectReward(run);
      const after = run.phase as RunState['phase'];
      if (after === 'gameover') { rec.cause = 'tithe'; break; }
      if (after === 'victory') { rec.won = true; rec.cause = 'won'; break; }
      void tithe;
    } else if (run.phase === 'shop') {
      rec.gold.push(run.gold);
      const fav = (Object.entries(patternCount) as [PatternId, number][]).sort((a, b) => b[1] - a[1]).map(([p]) => p);
      shop(run, r, fav, rec);
      leaveShop(run);
    } else break;
  }
  rec.boss = run.bossId;
  rec.night = run.night;
  rec.hour = run.hour;
  rec.spirits = spirits(run).map((t) => t.spirit!.id);
  rec.trinkets = run.trinkets.map((t) => t.id);
  return rec;
}
