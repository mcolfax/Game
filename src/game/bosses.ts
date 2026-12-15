import type { BossDef } from './types';

// Each night ends with a visit from one of the Moon's Collectors.
const RAW: BossDef[] = [
  { id: 'tax_man', name: 'The Tax Man', glyph: '⊘', desc: 'One cell is barred: the center for the first Tally, then a new cell after every Tally.', movingSeal: true },
  { id: 'fog', name: 'The Fog', glyph: '≋', desc: 'Suits in your hand are hidden until placed.', hideSuits: true },
  { id: 'ox', name: 'The Ox', glyph: '♉', desc: 'One fewer Tally this round.', talliesMod: -1 },
  { id: 'weaver', name: 'The Weaver', glyph: '✕', desc: 'Diagonal lines do not score.', lineDisabled: (l) => l.kind === 'diag' },
  { id: 'glutton', name: 'The Glutton', glyph: '◒', desc: 'Hand size −2.', handSizeMod: -2 },
  { id: 'thief', name: 'The Thief', glyph: '⚿', desc: 'Before each Tally the Thief marks one of your trinkets at random: it does nothing that Tally.', stealTrinket: true },
  { id: 'crooked', name: 'The Crooked Mirror', glyph: '⇋', desc: 'Rows do not score.', lineDisabled: (l) => l.kind === 'row' },
  { id: 'ash', name: 'The Ash Widow', glyph: '✧', desc: 'No Burns this round.', burnsMod: -99 },
  { id: 'hollow_monk', name: 'The Hollow Monk', glyph: '◌', desc: 'Spirit Tile abilities do nothing this round.', noSpirits: true },
  { id: 'ink_thief', name: 'The Ink Thief', glyph: '✑', desc: 'Enhancements, Editions and Seals on tiles do nothing this round.', plainTiles: true,
    needs: (run) => run.bag.some((t) => t.enh !== 'none' || t.edition !== 'base' || !!t.seal) },
  { id: 'gate', name: 'The Gatekeeper', glyph: '⛩', desc: 'Columns do not score.', lineDisabled: (l) => l.kind === 'col' },
  { id: 'sleeper', name: 'The Sleeper', glyph: '☽', desc: 'Every pattern scores at level 1.', flatLevels: true },
  { id: 'spider', name: 'The Spider', glyph: '✳', desc: 'Only the four lines through the center score.', lineDisabled: (l) => !l.cells.includes(4) },
  { id: 'carousel', name: 'The Carousel', glyph: '↻', desc: 'When you Tally, the eight outer tiles ride one step clockwise round the center before the Loom is read.', ringTurn: true },
  { id: 'ferryman', name: 'The Ferryman', glyph: '⚓\uFE0E', desc: 'Before each Tally the Ferryman takes the highest-numbered tile on the Loom as his fare: it scores nothing, and its lines stay open.', fareTile: true },
  { id: 'wanderer', name: 'The Wanderer', glyph: '⇝', desc: 'Hand size −1 and one fewer Burn this round.', handSizeMod: -1, burnsMod: -1 },
  { id: 'toll_keeper', name: 'The Toll Keeper', glyph: '⚖', desc: 'Every Tally pays a toll: $2, then $1 more each Tally. A Tally you cannot pay for scores half.', tallyToll: 2 },
  { id: 'parrot', name: 'The Parrot', glyph: '❧', desc: 'Each time a pattern scores this round, its bonus pays half what it paid the time before.', repeatsHalve: true },
  { id: 'miser', name: 'The Miser', glyph: '⛀', desc: 'The debt grows 4% for every $5 you hold when the round starts.', hoardTax: 0.04 },
  { id: 'hawker', name: 'The Hawker', glyph: '⚑', desc: 'Tiles fill the Loom in reading order: you choose the tile, not the cell.', inOrder: true },
  { id: 'juggler', name: 'The Juggler', glyph: '◎', desc: 'Hand size +2, but one fewer Tally.', handSizeMod: 2, talliesMod: -1 },
  { id: 'funhouse', name: 'The Funhouse', glyph: '⟲', desc: 'The Loom is upside down for the first Tally and turns over after every Tally: upside down, patterns read backwards, left for right and top for bottom.', mirrorLoom: true },
  { id: 'masked_guest', name: 'The Masked Guest', glyph: '☺', desc: 'Two impostors join your tiles for the round: they look ordinary in hand, but placed they unmask as blanks that score nothing and break their lines. Spirit Tiles in hand wear a false face too.', maskSpirits: true, impostors: 2 },
  { id: 'star_eater', name: 'The Star Eater', glyph: '✶', desc: 'Your highest-level pattern scores at level 1.', eatsTopPattern: true },
  // Final Collectors: one of these comes for the last Night instead.
  {
    id: 'moon_herself', name: 'The Moon Herself', glyph: '◯', finale: true, restLines: true,
    desc: 'Lines that scored in your last Tally rest for the next one.',
    lineDisabled: (l, run) => !!run.restLines?.includes(l.id),
  },
  { id: 'eclipse', name: 'The Eclipse', glyph: '●', finale: true, desc: 'The center cell is barred and the suits in your hand are hidden.', sealedCells: [4], hideSuits: true },
  { id: 'blood_moon', name: 'The Blood Moon', glyph: '◉', finale: true, desc: 'Every pattern scores at level 1, and before each Tally one of your trinkets is marked at random: it does nothing that Tally.', flatLevels: true, stealTrinket: true },
  // The Moon's own three rounds (the Reckoning). Never drawn as a normal Collector.
  { id: 'reck_principal', name: 'The Principal', glyph: '◍', reckoning: true, desc: 'Pay in order: tiles fill the Loom in reading order. You choose the tile, not the cell.', inOrder: true },
  { id: 'reck_interest', name: 'The Vig', glyph: '◔', reckoning: true, desc: 'Every Tally that leaves you short raises the debt by 12%.', compound: 0.12 },
  {
    id: 'reck_penalty', name: 'The Penalty', glyph: '◕', reckoning: true, restLines: true, burnsMod: -1,
    desc: 'Lines that scored in your last Tally rest for the next one. One fewer Burn.',
    lineDisabled: (l, run) => !!run.restLines?.includes(l.id),
  },
  { id: 'corners', name: 'The Warden', glyph: '⊞', desc: 'One corner is barred (a different one each Night).', sealedFor: (run) => [[0, 2, 8, 6][run.night % 4]] },
];

/**
 * Collector debts are scaled so each one is about equally dangerous. The multipliers come from
 * scripts/boss-probe.ts, which measures how much each rule cuts a typical hour's score.
 */
const TARGET_MULT: Record<string, number> = {
  // collector-bite (200 bot runs, the same Nights 1-7 rounds under each rule; no rule pays 97.7%): set for about 95% paid.
  tax_man: 0.4, // moving seal: 0.33× score, 95.8% paid (the center-only seal was 0.23× at 0.32)
  crooked: 0.5, // 0.38×
  spider: 0.55,
  corners: 0.45, // 0.38×
  weaver: 0.7, // 0.63×
  ox: 0.85, // 0.70×
  glutton: 0.85, // 0.74×
  gate: 0.5, // same shape as the Crooked Mirror
  parrot: 0.55, // repeats pay half, then a quarter, across the round: 0.51× score, 94.7% paid (within a Tally only: 0.71× at 0.85)
  juggler: 0.9, // probe: 0.86×
  hawker: 0.95, // probe: 0.90× (reading order; the old full-Loom rule scored 1.08×, a gift)
  star_eater: 0.85, // build counter: the probe's fresh runs have no levels to eat (1.00×)
  carousel: 0.95, // collector-bite (40 runs): 0.99× score, 96.1% paid at full debt; the bot reads the turned Loom perfectly, people will not always
  funhouse: 0.95, // the bot never misreads the turned Loom (1.00×, 98.4% paid), people will, and now it turns every Tally
  // Left at full debt: the Thief (0.86×, 96.3% paid), the Miser (the debt's own growth: 96.6%) and the Tide (hand size −1
  // with the wash: 0.91×, 96.7% paid; the wash alone helped, 1.11× and 98.0%).
  toll_keeper: 1.1, // the rising toll costs gold more than score (0.97×, 97.6% paid at full debt): asks for 10% more, 96.2%
  masked_guest: 0.65, // two impostors and false faces: 0.55× score, 95.1% paid (false faces alone: 0.80× at 0.9)
  ferryman: 0.6, // the fare (highest tile lifted each Tally): 0.46× score, 95.4% paid (the old $2 Burn toll barely bit)
  // Build counters: tuned from deaths in docs/balance-report.md (the probe's starting bag has no build).
  ink_thief: 0.7, // only for a bag with special tiles: 0.59× score in those rounds, 95.8% paid
  sleeper: 0.75,
  // Final Collectors: the last Night's debt is already the largest.
  moon_herself: 0.75, // balance: 10 deaths vs 26–27 for the others at 0.6
  eclipse: 0.33,
  blood_moon: 0.55, // level 1 and a marked trinket each Tally: 0.49× score, 68.5% paid on Night 8 (the Moon Herself 65.7%)
};

/** The Moon's three Reckoning rounds, in order. */
export const RECKONING_IDS = ['reck_principal', 'reck_interest', 'reck_penalty'] as const;

export const BOSSES: BossDef[] = RAW.map((b) => {
  const m = TARGET_MULT[b.id];
  if (!m || m === 1) return b;
  return { ...b, targetMult: m, desc: `${b.desc} Asks for ${Math.round(Math.abs(1 - m) * 100)}% ${m < 1 ? 'less' : 'more'}.` };
});

/** Collectors that no longer visit. A run saved during one of their rounds still plays it, and records still name them. */
export const RETIRED: BossDef[] = [
  // Replaced by The Carousel after v0.17.0 (it stood in the same place in RAW, so seeds pick the Carousel where they picked it).
  { id: 'tide', name: 'The Tide', glyph: '〰', desc: 'Hand size −1, and after each Tally your whole hand is washed away and redrawn.', washHand: true, handSizeMod: -1, retired: true },
];

export const BOSS_BY_ID: Record<string, BossDef> = Object.fromEntries([...BOSSES, ...RETIRED].map((b) => [b.id, b]));

/** One line on how to beat each Collector, shown when it ends a run (and in the market before facing it). */
export const BOSS_TIPS: Record<string, string> = {
  tax_man: 'The seal starts in the center, which sits on 4 of the 8 lines, then jumps to a new cell after every Tally. Read where it is before you place, and build lines you can finish on more than one side of the Loom.',
  fog: 'Hidden suits make Threads and Chains a gamble. Lean on numbers instead: Pairs, Triads and Stairs read fine in the Fog, and Omen tiles fit anything.',
  ox: 'One fewer Tally means each one must hit harder. Fill the whole Loom before you Tally, and save ×Mult Spirits and Fortunes for this round.',
  weaver: 'Diagonals are dead, so a build that only scores through the center struggles. Rows and columns still pay: keep a spread of row and column scorers.',
  glutton: 'Two fewer tiles in hand means fewer choices. Burn early to dig for matches, and +hand size (Street Juggler, Deep Pocket) cancels it out.',
  thief: 'A different trinket switches off each Tally, and the rack shows which before you Tally. Do not hang the round on one trinket: a spread of smaller ones loses less to the mark.',
  crooked: 'Rows do not score. Columns and diagonals carry the round: build lines that read top-to-bottom, and the center cell becomes extra valuable.',
  ash: 'No Burns this round. Bring Fortunes that fix bad hands, and do not count on digging for the perfect tile.',
  hollow_monk: 'Spirit abilities switch off. A build that is only Spirits stalls here: keep some levelled patterns, enhanced tiles or trinkets that score on their own.',
  ink_thief: 'Enhancements, Editions and Seals stop working. Plain numbers and levelled patterns still score, so do not put every coin into one enhanced tile.',
  gate: 'Columns do not score. Rows and diagonals carry the round: build lines that read left-to-right.',
  sleeper: 'Patterns drop to level 1, so Constellations do not help here. Flat Chips and Mult from Spirits, trinkets and enhanced tiles still count in full.',
  toll_keeper: 'The toll rises every Tally ($2, $3, $4...), and a Tally you cannot pay scores half. Arrive with gold for the tolls, and make fewer, fuller Tallies rather than many small ones.',
  moon_herself: 'Lines that scored rest for the next Tally. Alternate: score one set of lines, then a different set, and keep big ×Mult for the first Tally when every line is fresh.',
  eclipse: 'The center is barred and suits are hidden: outer lines and number patterns (Pairs, Triads, Stairs) are what is left. Plan for both well before Night 8.',
  blood_moon: 'Patterns drop to level 1 and a random trinket switches off each Tally (the rack shows which). Win on flat Chips and ×Mult from tiles and Spirits, not levels, and do not hang it all on one trinket.',
  spider: 'Only the middle row, middle column and both diagonals count, so the center tile is in every scoring line. Put your best tile or Spirit there, and ignore the corners of the edges.',
  carousel: 'Every tile on the edge rides one step clockwise before the Loom is read, and the center stays put. Place each tile one step back (counter-clockwise) from where you want it scored: the line tags already read the turned Loom, so build toward what they show.',
  ferryman: 'Before each Tally he lifts your highest-numbered tile off the Loom, and its lines go dark. The anchor shows which. Spread your high tiles so no single one carries the Loom, or place a decoy: a high tile in a cell whose lines you can spare.',
  wanderer: 'One fewer tile in hand and one fewer Burn. Hand size and Burn Charters (Deep Pocket, Tinderbox) cancel it out; otherwise fill lines from what you are dealt.',
  parrot: 'Every time a pattern scores this round, the next one pays half: a second Pair pays half its bonus, a third a quarter, across all your Tallies. Spread the round over many patterns: a Triad, a Stair and a Thread beat three Pairs.',
  miser: 'Every $5 you carry into the round makes the debt 4% bigger. Spend down in the market before it (the tithe is paid after the round, from your pay), and bank again afterwards.',
  hawker: 'Tiles fill the Loom left to right, row by row, so the center is the fifth tile and the corners come first and last. Plan a few cells ahead, keep a strong tile for the center, and Burn when nothing in hand fits the next cell.',
  juggler: 'A bigger hand but one fewer Tally: take time to build each Loom, since each Tally has to count.',
  star_eater: 'Your best-levelled pattern drops to level 1. Keep a second pattern levelled as a backup, or lean on flat Chips and ×Mult this round.',
  funhouse: 'The Loom is turned 180° for the first Tally, upright for the second, and so on: upside down, every pattern reads backwards. Tiles land where you click; check which way up it is before each Tally.',
  masked_guest: 'Two impostors hide among your tiles and break the lines they land on, and your Spirits wear false faces. Play your surest lines first, keep the center for a tile you trust, and Burn a tile you have more copies of than your bag should hold.',
  reck_principal: 'Tiles fill the Loom left to right, row by row: you choose the tile, never the cell. The center is the fifth tile, so hold your best one for it, and Burn when nothing fits the next cell.',
  reck_interest: 'Each Tally that leaves you short makes the debt bigger, so waiting costs you. Save your biggest ×Mult for a Tally that can finish the round, and do not spend early Tallies on small scores.',
  reck_penalty: 'Lines that scored rest for the next Tally. Alternate two sets of lines, and keep your biggest scorers for a fresh Tally.',
  corners: 'One corner is barred. Corners sit on three lines each, so do not hinge the round on corner-only effects; the edges and center still connect.',
};
