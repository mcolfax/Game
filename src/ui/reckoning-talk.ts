// The Moon's voice in the Reckoning: her three rounds against you, one at a time.
//
// Every win paid the principal and quietly piled up interest; this is the night she comes to collect it herself.
// Lines come from shuffled bags, as everyone's do (every line in a pool once before any repeats, a new bag never opens
// on the line played last, and the bags are saved), and the chosen line is kept on the run (run.moonSays) so the
// screen can be rebuilt without the Moon changing her mind. She remembers past Reckonings: one she lost to you changes
// how she opens and how she concedes, and one she won from you often comes up when she opens.

export type ReckKey =
  | 'open' | 'openAgain' | 'openRematch' | 'principal' | 'interest' | 'penalty'
  | 'paid1' | 'paid2'
  | 'big' | 'good' | 'mid' | 'weak' | 'compound' | 'last'
  | 'lose' | 'win' | 'winAgain';

/**
 * {sat} is the Satchel, {n} the wins on the Moon's ledger, {short} how far short the round stands, {lost} how often
 * she has collected from you in the Reckoning ("once", "twice", "3 times"). openAgain: she has collected from you before.
 * openRematch and winAgain: you have beaten her before (win is for the first time: Glim's page, Wilbur's wreck).
 */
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
    'So. The debtor who paid. Sit down. Paying is how it starts. I am how it ends.',
    'Every Collector worked for me. Tonight I work for myself. Three rounds, little debtor.',
    'You have been so prompt with my principal. Let us see how you do with my patience.',
    'I keep a separate column for winners. It is called interest. It is very long, and it has your name on it.',
    'Glim keeps my book. Wilbur keeps my market. Tonight I keep my own accounts. Pay attention.',
    'The {sat} carried you here. Let us see whether it can carry the rest.',
  ],
  principal: [
    'First, the principal. Again. It is only fair to count the money twice, and in order is the only way I accept it.',
    'Pay in order. Left to right, top to bottom. I read my ledgers the same way.',
    'We begin with the easy part. Nine cells, one after another. You have done harder things for me.',
    'The Principal: everything you borrowed, all at once. No partial payments.',
    'Each cell in its turn. I do not accept skipped cells, IOUs, or excuses.',
    'The Principal. Every tile where I say, in the order I say. I like my money where I can see it.',
    'Nine cells, nine debts, settled in order. The top row first. The middle fifth.',
    'Begin with what you owe, the top corner first. Then show me the sum.',
    'Round one. Nothing fancy. Only everything, in order.',
    'Pay me the principal properly: in order, and without complaint.',
  ],
  interest: [
    'Now the vig. Notice how it grows every time you fall short? That is not cruelty, that is arithmetic.',
    'Every Tally you miss makes the debt bigger. I did try to warn you about waiting.',
    'The vig: the only thing in this world I trust more than myself.',
    'The vig never sleeps, and neither do I. Pay it fast, or pay it twice.',
    'The vig. Every Tally short of the mark, and the mark moves. I do not apologize for arithmetic.',
    'Interest, little debtor. It grows while you hesitate. Hesitate, then. I like the growth.',
    'Round two: the vig. Pay it fast. Slow money costs more. Ask Glim.',
    'The longer you take, the more you owe. That is not a threat. It is a rate.',
    'Here is the interest. It has been compounding since your first loan. It is very proud of itself.',
    'Miss, and I add. Hit, and I subtract, sulkily. Those are the terms.',
  ],
  penalty: [
    'And last, the penalty. For lateness, for sulking, for eight nights of making me wait. Lines that pay once will rest. I insist.',
    'Penalties are not personal. They are simply large, and they are about you.',
    'Last round. The lines you use will tire. Spread your talents around, little debtor.',
    'The Penalty. No line scores twice in a row. Variety is the whole lesson, really.',
    'The Penalty. A line that pays once must rest. Spread the payment around. I insist.',
    'Last round. No favorite lines. I have seen your favorites. I am bored of them.',
    'For the penalty, every line takes a turn and then sits down. Like a polite queue.',
    'The penalty is for habits. Yours are very predictable. Break them, or pay for them.',
    'Final round. Use each line, then find another. Variety, little debtor. Variety.',
    'The Penalty. I charge for repetition. You repeat yourself a great deal.',
  ],
  paid1: [
    'The principal. Counted twice and correct. Annoyingly correct.',
    'Paid. Do not look so pleased. That was the polite part.',
    'Very tidy. Now we find out what you are made of, and what you owe on top.',
    'One round down. I will have the ledger updated by the time you reach the Market.',
    'Principal received. All nine cells, accounted for. I hate how neat you are.',
    'That is the principal settled. Breathe. That was the breathing part.',
    'Paid in full, round one. My quill did not even get warm.',
    'Correct to the coin. You have been practicing on my Collectors.',
    'One down. Do not count the rest as easy. I never count anything as easy.',
  ],
  paid2: [
    'The vig, paid. You must have been saving. How rude.',
    'You paid the compound. I confess I did not think you had it in you.',
    'Hm. That was supposed to be the hard part. Never mind. There is the penalty yet.',
    'Vig settled. Only the penalty remains, and I have saved the best for last.',
    'The vig, paid. I watched it shrink. It was like watching a friend leave.',
    'Interest settled. I shall have to find something else to compound. My disappointment, perhaps.',
    'You beat the vig. It has never been beaten. It is sulking in the ledger.',
    'Two rounds paid. I did not think you would see the third. Here it is anyway.',
    'Paid, with interest. Literally. I am not amused. I am slightly amused.',
  ],
  big: [
    'Oh, that is a lot. That is a great deal of thread. Hm.',
    'A good Tally. Do not make a habit of it.',
    'I felt that one in my tides. Rude.',
    'That is more than I expected you to carry. Reconsidering you, slightly.',
    'Fine. Fine! That one counts.',
    'You wove that on purpose. I can tell. I am not happy about it.',
    'That one I felt in my craters.',
    'Hm. Somebody has been saving their best lines for me.',
    'Well! That moved the ledger. Do not let it move you.',
    'A heavy Tally. My scales noticed. I pretended not to.',
    'That is the kind of payment I tell the stars about. Grudgingly.',
  ],
  good: [
    'Not bad. Not enough, but not bad.',
    'A fair showing. The ledger noted it. The ledger is unimpressed.',
    'That will help. It will not save you, but it will help.',
    'You are getting somewhere. I would be nervous, if I were you.',
    'A good start. Do continue.',
    'Respectable. Keep that up and I may have to start worrying.',
    'A solid Tally. I wrote it in ink, not pencil.',
    'Better. The ledger raised an eyebrow. It has one eyebrow.',
    'You are paying me down. I can feel it. It tickles.',
    'Good. Not brilliant, but good. I shall allow good.',
  ],
  mid: [
    'That is the sound of a debt barely noticing you.',
    'A respectable effort. For a person with no savings.',
    'Keep going. I have time. I have all the time.',
    'You are still behind. The ledger has opinions about that.',
    'A little more, if you please. I count in thousands, not trickles.',
    'A dent. A small one. I have seen meteors do more, and they were not trying.',
    'Steady payments. Steady, steady, short.',
    'That will take the edge off. Only the edge.',
    'Half-hearted, half-paid. The other half is still mine.',
    'It counts. Everything counts. That just counted for less.',
  ],
  weak: [
    'Is that all? I have seen dust do more.',
    'That was a gesture, not a payment.',
    'I will write it down as "attempted".',
    'Short by {short}. I could do this all night. And I will.',
    'Tiles placed with confidence. Scoring done with prayers.',
    'The Loom is not a decoration, little debtor.',
    'I almost missed that. Then I did.',
    'A coin in a well. Wish all you like.',
    '{short} still owed. That Tally was decorative.',
    'Was that a payment or an apology?',
  ],
  compound: [
    'You missed, so I added. The debt is now {short} away. Funny how that works.',
    'Short again, and the vig rolls on. {short} to go.',
    'Every miss costs more than the last. {short} still owed, and rising.',
    'Mathematics is not mean. It simply does not care. {short} remaining.',
    'Missed, and the vig rolls over. {short} now. Watch it grow.',
    'Short, and so I add. {short} to go. Interest is a patient animal.',
    'Every coin you miss breeds. {short} owed, and the litter is large.',
    'The vig saw your Tally and laughed. {short} still outstanding.',
    '{short} remaining, and climbing. I did mention compounding. Several times.',
  ],
  last: [
    'The last Tally. Make it count, or I will.',
    'One more. I do hope you saved something.',
    'Breathe. Place carefully. I will not be gentle either way.',
    'The very last thread. How dramatic. Pull it, then.',
    'Your final Tally. I have my quill ready. Either way, I write.',
    'Last chance. Make it beautiful, or make it quick.',
    'The final thread. I shall not look away. I never do.',
    'One Tally left. Everything you owe, on one weave.',
    'This is the one. Do not rush. Do not dawdle. Do not miss.',
  ],
  lose: [
    'And the vig comes due. You were so close to square, and yet. I will keep your win on the books. Come back when the tab swells again.',
    'Not tonight, little debtor. The ledger stays open. I will be waiting. I always am.',
    'The Moon collects. The Moon always collects. Return, and try the vig again.',
    'You wove well, but not well enough. The debt remains. Next win, I will be here.',
    'Collected. As ever. Your win stays on my books, and so do you. Come back when it swells.',
    'The interest wins tonight. It usually does. It is very good at its job.',
    'So close, and yet the ledger closes on you, not me. Next time, little debtor.',
    'I collect. Do not take it to heart. Take it to the next run, and bring more thread.',
    'A brave Reckoning. Brave does not pay. But I did enjoy it, and I will remember.',
    'The vig is satisfied. I am satisfied. You are not, and that is how I know you will be back.',
  ],
  win: [
    'Paid. All of it. Principal, interest and penalty. I have never had to write that before.',
    'Well. I have nothing left on the ledger with your name on it. How disappointing. And how very impressive.',
    'You owe me nothing. That has never been true of anyone. Take the morning, little debtor. You earned all of it.',
    'Debt-free. Properly this time. I will miss the interest. I will not miss you. Obviously.',
    "Paid. Every round, every coin. I shall have to tear out Glim's page. A bet is a bet.",
    'Square. You and I are square. I have never been square with anyone. It is a very odd shape.',
    'The ledger is closed. The market is free. The man in the cravat will be insufferable. Well done.',
    'You paid the Moon. Go and tell someone. They will not believe you. I barely do.',
    'Nothing outstanding. Not a coin, not a thread. Take the dawn, little debtor. Take two.',
    'Paid in full, with interest and penalty. I have only one thing left to say, and it is "well woven".',
  ],
  openAgain: [
    'Back again. I have collected from you {lost} already. I do not tire of it.',
    'You remember the way. Most debtors do not come back. The ones who do are my favorites.',
    'I have closed this ledger on you {lost}. Shall we see whether the pen runs dry tonight?',
    'You again. Good. The interest was getting lonely.',
    'Last time, the vig beat you. I have not changed it. Have you changed?',
    'Persistence is lovely in a debtor. It is how I keep my debtors.',
    'Come to try the interest again? It has grown since we last met. So, I hope, have you.',
    'I kept your last Reckoning in a drawer. I take it out sometimes. Let us make another.',
  ],
  openRematch: [
    'You beat me once. I have thought of very little else. Sit.',
    'The debtor who paid in full, back for more. Do you know how rare you are? I do. I counted.',
    'Last time you settled everything. I have been practicing my arithmetic since.',
    'I tore up your page once. I have a fresh one. It is very clean. Let us dirty it.',
    'Back to beat me again? How greedy. I approve. I am greedy too.',
    'One win against the Moon is luck. Two is a habit. I intend to break it.',
  ],
  winAgain: [
    'Again! You have done it again. I am starting to think the debt is the one in trouble.',
    'Paid in full, twice over. I shall need a bigger ledger. Or a smaller ego.',
    'You beat me again. Do not make this a tradition. It is becoming a tradition.',
    'Square once more. I had hoped the first time was a rounding error.',
    'Another Reckoning, settled. The Collectors are asking for a raise. I blame you.',
    'Well woven, again. I shall add you to the list of things I cannot collect. It is a short list. It is you.',
  ],
};

export interface ReckCtx { sat?: string; n?: number; short?: string; lost?: number }

const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const fill = (s: string, c: ReckCtx) => s.replaceAll('{sat}', c.sat ?? 'satchel').replaceAll('{n}', String(c.n ?? 0))
  .replaceAll('{short}', c.short ?? '').replaceAll('{lost}', times(c.lost ?? 1));

/** Which pool a moment draws from, given what has passed between you before. */
export function reckKey(key: ReckKey, past: { beaten: boolean; lost: number }, rnd: () => number = Math.random): ReckKey {
  if (key === 'open') return past.beaten ? 'openRematch' : past.lost > 0 && rnd() < 0.6 ? 'openAgain' : 'open';
  if (key === 'win' && past.beaten) return 'winAgain';
  return key;
}

// ---------- the shuffle bag ----------

type Bag = { rest: number[]; last: number };
const BAGS_KEY = 'dttm.recktalk';
let bags: Record<string, Bag> | null = null;

function loadBags(): Record<string, Bag> {
  if (bags) return bags;
  bags = {};
  try {
    const raw = JSON.parse(localStorage.getItem(BAGS_KEY) ?? '{}') as Record<string, Bag>;
    for (const [key, b] of Object.entries(raw)) {
      const size = RECK_LINES[key as ReckKey]?.length;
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
export function _forgetReckBags(): void { bags = null; }

/** One line for the key. Every line plays once before any repeats; a new bag never opens on the last line played. */
export function reckLine(key: ReckKey, c: ReckCtx = {}, rnd: () => number = Math.random): string {
  const pool = RECK_LINES[key];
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
  return fill(pool[bag.last], c);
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
