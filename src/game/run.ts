import type { Band, HourLog, Edition, Enh, PatternId, RealSuit, Reward, RewardLine, RunState, ShopItem, Suit, Tile, TrinketDef, TrinketInst, BossDef, PackKind, PackOption, Seal } from './types';
import type { ScoreResult } from './scoring';
import { makeRng, seedFromString, shuffle, pick, int, chance, weighted } from './rng';
import { PATTERNS, PATTERN_ORDER, REAL_SUITS } from './patterns';
import { TRINKETS, TRINKET_BY_ID } from './trinkets';
import { BOSSES, BOSS_BY_ID, RECKONING_IDS } from './bosses';
import { evolveAtDawn } from './evolutions';
import { applySticker, pawnLines, rollSticker, tickBorrowed } from './stickers';
import { SPIRITS, SPIRIT_BY_ID, spiritSellPrice, spiritUpgradeCost } from './spirits';
import { EDITIONS, rollEdition } from './editions';
import { DEBTS, SATCHEL_BY_ID, baseMods } from './satchels';
import { FORTUNE_BY_ID, FORTUNES, canTarget, fortuneSlots, gainFortune } from './fortunes';
import { SEAL_IDS, SEALS } from './seals';
import { CHARTER_BY_ID, charterPool } from './charters';
import { offerable } from './kit';
import { TAGS, TAG_BY_ID } from './tags';
import { CHALLENGE_BY_ID, challengeOf } from './challenges';
import { rollToss } from './toss';
import { WAGER_BY_ID, lastCallLost, lastCallOffer, postWager, settleWager, takeStake, settleWagerOnBurn, wagerAsk, wagerMoment, wagerNow, wagerOnOffer, wagerPay, wagerTaken, wagerTithe } from './wagers';

export const RUN_VERSION = 3;

/**
 * A full copy of a run that shares nothing with it, for scoring "what if" without touching the real one (projectTally).
 * A run is plain data (objects, arrays, numbers, strings), so this is a plain deep copy, many times quicker than
 * structuredClone; like it, it keeps shared objects shared (a tile in both the bag and the hand is one tile in the copy).
 * Anything that is not plain data, should a run ever hold some, is handed to structuredClone.
 */
export function copyRun(run: RunState): RunState {
  return copyPlain(run, new Map()) as RunState;
}
function copyPlain(v: unknown, made: Map<object, unknown>): unknown {
  if (v === null || typeof v !== 'object') return v;
  const done = made.get(v);
  if (done !== undefined) return done;
  if (Array.isArray(v)) {
    const a: unknown[] = new Array(v.length);
    made.set(v, a);
    for (let i = 0; i < v.length; i++) a[i] = copyPlain(v[i], made);
    return a;
  }
  if (Object.getPrototypeOf(v) !== Object.prototype) {
    const c: unknown = structuredClone(v);
    made.set(v, c);
    return c;
  }
  const o: Record<string, unknown> = {};
  made.set(v, o);
  for (const k of Object.keys(v)) o[k] = copyPlain((v as Record<string, unknown>)[k], made);
  return o;
}

/**
 * A live run holds ONE object per tile: the bag, the hand / Loom / draw and discard piles and an open pack's dealt tiles all point at it, so a Spirit
 * that grows (spirit.n) or levels up changes everywhere at once. A copy made through JSON (a saved run) gives every
 * list its own copy instead, and the copies drift apart. This puts the single tile back: each hand / Loom / pile entry
 * becomes the bag's tile with the same id. During a round (play, reward) the in-play copy is the newest state of the tile
 * and is copied onto the bag's; between rounds the bag is (Spirit upgrades and sales touch only the bag). Returns the run.
 */
export function relinkTiles(run: RunState): RunState {
  const byId = new Map<number, Tile>();
  for (const t of run.bag) byId.set(t.id, t);
  const inPlayWins = run.phase === 'play' || run.phase === 'reward';
  const one = (t: Tile): Tile => {
    const b = byId.get(t.id);
    if (!b || b === t) return t;
    if (inPlayWins) Object.assign(b, t);
    return b;
  };
  run.hand = run.hand.map(one);
  run.drawPile = run.drawPile.map(one);
  run.discard = run.discard.map(one);
  run.grid = run.grid.map((t) => (t ? one(t) : t));
  if (run.pack) run.pack.dealt = run.pack.dealt.map(one); // or a Fortune used in a pack would change only the copy
  return run;
}

export const NIGHTS = 8;
export const HOUR_NAMES = ['Dusk', 'Midnight', 'The Collector'];
/** The three rounds of the Reckoning. */
export const RECKONING_NAMES = ['The Principal', 'The Vig', 'The Penalty'];
/** Each Reckoning round's debt, as a multiple of Night 8's Collector base. */
export const RECKONING_MULT = [1.7, 2, 2.6];
/** The name of the round being played: a Reckoning round, or Dusk, Midnight or The Collector. */
export const hourName = (run: Pick<RunState, 'reckoning' | 'hour'>, hour = run.hour): string => (run.reckoning ? RECKONING_NAMES[hour] : HOUR_NAMES[hour]);
// Tuned with `npm run balance` (see docs/balance-report.md).
export const TARGET_BASE = [3900, 6900, 12500, 22000, 42000, 68000, 96000, 135000];
export const HOUR_MULT = [1, 1.4, 2];
// Nights 4-8 were 11, 14, 17, 21, 25 until v0.13.8: late Nights left almost nothing to spend after the tithe.
export const TITHES = [4, 6, 8, 10, 11, 12, 14, 16];
export const HOUR_PAY = [3, 4, 6];
/** A round that ends this far past its debt breaks the scale (main.ts shows it straining, then breaking). */
export const SCALE_BREAK = 1.6;
export const BASE_HAND = 5;
export const BASE_TALLIES = 3;
export const BASE_BURNS = 2;
export const BASE_TRINKET_SLOTS = 5;
export const BASE_SPIRIT_SLOTS = 5;
export const MAX_SPIRIT_LEVEL = 3;

export interface NewRunOptions {
  seedText: string;
  satchelId?: string;
  debt?: number;
  /** Spirit/trinket ids still locked on the player's profile (see unlocks.ts). */
  locked?: string[];
  /** Marks a Daily Moon run (its date). */
  daily?: string;
  /** Marks an Endless Week run (its Monday's date; see weekly.ts). */
  weekly?: string;
  /** A challenge run (fixes the satchel and Debt 1). */
  challenge?: string;
}

export function newRun(opts: NewRunOptions | string): RunState {
  const o: NewRunOptions = typeof opts === 'string' ? { seedText: opts } : opts;
  const ch = o.challenge ? CHALLENGE_BY_ID[o.challenge] : undefined;
  const satchel = SATCHEL_BY_ID[ch?.satchelId ?? o.satchelId ?? 'plain'] ?? SATCHEL_BY_ID.plain;
  const debt = ch ? 1 : Math.max(1, Math.min(DEBTS.length, o.debt ?? 1));
  const mods = baseMods();
  Object.assign(mods, satchel.mods ?? {});
  for (const d of DEBTS) if (d.level <= debt) d.apply(mods);
  if (ch?.mods) {
    // Challenge mods stack on the satchel's: numbers add, except multipliers, which multiply.
    for (const [k, v] of Object.entries(ch.mods) as [keyof typeof mods, number][]) {
      if (k === 'targetMult' || k === 'bossTargetMult' || k === 'titheMult' || k === 'editionBoost') mods[k] *= v;
      else if (k === 'interestCap') mods[k] = v;
      else mods[k] += v;
    }
  }

  const run: RunState = {
    version: RUN_VERSION,
    seedText: o.seedText,
    daily: o.daily,
    weekly: o.weekly,
    challenge: ch?.id,
    ...(ch?.noGlim ? { noGlim: true } : {}),
    ...(ch?.mustBet ? { mustBet: true } : {}),
    rng: makeRng(seedFromString(o.seedText)),
    satchelId: satchel.id,
    debt,
    endless: false,
    mods,
    locked: [...(o.locked ?? []), ...(ch?.noItems ?? [])],
    night: 1,
    hour: 0,
    phase: 'play',
    bag: [],
    drawPile: [],
    discard: [],
    hand: [],
    grid: Array(9).fill(null),
    score: 0,
    target: 0,
    talliesLeft: 0,
    burnsLeft: 0,
    bonusHand: 0,
    gold: ch?.gold ?? satchel.gold ?? 4,
    trinkets: [],
    fortunes: [],
    pack: null,
    levels: Object.fromEntries(PATTERN_ORDER.map((p) => [p, 1])) as Record<PatternId, number>,
    bossId: '',
    nextId: 1,
    shop: [],
    rerollCost: 2,
    eraserUsed: false,
    reward: null,
    gameOverReason: '',
    log: [],
    charters: [],
    charterOffer: null,
    charterNight: 0,
    freeRerolls: 0,
    skipTag: null,
    roundFresh: true,
    tags: [],
    marketTags: [],
    stats: { bestTally: 0, tallies: 0, bestLines: 0, goldEarned: 0, spiritsBought: 0, fortunesUsed: 0, hours: [], best: null, death: '' },
  };
  for (const [suit, rank] of satchel.tiles) run.bag.push(makeTile(run, suit, rank, suit === 'omen' ? 'none' : satchel.enh ?? 'none'));
  for (const id of satchel.trinkets ?? []) run.trinkets.push(makeTrinket(run, id));
  if (satchel.spirit) {
    const pool = SPIRITS.filter((s) => s.rarity === satchel.spirit!.rarity && offerable(run, s.id));
    run.bag.push(makeSpiritTile(run, pick(run.rng, pool).id, satchel.spirit.edition ?? 'base'));
  }
  ch?.setup?.(run);
  run.bossId = pickBoss(run);
  startHour(run);
  return run;
}

export function makeTile(run: RunState, suit: Suit, rank: number, enh: Enh = 'none', edition: Edition = 'base'): Tile {
  return { id: run.nextId++, suit, rank, enh, edition };
}

export function makeSpiritTile(run: RunState, spiritId: string, edition: Edition = 'base', level = 1): Tile {
  const d = SPIRIT_BY_ID[spiritId];
  return { id: run.nextId++, suit: d.suit, rank: d.rank, enh: 'none', edition, spirit: { id: spiritId, level, n: 0 } };
}

export function makeTrinket(run: RunState, id: string, edition: Edition = 'base'): TrinketInst {
  return { uid: run.nextId++, id, n: 0, edition };
}

export function activeBoss(run: RunState): BossDef | null {
  if (run.reckoning) return BOSS_BY_ID[RECKONING_IDS[run.hour]];
  return run.hour === 2 ? BOSS_BY_ID[run.bossId] : null;
}

/** A Collector is hiding this tile in the hand (the Fog, the Eclipse): nothing the player sees or hears may tell it from
 *  another tile with the same number. An Omen has no suit to hide, so it always shows. */
export function suitHidden(run: RunState, t: Tile): boolean {
  return !!activeBoss(run)?.hideSuits && t.suit !== 'omen' && run.hand.some((h) => h.id === t.id);
}

export function activeTrinkets(run: RunState): TrinketInst[] {
  const marked = markedTrinket(run);
  return marked === null ? run.trinkets : run.trinkets.filter((t) => t.uid !== marked);
}

/** Tallies already made this round (older saves: worked out from the Tallies spent). In the market, the next round's: none. */
export function tallied(run: RunState): number {
  if (run.phase === 'shop') return 0;
  return run.tallied ?? Math.max(0, (run.talliesMax ?? run.talliesLeft) - run.talliesLeft);
}

/**
 * The Thief and the Blood Moon: the trinket that does nothing this Tally, picked from the seed afresh for every Tally.
 * It is picked from the trinkets in the order you got them, so moving them on the rack cannot dodge it.
 */
export function markedTrinket(run: RunState): number | null {
  if (!activeBoss(run)?.stealTrinket || !run.trinkets.length || (run.phase !== 'play' && run.phase !== 'shop')) return null;
  const pool = [...run.trinkets].sort((a, b) => a.uid - b.uid);
  return pool[seedFromString(`${run.seedText}|thief|${run.night}|${run.hour}|${tallied(run)}`) % pool.length].uid;
}

/** The Tax Man's sealed cell: the center for the round's first Tally, then a new cell (never the one before) after each. */
export function taxCell(run: RunState): number {
  let cell = 4;
  for (let k = 1; k <= tallied(run); k++) cell = (cell + 1 + (seedFromString(`${run.seedText}|tax|${run.night}|${k}`) % 8)) % 9;
  return cell;
}

/** The Funhouse: whether the Loom is upside down for this Tally (the first, the third, and so on). */
export function mirrored(run: RunState): boolean {
  return !!activeBoss(run)?.mirrorLoom && tallied(run) % 2 === 0;
}

/** The Toll Keeper's toll for this Tally: its base for the round's first, $1 more for each one after. */
export function tollFor(run: RunState): number {
  const base = activeBoss(run)?.tallyToll ?? 0;
  return base ? base + tallied(run) : 0;
}

/** The Masked Guest: the false face a Spirit Tile shows in hand, with a suit and a rank that are both wrong. */
export function maskFace(run: RunState, t: Tile): { suit: RealSuit; rank: number } {
  const h = seedFromString(`${run.seedText}|mask|${run.night}|${t.id}`);
  const suits = REAL_SUITS.filter((x) => x !== t.suit);
  const rank = 1 + ((t.rank + (Math.floor(h / 7) % 8)) % 9);
  return { suit: suits[h % suits.length], rank };
}

/** The Parrot: how many times each pattern has scored in this round's Tallies (in the market, the next round's: none). */
export function playedThisRound(run: RunState): Partial<Record<PatternId, number>> {
  return run.phase === 'shop' || !activeBoss(run)?.repeatsHalve ? {} : run.played ?? {};
}

/**
 * The Masked Guest's impostors: each wears the face of a plain tile from your bag and slips into the shuffled draw pile
 * at a place picked from the seed (so the rest of the order, and every other tile you draw, is unchanged).
 */
function addImpostors(run: RunState): void {
  const n = activeBoss(run)?.impostors ?? 0;
  const faces = run.bag.filter((t) => !t.spirit && t.suit !== 'omen');
  for (let k = 0; k < n && faces.length; k++) {
    const h = seedFromString(`${run.seedText}|impostor|${run.night}|${run.hour}|${k}`);
    const f = faces[h % faces.length];
    const t: Tile = { id: run.nextId++, suit: f.suit, rank: f.rank, enh: 'none', edition: 'base', impostor: true };
    run.drawPile.splice(Math.floor(h / 7) % (run.drawPile.length + 1), 0, t);
  }
}

/** The Ferryman's fare: the cell of the highest-numbered tile on the Loom (the first in reading order on a tie), or -1. */
export function fareCell(run: RunState): number {
  if (!activeBoss(run)?.fareTile) return -1;
  let best = -1;
  run.grid.forEach((t, i) => { if (t && !t.impostor && (best < 0 || t.rank > run.grid[best]!.rank)) best = i; });
  return best;
}

/** Cells whose tile scores nothing and leaves its lines open: the Ferryman's fare and unmasked impostors. */
export function deadCells(run: RunState): Set<number> {
  const dead = new Set<number>();
  run.grid.forEach((t, i) => { if (t?.impostor) dead.add(i); });
  const fare = fareCell(run);
  if (fare >= 0) dead.add(fare);
  return dead;
}

/** The Miser: how much bigger the debt is for the gold held (live in the market; fixed once the round starts). */
export function hoardShare(run: RunState): number {
  const tax = activeBoss(run)?.hoardTax ?? 0;
  const gold = run.phase === 'shop' ? run.gold : run.hoardGold ?? run.gold;
  return tax * Math.floor(Math.max(0, gold) / 5);
}

/** How a tile in hand looks: under the Masked Guest a Spirit passes for a plain tile with its false face; others are themselves. */
export function handFace(run: RunState, t: Tile): Tile {
  if (t.impostor) return { id: t.id, suit: t.suit, rank: t.rank, enh: 'none', edition: 'base' };
  if (!t.spirit || !activeBoss(run)?.maskSpirits) return t;
  return { id: t.id, ...maskFace(run, t), enh: 'none', edition: 'base' };
}

export function trinketSlots(run: RunState): number {
  return BASE_TRINKET_SLOTS + run.trinkets.filter((t) => t.edition === 'eclipse').length;
}

export function spirits(run: RunState): Tile[] {
  return run.bag.filter((t) => t.spirit);
}

export function spiritSlots(run: RunState): number {
  return BASE_SPIRIT_SLOTS + run.mods.spiritSlots;
}

// Passive trinket bonuses (hand size, Tallies, Burns, interest) ignore the Thief's mark, which moves every Tally:
// a hand or a purse that changed size between Tallies would be stranger than it is hard.
function modSum(run: RunState, key: keyof NonNullable<TrinketDef['mods']>): number {
  return run.trinkets.reduce((a, t) => a + (TRINKET_BY_ID[t.id].mods?.[key] ?? 0), 0);
}

/** Sum a passive spirit bonus over the bag (Spirit abilities are off against the Hollow Monk). */
function spiritSum(run: RunState, key: 'handBonus' | 'interestBonus'): number {
  if (activeBoss(run)?.noSpirits) return 0;
  return spirits(run).reduce((a, t) => a + (SPIRIT_BY_ID[t.spirit!.id][key]?.(t.spirit!.level) ?? 0), 0);
}

export function handSize(run: RunState): number {
  return Math.max(1, BASE_HAND + run.mods.handSize + modSum(run, 'handSize') + spiritSum(run, 'handBonus') + (activeBoss(run)?.handSizeMod ?? 0)) + run.bonusHand;
}

export function interestCap(run: RunState): number {
  return run.mods.interestCap + spiritSum(run, 'interestBonus') + run.trinkets.reduce((a, t) => a + (TRINKET_BY_ID[t.id].interestCap ?? 0), 0);
}

function targetBase(night: number): number {
  if (night <= NIGHTS) return TARGET_BASE[night - 1];
  return TARGET_BASE[NIGHTS - 1] * Math.pow(1.8, night - NIGHTS);
}

export function targetFor(run: RunState, night: number, hour: number): number {
  if (run.reckoning) {
    const raw = TARGET_BASE[NIGHTS - 1] * RECKONING_MULT[hour] * run.mods.targetMult;
    return Math.round(raw / 1000) * 1000;
  }
  const boss = hour === 2 && night === run.night ? BOSS_BY_ID[run.bossId] : undefined;
  // The Miser: the debt grows with the gold you hold (fixed when the round starts; until then it follows your purse).
  const hoard = boss?.hoardTax ? 1 + boss.hoardTax * Math.floor(Math.max(0, run.gold) / 5) : 1; // see hoardShare
  const m = run.mods.targetMult * (hour === 2 ? run.mods.bossTargetMult * (boss?.targetMult ?? 1) * hoard : 1);
  const raw = targetBase(night) * HOUR_MULT[hour] * m;
  const step = raw > 1e6 ? 1000 : 50;
  return Math.round(raw / step) * step;
}

/** A Night's tithe before Glim's Toss, with any lost wagers' stakes on it. */
export function baseTithe(run: RunState, night: number): number {
  const base = night <= NIGHTS ? TITHES[night - 1] : TITHES[NIGHTS - 1] + 5 * (night - NIGHTS);
  return Math.round(base * run.mods.titheMult) + run.mods.titheAdd + wagerTithe(run, night);
}

/** A Night's tithe: waived if Glim's Toss came up heads that Night, doubled if tails (see toss.ts). A Last Call won
 *  after the heads is still owed: it was not on the tithe the coin waived. */
export function titheFor(run: RunState, night: number): number {
  const t = baseTithe(run, night);
  const call = run.toss?.calls[night];
  return call === 'heads' ? run.wager?.owed?.[night] ?? 0 : call === 'tails' ? 2 * t : t;
}

export function price(run: RunState, base: number): number {
  return base + run.mods.priceAdd;
}

/** The Carousel's ring: the eight outer cells in clockwise order, starting top left. */
export const RING = [0, 1, 2, 5, 8, 7, 6, 3] as const;

/** The Loom after the Carousel's turn: each outer tile (and each empty outer cell) one step clockwise, the center kept. */
export function turnedGrid(grid: (Tile | null)[]): (Tile | null)[] {
  const g = grid.slice();
  RING.forEach((c, i) => { g[RING[(i + 1) % RING.length]] = grid[c]; });
  return g;
}

export function isSealed(run: RunState, cell: number): boolean {
  const boss = activeBoss(run);
  return !!(boss?.sealedCells?.includes(cell) || boss?.sealedFor?.(run).includes(cell) || (boss?.movingSeal && cell === taxCell(run)));
}

/** Tonight's Collector: a final Collector on the last Night, otherwise any regular one. */
export function pickBoss(run: RunState): string {
  const finale = run.night === NIGHTS && !run.endless;
  return pick(run.rng, BOSSES.filter((b) => !b.reckoning && !!b.finale === finale && (!b.needs || b.needs(run)))).id;
}

export function startHour(run: RunState): void {
  const boss = activeBoss(run);
  run.phase = 'play';
  run.restLines = [];
  run.score = 0;
  run.bonusHand = 0;
  run.target = targetFor(run, run.night, run.hour);
  run.talliesLeft = Math.max(1, BASE_TALLIES + run.mods.tallies + modSum(run, 'tallies') + (boss?.talliesMod ?? 0));
  run.burnsLeft = Math.max(0, BASE_BURNS + run.mods.burns + modSum(run, 'burns') + (boss?.burnsMod ?? 0));
  run.talliesMax = run.talliesLeft;
  run.burnsMax = run.burnsLeft;
  run.tallied = 0;
  run.hoardGold = boss?.hoardTax ? Math.max(0, run.gold) : undefined;
  run.played = boss?.repeatsHalve ? {} : undefined;
  run.grid = Array(9).fill(null);
  for (const t of run.bag) delete t.rootN;
  run.hand = [];
  run.discard = [];
  run.drawPile = shuffle(run.rng, [...run.bag]);
  addImpostors(run);
  run.reward = null;
  run.roundFresh = true;
  // Derived from the seed (not the run's RNG) so Tags never change what gets drawn.
  const tags = TAGS.filter((t) => !challengeOf(run)?.noTags?.includes(t.id));
  if (run.reckoning) run.bossId = RECKONING_IDS[run.hour];
  run.skipTag = run.hour < 2 && !run.reckoning ? tags[seedFromString(`${run.seedText}|tag|${run.night}|${run.hour}`) % tags.length].id : null;
  drawUp(run);
  // Glim may post a wager (wagers.ts). Like the Tag, it comes from the seed, so the deal above is the same either way.
  postWager(run);
}

/** Skip Dusk or Midnight before doing anything in it: no pay and no market, but a Tag. */
export function canSkip(run: RunState): boolean {
  return run.phase === 'play' && run.hour < 2 && run.roundFresh && !!run.skipTag && !run.tutorial && !wagerOnOffer(run) && !wagerTaken(run);
}

export function skipRound(run: RunState): string | false {
  if (!canSkip(run)) return false;
  const tag = TAG_BY_ID[run.skipTag!];
  run.stats.hours.push({ night: run.night, hour: run.hour, target: run.target, score: 0, tallies: [], paid: true, skipped: true });
  run.stats.skips = (run.stats.skips ?? 0) + 1;
  let msg = tag.desc;
  if (tag.apply) msg = tag.apply(run);
  else run.tags.push(tag.id);
  run.hour++;
  startHour(run);
  return `${tag.name}: ${msg}`;
}

function drawOne(run: RunState): Tile | null {
  if (run.drawPile.length === 0) {
    if (run.discard.length === 0) return null;
    run.drawPile = shuffle(run.rng, run.discard);
    run.discard = [];
  }
  return run.drawPile.pop() ?? null;
}

export function drawUp(run: RunState): void {
  const size = handSize(run);
  while (run.hand.length < size) {
    const t = drawOne(run);
    if (!t) break;
    run.hand.push(t);
  }
}

export function openCells(run: RunState): number[] {
  return run.grid.map((g, i) => (g === null && !isSealed(run, i) ? i : -1)).filter((i) => i >= 0);
}

/** Where a tile placed on `cell` actually lands: The Funhouse mirrors the Loom (its own inverse), and the Hawker and the
 *  Principal fill it in reading order (the first open cell, whichever you pick). Work it out before placing: once the
 *  tile is down, reading order points at the next cell. */
export function landingCell(run: RunState, cell: number): number {
  if (activeBoss(run)?.inOrder) return openCells(run)[0] ?? cell;
  return mirrored(run) ? 8 - cell : cell;
}

/** Whether a tile can be placed by picking `cell` (it lands in landingCell). */
export function canPlace(run: RunState, handIdx: number, cell: number): boolean {
  const at = landingCell(run, cell);
  return run.phase === 'play' && !wagerOnOffer(run) && handIdx >= 0 && handIdx < run.hand.length && run.grid[at] === null && !isSealed(run, at);
}

export function place(run: RunState, handIdx: number, cell: number): boolean {
  if (!canPlace(run, handIdx, cell)) return false;
  cell = landingCell(run, cell);
  const [tile] = run.hand.splice(handIdx, 1);
  run.grid[cell] = tile;
  run.roundFresh = false;
  const boss = activeBoss(run);
  if (tile.seal === 'indigo' && !boss?.plainTiles) {
    run.bonusHand++;
    run.log.push('Indigo Seal: +1 hand size');
  }
  if (tile.spirit && !boss?.noSpirits) {
    const msg = SPIRIT_BY_ID[tile.spirit.id].onPlace?.(run, tile, cell);
    if (msg) run.log.push(msg);
  }
  drawUp(run);
  wagerMoment(run); // Call Your Shot is offered when the eighth tile lands (wagers.ts)
  return true;
}

export function burn(run: RunState, handIdxs: number[]): boolean {
  if (run.phase !== 'play' || wagerOnOffer(run) || run.burnsLeft <= 0 || handIdxs.length === 0) return false;
  const set = new Set(handIdxs);
  const burned = run.hand.filter((_, i) => set.has(i));
  run.hand = run.hand.filter((_, i) => !set.has(i));
  run.discard.push(...burned);
  run.burnsLeft--;
  run.roundFresh = false;
  settleWagerOnBurn(run); // Cold Hands is lost the moment you Burn (wagers.ts)
  for (const t of activeTrinkets(run)) {
    const gold = TRINKET_BY_ID[t.id].onBurn?.(run, t, burned);
    if (gold) { run.gold += gold; run.stats.goldEarned += gold; run.log.push(`${TRINKET_BY_ID[t.id].name}: +$${gold}`); }
  }
  if (!activeBoss(run)?.plainTiles) {
    for (const t of burned) {
      if (t.seal === 'jade') gainFortune(run, { from: 'the Jade Seal', tile: t.id });
    }
  }
  if (!activeBoss(run)?.noSpirits) {
    for (const t of spirits(run)) {
      const msg = SPIRIT_BY_ID[t.spirit!.id].onBurn?.(run, t, burned);
      if (msg) run.log.push(msg);
    }
  }
  drawUp(run);
  return true;
}

/** The Loom can be scored: something is placed. */
export function canTally(run: RunState): boolean {
  return run.phase === 'play' && !wagerOnOffer(run) && run.grid.some((g) => g !== null);
}

export function gridFull(run: RunState): boolean {
  return openCells(run).length === 0;
}

/** Apply a computed tally to the run and advance phase. */
export function applyTally(run: RunState, res: ScoreResult): void {
  noteFeats(run, res);
  const firstTally = run.roundFresh;
  run.roundFresh = false;
  run.score += res.total;
  run.gold += res.gold;
  run.stats.goldEarned += res.gold;
  run.tallied = tallied(run) + 1;
  if (activeBoss(run)?.repeatsHalve) {
    const played = (run.played ??= {});
    for (const l of res.lines) played[l.pattern] = (played[l.pattern] ?? 0) + 1;
  }
  run.talliesLeft--;
  run.stats.tallies++;
  // The Toll Keeper: scoreTally worked out whether this Tally's toll could be paid (if not, the Tally scored half).
  if (res.toll) {
    run.gold -= res.toll;
    run.log.push(`The Toll Keeper takes $${res.toll}`);
  } else if (activeBoss(run)?.tallyToll) run.log.push('The Toll Keeper went unpaid: that Tally scored half');
  logTally(run, res);
  run.restLines = activeBoss(run)?.restLines ? res.lines.map((l) => l.line.id) : [];
  run.stats.bestTally = Math.max(run.stats.bestTally, res.total);
  run.stats.bestLines = Math.max(run.stats.bestLines, res.lines.length);
  const broken = new Set(res.shattered);
  // Rooted tiles stay on the Loom for the rest of the round, one Tally older; the rest go to the discard pile.
  run.grid = run.grid.map((t) => {
    if (!t || broken.has(t.id)) return null;
    if (t.enh === 'rooted' && !activeBoss(run)?.plainTiles) { t.rootN = (t.rootN ?? 0) + 1; return t; }
    run.discard.push(t);
    return null;
  });
  run.bag = run.bag.filter((t) => !broken.has(t.id));
  if (broken.size) {
    for (const t of run.trinkets) TRINKET_BY_ID[t.id].onShatter?.(run, t, broken.size);
    tilesGone(run, broken.size);
  }
  // Used-up trinkets (a Mooncake all eaten) leave the rack.
  const spent = run.trinkets.filter((t) => TRINKET_BY_ID[t.id].spent?.(t));
  if (spent.length) {
    run.trinkets = run.trinkets.filter((t) => !spent.includes(t));
    for (const t of spent) run.log.push(`${TRINKET_BY_ID[t.id].name} is all eaten`);
  }
  run.bonusHand = 0;
  // A temporary hand bonus has ended: extra tiles go back to the discard pile.
  while (run.hand.length > handSize(run)) run.discard.push(run.hand.pop()!);
  if (activeBoss(run)?.washHand && run.hand.length) {
    run.discard.push(...run.hand.splice(0));
    run.log.push('The Tide washes your hand away');
  }
  drawUp(run);

  const compound = activeBoss(run)?.compound;
  if (compound && run.score < run.target) {
    run.target = Math.round((run.target * (1 + compound)) / 1000) * 1000;
    run.log.push(`The Vig compounds: the debt is now ${run.target}`);
  }
  settleWager(run, res.total, res);
  if (firstTally && run.score >= run.target && run.hour === 2 && !run.reckoning) {
    for (const t of run.trinkets) TRINKET_BY_ID[t.id].onQuickCollector?.(run, t);
  }
  if (run.score >= run.target) {
    // Over the Line, riding short of its line: Glim holds the paid round and asks, keep going or stop (wagers.ts).
    if (!wagerAsk(run)) payRound(run);
  } else if (run.talliesLeft <= 0 || run.hand.length === 0) {
    loseRound(run);
  }
  const h = run.stats.hours[run.stats.hours.length - 1];
  if (h) h.paid = run.score >= run.target;
}

/** The round is lost (out of Tallies, or out of tiles: a bag shattered down to nothing), and with it the run. */
export function loseRound(run: RunState): void {
  if (lastCallOffer(run)) return; // Glim holds the round and makes one last offer (wagers.ts)
  concedeRound(run);
}

/** The round is lost for good, and with it the run. */
export function concedeRound(run: RunState): void {
  weaveBand(run);
  run.phase = 'gameover';
  run.gameOverReason = run.reckoning ? 'The Moon collected in person.' : run.hour === 2 ? 'The Collector left unpaid. The Moon remembers.' : `${HOUR_NAMES[run.hour]} passed and your ledger came up short.`;
  run.stats.death = deathCause(run);
  if (run.talliesLeft > 0) {
    run.gameOverReason = 'Your bag ran out of tiles.';
    run.stats.death = `No tiles were left to draw with ${plural(run.talliesLeft, 'Tally', 'Tallies')} to go. ${run.stats.death}`;
  }
  lastCallLost(run); // a Last Call that was taken and fell short (wagers.ts)
}

/** One-off feats that achievements look for. Called before the Tally is applied. */
function noteFeats(run: RunState, res: ScoreResult): void {
  const feats = (run.stats.feats ??= []);
  const add = (f: string) => { if (!feats.includes(f)) feats.push(f); };
  const echoes = res.lines.filter((l) => l.pattern === 'echo').length;
  if (echoes) add('echo');
  if (echoes >= 3) add('echo3');
  for (const id of res.loom ?? []) add(`loom:${id}`);
  if (res.total >= 10 * run.target) add('overkill');
  const pays = run.score < run.target && run.score + res.total >= run.target;
  if (pays && run.hour === 2 && run.score === 0 && !run.reckoning) add('oneTallyBoss');
  if (pays && run.reckoning && run.hour === 1 && run.score === 0) add('interestFree');
  if (pays && run.hour === 2 && run.talliesLeft === 1) add('clutch');
}

/** Record this Tally in the hour log and keep a snapshot of the best Tally of the run. */
function logTally(run: RunState, res: ScoreResult): void {
  const hours = run.stats.hours;
  let h = hours[hours.length - 1];
  if (!h || h.night !== run.night || h.hour !== run.hour) {
    h = { night: run.night, hour: run.hour, target: run.target, score: 0, tallies: [], bossId: run.hour === 2 ? run.bossId : undefined, paid: false };
    hours.push(h);
  }
  h.score = run.score;
  h.tallies.push(res.total);
  noteWeave(run, h, res);
  if (res.total > (run.stats.best?.total ?? 0)) {
    run.stats.best = {
      total: res.total, chips: res.chips, mult: res.mult, night: run.night, hour: run.hour,
      cells: run.grid.map((t) => (t ? { ...t, spirit: t.spirit ? { ...t.spirit } : undefined } : null)),
      lines: res.lines.map((l) => ({ lineId: l.line.id, label: l.line.label, pattern: l.pattern, chips: l.chips ?? 0, mult: l.mult ?? 0 })),
    };
  }
}

/** What this Tally adds to the hour's band. Reads the Loom before it is cleared; draws no random numbers. */
function noteWeave(run: RunState, h: HourLog, res: ScoreResult): void {
  const weave = (h.weave ??= { s: [0, 0, 0] });
  const cells = new Set<number>();
  for (const l of res.lines) {
    if (!weave.p || PATTERN_ORDER.indexOf(l.pattern) < PATTERN_ORDER.indexOf(weave.p)) weave.p = l.pattern;
    for (const c of l.line.cells ?? []) cells.add(c);
  }
  for (const c of cells) {
    const t = run.grid[c];
    const i = t && !t.spirit ? REAL_SUITS.indexOf(t.suit as RealSuit) : -1;
    if (i >= 0) weave.s[i]++;
  }
}

/** The settled round joins the run's cloth. */
function weaveBand(run: RunState): void {
  const cloth = (run.cloth ??= []);
  const h = run.stats.hours.find((x) => x.night === run.night && x.hour === run.hour);
  const w = h?.weave;
  const most = w ? Math.max(...w.s) : 0;
  const band: Band = { n: run.night, h: run.hour };
  if (w?.p) band.p = w.p;
  if (most > 0) band.s = REAL_SUITS[w!.s.indexOf(most)];
  if (run.hour === 2 || run.reckoning) band.c = run.bossId;
  cloth.push(band);
}

/** The round is paid: its receipt is drawn up and the round ends. */
export function payRound(run: RunState): void {
  weaveBand(run);
  run.reward = computeReward(run);
  tickBorrowed(run);
  takeStake(run); // a stake wager lost: Glim takes the item now, after it has counted for this round (wagers.ts)
  run.phase = 'reward';
}

export function computeReward(run: RunState): Reward {
  const lines: RewardLine[] = [{ label: `${hourName(run)} ${run.reckoning ? 'settled' : 'cleared'}`, amount: HOUR_PAY[run.hour] + run.mods.payAdd }];
  if (run.talliesLeft > 0) lines.push({ label: `Unused Tallies ×${run.talliesLeft}`, amount: run.talliesLeft });
  const cap = interestCap(run);
  const interest = Math.min(cap, Math.floor(run.gold / 5));
  if (interest > 0) lines.push({ label: `Interest ($1 per $5, max ${cap})`, amount: interest });
  if (interest > 0 && run.tags.includes('interest')) lines.push({ label: 'Ledger Tag: interest again', amount: interest });
  for (const t of run.trinkets) {
    const def = TRINKET_BY_ID[t.id];
    const g = def.onRoundEnd?.(run, t) ?? 0;
    if (g) lines.push({ label: def.name, amount: g });
  }
  lines.push(...pawnLines(run));
  for (const t of spirits(run)) {
    const def = SPIRIT_BY_ID[t.spirit!.id];
    const g = def.onHourEnd?.(run, t) ?? 0;
    if (g) lines.push({ label: def.name, amount: g });
  }
  const bet = wagerNow(run);
  // A stake wager pays its item, not money: its line on the receipt is drawn from reward.wager (ui/wager.ts).
  if (bet?.state === 'won' && !WAGER_BY_ID[bet.id].stakes && bet.id !== 'lastCall') lines.push({ label: WAGER_BY_ID[bet.id].name, amount: wagerPay(WAGER_BY_ID[bet.id], bet, run), wager: true });
  const total = lines.reduce((a, l) => a + l.amount, 0);
  const reward: Reward = { lines, total, tithe: run.hour === 2 && !run.reckoning ? titheFor(run, run.night) : 0 };
  if (bet?.state === 'won' || bet?.state === 'lost') reward.wager = { ...bet };
  return reward;
}

/** Collect the reward, pay any tithe, and move to the market (or end the run). */
export function collectReward(run: RunState): void {
  if (!run.reward) return;
  if (run.reward.lines.some((l) => l.label.startsWith('Ledger Tag'))) run.tags = run.tags.filter((t) => t !== 'interest');
  run.gold += run.reward.total;
  run.stats.goldEarned += run.reward.total;
  // Dawn after the Collector, even when Glim's Toss waived the tithe.
  if (run.hour === 2 && !run.reckoning) {
    if (run.gold < run.reward.tithe) {
      run.phase = 'gameover';
      run.gameOverReason = `You could not pay the Moon's tithe of $${run.reward.tithe}${run.toss?.calls[run.night] === 'tails' ? ", doubled by Glim's Toss" : ''}.`;
      run.stats.death = `You had $${run.gold} after the round's pay, $${run.reward.tithe - run.gold} short of the tithe. Each night's tithe grows, so keep some gold back in the Night Market.`;
      return;
    }
    run.gold -= run.reward.tithe;
    if (run.night >= NIGHTS && !run.endless) {
      run.reward = null;
      run.phase = 'victory';
      return;
    }
    nextNight(run);
  } else if (run.reckoning && run.hour === 2) {
    // The Moon's last round is paid.
    run.reward = null;
    run.phase = 'victory';
    return;
  } else {
    run.hour++;
  }
  openShop(run);
}

/** Everything woven in the rounds this run paid (the statement and the print at its end). */
export const debtWoven = (run: Pick<RunState, 'stats'>): number => (run.stats.hours ?? []).reduce((a, h) => a + (h.paid ? h.score : 0), 0);

/** Win the final Collector's night, then take the Moon's offer: three more rounds against the Moon herself. */
export function canReckon(run: RunState): boolean {
  return run.phase === 'victory' && !run.endless && !run.reckoning && !run.daily && !run.weekly && !run.challenge && !run.tutorial;
}

export function beginReckoning(run: RunState): boolean {
  if (!canReckon(run)) return false;
  run.reckoning = true;
  run.night = NIGHTS + 1;
  run.hour = 0;
  run.bossId = RECKONING_IDS[0];
  run.restLines = [];
  run.moonSays = undefined;
  openShop(run);
  return true;
}

function nextNight(run: RunState) {
  run.night++;
  // (a copy: a Hungry Ghost eats from the rack as it goes; an eaten trinket does nothing more)
  for (const t of [...run.trinkets]) {
    if (!run.trinkets.includes(t)) continue;
    const def = TRINKET_BY_ID[t.id];
    def.onNightEnd?.(run, t);
    if (def.resetEachNight) t.n = 0;
  }
  evolveAtDawn(run);
  for (let i = 0; i < run.mods.nightFortune; i++) gainFortune(run, { from: 'the Crystal Ball' });
  run.hour = 0;
  run.bossId = pickBoss(run);
}

/** What a reroll costs before any free ones or the per-reroll climb. */
export function baseReroll(run: RunState): number {
  return Math.max(1, (run.mods.rerollFlat || 2) - run.mods.rerollDiscount);
}

function openShop(run: RunState) {
  run.reward = null;
  if (run.reckoning) run.bossId = RECKONING_IDS[run.hour];
  run.freeRerolls = run.mods.freeRerolls;
  // Market Tags earned by skipping take effect now.
  run.marketTags = run.tags.filter((t) => TAG_BY_ID[t]?.market);
  run.tags = run.tags.filter((t) => !TAG_BY_ID[t]?.market);
  run.freeRerolls += 3 * run.marketTags.filter((t) => t === 'reroll').length;
  run.rerollCost = run.freeRerolls > 0 ? 0 : baseReroll(run);
  if (run.charterNight !== run.night) {
    run.charterNight = run.night;
    const pool = charterPool(run.charters).filter((c) => !challengeOf(run)?.noCharters?.includes(c.id) && offerable(run, c.id));
    run.charterOffer = pool.length ? pick(run.rng, pool).id : null;
  }
  run.eraserUsed = false;
  run.shop = rollShop(run);
  // Before the Collector, Glim may turn up with the Toss (its own seed stream, so the shop above is unchanged).
  rollToss(run);
  if (run.marketTags.includes('coupon')) {
    for (const it of run.shop.filter((s) => s.kind !== 'pack').slice(0, 2)) it.cost = 0;
  }
  for (const t of run.marketTags) if (t === 'spirit_pack') run.shop.push({ kind: 'pack', packKind: 'spirit', big: false, cost: 0, sold: false });
  run.pack = null;
  run.phase = 'shop';
}

/** After winning, keep going into ever-larger debts. */
export function continueEndless(run: RunState): void {
  if (run.phase !== 'victory') return;
  run.endless = true;
  nextNight(run);
  openShop(run);
}

// ---------------------------------------------------------------- market

const TRINKET_WEIGHT = { common: 60, uncommon: 30, rare: 10 };
const SPIRIT_WEIGHT = { common: 55, uncommon: 30, rare: 12, legendary: 4 };

function rollTrinketOffer(run: RunState, exclude: Set<string>): ShopItem | null {
  const pool = TRINKETS.filter((t) => !exclude.has(t.id) && offerable(run, t.id));
  if (!pool.length) return null;
  const def = weighted(run.rng, pool, (t) => TRINKET_WEIGHT[t.rarity]);
  exclude.add(def.id);
  const edition = rollEdition(run.rng, run.mods.editionBoost);
  const item: ShopItem = { kind: 'trinket', trinketId: def.id, edition, cost: price(run, def.cost + EDITIONS[edition].costAdd), sold: false };
  rollSticker(run, item);
  return item;
}

function rollSpiritOffer(run: RunState, exclude: Set<string>): ShopItem {
  const open = SPIRITS.filter((s) => offerable(run, s.id));
  const pool = open.filter((s) => !exclude.has(s.id) && (s.rarity !== 'legendary' || run.night >= 3));
  const def = weighted(run.rng, pool.length ? pool : open, (s) => SPIRIT_WEIGHT[s.rarity]);
  exclude.add(def.id);
  const edition = rollEdition(run.rng, run.mods.editionBoost);
  const tile = makeSpiritTile(run, def.id, edition);
  return { kind: 'spirit', tile, edition, cost: price(run, def.cost + EDITIONS[edition].costAdd + run.mods.spiritPriceAdd), sold: false };
}

function rollTileOffer(run: RunState): ShopItem {
  if (chance(run.rng, 0.1)) {
    return { kind: 'tile', tile: makeTile(run, 'omen', 0), cost: price(run, 6), sold: false };
  }
  const enhs: Enh[] = ['gilded', 'inked', 'ember', 'glass', 'lucky', 'iron', 'rooted'];
  let enh: Enh = chance(run.rng, 0.3) ? 'none' : enhs[int(run.rng, enhs.length)];
  if (run.challenge === 'glass_loom') enh = 'glass';
  const edition = rollEdition(run.rng, 1.5 * run.mods.editionBoost);
  const tile = makeTile(run, pick(run.rng, REAL_SUITS), 1 + int(run.rng, 9), enh, edition);
  return { kind: 'tile', tile, edition, cost: price(run, (enh === 'none' ? 2 : 3) + EDITIONS[edition].costAdd), sold: false };
}

/** The Night Market's shelf starts with this many slots; any slot can roll a trinket, Spirit Tile, tile or Constellation. */
export const BASE_SLOTS = 2;
const SLOT_WEIGHT = { trinket: 50, spirit: 20, tile: 20, star: 10 };
type SlotKind = keyof typeof SLOT_WEIGHT;

function rollStarOffer(run: RunState, seen: Set<string>): ShopItem {
  const pool = PATTERN_ORDER.filter((p) => !seen.has(p));
  const pattern = pick(run.rng, pool.length ? pool : PATTERN_ORDER);
  seen.add(pattern);
  return { kind: 'star', pattern, cost: price(run, 3), sold: false };
}

/** The mixed slots: each one rolls its own kind of good (weights in SLOT_WEIGHT, nudged by the run's mods). */
function rollSlots(run: RunState): ShopItem[] {
  const ownedTrinkets = new Set(run.trinkets.map((t) => t.id));
  const seenSpirits = new Set<string>();
  const seenStars = new Set<string>();
  const items: ShopItem[] = [];
  const m = run.mods;
  const w: Record<SlotKind, number> = {
    trinket: SLOT_WEIGHT.trinket + m.trinketWeight, spirit: SLOT_WEIGHT.spirit + m.spiritWeight,
    tile: SLOT_WEIGHT.tile + m.tileWeight, star: SLOT_WEIGHT.star + m.starWeight,
  };
  const kinds = (Object.keys(w) as SlotKind[]).filter((k) => w[k] > 0);
  for (let i = 0; i < BASE_SLOTS + m.marketSlots; i++) {
    // A kind with nothing left to offer (every trinket owned) drops out of this slot's roll.
    let left = kinds;
    for (;;) {
      if (!left.length) break;
      const kind = weighted(run.rng, left, (k) => w[k]);
      let it: ShopItem | null = null;
      if (kind === 'trinket') it = rollTrinketOffer(run, ownedTrinkets);
      else if (kind === 'spirit') it = rollSpiritOffer(run, seenSpirits);
      else if (kind === 'tile') it = rollTileOffer(run);
      else it = rollStarOffer(run, seenStars);
      if (it) { items.push(it); break; }
      left = left.filter((k) => k !== kind);
    }
  }
  return items;
}

export function rollShop(run: RunState): ShopItem[] {
  const items = rollSlots(run);
  for (let i = 0; i < PACK_STALLS + run.mods.packStalls; i++) items.push(rollPackOffer(run));
  return items;
}

/** Owned spirit with the same identity, used for merging duplicates. */
export function ownedTwin(run: RunState, spiritId: string): Tile | undefined {
  return spirits(run).find((t) => t.spirit!.id === spiritId);
}

export interface BuyCheck {
  ok: boolean;
  label: string;
}

/** What an item costs right now (Pack Mule discounts packs). */
export function itemCost(run: RunState, item: ShopItem): number {
  if (item.kind !== 'pack' || item.cost === 0) return item.cost;
  const off = run.mods.packDiscount + run.trinkets.reduce((a, t) => a + (TRINKET_BY_ID[t.id].packDiscount ?? 0), 0);
  return Math.max(1, item.cost - off);
}

export function checkBuy(run: RunState, idx: number): BuyCheck {
  const item = run.shop[idx];
  if (!item || item.sold) return { ok: false, label: item?.kind === 'pack' ? 'Opened' : 'Sold' };
  const cost = itemCost(run, item);
  let label = `${item.kind === 'pack' ? 'Open' : 'Buy'} $${cost}`;
  if (item.kind === 'pack' && run.pack) return { ok: false, label: 'Finish pack' };
  if (item.kind === 'trinket' && run.trinkets.length >= trinketSlots(run) && item.edition !== 'eclipse') return { ok: false, label: 'Rack full' };
  if (item.kind === 'spirit') {
    const twin = ownedTwin(run, item.tile!.spirit!.id);
    if (twin) {
      if (twin.spirit!.level >= MAX_SPIRIT_LEVEL) return { ok: false, label: 'Max level' };
      label = `Merge → Lv ${twin.spirit!.level + 1} · $${item.cost}`;
    } else if (spirits(run).length >= spiritSlots(run)) return { ok: false, label: 'Spirits full' };
  }
  if (run.gold < cost) return { ok: false, label };
  return { ok: true, label };
}

export function buy(run: RunState, idx: number): boolean {
  if (run.phase !== 'shop' || !checkBuy(run, idx).ok) return false;
  const item = run.shop[idx];
  if (item.kind === 'trinket') {
    const t = makeTrinket(run, item.trinketId!, item.edition ?? 'base');
    applySticker(t, item);
    run.trinkets.push(t);
  } else if (item.kind === 'tile') {
    run.bag.push(item.tile!);
  } else if (item.kind === 'spirit') {
    const twin = ownedTwin(run, item.tile!.spirit!.id);
    if (twin) {
      twin.spirit!.level++;
      if (twin.edition === 'base') twin.edition = item.tile!.edition;
    } else {
      run.bag.push(item.tile!);
    }
    run.stats.spiritsBought++;
  } else if (item.kind === 'star') {
    run.levels[item.pattern!] += 1 + run.mods.starLevels;
  } else if (item.kind === 'pack') {
    run.pack = openPack(run, item.packKind!, !!item.big);
  }
  run.gold -= itemCost(run, item);
  item.sold = true;
  return true;
}

/** Tiles left the bag for good: the Ash Urn counts them. */
function tilesGone(run: RunState, n: number): void {
  for (const t of run.trinkets) TRINKET_BY_ID[t.id].onTilesGone?.(run, t, n);
}

export function sellPrice(t: TrinketInst): number {
  const d = TRINKET_BY_ID[t.id];
  if (t.sticker === 'pawned' || t.sticker === 'borrowed') return 0;
  return Math.max(1, Math.floor((d.cost + EDITIONS[t.edition].costAdd) / 2)) + (d.sellBonus?.(t) ?? 0);
}

export function canSell(run: RunState, uid: number): boolean {
  const t = run.trinkets.find((x) => x.uid === uid);
  if (!t || t.sticker === 'bound') return false;
  // Selling an Eclipse trinket removes a slot; it must still fit the others.
  return t.edition !== 'eclipse' || run.trinkets.length - 1 <= trinketSlots(run) - 1;
}

export function sell(run: RunState, uid: number): boolean {
  const i = run.trinkets.findIndex((t) => t.uid === uid);
  if (i < 0 || run.phase !== 'shop' || !canSell(run, uid)) return false;
  run.gold += sellPrice(run.trinkets[i]);
  run.trinkets.splice(i, 1);
  for (const t of run.trinkets) TRINKET_BY_ID[t.id].onSell?.(run, t);
  return true;
}

export function sellSpirit(run: RunState, tileId: number): boolean {
  const i = run.bag.findIndex((t) => t.id === tileId && t.spirit);
  if (i < 0 || run.phase !== 'shop') return false;
  run.gold += spiritSellPrice(run.bag[i]);
  run.bag.splice(i, 1);
  return true;
}

export function upgradeSpirit(run: RunState, tileId: number): boolean {
  const t = run.bag.find((x) => x.id === tileId && x.spirit);
  if (!t || run.phase !== 'shop' || t.spirit!.level >= MAX_SPIRIT_LEVEL) return false;
  const cost = spiritUpgradeCost(t, run.mods.priceAdd);
  if (run.gold < cost) return false;
  run.gold -= cost;
  t.spirit!.level++;
  return true;
}

export function moveTrinket(run: RunState, uid: number, dir: -1 | 1): void {
  const i = run.trinkets.findIndex((t) => t.uid === uid);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= run.trinkets.length) return;
  [run.trinkets[i], run.trinkets[j]] = [run.trinkets[j], run.trinkets[i]];
}

export function reroll(run: RunState): boolean {
  if (run.gold < run.rerollCost || run.phase !== 'shop') return false;
  run.gold -= run.rerollCost;
  if (run.freeRerolls > 0) {
    run.freeRerolls--;
    run.rerollCost = run.freeRerolls > 0 ? 0 : baseReroll(run);
  } else if (!run.mods.rerollFlat) run.rerollCost++;
  const keep = run.shop.filter((s) => s.kind === 'pack');
  run.shop = [...rollSlots(run), ...keep];
  return true;
}

export const ERASER_COST = 3;

export function eraseTile(run: RunState, tileId: number): boolean {
  const cost = price(run, ERASER_COST);
  if (run.eraserUsed || run.gold < cost || run.phase !== 'shop' || run.bag.length <= 12) return false;
  const i = run.bag.findIndex((t) => t.id === tileId && !t.spirit);
  if (i < 0) return false;
  run.bag.splice(i, 1);
  run.gold -= cost;
  run.eraserUsed = true;
  tilesGone(run, 1);
  return true;
}

// ---------------------------------------------------------------- charters

export function charterCost(run: RunState): number {
  if (!run.charterOffer) return 0;
  return Math.max(0, price(run, CHARTER_BY_ID[run.charterOffer].cost) - (run.marketTags.includes('charter') ? 5 : 0));
}

export function checkCharter(run: RunState): BuyCheck {
  if (!run.charterOffer) return { ok: false, label: 'Signed' };
  const cost = charterCost(run);
  return { ok: run.gold >= cost, label: `Sign $${cost}` };
}

/** Buy this Night's Charter: its effect lasts for the rest of the run. */
export function buyCharter(run: RunState): boolean {
  if (run.phase !== 'shop' || !checkCharter(run).ok) return false;
  const def = CHARTER_BY_ID[run.charterOffer!];
  run.gold -= charterCost(run);
  def.apply(run.mods);
  run.charters.push(def.id);
  run.charterOffer = null;
  run.marketTags = run.marketTags.filter((t) => t !== 'charter');
  // Cheaper rerolls apply at once if no reroll has been paid for yet.
  if (def.id === 'haggler' && run.rerollCost > 0 && !run.mods.rerollFlat) run.rerollCost = Math.max(1, run.rerollCost - 1);
  return true;
}

export function leaveShop(run: RunState): void {
  if (run.phase !== 'shop') return;
  run.marketTags = [];
  run.pack = null;
  startHour(run);
}

// ---------------------------------------------------------------- booster packs

export const PACK_STALLS = 2;
export const PACKS: Record<PackKind, { name: string; glyph: string; cost: number; options: number; desc: string }> = {
  fortune: { name: 'Fortune Pack', glyph: '❦', cost: 4, options: 3, desc: 'Choose a Fortune. Use it on tiles from your bag, or keep it.' },
  tile: { name: 'Tile Pack', glyph: '▦', cost: 4, options: 4, desc: 'Choose a tile to add to your bag. Often enhanced or sealed.' },
  star: { name: 'Star Pack', glyph: '✵', cost: 4, options: 3, desc: 'Choose a pattern to level up.' },
  spirit: { name: 'Spirit Pack', glyph: '✺', cost: 5, options: 2, desc: 'Choose a Spirit Tile.' },
};

/** How many cards a pack shows and how many of them you keep. */
export function packShape(kind: PackKind, big = false): { options: number; picks: number } {
  return { options: PACKS[kind].options + (big ? 2 : 0), picks: big && kind !== 'spirit' ? 2 : 1 };
}
const PACK_WEIGHT: Record<PackKind, number> = { fortune: 40, tile: 25, star: 20, spirit: 15 };
/** How many bag tiles a Fortune Pack deals for targeting. */
export const PACK_DEAL = 5;

function rollPackOffer(run: RunState): ShopItem {
  const banned = challengeOf(run)?.noPacks ?? [];
  const kind = weighted(run.rng, (Object.keys(PACKS) as PackKind[]).filter((k) => !banned.includes(k)), (k) => PACK_WEIGHT[k]);
  const big = chance(run.rng, 0.25);
  return { kind: 'pack', packKind: kind, big, cost: price(run, PACKS[kind].cost + (big ? 2 : 0)), sold: false };
}

function packTile(run: RunState): Tile {
  const enhs: Enh[] = ['gilded', 'inked', 'ember', 'glass', 'lucky', 'iron', 'rooted'];
  const enh: Enh = run.challenge === 'glass_loom' ? 'glass' : chance(run.rng, 0.4) ? 'none' : enhs[int(run.rng, enhs.length)];
  const t = makeTile(run, pick(run.rng, REAL_SUITS), 1 + int(run.rng, 9), enh, rollEdition(run.rng, run.mods.editionBoost));
  if (chance(run.rng, 0.3)) t.seal = pick(run.rng, SEAL_IDS) as Seal;
  return t;
}

export function packName(kind: PackKind, big: boolean): string {
  return (big ? 'Big ' : '') + PACKS[kind].name;
}

function openPack(run: RunState, kind: PackKind, big: boolean): RunState['pack'] {
  const { options: n, picks } = packShape(kind, big);
  const options: PackOption[] = [];
  if (kind === 'fortune') {
    const pool = FORTUNES.filter((f) => !challengeOf(run)?.noFortunes?.includes(f.id) && offerable(run, f.id));
    for (let i = 0; i < n && pool.length; i++) options.push({ kind, fortuneId: pool.splice(int(run.rng, pool.length), 1)[0].id });
  } else if (kind === 'tile') {
    for (let i = 0; i < n; i++) options.push({ kind, tile: packTile(run) });
  } else if (kind === 'star') {
    const ps = shuffle(run.rng, [...PATTERN_ORDER]);
    for (let i = 0; i < Math.min(n, ps.length); i++) options.push({ kind, pattern: ps[i] });
  } else {
    const seen = new Set<string>();
    for (let i = 0; i < n; i++) options.push({ kind, tile: rollSpiritOffer(run, seen).tile });
  }
  const dealt = kind === 'fortune' ? shuffle(run.rng, run.bag.filter((t) => !t.spirit)).slice(0, PACK_DEAL) : [];
  return { kind, name: packName(kind, big), options, picks, taken: [], dealt };
}

export interface PickCheck {
  ok: boolean;
  label: string;
}

/** Can option `i` of the open pack be taken right now? */
export function checkPick(run: RunState, i: number, keep = false, tileIds: number[] = []): PickCheck {
  const p = run.pack;
  const o = p?.options[i];
  if (!p || !o || p.taken.includes(i)) return { ok: false, label: 'Taken' };
  if (o.kind === 'fortune') {
    const f = FORTUNE_BY_ID[o.fortuneId!];
    if (keep) return run.fortunes.length >= fortuneSlots(run) ? { ok: false, label: 'No room' } : { ok: true, label: 'Keep' };
    if (f.playOnly) return { ok: false, label: 'Keep for play' };
    if (f.target && !canTarget(f, tileIds.length)) return { ok: false, label: `Select ${f.target.min === f.target.max ? f.target.min : `${f.target.min}–${f.target.max}`}` };
    return { ok: true, label: 'Use' };
  }
  if (o.kind === 'spirit') {
    const twin = ownedTwin(run, o.tile!.spirit!.id);
    if (twin) return twin.spirit!.level >= MAX_SPIRIT_LEVEL ? { ok: false, label: 'Max level' } : { ok: true, label: `Merge → Lv ${twin.spirit!.level + 1}` };
    if (spirits(run).length >= spiritSlots(run)) return { ok: false, label: 'Spirits full' };
  }
  return { ok: true, label: 'Take' };
}

/** Take option `i` of the open pack. Fortunes are used on `tileIds` (dealt tiles), or kept. */
export function pickPack(run: RunState, i: number, keep = false, tileIds: number[] = []): string | false {
  const p = run.pack;
  if (run.phase !== 'shop' || !p || !checkPick(run, i, keep, tileIds).ok) return false;
  const o = p.options[i];
  let msg = '';
  if (o.kind === 'fortune') {
    if (keep) {
      run.fortunes.push(o.fortuneId!);
      msg = `${FORTUNE_BY_ID[o.fortuneId!].name} kept`;
    } else {
      const tiles = tileIds.map((id) => p.dealt.find((t) => t.id === id)).filter((t): t is Tile => !!t);
      const r = applyFortune(run, o.fortuneId!, tiles);
      if (r === false) return false;
      msg = r;
    }
  } else if (o.kind === 'tile') {
    run.bag.push(o.tile!);
    msg = 'Tile added to your bag';
  } else if (o.kind === 'star') {
    run.levels[o.pattern!] += 1 + run.mods.starLevels;
    msg = `${o.pattern} levelled up`;
  } else {
    const twin = ownedTwin(run, o.tile!.spirit!.id);
    if (twin) {
      twin.spirit!.level++;
      if (twin.edition === 'base') twin.edition = o.tile!.edition;
    } else run.bag.push(o.tile!);
    run.stats.spiritsBought++;
    msg = `${SPIRIT_BY_ID[o.tile!.spirit!.id].name} joins you`;
  }
  p.taken.push(i);
  if (p.taken.length >= p.picks) run.pack = null;
  return msg;
}

export function closePack(run: RunState): void {
  run.pack = null;
}

// ---------------------------------------------------------------- fortunes

/** Shared by held fortunes and pack fortunes: apply, count, and fire Fortune hooks. */
function applyFortune(run: RunState, id: string, tiles: Tile[]): string | false {
  const f = FORTUNE_BY_ID[id];
  if (!f || !canTarget(f, tiles.length)) return false;
  const bagBefore = run.bag.length;
  const msg = f.use(run, f.target ? tiles : []);
  if (msg === false) return false;
  if (run.bag.length < bagBefore) tilesGone(run, bagBefore - run.bag.length);
  run.stats.fortunesUsed++;
  let extra = 0;
  for (const t of run.trinkets) extra += TRINKET_BY_ID[t.id].onFortune?.(run, t) ?? 0;
  if (extra) { run.gold += extra; run.stats.goldEarned += extra; }
  for (const t of spirits(run)) {
    const m = SPIRIT_BY_ID[t.spirit!.id].onFortune?.(run, t);
    if (m) run.log.push(m);
  }
  return msg;
}

export interface FortuneCheck {
  ok: boolean;
  label: string;
}

/** Can held fortune `idx` be used on `tileIds` right now? */
export function checkFortune(run: RunState, idx: number, tileIds: number[]): FortuneCheck {
  const f = FORTUNE_BY_ID[run.fortunes[idx]];
  if (!f) return { ok: false, label: '' };
  if (run.phase !== 'play' && run.phase !== 'shop') return { ok: false, label: 'Not now' };
  if (wagerOnOffer(run)) return { ok: false, label: 'Answer Glim first' };
  if (f.playOnly && run.phase !== 'play') return { ok: false, label: 'Use while playing' };
  const why = run.phase === 'play' && f.blocked?.(run);
  if (why) return { ok: false, label: why };
  if (f.target) {
    if (run.phase === 'shop' && !run.pack?.dealt.length) return { ok: false, label: 'Use while playing' };
    if (!canTarget(f, tileIds.length)) return { ok: false, label: `Select ${f.target.min === f.target.max ? f.target.min : `${f.target.min}–${f.target.max}`} tile${f.target.max > 1 ? 's' : ''}` };
    const pool = fortuneTargets(run);
    const hit = tileIds.map((id) => pool.find((t) => t.id === id)).filter((t): t is Tile => !!t);
    const m = f.makes;
    if (m) {
      // Brushes and Dyes skip Spirit and Omen tiles; a Stamp marks the first tile only.
      const eff = 'seal' in m ? hit.slice(0, 1) : hit.filter((t) => !t.spirit && t.suit !== 'omen');
      // A tile whose suit is hidden: "Already a Moon" or "Replace Iron" would say what it is, so the button cannot tell.
      if (run.phase === 'play' && eff.some((t) => suitHidden(run, t))) return { ok: true, label: 'Use unseen' };
      if (eff.length) {
        const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
        if ('enh' in m) {
          if (eff.every((t) => t.enh === m.enh)) return { ok: false, label: `Already ${cap(m.enh)}` };
          const lost = eff.find((t) => t.enh !== 'none' && t.enh !== m.enh);
          if (lost) return { ok: true, label: `Replace ${cap(lost.enh)}` };
        } else if ('suit' in m) {
          if (eff.every((t) => t.suit === m.suit)) return { ok: false, label: `Already a ${cap(m.suit)}` };
        } else {
          if (eff.every((t) => t.seal === m.seal)) return { ok: false, label: `Already has a ${SEALS[m.seal].name}` };
          if (eff.some((t) => t.seal && t.seal !== m.seal)) return { ok: true, label: 'Replace seal' };
        }
      }
    }
  }
  return { ok: true, label: 'Use' };
}

/** Tiles a held fortune may target: your hand while playing, or a Fortune Pack's dealt tiles. */
export function fortuneTargets(run: RunState): Tile[] {
  return run.phase === 'play' ? run.hand : run.pack?.dealt ?? [];
}

export function useFortune(run: RunState, idx: number, tileIds: number[] = []): string | false {
  if (!checkFortune(run, idx, tileIds).ok) return false;
  const pool = fortuneTargets(run);
  const tiles = tileIds.map((id) => pool.find((t) => t.id === id)).filter((t): t is Tile => !!t);
  const id = run.fortunes[idx];
  // Free the slot first so creation fortunes (Tea Leaves) have room.
  run.fortunes.splice(idx, 1);
  const msg = applyFortune(run, id, tiles);
  if (msg === false) {
    run.fortunes.splice(idx, 0, id);
    return false;
  }
  // Pinch of Ash can remove hand tiles: refill.
  if (run.phase === 'play') { run.roundFresh = false; drawUp(run); }
  return msg;
}

export const FORTUNE_SELL = 1;
export function sellFortune(run: RunState, idx: number): boolean {
  if (idx < 0 || idx >= run.fortunes.length || run.phase === 'gameover' || run.phase === 'victory') return false;
  run.fortunes.splice(idx, 1);
  run.gold += FORTUNE_SELL;
  return true;
}

export { fortuneSlots };

export { spiritSellPrice, spiritUpgradeCost };

const n0 = (n: number) => Math.round(n).toLocaleString('en-US');
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
function listAnd(xs: string[]): string {
  return xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
}

/** A plain-words account of why the hour was lost: how short, and what the Collector took away. */
export function deathCause(run: RunState): string {
  const short = run.target - run.score;
  const h = run.stats.hours[run.stats.hours.length - 1];
  const best = h ? Math.max(0, ...h.tallies) : 0;
  const parts = [`You paid ${n0(run.score)} of ${n0(run.target)}, short by ${n0(short)} (${Math.round((short / run.target) * 100)}%).`];
  if (h?.tallies.length) parts.push(`Your best Tally this round scored ${n0(best)} across ${plural(h.tallies.length, 'Tally', 'Tallies')}.`);
  const boss = activeBoss(run);
  if (!boss) return parts.join(' ');
  const bag = run.bag;
  let why = '';
  switch (boss.id) {
    case 'tax_man': why = 'The Tax Man barred a cell every Tally, starting with the center, which sits on 4 of the 8 lines.'; break;
    case 'corners': why = 'The Warden barred a corner, so 3 of your 8 lines could never score.'; break;
    case 'weaver': why = 'The Weaver shut both diagonals: 2 of your 8 lines.'; break;
    case 'crooked': why = 'The Crooked Mirror shut all 3 rows.'; break;
    case 'gate': why = 'The Gatekeeper shut all 3 columns.'; break;
    case 'fog': why = 'The Fog hid the suits in your hand, so suit patterns were guesswork.'; break;
    case 'ox': why = `The Ox took a Tally: you had ${h?.tallies.length ?? 0} instead of ${(h?.tallies.length ?? 0) + 1}.`; break;
    case 'glutton': why = `The Glutton cut your hand to ${handSize(run)} tiles.`; break;
    case 'ash': why = 'The Ash Widow took all your Burns, so you could not dig for better tiles.'; break;
    case 'toll_keeper': why = `The Toll Keeper's toll rose every Tally ($2, $3, $4...), and a Tally you could not pay scored half.`; break;
    case 'thief': why = run.trinkets.length ? 'The Thief silenced one of your trinkets every Tally.' : 'The Thief came for trinkets you did not have: the score was simply short.'; break;
    case 'hollow_monk': {
      const n = spirits(run).length;
      why = n ? `The Hollow Monk silenced your ${plural(n, 'Spirit Tile')}.` : 'The Hollow Monk had no spirits to silence: the score was simply short.';
      break;
    }
    case 'ink_thief': {
      const counts = new Map<string, number>();
      const add = (k: string) => counts.set(k, (counts.get(k) ?? 0) + 1);
      for (const t of bag) {
        if (t.enh !== 'none') add(t.enh[0].toUpperCase() + t.enh.slice(1));
        if (t.edition !== 'base') add(EDITIONS[t.edition].name);
        if (t.seal) add(SEALS[t.seal].name);
      }
      const xs = [...counts].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${k}`);
      why = xs.length ? `The Ink Thief silenced your ${listAnd(xs)} tiles.` : 'The Ink Thief found no enhanced tiles to silence: the score was simply short.';
      break;
    }
    case 'sleeper': {
      const lv = PATTERN_ORDER.filter((p) => run.levels[p] > 1).sort((a, b) => run.levels[b] - run.levels[a]).map((p) => `${PATTERNS[p].name} Lv ${run.levels[p]}`);
      why = lv.length ? `The Sleeper scored every pattern at level 1, undoing your ${listAnd(lv.slice(0, 3))}.` : 'The Sleeper scored every pattern at level 1.';
      break;
    }
    case 'moon_herself': why = 'The Moon Herself rested every line that scored, so each Tally had to find new lines.'; break;
    case 'eclipse': why = 'The Eclipse barred the center cell and hid the suits in your hand.'; break;
    case 'blood_moon': why = `The Blood Moon scored every pattern at level 1${run.trinkets.length ? ' and silenced one of your trinkets every Tally' : ''}.`; break;
    default: why = `${boss.name}: ${boss.desc}`;
  }
  parts.push(why);
  return parts.join(' ');
}
