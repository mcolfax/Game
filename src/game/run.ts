import type { PatternId, Reward, RunState, ShopItem, Tile, TrinketDef, TrinketInst, BossDef, Enh } from './types';
import type { ScoreResult } from './scoring';
import { makeRng, seedFromString, shuffle, pick, int, chance, weighted } from './rng';
import { PATTERN_ORDER, REAL_SUITS } from './patterns';
import { TRINKETS, TRINKET_BY_ID } from './trinkets';
import { BOSSES, BOSS_BY_ID } from './bosses';

export const NIGHTS = 8;
export const HOUR_NAMES = ['Dusk', 'Midnight', 'The Collector'];
export const TARGET_BASE = [1200, 2800, 5500, 10000, 18000, 32000, 55000, 90000];
export const HOUR_MULT = [1, 1.5, 2.25];
export const TITHES = [4, 6, 8, 11, 14, 17, 21, 25];
export const HOUR_PAY = [3, 4, 6];
export const BASE_HAND = 5;
export const BASE_TALLIES = 3;
export const BASE_BURNS = 2;

export function newRun(seedText: string): RunState {
  const run: RunState = {
    seedText,
    rng: makeRng(seedFromString(seedText)),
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
    gold: 4,
    trinkets: [],
    maxTrinkets: 5,
    levels: Object.fromEntries(PATTERN_ORDER.map((p) => [p, 1])) as Record<PatternId, number>,
    bossId: '',
    nextId: 1,
    shop: [],
    rerollCost: 2,
    eraserUsed: false,
    reward: null,
    gameOverReason: '',
    stats: { bestTally: 0, tallies: 0, bestLines: 0 },
  };
  for (const suit of REAL_SUITS) for (let r = 1; r <= 9; r++) run.bag.push(makeTile(run, suit, r, 'none'));
  run.bossId = pick(run.rng, BOSSES).id;
  startHour(run);
  return run;
}

export function makeTile(run: RunState, suit: Tile['suit'], rank: number, enh: Enh): Tile {
  return { id: run.nextId++, suit, rank, enh };
}

export function activeBoss(run: RunState): BossDef | null {
  return run.hour === 2 ? BOSS_BY_ID[run.bossId] : null;
}

export function activeTrinkets(run: RunState): TrinketInst[] {
  const boss = activeBoss(run);
  return boss?.disableFirstTrinket ? run.trinkets.slice(1) : run.trinkets;
}

function modSum(run: RunState, key: keyof NonNullable<TrinketDef['mods']>): number {
  return activeTrinkets(run).reduce((a, t) => a + (TRINKET_BY_ID[t.id].mods?.[key] ?? 0), 0);
}

export function handSize(run: RunState): number {
  return Math.max(1, BASE_HAND + modSum(run, 'handSize') + (activeBoss(run)?.handSizeMod ?? 0));
}

export function targetFor(night: number, hour: number): number {
  return Math.round((TARGET_BASE[night - 1] * HOUR_MULT[hour]) / 50) * 50;
}

export function titheFor(night: number): number {
  return TITHES[night - 1];
}

export function isSealed(run: RunState, cell: number): boolean {
  return !!activeBoss(run)?.sealedCells?.includes(cell);
}

export function startHour(run: RunState): void {
  const boss = activeBoss(run);
  run.phase = 'play';
  run.score = 0;
  run.target = targetFor(run.night, run.hour);
  run.talliesLeft = Math.max(1, BASE_TALLIES + modSum(run, 'tallies') + (boss?.talliesMod ?? 0));
  run.burnsLeft = Math.max(0, BASE_BURNS + modSum(run, 'burns') + (boss?.burnsMod ?? 0));
  run.grid = Array(9).fill(null);
  run.hand = [];
  run.discard = [];
  run.drawPile = shuffle(run.rng, [...run.bag]);
  run.reward = null;
  drawUp(run);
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

export function canPlace(run: RunState, handIdx: number, cell: number): boolean {
  return run.phase === 'play' && handIdx >= 0 && handIdx < run.hand.length && run.grid[cell] === null && !isSealed(run, cell);
}

export function place(run: RunState, handIdx: number, cell: number): boolean {
  if (!canPlace(run, handIdx, cell)) return false;
  const [tile] = run.hand.splice(handIdx, 1);
  run.grid[cell] = tile;
  drawUp(run);
  return true;
}

export function burn(run: RunState, handIdxs: number[]): boolean {
  if (run.phase !== 'play' || run.burnsLeft <= 0 || handIdxs.length === 0) return false;
  const set = new Set(handIdxs);
  const burned = run.hand.filter((_, i) => set.has(i));
  run.hand = run.hand.filter((_, i) => !set.has(i));
  run.discard.push(...burned);
  run.burnsLeft--;
  drawUp(run);
  return true;
}

export function gridFull(run: RunState): boolean {
  return openCells(run).length === 0;
}

/** Apply a computed tally to the run and advance phase. */
export function applyTally(run: RunState, res: ScoreResult): void {
  run.score += res.total;
  run.gold += res.gold;
  run.talliesLeft--;
  run.stats.tallies++;
  run.stats.bestTally = Math.max(run.stats.bestTally, res.total);
  run.stats.bestLines = Math.max(run.stats.bestLines, res.lines.length);
  const broken = new Set(res.shattered);
  for (const t of run.grid) if (t && !broken.has(t.id)) run.discard.push(t);
  run.bag = run.bag.filter((t) => !broken.has(t.id));
  run.grid = Array(9).fill(null);
  drawUp(run);

  if (run.score >= run.target) {
    run.reward = computeReward(run);
    run.phase = 'reward';
  } else if (run.talliesLeft <= 0) {
    run.phase = 'gameover';
    run.gameOverReason = run.hour === 2 ? 'The Collector left unpaid. The Moon remembers.' : `${HOUR_NAMES[run.hour]} passed and your ledger came up short.`;
  }
}

export function computeReward(run: RunState): Reward {
  const lines = [{ label: `${HOUR_NAMES[run.hour]} cleared`, amount: HOUR_PAY[run.hour] }];
  if (run.talliesLeft > 0) lines.push({ label: `Unused Tallies ×${run.talliesLeft}`, amount: run.talliesLeft });
  const interest = Math.min(5, Math.floor(run.gold / 5));
  if (interest > 0) lines.push({ label: 'Interest ($1 per $5, max 5)', amount: interest });
  for (const t of run.trinkets) {
    const def = TRINKET_BY_ID[t.id];
    const g = def.onRoundEnd?.(run, t) ?? 0;
    if (g) lines.push({ label: def.name, amount: g });
  }
  const total = lines.reduce((a, l) => a + l.amount, 0);
  return { lines, total, tithe: run.hour === 2 ? titheFor(run.night) : 0 };
}

/** Collect the reward, pay any tithe, and move to the market (or end the run). */
export function collectReward(run: RunState): void {
  if (!run.reward) return;
  run.gold += run.reward.total;
  if (run.reward.tithe > 0) {
    if (run.gold < run.reward.tithe) {
      run.phase = 'gameover';
      run.gameOverReason = `You could not pay the Moon's tithe of $${run.reward.tithe}.`;
      return;
    }
    run.gold -= run.reward.tithe;
    if (run.night >= NIGHTS) {
      run.phase = 'victory';
      return;
    }
    run.night++;
    run.hour = 0;
    run.bossId = pick(run.rng, BOSSES).id;
  } else {
    run.hour++;
  }
  run.reward = null;
  run.rerollCost = 2;
  run.eraserUsed = false;
  run.shop = rollShop(run);
  run.phase = 'shop';
}

const RARITY_WEIGHT = { common: 60, uncommon: 30, rare: 10 };

function rollTrinketOffer(run: RunState, exclude: Set<string>): ShopItem | null {
  const pool = TRINKETS.filter((t) => !exclude.has(t.id));
  if (!pool.length) return null;
  const def = weighted(run.rng, pool, (t) => RARITY_WEIGHT[t.rarity]);
  exclude.add(def.id);
  return { kind: 'trinket', trinketId: def.id, cost: def.cost, sold: false };
}

function rollTileOffer(run: RunState): ShopItem {
  if (chance(run.rng, 0.1)) {
    return { kind: 'tile', tile: makeTile(run, 'omen', 0, 'none'), cost: 6, sold: false };
  }
  const enhs: Enh[] = ['none', 'gilded', 'inked', 'ember', 'glass'];
  const enh = chance(run.rng, 0.35) ? 'none' : enhs[1 + int(run.rng, 4)];
  const tile = makeTile(run, pick(run.rng, REAL_SUITS), 1 + int(run.rng, 9), enh);
  return { kind: 'tile', tile, cost: enh === 'none' ? 2 : 3, sold: false };
}

export function rollShop(run: RunState): ShopItem[] {
  const exclude = new Set(run.trinkets.map((t) => t.id));
  const items: ShopItem[] = [];
  for (let i = 0; i < 2; i++) {
    const o = rollTrinketOffer(run, exclude);
    if (o) items.push(o);
  }
  items.push(rollTileOffer(run), rollTileOffer(run));
  const stars = shuffle(run.rng, [...PATTERN_ORDER]).slice(0, 2);
  for (const p of stars) items.push({ kind: 'star', pattern: p, cost: 3, sold: false });
  return items;
}

export function buy(run: RunState, idx: number): boolean {
  const item = run.shop[idx];
  if (!item || item.sold || run.gold < item.cost || run.phase !== 'shop') return false;
  if (item.kind === 'trinket') {
    if (run.trinkets.length >= run.maxTrinkets) return false;
    run.trinkets.push({ uid: run.nextId++, id: item.trinketId!, n: 0 });
  } else if (item.kind === 'tile') {
    run.bag.push(item.tile!);
  } else if (item.kind === 'star') {
    run.levels[item.pattern!]++;
  }
  run.gold -= item.cost;
  item.sold = true;
  return true;
}

export function sellPrice(t: TrinketInst): number {
  return Math.max(1, Math.floor(TRINKET_BY_ID[t.id].cost / 2));
}

export function sell(run: RunState, uid: number): boolean {
  const i = run.trinkets.findIndex((t) => t.uid === uid);
  if (i < 0 || run.phase !== 'shop') return false;
  run.gold += sellPrice(run.trinkets[i]);
  run.trinkets.splice(i, 1);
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
  run.rerollCost++;
  const keep = run.shop.filter((s) => s.kind === 'star');
  const exclude = new Set(run.trinkets.map((t) => t.id));
  const fresh: ShopItem[] = [];
  for (let i = 0; i < 2; i++) {
    const o = rollTrinketOffer(run, exclude);
    if (o) fresh.push(o);
  }
  fresh.push(rollTileOffer(run), rollTileOffer(run));
  run.shop = [...fresh, ...keep];
  return true;
}

export const ERASER_COST = 3;

export function eraseTile(run: RunState, tileId: number): boolean {
  if (run.eraserUsed || run.gold < ERASER_COST || run.phase !== 'shop' || run.bag.length <= 12) return false;
  const i = run.bag.findIndex((t) => t.id === tileId);
  if (i < 0) return false;
  run.bag.splice(i, 1);
  run.gold -= ERASER_COST;
  run.eraserUsed = true;
  return true;
}

export function leaveShop(run: RunState): void {
  if (run.phase !== 'shop') return;
  startHour(run);
}
