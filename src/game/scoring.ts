import type { Face, LineDef, LineResult, PatternId, RunState, ScoreCtx, ScoreEvent, Src, Tile, Tone } from './types';
import { LINES, PATTERNS, evaluateLine, patternValue } from './patterns';
import { TRINKET_BY_ID } from './trinkets';
import { chance } from './rng';
import { activeBoss, activeTrinkets } from './run';

export interface ScoreResult {
  events: ScoreEvent[];
  chips: number;
  mult: number;
  total: number;
  gold: number;
  lines: LineResult[];
  shattered: number[]; // tile ids of glass tiles that broke
}

export function tileChips(t: Tile): number {
  return t.suit === 'omen' ? 5 : t.rank;
}

export interface LinePreview {
  line: LineDef;
  disabled: boolean;
  pattern: PatternId | null;
  full: boolean;
}

/** Cheap, side-effect free look at what each line currently makes. */
export function previewLines(run: RunState): LinePreview[] {
  const boss = activeBoss(run);
  return LINES.map((line) => {
    const tiles = line.cells.map((c) => run.grid[c]);
    const full = tiles.every((t) => t !== null);
    const disabled = !!boss?.lineDisabled?.(line);
    const ev = full ? evaluateLine(tiles as Tile[]) : null;
    return { line, disabled, full, pattern: ev?.pattern ?? null };
  });
}

/**
 * Score the current grid. Produces an ordered event list (for the UI to animate)
 * and the final result. Mutates scaling trinket counters and consumes RNG; does not
 * touch score/gold/grid — see applyTally in run.ts.
 */
export function scoreTally(run: RunState): ScoreResult {
  const boss = activeBoss(run);
  const trinkets = activeTrinkets(run).map((t) => ({ t, def: TRINKET_BY_ID[t.id] }));
  const events: ScoreEvent[] = [];

  const ctx: ScoreCtx = {
    run,
    chips: 0,
    mult: 0,
    gold: 0,
    lines: [],
    events,
    emptyCells: run.grid.filter((c, i) => c === null && !boss?.sealedCells?.includes(i)).length,
    isLastTally: run.talliesLeft === 1,
    blessed: null,
    addChips(n, src) { ctx.chips += n; push(`+${fmt(n)}`, 'chips', src); },
    addMult(n, src) { ctx.mult += n; push(`+${fmt(n)} Mult`, 'mult', src); },
    xMult(n, src) { ctx.mult = round2(ctx.mult * n); push(`×${n % 1 ? n.toFixed(2).replace(/0$/, '') : n} Mult`, 'xmult', src); },
    addGold(n, src) { ctx.gold += n; push(`+$${n}`, 'gold', src); },
    note(text, src) { push(text, 'info', src); },
  };

  function push(text: string, tone: Tone, src: Src, pattern?: PatternId) {
    events.push({ ...src, text, tone, chips: ctx.chips, mult: ctx.mult, gold: ctx.gold, pattern });
  }

  for (const { t, def } of trinkets) def.onStart?.(ctx, t);

  const gildedPaid = new Set<number>();
  const glassScored = new Set<number>();

  const scoreTile = (tile: Tile, face: Face, cell: number) => {
    ctx.addChips(tileChips(tile), { cell });
    switch (tile.enh) {
      case 'inked': ctx.addChips(20, { cell }); break;
      case 'ember': ctx.addMult(4, { cell }); break;
      case 'glass': ctx.xMult(1.5, { cell }); glassScored.add(tile.id); break;
      case 'gilded':
        if (!gildedPaid.has(tile.id)) { gildedPaid.add(tile.id); ctx.addGold(1, { cell }); }
        break;
    }
    for (const { t, def } of trinkets) def.onTile?.(ctx, t, tile, face, cell);
  };

  for (const line of LINES) {
    if (boss?.lineDisabled?.(line)) continue;
    const tiles = line.cells.map((c) => run.grid[c]);
    if (tiles.some((t) => t === null)) continue;
    const ev = evaluateLine(tiles as Tile[]);
    if (!ev) continue;
    const res: LineResult = { line, pattern: ev.pattern, tiles: tiles as Tile[], faces: ev.faces };
    ctx.lines.push(res);

    const pv = patternValue(ev.pattern, run.levels[ev.pattern]);
    const lineTimes = 1 + trinkets.reduce((a, { def }) => a + (def.retriggerLine?.(res) ?? 0), 0);
    for (let k = 0; k < lineTimes; k++) {
      ctx.chips += pv.chips;
      ctx.mult += pv.mult;
      push(PATTERNS[ev.pattern].name, 'pattern', { lineId: line.id }, ev.pattern);
    }

    res.tiles.forEach((tile, i) => {
      const cell = line.cells[i];
      const face = res.faces[i];
      const times = 1 + trinkets.reduce((a, { def }) => a + (def.retriggerTile?.(tile, face, cell) ?? 0), 0);
      for (let k = 0; k < times; k++) scoreTile(tile, face, cell);
    });

    for (const { t, def } of trinkets) def.onLine?.(ctx, t, res);
  }

  for (const { t, def } of trinkets) def.onEnd?.(ctx, t);

  if (boss?.scoreMult) ctx.xMult(boss.scoreMult, {});

  const shattered: number[] = [];
  for (const id of glassScored) {
    if (chance(run.rng, 0.25)) {
      shattered.push(id);
      const cell = run.grid.findIndex((g) => g?.id === id);
      push('Shattered!', 'info', { cell });
    }
  }

  const total = Math.floor(ctx.chips * Math.max(ctx.mult, ctx.lines.length ? 1 : 0));
  return { events, chips: ctx.chips, mult: ctx.mult, total, gold: ctx.gold, lines: ctx.lines, shattered };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function fmt(n: number): string {
  if (n >= 1e9) return n.toExponential(2).replace('+', '');
  if (Number.isInteger(n)) return n.toLocaleString('en-US');
  return (Math.round(n * 10) / 10).toLocaleString('en-US');
}
