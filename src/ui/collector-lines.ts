// What each Collector says when you send them home, and what they no longer hold over you.
// Shown on the "Collector paid" sheet after every night, and on the final win for the last Night's Collector.
// Lines are dealt from saved shuffle bags, and a Collector paid on the last Tally or twice over often says so.

import type { RunState } from '../game/types';
import { COLLECTOR_EXIT_MORE, COLLECTOR_EXIT_CLOSE, COLLECTOR_EXIT_CRUSHED } from './collector-exit-more';

export interface CollectorExit { say: string; lifted: string }

export const COLLECTOR_EXIT: Record<string, CollectorExit> = {
  tax_man: { say: 'Paid in full. I will file this under regrettable.', lifted: 'Every cell is open again.' },
  fog: { say: 'The fog lifts. You always did see too much.', lifted: 'Your suits are no longer hidden in your hand.' },
  ox: { say: 'One Tally fewer, and still you won. Bah.', lifted: 'You have all your Tallies back.' },
  weaver: { say: 'Cross my diagonals, would you. Fine.', lifted: 'Diagonal lines score again.' },
  glutton: { say: 'I would have eaten you whole. Next time.', lifted: 'Your hand is back to full size.' },
  thief: { say: 'I only wanted your favorite trinket. Keep it.', lifted: 'Your trinkets all work again.' },
  crooked: { say: 'In my mirror you lost. Out here, apparently not.', lifted: 'Rows score again.' },
  ash: { say: 'No burns, no mercy, and still you walked. Cold.', lifted: 'Your Burns are back.' },
  hollow_monk: { say: 'Empty hands, empty halls. Go.', lifted: 'Spirit Tile abilities work again.' },
  ink_thief: { say: 'Plain tiles, plain fate. Yours is anything but.', lifted: 'Enhancements, Editions and Seals count again.' },
  gate: { say: 'The gate stands open. Do not make me regret it.', lifted: 'Columns score again.' },
  sleeper: { say: 'Wake me when you are less annoying.', lifted: 'Your patterns are back at their true levels.' },
  spider: { say: 'My four threads, cut clean. Enjoy the rest of the web.', lifted: 'Every line scores again, not only the four through the center.' },
  carousel: { say: 'The music stops. Your tiles may stay where you put them. For now.', lifted: 'Your tiles stay where you put them again.' },
  ferryman: { say: 'No fare tonight. Cross free, then. Just this once.', lifted: 'Your highest tile scores again.' },
  wanderer: { say: 'A lighter hand, a thinner purse. You still crossed.', lifted: 'Your hand size and your Burn are back.' },
  toll_keeper: { say: 'Toll waived. Do not tell the others.', lifted: 'Tallies cost nothing again.' },
  parrot: { say: 'Squawk. Paid. Paid. Paid.', lifted: 'Repeated patterns pay in full again.' },
  miser: { say: 'You carried all that gold and still paid? Impossible.', lifted: 'The debt no longer grows with your purse.' },
  hawker: { say: 'Every cell in its turn, and still you found the bargain. Fine. Take your coin.', lifted: 'You choose the cell again.' },
  juggler: { say: 'Too many tiles, too few Tallies. You juggled well.', lifted: 'Your hand and your Tallies are back to normal.' },
  funhouse: { say: 'Up is down, left is right. And still you won.', lifted: 'The Loom is the right way round again.' },
  masked_guest: { say: 'Every false face, found out. How rude. How splendid.', lifted: 'The impostors are gone, and Spirit Tiles show their true faces again.' },
  star_eater: { say: 'I devoured your best pattern. You made another.', lifted: 'Your top pattern scores at its true level.' },
  corners: { say: 'One corner sealed, and you used the other eight.', lifted: 'The sealed corner is open again.' },
  // The three Collectors that can come for the last Night.
  moon_herself: { say: 'Well woven, little debtor. Dawn is yours. I was only ever the night.', lifted: 'Lines that scored in your last Tally no longer rest.' },
  eclipse: { say: 'The dark was only ever a lid. Lift it. Go.', lifted: 'The center cell is open and your suits show again.' },
  blood_moon: { say: 'Level one, and still you climbed. Take the morning. It was always yours.', lifted: 'Your patterns score at their true levels and your trinkets all work.' },
};

const FALLBACK: CollectorExit = { say: 'Paid. Go.', lifted: 'Their rule no longer holds.' };

/** Every line a Collector may say on being sent home: the original first, then the rest. */
export const collectorSayPool = (id: string): string[] => [(COLLECTOR_EXIT[id] ?? FALLBACK).say, ...(COLLECTOR_EXIT_MORE[id] ?? [])];

/** How the Collector was paid: with the round's last Tally ('close'), twice over or more ('crushed'), or neither. */
export type CollectorMood = 'close' | 'crushed' | '';

export function collectorMood(r: { score: number; target: number; talliesLeft: number }): CollectorMood {
  if (r.score >= r.target * 2) return 'crushed';
  return r.talliesLeft <= 0 ? 'close' : '';
}

/** The lines kept for one way of being paid. Empty for no mood, or a Collector with none. */
export const collectorMoodPool = (id: string, mood: CollectorMood): string[] =>
  (mood === 'close' ? COLLECTOR_EXIT_CLOSE[id] : mood === 'crushed' ? COLLECTOR_EXIT_CRUSHED[id] : undefined) ?? [];

/** The Collector's original line and the rule they no longer hold over you. */
export const collectorExit = (id: string): CollectorExit => COLLECTOR_EXIT[id] ?? FALLBACK;

// ---------- the shuffle bag ----------
// As everyone's lines do: every line in a pool plays once before any repeats, a new bag never opens on the line played
// last, and the bags are saved, so a Collector met again in a later run says something new.

type Bag = { rest: number[]; last: number };
const BAGS_KEY = 'dttm.collectortalk';
let bags: Record<string, Bag> | null = null;

const poolFor = (key: string): string[] => {
  const [id, mood = ''] = key.split(':');
  return mood ? collectorMoodPool(id, mood as CollectorMood) : COLLECTOR_EXIT[id] ? collectorSayPool(id) : [];
};

function loadBags(): Record<string, Bag> {
  if (bags) return bags;
  bags = {};
  try {
    const raw = JSON.parse(localStorage.getItem(BAGS_KEY) ?? '{}') as Record<string, Bag>;
    for (const [key, b] of Object.entries(raw)) {
      const size = poolFor(key).length;
      // Ignore a saved bag that no longer matches its pool (lines were added or removed).
      if (size && Array.isArray(b?.rest) && b.rest.every((i) => Number.isInteger(i) && i >= 0 && i < size)
        && Number.isInteger(b.last) && b.last < size) bags[key] = { rest: [...b.rest], last: b.last };
    }
  } catch { /* no storage, or nothing saved */ }
  return bags;
}
function saveBags(): void {
  try { localStorage.setItem(BAGS_KEY, JSON.stringify(bags)); } catch { /* ignore */ }
}

/** Test hook: forget the in-memory bags so they are reloaded from storage. */
export function _forgetCollectorBags(): void { bags = null; }

function deal(key: string, pool: string[], rnd: () => number): string {
  const all = loadBags();
  const bag = all[key] ?? (all[key] = { rest: [], last: -1 });
  if (!bag.rest.length) {
    const order = pool.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const n = order.length;
    if (n > 1 && order[n - 1] === bag.last) [order[n - 1], order[0]] = [order[0], order[n - 1]]; // pop() takes from the end
    bag.rest = order;
  }
  bag.last = bag.rest.pop()!;
  saveBags();
  return pool[bag.last];
}

/**
 * One parting line for a Collector. Paid on the last Tally or twice over, they say so more often than not (from that
 * mood's own lines); otherwise, or the rest of the time, the line comes from their general pool.
 */
export function collectorLine(id: string, mood: CollectorMood = '', rnd: () => number = Math.random): string {
  if (!COLLECTOR_EXIT[id]) return FALLBACK.say;
  const moodPool = collectorMoodPool(id, mood);
  if (moodPool.length && rnd() < 0.6) return deal(`${id}:${mood}`, moodPool, rnd);
  return deal(id, collectorSayPool(id), rnd);
}

/**
 * What the Collector of this night says on being sent home. Chosen once, as the round is paid, and kept on the run
 * (run.collectorSays), so the sheet shows the same line while it is rebuilt, after a reload and on the final win screen.
 */
export function collectorSaysFor(r: Pick<RunState, 'night' | 'score' | 'target' | 'talliesLeft' | 'collectorSays'>, id: string, rnd: () => number = Math.random): string {
  const kept = r.collectorSays;
  if (kept && kept.night === r.night && kept.id === id) return kept.say;
  const say = collectorLine(id, collectorMood(r), rnd);
  r.collectorSays = { night: r.night, id, say };
  return say;
}
