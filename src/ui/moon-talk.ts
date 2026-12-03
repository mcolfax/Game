// The Moon's chatter on the title screen.
//
// Pointing at (or tabbing / padding onto) a main-menu item makes the Moon say a short line about it in a
// speech bubble that fades away by itself. Each item has a pool of lines played from a shuffled bag: every line
// is used once before any repeats, and a new bag never starts with the line that ended the last one. The bags
// are saved, so relaunching the game does not bring the same lines back.
//
// The bubble is a fixed-size box: a long line shrinks its own text to fit rather than growing the box, so
// nothing around it ever moves. The app rebuilds the screen on every state change, so the bubble's current
// state lives here (not in the DOM) and menuView() renders from it.

export type TalkKey =
  | 'continue' | 'new' | 'daily' | 'challengesLocked' | 'challengesOpen'
  | 'training' | 'collection' | 'records' | 'rules';

/** {n} is replaced with the night of the saved run. */
export const MOON_LINES: Record<TalkKey, string[]> = {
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
};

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
export function pickLine(key: TalkKey, ctx: { night?: number } = {}, rnd: () => number = Math.random): string {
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
  return pool[bag.last].replace('{n}', String(ctx.night ?? 1));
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

/** Back to a quiet screen (leaving the menu, or the menu being opened afresh). */
export function resetMenuTalk(): void {
  clearTimeout(dwellT);
  clearTimeout(hideT);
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
  talk.text = pickLine(key, { night: Number(b.box.dataset.night) || 1 });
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
