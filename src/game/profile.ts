// Persistent player profile (unlocks, collection, history) and run save/resume.
// Everything is wrapped so the game still works when storage is unavailable.
import type { RunState } from './types';
import { RUN_VERSION } from './run';
import { DEBTS, SATCHELS, type UnlockStats } from './satchels';

export interface RunSummary {
  date: number;
  seed: string;
  satchelId: string;
  debt: number;
  won: boolean;
  night: number;
  hour: number;
  bestTally: number;
  endless: boolean;
}

export interface Profile extends UnlockStats {
  version: 1;
  runs: number;
  bestTally: number;
  onboarded: boolean; // saw the first-launch welcome
  lessonsDone: string[];
  hintsSeen: string[];
  seen: { spirits: string[]; trinkets: string[]; bosses: string[] };
  /** Highest debt level unlocked for new runs. */
  maxDebt: number;
  history: RunSummary[];
}

const PROFILE_KEY = 'dttm.profile';
const RUN_KEY = 'dttm.run';

export function defaultProfile(): Profile {
  return {
    version: 1, runs: 0, wins: 0, bestTally: 0, furthestNight: 0, maxDebtWon: 0, maxDebt: 1,
    onboarded: false, lessonsDone: [], hintsSeen: [], seen: { spirits: [], trinkets: [], bosses: [] }, history: [],
  };
}

export function loadProfile(): Profile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return defaultProfile();
    const p = { ...defaultProfile(), ...JSON.parse(raw) } as Profile;
    p.seen = { ...defaultProfile().seen, ...p.seen };
    return p;
  } catch {
    return defaultProfile();
  }
}

export function saveProfile(p: Profile): void {
  try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* ignore */ }
}

export function markSeen(p: Profile, kind: keyof Profile['seen'], id: string): boolean {
  if (p.seen[kind].includes(id)) return false;
  p.seen[kind].push(id);
  return true;
}

/** Record that the current run reached a point (furthest night) even before it ends. */
export function noteProgress(p: Profile, run: RunState): void {
  p.furthestNight = Math.max(p.furthestNight, run.night);
  p.bestTally = Math.max(p.bestTally, run.stats.bestTally);
}

/** Returns names of things newly unlocked by this result. */
export function recordRunEnd(p: Profile, run: RunState): string[] {
  const before = new Set(SATCHELS.filter((s) => s.unlocked(p)).map((s) => s.id));
  const beforeDebt = p.maxDebt;
  if (run.endless) {
    // The win was recorded at victory; an endless run only extends that entry.
    noteProgress(p, run);
    const h = p.history[0];
    if (h && h.seed === run.seedText) Object.assign(h, { night: run.night, hour: run.hour, bestTally: run.stats.bestTally, endless: true });
    saveProfile(p);
    return [];
  }
  const won = run.phase === 'victory';
  p.runs++;
  noteProgress(p, run);
  if (won) {
    p.wins++;
    p.maxDebtWon = Math.max(p.maxDebtWon, run.debt);
    p.maxDebt = Math.min(DEBTS.length, Math.max(p.maxDebt, run.debt + 1));
  }
  p.history.unshift({
    date: Date.now(), seed: run.seedText, satchelId: run.satchelId, debt: run.debt, won,
    night: run.night, hour: run.hour, bestTally: run.stats.bestTally, endless: run.endless,
  });
  p.history = p.history.slice(0, 25);
  const unlocked = SATCHELS.filter((s) => s.unlocked(p) && !before.has(s.id)).map((s) => s.name);
  if (p.maxDebt > beforeDebt) unlocked.push(`Debt ${p.maxDebt}: ${DEBTS[p.maxDebt - 1].name}`);
  saveProfile(p);
  return unlocked;
}

export function saveRun(run: RunState): void {
  try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch { /* ignore */ }
}

export function loadRun(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_KEY);
    if (!raw) return null;
    const run = JSON.parse(raw) as RunState;
    if (run.version !== RUN_VERSION) return null;
    return run;
  } catch {
    return null;
  }
}

export function clearRun(): void {
  try { localStorage.removeItem(RUN_KEY); } catch { /* ignore */ }
}
