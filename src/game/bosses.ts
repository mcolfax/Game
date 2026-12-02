import type { BossDef } from './types';

// Each night ends with a visit from one of the Moon's Collectors.
const RAW: BossDef[] = [
  { id: 'tax_man', name: 'The Tax Man', glyph: '⊘', desc: 'The center cell is sealed.', sealedCells: [4] },
  { id: 'fog', name: 'The Fog', glyph: '≋', desc: 'Suits in your hand are hidden until placed.', hideSuits: true },
  { id: 'ox', name: 'The Ox', glyph: '♉', desc: 'One fewer Tally this hour.', talliesMod: -1 },
  { id: 'weaver', name: 'The Weaver', glyph: '✕', desc: 'Diagonal lines do not score.', lineDisabled: (l) => l.kind === 'diag' },
  { id: 'glutton', name: 'The Glutton', glyph: '◒', desc: 'Hand size −2.', handSizeMod: -2 },
  { id: 'thief', name: 'The Thief', glyph: '⚿', desc: 'Your leftmost trinket does nothing.', disableFirstTrinket: true },
  { id: 'crooked', name: 'The Crooked Mirror', glyph: '⇋', desc: 'Rows do not score.', lineDisabled: (l) => l.kind === 'row' },
  { id: 'ash', name: 'The Ash Widow', glyph: '✧', desc: 'No Burns this hour.', burnsMod: -99 },
  { id: 'hollow_monk', name: 'The Hollow Monk', glyph: '◌', desc: 'Spirit Tile abilities do nothing this hour.', noSpirits: true },
  { id: 'ink_thief', name: 'The Ink Thief', glyph: '✑', desc: 'Enhancements, Editions and Seals on tiles do nothing this hour.', plainTiles: true },
  { id: 'gate', name: 'The Gatekeeper', glyph: '⛩', desc: 'Columns do not score.', lineDisabled: (l) => l.kind === 'col' },
  { id: 'sleeper', name: 'The Sleeper', glyph: '☽', desc: 'Every pattern scores at level 1.', flatLevels: true },
  { id: 'toll_keeper', name: 'The Toll Keeper', glyph: '⚖', desc: 'Pay $2 every Tally (if you can).', tallyToll: 2 },
  { id: 'corners', name: 'The Warden', glyph: '⊞', desc: 'One corner is sealed (a different one each Night).', sealedFor: (run) => [[0, 2, 8, 6][run.night % 4]] },
];

/**
 * Collector debts are scaled so each one is about equally dangerous. The multipliers come from
 * scripts/boss-probe.ts, which measures how much each rule cuts a typical hour's score.
 */
const TARGET_MULT: Record<string, number> = {
  tax_man: 0.35, // probe: 0.26× score
  crooked: 0.5, // 0.38×
  corners: 0.45, // 0.38×
  weaver: 0.7, // 0.63×
  ox: 0.85, // 0.70×
  glutton: 0.85, // 0.74×
  gate: 0.5, // same shape as the Crooked Mirror
  // Build counters: tuned from deaths in docs/balance-report.md (the probe's starting bag has no build).
  ink_thief: 0.7,
  sleeper: 0.75,
};

export const BOSSES: BossDef[] = RAW.map((b) => {
  const m = TARGET_MULT[b.id];
  if (!m || m === 1) return b;
  return { ...b, targetMult: m, desc: `${b.desc} Asks for ${Math.round((1 - m) * 100)}% less.` };
});

export const BOSS_BY_ID: Record<string, BossDef> = Object.fromEntries(BOSSES.map((b) => [b.id, b]));
