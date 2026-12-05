import type { BossDef } from './types';

// Each night ends with a visit from one of the Moon's Collectors.
const RAW: BossDef[] = [
  { id: 'tax_man', name: 'The Tax Man', glyph: '⊘', desc: 'The center cell is sealed.', sealedCells: [4] },
  { id: 'fog', name: 'The Fog', glyph: '≋', desc: 'Suits in your hand are hidden until placed.', hideSuits: true },
  { id: 'ox', name: 'The Ox', glyph: '♉', desc: 'One fewer Tally this round.', talliesMod: -1 },
  { id: 'weaver', name: 'The Weaver', glyph: '✕', desc: 'Diagonal lines do not score.', lineDisabled: (l) => l.kind === 'diag' },
  { id: 'glutton', name: 'The Glutton', glyph: '◒', desc: 'Hand size −2.', handSizeMod: -2 },
  { id: 'thief', name: 'The Thief', glyph: '⚿', desc: 'Your leftmost trinket does nothing.', disableFirstTrinket: true },
  { id: 'crooked', name: 'The Crooked Mirror', glyph: '⇋', desc: 'Rows do not score.', lineDisabled: (l) => l.kind === 'row' },
  { id: 'ash', name: 'The Ash Widow', glyph: '✧', desc: 'No Burns this round.', burnsMod: -99 },
  { id: 'hollow_monk', name: 'The Hollow Monk', glyph: '◌', desc: 'Spirit Tile abilities do nothing this round.', noSpirits: true },
  { id: 'ink_thief', name: 'The Ink Thief', glyph: '✑', desc: 'Enhancements, Editions and Seals on tiles do nothing this round.', plainTiles: true },
  { id: 'gate', name: 'The Gatekeeper', glyph: '⛩', desc: 'Columns do not score.', lineDisabled: (l) => l.kind === 'col' },
  { id: 'sleeper', name: 'The Sleeper', glyph: '☽', desc: 'Every pattern scores at level 1.', flatLevels: true },
  { id: 'spider', name: 'The Spider', glyph: '✳', desc: 'Only the four lines through the center score.', lineDisabled: (l) => !l.cells.includes(4) },
  { id: 'tide', name: 'The Tide', glyph: '〰', desc: 'After each Tally, your whole hand is washed away and redrawn.', washHand: true },
  { id: 'ferryman', name: 'The Ferryman', glyph: '⚓\uFE0E', desc: 'Every Burn costs $2 (if you can pay).', burnToll: 2 },
  { id: 'wanderer', name: 'The Wanderer', glyph: '⇝', desc: 'Hand size −1 and one fewer Burn this round.', handSizeMod: -1, burnsMod: -1 },
  { id: 'toll_keeper', name: 'The Toll Keeper', glyph: '⚖', desc: 'Pay $2 every Tally (if you can).', tallyToll: 2 },
  { id: 'parrot', name: 'The Parrot', glyph: '❧', desc: 'Each pattern scores only once per Tally: repeats score nothing.', uniquePatterns: true },
  { id: 'miser', name: 'The Miser', glyph: '⛀', desc: 'No interest after this round, and nothing pays gold while scoring.', miser: true },
  { id: 'hawker', name: 'The Hawker', glyph: '⚑', desc: 'You can only Tally a full Loom. Hand size +1.', fullLoom: true, handSizeMod: 1 },
  { id: 'juggler', name: 'The Juggler', glyph: '◎', desc: 'Hand size +2, but one fewer Tally.', handSizeMod: 2, talliesMod: -1 },
  { id: 'funhouse', name: 'The Funhouse', glyph: '⟲', desc: 'The Loom is mirrored: each tile lands in the opposite cell (top to bottom and left to right).', mirrorLoom: true },
  { id: 'masked_guest', name: 'The Masked Guest', glyph: '☺', desc: 'Spirit Tiles in your hand look like plain tiles until placed.', maskSpirits: true },
  { id: 'star_eater', name: 'The Star Eater', glyph: '✶', desc: 'Your highest-level pattern scores at level 1.', eatsTopPattern: true },
  // Final Collectors: one of these comes for the last Night instead.
  {
    id: 'moon_herself', name: 'The Moon Herself', glyph: '◯', finale: true, restLines: true,
    desc: 'Lines that scored in your last Tally rest for the next one.',
    lineDisabled: (l, run) => !!run.restLines?.includes(l.id),
  },
  { id: 'eclipse', name: 'The Eclipse', glyph: '●', finale: true, desc: 'The center cell is sealed and the suits in your hand are hidden.', sealedCells: [4], hideSuits: true },
  { id: 'blood_moon', name: 'The Blood Moon', glyph: '◉', finale: true, desc: 'Every pattern scores at level 1 and your leftmost trinket does nothing.', flatLevels: true, disableFirstTrinket: true },
  { id: 'corners', name: 'The Warden', glyph: '⊞', desc: 'One corner is sealed (a different one each Night).', sealedFor: (run) => [[0, 2, 8, 6][run.night % 4]] },
];

/**
 * Collector debts are scaled so each one is about equally dangerous. The multipliers come from
 * scripts/boss-probe.ts, which measures how much each rule cuts a typical hour's score.
 */
const TARGET_MULT: Record<string, number> = {
  tax_man: 0.32, // probe: 0.26× score; still the deadliest at 0.35
  crooked: 0.5, // 0.38×
  spider: 0.4, // collector-probe (rounds lost): 12.8% at 0.55, 15.6% at 0.62, 7.0% at 0.45; a LOWER multiplier is easier
  corners: 0.45, // 0.38×
  weaver: 0.7, // 0.63×
  ox: 0.75, // 0.70×; collector-probe: 9.3% lost at 0.85, 10.3% at 0.92
  glutton: 0.85, // 0.74×
  gate: 0.5, // same shape as the Crooked Mirror
  parrot: 0.42, // probe: 0.47× (the bot never avoids repeats; people can); collector-probe: 12.4% lost at 0.6, 15.9% at 0.7, 8.7% at 0.5
  hollow_monk: 0.9, // collector-probe: 7.6% lost at 1.0
  tide: 1.25, // collector-probe: 1.3% lost at 1.0, 2.6% at 1.1
  hawker: 1.3, // collector-probe: 0.8% lost at 1.0, 2.7% at 1.15
  juggler: 0.9, // probe: 0.86×
  star_eater: 0.85, // build counter: the probe's fresh runs have no levels to eat (1.00×)
  funhouse: 0.95, // collector-probe: 1.8% of its rounds lost at 0.85 (easiest); the bot never misreads the mirror, people will
  masked_guest: 0.95, // collector-probe with a blind bot: 2.5% at 0.85, vs 3.9% for the Fog at full debt
  // Build counters: tuned from deaths in docs/balance-report.md (the probe's starting bag has no build).
  ink_thief: 0.7,
  sleeper: 0.75,
  // Final Collectors: the last Night's debt is already the largest.
  moon_herself: 0.75, // balance: 10 deaths vs 26–27 for the others at 0.6
  eclipse: 0.24, // finale-probe (blind bot): 51% of its rounds lost at 0.33, 38% at 0.27, 23% at 0.22; the other finales sit at 28%
  blood_moon: 0.55,
};

export const BOSSES: BossDef[] = RAW.map((b) => {
  const m = TARGET_MULT[b.id];
  if (!m || m === 1) return b;
  const pct = Math.round(Math.abs(1 - m) * 100);
  return { ...b, targetMult: m, desc: `${b.desc} Asks for ${pct}% ${m < 1 ? 'less' : 'more'}.` };
});

export const BOSS_BY_ID: Record<string, BossDef> = Object.fromEntries(BOSSES.map((b) => [b.id, b]));

/** One line on how to beat each Collector, shown when it ends a run (and in the market before facing it). */
export const BOSS_TIPS: Record<string, string> = {
  tax_man: 'With the center sealed, only the outer lines score: build around the outer rows, columns and corners (Candle Maker loves them), and level patterns you can finish on the edges.',
  fog: 'Hidden suits make Threads and Chains a gamble. Lean on numbers instead: Pairs, Triads and Stairs read fine in the Fog, and Omen tiles fit anything.',
  ox: 'One fewer Tally means each one must hit harder. Fill the whole Loom before you Tally, and save ×Mult Spirits and Fortunes for this round.',
  weaver: 'Diagonals are dead, so a build that only scores through the center struggles. Rows and columns still pay: keep a spread of row and column scorers.',
  glutton: 'Two fewer tiles in hand means fewer choices. Burn early to dig for matches, and +hand size (Juggler, Deep Pocket) cancels it out.',
  thief: 'Your leftmost trinket switches off. Before this round, move a cheap or situational trinket to the leftmost slot.',
  crooked: 'Rows do not score. Columns and diagonals carry the round: build lines that read top-to-bottom, and the center cell becomes extra valuable.',
  ash: 'No Burns this round. Bring Fortunes that fix bad hands, and do not count on digging for the perfect tile.',
  hollow_monk: 'Spirit abilities switch off. A build that is only Spirits stalls here: keep some levelled patterns, enhanced tiles or trinkets that score on their own.',
  ink_thief: 'Enhancements, Editions and Seals stop working. Plain numbers and levelled patterns still score, so do not put every coin into one enhanced tile.',
  gate: 'Columns do not score. Rows and diagonals carry the round: build lines that read left-to-right.',
  sleeper: 'Patterns drop to level 1, so Constellations do not help here. Flat Chips and Mult from Spirits, trinkets and enhanced tiles still count in full.',
  toll_keeper: 'Every Tally costs $2. Arrive with spare gold, and make fewer, fuller Tallies rather than many small ones.',
  moon_herself: 'Lines that scored rest for the next Tally. Alternate: score one set of lines, then a different set, and keep big ×Mult for the first Tally when every line is fresh.',
  eclipse: 'The center is sealed and suits are hidden: outer lines and number patterns (Pairs, Triads, Stairs) are what is left. Plan for both well before Night 8.',
  blood_moon: 'Patterns drop to level 1 and your leftmost trinket switches off. Put a spare trinket leftmost and win on flat Chips and ×Mult, not levels.',
  spider: 'Only the middle row, middle column and both diagonals count, so the center tile is in every scoring line. Put your best tile or Spirit there, and ignore the corners of the edges.',
  tide: 'Whatever you hold is washed away after each Tally, so held Spirits and saved pairs do not survive. Play what you have, and Burn freely: the next hand is fresh anyway.',
  ferryman: 'Burns cost $2 each. Keep a little gold spare, or plan to Burn less and lean on Fortunes and bigger hands this round.',
  wanderer: 'One fewer tile in hand and one fewer Burn. Hand size and Burn Charters (Deep Pocket, Kindling) cancel it out; otherwise fill lines from what you are dealt.',
  parrot: 'Repeated patterns score nothing, so a Loom of three Pairs pays for one. Mix patterns: a Triad, a Stair and a Thread beat three of the same.',
  miser: 'No interest and no gold while scoring this round. Spend before it, not after: arrive with the tithe covered and little else banked.',
  hawker: 'Every Tally needs a full Loom. Fill all nine cells, use the extra tile in hand to plan, and Burn early for tiles that complete lines.',
  juggler: 'A bigger hand but one fewer Tally: take time to build each Loom, since each Tally has to count.',
  star_eater: 'Your best-levelled pattern drops to level 1. Keep a second pattern levelled as a backup, or lean on flat Chips and ×Mult this round.',
  funhouse: 'Every tile lands in the cell opposite the one you pick, and the center stays put. Aim at the mirror image of where you want it: the highlight shows where it will land.',
  masked_guest: 'Your Spirits hide among plain tiles in hand. Count them before the round (the right panel lists them), and play tiles whose number and suit you need, since each one still shows those.',
  corners: 'One corner is sealed. Corners sit on three lines each, so do not hinge the round on corner-only effects; the edges and center still connect.',
};
