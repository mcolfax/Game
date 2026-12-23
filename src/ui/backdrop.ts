// What stands behind a round: the lantern-lit street under tonight's weather (street.ts), or a Collector's painting
// (loom-bg.ts). The paintings open with the first win: from then on a Collector brings their own, and the ones the
// player owns (every Collector they have met) can be shuffled through all the other rounds too. Settings > Display.
import type { Profile } from '../game/profile';
import type { RunState } from '../game/types';
import { activeBoss } from '../game/run';
import { COLLECTOR_PAINTINGS } from './collector-paintings';

export type Backdrop = 'weather' | 'collectors' | 'shuffle';
export const isBackdrop = (v: unknown): v is Backdrop => v === 'weather' || v === 'collectors' || v === 'shuffle';

export const WEATHERS = ['fireflies', 'drizzle', 'petals', 'lanterns', 'fog', 'rain', 'snow', 'ash'] as const;
export type Weather = (typeof WEATHERS)[number];
/** A Night's weather. Endless goes round again after the eighth. */
export const weatherFor = (night: number): Weather => WEATHERS[(Math.max(1, Math.floor(night) || 1) - 1) % WEATHERS.length];

export const backdropsOpen = (p: Pick<Profile, 'wins'>): boolean => p.wins >= 1;

/** The win that has just opened the paintings: the end screen tells the player (views-game.ts). */
export const firstWin = (r: Pick<RunState, 'phase' | 'endless' | 'reckoning' | 'tutorial' | 'practice'>, p: Pick<Profile, 'wins'>): boolean =>
  r.phase === 'victory' && p.wins === 1 && !r.endless && !r.reckoning && !r.tutorial && !r.practice;

/** The paintings a player owns, in the order they met the Collectors. None before the first win. */
export function ownedBackdrops(p: Pick<Profile, 'wins' | 'seen'>): string[] {
  return backdropsOpen(p) ? [...new Set(p.seen.bosses)].filter((id) => Object.hasOwn(COLLECTOR_PAINTINGS, id)) : [];
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The painting shuffled into a round. The whole set is dealt out before any comes back, in an order of the run's own, so a
 *  redraw or a reload never changes it, and two rounds running never share one (while there are two to choose from). */
export function shuffledBackdrop(owned: string[], seed: string, night: number, hour: number): string {
  const n = owned.length;
  if (!n) return '';
  const deal = (lap: number) => [...owned].sort((a, b) => hash(`${seed}|${lap}|${a}`) - hash(`${seed}|${lap}|${b}`) || (a < b ? -1 : 1));
  const k = (Math.max(1, night) - 1) * 3 + hour, lap = Math.floor(k / n);
  const now = deal(lap);
  if (lap && n > 1 && deal(lap - 1)[n - 1] === now[0]) now.push(now.shift()!);
  return now[k % n];
}

/** The painting shuffled into Dusk (0) or Midnight (1): not the one tonight's Collector is about to bring, and not the same
 *  one twice in a night, while there are others to choose from. */
function tonight(owned: string[], r: Pick<RunState, 'seedText' | 'night' | 'bossId'>, hour: number): string {
  const dealt = [hour, 2, 1 - hour].map((h) => shuffledBackdrop(owned, r.seedText, r.night, h)).concat(owned);
  const dusk = hour === 1 ? tonight(owned, r, 0) : '';
  return dealt.find((id) => id !== r.bossId && id !== dusk) ?? dealt.find((id) => id !== r.bossId) ?? dealt[0] ?? '';
}

/** The Collector whose painting stands behind this round, or '' for the street. */
export function backdropFor(r: RunState, p: Pick<Profile, 'wins' | 'seen'>, pick: Backdrop, hour = r.hour): string {
  if (r.reckoning) return hour === r.hour ? activeBoss(r)?.id ?? '' : ''; // the Moon's own rounds always have hers
  if (r.tutorial || !backdropsOpen(p) || pick === 'weather') return '';
  if (hour === 2) return r.bossId;
  return pick === 'shuffle' ? tonight(ownedBackdrops(p), r, hour) : '';
}
