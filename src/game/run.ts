import type { Edition, Enh, PatternId, Reward, RunState, ShopItem, Suit, Tile, TrinketDef, TrinketInst, BossDef } from './types';
import type { ScoreResult } from './scoring';
import { makeRng, seedFromString, shuffle, pick, int, chance, weighted } from './rng';
import { PATTERN_ORDER, REAL_SUITS } from './patterns';
import { TRINKETS, TRINKET_BY_ID } from './trinkets';
import { BOSSES, BOSS_BY_ID } from './bosses';
import { SPIRITS, SPIRIT_BY_ID, spiritSellPrice, spiritUpgradeCost } from './spirits';
import { EDITIONS, rollEdition } from './editions';
import { DEBTS, SATCHEL_BY_ID, baseMods } from './satchels';

export const RUN_VERSION = 2;
export const NIGHTS = 8;
export const HOUR_NAMES = ['Dusk', 'Midnight', 'The Collector'];
// Tuned with `npm run balance` (see docs/balance-report.md).
export const TARGET_BASE = [2000, 5000, 10000, 16000, 26000, 42000, 66000, 110000];
export const HOUR_MULT = [1, 1.4, 2];
export const TITHES = [4, 6, 8, 11, 14, 17, 21, 25];
export const HOUR_PAY = [3, 4, 6];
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
}

export function newRun(opts: NewRunOptions | string): RunState {
  const o: NewRunOptions = typeof opts === 'string' ? { seedText: opts } : opts;
  const satchel = SATCHEL_BY_ID[o.satchelId ?? 'plain'] ?? SATCHEL_BY_ID.plain;
  const debt = Math.max(1, Math.min(DEBTS.length, o.debt ?? 1));
  const mods = baseMods();
  Object.assign(mods, satchel.mods ?? {});
  for (const d of DEBTS) if (d.level <= debt) d.apply(mods);

  const run: RunState = {
    version: RUN_VERSION,
    seedText: o.seedText,
    rng: makeRng(seedFromString(o.seedText)),
    satchelId: satchel.id,
    debt,
    endless: false,
    mods,
    locked: [...(o.locked ?? [])],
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
    gold: satchel.gold ?? 4,
    trinkets: [],
    levels: Object.fromEntries(PATTERN_ORDER.map((p) => [p, 1])) as Record<PatternId, number>,
    bossId: '',
    nextId: 1,
    shop: [],
    rerollCost: mods.rerollFlat || 2,
    eraserUsed: false,
    reward: null,
    gameOverReason: '',
    log: [],
    stats: { bestTally: 0, tallies: 0, bestLines: 0, goldEarned: 0, spiritsBought: 0 },
  };
  for (const [suit, rank] of satchel.tiles) run.bag.push(makeTile(run, suit, rank, suit === 'omen' ? 'none' : satchel.enh ?? 'none'));
  for (const id of satchel.trinkets ?? []) run.trinkets.push(makeTrinket(run, id));
  if (satchel.spirit) {
    const pool = SPIRITS.filter((s) => s.rarity === satchel.spirit!.rarity && !run.locked.includes(s.id));
    run.bag.push(makeSpiritTile(run, pick(run.rng, pool).id, satchel.spirit.edition ?? 'base'));
  }
  run.bossId = pick(run.rng, BOSSES).id;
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
  return run.hour === 2 ? BOSS_BY_ID[run.bossId] : null;
}

export function activeTrinkets(run: RunState): TrinketInst[] {
  const boss = activeBoss(run);
  return boss?.disableFirstTrinket ? run.trinkets.slice(1) : run.trinkets;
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

function modSum(run: RunState, key: keyof NonNullable<TrinketDef['mods']>): number {
  return activeTrinkets(run).reduce((a, t) => a + (TRINKET_BY_ID[t.id].mods?.[key] ?? 0), 0);
}

export function handSize(run: RunState): number {
  return Math.max(1, BASE_HAND + run.mods.handSize + modSum(run, 'handSize') + (activeBoss(run)?.handSizeMod ?? 0)) + run.bonusHand;
}

function targetBase(night: number): number {
  if (night <= NIGHTS) return TARGET_BASE[night - 1];
  return TARGET_BASE[NIGHTS - 1] * Math.pow(1.8, night - NIGHTS);
}

export function targetFor(run: RunState, night: number, hour: number): number {
  const boss = hour === 2 && night === run.night ? BOSS_BY_ID[run.bossId] : undefined;
  const m = run.mods.targetMult * (hour === 2 ? run.mods.bossTargetMult * (boss?.targetMult ?? 1) : 1);
  const raw = targetBase(night) * HOUR_MULT[hour] * m;
  const step = raw > 1e6 ? 1000 : 50;
  return Math.round(raw / step) * step;
}

export function titheFor(run: RunState, night: number): number {
  const base = night <= NIGHTS ? TITHES[night - 1] : TITHES[NIGHTS - 1] + 5 * (night - NIGHTS);
  return Math.round(base * run.mods.titheMult) + run.mods.titheAdd;
}

export function price(run: RunState, base: number): number {
  return base + run.mods.priceAdd;
}

export function isSealed(run: RunState, cell: number): boolean {
  const boss = activeBoss(run);
  return !!(boss?.sealedCells?.includes(cell) || boss?.sealedFor?.(run).includes(cell));
}

export function startHour(run: RunState): void {
  const boss = activeBoss(run);
  run.phase = 'play';
  run.score = 0;
  run.bonusHand = 0;
  run.target = targetFor(run, run.night, run.hour);
  run.talliesLeft = Math.max(1, BASE_TALLIES + run.mods.tallies + modSum(run, 'tallies') + (boss?.talliesMod ?? 0));
  run.burnsLeft = Math.max(0, BASE_BURNS + run.mods.burns + modSum(run, 'burns') + (boss?.burnsMod ?? 0));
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
  if (tile.spirit) {
    const msg = SPIRIT_BY_ID[tile.spirit.id].onPlace?.(run, tile, cell);
    if (msg) run.log.push(msg);
  }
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
  run.stats.goldEarned += res.gold;
  run.talliesLeft--;
  run.stats.tallies++;
  run.stats.bestTally = Math.max(run.stats.bestTally, res.total);
  run.stats.bestLines = Math.max(run.stats.bestLines, res.lines.length);
  const broken = new Set(res.shattered);
  for (const t of run.grid) if (t && !broken.has(t.id)) run.discard.push(t);
  run.bag = run.bag.filter((t) => !broken.has(t.id));
  run.grid = Array(9).fill(null);
  run.bonusHand = 0;
  // A temporary hand bonus has ended: extra tiles go back to the discard pile.
  while (run.hand.length > handSize(run)) run.discard.push(run.hand.pop()!);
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
  const cap = run.mods.interestCap;
  const interest = Math.min(cap, Math.floor(run.gold / 5));
  if (interest > 0) lines.push({ label: `Interest ($1 per $5, max ${cap})`, amount: interest });
  for (const t of run.trinkets) {
    const def = TRINKET_BY_ID[t.id];
    const g = def.onRoundEnd?.(run, t) ?? 0;
    if (g) lines.push({ label: def.name, amount: g });
  }
  for (const t of spirits(run)) {
    const def = SPIRIT_BY_ID[t.spirit!.id];
    const g = def.onHourEnd?.(run, t) ?? 0;
    if (g) lines.push({ label: def.name, amount: g });
  }
  const total = lines.reduce((a, l) => a + l.amount, 0);
  return { lines, total, tithe: run.hour === 2 ? titheFor(run, run.night) : 0 };
}

/** Collect the reward, pay any tithe, and move to the market (or end the run). */
export function collectReward(run: RunState): void {
  if (!run.reward) return;
  run.gold += run.reward.total;
  run.stats.goldEarned += run.reward.total;
  if (run.reward.tithe > 0) {
    if (run.gold < run.reward.tithe) {
      run.phase = 'gameover';
      run.gameOverReason = `You could not pay the Moon's tithe of $${run.reward.tithe}.`;
      return;
    }
    run.gold -= run.reward.tithe;
    if (run.night >= NIGHTS && !run.endless) {
      run.reward = null;
      run.phase = 'victory';
      return;
    }
    nextNight(run);
  } else {
    run.hour++;
  }
  openShop(run);
}

function nextNight(run: RunState) {
  run.night++;
  for (const t of run.trinkets) if (TRINKET_BY_ID[t.id].resetEachNight) t.n = 0;
  run.hour = 0;
  run.bossId = pick(run.rng, BOSSES).id;
}

function openShop(run: RunState) {
  run.reward = null;
  run.rerollCost = run.mods.rerollFlat || 2;
  run.eraserUsed = false;
  run.shop = rollShop(run);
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
  const pool = TRINKETS.filter((t) => !exclude.has(t.id) && !run.locked.includes(t.id));
  if (!pool.length) return null;
  const def = weighted(run.rng, pool, (t) => TRINKET_WEIGHT[t.rarity]);
  exclude.add(def.id);
  const edition = rollEdition(run.rng, run.mods.editionBoost);
  return { kind: 'trinket', trinketId: def.id, edition, cost: price(run, def.cost + EDITIONS[edition].costAdd), sold: false };
}

function rollSpiritOffer(run: RunState, exclude: Set<string>): ShopItem {
  const open = SPIRITS.filter((s) => !run.locked.includes(s.id));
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
  const enhs: Enh[] = ['gilded', 'inked', 'ember', 'glass'];
  const enh = chance(run.rng, 0.3) ? 'none' : enhs[int(run.rng, 4)];
  const edition = rollEdition(run.rng, 1.5 * run.mods.editionBoost);
  const tile = makeTile(run, pick(run.rng, REAL_SUITS), 1 + int(run.rng, 9), enh, edition);
  return { kind: 'tile', tile, edition, cost: price(run, (enh === 'none' ? 2 : 3) + EDITIONS[edition].costAdd), sold: false };
}

function rollStock(run: RunState): ShopItem[] {
  const ownedTrinkets = new Set(run.trinkets.map((t) => t.id));
  const seenSpirits = new Set<string>();
  const items: ShopItem[] = [];
  for (let i = 0; i < 2; i++) {
    const o = rollTrinketOffer(run, ownedTrinkets);
    if (o) items.push(o);
  }
  for (let i = 0; i < 2 + run.mods.spiritStalls; i++) items.push(rollSpiritOffer(run, seenSpirits));
  items.push(rollTileOffer(run));
  return items;
}

export function rollShop(run: RunState): ShopItem[] {
  const items = rollStock(run);
  const [p] = shuffle(run.rng, [...PATTERN_ORDER]);
  items.push({ kind: 'star', pattern: p, cost: price(run, 3), sold: false });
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

export function checkBuy(run: RunState, idx: number): BuyCheck {
  const item = run.shop[idx];
  if (!item || item.sold) return { ok: false, label: 'Sold' };
  let label = `Buy $${item.cost}`;
  if (item.kind === 'trinket' && run.trinkets.length >= trinketSlots(run) && item.edition !== 'eclipse') return { ok: false, label: 'Rack full' };
  if (item.kind === 'spirit') {
    const twin = ownedTwin(run, item.tile!.spirit!.id);
    if (twin) {
      if (twin.spirit!.level >= MAX_SPIRIT_LEVEL) return { ok: false, label: 'Max level' };
      label = `Merge → Lv ${twin.spirit!.level + 1} · $${item.cost}`;
    } else if (spirits(run).length >= spiritSlots(run)) return { ok: false, label: 'Spirits full' };
  }
  if (run.gold < item.cost) return { ok: false, label };
  return { ok: true, label };
}

export function buy(run: RunState, idx: number): boolean {
  if (run.phase !== 'shop' || !checkBuy(run, idx).ok) return false;
  const item = run.shop[idx];
  if (item.kind === 'trinket') {
    run.trinkets.push(makeTrinket(run, item.trinketId!, item.edition ?? 'base'));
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
    run.levels[item.pattern!]++;
  }
  run.gold -= item.cost;
  item.sold = true;
  return true;
}

export function sellPrice(t: TrinketInst): number {
  return Math.max(1, Math.floor((TRINKET_BY_ID[t.id].cost + EDITIONS[t.edition].costAdd) / 2));
}

export function canSell(run: RunState, uid: number): boolean {
  const t = run.trinkets.find((x) => x.uid === uid);
  if (!t) return false;
  // Selling an Eclipse trinket removes a slot; it must still fit the others.
  return t.edition !== 'eclipse' || run.trinkets.length - 1 <= trinketSlots(run) - 1;
}

export function sell(run: RunState, uid: number): boolean {
  const i = run.trinkets.findIndex((t) => t.uid === uid);
  if (i < 0 || run.phase !== 'shop' || !canSell(run, uid)) return false;
  run.gold += sellPrice(run.trinkets[i]);
  run.trinkets.splice(i, 1);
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
  if (!run.mods.rerollFlat) run.rerollCost++;
  const keep = run.shop.filter((s) => s.kind === 'star');
  run.shop = [...rollStock(run), ...keep];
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
  return true;
}

export function leaveShop(run: RunState): void {
  if (run.phase !== 'shop') return;
  startHour(run);
}

export { spiritSellPrice, spiritUpgradeCost };
