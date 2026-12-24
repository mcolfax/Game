import type { Face, LineDef, LineResult, PatternId, RunState, ScoreCtx, ScoreEvent, Src, Tile, Tone } from './types';
import { LINES, PATTERNS, PATTERN_ORDER, evaluateLine, patternValue, plainFaces, type LineRules } from './patterns';
import { TRINKET_BY_ID, copyTarget } from './trinkets';
import { SPIRIT_BY_ID, type SpiritDef } from './spirits';
import { chance } from './rng';
import { activeBoss, activeTrinkets, copyRun, deadCells, handFace, isSealed, place, playedThisRound, tollFor, turnedGrid } from './run';
import { challengeOf } from './challenges';
import { LOOM_PATTERN_BY_ID, findLoomPatterns, type LoomPatternId } from './loom-patterns';

export interface ScoreResult {
  events: ScoreEvent[];
  chips: number;
  mult: number;
  total: number;
  gold: number;
  lines: LineResult[];
  /** Complete lines the Tally read, scoring or not (a line the Collector blanks is not read). */
  read: number;
  shattered: number[]; // tile ids of glass tiles that broke
  /** The Toll Keeper's toll this Tally pays (0 when it could not be paid, and the Tally scored half). */
  toll?: number;
  /** Secret Loom patterns this Tally made. */
  loom: LoomPatternId[];
}

/** The Parrot: what share of its bonus a pattern pays when `before` lines of this round have already made it. */
export function repeatShare(before: number): number {
  return 0.5 ** before;
}

/** Lucky: 1 in 5 for +20 Mult, 1 in 15 for $8, each time it scores. Iron: ×1.5 Mult while held at the Tally. */
export const ROOT_STEP = 10;
/** What a Rooted tile adds each time it scores this Tally. */
export const rootChips = (t: Tile): number => ROOT_STEP * ((t.rootN ?? 0) + 1);
export const LUCKY_MULT = 20;
export const LUCKY_MULT_ODDS = 1 / 5;
export const LUCKY_GOLD = 8;
export const LUCKY_GOLD_ODDS = 1 / 15;
export const IRON_X = 1.5;

export function tileChips(t: Tile): number {
  return t.suit === 'omen' ? 5 : t.rank;
}

/** All faces a tile may count as (spirits can be partially or fully wild). */
export function tileFaces(t: Tile): Face[] {
  const def = t.spirit ? SPIRIT_BY_ID[t.spirit.id] : undefined;
  return def?.faces ? def.faces(t.spirit!.level) : plainFaces(t);
}

/** The rule-benders on the rack (a copy by Rubbing Paper does not bend: the rule is the trinket's, not its scoring). */
export function lineRules(run: RunState): LineRules {
  const r: LineRules = {};
  for (const t of activeTrinkets(run)) {
    const b = TRINKET_BY_ID[t.id]?.bend;
    if (b) r[b] = true;
  }
  return r;
}

export interface LinePreview {
  line: LineDef;
  disabled: boolean;
  pattern: PatternId | null;
  full: boolean;
  /** The Parrot: lines of this round that made the same pattern before this one (its bonus pays repeatShare of it). */
  repeat: number;
}

/** Cheap, side-effect free look at what each line currently makes. */
export function previewLines(run: RunState): LinePreview[] {
  const boss = activeBoss(run);
  const rules = lineRules(run);
  const seen = new Map<PatternId, number>();
  const played = playedThisRound(run);
  const dead = deadCells(run);
  // The Carousel: the tags read the Loom as it will be after the turn.
  const grid = boss?.ringTurn ? turnedGrid(run.grid) : run.grid;
  return LINES.map((line) => {
    const tiles = line.cells.map((c) => (dead.has(c) ? null : grid[c]));
    const full = tiles.every((t) => t !== null);
    const disabled = !!boss?.lineDisabled?.(line, run);
    const ev = full ? evaluateLine(tiles as Tile[], tileFaces, rules) : null;
    let repeat = 0;
    if (boss?.repeatsHalve && ev && !disabled) { repeat = seen.get(ev.pattern) ?? played[ev.pattern] ?? 0; seen.set(ev.pattern, repeat + 1); }
    return { line, disabled, full, pattern: ev?.pattern ?? null, repeat };
  });
}

interface OnBoard {
  tile: Tile;
  cell: number;
  def: SpiritDef;
}

/**
 * Score the current grid. Produces an ordered event list (for the UI to animate)
 * and the final result. Mutates scaling counters, pattern levels (Star Chart) and
 * consumes RNG; does not touch score/gold/grid — see applyTally in run.ts.
 *
 * Order: lines (rows, columns, diagonals) → per line: pattern value, then each tile
 * (number, enhancement, edition, its own ability, spirit auras, trinkets) → line
 * reactions → spirits held in hand → spirits on the Loom → trinkets (edition first).
 */
/** `secret: false` leaves out the secret Loom patterns (the bot's optimistic look at a Loom filled with wild tiles). */
export function scoreTally(run: RunState, opts: { secret?: boolean } = {}): ScoreResult {
  const boss = activeBoss(run);
  // The Carousel: the outer tiles ride one step clockwise before the Loom is read. On the real run the turn is for good
  // (the tiles stay where they rode to); the projection scores a copy, so it only looks.
  if (boss?.ringTurn) run.grid = turnedGrid(run.grid);
  // Rubbing Paper scores as the trinket to its right: that trinket's scoring on a throwaway copy of its counters (so a
  // copied Snowball does not grow twice), under the Paper's own uid and edition.
  const rack = activeTrinkets(run);
  const trinkets = rack.map((t) => {
    const def = TRINKET_BY_ID[t.id];
    if (!def.copies) return { t, def };
    const src = copyTarget(rack, t.uid);
    return src ? { t: { ...src, uid: t.uid, edition: t.edition }, def: TRINKET_BY_ID[src.id] } : { t, def };
  });
  const spirits: OnBoard[] = [];
  // The Ferryman's fare and the Masked Guest's impostors score nothing: their lines read as open.
  const dead = deadCells(run);
  run.grid.forEach((tile, cell) => {
    if (tile?.spirit && !boss?.noSpirits && !dead.has(cell)) spirits.push({ tile, cell, def: SPIRIT_BY_ID[tile.spirit.id] });
  });
  const held = boss?.noSpirits ? [] : run.hand.filter((t) => t.spirit);
  const plain = !!boss?.plainTiles;
  const events: ScoreEvent[] = [];

  const ctx: ScoreCtx = {
    run,
    chips: 0,
    mult: 0,
    gold: 0,
    lines: [],
    events,
    emptyCells: run.grid.filter((c, i) => c === null && !isSealed(run, i)).length,
    isLastTally: run.talliesLeft === 1,
    blessed: null,
    paidOnce: new Set(),
    plain,
    addChips(n, src) { ctx.chips += n; push(`+${fmt(n)}`, 'chips', src); },
    addMult(n, src) { ctx.mult += n; push(`+${fmt(n)} Mult`, 'mult', src); },
    xMult(n, src) { ctx.mult = round2(ctx.mult * n); push(`×${fmtX(n)} Mult`, 'xmult', src); },
    addGold(n, src) { ctx.gold += n; push(`+$${n}`, 'gold', src); },
    note(text, src) { push(text, 'info', src); },
  };

  function push(text: string, tone: Tone, src: Src, pattern?: PatternId) {
    events.push({ ...src, text, tone, chips: ctx.chips, mult: ctx.mult, gold: ctx.gold, pattern });
  }

  for (const { t, def } of trinkets) def.onStart?.(ctx, t);

  const glassScored = new Set<number>();

  const scoreTile = (tile: Tile, face: Face, cell: number, line: LineResult) => {
    ctx.addChips(tileChips(tile), { cell });
    if (tile.seal === 'gold' && !plain && !ctx.paidOnce.has(`s${tile.id}`)) { ctx.paidOnce.add(`s${tile.id}`); ctx.addGold(2, { cell, fx: 'seal-gold' }); }
    if (!plain) switch (tile.enh) {
      case 'inked': ctx.addChips(20, { cell }); break;
      case 'ember': ctx.addMult(4, { cell }); break;
      case 'glass': ctx.xMult(1.5, { cell, fx: 'glass' }); glassScored.add(tile.id); break;
      // Rooted: +10 Chips for this Tally and +10 more for each Tally it has already stayed on the Loom this round.
      case 'rooted': ctx.addChips(rootChips(tile), { cell, fx: 'root' }); break;
      // Lucky: two rolls each time it scores (the RNG is the run's, so the live projection shows what the Tally will roll).
      case 'lucky':
        if (chance(run.rng, LUCKY_MULT_ODDS)) ctx.addMult(LUCKY_MULT, { cell, fx: 'lucky' });
        if (chance(run.rng, LUCKY_GOLD_ODDS)) ctx.addGold(LUCKY_GOLD, { cell, fx: 'lucky' });
        break;
      case 'gilded':
        if (!ctx.paidOnce.has(`g${tile.id}`)) { ctx.paidOnce.add(`g${tile.id}`); ctx.addGold(1, { cell }); }
        break;
    }
    if (!plain) switch (tile.edition) {
      case 'gilt': ctx.addChips(40, { cell, fx: 'ed-gilt' }); break;
      case 'lacquer': ctx.addMult(8, { cell, fx: 'ed-lacquer' }); break;
      case 'moonlit': ctx.xMult(1.5, { cell, fx: 'ed-moonlit' }); break;
    }
    if (tile.spirit && !boss?.noSpirits) SPIRIT_BY_ID[tile.spirit.id].onScored?.(ctx, tile, cell, line);
    for (const s of spirits) s.def.aura?.(ctx, s.tile, s.cell, tile, cell);
    for (const { t, def } of trinkets) def.onTile?.(ctx, t, tile, face, cell);
  };

  const rules = lineRules(run);
  const seenPatterns = new Map<PatternId, number>();
  const played = playedThisRound(run);
  const flatAll = !!(boss?.flatLevels || challengeOf(run)?.flatLevels);
  const eaten = boss?.eatsTopPattern ? topPattern(run) : null;
  let read = 0;
  for (const line of LINES) {
    if (boss?.lineDisabled?.(line, run)) continue;
    const tiles = line.cells.map((c) => (dead.has(c) ? null : run.grid[c]));
    if (tiles.some((t) => t === null)) continue;
    read++;
    const ev = evaluateLine(tiles as Tile[], tileFaces, rules);
    if (!ev) continue;
    // The Parrot: each time a pattern scores this round, its bonus pays half what it paid the time before.
    const repeat = boss?.repeatsHalve ? seenPatterns.get(ev.pattern) ?? played[ev.pattern] ?? 0 : 0;
    if (boss?.repeatsHalve) seenPatterns.set(ev.pattern, repeat + 1);
    const res: LineResult = { line, pattern: ev.pattern, tiles: tiles as Tile[], faces: ev.faces };
    ctx.lines.push(res);
    const before = { chips: ctx.chips, mult: ctx.mult };

    const full = patternValue(ev.pattern, flatAll || ev.pattern === eaten ? 1 : run.levels[ev.pattern]);
    const share = repeatShare(repeat);
    const pv = repeat ? { chips: Math.floor(full.chips * share), mult: round2(full.mult * share) } : full;
    if (repeat) push(`${PATTERNS[ev.pattern].name} again: ${['', 'half', 'a quarter', 'an eighth'][repeat] ?? `1/${2 ** repeat}`} pay`, 'info', { lineId: line.id });
    const lineTimes = 1
      + trinkets.reduce((a, { def }) => a + (def.retriggerLine?.(res) ?? 0), 0)
      + spirits.reduce((a, s) => a + (s.def.lineTimes?.(s.tile, s.cell, res) ?? 0), 0);
    for (let k = 0; k < lineTimes; k++) {
      ctx.chips += pv.chips;
      ctx.mult += pv.mult;
      push(PATTERNS[ev.pattern].name, 'pattern', { lineId: line.id }, ev.pattern);
    }

    res.tiles.forEach((tile, i) => {
      const cell = line.cells[i];
      const face = res.faces[i];
      const times = 1
        + (!plain && tile.edition === 'eclipse' ? 1 : 0)
        + (!plain && tile.seal === 'vermilion' ? 1 : 0)
        + trinkets.reduce((a, { def }) => a + (def.retriggerTile?.(tile, face, cell) ?? 0), 0)
        + spirits.reduce((a, s) => a + (s.def.retrigger?.(s.tile, s.cell, tile, cell) ?? 0), 0);
      for (let k = 0; k < times; k++) {
        const n0 = events.length;
        scoreTile(tile, face, cell, res);
        if (k === 0 && tile.spirit && n0 < events.length && tileFaces(tile).length > 1) events[n0].wildAs = face.suit;
        if (k > 0) {
          for (let j = n0; j < events.length; j++) events[j].again = true;
          // The first repeat gets its own signature: the Eclipse moon, or the Vermilion stamp.
          if (k === 1 && n0 < events.length && !events[n0].fx && !plain) events[n0].fx = tile.edition === 'eclipse' ? 'ed-eclipse' : tile.seal === 'vermilion' ? 'seal-vermilion' : undefined;
        }
      }
    });

    for (const s of spirits) s.def.onLine?.(ctx, s.tile, s.cell, res);
    for (const { t, def } of trinkets) def.onLine?.(ctx, t, res);
    res.chips = ctx.chips - before.chips;
    res.mult = ctx.mult - before.mult;
  }

  // Secret Loom patterns: the whole Loom, read once the lines are done.
  const loom = opts.secret === false ? [] : findLoomPatterns(run.grid.map((t, c) => (dead.has(c) ? null : t)), ctx.lines, tileFaces);
  for (const id of loom) {
    const lp = LOOM_PATTERN_BY_ID[id];
    ctx.chips += lp.chips;
    ctx.mult += lp.mult;
    events.push({ text: lp.name, tone: 'pattern', chips: ctx.chips, mult: ctx.mult, gold: ctx.gold, loom: id });
    ctx.xMult(lp.x, {});
  }

  // Iron tiles kept in hand: ×1.5 each, before held Spirits.
  if (!plain) for (const h of run.hand) if (h.enh === 'iron') ctx.xMult(IRON_X, { handTileId: h.id, fx: 'iron' });
  for (const h of held) SPIRIT_BY_ID[h.spirit!.id].onHeld?.(ctx, h);
  for (const s of spirits) s.def.onEnd?.(ctx, s.tile, s.cell);

  for (const { t, def } of trinkets) {
    const src = { trinketUid: t.uid };
    if (t.edition === 'gilt') ctx.addChips(40, src);
    else if (t.edition === 'lacquer') ctx.addMult(8, src);
    else if (t.edition === 'moonlit') ctx.xMult(1.5, src);
    def.onEnd?.(ctx, t);
  }

  if (boss?.scoreMult) ctx.xMult(boss.scoreMult, {});
  // The Toll Keeper: paid from the purse as it stood before this Tally; a Tally that can't pay in full scores half.
  const toll = tollFor(run);
  const tollPaid = toll && run.gold >= toll ? toll : 0;
  if (toll && !tollPaid && ctx.lines.length) {
    ctx.mult = round2(ctx.mult * 0.5);
    push(`Toll unpaid ($${toll}): half`, 'info', {});
  }

  const shattered: number[] = [];
  const glassSafe = spirits.some((s) => s.def.protectsGlass);
  if (!glassSafe) {
    for (const id of glassScored) {
      if (chance(run.rng, challengeOf(run)?.glassBreak ?? 0.25)) {
        shattered.push(id);
        const cell = run.grid.findIndex((g) => g?.id === id);
        push('Shattered!', 'info', { cell });
      }
    }
  }

  const total = Math.floor(ctx.chips * Math.max(ctx.mult, ctx.lines.length ? 1 : 0));
  return { events, chips: ctx.chips, mult: ctx.mult, total, gold: ctx.gold, lines: ctx.lines, read, shattered, toll: tollPaid, loom };
}

/** The pattern with the highest level (the first in pattern order on a tie), if any is above 1. */
export function topPattern(run: RunState): PatternId | null {
  let best: PatternId | null = null;
  for (const p of PATTERN_ORDER) if (run.levels[p] > 1 && (!best || run.levels[p] > run.levels[best])) best = p;
  return best;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function fmtX(n: number): string {
  return Number.isInteger(n) ? `${n}` : `${round2(n)}`;
}

export function fmt(n: number): string {
  if (n >= 1e12) return n.toExponential(2).replace('+', '');
  if (Number.isInteger(n)) return n.toLocaleString('en-US');
  return (Math.round(n * 10) / 10).toLocaleString('en-US');
}

/**
 * Score the Loom as it stands without changing the run (for the live projection and the bot).
 * Random effects (Loaded Die, Ghost Gambler, glass) use the same RNG draw the real Tally would
 * make next, so the projection matches unless something else consumes randomness first.
 */
export function projectTally(run: RunState, opts: { secret?: boolean } = {}): ScoreResult {
  // Scored on a copy, so nothing a Tally changes (growing Spirits and trinkets, pattern levels, the RNG, Fortunes) can
  // leak into the real run, whatever new effect is added later (copyRun keeps shared tiles shared).
  return scoreTally(copyRun(run), opts);
}

/**
 * What a Tally would score with this hand tile placed by picking `cell` (null if it cannot go there), for the placement
 * preview. The tile is really placed, on a copy: it leaves the hand (so an Iron tile or a held Spirit stops counting),
 * its "when placed" effects happen, and the hand draws back up.
 *
 * Two things the player cannot know yet are left out. A tile drawn to replace it is a blank: it counts as a tile in hand,
 * but what it is stays unsaid. And the Masked Guest's false faces hold: a masked Spirit previews as the plain tile it
 * pretends to be, so its held effect goes on counting, as it does in the total for the Loom as it stands.
 */
export function projectPlacement(run: RunState, handIdx: number, cell: number): ScoreResult | null {
  const copy = copyRun(run);
  const real = copy.hand[handIdx];
  if (!real) return null;
  const shown = handFace(copy, real);
  copy.hand[handIdx] = shown;
  // A wager Glim has yet to offer does not ride: the offer comes once the tile is down, and may be passed.
  if (copy.wager?.cur?.state === 'waiting') copy.wager.cur = null;
  if (!place(copy, handIdx, cell)) return null;
  const known = new Set(run.hand.map((t) => t.id));
  copy.hand = copy.hand.map((t): Tile => (known.has(t.id) ? t : { id: t.id, suit: 'omen', rank: 0, enh: 'none', edition: 'base' }));
  if (shown !== real && real.spirit) {
    const blank = copy.hand.findIndex((t) => !known.has(t.id));
    copy.hand.splice(blank < 0 ? copy.hand.length : blank, blank < 0 ? 0 : 1, real); // (in a drawn tile's place, so the hand is no bigger)
  }
  return scoreTally(copy);
}
