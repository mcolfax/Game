// Wilbur Fizzlebottom: the Night Market's stallkeeper.
//
// A pompous, impeccably dressed gentleman inventor whose every invention has failed, the grandest of them a homemade rocket
// he aimed at the Moon. The launch worked. The landing did not. The Moon, who owns everything up here, keeps the wreck as
// collateral, so he sells it off in pieces as "ancient trinkets" and owes her rent like everyone else. He is not an astronaut
// and never claims to be: he is a Gentleman Inventor, and will tell you so.
//
// He greets you when you walk in, reacts to what you buy, sell, erase and reroll, grumbles when you cannot pay, and chats if
// you poke his portrait. Lines come from shuffled bags (every line once before any repeat, and a new bag never opens on the
// last line played), saved so relaunching the game does not bring the same lines back. The line on screen lives in
// S.ui.merchant, so the market can be rebuilt without him changing his mind. During the Reckoning the Moon holds the stage
// and Wilbur stays quiet.

import {
  EVO_LINES, BUY_CHARTER, BUY_RARE, BUY_STREAK, CHAT_TIERS, COLLECTOR_LINES, GREET_AFTER_LOSS, GREET_AFTER_WIN, GREET_DAILY, GREET_FIRST,
  GREET_FRIEND, GREET_REGULAR, GREET_WAGER_LOST, GREET_WAGER_WON, PACK_PICK, PACK_SKIP, SATCHEL_LINES, TOSS_HEADS, TOSS_PASS,
  TOSS_TAILS,
} from './merchant-lines';
import { MERCHANT_LINES_MORE } from './merchant-lines-more';
import { relationship, type Mood } from './merchant-story';

export type MerchantMood = Mood;

/** The situations with a pool of their own. A Collector's or Satchel's pool is named `boss:<id>` / `sat:<id>`. */
export type MerchantKey =
  | 'greet' | 'greetRegular' | 'greetFriend' | 'greetFirst' | 'greetAfterLoss' | 'greetAfterWin' | 'greetDaily'
  | 'greetBoss' | 'greetRich' | 'greetBroke' | 'greetLate'
  | 'buyTrinket' | 'buyTile' | 'buySpirit' | 'buyStar' | 'buyPack' | 'buyDear' | 'buyRare' | 'buyCharter' | 'buyStreak'
  | 'reroll' | 'rerollDear' | 'broke' | 'full' | 'packPick' | 'packSkip'
  | 'sell' | 'erase' | 'browse'
  | 'chatDone' | 'buyLegend' | 'spentOut' | 'soldOut' | 'buyback' | 'lostLegend' | 'leaveEmpty'
  | 'chat0' | 'chat1' | 'chat2' | 'chat3' | 'chat4'
  | 'greetWagerWon' | 'greetWagerLost' | 'tossHeads' | 'tossTails' | 'tossPass';
export type PoolId = MerchantKey | `boss:${string}` | `sat:${string}` | `evo:${string}`;

export interface MerchantSay { say: string; mood: MerchantMood }

const MOOD: Record<MerchantKey, MerchantMood> = {
  greet: 'open', greetRegular: 'open', greetFriend: 'glad', greetFirst: 'open', greetAfterLoss: 'wry', greetAfterWin: 'glad', greetDaily: 'wry',
  greetBoss: 'wry', greetRich: 'wry', greetBroke: 'open', greetLate: 'open',
  buyTrinket: 'glad', buyTile: 'glad', buySpirit: 'glad', buyStar: 'glad', buyPack: 'glad', buyDear: 'glad', buyRare: 'glad', buyCharter: 'glad', buyStreak: 'glad',
  reroll: 'wry', rerollDear: 'sour', broke: 'sour', full: 'wry', packPick: 'glad', packSkip: 'wry',
  sell: 'wry', erase: 'wry', browse: 'open',
  chatDone: 'open', buyLegend: 'glad', spentOut: 'glad', soldOut: 'glad', buyback: 'wry', lostLegend: 'sour', leaveEmpty: 'wry',
  chat0: 'wry', chat1: 'wry', chat2: 'wry', chat3: 'wry', chat4: 'glad',
  greetWagerWon: 'glad', greetWagerLost: 'wry', tossHeads: 'glad', tossTails: 'sour', tossPass: 'glad',
};

/** {n} is the night, {gold} the purse, {cost} what the thing costs. */
const BASE_MERCHANT_LINES: Record<MerchantKey, string[]> = {
  greet: [
    'Welcome, welcome! Mind the nose cone, it is also the counter. Wilbur Fizzlebottom, Gentleman Inventor, at your service.',
    'A customer! Do you know how long it has been? Eleven minutes. It felt longer.',
    'Everything is genuine, ancient, and definitely not from my rocket.',
    'Night {n}! The Moon says I owe her rent. I say I am a cultural attraction.',
    'Browse! Touch things! Only the green ones. The orange ones are still warm.',
    'Fresh stock! Fresh meaning I found it in the crater this morning.',
    'You look like a person with a plan. I had a plan once. It had a launch pad. It had... most of a launch pad.',
    'Hello, friend! Hold this. No, hold it properly. It is mostly stable.',
    'Prices are fair. Fair by the standards of a gentleman who lives in a crater.',
    'Careful of the sparks. They are decorative. Mostly.',
    'Step right up! I accept gold, tiles, and anything that floats.',
    'Do not mention the landing. I have been told I get quiet when it comes up.',
    'Everything here has been personally inspected by me. For a few seconds.',
    'Back again! The Moon says customers are a privilege. I say they are rent money.',
  ],
  greetBoss: [
    'The Collector is next, friend. I would buy something with a lot of bang. I am an expert in bang.',
    'Whoever is waiting for you tonight, they have not shopped here. That is their mistake and yours.',
    'The Collector? I met one on my second week up here. I have been very polite since.',
    'Big night coming. Buy something that works. I realize my track record here is thin.',
    'Fight well! And if it goes badly, I will have what is left of you on sale by morning.',
    'You are about to face a Collector. I once faced a garden hose. You are braver than I am.',
  ],
  greetRich: [
    'Is that a full purse? Sit, sit, take the good chair. I will make tea. In what was once a thruster.',
    '{gold} gold! I have not seen that much since the launch fund. I mean that. It was gone by Tuesday.',
    'With that kind of money, I could finally afford a real rocket. Ha! I would not. I might. Buy something.',
    'Oh, a spender! My heart. Do not drop it. It is a loan from a very persuasive toaster.',
    'You are rich, aren\'t you. The Moon will notice. Please spend it before she does.',
    'Interest is lovely, friend, but have you considered spending it on me?',
  ],
  greetBroke: [
    'Empty pockets? Me too. We are practically business partners.',
    'Short on gold? I have been short on everything for years. You get used to it. You do not.',
    'Look for free! It is what I do most nights. Alone. Mostly to myself.',
    'You can afford nothing? Then you will fit right in. Welcome to the Moon.',
    'No gold, no problem. I accept compliments. Not as payment. But they help.',
    'A few coins and a dream. I have a few coins and a crater. We are not so different.',
  ],
  greetLate: [
    'Night {n}! You have outlasted my second rocket. Come in, come in.',
    'Night {n} already? I have been here longer than that, but nobody counts mine.',
    'You are going so far. I got four hundred miles and a lot of regret.',
    'Night {n}! I have only seen one other customer reach this deep. I do not talk about him.',
  ],
  buyTrinket: [
    'A fine trinket! It will pay for itself. If it does not, check the label. Not the label. There is no label.',
    'That one has a lot of character. Some of it is rust.',
    'Excellent! I found that one next to my ejection seat. Good pedigree.',
    'Sold! No refunds, only a polite wave.',
    'You have an eye. A lot of people just see a dented funnel. You see a funnel with a past.',
    'Treat it kindly. I took it from the wreck of my very first dream.',
    'I would shake your hand, but I am held together by string and good breeding.',
    'That one hums at night. I have decided it is friendly. Do not test that.',
    'It is yours! The last owner is also me. Do not tell the Moon about the resale.',
  ],
  buyTile: [
    'A tile! Into the bag it goes. May it never end up in my rocket. Long story.',
    'Tiles are sociable. Let it mingle.',
    'It is lucky. I have never tested this. That is how luck works.',
    'Sold! Shuffle well, friend. I shuffled once and a whole engine fell off.',
    'A solid choice. Hold it up to the light and you can see right through it. That is a feature.',
    'It fell off a better spaceship than mine, probably. Enjoy.',
    'Good tile. It will go far. Further than my rocket. Most things would.',
  ],
  buySpirit: [
    'A Spirit! He is chatty. Do not feed him after midnight. It is not a gag. It is a rule I learned.',
    'Ah, a Spirit. I thought I was the only one up here with imaginary friends. Welcome to the club.',
    'Be nice to it. Spirits remember who laughed at their rockets.',
    'It chose you, really. I only wiped it off.',
    'Take good care. Mine kept telling me to go back. I did not listen.',
    'A Spirit Tile! Keep it away from the ignition switch. I mean, anywhere.',
  ],
  buyStar: [
    'Stars! I am an expert. I have been staring at them for years. Mostly out of a window with no glass.',
    'A little starlight for your best habit. Splendid.',
    'Level up! The patterns grow taller. Mine only grew more tilted.',
    'That one is a good star. I know. I have looked at it every night since I landed.',
    'Stars, delivered. I cannot give you my way home, but I can give you these.',
  ],
  buyPack: [
    'A packet! Open it gently. Last time I opened one roughly, a rocket resulted.',
    'Rip, rip, rip! The sweetest sound. Second sweetest. The first is a rocket that does not explode.',
    'A lucky bag! I assembled these personally. I have no idea what is inside.',
    'Do not shake it. It does not like being shaken. Learned that in the crash.',
    'Good choice! Pick carefully. I do not do exchanges. I do hugs, sometimes.',
    'Fortune favors the brave. And the one holding the packet. That is you.',
  ],
  buyDear: [
    'Oh, that is the good stuff! Pricey, yes. It took me weeks to find. And a day to lift.',
    'A big spender! I shall name a crater after you. A small one.',
    'You just bought my rent. Thank you, friend. The Moon thanks you. She is nicer to me today.',
    'Magnificent! I would shake your hand, but... the string. You understand.',
    'That is the best thing I own. I am going to miss it. I will think about it. Briefly.',
    'A purchase worth bragging about. I will do the bragging. For you.',
  ],
  reroll: [
    'You do not like my stock? New stock, then! I have a crater full.',
    'The shelves, they shuffle. I did not rig this. I rigged something. Not this.',
    'Fresh stock! Same Wilbur. Same waistcoat.',
    'Rrrrip! There. Is that better? Is it? Tell me it is.',
    'Not what you wanted? I never get what I want either. Look at me. Look where I live.',
    'Let me see what the night washed in. Ah. This. Probably fine.',
    'My back is full of rocket. Please be satisfied this time.',
    'Reroll, reroll! I love a customer who keeps their options open. I only have the one.',
  ],
  rerollDear: [
    'Again?! The shelves are getting dizzy. I am getting dizzy. It is mostly the fumes.',
    'You are going to run me out of stock. I have a limited supply of salvage!',
    'Every reroll costs me a little too. In dignity. I did not have much.',
    'Friend, the first batch was lovely. Just a thought.',
    'You are wearing a hole in my inventory. It is mostly holes already.',
    'My knees, friend. My knees! I have two. They are original. Be kind.',
  ],
  broke: [
    'Not enough gold, friend. This is a business, not a launch pad. Nobody gets lifted for free.',
    'Your purse and my price tag disagree. I side with the price tag. It is the more reliable of us.',
    'I do not do credit. The Moon does credit, and look at me.',
    'Short, friend. Sell something, save up, or wait for a better crash.',
    'I would give it to you free, but I have rent. She counts every coin.',
    'A little more gold and it is yours. A little less hope and we would both be happier.',
    'Pockets: empty. Optimism: full. Stall: closed to that combination.',
    'Haggling is a sport, but you need to bring something to the field. Gold counts.',
  ],
  full: [
    'Your shelves are full, friend. Sell something or build a grander shelf.',
    'No room! Where will I put it? In your hair? Make some space first.',
    'You cannot carry any more of that. I tried to carry too much once. It ended in a crater.',
    'Full rack, full of regret. Sell one first. I will take it gladly.',
  ],
  sell: [
    'Selling? I will give you a fair price. Half. Always half. It is a rule I made up.',
    'Hm, hm. Used. I see. Good bones. Half. No. Half. Fine.',
    'Sold back to me, is it? I always get them in the end.',
    'Parting is such sweet profit, friend.',
    'Ah, I remember this one. I sold it to you for more. Do not ask me about the math.',
    'Gold in your pocket, less clutter in your life. That is called wisdom. I got it from a broken radio.',
    'It will go to a better home. A shelf. Mine.',
  ],
  erase: [
    'Rubbing out a tile? Brave. A bit rude. But brave.',
    'Gone. Poof! I have a gift for that. I am very good at making things disappear. I made a rocket disappear once.',
    'A cleaner bag is a happier bag. Mostly. Sometimes it is just a lonelier one.',
    'Rest well, little tile. You were a good tile. Or a bad one. I did not look.',
    'The sweetest sound in retail: nothing at all.',
  ],
  // After three chats in one market: he has a shop to run.
  chatDone: [
    'I do have a shop to run, friend. Buy something and I will tell you anything.',
    'That is all the stories I give away for free tonight. The rest are for paying customers.',
    'Enough about me! There is plenty about me. But there are also wares.',
    'I must polish the stock now. It does not polish itself. I have asked.',
    'Save some questions for next time. I have to save some answers.',
  ],
  // The rare moments that always earn a line (see docs/design/wilbur-rules.html).
  buyLegend: [
    'I was saving that for my retirement. And for my rocket. Mostly the rocket.',
    'A legend! It leaves my shelf and takes a little of my heart with it. And all of your gold.',
    'You have bought the finest thing I own. I shall have to start calling the second finest thing "the finest".',
    'Handle it gently. It is older than the Moon. Do not tell the Moon.',
    'That one does not come round twice. I know. I have tried to find another. Twice.',
  ],
  spentOut: [
    'Every coin! I shall frame one. I cannot. You have none left.',
    'Your purse is empty and my heart is full. That is how commerce is meant to feel.',
    'Down to nothing! A bold strategy. I respect it. I live in a crater.',
    'Not a copper left? Then we are equals, friend. Mostly equals. I have a rocket.',
    'You spent it all here. I am touched. I am also counting.',
  ],
  soldOut: [
    'Sold out! I have never been sold out. I need to sit down. On the counter. It is also the nose cone.',
    'The shelves are bare! I shall have to go and find more things. In the crater. Where things are.',
    'Everything! You bought everything! I must write to my mother. She said this would never happen.',
    'An empty stall. It is beautiful. It echoes.',
  ],
  buyback: [
    'Returns! Within the hour! A record.',
    'Back already? It missed me. They always miss me.',
    'I see you have tried it and found it wanting. So did I. That is why I sold it.',
    'Bought and sold in one night. You are a merchant now. Welcome to the crater.',
  ],
  lostLegend: [
    'You... rerolled that. I will tell no one. I will think about it forever.',
    'That was a legend, friend. It has gone back to the crater. It may never forgive us.',
    'Gone, just like that. I polished it this morning. With my sleeve. My good sleeve.',
    'Ah. You did not want the finest thing on my shelf. Bold. Wrong, but bold.',
  ],
  leaveEmpty: [
    'Window shopping! A fine tradition. Not a profitable one.',
    'Nothing? Not even a tile? I shall put the kettle back.',
    'Come back with a fuller purse! Or the same purse and fewer doubts.',
    'Off you go, then. The stock will be here. Probably. Mostly.',
    'Leaving with your gold? How very sensible. I disapprove.',
  ],
  browse: [
    'Go on, pick it up. If you break it, you bought it. That is the law of the stall. Also the law of my rocket.',
    'Ah, you read the small print. Brave. There is no small print. I never wrote any.',
    'Looks better in the lantern light, does it not? Everything does. Including me.',
    'I can drop the price. A little. A tiny little. Ha! Joking! I have rent.',
    'Hm. That one. I knew you would ask.',
    'Take your time. The Moon has all night. So do I. I have nowhere else to be.',
    'Careful. That one has opinions.',
    'I found that one on the second day, right next to my left boot. A fine piece.',
    'You are going to buy it. I can tell. You have the face. The face of a man who has also crashed.',
    'A fine eye. Every fine eye costs extra.',
    'Squeeze it, shake it, hold it to the light. All free. Buying is the paid part.',
    'It is cheaper than a Collector\'s mood. Not much cheaper.',
  ],
  greetRegular: GREET_REGULAR, greetFriend: GREET_FRIEND, greetFirst: GREET_FIRST, greetAfterLoss: GREET_AFTER_LOSS, greetAfterWin: GREET_AFTER_WIN,
  greetDaily: GREET_DAILY, buyRare: BUY_RARE, buyCharter: BUY_CHARTER, buyStreak: BUY_STREAK, packPick: PACK_PICK, packSkip: PACK_SKIP,
  chat0: CHAT_TIERS[0], chat1: CHAT_TIERS[1], chat2: CHAT_TIERS[2], chat3: CHAT_TIERS[3], chat4: CHAT_TIERS[4],
  greetWagerWon: GREET_WAGER_WON, greetWagerLost: GREET_WAGER_LOST, tossHeads: TOSS_HEADS, tossTails: TOSS_TAILS, tossPass: TOSS_PASS,
};

export const MERCHANT_LINES: Record<MerchantKey, string[]> = Object.fromEntries(
  (Object.keys(BASE_MERCHANT_LINES) as MerchantKey[]).map((k) => [k, [...BASE_MERCHANT_LINES[k], ...(MERCHANT_LINES_MORE[k] ?? [])]]),
) as Record<MerchantKey, string[]>;

// ---------- the shuffle bag ----------

type Bag = { rest: number[]; last: number };
const BAGS_KEY = 'dttm.merchanttalk';
let bags: Record<string, Bag> | null = null;

/** The lines of a pool, and the mood they are said in. */
function poolOf(id: string): { lines: string[]; mood: MerchantMood } | null {
  if (id.startsWith('boss:')) { const l = COLLECTOR_LINES[id.slice(5)]; return l ? { lines: l, mood: 'wry' } : null; }
  if (id.startsWith('evo:')) { const l = EVO_LINES[id.slice(4)]; return l ? { lines: l, mood: 'wry' } : null; }
  if (id.startsWith('sat:')) { const l = SATCHEL_LINES[id.slice(4)]; return l ? { lines: l, mood: 'open' } : null; }
  const l = MERCHANT_LINES[id as MerchantKey];
  return l ? { lines: l, mood: MOOD[id as MerchantKey] } : null;
}
export const hasPool = (id: string): boolean => poolOf(id) !== null;

function loadBags(): Record<string, Bag> {
  if (bags) return bags;
  bags = {};
  try {
    const raw = JSON.parse(localStorage.getItem(BAGS_KEY) ?? '{}') as Record<string, Bag>;
    for (const [key, b] of Object.entries(raw)) {
      const size = poolOf(key)?.lines.length;
      // Ignore a saved bag that no longer matches the pool (lines were added or removed).
      if (size && Array.isArray(b?.rest) && b.rest.every((i) => Number.isInteger(i) && i >= 0 && i < size)
        && Number.isInteger(b.last) && b.last < size) bags[key] = { rest: [...b.rest], last: b.last };
    }
  } catch { /* no saved bags */ }
  return bags;
}
function saveBags(): void {
  try { localStorage.setItem(BAGS_KEY, JSON.stringify(bags)); } catch { /* ignore */ }
}

/** Test hook: forget the in-memory bags so they are reloaded from storage. */
export function _forgetMerchantBags(): void { bags = null; }

export interface MerchantCtx { night?: number; gold?: number; cost?: number }

/** The next line for a situation. Every line plays once before any repeats; a new bag never opens on the last line played. */
export function pickMerchantLine(id: PoolId, ctx: MerchantCtx = {}, rnd: () => number = Math.random): MerchantSay {
  const pool = poolOf(id);
  if (!pool) throw new Error(`No merchant lines for ${id}`);
  const all = loadBags();
  const bag = all[id] ?? (all[id] = { rest: [], last: -1 });
  if (!bag.rest.length) {
    const order = pool.lines.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const n = order.length;
    if (n > 1 && order[n - 1] === bag.last) [order[n - 1], order[0]] = [order[0], order[n - 1]]; // pop() takes from the end
    bag.rest = order;
  }
  bag.last = bag.rest.pop()!;
  saveBags();
  const say = pool.lines[bag.last]
    .replaceAll('{n}', String(ctx.night ?? 1))
    .replaceAll('{gold}', String(ctx.gold ?? 0))
    .replaceAll('{cost}', String(ctx.cost ?? 0));
  return { say, mood: pool.mood };
}

/** The chat tiers open to him now: the first is always, the rest as the story moves past the beats that earn them. */
const CHAT_UNLOCK = [0, 3, 6, 9, 11];
export function chatTiers(beatsTold: number): number[] {
  return CHAT_UNLOCK.map((need, i) => (beatsTold >= need ? i : -1)).filter((i) => i >= 0);
}

/** Which tier of chat a poke draws from: half the time the newest open tier, otherwise any open one. */
export function chatKey(beatsTold: number, rnd: () => number = Math.random): MerchantKey {
  const open = chatTiers(beatsTold);
  const tier = open.length > 1 && rnd() < 0.5 ? open[open.length - 1] : open[Math.floor(rnd() * open.length)];
  return `chat${tier}` as MerchantKey;
}

export interface GreetCtx {
  night: number; hour: number; gold: number;
  /** Markets visited across every run (decides stranger, regular or friend). */
  visits: number;
  /** The Collector waiting at the end of this Night, and the Satchel in play. */
  bossId?: string; satchelId?: string;
  daily?: boolean;
  /** How the run before this one ended, when there was one. */
  lastRun?: 'won' | 'lost';
  /** How a wager of Glim's went in the round just played, when there was one (for the player). */
  wager?: 'won' | 'lost';
  /** An Evolution the player holds one half of (what it becomes), for Wilbur to hint at. */
  evo?: string;
}

/** Which pool a plain greeting comes from. Special occasions (a new run, Glim's wager just settled, a Collector next, a fat or empty purse) often win; otherwise how well he knows you. */
export function greetKey(c: GreetCtx, rnd: () => number = Math.random): PoolId {
  const roll = rnd();
  if (c.night === 1 && c.hour === 0) {
    if (c.daily && roll < 0.25) return 'greetDaily';
    if (c.lastRun && roll < 0.55) return c.lastRun === 'won' ? 'greetAfterWin' : 'greetAfterLoss';
    if (c.satchelId && hasPool(`sat:${c.satchelId}`) && roll < 0.8) return `sat:${c.satchelId}`;
    return 'greetFirst';
  }
  if (c.wager && roll < 0.5) return c.wager === 'won' ? 'greetWagerWon' : 'greetWagerLost';
  if (c.evo && hasPool(`evo:${c.evo}`) && roll < 0.3) return `evo:${c.evo}`;
  if (c.hour === 2) return c.bossId && hasPool(`boss:${c.bossId}`) && roll < 0.75 ? `boss:${c.bossId}` : 'greetBoss';
  if (c.gold >= 25 && roll < 0.6) return 'greetRich';
  if (c.gold <= 2 && roll < 0.6) return 'greetBroke';
  if (c.night >= 6 && roll < 0.35) return 'greetLate';
  const rel = relationship(c.visits);
  return rel === 'stranger' ? 'greet' : rel === 'regular' ? 'greetRegular' : 'greetFriend';
}

/** What buying a ware makes him say: dear things first, then rare ones, then a spree, then the kind of ware. */
export function buyKey(kind: 'trinket' | 'tile' | 'spirit' | 'star' | 'pack', cost: number, o: { rare?: boolean; bought?: number } = {}): MerchantKey {
  if (cost >= 10) return 'buyDear';
  if (o.rare) return 'buyRare';
  if ((o.bought ?? 0) >= 2) return 'buyStreak';
  return kind === 'trinket' ? 'buyTrinket' : kind === 'tile' ? 'buyTile' : kind === 'spirit' ? 'buySpirit' : kind === 'star' ? 'buyStar' : 'buyPack';
}
