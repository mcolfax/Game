import type { Rng } from './rng';

export type RealSuit = 'coin' | 'moon' | 'knot';
export type Suit = RealSuit | 'omen';
export type Enh = 'none' | 'gilded' | 'inked' | 'ember' | 'glass';

export interface Tile {
  id: number;
  suit: Suit;
  rank: number; // 1-9; omens use 0
  enh: Enh;
}

/** What a tile "counts as" after wild (omen) resolution. */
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
  /** Per-instance counter for scaling trinkets. */
  n: number;
}

export type Tone = 'chips' | 'mult' | 'xmult' | 'gold' | 'info' | 'pattern';

export interface Src {
  cell?: number;
  lineId?: string;
  trinketUid?: number;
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
  addChips(n: number, src: Src): void;
  addMult(n: number, src: Src): void;
  xMult(n: number, src: Src): void;
  addGold(n: number, src: Src): void;
  note(text: string, src: Src): void;
}

export type Rarity = 'common' | 'uncommon' | 'rare';

export interface TrinketDef {
  id: string;
  name: string;
  glyph: string;
  rarity: Rarity;
  cost: number;
  desc: string;
  mods?: { handSize?: number; burns?: number; tallies?: number };
  onStart?(c: ScoreCtx, t: TrinketInst): void;
  onTile?(c: ScoreCtx, t: TrinketInst, tile: Tile, face: Face, cell: number): void;
  onLine?(c: ScoreCtx, t: TrinketInst, line: LineResult): void;
  onEnd?(c: ScoreCtx, t: TrinketInst): void;
  /** Extra times a tile in this cell is scored. */
  retriggerTile?(tile: Tile, face: Face, cell: number): number;
  /** Extra times this line's pattern value is added. */
  retriggerLine?(line: LineResult): number;
  onRoundEnd?(run: RunState, t: TrinketInst): number;
  /** Description that reflects live state (e.g. scaling counters). */
  liveDesc?(t: TrinketInst, run: RunState): string;
}

export interface BossDef {
  id: string;
  name: string;
  glyph: string;
  desc: string;
  sealedCells?: number[];
  lineDisabled?(line: LineDef): boolean;
  handSizeMod?: number;
  talliesMod?: number;
  burnsMod?: number;
  hideSuits?: boolean;
  disableFirstTrinket?: boolean;
  /** Final score multiplier applied at the end of each tally. */
  scoreMult?: number;
}

export type Phase = 'title' | 'play' | 'reward' | 'shop' | 'gameover' | 'victory';

export interface ShopItem {
  kind: 'trinket' | 'tile' | 'star';
  trinketId?: string;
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
  tithe: number; // 0 if no tithe this hour
}

export interface RunState {
  seedText: string;
  rng: Rng;
  night: number; // 1..NIGHTS
  hour: number; // 0 = Dusk, 1 = Midnight, 2 = the Collector
  phase: Phase;
  bag: Tile[]; // full owned collection
  drawPile: Tile[];
  discard: Tile[];
  hand: Tile[];
  grid: (Tile | null)[];
  score: number;
  target: number;
  talliesLeft: number;
  burnsLeft: number;
  gold: number;
  trinkets: TrinketInst[];
  maxTrinkets: number;
  levels: Record<PatternId, number>;
  bossId: string;
  nextId: number;
  shop: ShopItem[];
  rerollCost: number;
  eraserUsed: boolean;
  reward: Reward | null;
  gameOverReason: string;
  stats: { bestTally: number; tallies: number; bestLines: number };
}
