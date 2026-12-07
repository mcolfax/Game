// What each Collector says when you send them home, and what they no longer hold over you.
// Shown on the "Collector paid" sheet after every night, and on the final win for the last Night's Collector.

import { seedFromString } from '../game/rng';
import { COLLECTOR_EXIT_MORE } from './collector-exit-more';

export interface CollectorExit { say: string; lifted: string }

export const COLLECTOR_EXIT: Record<string, CollectorExit> = {
  tax_man: { say: 'Paid in full. I will file this under regrettable.', lifted: 'The center cell is open again.' },
  fog: { say: 'The fog lifts. You always did see too much.', lifted: 'Your suits are no longer hidden in your hand.' },
  ox: { say: 'One Tally fewer, and still you won. Bah.', lifted: 'You have all your Tallies back.' },
  weaver: { say: 'Cross my diagonals, would you. Fine.', lifted: 'Diagonal lines score again.' },
  glutton: { say: 'I would have eaten you whole. Next time.', lifted: 'Your hand is back to full size.' },
  thief: { say: 'I only wanted your favorite trinket. Keep it.', lifted: 'Your leftmost trinket works again.' },
  crooked: { say: 'In my mirror you lost. Out here, apparently not.', lifted: 'Rows score again.' },
  ash: { say: 'No burns, no mercy, and still you walked. Cold.', lifted: 'Your Burns are back.' },
  hollow_monk: { say: 'Empty hands, empty halls. Go.', lifted: 'Spirit Tile abilities work again.' },
  ink_thief: { say: 'Plain tiles, plain fate. Yours is anything but.', lifted: 'Enhancements, Editions and Seals count again.' },
  gate: { say: 'The gate stands open. Do not make me regret it.', lifted: 'Columns score again.' },
  sleeper: { say: 'Wake me when you are less annoying.', lifted: 'Your patterns are back at their true levels.' },
  spider: { say: 'My four threads, cut clean. Enjoy the rest of the web.', lifted: 'Every line scores again, not only the four through the center.' },
  tide: { say: 'The water goes out. It always comes back, mind.', lifted: 'Your hand stays put after a Tally.' },
  ferryman: { say: 'Cross free, then. Just this once.', lifted: 'Burns cost nothing again.' },
  wanderer: { say: 'A lighter hand, a thinner purse. You still crossed.', lifted: 'Your hand size and your Burn are back.' },
  toll_keeper: { say: 'Toll waived. Do not tell the others.', lifted: 'Tallies cost nothing again.' },
  parrot: { say: 'Squawk. Paid. Paid. Paid.', lifted: 'Patterns can score more than once a Tally again.' },
  miser: { say: 'You kept the interest? Impossible.', lifted: 'Interest and scoring gold pay out again.' },
  hawker: { say: 'A full Loom, and you filled it. Fine. Take your coin.', lifted: 'You can Tally before the Loom is full again.' },
  juggler: { say: 'Too many tiles, too few Tallies. You juggled well.', lifted: 'Your hand and your Tallies are back to normal.' },
  funhouse: { say: 'Up is down, left is right. And still you won.', lifted: 'The Loom is the right way round again.' },
  masked_guest: { say: 'Behind the mask, the same old tiles.', lifted: 'Spirit Tiles show their faces again.' },
  star_eater: { say: 'I devoured your best pattern. You made another.', lifted: 'Your top pattern scores at its true level.' },
  corners: { say: 'One corner sealed, and you used the other eight.', lifted: 'The sealed corner is open again.' },
  // The three Collectors that can come for the last Night.
  moon_herself: { say: 'Well woven, little debtor. Dawn is yours. I was only ever the night.', lifted: 'Lines that scored in your last Tally no longer rest.' },
  eclipse: { say: 'The dark was only ever a lid. Lift it. Go.', lifted: 'The center cell is open and your suits show again.' },
  blood_moon: { say: 'Level one, and still you climbed. Take the morning. It was always yours.', lifted: 'Your patterns score at their true levels and your leftmost trinket works.' },
};

const FALLBACK: CollectorExit = { say: 'Paid. Go.', lifted: 'Their rule no longer holds.' };

/** Every line a Collector may say on being sent home: the original first, then the rest. */
export const collectorSayPool = (id: string): string[] => [(COLLECTOR_EXIT[id] ?? FALLBACK).say, ...(COLLECTOR_EXIT_MORE[id] ?? [])];

/**
 * What a Collector says on being sent home. `key` (the run's seed and the night) picks the line, so it is stable while the
 * sheet is rebuilt and after a reload, and different from one run or night to the next. With no key it is the original line.
 */
export function collectorExit(id: string, key = ''): CollectorExit {
  const base = COLLECTOR_EXIT[id] ?? FALLBACK;
  if (!key) return base;
  const pool = collectorSayPool(id);
  return { ...base, say: pool[seedFromString(`${key}|${id}`) % pool.length] };
}
