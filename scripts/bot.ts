// A heuristic bot that plays whole runs (placement, burns, shopping, upgrades) for balance testing.
// It is deliberately "decent, not optimal": a median human should do at least as well.
import {
  newRun, place, burn, applyTally, collectReward, buy, checkBuy, leaveShop, openCells, reroll,
  upgradeSpirit, spirits, titheFor, spiritUpgradeCost, MAX_SPIRIT_LEVEL, trinketSlots,
} from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import { SPIRIT_BY_ID } from '../src/game/spirits';
import { TRINKET_BY_ID } from '../src/game/trinkets';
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
  const rng = run.rng.s;
  const levels = { ...run.levels };
  const sn = run.bag.map((t) => t.spirit?.n ?? 0);
  const tn = run.trinkets.map((t) => t.n);
  const total = scoreTally(run).total;
  run.rng.s = rng;
  run.levels = levels;
  run.bag.forEach((t, i) => { if (t.spirit) t.spirit.n = sn[i]; });
  run.trinkets.forEach((t, i) => { t.n = tn[i]; });
  return total;
}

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
  const playable = run.hand.map((t, i) => i).filter((i) => !isHeldSpirit(run.hand[i]));
  const choices = playable.length ? playable : run.hand.map((_, i) => i);
  let best: [number, number] | null = null;
  let bestV = -Infinity;
  const tried = new Set<string>();
  for (const h of choices) {
    const t = run.hand[h];
    const key = t.spirit ? `s${t.id}` : `${t.suit}${t.rank}${t.enh}${t.edition}`;
    if (tried.has(key)) continue;
    tried.add(key);
    for (const c of open) {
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

export function playTally(run: RunState) {
  maybeBurn(run);
  for (;;) {
    const m = bestMove(run);
    if (!m) break;
    place(run, m[0], m[1]);
  }
  const res = scoreTally(run);
  applyTally(run, res);
  return res;
}

// ---------------------------------------------------------------- shopping

const SPIRIT_TIER = { common: 3, uncommon: 4, rare: 5.5, legendary: 7.5 } as const;
const TRINKET_TIER = { common: 3, uncommon: 4, rare: 5.5 } as const;

function reserve(run: RunState): number {
  // Next shop is before run.hour; the tithe falls due after hour 2 of this night.
  const tithe = titheFor(run, run.night);
  return run.hour === 2 ? tithe : run.hour === 1 ? Math.ceil(tithe * 0.6) : Math.ceil(tithe * 0.3);
}

function shop(run: RunState, r: Rng, favPatterns: PatternId[], rec: RunRecord) {
  for (const it of run.shop) {
    if (it.kind === 'spirit') rec.offered.push('s:' + it.tile!.spirit!.id);
    if (it.kind === 'trinket') rec.offered.push('t:' + it.trinketId);
  }
  const noise = () => 1 + 0.6 * next(r);
  for (let round = 0; round < 2; round++) {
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
      }
      if (it.edition && it.edition !== 'base') v += 1.5;
      return { i, v: v * noise() };
    }).sort((a, b) => b.v - a.v);
    for (const { i, v } of scored) {
      if (v < 2) continue;
      const it = run.shop[i];
      if (run.gold - it.cost < reserve(run)) continue;
      if (!checkBuy(run, i).ok) continue;
      if (buy(run, i)) {
        if (it.kind === 'spirit') rec.bought.push('s:' + it.tile!.spirit!.id);
        if (it.kind === 'trinket') rec.bought.push('t:' + it.trinketId);
      }
    }
    // Upgrade spirits with spare money.
    for (const t of spirits(run)) {
      const cost = spiritUpgradeCost(t, run.mods.priceAdd);
      if (t.spirit!.level < MAX_SPIRIT_LEVEL && run.gold - cost >= reserve(run) + 6) upgradeSpirit(run, t.id);
    }
    // One reroll when rich and there is room.
    const room = run.trinkets.length < trinketSlots(run) || spirits(run).length < 5;
    if (round === 0 && room && run.gold - run.rerollCost >= reserve(run) + 10) reroll(run);
    else break;
  }
}

// ---------------------------------------------------------------- full run

export function playRun(seed: string, satchelId: string, debt: number, botSeed = 1): RunRecord {
  const run = newRun({ seedText: seed, satchelId, debt });
  const r = makeRng(botSeed);
  const patternCount: Partial<Record<PatternId, number>> = {};
  const rec: RunRecord = {
    satchel: satchelId, debt, won: false, night: 1, hour: 0, hoursCleared: 0, cause: 'score', boss: '',
    spirits: [], trinkets: [], bestByNight: [], ratioByHour: [], bought: [], offered: [], gold: [],
  };
  let guard = 0;
  while (guard++ < 2000) {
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
