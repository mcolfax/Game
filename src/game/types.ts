import type { Rng } from './rng';

export type RealSuit = 'coin' | 'moon' | 'knot';
export type Suit = RealSuit | 'omen';
export type Enh = 'none' | 'gilded' | 'inked' | 'ember' | 'glass';
/** Variants that can appear on any tile or trinket (Balatro-style editions). */
export type Edition = 'base' | 'gilt' | 'lacquer' | 'moonlit' | 'eclipse';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export interface SpiritState {
  id: string;
  level: number; // 1-3
  n: number; // per-spirit counter for scaling abilities
}

export interface Tile {
  id: number;
  suit: Suit;
  rank: number; // 1-9; omens use 0
  enh: Enh;
  edition: Edition;
  spirit?: SpiritState;
}

/** What a tile "counts as" after wild resolution. */
export interface Face {
  suit: RealSuit;
  rank: number;
}

export type PatternId = 'echo' | 'triad' | 'chain' | 'stair' | 'thread' | 'pair' | 'prism';

export interface LineDef {
  id: string;
  kind: 'row' | 'col' | 'diag';
  cells: [number, number, number];
  label: string;
}

export interface LineResult {
  line: LineDef;
  pattern: PatternId;
  tiles: Tile[];
  faces: Face[];
}

export interface TrinketInst {
  uid: number;
  id: string;
  n: number;
  edition: Edition;
}

export type Tone = 'chips' | 'mult' | 'xmult' | 'gold' | 'info' | 'pattern';

export interface Src {
  cell?: number;
  lineId?: string;
  trinketUid?: number;
  handTileId?: number;
}

export interface ScoreEvent extends Src {
  text: string;
  tone: Tone;
  chips: number;
  mult: number;
  gold: number;
  pattern?: PatternId;
}

export interface ScoreCtx {
  run: RunState;
  chips: number;
  mult: number;
  gold: number;
  lines: LineResult[];
  events: ScoreEvent[];
  emptyCells: number;
  isLastTally: boolean;
  blessed: RealSuit | null;
  paidOnce: Set<string>;
  addChips(n: number, src: Src): void;
  addMult(n: number, src: Src): void;
  xMult(n: number, src: Src): void;
  addGold(n: number, src: Src): void;
  note(text: string, src: Src): void;
}

export interface TrinketDef {
  id: string;
  name: string;
  glyph: string;
  rarity: Exclude<Rarity, 'legendary'>;
  /** Counter (n) resets at the start of each Night. */
  resetEachNight?: boolean;
  cost: number;
  desc: string;
  mods?: { handSize?: number; burns?: number; tallies?: number };
  onStart?(c: ScoreCtx, t: TrinketInst): void;
  onTile?(c: ScoreCtx, t: TrinketInst, tile: Tile, face: Face, cell: number): void;
  onLine?(c: ScoreCtx, t: TrinketInst, line: LineResult): void;
  onEnd?(c: ScoreCtx, t: TrinketInst): void;
  retriggerTile?(tile: Tile, face: Face, cell: number): number;
  retriggerLine?(line: LineResult): number;
  onRoundEnd?(run: RunState, t: TrinketInst): number;
  liveDesc?(t: TrinketInst, run: RunState): string;
}

export interface BossDef {
  id: string;
  name: string;
  glyph: string;
  desc: string;
  sealedCells?: number[];
  /** Sealed cells that depend on the run (e.g. a different corner each night). */
  sealedFor?(run: RunState): number[];
  lineDisabled?(line: LineDef): boolean;
  handSizeMod?: number;
  talliesMod?: number;
  burnsMod?: number;
  hideSuits?: boolean;
  disableFirstTrinket?: boolean;
  scoreMult?: number;
  /** Multiplies this Collector's debt (line-sealing Collectors ask for less). */
  targetMult?: number;
}

export type Phase = 'play' | 'reward' | 'shop' | 'gameover' | 'victory';

export interface ShopItem {
  kind: 'trinket' | 'tile' | 'spirit' | 'star';
  trinketId?: string;
  edition?: Edition;
  tile?: Tile;
  pattern?: PatternId;
  cost: number;
  sold: boolean;
}

export interface RewardLine {
  label: string;
  amount: number;
}

export interface Reward {
  lines: RewardLine[];
  total: number;
  tithe: number;
}

/** Run-wide modifiers from the chosen satchel and debt level. */
export interface RunMods {
  handSize: number;
  tallies: number;
  burns: number;
  spiritSlots: number;
  targetMult: number;
  bossTargetMult: number;
  titheMult: number;
  titheAdd: number;
  priceAdd: number;
  /** Extra Spirit stalls in the Night Market. */
  spiritStalls: number;
  /** Multiplier on Edition chances. */
  editionBoost: number;
  interestCap: number;
  /** If > 0, rerolls always cost this much. */
  rerollFlat: number;
  /** Added to the price of every Spirit Tile in the market. */
  spiritPriceAdd: number;
}

export interface RunState {
  version: number;
  seedText: string;
  rng: Rng;
  satchelId: string;
  debt: number;
  endless: boolean;
  mods: RunMods;
  /** Spirit and trinket ids not yet unlocked on this profile; they never appear in this run. */
  locked: string[];
  night: number;
  hour: number;
  phase: Phase;
  bag: Tile[];
  drawPile: Tile[];
  discard: Tile[];
  hand: Tile[];
  grid: (Tile | null)[];
  score: number;
  target: number;
  talliesLeft: number;
  burnsLeft: number;
  bonusHand: number; // temporary extra hand size until the next Tally
  gold: number;
  trinkets: TrinketInst[];
  levels: Record<PatternId, number>;
  bossId: string;
  nextId: number;
  shop: ShopItem[];
  rerollCost: number;
  eraserUsed: boolean;
  reward: Reward | null;
  gameOverReason: string;
  /** Messages from abilities that fire outside scoring (e.g. on place), drained by the UI. */
  log: string[];
  tutorial?: string;
  stats: { bestTally: number; tallies: number; bestLines: number; goldEarned: number; spiritsBought: number };
}
