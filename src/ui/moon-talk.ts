// The Moon's chatter on the title screen.
//
// Pointing at (or tabbing / padding onto) a main-menu item makes the Moon say a short line about it in a
// speech bubble that fades away by itself. Each item has a pool of lines played from a shuffled bag: every line
// is used once before any repeats, and a new bag never starts with the line that ended the last one. The bags
// are saved, so relaunching the game does not bring the same lines back. As with Wilbur and Glim, she has one line
// per item each time the menu opens: pointing at an item again repeats it, so sweeping the menu over and over does
// not run through her lines.
//
// The bubble is a fixed-size box: a long line shrinks its own text to fit rather than growing the box, so
// nothing around it ever moves. The app rebuilds the screen on every state change, so the bubble's current
// state lives here (not in the DOM) and menuView() renders from it.

import { MOON_LINES_MORE } from './moon-lines-more';
import { sfx } from './audio';

export type TalkKey =
  | 'continue' | 'new' | 'daily' | 'weekly' | 'challengesLocked' | 'challengesOpen'
  | 'training' | 'collection' | 'records' | 'rules'
  // The Moon's parting words when a run is lost (see failQuip): by how it ended, plus early and late falls.
  | 'failCollector' | 'failHour' | 'failTithe' | 'failBag' | 'failEarly' | 'failLate'
  // The Moon's words when the debt is paid in full (see winQuip).
  | 'winBase' | 'winHard' | 'winDaily' | 'winHerself' | 'winEclipse' | 'winBlood'
  // Menu chatter once the Reckoning has been won and the ledger closed.
  | 'paid';

/** {n} is the night; on the fail screen {boss} is the Collector's name and {short} how far short the run fell. */
const BASE_MOON_LINES: Record<TalkKey, string[]> = {
  paid: [
    'Your ledger is closed. I keep looking for something to add to it.',
    'Nothing owed. It is the strangest thing. I do not know where to put my hands.',
    'You are the only debtor I cannot send a letter to. I am sulking.',
    'Paid in full. I have framed the receipt. Do not tell anyone.',
    'Come to play, then, not to pay. I am not sure I know the difference.',
    'The Reckoning is behind us. I will be charming. I will not enjoy it.',
    'You beat me at my own arithmetic. Sit. Have a tile.',
    'I used to count the days until you came back. Now I just count.',
    'Interest-free. I had to look the word up. I did not like what it said.',
    'Debtor, customer, friend. I have not decided. The ledger is blank.',
  ],
  continue: [
    'Night {n} already? I remember every coin you still owe.',
    'Welcome back. I kept your seat warm and your balance warmer.',
    "Dusk again. The tithe has been waiting patiently. I haven't.",
    'You left mid-debt. Rude, but bold.',
    'Pick up where you left off. I never put anything down.',
    'Your Loom is exactly as you abandoned it.',
    'Ah, my favorite customer. By balance, anyway.',
    'Night {n} of eight. Do try to keep up.',
    "Back so soon? The debt didn't shrink while you were away.",
    'I saved your place. I save everything of yours, actually.',
    "Night {n}. The Collector hasn't forgotten your face.",
    'Ah, the return of the borrower. Sit down.',
    'Your satchel is where you left it. Lighter, I suspect.',
    'Pick it back up. The tiles are getting cold.',
    'Unfinished business is my favorite business.',
    'Still alive? The tithe will be thrilled.',
  ],
  new: [
    'Fresh debt, fresh start. Sit, sit.',
    'A new run? How optimistic of you.',
    'Pick a satchel. Nothing in it is yours.',
    "Shuffle the tiles. The ending won't change, but the journey might.",
    'Every great fortune starts with an enormous loan.',
    'I love a clean ledger. So much room to fill.',
    'Sign here. And here. Mostly here.',
    'Eight nights to pay me back. No pressure.',
    'Back for more? Wonderful.',
    'A blank Loom. Try not to fill it with regret.',
    'Another run, another chance to disappoint me creatively.',
    "Choose wisely. Or quickly. I'm charging by the minute.",
    'New satchel, same old interest rates.',
    'Begin again. The market never closes.',
    'Every legend starts in debt. Yours certainly does.',
    'Ready to owe me something new?',
    "I'll deal the tiles. You deal with the consequences.",
    "Start the night. I'll warm up the ledger.",
  ],
  weekly: [
    'One seed for the whole week. Weave past the eighth night and keep going. I only count your biggest Tally.',
    'Endless Week. Pay me eight nights, then show me how large a number you can make before it ends you.',
    'The same tiles all week, for everyone. Someone will make a very big number. Probably not you.',
    'A week is long enough to learn a seed by heart. I have learned every one.',
    'Only one Tally counts here. Make it obscene.',
    'Monday brings a new seed. Until then, try again. And again.',
  ],
  daily: [
    'Everyone gets the same bad deal today. How fair of me.',
    "One seed, one day, every gambler in the market. Don't embarrass yourself.",
    'Same tiles for everyone. Excuses are harder to find.',
    "Today's offer expires at midnight. So does my patience.",
    "Compare yourself to strangers. It's a healthy habit.",
    'A new daily moon. Same old you.',
    "Everyone shares today's luck. Some just use it better.",
    'The daily dose of competition. Cheers.',
    "Today's moon is the same for all. Enjoy the fairness while it lasts.",
    'A fresh daily seed, poured out like cheap wine.',
    "Try once, try twice. The seed won't change its mind.",
    'Strangers are playing this too. Some better than you.',
    'Same deal for everyone, but only some deserve it.',
    'Daily Moon: the one rule everyone follows.',
    'A new day, a new seed, the same you.',
    'Come back tomorrow for a different disappointment.',
  ],
  challengesLocked: [
    'Locked. Survive to Night 4 first.',
    'Not yet. Walk before you owe more.',
    "Those rules are for people who've survived a little.",
    "Reach Night 4, then we'll talk.",
    "The door's locked. I have the key, as always.",
    'Patience. Debt is a long game.',
    'Challenges are for the experienced. You have the enthusiasm.',
    'Locked. Survive to Night 4 first, then beg.',
    "Come back when you've lived a little.",
    "Those trials aren't for beginners. Nor for the faint-hearted.",
    'Behind that door: ambition. In front of it: you.',
    "Night 4 is the key. I'm keeping it safe.",
    'Not ready. Not even close. Cute, though.',
    'Dream about it. Then go survive.',
  ],
  challengesOpen: [
    "Feeling brave? I'll make it hurt a little.",
    'Rules bent, debts doubled. My favorite hobby.',
    'Because the ordinary kind of ruin got boring.',
    "Pick your poison. I'll supply the interest.",
    'A harder deal for a prouder gambler.',
    'Bold of you. Genuinely.',
    'Every challenge is a dare. I do enjoy dares.',
    "Oh, you've earned a harder game. How dreadful for you.",
    "Rules twisted just for you. You're welcome.",
    "Choose a challenge. I'll choose how much it hurts.",
    'A dare, wrapped in a ledger.',
    'Only the brave. Or the foolish. Same line, really.',
    "Win here and I'll pretend to be impressed.",
    'Fixed rules, no mercy, lovely prizes in my heart.',
  ],
  training: [
    'Learn quickly. The interest never sleeps.',
    'Eight lessons, ten minutes, a lot of regret avoided.',
    'Training? Wise. Or frightened. Either works.',
    'Even the Moon was a student once. Briefly.',
    'Learn the Loom before the Loom learns you.',
    'A little practice saves a lot of tithe.',
    "I'll go easy on you. For a while.",
    'Knowledge is power. Power is Chips times Mult.',
    'A little study never hurt. The interest might.',
    'Class is in session. The Moon is the teacher.',
    'Practice makes slightly less pitiful.',
    "Try the lessons. They're free, unlike everything else here.",
    'Sit. Learn. Try not to blink.',
    'Even a bad gambler can be taught. Slowly.',
    'Nothing here affects your runs. Make your mistakes now.',
    'Learn the lines, and the Loom will learn to fear you.',
  ],
  collection: [
    'Pretty things you have earned. Mostly mine, really.',
    'So much left to unlock. So much left to owe.',
    'A fine collection. Imagine if it were full.',
    "Admire it. Touch nothing I haven't priced.",
    'Everything I let you keep is technically on loan.',
    "Unlocks are just promises I haven't broken yet.",
    'Window shopping? Free of charge. Unusual for this market.',
    "Everything you've found, arranged for my admiration.",
    'So many shiny things. So few of them paid for.',
    'Locked things are just secrets with a price.',
    "Browse freely. I'll note what you covet.",
    "Look how little you've unlocked. Truly moving.",
    'A museum of your near-misses.',
    'Each unlock is a story. Most end badly.',
  ],
  records: [
    'Ah, the history of your losses. Painful.',
    "Numbers don't lie. I do, but numbers don't.",
    'Your record is... character-building.',
    "Every run you've lost is a story I enjoyed.",
    'Even the Moon keeps score.',
    'Statistics: the polite word for regrets.',
    'Wins are in here too, somewhere. Allegedly.',
    "Let's see how much you owe me so far.",
    "Every night you survived, written down. Every night you didn't, too.",
    'The ledger remembers. So do I.',
    'Your best run is in here. Somewhere. Beneath the rest.',
    'Look at those numbers. Admire them. Weep a little.',
    'History is just debt that has already happened.',
    'Check the daily boards. See who beat you.',
    'A long record of brave decisions. Some even worked.',
    'Averages are cruel. Here is yours.',
  ],
  rules: [
    'Three tiles a line. Even you can manage that.',
    'Rows, columns, diagonals. Eight lines in all. Count them.',
    "The center cell sits on four lines. You're welcome.",
    "Read the rules. I wrote them, so they're perfectly fair.",
    "Chips times Mult. Simple, until it isn't.",
    'A reminder: I always collect.',
    'Study the patterns. Echo is the one to dream about.',
    'The rules are generous. I am only slightly generous.',
    'Place tiles. Make lines. Pay the tithe. Repeat until broken.',
    'Rules: I win, mostly. Do read the footnotes.',
    'A quick refresher, for the forgetful.',
    'Know your patterns. Echo, Chain, Triad. Know them well.',
    'The Loom has nine cells and no sympathy.',
    "It's simple. You score, I collect. Marvelous.",
    "Seals, Fortunes, Spirits. There's more to learn than you'd think.",
    'Every rule here exists to help you. Mostly.',
  ],
  failCollector: [
    'So close. Do remember that closeness pays nothing.',
    '{boss} sends regards. And an invoice.',
    "You were {short} short. I'd call that a rounding error if I were kind.",
    "The Collector doesn't do charity. Neither do I.",
    "I'll keep your satchel warm. For a fee.",
    'Night {n}. Brave. Brief, but brave.',
    '{boss} left happy. I\'m told that\'s rare.',
    'You should see your face. I have, and I treasure it.',
    'A Collector always gets paid. Sometimes in lessons.',
    '{boss} has a long memory. Mine is longer.',
    'Another Collector sent home satisfied. Thank you for your service.',
    "Don't look so glum. The ledger looks delightful.",
    "Hand them the tiles, they'll hand you a lesson.",
    'You wove well. Just not well enough. Such is commerce.',
    'There is always the next night. For someone else, today.',
    "It's only debt. Eternal, compounding debt.",
  ],
  failHour: [
    'Short again. The ledger is nothing if not consistent.',
    "You were {short} short. I'll round up. In my favor.",
    'The hour ended. You, regrettably, did not finish.',
    'Night {n}, and already out of road.',
    'The clock is the only creditor that never negotiates. Except me.',
    "Close doesn't count. I checked.",
    "I'd say 'better luck next time', but luck is mine to allot.",
    "Every hour has a price. This one was a little out of your range.",
    "You'll have wanted a few more lines about now.",
    'A lovely attempt, charmingly insufficient.',
    'Debt is patient. You, evidently, are not.',
    'The Loom is quiet. So, I imagine, is your pride.',
    "Weave faster, or weave wiser. I'm indifferent. Both pay me.",
    "Don't worry. The tiles will be shuffled again soon.",
    "It's a long game. Longer than you lasted.",
    'I will remember this evening fondly. You may not.',
  ],
  failTithe: [
    'My tithe grows. Your gold, less so.',
    'You spent it all? Bold. Wrong, but bold.',
    'Keep some gold back next time. Hope is not currency.',
    '{short} short of my tithe. How very you.',
    'The Night Market was lovely, wasn\'t it? Shame about the bill.',
    'Interest has no sense of humor. Neither do I, tonight.',
    'Saving is a skill. You have other skills.',
    'I did warn you. In small print.',
    'A purse emptied on trinkets is a purse emptied.',
    "You can't tithe in good intentions. I tried.",
    'I do admire a spender. Specifically, yours.',
    'The tithe is not a suggestion. It is a tithe.',
    'You shopped like a gambler and paid like a poet.',
    'Every coin you spent made my night. Thank you.',
    'The ledger sums to one thing: you owe me.',
    'Next time, a little prudence. I find it so hard to enjoy.',
  ],
  failBag: [
    'An empty bag is a very honest bag.',
    'Out of tiles and out of ideas. Efficient!',
    'You wove until there was nothing left to weave.',
    'Next time, keep a tile or two in reserve. For appearances.',
    'A bag that runs dry is a lesson wearing a hat.',
    'Nothing left to draw. How poetic. How final.',
    'Burn less, weave more. Or so the sages say.',
    'I almost felt sorry. Almost.',
    'You emptied the bag. The bag will not forget.',
    'Even the Loom needs raw material. Who knew?',
    'No tiles, no lines, no mercy.',
    "That's the bottom of the bag. And of your plan.",
    'The tiles were not infinite. I did say.',
    'Spent. Every last tile. A thorough waste.',
    'The bag is empty, the ledger is not.',
    'Count your tiles next time. Counting is free.',
  ],
  failEarly: [
    'Night {n}? We had barely been introduced.',
    "Already? I hadn't even warmed up the ledger.",
    'Night {n}. A bold start. A short one.',
    'The market has barely opened. Do come again.',
    "Don't fret. Everyone starts with a small failure.",
    'So early! The tithe is almost embarrassed for you.',
  ],
  failLate: [
    'Night {n}. So close to dawn. I do love a near thing.',
    'Almost out of debt. Almost is my favorite word.',
    'Night {n}. You made it far. Farther than most. I mean it.',
    'So near the end. The ending, naturally, was mine.',
    'You nearly had me. I nearly worried.',
    'What a fall from that height. Magnificent.',
  ],
  winBase: [
    'Paid. In full. I checked the sums twice, hoping.',
    'Well. I did not expect to say this: congratulations.',
    'Eight nights, and not a coin owed. Insufferable.',
    'You may keep the dawn. It suits you.',
    'I have held a great many debts. None so cheerfully lost.',
    'The ledger is closed. I may need a moment.',
    'Dawn, debt-free. I shall pretend I am not impressed.',
    'Take your tiles and go. Do come back. I mean that.',
    'Not one thread out of place. Rude, really.',
    'I would curse you, but you have paid for that too.',
    'The tithes, the Collectors, the sums. All settled. Hm.',
    'You wove your way out. I am told that is allowed.',
    'A debt this size, repaid in {n} nights. Remarkable.',
    'Go on, then. Walk into the morning. I will be here.',
    'Paid in full. The stamp is the only part I enjoy.',
    'You beat the odds, and the odds are mine.',
  ],
  winHard: [
    'Debt {d}. Debt {d}! And you paid it. Ghastly.',
    'I made that debt heavy on purpose. You carried it anyway.',
    'You chose the harder ledger and still balanced it. Admirable.',
    'Debt {d}, repaid. I shall have to raise the interest.',
    'Others pay the small debts. You paid the large one.',
    'That was not meant to be possible. Noted.',
    'A debt like that deserves a better moon than me.',
    'Debt {d}. I am quietly, privately, awestruck.',
    'You made the hard road look polite.',
    'Frankly, I am a little afraid of you now.',
  ],
  winDaily: [
    'Today\'s moon, paid in full. Tomorrow I bring another.',
    'Paid before the day is out. You are efficient.',
    'The Daily Moon, settled. Come back at midnight.',
    'Same seed as everyone, and you still beat it.',
    'Today belongs to you. Enjoy it. It expires.',
    'A tidy day\'s work. Your name looks well on the ledger.',
    'Others will try this very seed. You got there first.',
    'Daily debts are my favorite. You ruined it.',
  ],
  winHerself: [
    'I was the last debt. Now I am only the light.',
    'You paid the Moon herself. Nobody does that.',
    'Well woven. I rest, for once.',
    'The night is over, and so am I. Well done.',
    'I am rather glad it was you.',
    'Keep my light. I have plenty.',
  ],
  winEclipse: [
    'You found the center in the dark. I did not hide it well enough.',
    'The Eclipse passes. Cleanly, for a change.',
    'You wove without seeing. I am humbled.',
    'Even the dark has an edge. You found it.',
    'Sealed and hidden, and still you won. Show-off.',
    'The sun may have the day. You have the dawn.',
  ],
  winBlood: [
    'Level one, and still you won. How dare you.',
    'The Blood Moon wanes. Gently, now.',
    'No levels, no trinket, no problem. Apparently.',
    'You beat me with flat chips. I did not know that was possible.',
    'The red fades. The silver stays. Go well.',
    'Even my worst night was not enough.',
  ],
};

export const MOON_LINES: Record<TalkKey, string[]> = Object.fromEntries(
  (Object.keys(BASE_MOON_LINES) as TalkKey[]).map((k) => [k, [...BASE_MOON_LINES[k], ...(MOON_LINES_MORE[k] ?? [])]]),
) as Record<TalkKey, string[]>;

// ---------- the shuffle bag ----------

interface Bag { rest: number[]; last: number }
const BAGS_KEY = 'dttm.moontalk';
let bags: Record<string, Bag> | null = null;

function loadBags(): Record<string, Bag> {
  if (bags) return bags;
  bags = {};
  try {
    const raw = JSON.parse(localStorage.getItem(BAGS_KEY) ?? '{}') as Record<string, Bag>;
    for (const key of Object.keys(MOON_LINES)) {
      const b = raw[key], size = MOON_LINES[key as TalkKey].length;
      // Ignore a saved bag that no longer matches the pool (lines were added or removed).
      if (b && Array.isArray(b.rest) && b.rest.every((i) => Number.isInteger(i) && i >= 0 && i < size) && new Set(b.rest).size === b.rest.length
        && Number.isInteger(b.last) && b.last < size) bags[key] = { rest: [...b.rest], last: b.last };
    }
  } catch { /* storage unavailable or corrupt: start fresh */ }
  return bags;
}

function saveBags(): void {
  try { localStorage.setItem(BAGS_KEY, JSON.stringify(bags)); } catch { /* ignore */ }
}

/** Test hook: forget the in-memory bags so they are reloaded from storage. */
export function _forgetBagCache(): void { bags = null; }

/** The next line for an item. Every line plays once before any repeats; a new bag never opens on the last line played. */
/** Set by the menu: the Moon has been paid, so her chatter sometimes turns grudging. */
let reckoningPaid = false;
export const setReckoningPaid = (v: boolean): void => { reckoningPaid = v; };
const PAID_KEYS = new Set<TalkKey>(['continue', 'new', 'daily', 'weekly', 'records', 'collection', 'rules']);

export function pickLine(key: TalkKey, ctx: { night?: number; boss?: string; short?: string; debt?: number } = {}, rnd: () => number = Math.random): string {
  const pool = MOON_LINES[key];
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
  return pool[bag.last].replace('{n}', String(ctx.night ?? 1)).replace('{boss}', ctx.boss ?? 'The Collector').replace('{short}', ctx.short ?? '').replaceAll('{d}', String(ctx.debt ?? 0));
}

// ---------- the bubble on screen ----------

const DWELL_MS = 220;   // a pointer sweeping down the list should not use up lines
const SHOW_MS = 3800;
const HOLD_MS = 380;    // touch: press and hold a row to hear the Moon; a plain tap opens it
const HOLD_SLOP = 10;   // px a finger may drift during a hold

/** What the bubble is doing right now. menuView() renders from this, because the whole screen is rebuilt on every change. */
export const talk = {
  key: '' as TalkKey | '',
  text: '',
  /** Font size the text was shrunk to (0: the stylesheet's size). */
  fs: 0,
  visible: false,
  /** Index of the menu row the thread's bead sits on. */
  idx: 0,
};

let dwellT = 0;
let hideT = 0;
/** What she has said about each item since the menu opened. */
const said = new Map<TalkKey, string>();

/** Back to a quiet screen (leaving the menu, or the menu being opened afresh). */
export function resetMenuTalk(): void {
  clearTimeout(dwellT);
  clearTimeout(hideT);
  said.clear();
  talk.key = ''; talk.text = ''; talk.fs = 0; talk.visible = false; talk.idx = 0;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The bubble's markup. `night` feeds the {n} in Continue's lines. */
export function talkBubbleHtml(night: number): string {
  const style = talk.visible && talk.fs ? ` style="font-size:${talk.fs}px"` : '';
  return `<div class="dawn-bubble${talk.visible ? ' show' : ''}" data-night="${night}" aria-live="polite" aria-atomic="true"><div class="who">The Moon</div><p${style}>${talk.visible ? esc(talk.text) : ''}</p></div>`;
}

/** The box never changes size: a line too long for it shrinks until it fits. */
export function fitText(p: HTMLElement, min = 12): number {
  p.style.fontSize = '';
  let s = parseFloat(getComputedStyle(p).fontSize);
  let shrunk = false;
  for (let i = 0; i < 40 && p.scrollHeight > p.clientHeight + 1 && s > min; i++) { s -= 0.5; p.style.fontSize = `${s}px`; shrunk = true; }
  return shrunk ? s : 0;
}

function liveBubble(): { box: HTMLElement; p: HTMLElement } | null {
  const box = document.querySelector<HTMLElement>('.dawn-bubble');
  const p = box?.querySelector<HTMLElement>('p');
  return box && p ? { box, p } : null;
}

function hide(): void {
  talk.visible = false;
  liveBubble()?.box.classList.remove('show');
}

function say(key: TalkKey): void {
  const b = liveBubble();
  if (!b) return;
  talk.key = key;
  const spoken: TalkKey = reckoningPaid && PAID_KEYS.has(key) && Math.random() < 0.4 ? 'paid' : key;
  talk.text = said.get(key) ?? pickLine(spoken, { night: Number(b.box.dataset.night) || 1 });
  said.set(key, talk.text);
  b.p.textContent = talk.text;
  talk.fs = fitText(b.p);
  talk.visible = true;
  b.box.classList.add('show');
  clearTimeout(hideT);
  hideT = window.setTimeout(hide, SHOW_MS);
}

function activate(item: HTMLElement, now = false): void {
  const list = item.closest<HTMLElement>('.dawn-list');
  if (!list) return;
  const idx = Number(item.dataset.idx);
  if (Number.isFinite(idx)) {
    talk.idx = idx;
    list.style.setProperty('--i', String(idx));
    list.querySelectorAll('.dawn-item.cur').forEach((e) => e.classList.remove('cur'));
    item.classList.add('cur');
  }
  const key = item.dataset.talk as TalkKey | undefined;
  if (!key) return;
  if (!now && talk.visible && talk.key === key) return; // already speaking about this one
  clearTimeout(dwellT);
  if (now) say(key); else dwellT = window.setTimeout(() => say(key), DWELL_MS);
}

/** Up / Down walk the main menu from the keyboard. */
export function moveMenuFocus(step: 1 | -1): void {
  const items = [...document.querySelectorAll<HTMLElement>('.dawn-list .dawn-item')];
  if (!items.length) return;
  const at = items.indexOf(document.activeElement as HTMLElement);
  const from = at >= 0 ? at : Math.min(talk.idx, items.length - 1);
  const next = at < 0 && step === 1 ? from : (from + step + items.length) % items.length;
  items[next].focus({ preventScroll: true });
  sfx.menu();
}

export function initMoonTalk(): void {
  const SEL = '.dawn-list .dawn-item';
  const from = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>(SEL) : null);
  document.addEventListener('mouseover', (e) => {
    const it = from(e.target);
    if (it && !(e.relatedTarget instanceof Node && it.contains(e.relatedTarget))) activate(it);
  });
  document.addEventListener('focusin', (e) => { const it = from(e.target); if (it) activate(it); });
  // The gamepad's highlight is a class, not focus: gamepad.ts announces each move.
  document.addEventListener('padfocus', (e) => { const it = from(e.target); if (it) activate(it); });

  // Touch has no hover, so a press-and-hold plays the part: the Moon speaks, the bead moves, and lifting the finger
  // does not open the row. A quick tap is an ordinary click.
  let holdT = 0, sx = 0, sy = 0, swallow: HTMLElement | null = null, swallowT = 0;
  const cancelHold = () => clearTimeout(holdT);
  document.addEventListener('pointerdown', (e) => {
    const it = e.pointerType === 'touch' ? from(e.target) : null;
    if (!it) return;
    sx = e.clientX; sy = e.clientY;
    cancelHold();
    holdT = window.setTimeout(() => {
      swallow = it;
      clearTimeout(swallowT);
      swallowT = window.setTimeout(() => { swallow = null; }, 1500); // a hold that never lifts must not eat a later tap
      activate(it, true);
    }, HOLD_MS);
  });
  document.addEventListener('pointermove', (e) => { if (Math.hypot(e.clientX - sx, e.clientY - sy) > HOLD_SLOP) cancelHold(); });
  document.addEventListener('pointerup', cancelHold);
  document.addEventListener('pointercancel', cancelHold);
  document.addEventListener('click', (e) => {
    // A locked row stays focusable and touchable (so the Moon can explain it) but does nothing when pressed.
    if (from(e.target)?.hasAttribute('aria-disabled')) { e.stopImmediatePropagation(); e.preventDefault(); swallow = null; return; }
    if (swallow && from(e.target) === swallow) { e.stopImmediatePropagation(); e.preventDefault(); }
    swallow = null;
  }, true);
  // A long press must not pop the browser's context menu or select text.
  document.addEventListener('contextmenu', (e) => { if (from(e.target)) e.preventDefault(); });
}

// ---------- the Moon's parting words on a lost run ----------

export type FailCause = 'collector' | 'hour' | 'tithe' | 'bag';

/** How a lost run ended, from the reason the game recorded. */
export function failCause(reason: string, hour: number): FailCause {
  if (/tithe/i.test(reason)) return 'tithe';
  if (/bag ran out/i.test(reason)) return 'bag';
  return hour === 2 ? 'collector' : 'hour';
}

/** One quip for a lost run, picked once when the screen first shows (the caller keeps it, so it never changes). */
export function failQuip(c: { reason: string; hour: number; night: number; boss: string; short: string }, rnd: () => number = Math.random): string {
  const cause = failCause(c.reason, c.hour);
  const key: TalkKey = c.night <= 2 && rnd() < 0.4 ? 'failEarly' : c.night >= 7 && rnd() < 0.4 ? 'failLate'
    : cause === 'collector' ? 'failCollector' : cause === 'hour' ? 'failHour' : cause === 'tithe' ? 'failTithe' : 'failBag';
  return pickLine(key, { night: c.night, boss: c.boss, short: c.short }, rnd);
}

// ---------- the Moon's words on a won run ----------

/** One quip for a won run, picked once when the screen first shows (the caller keeps it). */
export function winQuip(c: { debt: number; daily: boolean; bossId: string; night: number }, rnd: () => number = Math.random): string {
  const fin: TalkKey | null = c.bossId === 'moon_herself' ? 'winHerself' : c.bossId === 'eclipse' ? 'winEclipse' : c.bossId === 'blood_moon' ? 'winBlood' : null;
  const key: TalkKey = c.daily && rnd() < 0.35 ? 'winDaily'
    : (c.debt >= 8 && rnd() < 0.6) || (c.debt >= 3 && rnd() < 0.25) ? 'winHard'
    : fin && rnd() < 0.6 ? fin : 'winBase';
  return pickLine(key, { night: c.night, debt: c.debt }, rnd);
}
