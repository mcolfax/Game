// Wilbur Fizzlebottom's story: thirteen beats that unfold across runs.
//
// Each market visit he may tell the next beat instead of a plain greeting. A beat is a few lines: the first is shown on arrival
// and the player pokes his portrait to hear the rest (a small arrow on the bubble says there is more). Every line stands on its
// own, so a player who never pokes still follows the story. Progress lives in the profile (profile.wilbur) so it carries from
// run to run, and what he has told unlocks deeper chat (see chatTiers in merchant-talk.ts).
//
// The arc:  I. the stall (1-3)  ·  II. the debt (4-6)  ·  III. the plan (7-10)  ·  IV. paid in full (11-13, after the Reckoning is won).
// Beats are paced by markets visited, gold spent at his stall, and wins, with a few visits between one beat and the next.

export type Mood = 'open' | 'glad' | 'wry' | 'sour';
export interface StoryLine { mood: Mood; say: string }

/** What the story looks at when deciding whether the next beat is due. */
export interface StoryCtx {
  /** Markets visited across every run. */
  visits: number;
  /** Gold spent at his stall across every run. */
  spent: number;
  /** Runs won. */
  wins: number;
  /** The Moon has been beaten in the Reckoning. */
  reckoningWon: boolean;
  /** Beats already told. */
  told: number;
  /** Markets visited since the last beat. */
  since: number;
}

export interface Beat {
  id: string;
  title: string;
  due: (c: StoryCtx) => boolean;
  lines: StoryLine[];
}

const O = 'open', G = 'glad', W = 'wry', S = 'sour';
const L = (mood: Mood, say: string): StoryLine => ({ mood, say });

/** Markets that must pass between one beat and the next. */
export const BEAT_GAP = 3;

export const BEATS: Beat[] = [
  {
    id: 'introductions', title: 'Introductions',
    due: (c) => c.visits >= 1,
    lines: [
      L(O, 'Ah! A customer! Wilbur Fizzlebottom, Gentleman Inventor, Purveyor of Fine Antiquities, at your service. Mind the cravat. It is load-bearing.'),
      L(G, 'Everything on these shelves is rare, ancient, and in no way connected to the large smoking wreck behind me. Please do not look behind me.'),
      L(W, 'I would offer you tea, but the kettle is also the wreck. We shall say no more about it. Browse! Browse, and look at nothing else.'),
    ],
  },
  {
    id: 'the_stock', title: 'The stock',
    due: (c) => c.visits >= 4,
    lines: [
      L(W, 'You may have noticed the stock has a certain singed quality. It is vintage. Vintage simply means burnt on one side.'),
      L(O, 'Some of it is, strictly speaking, from my rocket. A small amount. Four fifths. The rest is from a better, earlier disaster.'),
      L(G, 'But it sells! Do you understand what that means? Somebody wanted a thing I made. That has not happened since the teapot.'),
    ],
  },
  {
    id: 'the_crash', title: 'The crash',
    due: (c) => c.visits >= 8,
    lines: [
      L(O, 'You are wondering how a gentleman of my breeding comes to sell trinkets on the Moon. Well. I built a rocket. A magnificent one.'),
      L(W, 'The Fizzlebottom Mark Four. Copper-plated, velvet seats, a tea tray. It rose beautifully. I wept. The neighbors wept. For different reasons, I suspect.'),
      L(S, 'It was the landing, you see. In my calculations the Moon was softer. She is not soft. She is, in fact, quite firm. I met her at some speed.'),
      L(O, 'So here I am. Not through any failing of mine. Through a miscalculation of the Moon\'s firmness. Please nod. It helps.'),
    ],
  },
  {
    id: 'the_landlord', title: 'The landlord',
    due: (c) => c.visits >= 14,
    lines: [
      L(O, 'Do you know, the Moon let me stay? Most generous. I assumed it was kindness.'),
      L(S, 'It was a lease. On my sixth day in the crater, a very large, very polite shadow presented me with a contract. One signs, when the shadow is the Moon.'),
      L(W, 'She keeps the wreck as collateral. I sell the pieces to pay the rent. The rent goes up with every piece sold. I may owe her the rocket twice by Thursday.'),
      L(G, 'I am, as far as I can tell, the first debtor in her ledger. There is something distinguished in that. Please do not tell me otherwise.'),
    ],
  },
  {
    id: 'the_inventions', title: 'The inventions',
    due: (c) => c.visits >= 22,
    lines: [
      L(O, 'Did I tell you about my inventions? Sit, sit. The Self-Stirring Teapot. It stirred. It stirred the table. It stirred the dog.'),
      L(W, 'The Perpetual Umbrella, perpetually inside out. The Humming Hat, which hums. That is all it does. Customers found it unsettling.'),
      L(S, 'The Royal Society rejected me eleven times. The twelfth letter kindly asked me to stop. I took it as encouragement. I keep it in my hat.'),
      L(O, 'A failed inventor, they say. I say: an inventor who has not yet stopped. There is a difference. It is a small one, but I live in it.'),
    ],
  },
  {
    id: 'the_admiral', title: 'The Admiral and Philippa',
    due: (c) => c.visits >= 32,
    lines: [
      L(G, 'Ah, you have not met the Admiral! Admiral Biscuit. He is a cat. He sits on the stock. He has survived the crash, the rent, and four of my breakfasts.'),
      L(O, 'He stowed away in the tea tray. I found him on arrival, entirely unbothered. He has been first mate and sole investor ever since.'),
      L(W, 'I also had a sister, Philippa. She said, "Wilbur, you will never build a thing that leaves the ground." The rocket was, you understand, entirely spite.'),
      L(S, 'Largely love, if I am honest. I wrote to her. The letter is in the post. The post is, you will appreciate, a very long way off.'),
    ],
  },
  {
    id: 'the_mark_five', title: 'The Mark Five',
    due: (c) => c.visits >= 45 && c.spent >= 150,
    lines: [
      L(W, 'A secret, friend. You have paid a great deal of my rent. That leaves me a little spare change, and I have been setting some aside. A bolt here. A gasket there.'),
      L(G, 'I am building the Mark Five! Not from the wreck. From the finest the market sells. With permission. Mostly.'),
      L(O, 'It will not go far. It need not. It only needs to go home. Or somewhere. Or up. Up would do.'),
    ],
  },
  {
    id: 'the_lantern', title: 'The lantern',
    due: (c) => c.visits >= 60 && c.spent >= 300,
    lines: [
      L(O, 'The Mark Five has a hull! A seat! A tea tray! It lacks fuel, steering, and what the manual calls "a sensible design".'),
      L(W, 'Ordinary fuel will not burn up here. I tried. The Admiral has not forgiven me. But the lantern, friend. The lantern.'),
      L(O, 'This lantern has never gone out. Not once since the crash. I have not trimmed it nor fed it. I believe the Moon lights it.'),
      L(S, 'It occurred to me this week that she might have meant it kindly. I am deeply unprepared for that.'),
    ],
  },
  {
    id: 'the_offer', title: 'The offer',
    due: (c) => c.visits >= 80 && c.wins >= 1,
    lines: [
      L(S, 'She visited the stall last night. In person. Well. In shadow. I served her tea. It was the most frightening tea of my life.'),
      L(O, 'She said she could send me home. A little push, a little glow, the lease forgiven. All she wants in exchange is the Mark Five.'),
      L(W, '"And the cat?" I asked. "The cat stays," she said. "The cat is a good tenant." I do not know whether I am hurt or flattered.'),
      L(G, 'I have asked for time. A gentleman must weigh his terms. The cat, in particular, must be consulted.'),
    ],
  },
  {
    id: 'the_audience', title: 'The audience',
    due: (c) => c.visits >= 100 && c.spent >= 600,
    lines: [
      L(O, 'A confession, friend. I have been thinking it over, and I do not believe I wish to leave.'),
      L(W, 'Eleven rejections. A house full of things that did not work. And here, on the worst rock in the heavens, people read my price tags and say "thank you, Wilbur."'),
      L(G, 'I have never had an audience before. A real one. You are the longest-standing member of it. It is quite awful. I adore it.'),
    ],
  },
  {
    id: 'paid_in_full', title: 'Paid in full',
    due: (c) => c.reckoningWon,
    lines: [
      L(G, 'You BEAT her! Friend! She came by this morning, quite out of sorts. She has no more claim on the market, the lanterns, or the wreck!'),
      L(O, 'The rent, you see, was paid out of what you spent. The whole lot. The nose cone is mine! I have the deed. It is a napkin, but notarized by a shadow.'),
      L(W, 'I shall never repay you. I shall try anyway, with a discount. A small one. Do not get used to it.'),
    ],
  },
  {
    id: 'the_test_flight', title: 'The test flight',
    due: (c) => c.reckoningWon && c.since >= 8,
    lines: [
      L(O, 'Today I tested the Mark Five. With the Admiral\'s blessing, and without the Admiral.'),
      L(G, 'It left the ground! It rose, majestically, to four feet. Do you know what that is? The farthest anything I have made has ever traveled in one piece.'),
      L(S, 'It then fell over. But the tea tray stayed level. That is a victory for engineering.'),
    ],
  },
  {
    id: 'the_new_sign', title: 'The new sign',
    due: (c) => c.reckoningWon && c.since >= 10,
    lines: [
      L(O, 'I have decided to stay. Not from defeat. From preference. The Moon agreed. She says the market runs better with a proprietor who is bad at leaving.'),
      L(G, 'There is a new sign. I painted it myself. "FIZZLEBOTTOM & BISCUIT. Fine Antiquities. Established Last Tuesday." The cat does the books.'),
      L(W, 'And I wrote to Philippa again. A different letter. "I did leave the ground. Briefly. Come and see." I do not know if she will. But the lantern is lit.'),
      L(O, 'Thank you, friend. For the tiles, the tea, the terrible rent. Please, do keep shopping. The Admiral requires a new hat.'),
    ],
  },
];

/** The next beat to tell, if one is due: the markets since the last beat must reach BEAT_GAP (the very first beat is told at once). */
export function dueBeat(c: StoryCtx): Beat | null {
  const next = BEATS[c.told];
  if (!next) return null;
  if (c.told > 0 && c.since < BEAT_GAP) return null;
  return next.due(c) ? next : null;
}

/** How well he knows you, by markets visited: strangers, regulars, then friends. */
export function relationship(visits: number): 'stranger' | 'regular' | 'friend' {
  return visits < 8 ? 'stranger' : visits < 45 ? 'regular' : 'friend';
}
