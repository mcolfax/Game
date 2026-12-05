// The Moon's voice in the Reckoning: her three rounds against you, one at a time.
//
// Every win paid the principal and quietly piled up interest; this is the night she comes to collect it herself.
// Lines are picked at random with no immediate repeat, and the chosen line is kept on the run (run.moonSays) so the
// screen can be rebuilt without the Moon changing her mind.

export type ReckKey =
  | 'open' | 'principal' | 'interest' | 'penalty'
  | 'paid1' | 'paid2'
  | 'big' | 'good' | 'mid' | 'weak' | 'compound' | 'last'
  | 'lose' | 'win';

/** {sat} is the Satchel, {n} the wins on the Moon's ledger, {short} how far short the round stands. */
export const RECK_LINES: Record<ReckKey, string[]> = {
  open: [
    'Eight nights, paid to the coin. You really thought that was all of it? Sit. I keep a ledger, and the {sat} has been very, very good to me.',
    'You paid the principal. Lovely. Principal is what I charge for the privilege of lending. The interest, though. We never spoke of the interest.',
    'Interest accrues in the dark, little debtor. I have been counting for {n} wins now, and the number is not small.',
    'You did not think the Moon only wanted the loan back, did you? I have been waiting for the rest. Three rounds. In person.',
    'Dawn can wait. Every win you earned left a little more on the tab, and tonight I collect it myself.',
    'I sent my Collectors for the principal. For the interest, I come alone. Do try to look worried.',
    'Settle up. The {sat} will do nicely as collateral, if you cannot pay.',
    'A pleasure to finally meet the debtor and not just the debt. Shall we?',
  ],
  principal: [
    'First, the principal. Again. It is only fair to count the money twice, and a full Loom is the only way I accept it.',
    'Pay in full. Not a thread short. I take cash, coin, and complete grids, in that order.',
    'We begin with the easy part. Nine cells, all filled. You have done harder things for me.',
    'The Principal: everything you borrowed, all at once. No partial payments.',
  ],
  interest: [
    'Now the interest. Notice how it grows every time you fall short? That is not cruelty, that is arithmetic.',
    'Every Tally you miss makes the debt bigger. I did try to warn you about waiting.',
    'Compound interest: the only thing in this world I trust more than myself.',
    'Interest never sleeps, and neither do I. Pay it fast, or pay it twice.',
  ],
  penalty: [
    'And last, the penalty. For lateness, for sulking, for eight nights of making me wait. Lines that pay once will rest. I insist.',
    'Penalties are not personal. They are simply large, and they are about you.',
    'Last round. The lines you use will tire. Spread your talents around, little debtor.',
    'The Penalty. No line scores twice in a row. Variety is the whole lesson, really.',
  ],
  paid1: [
    'The principal. Counted twice and correct. Annoyingly correct.',
    'Paid. Do not look so pleased. That was the polite part.',
    'Very tidy. Now we find out what you are made of, and what you owe on top.',
    'One round down. I will have the ledger updated by the time you reach the Market.',
  ],
  paid2: [
    'The interest, paid. You must have been saving. How rude.',
    'You paid the compound. I confess I did not think you had it in you.',
    'Hm. That was supposed to be the hard part. Never mind. There is the penalty yet.',
    'Interest settled. Only the penalty remains, and I have saved the best for last.',
  ],
  big: [
    'Oh, that is a lot. That is a great deal of thread. Hm.',
    'A good Tally. Do not make a habit of it.',
    'I felt that one in my tides. Rude.',
    'That is more than I expected you to carry. Reconsidering you, slightly.',
    'Fine. Fine! That one counts.',
    'You wove that on purpose. I can tell. I am not happy about it.',
  ],
  good: [
    'Not bad. Not enough, but not bad.',
    'A fair showing. The ledger noted it. The ledger is unimpressed.',
    'That will help. It will not save you, but it will help.',
    'You are getting somewhere. I would be nervous, if I were you.',
    'A good start. Do continue.',
  ],
  mid: [
    'That is the sound of a debt barely noticing you.',
    'A respectable effort. For a person with no savings.',
    'Keep going. I have time. I have all the time.',
    'You are still behind. The ledger has opinions about that.',
    'A little more, if you please. I count in thousands, not trickles.',
  ],
  weak: [
    'Is that all? I have seen dust do more.',
    'That was a gesture, not a payment.',
    'I will write it down as "attempted".',
    'Short by {short}. I could do this all night. And I will.',
    'Tiles placed with confidence. Scoring done with prayers.',
    'The Loom is not a decoration, little debtor.',
  ],
  compound: [
    'You missed, so I added. The debt is now {short} away. Funny how that works.',
    'Short again, and the interest rolls on. {short} to go.',
    'Every miss costs more than the last. {short} still owed, and rising.',
    'Mathematics is not mean. It simply does not care. {short} remaining.',
  ],
  last: [
    'The last Tally. Make it count, or I will.',
    'One more. I do hope you saved something.',
    'Breathe. Place carefully. I will not be gentle either way.',
    'The very last thread. How dramatic. Pull it, then.',
  ],
  lose: [
    'And the interest comes due. You were so close to square, and yet. I will keep your win on the books. Come back when the tab swells again.',
    'Not tonight, little debtor. The ledger stays open. I will be waiting. I always am.',
    'The Moon collects. The Moon always collects. Return, and try the interest again.',
    'You wove well, but not well enough. The debt remains. Next win, I will be here.',
  ],
  win: [
    'Paid. All of it. Principal, interest and penalty. I have never had to write that before.',
    'Well. I have nothing left on the ledger with your name on it. How disappointing. And how very impressive.',
    'You owe me nothing. That has never been true of anyone. Take the morning, little debtor. You earned all of it.',
    'Debt-free. Properly this time. I will miss the interest. I will not miss you. Obviously.',
  ],
};

const lastPicked = new Map<ReckKey, number>();

const fill = (s: string, c: { sat?: string; n?: number; short?: string }) => s.replaceAll('{sat}', c.sat ?? 'satchel').replaceAll('{n}', String(c.n ?? 0)).replaceAll('{short}', c.short ?? '');

/** One line for the key, never the same as the one before it. */
export function reckLine(key: ReckKey, c: { sat?: string; n?: number; short?: string } = {}, rnd: () => number = Math.random): string {
  const pool = RECK_LINES[key];
  let i = Math.floor(rnd() * pool.length);
  if (pool.length > 1 && i === lastPicked.get(key)) i = (i + 1) % pool.length;
  lastPicked.set(key, i);
  return fill(pool[i], c);
}

/** What the Moon says as a round begins. */
export const roundOpenKey = (hour: number): ReckKey => (hour === 0 ? 'principal' : hour === 1 ? 'interest' : 'penalty');

/**
 * Her reaction to a Tally. `ratio` is what the Tally scored over what was still owed; `paid` means it cleared the
 * round (then the round's own line plays instead, from the reward screen).
 */
export function tallyKey(c: { ratio: number; hour: number; talliesLeft: number }): ReckKey {
  if (c.ratio >= 0.6) return 'big';
  if (c.talliesLeft === 1) return 'last';
  if (c.hour === 1 && c.ratio < 0.5) return 'compound';
  if (c.ratio >= 0.35) return 'good';
  if (c.ratio >= 0.15) return 'mid';
  return 'weak';
}
