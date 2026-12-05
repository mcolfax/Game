// Merging two copies of a profile: the one on this computer and the one in Steam Cloud.
//
// Progress here only ever grows (unlocks, achievements, bests, wins), so a merge never needs to pick a winner: it
// keeps everything either copy has. Played on a PC and a Steam Deck without a sync in between? Both sets of
// progress survive. Pure and DOM-free, so it is easy to test.
import { betterDaily } from './daily';
import type { Profile, RunSummary } from './profile';
import { defaultProfile } from './profile';

const union = (a: string[] = [], b: string[] = []): string[] => [...new Set([...a, ...b])];
const maxOf = (a = 0, b = 0): number => Math.max(a, b);

function mergeMax(a: Record<string, number> = {}, b: Record<string, number> = {}): Record<string, number> {
  const out: Record<string, number> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = Math.max(out[k] ?? 0, v);
  return out;
}

function mergeDaily(a: Profile['daily'] = {}, b: Profile['daily'] = {}): Profile['daily'] {
  const out: Profile['daily'] = { ...a };
  for (const [day, mine] of Object.entries(b)) {
    const have = out[day];
    if (!have) { out[day] = mine; continue; }
    const best = betterDaily(mine, have) ? mine : have;
    out[day] = { ...best, attempts: Math.max(have.attempts, mine.attempts) };
  }
  // Same cap as recordDaily: the most recent 60 days.
  for (const k of Object.keys(out).sort().reverse().slice(60)) delete out[k];
  return out;
}

function mergeHistory(a: RunSummary[] = [], b: RunSummary[] = []): RunSummary[] {
  const seen = new Set<string>();
  const out: RunSummary[] = [];
  for (const r of [...a, ...b].sort((x, y) => y.date - x.date)) {
    const key = `${r.date}|${r.seed}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out.slice(0, 25);
}

/** Everything either profile has earned. Never mutates its arguments. */
export function mergeProfiles(a: Profile, b: Profile): Profile {
  const base = defaultProfile();
  const seen = {} as Profile['seen'];
  for (const k of Object.keys(base.seen) as (keyof Profile['seen'])[]) seen[k] = union(a.seen?.[k], b.seen?.[k]);
  return {
    ...base,
    version: 1,
    runs: maxOf(a.runs, b.runs),
    wins: maxOf(a.wins, b.wins),
    furthestNight: maxOf(a.furthestNight, b.furthestNight),
    maxDebtWon: maxOf(a.maxDebtWon, b.maxDebtWon),
    satchelWins: mergeMax(a.satchelWins, b.satchelWins),
    spiritsBought: maxOf(a.spiritsBought, b.spiritsBought),
    fortunesUsed: maxOf(a.fortunesUsed, b.fortunesUsed),
    unlocks: union(a.unlocks, b.unlocks),
    bestTally: maxOf(a.bestTally, b.bestTally),
    onboarded: !!(a.onboarded || b.onboarded),
    lessonsDone: union(a.lessonsDone, b.lessonsDone),
    hintsSeen: union(a.hintsSeen, b.hintsSeen),
    seen,
    maxDebt: Math.max(1, maxOf(a.maxDebt, b.maxDebt)),
    history: mergeHistory(a.history, b.history),
    achievements: union(a.achievements, b.achievements),
    finalesBeaten: union(a.finalesBeaten, b.finalesBeaten),
    daily: mergeDaily(a.daily, b.daily),
    challengesWon: union(a.challengesWon, b.challengesWon),
  };
}

/** Key order and the order of plain lists (unlocks, achievements…) carry no meaning; run history's order does. */
function canonical(p: Profile): string {
  return JSON.stringify(mergeProfiles(p, p), (_k, v) => {
    if (Array.isArray(v)) return v.every((x) => typeof x === 'string') ? [...v].sort() : v;
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
    return v;
  });
}

/** Do the two profiles say the same thing? (Checked after a merge, to skip needless saves and uploads.) */
export function sameProfile(a: Profile, b: Profile): boolean {
  return canonical(a) === canonical(b);
}
