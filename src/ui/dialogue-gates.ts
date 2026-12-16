// Context gates for character lines: a line that assumes something about the player (a past run, a win, a Collector met
// before, how close the run came) says so with a tag, and is only dealt when the player's situation fits.
//
// A line carries its tags as a prefix in its source string:  `[[runs1]] Back for more? Wonderful.`  or with several,
// comma separated, and `!` to negate:  `[[runs1,!reckoning]] ...`.  A line with no tag assumes nothing and plays for anyone.
// `splitTags` strips the tags when a pool is built, so the exported pools stay plain strings (length limits, duplicate
// checks and bag indices all work on the clean text); the tags travel alongside as `gates[i]`.
//
// The shuffle bag stays a shuffle bag (shuffle-bags.ts): it deals only lines whose gates hold right now, and every
// eligible line plays once before any repeats. Saved bags are indices into the pool, so adding lines at the END of a
// pool keeps old bags valid; a saved bag that no longer fits its pool is dropped there as before.
//
// Rule for new lines: if a line says "again", "last time", "your record", "your best", names a win or a loss, says the
// run came close (or not close), or leans on the Night, the hour or the Reckoning, tag it. See docs/dialogue-audit.md.

import type { Profile } from '../game/profile';

/** What the dialogue may know about the player and the run in front of them. Anything missing counts as "no". */
export interface GateCtx {
  /** Runs finished (the one just ended included, on the fail and win screens). */
  runs?: number;
  wins?: number;
  furthestNight?: number;
  lessonsDone?: number;
  /** The Moon has been beaten in the Reckoning, and how many times she has collected there. */
  reckoningWon?: boolean;
  reckoningLosses?: number;
  /** Markets Wilbur has opened across every run, and offers Glim has made. */
  visits?: number;
  glimSeen?: number;
  /** The run in front of them: its Night, its hour (0 Dusk, 1 Midnight, 2 The Collector), whether it is the Reckoning. */
  night?: number;
  hour?: number;
  reckoning?: boolean;
  /** How much of what was asked the run had (0 to 1, or more), on the fail screen. */
  ratio?: number;
}

export type Gate =
  | 'runs1' | 'runs3' | 'losses1' | 'losses2' | 'wins1' | 'trained'
  | 'returning' | 'glimMet'
  | 'early' | 'late' | 'dusk' | 'reckoning'
  | 'near' | 'far' | 'bust';

interface GateDef {
  ok: (c: GateCtx) => boolean;
  /** One state where the gate holds and one where it does not, for the tests (merged over a neutral base). */
  yes: GateCtx;
  no: GateCtx;
}

export const GATE_DEFS: Record<Gate, GateDef> = {
  runs1: { ok: (c) => (c.runs ?? 0) >= 1, yes: { runs: 1 }, no: { runs: 0 } },
  runs3: { ok: (c) => (c.runs ?? 0) >= 3, yes: { runs: 3 }, no: { runs: 2 } },
  losses1: { ok: (c) => (c.runs ?? 0) - (c.wins ?? 0) >= 1, yes: { runs: 2, wins: 1 }, no: { runs: 1, wins: 1 } },
  losses2: { ok: (c) => (c.runs ?? 0) - (c.wins ?? 0) >= 2, yes: { runs: 3, wins: 1 }, no: { runs: 2, wins: 1 } },
  wins1: { ok: (c) => (c.wins ?? 0) >= 1, yes: { runs: 2, wins: 1 }, no: { runs: 2, wins: 0 } },
  trained: { ok: (c) => (c.lessonsDone ?? 0) >= 1, yes: { lessonsDone: 1 }, no: { lessonsDone: 0 } },
  returning: { ok: (c) => (c.visits ?? 0) >= 2, yes: { visits: 2 }, no: { visits: 1 } },
  glimMet: { ok: (c) => (c.glimSeen ?? 0) >= 2, yes: { glimSeen: 2 }, no: { glimSeen: 1 } },
  early: { ok: (c) => (c.night ?? 1) <= 3, yes: { night: 2 }, no: { night: 6 } },
  late: { ok: (c) => (c.night ?? 1) >= 6, yes: { night: 7 }, no: { night: 2 } },
  dusk: { ok: (c) => (c.hour ?? 0) === 0, yes: { hour: 0 }, no: { hour: 1 } },
  reckoning: { ok: (c) => !!c.reckoning, yes: { reckoning: true }, no: { reckoning: false } },
  near: { ok: (c) => (c.ratio ?? 0) >= 0.6, yes: { ratio: 0.8 }, no: { ratio: 0.2 } },
  far: { ok: (c) => (c.ratio ?? 1) < 0.5, yes: { ratio: 0.2 }, no: { ratio: 0.8 } },
  bust: { ok: (c) => (c.ratio ?? 1) <= 0.15, yes: { ratio: 0 }, no: { ratio: 0.8 } },
};

/** A tag with an optional leading `!`. */
export type GateTag = `${Gate}` | `!${Gate}`;

/** The state of a player who has done nothing yet: what a call that passes no context gets (the strict default). */
export const FRESH: GateCtx = {};

/** One gate tag against a context. */
export function tagHolds(tag: GateTag, c: GateCtx): boolean {
  const neg = tag.startsWith('!');
  const def = GATE_DEFS[(neg ? tag.slice(1) : tag) as Gate];
  return neg ? !def.ok(c) : def.ok(c);
}

/** Whether every tag holds. No tags: the line plays for anyone. */
export function eligible(tags: readonly GateTag[] | undefined, c: GateCtx = FRESH): boolean {
  return !tags?.length || tags.every((t) => tagHolds(t, c));
}

const TAGGED = /^\[\[([!\w,]+)\]\]\s*/;

export interface GatedLines { lines: string[]; gates: GateTag[][] }

/** Strip the `[[tag]]` prefixes from a pool: the clean lines, and each line's tags (empty for an untagged line). */
export function splitTags(raw: readonly string[]): GatedLines {
  const lines: string[] = [], gates: GateTag[][] = [];
  for (const s of raw) {
    const m = TAGGED.exec(s);
    if (!m) { lines.push(s); gates.push([]); continue; }
    const tags = m[1].split(',') as GateTag[];
    for (const t of tags) if (!(t.replace(/^!/, '') in GATE_DEFS)) throw new Error(`Unknown dialogue gate "${t}" in: ${s}`);
    lines.push(s.slice(m[0].length));
    gates.push(tags);
  }
  return { lines, gates };
}

/** A line's `ok` callback for the shuffle bag. */
export const okFor = (gates: readonly GateTag[][] | undefined, c: GateCtx | undefined) => (i: number): boolean => eligible(gates?.[i], c ?? FRESH);

/** The profile's side of a GateCtx. The run's side (night, hour, reckoning, ratio) is added by the caller. */
export function gateCtxFromProfile(p: Pick<Profile, 'runs' | 'wins' | 'furthestNight' | 'lessonsDone' | 'reckoningWon' | 'reckoningLosses' | 'wilbur' | 'glim'>): GateCtx {
  return {
    runs: p.runs, wins: p.wins, furthestNight: p.furthestNight, lessonsDone: p.lessonsDone?.length ?? 0,
    reckoningWon: !!p.reckoningWon, reckoningLosses: p.reckoningLosses ?? 0, visits: p.wilbur?.visits ?? 0, glimSeen: p.glim?.seen ?? 0,
  };
}

/** A player who has seen it all, with a run in hand that fits the "late, close, not in the Reckoning" gates. For tests. */
export const SEASONED: GateCtx = {
  runs: 12, wins: 3, furthestNight: 8, lessonsDone: 8, reckoningWon: false, reckoningLosses: 1, visits: 30, glimSeen: 20, night: 6, hour: 0, reckoning: false, ratio: 0.7,
};
