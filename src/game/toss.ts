// Glim's Toss: double or nothing on tonight's tithe. Now and then Glim, the Moon's bookie, turns up in the Night
// Market before the Collector with a two-sided coin. One flip, even odds: heads (the Moon) waives tonight's tithe,
// tails (Glim) doubles it. The player can always say "Not tonight".
//
// It turns up on about one Night in four, at most twice a run, never on Night 1 or the last Night, and never in a
// tutorial, a practice fight, the Reckoning or the Closed Book challenge. Whether it turns up and how the coin lands
// both come from the seed, each on its own stream, so a Toss never shifts the shop, the bag or the Collector, and
// reloading never changes the coin. The tithe itself changes in titheFor() (run.ts), so every "Tithe at dawn" on screen follows the call.
import type { RunState, TossCall } from './types';
import { chance, makeRng, seedFromString } from './rng';
import { NIGHTS, baseTithe } from './run';

/** The chance the Toss turns up on an eligible Night. */
export const TOSS_CHANCE = 0.25;
/** The most times it turns up in one run. */
export const TOSS_MAX = 2;

/** Nights the Toss can turn up on: not the first, not the last, not past it (Endless or the Reckoning). */
export function tossNightOk(night: number): boolean {
  return night > 1 && night < NIGHTS;
}

/** Whether the seed puts the Toss on this Night (before the twice-a-run cap). */
export function tossRolls(seedText: string, night: number): boolean {
  return tossNightOk(night) && chance(makeRng(seedFromString(`${seedText}|toss|${night}`)), TOSS_CHANCE);
}

/** How the coin lands on this Night, for this seed. Fixed by the seed, so a reload cannot change it. */
export function tossFace(seedText: string, night: number): 'heads' | 'tails' {
  return chance(makeRng(seedFromString(`${seedText}|toss-flip|${night}`)), 0.5) ? 'heads' : 'tails';
}

/** Called as the market before the Collector opens: Glim may turn up (not in a challenge that keeps him away). */
export function rollToss(run: RunState): void {
  if (run.hour !== 2 || run.reckoning || run.endless || run.tutorial || run.practice || run.noGlim) return;
  const t = (run.toss ??= { nights: [], calls: {} });
  if (t.nights.includes(run.night) || t.nights.length >= TOSS_MAX) return;
  if (tossRolls(run.seedText, run.night)) t.nights.push(run.night);
}

/** Glim is in this market and the player has not answered yet. */
export function tossOnOffer(run: RunState): boolean {
  return run.phase === 'shop' && run.hour === 2 && !run.reckoning && !!run.toss?.nights.includes(run.night) && !run.toss.calls[run.night];
}

/** What happened to the Toss on a Night: heads, tails, passed, or undefined when there was none (or no answer yet). */
export function tossCall(run: RunState, night = run.night): TossCall | undefined {
  return run.toss?.calls[night];
}

/** Flip the coin: tonight's tithe is waived (heads) or doubled (tails). Returns the face, or null if there is no Toss on offer. */
export function flipToss(run: RunState): 'heads' | 'tails' | null {
  if (!tossOnOffer(run)) return null;
  const face = tossFace(run.seedText, run.night);
  run.toss!.calls[run.night] = face;
  return face;
}

/** "Not tonight": Glim packs the coin away until another Night. Not in On the Hook, where the coin must be flipped. */
export function passToss(run: RunState): boolean {
  if (!tossOnOffer(run) || run.mustBet) return false;
  run.toss!.calls[run.night] = 'pass';
  return true;
}

/** Tonight's tithe either way, for the offer: [as it stands, if heads, if tails]. */
export function tossStakes(run: RunState): [number, number, number] {
  const t = baseTithe(run, run.night);
  return [t, 0, 2 * t];
}
