import type { RunState } from './types';
import { BOSSES, RECKONING_IDS } from './bosses';
import { NIGHTS, startHour } from './run';

/**
 * Practice seeds: typing "@FOG" (or "@ECLIPSE", "@MOON", "@RECKONING"…) as the seed jumps straight to that fight, so any
 * Collector or the Moon's duel can be tried without playing up to it (no URL or console needed, e.g. on a Steam Deck).
 * A practice run records nothing: no wins, no ledger, no unlocks, no achievements.
 */
const ALIASES: Record<string, string> = {
  moon: 'moon_herself', blood: 'blood_moon', principal: 'reck_principal', reckoning: 'reck_principal',
  vig: 'reck_interest', penalty: 'reck_penalty', monk: 'hollow_monk', ink: 'ink_thief', mirror: 'crooked', widow: 'ash',
  warden: 'corners', tax: 'tax_man', toll: 'toll_keeper', guest: 'masked_guest', star: 'star_eater',
};

/** The Collector or Reckoning round a seed names, or null for an ordinary seed. */
export function practiceTarget(seedText: string): string | null {
  if (!seedText.startsWith('@')) return null;
  const key = seedText.slice(1).trim().toLowerCase().replace(/[\s-]+/g, '_');
  const id = ALIASES[key] ?? key;
  return BOSSES.some((b) => b.id === id) ? id : null;
}

/** Every practice seed, for the help text. */
export function practiceSeeds(): string[] {
  return ['@reckoning', '@vig', '@penalty', '@moon', '@eclipse', '@blood', ...BOSSES.filter((b) => !b.reckoning && !b.finale).map((b) => '@' + b.id)];
}

export function beginPractice(run: RunState, bossId: string): void {
  const boss = BOSSES.find((b) => b.id === bossId)!;
  run.practice = true;
  run.bossId = bossId;
  run.hour = boss.reckoning ? (RECKONING_IDS as readonly string[]).indexOf(bossId) : 2;
  run.night = boss.reckoning ? NIGHTS + 1 : boss.finale ? NIGHTS : 1;
  if (boss.reckoning) run.reckoning = true;
  startHour(run);
  run.bossId = bossId;
}
