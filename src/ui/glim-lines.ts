// What Glim says: the Moon's bookie, who sets her odds and bets his own wages back to her every night.
//
// Voice: quick, twitchy, hopeful, superstitious. Short sentences, a lot of exclamation marks, numbers he half-remembers.
// He "always" wins it back (he never does). He thinks Wilbur is a statistical outlier. Every line stands on its own.
// How the lines are picked and paced is in glim-talk.ts. Placeholders: {n} the Night, {gold} the purse, {tithe} tonight's
// tithe, {beaten} how many times the player has beaten him. Toss lines sit on one line under his portrait: 24 characters
// at most. The rest fit the offer box or his card (tests/glim-talk.test.ts holds the limits, and that none repeats).

import type { Mood, StoryLine } from './merchant-story';
import type { WagerId } from '../game/types';

// ---------------------------------------------------------------- the offer box: his opener, by situation

/** Any offer. */
export const PITCH = [
  'Psst. A little wager. Little! Tiny. It hardly counts.',
  'I’ve got a feeling about this one. I always have a feeling. Take it?',
  'Three eyes, three opinions. All three say bet.',
  'The odds are fair. I checked them twice. Once with my eyes shut.',
  'One small bet. What’s the worst that could happen? I know exactly. I won’t say.',
  'My antenna’s been twitching all round. That’s a sign. Of something.',
  'I’m not saying you’ll lose. I’m saying I’d enjoy it very much.',
  'Easy money. For one of us.',
  'I wrote the odds on my sleeve. The sleeve agrees with me.',
  'Bet with me. The Moon’s watching, and she loves a sport.',
  'I’ll be honest with you. That’s my first mistake. Bet?',
  'I did the sums. Then I lost the sums. Then I bet on finding them.',
  'Everything’s a bet. Breakfast’s a bet. This is a better bet than breakfast.',
  'Look at these odds. Just look at them. Take them before I change my mind.',
  'Fancy a flutter? I always fancy a flutter.',
  'No pressure. Some pressure. A pleasant amount of pressure.',
];

/** Each kind of wager has a few of its own. */
export const PITCH_KIND: Record<WagerId, string[]> = {
  oneAndDone: [
    'One Tally. One! Nobody does it in one. I’ve bet my lunch on it.',
    'Clear it first try? Bold. I love bold. Bold pays my rent.',
    'Your hand’s face down. You’re betting blind. So am I. I always am.',
    'First Tally or bust. I’m on bust. I’m usually on bust.',
    'One and done. Like my savings.',
  ],
  coldHands: [
    'No Burns. Not one. Your fingers are already itching. I can see them itch.',
    'Keep your hands cold. Mine are sweating. Look. Don’t look.',
    'Bet you Burn. Everyone Burns eventually. It’s practically a law.',
    'Cold Hands. Hot odds. Lukewarm me.',
    'Short odds, because I’m nice. I’m not nice. I’m nervous.',
  ],
  callYourShot: [
    'That’s a nice Loom. I bet it’s not that nice.',
    'Double what the Loom shows? Big words. I love big words.',
    'You’ve got a look. A big-Tally look. I’m betting against the look.',
    'Call your shot. I’ll call mine. Mine’s no.',
    'See that number glowing? It glows when it’s a good bet. For me.',
  ],
  letItRide: [
    'Paid already? Ride it. One more Tally. What could go wrong? Everything! That’s the fun.',
    'Let it ride. I let everything ride. My rent rode off years ago.',
    'You’ve got a spare Tally. Spares are for spending. On me.',
    'Three-quarters of the debt in one go. Easy. Easy for me to say.',
  ],
  secondWind: [
    'Out of Tallies? I’ve got one. Slightly used. On credit. My credit. Your tithe.',
    'One more go. I always say one more go. I mean it every time.',
    'Don’t walk away now. Nobody walks away now. I never have.',
    'A Tally on the slate. The slate’s very long. You’re on it now.',
  ],
  overTheLine: [
    'Paying the debt is for beginners. Go past my line. Way past.',
    'Three times the debt. I drew the line myself. Crooked, but it’s a line.',
    'You don’t stop when it’s paid. You stop when I say. I never say.',
    'Over the line or under the table. Your choice! Mostly mine.',
  ],
  topThat: [
    'Big Tally! Huge! You’ll never top it. Nobody tops their best.',
    'That was your peak. I can tell. I know a peak. I’ve fallen off several.',
    'Beat that? With what? Your hand looks tired. Your hand looks done.',
    'Lightning, same place, twice? I’ve bet against it all my life. I’m mostly right.',
  ],
  spiritsDue: [
    'Not money this time. Something better. Something with a face.',
    'Your Spirit’s been loafing. I’ve been counting. Due, I’d call it.',
    'A level up, or a new friend for my collar. I’ve got room in my collar.',
    'I like that one. I’ve always liked that one. Bet it?',
  ],
  tradeUp: [
    'A trade! Your little trinket for my shiny one. One Tally. One!',
    'I’ve had my eye on that trinket. All three eyes.',
    'Rare for common. Best deal I’ve ever offered. I offer it a lot.',
    'Clear it in one and it’s a straight swap. Don’t, and it’s a crooked one.',
  ],
};

/** You passed on his last offer this run. */
export const PITCH_AFTER_PASS = [
  'You passed last time. I took it personally. I take everything personally.',
  'Passed last round. I’ll wear you down. I wear everything down. Ask my visor.',
  'Last time you said no. This time: yes? Yes. Say yes.',
  'I kept your last slip warm. In my collar. With the others.',
  'No hard feelings about last round. Some hard feelings. Bet?',
];

/** You won his last wager this run. */
export const PITCH_AFTER_WON = [
  'You won last time. Lucky. Luck runs out. I’d know.',
  'You took my money last round. I’d like it back. Nicely. Desperately.',
  'Fine, you’re on a streak. Streaks end. Mine always do.',
  'I’ve thought about last round every second since. Bet?',
  'Beginner’s luck. Or expert’s luck. Either way, it’s due a rest.',
];

/** You lost his last wager this run. */
export const PITCH_AFTER_LOST = [
  'Back for more? I like you. I like your tithe.',
  'Last one went my way. This one too. My antenna can feel it.',
  'Win it back! That’s what I always say. It’s never worked. For me.',
  'Chasing it? Good. Chasing’s the best part.',
  'You lost one. So what? I’ve lost thousands. Thousands! Bet?',
];

/** Night 6 and later. */
export const PITCH_LATE = [
  'Night {n}. Big tithe, big nerves, big odds. I love this part.',
  'Night {n}! The tithe’s {tithe}. Three more makes it rounder.',
  'This deep in the Nights, everyone bets. Even you. Especially me.',
  'Night {n}. I haven’t slept since Night 1. Odds are I won’t.',
];

/** A light purse. */
export const PITCH_BROKE = [
  'Can’t afford to lose? Nobody can. That’s what makes it fun.',
  'You’ve got {gold}. I’ve got less. Let’s make it interesting.',
  'Broke, are we? Me too. Partners in tithe.',
  'Light purse? Light purses float. Mine’s been floating for years.',
];

/** A heavy purse. */
export const PITCH_RICH = [
  'That’s a heavy purse. Heavy purses get tired. Let me help.',
  '{gold}? You could lose a little and hardly notice. I’d notice. Happily.',
  'Rich and bored? I’ve got the cure. I’ve also got the disease.',
  'Look at you, flush. I was flush once. For an afternoon.',
];

/** His first offer of a run. */
export const PITCH_FIRST = [
  'New run, new luck! Fresh luck. Unopened. Smells nice.',
  'Night {n} and I’m already itching. Bet?',
  'Welcome back. I kept your spot. Nobody else wanted it.',
  'First bet of the run. First bets are lucky. Second bets are luckier. Then it gets complicated.',
];

/** His first offer of a run, after a lost run. */
export const PITCH_RUN_LOST = [
  'You lost last run. So did I. I’d bet on you. Don’t make it a habit.',
  'Last run went bust. Happens. Happens to me nightly.',
  'Back from a bust! I love a comeback. I love betting against one even more.',
];

/** His first offer of a run, after a won run. */
export const PITCH_RUN_WON = [
  'You beat her last run! I had money on that. Not enough money.',
  'A winner! Winners bet big. Prove it.',
  'Last run, you won and I won. I bet on you. First time in years I’ve been right.',
];

/** Midnight, with the Collector next. */
export const PITCH_BOSS = [
  'The Collector’s waiting after this. I’ve got odds on that too. You don’t want them.',
  'A little warm-up bet before the Collector. Keeps the blood moving.',
  'Tonight’s Collector? I wouldn’t. But you’re going anyway, so: bet?',
  'Big round after this one. Hedge your nerves with me.',
];

// ---------------------------------------------------------------- poking his portrait on the offer box

/** Plain chat: three a Night. */
export const CHAT = [
  'Ow. That’s my lever. Pull it and see what happens. Nothing. It’s an antenna.',
  'Three eyes: one on the debt, one on your hand, one on your purse. None on my own purse. That’s the problem.',
  'The visor’s green so the odds look better. Everything looks better in green.',
  'I set the Moon’s odds. Then I bet against them. Conflict of interest? I’m very interested.',
  'The slips in my collar? Losers, every one. They keep my neck warm.',
  'Gold tooth. Won it in a bet. Lost the one next to it in a bet. Tooth-neutral, overall.',
  'Wilbur? A statistical outlier. Nobody should survive that many bad ideas. I’ve got money on him. Not much.',
  'Four hundred and twelve craters on this side. I counted. I bet on four hundred and eleven. Never again.',
  'Not superstitious. Cautious. I’m touching wood. There’s no wood up here, so I’m touching Wilbur’s counter.',
  'My lucky number’s three. Three eyes, three slips, three hundred owed. Three hundred and three.',
  'The Collectors don’t bet. Grim lot. The Thief did once. Took my stake and my pencil.',
  'I sleep with one eye open. Two, really. The third one’s watching the odds.',
  'My system? Bet. Then bet again. Refinements pending.',
  'It’s not sweat. It’s condensation. From all the winning I’m about to do.',
  'The Moon pays me in odds. I spend them on more odds. She calls it a closed loop. I call it Tuesday.',
  'Scratch card? I’ve got a sleeve full. All losers. That’s how you know they’re real.',
  'I’ve got a hunch. I always have a hunch. My posture’s terrible.',
  'Odds on you poking me again: excellent. Odds I mind: poor.',
  'My mother said I’d never amount to anything. I bet her I would. Still waiting to collect.',
  'The house always wins. I’m not the house. I just sweep it.',
  'Somewhere a coin’s landing tails. I can feel it in my teeth. The gold one.',
];

/** After three chats in a Night: back to business. */
export const CHAT_DONE = [
  'Enough chit-chat. Chit-chat doesn’t pay. Bets pay. Sometimes.',
  'Bet or don’t, pal. I’m on the clock, and the clock’s on the Moon.',
  'That’s all the free talk tonight. Talk costs. Everything costs.',
  'Ask me again next Night. I’ll have new excuses by then.',
  'Shh. I’m calculating. I’m not calculating. I’m hoping.',
];

// ---------------------------------------------------------------- his card when the round pays

/** You won (he sours). Each kind's own line, in game/wagers.ts, joins its pool below. */
export const RESULT_WON = [
  'You won. Wonderful. Wonderful for you.',
  'That’s coming out of my wages. I don’t have wages. It’s coming out of somewhere.',
  'Rigged. Not by you. By the universe. Against me, personally.',
  'Take it. Take it before I bet you for it.',
  'I’ll be fine. I’ll be fine. I won’t be fine.',
  'Lucky. Very lucky. Suspiciously lucky. Let me see your sleeves.',
  'There goes my lunch. And tomorrow’s lunch.',
  'Another one for the list. The long list. Your list.',
  'I had a system! The system had a hole. You found it.',
  'Pay the winner. That’s you. I hate saying that.',
];

/** You lost (he brightens). */
export const RESULT_LOST = [
  'Yes! Yes! Mine! The Moon’s, technically. Mine first!',
  'I knew it. I don’t always know it. I knew this one!',
  'Jackpot! Small jackpot. Tiny jackpot. Still a jackpot!',
  'Tithe goes up, my mood goes up. Everything’s going up!',
  'Don’t feel bad. Feel a little bad. I feel great.',
  'That’s one back. I’m only down about a thousand now.',
  'Three more for the Moon. I’ll tell her it was me.',
  'Three eyes saw that coming. Well, two. One was on your purse.',
  'My antenna called it! It’s never called it. It called it!',
  'Lovely. Lovely! Let’s do it again. Can we do it again?',
];

/** More for each kind, after its own line. */
export const RESULT_WON_KIND: Record<WagerId, string[]> = {
  oneAndDone: ['One Tally?! Nobody does it in one. You did it in one!', 'One swing. One! I’m framing that slip. As a warning.'],
  coldHands: ['Cold hands, warm purse. Yours. Mine’s freezing.', 'Not a single Burn. Do you even blink?'],
  callYourShot: ['You called it and hit it. I need to sit down. I am sitting down.', 'Double and then some. My visor’s sweating.'],
  letItRide: ['You let it ride and it rode. Who does that? You do that.', 'Paid twice in one round. That’s not allowed. Is it allowed?'],
  secondWind: ['That Tally was on credit. You still owe me the credit.', 'Saved by my own Tally. I’m my own worst enemy.'],
  overTheLine: ['Over my line! I drew it too low. I always draw them too low.', 'Three times the debt. I’d frame it if I could afford a frame.'],
  topThat: ['Topped it! You had more in you. Why didn’t you say?', 'Bigger than your biggest. My system did not account for that.'],
  spiritsDue: ['A level up, fair and square. Mostly square.', 'Look at it, all puffed up. Don’t let it near my odds.'],
  tradeUp: ['My lovely rare. Gone to a beginner. Look after it!', 'One Tally! I polished that rare for myself.'],
};
export const RESULT_LOST_KIND: Record<WagerId, string[]> = {
  oneAndDone: ['Not in one! I called it. I called something!', 'Two Tallies at least. I’ll take it. I’ll take anything.'],
  coldHands: ['There it is! The Burn. I could set my clock by it. If I had a clock.', 'Burned! I saw your thumb twitch before you did.'],
  callYourShot: ['All that build-up! Lovely build-up. Short Tally.', 'The number glowed for me. I told you it glowed for me.'],
  letItRide: ['Rode it right into a ditch! Lovely ditch.', 'Should’ve stopped. Nobody stops. That’s why I eat.'],
  secondWind: ['Second wind, same breath. Short again!', 'I sold you a Tally and you dropped it.'],
  overTheLine: ['Short of my line! The line wins. The line always wins.', 'Should’ve stopped at paid. Paid is boring. Boring is safe.'],
  topThat: ['Your best was behind you. I said so. I said it twice.', 'Nearly! Nearly is my favourite number.'],
  spiritsDue: ['It just sat there. Like me at a payout. Mine now.', 'Idle hands, idle tiles. I’ll find it work.'],
  tradeUp: ['Not in one! The trinket stays with me. I’ll keep it shiny.', 'A trade’s a trade. I got the good half.'],
};

// ---------------------------------------------------------------- the Toss (24 characters at most)

export const TOSS_OFFER = [
  'Go on. Just one flip.',
  'Heads or tails? Tails.',
  'One flip. What’s one?',
  'Feeling lucky? I am.',
  'I polished it. For luck.',
  'Flip it. Flip it!',
  'My thumb’s warmed up.',
];
/** Heads: the Moon's side, the tithe waived (he sours). */
export const TOSS_HEADS = [
  'Heads?! Best of three?',
  'Heads. Of course.',
  'Bad thumb. Cold thumb.',
  'That coin’s fired.',
  'Rigged! Not by me.',
  'Waived. Ugh. Fine.',
];
/** Tails: his own face, the tithe doubled (he brightens). */
export const TOSS_TAILS = [
  'Tails! Tails! Pay up!',
  'My face! My lovely face!',
  'Tails! I knew it!',
  'Double! Oh, double!',
  'Jackpot! Sort of!',
  'Twice the tithe! Ha!',
];

// ---------------------------------------------------------------- his story, across runs

/** What his story looks at when deciding whether the next beat is due (all across every run). */
export interface GlimStoryCtx {
  /** Offers he has made. */
  seen: number;
  /** Wagers taken. */
  taken: number;
  /** Wagers the player has won against him. */
  beaten: number;
  /** Coins flipped in the Toss. */
  flips: number;
  /** Runs won. */
  wins: number;
  /** The Moon has been beaten in the Reckoning. */
  reckoningWon: boolean;
  /** Beats already told. */
  told: number;
  /** Offers since the last beat. */
  since: number;
}

/** `skip`: the beat no longer makes sense (it looks ahead to something that has already happened), so it is passed over. */
export interface GlimBeat { id: string; title: string; due: (c: GlimStoryCtx) => boolean; skip?: (c: GlimStoryCtx) => boolean; lines: StoryLine[] }

const O: Mood = 'open', G: Mood = 'glad', W: Mood = 'wry', S: Mood = 'sour';
const L = (mood: Mood, say: string): StoryLine => ({ mood, say });

/**
 * The arc:  I. the book (1-3)  ·  II. the system (4-7)  ·  III. the big bet (8-10)  ·  IV. square (11-13, after the
 * Reckoning is won). The first line of a beat opens an offer; poking his portrait brings the rest, and anything left
 * over opens his next offers instead of a plain opener.
 */
export const GLIM_BEATS: GlimBeat[] = [
  {
    id: 'introductions', title: 'Introductions',
    due: (c) => c.seen >= 1,
    lines: [
      L(O, 'Glim. I keep the Moon’s book. Odds, wagers, the occasional flutter. Mostly the flutter.'),
      L(W, 'Before you ask: yes, three eyes. One for the odds, one for the door, one for you.'),
      L(G, 'She lets me post one bet a round. One! I’d post twelve. Take this one, it’s lonely.'),
    ],
  },
  {
    id: 'the_actuary', title: 'The actuary',
    due: (c) => c.seen >= 5,
    lines: [
      L(O, 'I used to be her actuary, you know. Sums, tables, risk. Very dull. Very safe.'),
      L(W, 'Then one night I bet a colleague on the crater count. Four hundred and eleven. It was four hundred and eleven.'),
      L(S, 'I won. That was the worst thing that ever happened to me.'),
    ],
  },
  {
    id: 'the_tab', title: 'The tab',
    due: (c) => c.seen >= 10,
    lines: [
      L(O, 'You’re paying the Moon off. Good for you. I’m paying her too. Different arrangement.'),
      L(W, 'She pays my wages. I bet them back with her. She calls it payroll. I call it a hot streak, pending.'),
      L(S, 'Last I looked, I owed her eleven thousand. I haven’t looked since. That’s a system too.'),
    ],
  },
  {
    id: 'the_system', title: 'The system',
    due: (c) => c.seen >= 16 && c.taken >= 4,
    lines: [
      L(O, 'I’ve got a system. Antenna twitches left, bet left. Twitches right, bet right.'),
      L(W, 'Twitches both ways, bet the middle. Doesn’t twitch, check I’m still alive. Then bet.'),
      L(G, 'It’s never worked. Which means it’s due. Very due. Overdue, really.'),
    ],
  },
  {
    id: 'the_rocket', title: 'The rocket',
    due: (c) => c.seen >= 22,
    lines: [
      L(O, 'You know Wilbur? The rocket man? I had long odds his rocket would never leave the ground.'),
      L(S, 'It left the ground. Cost me a month’s wages. So I bet double it would land gently. Wilbur bet the same.'),
      L(W, 'We were both wrong. He lost a rocket, I lost a year. He calls me “old sport”. I’ve bet I’ll grow to like it.'),
    ],
  },
  {
    id: 'the_coin', title: 'The coin',
    due: (c) => c.seen >= 28 && c.flips >= 1,
    lines: [
      L(O, 'The coin we toss? I had it minted. Heads the Moon, tails me. Good likeness. The antenna’s a bit generous.'),
      L(W, 'Fifty-fifty, the mint said. I’ve flipped it eleven thousand times in my room. It’s not fifty-fifty.'),
      L(S, 'It’s forty-nine, fifty-one. Her way. Of course it is. I flip it anyway. Of course I do.'),
    ],
  },
  {
    id: 'the_list', title: 'The list',
    due: (c) => c.beaten >= 8,
    lines: [
      L(O, 'I keep a list of everyone who’s beaten me. You’re on it {beaten} times. Top of the page.'),
      L(W, 'It runs for a while. Wilbur’s on it once. A parrot’s on it twice. Don’t ask about the parrot.'),
      L(G, 'Being on the list is an honour. Mostly it’s a grudge. A fond grudge.'),
    ],
  },
  {
    id: 'quitting', title: 'Quitting',
    due: (c) => c.seen >= 36,
    lines: [
      L(S, 'I tried to quit last week. Swore off it. Bet myself I couldn’t last a Night.'),
      L(W, 'I lasted the Night. Won the bet. Collected from myself. Lost it all on the next one.'),
      L(O, 'So I’m cured, technically. Cured and broke. Bet?'),
    ],
  },
  {
    id: 'the_side_bet', title: 'The side bet',
    due: (c) => c.seen >= 45 && c.wins >= 1,
    skip: (c) => c.reckoningWon,
    lines: [
      L(O, 'Can I tell you something? I’ve got a side bet. With her. The Moon. On you.'),
      L(W, 'If you ever beat her in the Reckoning, my whole tab’s wiped. Every slip. Every marker.'),
      L(S, 'If you don’t, I keep her book forever. No pressure. All the pressure. Most of it mine.'),
    ],
  },
  {
    id: 'the_nerves', title: 'The nerves',
    due: (c) => c.seen >= 55 && c.wins >= 1,
    skip: (c) => c.reckoningWon,
    lines: [
      L(O, 'Every time you walk up to her ledger, my antenna buzzes. I can’t watch. I watch with all three eyes.'),
      L(G, 'Close is my favourite word. Close is where the hope lives.'),
      L(W, 'Get closer. Then closer than that. I’d bet on you. I have bet on you. That’s the problem.'),
    ],
  },
  {
    id: 'square', title: 'Square',
    due: (c) => c.reckoningWon,
    lines: [
      L(G, 'You did it! You beat her! My tab’s gone! Zero! I’ve never seen zero! It’s round, like her!'),
      L(O, 'She came by with the book and tore out my page. Said “a bet’s a bet.” Most terrifying smile I’ve ever seen.'),
      L(W, 'I don’t know what to do with my hands. Usually they’re holding an IOU.'),
    ],
  },
  {
    id: 'free_money', title: 'Free money',
    due: (c) => c.reckoningWon && c.since >= 6,
    lines: [
      L(O, 'First week with no debt. I bought a coat. Paid for it. In full. On the spot. Strange feeling. Itchy.'),
      L(W, 'Then I bet Wilbur his Mark Five would leave the ground. He says it got four feet. I’m calling that a win.'),
      L(G, 'Old habits, new odds. Small stakes now. Small-ish.'),
    ],
  },
  {
    id: 'the_book', title: 'The book',
    due: (c) => c.reckoningWon && c.since >= 10,
    lines: [
      L(O, 'I still keep her book. She asked. Nicely. Well. She asked.'),
      L(W, 'The odds are honest now. Mostly. I still twitch. The lever still wants pulling.'),
      L(G, 'And you’re still here, betting with me. Best customer I ever had. Don’t let it go to your head. Let it go to your purse.'),
    ],
  },
];
