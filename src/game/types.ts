import type { LoomPatternId } from './loom-patterns';
import type { Rng } from './rng';

export type RealSuit = 'coin' | 'moon' | 'knot';
export type Suit = RealSuit | 'omen';
export type Enh = 'none' | 'gilded' | 'inked' | 'ember' | 'glass' | 'lucky' | 'iron' | 'rooted';
/** Variants that can appear on any tile or trinket (Balatro-style editions). */
export type Edition = 'base' | 'gilt' | 'lacquer' | 'moonlit' | 'eclipse';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'legendary';
/** Wax seals stamped onto a tile (one per tile). */
export type Seal = 'vermilion' | 'gold' | 'jade' | 'indigo';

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
  seal?: Seal;
  spirit?: SpiritState;
  /** The Masked Guest's impostor: wears this suit and number in hand, unmasks as a blank on the Loom (scores nothing,
   *  its lines cannot score). Only ever in the round's draw pile, hand, Loom and discard; never in the bag. */
  impostor?: boolean;
  /** Rooted: how many Tallies this tile has stayed on the Loom this round. */
  rootN?: number;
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
  /** Chips and Mult this line added (pattern plus its tiles), for the end-of-run breakdown. */
  chips?: number;
  mult?: number;
}

/** A deal a market trinket can come with from Debt 3 up (stickers.ts): Bound (Debt 3+), Borrowed (4+), Pawned (5+). */
export type Sticker = 'bound' | 'borrowed' | 'pawned';

export interface TrinketInst {
  uid: number;
  id: string;
  n: number;
  edition: Edition;
  sticker?: Sticker;
  /** Borrowed: rounds left before it crumbles. */
  left?: number;
}

export type Tone = 'chips' | 'mult' | 'xmult' | 'gold' | 'info' | 'pattern';

export interface Src {
  cell?: number;
  lineId?: string;
  trinketUid?: number;
  handTileId?: number;
  /** Which signature animation to play for this event (edition, seal, glass); see specialFx in main.ts. */
  fx?: string;
  /** How much a scaling Spirit Tile just grew by (shown by the growth effect). */
  gain?: number;
}

export interface ScoreEvent extends Src {
  /** This beat is a repeat of the same tile scoring again (Eclipse, Vermilion seal, retrigger effects). */
  again?: boolean;
  /** A Wild Spirit Tile that counted as this suit on this line. */
  wildAs?: RealSuit;
  text: string;
  tone: Tone;
  chips: number;
  mult: number;
  gold: number;
  pattern?: PatternId;
  /** A secret Loom pattern the whole Loom made (loom-patterns.ts). */
  loom?: LoomPatternId;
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
  /** The Ink Thief: enhancements, editions and seals on tiles do nothing. */
  plain: boolean;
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
  /** Passive extras while the trinket is on the rack. */
  fortuneSlots?: number;
  packDiscount?: number;
  onFortune?(run: RunState, t: TrinketInst): number | void;
  onNightEnd?(run: RunState, t: TrinketInst): void;
  onRoundEnd?(run: RunState, t: TrinketInst): number;
  /** After a Burn (tiles already discarded). Returns gold earned, if any. */
  onBurn?(run: RunState, t: TrinketInst, burned: Tile[]): number | void;
  /** When one of Glim's wagers is decided. */
  onWager?(run: RunState, t: TrinketInst, v: 'won' | 'lost'): void;
  /** Raises the interest cap. */
  interestCap?: number;
  liveDesc?(t: TrinketInst, run: RunState): string;
  /** A short live value for the rack (×1.4, +12, $7): engines show it so the player sees them grow. */
  badge?(t: TrinketInst, run: RunState): string;
  /** Taken out of the game: never offered or listed, kept only so old saves load. */
  retired?: boolean;
  /** Rule-benders: change what counts as a pattern (skip, muddy). */
  bend?: 'skip' | 'muddy';
  /** Rubbing Paper: scores as the trinket to its right (its scoring only; the copy's counters are not its own). */
  copies?: boolean;
  /** Glass tiles shattered by the last Tally. */
  onShatter?(run: RunState, t: TrinketInst, n: number): void;
  /** Tiles that left the bag for good (shattered, erased, destroyed by a Fortune). */
  onTilesGone?(run: RunState, t: TrinketInst, n: number): void;
  /** Another trinket was sold. */
  onSell?(run: RunState, t: TrinketInst): void;
  /** A Collector round paid with its first Tally. */
  onQuickCollector?(run: RunState, t: TrinketInst): void;
  /** Extra sell value. */
  sellBonus?(t: TrinketInst): number;
  /** True once the trinket is used up: it leaves the rack after the Tally. */
  spent?(t: TrinketInst): boolean;
}

export interface BossDef {
  id: string;
  name: string;
  glyph: string;
  desc: string;
  sealedCells?: number[];
  /** Sealed cells that depend on the run (e.g. a different corner each night). */
  sealedFor?(run: RunState): number[];
  lineDisabled?(line: LineDef, run: RunState): boolean;
  handSizeMod?: number;
  talliesMod?: number;
  burnsMod?: number;
  hideSuits?: boolean;
  /** One cell is sealed: the center for the round's first Tally, then a new cell after each Tally (taxCell in run.ts). */
  movingSeal?: boolean;
  /** The Loom turns over after every Tally, upside down for the first: while it is, a tile placed on a cell lands in the
   *  opposite one (8 - cell), so patterns read backwards (mirrored in run.ts). */
  mirrorLoom?: boolean;
  /** Spirit Tiles in hand wear a false face, a wrong suit and rank, until placed (maskFace in run.ts). */
  maskSpirits?: boolean;
  /** Before each Tally one trinket, picked at random from the seed, does nothing that Tally (markedTrinket in run.ts). */
  stealTrinket?: boolean;
  /** Only drawn as the Night's Collector when this holds as the Night begins, so a Collector that would do nothing stays away. */
  needs?(run: RunState): boolean;
  /** Spirit Tile abilities do nothing this hour. */
  noSpirits?: boolean;
  /** Enhancements, Editions and Seals on tiles do nothing this hour. */
  plainTiles?: boolean;
  /** Patterns score at level 1 this hour. */
  flatLevels?: boolean;
  /** A toll each Tally: this much for the round's first, $1 more for each one after (tollFor in run.ts). A Tally you
   *  can't pay for in full scores half and pays nothing. */
  tallyToll?: number;
  scoreMult?: number;
  /** Multiplies this Collector's debt (line-sealing Collectors ask for less). */
  targetMult?: number;
  /** A final Collector: only visits on the last Night. */
  finale?: boolean;
  /** Lines that scored in the last Tally cannot score in the next one. */
  restLines?: boolean;
  /** The Ferryman: before each Tally the highest-numbered tile on the Loom is lifted off as his fare and does not score
   *  (fareCell in run.ts). */
  fareTile?: boolean;
  /** The Masked Guest: this many impostor tiles are shuffled into the round's draw pile. */
  impostors?: number;
  /** After each Tally the whole hand is discarded and redrawn. */
  washHand?: boolean;
  /** The Carousel: at each Tally the eight outer cells turn one step clockwise round the center before the Loom is read. */
  ringTurn?: boolean;
  /** No longer drawn (kept for saved runs and records). */
  retired?: boolean;
  /** A pattern's bonus pays in full the first time it scores in the round; each time after, half what it paid the time
   *  before (counted across the round's Tallies in RunState.played). */
  repeatsHalve?: boolean;
  /** The debt grows by this share for every $5 held when the round starts (0.04: 4% per $5). */
  hoardTax?: number;
  /** Tiles fill the Loom in reading order: whichever cell you pick, the tile lands in the first open one. */
  inOrder?: boolean;
  /** Your highest-level pattern scores at level 1. */
  eatsTopPattern?: boolean;
  /** One of the Moon's own three rounds in the Reckoning (never drawn as a normal Collector). */
  reckoning?: boolean;
  /** Each Tally that leaves the round unpaid raises its debt by this fraction. */
  compound?: number;
}

export type Phase = 'play' | 'reward' | 'shop' | 'gameover' | 'victory';

export type PackKind = 'fortune' | 'tile' | 'star' | 'spirit';

export interface PackOption {
  kind: 'fortune' | 'tile' | 'star' | 'spirit';
  fortuneId?: string;
  tile?: Tile;
  pattern?: PatternId;
}

/** A booster pack being opened in the market: pick some of the options. */
export interface OpenPack {
  kind: PackKind;
  name: string;
  options: PackOption[];
  picks: number;
  taken: number[];
  /** Fortune packs deal a few bag tiles so tile Fortunes can be used right away. */
  dealt: Tile[];
}

export interface ShopItem {
  kind: 'trinket' | 'tile' | 'spirit' | 'star' | 'pack';
  packKind?: PackKind;
  /** Big packs show more options and let you pick two. */
  big?: boolean;
  trinketId?: string;
  edition?: Edition;
  sticker?: Sticker;
  tile?: Tile;
  pattern?: PatternId;
  cost: number;
  sold: boolean;
}

export interface RewardLine {
  label: string;
  amount: number;
  /** The pay for a won wager of Glim's (the receipt stamps it with Glim's face). */
  wager?: boolean;
}

export interface Reward {
  lines: RewardLine[];
  total: number;
  tithe: number;
  /** The round's wager, when one was taken and has been decided (won: its pay is in `lines`; lost: on the tithe). */
  wager?: WagerPost;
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
  /** Extra slots on the Night Market's mixed shelf (two to start). */
  marketSlots: number;
  /** Added to a slot's chance weights (base: trinket 50, Spirit 20, tile 20, Constellation 10). A weight never goes below 0. */
  trinketWeight: number;
  spiritWeight: number;
  tileWeight: number;
  starWeight: number;
  /** Multiplier on Edition chances. */
  editionBoost: number;
  interestCap: number;
  /** If > 0, rerolls always cost this much. */
  rerollFlat: number;
  /** Added to the price of every Spirit Tile in the market. */
  spiritPriceAdd: number;
  /** Extra Fortune slots. */
  fortuneSlots: number;
  // ---- Charters
  packStalls: number;
  /** Extra levels each Constellation or Star Pack pick grants. */
  starLevels: number;
  packDiscount: number;
  rerollDiscount: number;
  /** Free rerolls at the start of every market. */
  freeRerolls: number;
  /** Fortunes gained at the start of every Night. */
  nightFortune: number;
  /** Added to every round's pay. */
  payAdd: number;
  /** Glim's Book: Glim posts a wager every Night from Night 2, not on about half of them. */
  glimNightly: number;
  /** Glim's Favour: won wagers pay this many times what they would. */
  wagerPayMult: number;
}

export interface RunState {
  version: number;
  /** The bands of the run's cloth, one per settled round. Absent on older saves. */
  cloth?: Band[];
  seedText: string;
  /** Wilbur's running gags: the Night each last spoke this run (see ui/merchant-gags.ts). Absent on older saves. */
  wilburGags?: Record<string, number>;
  rng: Rng;
  satchelId: string;
  debt: number;
  endless: boolean;
  /** True during the Reckoning, the Moon's three-round duel after a won run (see ledger.ts). */
  reckoning?: boolean;
  /** What the Moon last said during the Reckoning, kept so the screen can show it. */
  moonSays?: string;
  /** What the night's Collector said on being sent home, chosen as the round was paid (ui/collector-lines.ts). */
  collectorSays?: { night: number; id: string; say: string };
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
  /** What the round started with, plus anything gained mid-round: lets the panel show spent Tallies and Burns. Older saves lack them. */
  talliesMax?: number;
  burnsMax?: number;
  /** Tallies already made this round (the Tax Man's seal, the Funhouse's turn, the Toll Keeper's toll and the Thief's mark
   *  follow it). Unlike talliesMax − talliesLeft it is not moved by a Tally bought mid-round. Older saves lack it. */
  tallied?: number;
  /** The Miser: the gold held when its round began, which set how much the debt grew. */
  hoardGold?: number;
  /** The Parrot: how many lines have made each pattern in this round's Tallies so far. */
  played?: Partial<Record<PatternId, number>>;
  bonusHand: number; // temporary extra hand size until the next Tally
  gold: number;
  trinkets: TrinketInst[];
  /** Fortune ids held, in slot order. */
  fortunes: string[];
  /** Booster pack currently being opened in the market. */
  pack: OpenPack | null;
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
  /** The last thing a Hungry Ghost ate, for the rack's animation (night it happened, ghost uid, the eaten trinket). */
  /** Borrowed trinkets that crumbled at the last round's end, for the UI to say so. */
  crumbled?: string[];
  /** Fortunes just given by something other than a Fortune, waiting to be shown arriving (ui/gain-fx.ts). `f` is null
   *  when there was no room. `tile` / `uid` is the tile or trinket it came from. */
  gained?: { f: string | null; slot: number; from: string; tile?: number; uid?: number }[];
  /** Evolutions that fused at the last dawn, waiting for the UI to play them (evolutions.ts). */
  evolvedNow?: { spirit: string; trinket: string; into: string; tileId: number }[];
  eaten?: { night: number; ghost: number; id: string; edition: Edition };
  tutorial?: string;
  stats: RunStats;
  /** A practice run (seed "@FOG" etc.): jumped to one fight, and nothing is recorded. */
  practice?: boolean;
  /** The Daily Moon's date (YYYY-MM-DD), when this is a daily run. */
  daily?: string;
  /** Set when a finished daily run beat the player's best for that day. */
  dailyNewBest?: boolean;
  /** The Endless Week's Monday (YYYY-MM-DD), when this is a weekly run (see weekly.ts). */
  weekly?: string;
  /** Set when a finished weekly run beat the player's best Tally for that week. */
  weeklyNewBest?: boolean;
  /** Lines resting this Tally (the Moon Herself). */
  restLines?: string[];
  /** Charters bought this run (ids, in order). */
  charters: string[];
  /** This Night's Charter offer (null once bought or when none are left). */
  charterOffer: string | null;
  /** The Night the current Charter offer was rolled for. */
  charterNight: number;
  /** Free rerolls left in this market. */
  freeRerolls: number;
  /** The Tag offered for skipping this round (Dusk and Midnight only). */
  skipTag: string | null;
  /** Nothing has been done yet this round, so it can still be skipped. */
  roundFresh: boolean;
  /** Tags earned and waiting for the next market (or next reward). */
  tags: string[];
  /** Tags in effect in the current market. */
  marketTags: string[];
  /** Challenge run id (see challenges.ts), if this is one. */
  challenge?: string;
  /** Glim's Toss (see toss.ts): the Nights it turned up on, and how each was answered. Absent until the first one. */
  toss?: { nights: number[]; calls: Record<number, TossCall> };
  /** Glim's wagers (see wagers.ts): this round's post (or the last round's, until the next round starts), and what
   *  lost wagers have added to each Night's tithe. Absent until the first post. */
  wager?: { cur: WagerPost | null; tithe: Record<number, number>; /** the part of `tithe` Last Call put on after Glim's Toss had waived that Night's tithe: still owed (titheFor) */ owed?: Record<number, number>; last?: WagerId; won?: number; /** Last Call (wagers.ts) has been offered this run: it comes once */ lastCall?: boolean; /** make-up visits owed for wagers whose moment never came (wagers.ts) */ owe?: number };
  /** The player turned Glim's offers off in Settings: no wagers are posted. */
  wagersOff?: boolean;
  /** A challenge keeps Glim away for the whole run (Closed Book): no wagers, no Toss, and none of his kit on offer.
   *  Set when the run starts; unlike `wagersOff`, the Settings toggle cannot bring him back. */
  noGlim?: boolean;
  /** A challenge makes every offer of Glim's a must (On the Hook): each wager he posts has to be taken and each Toss
   *  flipped. Set when the run starts; the Settings toggle cannot send him away. */
  mustBet?: boolean;
}

/** Glim's wagers so far (see wagers.ts). */
export type WagerId = 'coldHands' | 'callYourShot' | 'overTheLine' | 'spiritsDue' | 'tradeUp' | 'lastCall';

/**
 * A wager Glim posted for one round, and where it stands. A wager offered during the round is 'waiting' until its moment
 * comes. `need` and `base` are the numbers a bet was made on (Call Your Shot: the Tally it needs, and what the Loom
 * showed; Over the Line: the round's line, and the debt). `pay` and `stake` are set when a bet's win and loss are not the
 * usual ones (a stake wager: no pay and no stake). `was` and `now` are tonight's
 * tithe either side of a loss. `ask` is set while a taken Over the Line holds a paid
 * round short of its line: Glim asks whether to keep going or stop, and play waits for the answer.
 */
export interface WagerPost {
  id: WagerId; night: number; hour: number;
  state: 'waiting' | 'offer' | 'taken' | 'passed' | 'won' | 'lost';
  need?: number; base?: number; pay?: number; stake?: number; was?: number; now?: number; ask?: boolean;
  /** Marked with a Marked Coin: it pays double if won. */
  marked?: boolean;
  /** A stake wager (Spirit's Due, Trade Up): the item on the line, named by Glim when it is posted. `item` is its id
   *  (the Spirit's or the trinket's, kept so the slip, the card and the receipt can name it once it is gone), `tile` the
   *  staked Spirit Tile, `uid` the staked trinket, `lv` the Spirit's level when staked, `prize` the rare Trade Up pays.
   *  `gone`: lost, and Glim has taken it (when the round was paid); `slot`: where it sat in the top bar (its place among
   *  your Spirit Tiles, or in the trinket rack), so the screen can show it there until Glim's card closes. */
  item?: string; tile?: number; uid?: number; lv?: number; prize?: string; gone?: boolean; slot?: number;
}

/** How a Toss was answered: the coin's face, or 'pass' for "Not tonight". */
export type TossCall = 'heads' | 'tails' | 'pass';

/** One settled round, as a band in the run's cloth (ui/cloth.ts): a keepsake with no effect on play. */
export interface Band {
  n: number; h: number;
  /** The best pattern the round scored, and the suit most of its scoring tiles were. Absent if nothing scored. */
  p?: PatternId; s?: RealSuit;
  /** The Collector, on a Collector's round (or the Moon's, in the Reckoning). */
  c?: string;
}

/** One hour of the run as it was played, for the end-of-run chart. */
export interface HourLog { night: number; hour: number; target: number; score: number; tallies: number[]; bossId?: string; paid: boolean; skipped?: boolean;
  /** Best pattern scored so far this hour, and scoring tiles by suit (REAL_SUITS order), for its cloth band. */
  weave?: { p?: PatternId; s: number[] } }

/** The run's highest Tally, snapshotted so the end screen can show where the score came from. */
export interface BestTally {
  total: number; chips: number; mult: number; night: number; hour: number;
  cells: (Tile | null)[];
  lines: { lineId: string; label: string; pattern: PatternId; chips: number; mult: number }[];
}

export interface RunStats {
  bestTally: number; tallies: number; bestLines: number; goldEarned: number; spiritsBought: number; fortunesUsed: number;
  hours: HourLog[];
  best: BestTally | null;
  /** Why the run ended, in plain words (empty on a win). */
  death: string;
  /** The Moon's parting line for a lost run, picked once so it stays the same while the screen is up. */
  quip?: string;
  /** One-off feats for achievements (e.g. 'echo3', 'clutch'). */
  feats?: string[];
  /** Win stickers this run raised (t:abacus, s:kirin), set when a won run is recorded. */
  stickers?: string[];
  /** Rounds skipped for Tags. */
  skips?: number;
}
