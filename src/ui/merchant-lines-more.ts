// More of Wilbur Fizzlebottom's barks, merged into the pools in merchant-talk.ts. Same voice as merchant-lines.ts: a pompous,
// earnest Gentleman Inventor, cheerfully failed, never cruel to the player. Each line fits his bubble (200 characters).
// Placeholders: {n} night, {gold} purse, {cost} price.

import type { MerchantKey } from './merchant-talk';

export const MERCHANT_LINES_MORE: Partial<Record<MerchantKey, string[]>> = {
  greet: [
    `Welcome to the finest stall within four hundred thousand miles. The competition is a crater. I am being modest.`,
    `Do come in! Mind the thruster. It is cold now. Mostly cold.`,
    `A visitor! Please admire the stock. Admire it in the direction of your wallet.`,
    `Night {n}, and the lanterns are lit! I lit them myself. With a match. A real one. I am very proud.`,
    `Good evening! Everything is for sale except the cat and the good chair. The chair is negotiable.`,
    `Friend! You have the look of someone who needs an ancient relic. Mine are all authentic. Authentically mine.`,
    `Please wipe your boots. The floor is also a hatch. I have never opened the hatch. It frightens me.`,
    `If it rattles, it is vintage. If it hums, it is vintage and haunted. Both are very reasonable.`,
  ],
  greetBoss: [
    `A Collector is waiting for you, friend. Buy something. Preferably something that argues back.`,
    `I do not say this lightly: tonight, spend. I have never regretted a spent coin. I have only regretted the coins I kept.`,
    `Tonight is a hard night. I shall be here, in the crater, rooting for you at a polite distance.`,
    `Collectors have no sense of occasion. I once offered one a scone. He took the plate.`,
    `Whatever stands at the end of tonight, you have a better stall behind you than he does.`,
  ],
  greetRich: [
    `Gold, friend! The coins make a lovely sound in your pocket. I would very much like to hear them in mine.`,
    `You have a purse that jingles. I have a stall that does not. We should talk.`,
    `Such a lot of gold! May I borrow a little? No. Better: may I sell you something? Yes. That is much better.`,
    `A rich customer! Do not look at the barrel. It is a very fine barrel. It will fit your gold nicely.`,
    `Splendid! That is the sound of fortune. Or a loose bolt. Either way, buy.`,
  ],
  greetBroke: [
    `Not much gold tonight? Fear not. I have a great many free opinions.`,
    `Empty purses are an honest sort of purse. I have collected several.`,
    `You may window-shop, friend. The window is a hole in the wall. It has a lovely view.`,
    `A thin purse is just a purse that has not yet been surprised.`,
    `I too have been poor. I am poor now. The experience has been educational.`,
  ],
  greetLate: [
    `Night {n}! The air is getting thin, friend. I am used to it. I only breathe four times a minute these days.`,
    `You are far along now. I would give you a medal, but I sold the medals. Ironically.`,
    `Night {n}, and you are still standing. I once stood that long. Then I tipped over a barrel. Please be careful of the barrel.`,
    `The finish is near, friend. I can smell it. It smells like gunpowder and bergamot.`,
  ],
  buyTrinket: [
    `A trinket well chosen! I shall note it in the ledger. Under "cheerful".`,
    `That one has been in the crater longer than I have. It has character. It also has a slightly bent corner.`,
    `Splendid. It is yours. Do give it a polish when nobody is looking.`,
    `Wear it, hold it, hum at it. All perfectly acceptable uses.`,
    `I will miss it dearly. For about a minute and a half.`,
  ],
  buyTile: [
    `A fine tile! Tell it a secret. It keeps them. Mostly.`,
    `Into the bag! May it be drawn at precisely the right moment.`,
    `Tiles are the unsung heroes of the Loom. This one is slightly sung. I sang to it.`,
    `A good choice. I tapped it with a spoon and it did not crack. High praise.`,
  ],
  buySpirit: [
    `A Spirit! Do not worry if it follows you. It likes you. That is how it starts.`,
    `Treat it kindly. It was a gentleman once, I think. Or an umbrella.`,
    `It has a good face. Spirits are all face. It is a rule of the profession.`,
    `Please do not read it bedtime stories. It does not sleep, and it has opinions on the endings.`,
  ],
  buyStar: [
    `A star for the Loom! I always say: if you cannot reach the sky, buy one.`,
    `May your pattern rise like a very stubborn kite.`,
    `Stars, friend! The only honest investment up here. Nobody has ever taxed starlight. The Moon is looking into it.`,
    `Splendid! I have never been brave enough to look at one directly. I look at the one beside it.`,
  ],
  buyPack: [
    `A packet! May it contain something wonderful. Or something useful. Or, failing both, something shiny.`,
    `Open it slowly, friend. The tension is half the fun. The other half is the tea.`,
    `I do love a surprise. Particularly one I did not have to hide from the Moon.`,
    `Rip it with confidence. I once hesitated at a packet. It was a very long afternoon.`,
  ],
  buyDear: [
    `That is the single priciest thing on the shelf, and you bought it without blinking. I am moved. I may sit down.`,
    `A grand purchase! I shall hang a small flag. It is a sock. It is a very honorable sock.`,
    `You just paid my whole week's rent. I may buy a second kettle. A fancy kettle.`,
    `A magnificent purchase. The Admiral will purr. Or bite. In this house they are the same thing.`,
    `Oh, bravo. I felt that one. Right here. In my heart. Possibly a rib.`,
  ],
  reroll: [
    `New stock, coming up! I just shake the crate. It works every time. Mostly.`,
    `Behold! Fresh wares! They were, ah, simply behind the other wares.`,
    `The shelves refresh. Do not ask how. It involves a pulley, a prayer, and a cat.`,
    `Not your style? That is fine. I have more styles. I have all the styles. Some of them are on fire.`,
    `Ah, a discerning shopper! Let me find something less discerning.`,
    `Here we are again! Fresh and new, like the first sip of tea after a crash.`,
  ],
  rerollDear: [
    `Again, friend? My shelves have started to blush.`,
    `I do not mind a restless customer. I mind my arm. It is old, and attached with string.`,
    `Rerolling again! You are a shopper of rare ambition. I have never been so shaken. Literally.`,
    `Every reroll costs the stall a little pride. I have some. It goes quickly.`,
  ],
  broke: [
    `Short, friend. I would give you credit, but I have borrowed all of mine.`,
    `Perhaps I could take a promise? No. The Moon already collects those. We would be competing.`,
    `A shame! The price is firm. I have tried to make it softer. It bit me.`,
    `That one is a little out of reach. Rather like most of my rocket parts.`,
    `Come back with more gold, or sell me something. I have an excellent appetite for both.`,
  ],
  full: [
    `You have no room, friend. It is the one thing I cannot sell you.`,
    `Clear a shelf first. I would help, but my knees remember the last time I lifted.`,
    `The rack is full! A good problem. I have it too. I solve it by sitting on the pile.`,
    `Where would I even put it? In your hat? You are not wearing a hat. Perhaps that is the answer.`,
  ],
  sell: [
    `Selling! A noble act. Almost as noble as buying. Not quite.`,
    `I will take it off your hands. They look tired. Cold, perhaps. Take some tea.`,
    `A fair price, friend. Half. As is the custom. Nobody in recorded history has complained.`,
    `Parting is such sweet sorrow. Mostly sweet. Your sorrow is not my concern.`,
    `Excellent! It will have a good home. On a shelf. Probably tilted.`,
  ],
  erase: [
    `Rubbed out, and no trace! I have a gift for it. I have rubbed out entire afternoons.`,
    `Farewell, little tile. You will be missed. By me. For a second.`,
    `A tidy bag is a tidy mind. I have neither. I admire both.`,
    `Gone! I shall pretend it was never there. I am very good at that.`,
  ],
  browse: [
    `Take your time! I will rearrange something nearby, loudly, to seem busy.`,
    `If you need anything, shout. If you need nothing, also shout. It livens the place.`,
    `Everything here has a story. Most of the stories begin with "and then it caught fire".`,
    `Do you see something you like? Do you see something you are afraid of? They are often the same thing.`,
    `Touching is free. Breaking is a modest fee. Dropping is a different fee. Ask about the sliding scale.`,
    `A discerning customer! The Moon does not allow many. She says I attract the eager.`,
    `I price by feel. When it feels expensive, it is expensive. When it hums, it is very expensive.`,
    `Browse to your heart's content. My heart's content is a lukewarm tea and a quiet night. Yours may differ.`,
  ],
  greetRegular: [
    `You again! I have stopped pretending to be surprised. I am merely delighted.`,
    `A regular! I have started keeping your stool warm. It is the barrel. The Admiral warms it first.`,
    `Night {n}, and my favorite repeat customer! The only repeat. Do not make it awkward.`,
  ],
  greetFriend: [
    `Friend! The kettle is on. The kettle is always on. It is stuck.`,
    `You have shopped here so long the Admiral has stopped biting you. That is love, in his language.`,
  ],
  greetFirst: [
    `A new face! Welcome to the Night Market. Please do not lean on the wall. It is the wreck.`,
    `First visit? Marvelous. Everything you see is rare. Everything you do not see is rarer. I lost it.`,
  ],
  greetAfterLoss: [
    `A rough one, friend? Sit. I lost a rocket. We shall compare notes and sell something to cheer up.`,
  ],
  greetAfterWin: [
    `You won! The whole market smells of it. Or that is the tea. Either way, congratulations.`,
  ],
  packPick: [
    `Good pick! I would have taken it too. Possibly the one beside it. But you are the customer.`,
  ],
  packSkip: [
    `Skipping? Bold. A poor man's wisdom, and yet it works for rich men too. I will say nothing.`,
  ],
};
