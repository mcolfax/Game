// Wilbur Fizzlebottom's barks, by situation. The logic that picks from them is in merchant-talk.ts; the story he tells over
// many runs is in merchant-story.ts. Every line must fit his bubble (200 characters at most) and none may repeat.
//
// Voice: a pompous, impeccably dressed gentleman inventor, earnest rather than snide. Cheerfully failed at everything, and
// proud of it. He is never cruel to the player, only to himself. The Moon is "she"; the cat is Admiral Biscuit.

import { COLLECTOR_LINES_MORE } from './merchant-collector-more';

/** What he says about himself when poked, in tiers that unlock as the story moves (see chatTiers in merchant-talk.ts). */
export const CHAT_TIERS: string[][] = [
  // 0: always. The market, the Moon, his airs. Nothing of his story yet.
  [
    `Do not poke the stallkeeper. It is rude. Do it again, I like the company.`,
    `The market never closes. It is the only reliable thing about the place. That, and the tea.`,
    `Never trust a lantern that does not flicker. They are hiding something. Mine flickers. I checked.`,
    `I have a rule: never sell a thing I have not at least attempted to set on fire. It builds trust.`,
    `Between us, the tithe is a bit steep. I pay mine in antiques.`,
    `That Collector with the mask once owed me for a mooncake. Still does. I do not hold grudges. I keep a ledger.`,
    `If you see a rabbit in a vest, do not buy anything from him. He is my competition. He is better at this than I am.`,
    `The tiles talk at night, you know. Mostly about you. Mostly nicely.`,
    `I have never dared ask whether the Moon takes sugar. I put in three. For courage.`,
    `A debt is only a promise you have not finished keeping. Mine are mostly on napkins.`,
    `I am something of a Gentleman Inventor, you know. Do ask me about it. Not yet. Later. I need to prepare.`,
    `The secret of good business is never to look desperate. I have been practicing since birth. It has not worked yet.`,
    `Look at the stars from here, friend. Really look. Splendid, are they not? Do not tell the Moon I said so.`,
    `I find that people buy more when I stand up straight. So I stand on a barrel. It works.`,
    `Care for a biscuit? I have none. The offer is nonetheless sincere.`,
  ],
  // 1: after the crash.
  [
    `My rocket had a tea tray. Everyone remembers the crash. Nobody remembers the tea tray.`,
    `People ask whether I regret building a rocket. I regret the landing. The rest was excellent.`,
    `I wired home every night for a month. Nobody answered. I suspect the antenna. It is a fork. A good fork, but a fork.`,
    `The nose cone makes an excellent counter. The cockpit makes an excellent wardrobe. The engine makes a very poor neighbor.`,
    `The air up here is thin, friend. I survive on pride and a leaky tank. Mostly pride.`,
    `The hardest part of building a rocket is the part after the building. I would write a book. I have no paper.`,
    `Everyone said a gentleman should not go to the Moon in a drawing room chair. Well. Look who is on the Moon. In a chair.`,
    `I called it the Mark Four because there was no One to Three. I thought it sounded distinguished.`,
    `I have measured the crater. Forty feet across. A perfect circle. The finest thing I ever made, and I made it with my entire rocket.`,
    `It is quite hard to be dignified in a crater. I have found a way. One simply refuses to leave it.`,
    `I keep the original blueprints framed. They show a lovely, gentle landing. I do not know why the rocket ignored them.`,
    `The gravity here is wonderful for the back. My lumbago has not troubled me since the crash. A silver lining. Scorched, but silver.`,
    `My stock is half wreck and half dignity. Mind which half you buy.`,
    `I once spent a week naming the crater. I proposed Fizzlebottom Basin. The Moon proposed "that hole". We compromised on "that hole".`,
  ],
  // 2: after the Admiral and Philippa.
  [
    `Admiral Biscuit sits on the stock until a customer reaches for it, and then he bites them. Affectionately.`,
    `Philippa always said I would not build a thing that left the ground. I should like to tell her I built several. They all came back down, but they left.`,
    `The Admiral has expressed no opinion on the rent. This is his way of agreeing with me.`,
    `I once invented a self-folding deck chair. It folded. With me in it. The Admiral watched. He has never forgotten.`,
    `I tried to teach the Admiral to haggle. He sits there and glares until people pay. It is, I admit, more effective than my approach.`,
    `The Humming Hat is still in the wreck somewhere. I like to think it hums to itself in the dark. Rather companionable.`,
    `Eleven rejections from the Royal Society. I keep count on one wall. The Admiral keeps count on the other. With scratches.`,
    `When I left, Philippa gave me a single cheese sandwich. I carried it all the way up. I have not had the heart to eat it. It is a fossil now.`,
    `The Admiral is not a naval officer. He is a cat. He earned the title through sheer bearing.`,
    `I did not intend the Moon as my final home. I intended her as my first stop. Plans, however, are the first things to burn.`,
    `When I was a boy I wrote to the Moon. Every night. She never wrote back. I assumed she was busy. She was. Very.`,
    `My first invention was spectacles that let you see through walls. They worked, in that you could see through the walls. There was no glass. We called it fashion.`,
    `The Admiral sleeps in the good chair. I have not the heart to move him. I sit on the barrel.`,
    `Some days I look down at the Earth and think, "Philippa is down there, rolling her eyes." It is rather comforting, really.`,
  ],
  // 3: after the offer.
  [
    `The Mark Five now has a rudimentary steering wheel. Also a second one, in case the first is lost. I am nothing if not prepared.`,
    `The lantern has still not gone out. I checked this morning. Then I thanked it, quietly. I did not want to be seen thanking it.`,
    `The Moon has not asked again about the Mark Five. This is her way of being patient. It is deeply alarming.`,
    `I wonder what a Moon does with a rocket she is given. I should hate for it to be a paperweight. She is very large. It would be a very small paperweight.`,
    `The Admiral has gone quiet since the offer. He sits at the edge of the crater and watches the Earth. I do not ask what he thinks. He would tell me.`,
    `Can a person miss a place he has never been? Home was a leaky roof and a sister who rolled her eyes. I miss it entirely.`,
    `If one were to leave, one might leave the stall to someone. The Admiral is the obvious candidate. He has the temperament. He lacks the thumbs.`,
    `I have been working out how to build a rocket from a stall. It turns out one needs a great many stalls. This is a point in favor of staying.`,
    `Four years of rent, and I still owe her the rocket twice. I cannot decide whether the Moon is generous or merely patient. She would say both.`,
    `What a thing, to be offered everything I wanted, and find I have come to like the view.`,
    `I drew the Mark Five a window. It does not open. It is purely so the Admiral may look out. He thinks it is quite fine.`,
    `Between us, I think the Moon is lonely. She lends because it is the only way anyone visits. She has never said so. I have served tea to a shadow. One notices.`,
    `The market is brighter this week. Either the lanterns have been trimmed or I have been weeping. I shall not specify.`,
    `I told the Moon a joke last night. About a rocket. She did not laugh. Three hours later, she did. It was the most terrifying and wonderful sound.`,
  ],
  // 4: after the Moon is beaten.
  [
    `Free and clear, friend! The nose cone is mine. The crater is, if anything, an easement. I feel like a landowner.`,
    `Do you know, the Moon sent flowers? Moonflowers. I did not know they existed. The Admiral sat on them within the hour.`,
    `The Mark Five stands outside the stall, quite proudly. Four feet. That is its record. It is also its ceiling. It is magnificent.`,
    `I have had a letter from Philippa. It says only "Rocket?" in very small writing. I take it as encouragement.`,
    `My new motto: "Fizzlebottom and Biscuit. Where Things Land, Eventually."`,
    `I am applying to the Royal Society again. Twelfth time. Under a new name: Wilbur Fizzlebottom, Lunar Merchant. They shall have to take that seriously.`,
    `Do try the tea. It is a new blend. The kettle is no longer part of the wreck. This is progress.`,
    `I used to think I had failed at everything. Now I think I have simply been practicing for this stall. It is a great comfort.`,
    `I am the first person ever to open a shop on the Moon. Historically, that is rather notable. I intend to be insufferable about it.`,
    `The Moon dropped by again. Sat in the good chair. Said nothing for an hour. Left with a biscuit. I think we are friends. Do not tell her I said so.`,
    `I am teaching the Admiral to keep the books. He has eaten the books. This is a metaphor for retail.`,
    `Friend, you have shopped here a long time. I have decided to name a crater after you. The small one, left of the stall. It is currently a puddle. Of what, I will not say.`,
    `The lantern is still lit. I do not need it to be. I like to think it stays out of loyalty.`,
    `Every so often I look at the wreck and feel no shame. Only a mild, affectionate embarrassment. This is growth.`,
  ],
];

export const GREET_REGULAR = [
  `Ah, my regular! I have saved you the good barrel. It is the same as the other barrels, but you will feel special.`,
  `Night {n}, and back you come! I am beginning to think you like my prices. Do not tell me otherwise.`,
  `Welcome back! I have rearranged the stock since you were last here. It looks the same. It is not.`,
  `My favorite customer returns! I say that to all of them. In your case I have checked.`,
  `Look who it is! I was just about to light the lantern. Well. It was already lit. I was about to look at it.`,
  `You again! Splendid. I was beginning to think the Moon had eaten you.`,
  `Do come in. I have been pricing things in your honor. That is, I have priced them exactly as before. In honor.`,
  `A returning patron! This stall is practically a landmark. Do sign the guest book. It is a napkin.`,
  `Ah, a face I recognize! Not a very good face. A familiar one. It is a compliment, in context.`,
  `Welcome, welcome! The usual? I have no idea what that is. Surprise me.`,
  `Good evening, friend! The wreck is warm and the tea is lukewarm. All is well.`,
  `You are becoming a fixture. I have started to dust around you. Slightly.`,
  `Night {n}. The market is lovely tonight. The prices are also lovely. One of those is true.`,
  `Back at my stall, I see! I have a good feeling about you. I also had a good feeling about the Mark Four.`,
];

export const GREET_FRIEND = [
  `Friend! The Admiral has been asking after you. He has not, in fact. He sniffed the air in your direction. It is much the same.`,
  `Welcome home, dear friend. Sit, sit. The kettle is on. It is not a kettle. It is on.`,
  `Night {n}! You keep me in business, and I do not mean that figuratively. I mean it with receipts.`,
  `Do come in. The good chair is yours. It has been yours for some time. The Admiral is simply on it.`,
  `I saw you coming from the rim of the crater. I put the kettle on and straightened my cravat. Both were tangled. It took some time.`,
  `You are, I think, my longest-standing customer. This is not a boast. It is a medal I am awarding you. It is a napkin.`,
  `Friend! Come, see what I found in the crater this morning. It is a sock. It is not mine. Fascinating.`,
  `Ah! Here you are. My day is complete, and I have not even sold anything yet. That is a lie. I sold two things. But the feeling is genuine.`,
  `Another night, another visit. I am quite sentimental about it, friend. Do not make a thing of it.`,
  `I have been practicing my greeting. "Hello. Welcome. At your service." Oh, it is you. I shall not need to practice.`,
  `Back among the antiquities! They have missed you. The Admiral has not. He is a cat. He misses no one.`,
  `Night {n}. You and I, friend, are the most loyal of the Moon's tenants. She does not know it yet.`,
  `I have a good feeling about tonight. It is probably the tea. It is probably mostly the tea.`,
  `Ah, the one person in the market who laughs at my jokes. Even the bad ones. Especially the bad ones.`,
];

export const GREET_FIRST = [
  `A fresh night! The Moon's ledger does love a clean page. So do I. Fewer corrections.`,
  `[[runs1]] Night one again! Fear not. Every great fortune begins with a modest first market and an unwise loan.`,
  `A new debt, a new beginning. I always say: begin well, and at least you will be cheerfully doomed.`,
  `Welcome to the first night! The stock is fresh, the prices are fresh, and the optimism is, frankly, obligatory.`,
  `[[runs1]] Another run begins! I put the kettle on the moment I heard the tiles shuffling.`,
  `A clean Loom and a full purse. Do not look at the tithe. It is a long way off. Look at my trinkets instead.`,
  `Night one! Do not mind the Moon. She starts out gentle. She always does. Then she does the other thing.`,
  `A fresh start! I have always thought a new beginning was the most expensive thing in the market. Do buy something.`,
];

export const GREET_AFTER_LOSS = [
  `Ah. Back so soon after that unfortunate business. Do not fret. The Moon has a long memory. I, however, have forgotten entirely.`,
  `The last run was, ah, regrettable. We shall not speak of it. I shall simply nod meaningfully. There. Done.`,
  `You look like a person who has been collected. Chin up! I have been collected. It is a form of travel.`,
  `Defeat is only a very expensive education, friend. I hold a degree in it. It is not accredited.`,
  `Sit, sit. I have tea. I have sympathy. The tea is better.`,
  `It was a hard end. I heard from a passing lantern. Let us make this one a better beginning.`,
  `Better luck this time! I always say that. It has never once been true for me. But for you, I mean it.`,
  `Failure, you know, is only success on a long, humbling installment plan. I have been paying it off for decades.`,
  `Do not be disheartened. The Moon beats everyone. She beat me. In a manner of speaking. With the ground.`,
  `A new run! Wonderful. I have saved all my cheerfulness for this exact moment. It is mostly stored in the kettle.`,
];

export const GREET_AFTER_WIN = [
  `A winner returns! Splendid! Sit in the good chair. The Admiral will move. He will not, but I shall ask.`,
  `I heard you beat the final Collector! The whole market is talking about it. By the whole market I mean me, to the cat.`,
  `Victory looks well on you, friend. Slightly smug around the edges. It is very becoming.`,
  `Back after a triumph! Do spend your winnings here. I mean, enjoy them. But also here.`,
  `You won! Do not let it go to your head. If it does, I have a hat that fits. It hums.`,
  `A conquering debtor returns! I would throw a parade, but I have no parade. I have a very short procession of one.`,
  `Congratulations on paying off the Moon. I am still working on paying off the Moon. We shall compare notes.`,
  `Another victory! The tiles have clearly taken a shine to you. I find that sort of thing very suspicious and very promising.`,
];

export const GREET_DAILY = [
  `The Daily Moon! Everyone gets the same tiles. The fairest thing about the place, which is not saying much.`,
  `A daily seed, is it? Same tiles for all, and nobody to blame but yourself. A gentleman's contest.`,
  `Today everyone is shopping the same stock. I do hope that does not make me less special.`,
  `A Daily run! Do be careful. One bad purchase and the whole world will know. By the whole world I mean the leaderboard.`,
  `Same night, same stock, same luck as every other gambler in the market. And yet I am the only one selling napkins.`,
  `The daily moon, how delightful. Everyone gets the same tiles, and I get the same stock. We are all, for once, equal.`,
];

export const BUY_RARE = [
  `Ah! A rare one! You have an eye! I have been guarding that piece for weeks. Mostly from the Admiral.`,
  `That is the finest thing on the shelf, and you chose it without hesitation. I could weep. I shall, later, privately.`,
  `A rare find, and well bought! I would say it was a bargain. It was not. But it was well bought.`,
  `Oh, that is an exquisite choice. The sort of thing one finds once in a lifetime. And then again, once a market.`,
  `I have never been so proud of a customer. I have also never been so tempted to raise the price retroactively.`,
  `Treasure! True treasure! I knew it would find a good home. Or at least a home with a purse.`,
  `That one has been in my family for four days. Still. It means a great deal.`,
  `A superb purchase. The Royal Society would be furious. I take that as the highest praise.`,
];

export const BUY_CHARTER = [
  `A Charter! Signed in ink, sealed in lantern-light, and valid for the whole run. I am very proud of the paperwork.`,
  `You have signed it! A fine, binding decision. I always read the fine print. There is none. It is a very relaxing process.`,
  `The Charter is yours! Do keep it somewhere dry. It is far more valuable than the paper suggests.`,
  `Splendid! A long-term investment! I have so few of those. I mostly sell short-term disasters.`,
  `A signature! How official. I feel like a banker. I do not like it. I shall have to lie down.`,
  `A Charter, signed and stamped! Now you and I are legally bound to each other. Only for the duration of the run. Mostly.`,
  `Done! Welcome to a most prestigious arrangement. I shall have the certificate framed. It is a napkin.`,
  `Magnificent! I would have asked for a deposit, but you look trustworthy. Also, I have no way of tracking you down.`,
];

export const BUY_STREAK = [
  `Another one?! My goodness. You are buying like a person with a plan. Or a person with no plan. Either is thrilling.`,
  `You are on a spree, friend! I have never had a spree. Do you mind if I watch?`,
  `Three purchases and counting! I am going to need a bigger napkin for the receipts.`,
  `Do keep going! The stall has never been so empty. It is the happiest moment of my week.`,
  `You are single-handedly funding my rent. I shall send a thank-you letter. To the Moon, because she will receive it first.`,
  `A shopping frenzy! Do not let me interrupt. Please. I can hold the Admiral.`,
  `Another sale! I am beginning to suspect you like me. That, or you cannot read the prices.`,
  `Look at you go! I am getting dizzy. And richer. Mostly dizzy.`,
];

export const PACK_PICK = [
  `A fine choice from the packet! Luck is a funny thing. It likes to be chosen.`,
  `Excellent pick! The packet is very pleased. It is, I think, humming.`,
  `That is just what I would have chosen. If I had known what was in the packet. Which I did not.`,
  `Well picked! The others are already envious. I can hear them rustling.`,
  `Ah, the right one! You can always tell. Usually from the glow. Today from the smugness.`,
  `A good pull, friend! If I had packets like that, I would have retired long ago. I do not. I have these.`,
  `Chosen, and tucked away! That is one of life's quiet joys: choosing well, and telling no one.`,
  `Splendid taste. You would have made a fine inventor. Do not take that as an insult. It is only partly one.`,
];

export const PACK_SKIP = [
  `You took nothing? Brave. Or thrifty. Or you did not like the glow. I would not blame you for the glow.`,
  `Left it all? The packet is crushed. I shall comfort it later. With tea.`,
  `No pick! A decision not to decide. How very Fizzlebottom of you.`,
  `Passing on every one? You have more discipline than I do. I would have taken them all and sat on them.`,
  `Perhaps wise. Perhaps not. The packet will remember. It will not say. But it will remember.`,
  `Nothing for you in the packet, then. A pity. There was a bargain in there. A small one. Possibly.`,
];

/** One or two lines for each Collector, said when the Collector is the next round. By Collector id (see game/bosses.ts). */
const BASE_COLLECTOR_LINES: Record<string, string[]> = {
  tax_man: [
    `The Tax Man is coming. He once audited my rocket. I said it was a loss. He said that is rather the point.`,
    `The center cell is barred first, then a new cell after every Tally. I recommend not relying on the middle. In my experience the middle is always the first thing to go.`,
  ],
  fog: [
    `The Fog tonight! You will not see the suits in your hand. I am used to it. I have been in a fog since the landing.`,
    `Buy things that work blind, friend. I make all my purchases that way. It explains the stock.`,
  ],
  ox: [
    `The Ox! He takes a Tally. One fewer. That is how he is. He is, I am told, otherwise a lovely animal.`,
    `One fewer Tally. I would buy something with force behind it. The Ox respects force. And apples.`,
  ],
  weaver: [
    `The Weaver cuts your diagonals. She is rather pointed about it. I tried knitting once. The cat is still tangled.`,
    `No diagonals tonight. Invest in rows and columns. Straight lines! The honest ones.`,
  ],
  glutton: [
    `The Glutton eats two tiles of your hand. Rude. I invited him to dinner once. It was the last I saw of my dinner. Or my table.`,
    `A smaller hand tonight. Buy something that rewards a thin one. Dignity, for example. It costs nothing.`,
  ],
  thief: [
    `The Thief! He marks a different trinket every Tally. He once stole the first thing I ever invented. I have forgotten what it was. I assume it was valuable.`,
    `One of your trinkets will do nothing each Tally, and you only learn which when he points. Do not lean on one alone. I lean on my least favorite hat. Nobody has ever wanted it.`,
  ],
  crooked: [
    `The Crooked Mirror stops your rows. I saw myself in it once. It showed me as a successful inventor. Cruel.`,
    `Rows will not score. Think columns, think diagonals. Think of anything but horizontal. I recommend a lie-down.`,
  ],
  ash: [
    `The Ash Widow! She takes your Burns. She is awfully melancholy. I tried to cheer her up with my rocket story. It did not help.`,
    `No Burns tonight! You must play what you are dealt. A philosophy I know well. I was dealt a rocket.`,
  ],
  hollow_monk: [
    `The Hollow Monk quiets your Spirits. They hate it. They stand about looking sullen. Rather like my customers.`,
    `Spirits will not work tonight. Lean on plain things! Plain tiles. Plain virtue. Plain tea.`,
  ],
  ink_thief: [
    `The Ink Thief strips the enhancements from your tiles. He once stole my signature. I have signed "Wilbur Fizzlebottom, Probably" ever since.`,
    `Plain tiles tonight. Do not rely on seals and editions. A little bare-knuckle tile never hurt anyone. Well. It has hurt me.`,
  ],
  gate: [
    `The Gatekeeper closes the columns. He is a stickler about doors. I once asked him to hold one open. He shut it. On a friend.`,
    `No columns tonight. Rows and diagonals, friend. You were always, I think, more of a horizontal person.`,
  ],
  sleeper: [
    `The Sleeper makes every pattern level one. He is the only Collector I find calming. He is unconscious. It is lovely.`,
    `Your patterns shrink to level one tonight. Buy for the small. I have always been an expert at the small.`,
  ],
  spider: [
    `The Spider! Only the lines through the center will score. She is very good at webs. I am very good at walking into them.`,
    `Four lines count tonight, and every one goes through the middle. If you must buy something, buy something that loves the center.`,
  ],
  carousel: [
    `The Carousel! When you Tally, every tile on the edge rides one step clockwise before it counts. I rode a carousel once. I got off two hours later in a different town.`,
    `Round and round, and only the middle stays put. Place each tile one step back from where you want it. Like parking, but with more organ music.`,
  ],
  ferryman: [
    `The Ferryman takes your best tile as his fare, every Tally. A shocking fee. I took his boat once. I did not have the fare. I do not talk about the rest.`,
    `Every Tally, your highest tile pays the crossing. Spread your strength, friend. He is not easy to argue with. He is very good with an oar.`,
  ],
  wanderer: [
    `The Wanderer takes a tile and a Burn. He is on a journey. Rather like mine, but with fewer craters.`,
    `A smaller hand and one Burn fewer. Make do. I made do with a rocket made of furniture. You will manage.`,
  ],
  toll_keeper: [
    `The Toll Keeper! Two coins for the first Tally, three for the next, and on it goes. I tried to haggle with him once. It was the longest hour of my life. He gave me a receipt for it.`,
    `Every Tally costs more than the last, and a Tally you cannot pay for scores half. Bring coins, friend. I would lend you some, but I owe the Moon my coins, my cat, and a large amount of furniture.`,
  ],
  parrot: [
    `The Parrot pays half for a repeated pattern. Squawk! He is an unbearable bore. He repeats himself. Like me.`,
    `A pattern pays less every time it repeats tonight. Variety, friend! Diversify! I have failed in a dozen different ways.`,
  ],
  miser: [
    `The Miser! The more gold you carry in, the bigger the debt. A terrible influence. I adore him.`,
    `The Miser charges you for every coin you keep, so spend what you have. Here, for example. I mean, wisely. Primarily here.`,
  ],
  hawker: [
    `The Hawker, my rival! He lays his wares out in a row and you take each cell in turn. A showman. He once outsold me with a banana. A banana!`,
    `In order only, tonight. Left to right, top to bottom, no skipping ahead. A fine philosophy. I have never once held to it.`,
  ],
  juggler: [
    `The Juggler! Two more tiles in hand, one fewer Tally. A restless sort. I tried juggling once. The Admiral took the shortest ball. It was alive.`,
    `A bigger hand, a Tally fewer. A bargain, in a way. I like bargains. I have never found one. But I like them.`,
  ],
  funhouse: [
    `The Funhouse! The Loom turns over after every Tally. I have been upside down since the landing. I find it quite natural.`,
    `The Loom starts upside down tonight, then rights itself, then flips again. Place with care, friend. Think the opposite. It is how I plan my business. It explains the business.`,
  ],
  masked_guest: [
    `The Masked Guest! Two impostors at the ball, and your Spirits in false faces. I know the feeling. I have looked like an inventor for years.`,
    `Your Spirits go incognito. Do not lose track of which is which. I lost a cat that way once. He turned up on the stock.`,
  ],
  star_eater: [
    `The Star Eater! He gobbles your best pattern. A terrible habit. I have told him: chew. He does not listen.`,
    `Your highest-level pattern drops to level one tonight. Spread your stars about. It is the first lesson of astronomy and the last of business.`,
  ],
  corners: [
    `The Warden bars a corner. A different one each night. I wrote to him. He says it is policy. I say it is corners.`,
    `One corner will be barred. Do not get attached to any particular corner. I once did. It was the first to go.`,
  ],
  moon_herself: [
    `The Moon Herself, tonight. Friend. Good luck. I shall light a lantern. She will put it out. I shall light another.`,
    `She is coming tonight. Buy anything that scares you less than she does. That is a very short list. Let us find it together.`,
  ],
  eclipse: [
    `The Eclipse! The center barred and the suits hidden. A shadow within a shadow. I felt that way my first week. It passes.`,
    `Tonight is dark. Buy things that work in the dark. I have a great deal of experience in the dark. Mostly with furniture.`,
  ],
  blood_moon: [
    `The Blood Moon! The Moon in a temper. Every pattern drops to level one, and a different trinket goes numb each Tally. Patience, friend.`,
    `She is red tonight. I would stay quiet. Say little. Buy something modest. And do not, under any circumstances, mention the rocket.`,
  ],
};

export const COLLECTOR_LINES: Record<string, string[]> = Object.fromEntries(
  Object.entries(BASE_COLLECTOR_LINES).map(([id, lines]) => [id, [...lines, ...(COLLECTOR_LINES_MORE[id] ?? [])]]),
);

/** Two lines for each Satchel, said when a run begins with it. By Satchel id (see game/satchels.ts). */
export const SATCHEL_LINES: Record<string, string[]> = {
  plain: [
    `The Plain Satchel! Nothing fancy about it. I respect that. I have nothing fancy either. I do have a cravat.`,
    `A plain start. It leaves room to grow. I have always thought the best canvases were blank. Mine certainly were.`,
    `The Plain Satchel, honest as bread. The Moon respects an honest bag. She still charges it rent, but she respects it.`,
    `Nothing but tiles, one to nine! A classic. I am a classic too. A little cracked, but a classic.`,
    `A Plain Satchel. I find simple things very hard to break. That is why I so rarely build them.`,
  ],
  lantern: [
    `The Lantern Satchel! A friend of the stall. It warms the heart and the hand. And it has a Spirit in it. I do like a Spirit.`,
    `A lantern in your bag! I am immensely fond of lanterns. I live next to one. We have an arrangement.`,
    `A Lantern Satchel and a Spirit already in it! You arrive with company. I arrived with a rocket. Yours is the better start.`,
    `An extra Spirit slot! Room for a friend. Do fill it with one of mine. They are very friendly. Some bite.`,
    `The Lantern Satchel. It glows a little, does it not? Or that is the light off my cravat. It is very clean tonight.`,
  ],
  tide: [
    `The Tide Satchel! Back and forth, ebb and flow. I understand. I once ebbed so badly I flowed out of a house.`,
    `Ah, the Tide. Unpredictable, rolling. You carry yourself like someone who does not mind getting wet.`,
    `No Knots in the Tide? How restful. I am all knots. My cravat alone has eleven.`,
    `Two of every Moon! The Moon will be flattered. Do mention it if she asks. She will ask.`,
    `The Tide Satchel. Threads and Chains, ebbing and flowing. I get seasick just looking at it. I get seasick looking at most things.`,
  ],
  merchant: [
    `The Merchant's Purse! A colleague! A fellow professional! I would shake your hand but I would rather not give anything away.`,
    `A Merchant's Purse at my stall. That is a flex. Do not lose your head. It is, of course, the only thing worth buying.`,
    `Fourteen gold to start! You arrive richer than I have ever been. The tithe will be higher, mind. Wealth is a rent too.`,
    `A Merchant's Purse! You know what a coin is worth. Then you will know my prices are fair. Please do not check.`,
    `A fellow trader! Let us agree on one thing: the customer is always right, unless the customer is me.`,
  ],
  gambler: [
    `The Gambler's Pouch! A brave soul. I wager you will enjoy the market. I wager nothing. I have nothing to wager. It is a tragedy.`,
    `A gambler! I once bet on a rocket. I won nothing. It was very educational.`,
    `The Gambler's Pouch, with a Stray Cat to go with it! My own cat will be jealous. He thinks he is the only stray up here.`,
    `Omens in the bag! Wild tiles are like rockets: thrilling, unpredictable, and occasionally exactly what you needed.`,
    `A gambler at my stall! If you meet a fellow with three eyes and a visor, keep one hand on your purse. Keep both, ideally.`,
  ],
  ascetic: [
    `The Ascetic's Bowl! A person of few possessions. I envy you. I have a great many. They are all broken.`,
    `Ah, the Ascetic. You bring a bowl to a market. I admire the minimalism. I shall try to sell you as little as possible. I shall fail.`,
    `Only tiles one to six! A modest bag. I could learn from you. I will not. But I could.`,
    `The Ascetic's Bowl! Fewer tiles, more Burns, and heavier debts for it. A hard road. I shall sell you a soft cushion for it.`,
    `An empty bowl and a full heart. I have it the other way round: a full stall and an empty heart. No, I jest. The stall is half empty.`,
  ],
  eclipse: [
    `The Eclipse Satchel! Dark, handsome, mysterious. I wore a hat like it once. It ate a pigeon.`,
    `An Eclipse Satchel. A little shadow in the bag. A little light in the market. I like the balance.`,
    `An Eclipse Spirit from the start! The Moon will feel seen. She dislikes that. Keep it in the shade.`,
    `The Eclipse Satchel. A little darker, a little dearer. Like my tea.`,
    `An eclipse is just the Moon getting in the way of things. I know the feeling. I got in the way of the Moon. Briefly. Firmly.`,
  ],
  scribe: [
    `The Scribe's Case! A writer! I once wrote a novel. Eleven pages. Mostly about a rocket. The reviews were not kind.`,
    `A Scribe among us! You will write wonderful things in the ledger. I shall write you a receipt. On a napkin.`,
    `Every tile Inked! Splendid penmanship, friend. Mine looks like a spider fell in a teacup. Often one had.`,
    `The Scribe's Case. Heavier debts, but such lovely handwriting. I would sign anything you wrote. I have signed worse.`,
    `A Scribe! Would you write me a reference? "Wilbur Fizzlebottom: honest, mostly." I shall frame it.`,
  ],
  festival: [
    `The Festival Satchel! How festive! Lanterns, ribbons, confetti. I once attended a festival. I did not leave for three days.`,
    `Festive! I always say a good party helps the business. I say that mainly to myself, in the mirror.`,
    `More Spirits on the shelf! You have made me build an annex. I built it out of a tea tray. It will hold. Probably.`,
    `The Festival Satchel! Spirits two gold cheaper. I am losing money and I have never been happier. That is festivals for you.`,
    `A festival in my crater! I shall hang lanterns. I already have lanterns. I shall hang them more festively.`,
  ],
  pearl: [
    `The Pearl Satchel! Lustrous! I admire a thing that began as an irritation and ended as an asset. Much like my rocket.`,
    `A pearl! They say it is a grain of grit in an oyster's despair. I know the feeling. In my case the grit was a rocket.`,
    `Editions everywhere with the Pearl! Shiny things all over my shelf. I feel like a magpie at a jeweler's.`,
    `The Pearl Satchel! Everything gleams. Even me. Especially me. I polished.`,
    `Silvered, Lacquered, Moonlit, every finish under the stars. My own finish is soot. It is very rare. No, it is everywhere up here.`,
  ],
  pawn: [
    `The Pawnbroker's Chest! A rival! A fellow dealer! We shall not undercut each other. Out of professional courtesy. And fear.`,
    `A Pawnbroker in my humble stall! I feel I should be wearing a better waistcoat. I am wearing my best.`,
    `Two gold and a higher ceiling on interest! You plan to get rich slowly. I planned to get rich quickly. Neither of us has, yet.`,
    `A Pawnbroker! If you ever wish to pawn something, I have a rocket. Lightly used. Heavily landed.`,
    `Two gold to start! Not much, but saved gold grows. Mine never did. Mine left.`,
  ],
  collector: [
    `The Collector's Box! A fellow hoarder! I have a box of my own. It is mostly the wreck. Do not look in the box.`,
    `A Rare Spirit to start, and a Burn fewer. A bold trade. I once traded a perfectly good umbrella for a hat that hums. I regret nothing. I regret the hat.`,
    `A Rare Spirit to start! A collector after my own heart. I collect too. Mostly debts.`,
    `The Collector's Box. One fewer Burn, but what a Spirit. You know how to spend a sacrifice, friend.`,
    `A collector at my stall! Do not collect me. I am not for sale. I am for rent. The Moon has the paperwork.`,
  ],
  fool: [
    `The Fool's Cup! A brave choice. A foolish one. I have made both. The Fool always lands on his feet. Mostly. Not the Mark Four.`,
    `A Fool's Cup! I admire a gentleman with a sense of the absurd. It is the only sense that has never let me down.`,
    `Rerolls for a single gold! You shall have me rattling the whole crater for fresh stock. Splendid. I need the exercise.`,
    `The Fool's Cup! The Fool is the card that starts every journey. I started mine in a rocket. Same principle.`,
    `A Fool, and proud of it! I salute you. Every great inventor has been called a fool. I have been called it in writing.`,
  ],
};

// Glim, the Moon's bookie, works the same market. Wilbur calls him "old sport"; the two of them once bet on the Mark
// Four landing gently, and both lost (Glim's story, in ui/glim-lines.ts).

/** Arriving after a round with one of Glim's wagers in it (ui/glim-talk.ts): you won it... */
export const GREET_WAGER_WON = [
  `I hear you beat Glim at his own book! Splendid. He will be twitching for a week. He twitches anyway, but with feeling.`,
  `Did you really take money off Glim? Marvelous. He owes me for a teacup. Perhaps you could collect for me.`,
  `You won Glim's wager! Spend it here, quickly, before he talks you into giving it back.`,
  `A win against the bookie! Old sport will be beside himself. All three eyes, beside himself.`,
  `Gold from Glim's own pocket! The rarest coin on the Moon. I shall give you a fair price for it. Fairish.`,
  `You beat the book! Glim keeps a list of everyone who has beaten him, you know. Congratulations. You are on the list.`,
];

/** ...or you lost it. */
export const GREET_WAGER_LOST = [
  `Glim got you, did he? Do not feel bad. He once talked me into betting on my own landing. We both lost.`,
  `Lost a wager to old sport? He has that effect. Three eyes, and every one of them on your purse.`,
  `Advice from a gentleman who has lost a great deal: never bet with anyone who wears a visor indoors. Or outdoors.`,
  `Glim's book is a dangerous thing, friend. I prefer to lose my money honestly. On antiques.`,
  `Your tithe went up, I hear. Glim's doing. Spend what is left with me. At least I give you a trinket for it.`,
  `Do not let it trouble you. Glim wins most of his bets and loses all of his winnings. The universe keeps a sort of balance.`,
];

/** Glim's Toss, once its window closes: heads, tonight's tithe is waived... */
export const TOSS_HEADS = [
  `Heads! The Moon smiled on you. She never smiles on me. She smirks, occasionally.`,
  `Tithe waived! On a coin flip! I have worked a whole year for less. Spend the difference here, friend.`,
  `You beat Glim's coin! I can hear him from here. That high little whine. Lovely sound.`,
  `Heads it is! Free of the tithe tonight. I suggest celebrating with a modest purchase. Or an immodest one.`,
  `The Moon's face came up! I have always said she has a lucky face. I have said it quietly, but I have said it.`,
  `A free night! Do you know what I would give for a free night? Everything I own. Which is mostly yours now.`,
];

/** ...tails, it is doubled... */
export const TOSS_TAILS = [
  `Tails. Oh, friend. Glim's face on a coin, and it still found a way to cost you money.`,
  `Doubled! I did warn you about Glim. I did not, in fact. I meant to. I am warning you now, which is late.`,
  `Tails! Do not despair. I once doubled a debt on purpose. It was called a rocket.`,
  `That coin has never been kind to anyone but Glim. I suspect it is related to him. It has his grin.`,
  `Double the tithe! Sit. Breathe. Then buy something cheap and useful. I have several. I have mostly cheap.`,
  `I heard the coin land from here. Then I heard Glim cheer. Then I put the kettle on. For you, friend.`,
];

/** ...or "Not tonight". */
export const TOSS_PASS = [
  `You turned down Glim's coin! Very sensible. Sensible people are my second favorite customers, after the rich ones.`,
  `No flip tonight? Wise. Old sport will sulk. He sulks beautifully. It is the only thing he does without odds.`,
  `"Not tonight," you told him. Splendid. I have been telling him that for years. He keeps asking.`,
  `Kept your tithe as it was? A gentleman's choice. Steady, honest, dull. I admire it enormously.`,
  `You resisted the coin! I never could. I resisted a great many sensible things, but never a coin.`,
  `Glim will be back. He is always back. Spend the gold you did not gamble here, where it will be treated kindly.`,
];

/** Hints at an Evolution (game/evolutions.ts), said when the player holds one half of a recipe. Keyed by what it becomes. */
export const EVO_LINES: Record<string, string[]> = {
  avalanche_cart: [
    'That ox of yours. Slow, steady, unstoppable. Put something on the cart that grows as it rolls, and see what dawn makes of it.',
    'I once tied a snowball to my cart for momentum. Lost the cart, the ox and a village fence. Worth it.',
  ],
  lantern_festival: [
    'A lady who lights the whole market, and one more lantern hung at dawn. Some nights the market becomes a festival. I am only saying.',
    'One lantern is a lamp. Two is a mood. A lady with all of them, plus one paper spare, is a festival. I counted.',
  ],
  lucky_ghost: [
    'The ghost at the dice table needs luck. Cats are luck, if they sit in the right place. Mine sits on my receipts.',
    'A gambler who died owing the Moon, and a stray who will not leave him alone. Hold both till dawn. Admiral Biscuit approves.',
  ],
  high_roller: [
    'A boy who rolls, and a die that cheats. Separately, a nuisance. Together at dawn, a legend in a gold jacket.',
    'Give that dice boy a die with a secret, keep him sharp, and wait for sunrise. I did the same and lost my eyebrows.',
  ],
  counting_house: [
    'A moneylender needs a purse to keep it in. Then a desk. Then a building. It happens overnight, if he is good enough.',
    'Every great counting house began as a man, a purse and one long night. Mine began as a fire.',
  ],
  tea_house: [
    'Auntie pours, the cup pays for every Burn. Hold both till dawn and I am told she buys the whole street. I am told many things.',
    'Tea Auntie at her best, and a cup that earns its keep. Wait for sunrise. Bring biscuits. Not the Admiral.',
  ],
};
