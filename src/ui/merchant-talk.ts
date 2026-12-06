// Auntie Lantern: the Night Market's stallkeeper.
//
// She is not the Moon. The Moon lends; Auntie Lantern only sells, and she has opinions about both. She greets you when
// you walk in, reacts to what you buy, sell, erase and reroll, grumbles when you cannot pay, and chats if you poke her.
//
// Lines come from shuffled bags (every line once before any repeat, and a new bag never opens on the last line played),
// saved so relaunching the game does not bring the same lines back. The line on screen lives in S.ui.merchant, so the
// market can be rebuilt without her changing her mind. During the Reckoning the Moon holds the stage and Auntie stays quiet.

export type MerchantMood = 'open' | 'glad' | 'wry' | 'sour';

export type MerchantKey =
  | 'greet' | 'greetBoss' | 'greetRich' | 'greetBroke' | 'greetLate'
  | 'buyTrinket' | 'buyTile' | 'buySpirit' | 'buyStar' | 'buyPack' | 'buyDear'
  | 'reroll' | 'rerollDear' | 'broke' | 'full'
  | 'sell' | 'erase' | 'browse' | 'chat';

export interface MerchantSay { say: string; mood: MerchantMood }

const MOOD: Record<MerchantKey, MerchantMood> = {
  greet: 'open', greetBoss: 'wry', greetRich: 'wry', greetBroke: 'open', greetLate: 'open',
  buyTrinket: 'glad', buyTile: 'glad', buySpirit: 'glad', buyStar: 'glad', buyPack: 'glad', buyDear: 'glad',
  reroll: 'wry', rerollDear: 'sour', broke: 'sour', full: 'wry',
  sell: 'wry', erase: 'wry', browse: 'open', chat: 'wry',
};

/** {n} is the night, {gold} the purse, {cost} what the thing costs. */
export const MERCHANT_LINES: Record<MerchantKey, string[]> = {
  greet: [
    'Come in, come in! Mind the lanterns, mind the prices.',
    'Ah, my favorite debtor. Look around. Looking is free. Everything else is not.',
    'Fresh stock, fresh tea, fresh lies about the quality. Sit!',
    'Welcome to my stall. Night {n} and the tiles are still warm.',
    'You look like someone who needs a miracle. I have three, slightly used.',
    'Careful where you step. That jade frog bites.',
    'The Moon sent you? No. You came on your own. I like that.',
    'Browse, browse. Nobody ever bought anything by standing still. Well. Rarely.',
    'Back again! The shelves missed you. I missed your coin.',
    'I sell luck by the ounce. Today it is cheap. Do not tell the Moon.',
    'Hello, dear. Have you eaten? No? Then buy something, I need the money for noodles.',
    'Everything is priced fairly. For me.',
    'Night {n}, and still breathing. Good. The dead are terrible customers.',
    'Tea? Chair? Terrible bargain? I have all three.',
  ],
  greetBoss: [
    'The Collector is next, dear. I would buy something sharp. Or something fast.',
    'Facing the Collector after this? Then buy like you mean it.',
    'A Collector waits behind my curtain. I do not charge extra for the dread.',
    'Whoever is coming for you tonight, they are not shopping. You are. Hurry.',
    'The tithe has teeth tonight. Arm yourself, then pay me.',
    'I have seen that Collector at my door. They never buy. Rude.',
  ],
  greetRich: [
    'Oh! Look at that purse. It is practically singing. Let me turn the music up.',
    '{gold} gold in your pocket? Sit down, sit down, I will bring the good tea.',
    'So much gold. I cannot be responsible for what the shelves do.',
    'Do not hide that purse behind your hand, dear. I already saw it. We are family now.',
    'A fat purse is just a debt in a nicer coat. Let us fix that.',
    'Interest is lovely, but have you tried spending? It is much more fun.',
  ],
  greetBroke: [
    'Pockets empty? No shame. Browse. Dream. Come back richer.',
    'Almost nothing in the purse. Well. Even the Moon started small.',
    'I do not give credit. I give sympathy. It is free and worth exactly that.',
    'You can afford to look. I allow it. Do not touch the fragile things.',
    'Thin purse, thick determination. I respect that. Slightly.',
    'A few coins and a big dream. That is how every stall in this market started.',
  ],
  greetLate: [
    'Night {n} already. You are further than most. Come, spend while you can.',
    'Night {n}! The rest of them stopped coming. Sit. Eat. Buy something terrifying.',
    'Look at you, Night {n}. I will have to raise my prices out of respect.',
    'Deep into the run now, aren\'t we. The good stock goes to the brave.',
  ],
  buyTrinket: [
    'A fine trinket! It will pay for itself. Probably. Spiritually.',
    'Lovely choice. Handle with care, polish with pride.',
    'That one hums at night. Do not be alarmed. Or do. It is good for business.',
    'Excellent! It looks better on you than on my shelf.',
    'Sold! No refunds, only regrets, and I do not stock those.',
    'You have an eye for the odd little things. I like odd little things.',
    'Take it, take it. It has been staring at me for days.',
    'A trinket for the road. May it be luckier than the last owner. He is fine, though. Mostly.',
    'Ooh. The brass one. My late husband bought three of those. None survived.',
  ],
  buyTile: [
    'A tile for the bag! Every bag deserves a little character.',
    'It will make friends in there. Tiles are sociable. Mostly.',
    'Sold, and tucked away. May it be drawn at precisely the right time.',
    'A good tile is a quiet blessing. Shuffle well, dear.',
    'You will thank me when it lands in the center.',
    'That one is lucky. I have never actually tested this. Enjoy.',
    'Into the bag it goes. Do not let the other tiles bully it.',
  ],
  buySpirit: [
    'A Spirit! He will be good company. A bit chatty, but good company.',
    'Treat it kindly and it will treat your score kindly. Mostly.',
    'Ah, the spirit. Feed it incense and compliments, in that order.',
    'It chose you, really. I just handled the paperwork.',
    'A Spirit Tile! Do not let it near the tea. Last time was a disaster.',
    'Take good care. Spirits remember who was rude to them.',
  ],
  buyStar: [
    'Stars! Wise. The patterns grow stronger when you look at them kindly.',
    'A little starlight for your best habit. Lovely.',
    'Level up! Do tell the Moon. Or do not. She gets so sulky.',
    'Starlight, bottled and delivered. You will not find fresher.',
    'Your patterns just got a little taller. Stand up straight, patterns.',
  ],
  buyPack: [
    'A packet! Open it gently. Luck bruises.',
    'Rip, rip, rip. Is there anything better than the sound of luck being unwrapped?',
    'A lucky bag! I packed them myself. I have no idea what is in them.',
    'Good, good. Choose carefully. I do not do exchanges. I do do tears.',
    'Fortune favors the one who bought the packet. It said so on the packet.',
    'Do not shake it. It hates being shaken. Everyone does.',
  ],
  buyDear: [
    'Oh, that one! Expensive, yes. But I wept to price it, so you must buy it. Thank you.',
    'A big spender. Sit, sit, I will fetch the nice biscuits.',
    'That is my retirement plan you just bought. May it serve you better than it served me.',
    'Magnificent! I shall light a lantern in your name. A small one. They are expensive.',
    'You are going to make me weep with joy, dear. Please do it again.',
    'A purchase worth bragging about. I certainly will.',
  ],
  reroll: [
    'You do not like my stock? New stock, then. Careful, I am sensitive.',
    'The shelves, they shuffle. The prices, they do not.',
    'Fresh stock. Same Auntie. Same scowl.',
    'Rrrrip! There. Is that better? Is it?',
    'Not what you wanted? I never do. That is the joy of retail.',
    'A reroll! I love a customer who keeps their options open. And mine empty.',
    'Let me see what the night dragged in. Ah. This.',
    'My back hurts from carrying that. Please be satisfied this time.',
  ],
  rerollDear: [
    'Again?! That is a lot of shuffling for one purse.',
    'Every reroll costs me a little too. In patience. Not coin. Coin is yours.',
    'The shelves are getting dizzy, dear.',
    'You are going to wear a hole in my stock at this rate.',
    'My knees, dear. My knees! Pick one, please.',
    'You know, the first batch was lovely. Just saying.',
  ],
  broke: [
    'Not enough coin, dear. The tile does not take compliments.',
    'Mmm. Your purse and my price tag disagree. I side with the price tag.',
    'I do not do credit. The Moon does credit, and look how that went.',
    'Short, dear. Sell something, or save up, or beg the Moon. Beg her politely.',
    'I would give it to you for free, but then I would be you. And I do not want your debts.',
    'A little more gold and it is yours. A little less hope and we would both be happier.',
    'Pockets: empty. Hope: full. Stall: closed to that combination.',
    'Haggling is a sport, but only if you bring the coin to play with.',
  ],
  full: [
    'Your shelves are full, dear. Sell something or make a bigger home.',
    'No room! Where will I put it? In your hair? Make space first.',
    'You cannot carry any more of that. I tried. It is a physics thing.',
    'Full rack, full of regret. Sell one first. I will take it gladly.',
  ],
  sell: [
    'Selling? Oh, I will give you a fair price. Half is always fair.',
    'Hm, hm. Used. I see. Good bones, though. A quarter. No, half. Fine.',
    'Sold back to me, is it? I always get them in the end.',
    'Parting is such sweet profit, dear.',
    'Ah, I remember this one. I sold it to you for more. Do not ask me about the math.',
    'Gold in your pocket and less clutter in your life. That is called wisdom.',
    'It will go to a better home. A shelf. Mine.',
  ],
  erase: [
    'Rubbing out a tile? Oh, so brave. Slightly mean. But brave.',
    'Gone. As if it never existed. I have a gift for that. So does the Moon.',
    'A cleaner bag is a happier bag. Mostly. Sometimes it is just a lonelier one.',
    'Rest well, little tile. You were a good tile. Or a bad one. I did not look.',
    'Poof! The sweetest sound in retail: nothing at all.',
  ],
  browse: [
    'Go on, pick it up. If you break it, you bought it. That is the law of the stall.',
    'Ah, you have chosen to read the small print. Brave.',
    'Looks better in the lantern light, does it not?',
    'I can drop the price. A little. A tiny little. Ha! Joking!',
    'Hm. That one. I knew you would ask.',
    'Take your time. The Moon has all night. So do I. I am just paid by the hour.',
    'Careful. That one has opinions.',
    'My late husband swore by that one. He is, well. He swore by it.',
    'You are going to buy it. I can tell. You have the face.',
    'A fine eye. Every fine eye costs extra.',
    'Squeeze it, shake it, hold it to the light. All free. Buying is the paid part.',
    'It is cheaper than a Collector\'s mood. Not much cheaper.',
  ],
  chat: [
    'The Moon owes me for the lanterns. Do not tell her I said so.',
    'I have kept this stall for four hundred nights. Not one of them dull.',
    'People say the market never closes. They are right. I have not slept since the Fourth Dynasty.',
    'Between us, the tithe is a bit much. I pay in dumplings.',
    'My tea has a thousand leaves. I counted. Twice. It was a Tuesday.',
    'I knew your type the moment you walked in. Reckless. Hopeful. Short of cash.',
    'That Collector with the mask? He once owed me for a mooncake. Still does.',
    'Never trust a lantern that does not flicker. They are hiding something.',
    'Do not poke the stallkeeper. It is rude. Do it again.',
    'The market is older than the debt. The debt just thinks it is bigger.',
    'I am retiring at the end of the month. I have been retiring for eight hundred years.',
    'Want a secret? The best deals are the ones that look worst. Do not repeat that.',
    'A debt is only a promise you have not finished keeping. Mine are mostly noodles.',
    'The tiles talk at night. They talk mostly about you. Mostly nicely.',
    'Back in my day, the Moon owed us. Now we owe the Moon. Progress.',
    'If you see a rabbit in a vest, do not buy anything from him. Ha! That is my competition.',
  ],
};

// ---------- the shuffle bag ----------

type Bag = { rest: number[]; last: number };
const BAGS_KEY = 'dttm.merchanttalk';
let bags: Record<string, Bag> | null = null;

function loadBags(): Record<string, Bag> {
  if (bags) return bags;
  bags = {};
  try {
    const raw = JSON.parse(localStorage.getItem(BAGS_KEY) ?? '{}') as Record<string, Bag>;
    for (const [key, b] of Object.entries(raw)) {
      const size = MERCHANT_LINES[key as MerchantKey]?.length;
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
export function pickMerchantLine(key: MerchantKey, ctx: MerchantCtx = {}, rnd: () => number = Math.random): MerchantSay {
  const pool = MERCHANT_LINES[key];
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
  const say = pool[bag.last]
    .replaceAll('{n}', String(ctx.night ?? 1))
    .replaceAll('{gold}', String(ctx.gold ?? 0))
    .replaceAll('{cost}', String(ctx.cost ?? 0));
  return { say, mood: MOOD[key] };
}

/** Which greeting fits the market the run has just walked into. */
export function greetKey(s: { night: number; hour: number; gold: number; reckoning?: boolean }): MerchantKey {
  if (s.hour === 2) return 'greetBoss';
  if (s.gold >= 25) return 'greetRich';
  if (s.gold <= 2) return 'greetBroke';
  if (s.night >= 6) return 'greetLate';
  return 'greet';
}

/** What buying a kind of ware makes her say; expensive things get their own pool. */
export function buyKey(kind: 'trinket' | 'tile' | 'spirit' | 'star' | 'pack', cost: number): MerchantKey {
  if (cost >= 10) return 'buyDear';
  return kind === 'trinket' ? 'buyTrinket' : kind === 'tile' ? 'buyTile' : kind === 'spirit' ? 'buySpirit' : kind === 'star' ? 'buyStar' : 'buyPack';
}
