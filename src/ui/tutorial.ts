// Training Grounds: scripted, hands-on lessons. Each lesson builds a fixed run, then a
// coach walks through steps. A step advances when its `until` check passes after any
// action, or when the player presses Next on a step without a check.
import type { RunState, ShopItem, Tile } from '../game/types';
import { newRun, makeTile, makeSpiritTile, makeTrinket, targetFor } from '../game/run';
import { previewLines } from '../game/scoring';
import { S } from './store';

export interface LessonCtx {
  run: RunState;
  count: Record<string, number>;
  selected: number[];
}

export interface Step {
  text: string;
  /** CSS selector to spotlight. */
  hl?: string;
  /** Advance automatically once this is true; otherwise show a Next button. */
  until?(c: LessonCtx): boolean;
}

export interface Lesson {
  id: string;
  title: string;
  blurb: string;
  build(): RunState;
  steps: Step[];
  /** Lesson is complete once this holds (checked after the last step is reached). */
  done(c: LessonCtx): boolean;
  outro: string;
}

/** Tile shorthand: c5 = 5 of Coins, m3 = Moons, k7 = Knots, o = Omen, @id = spirit. Suffix +ink/+emb/+gil/+gls. */
function t(run: RunState, spec: string): Tile {
  if (spec.startsWith('@')) return makeSpiritTile(run, spec.slice(1));
  const [face, enh] = spec.split('+');
  const enhMap = { ink: 'inked', emb: 'ember', gil: 'gilded', gls: 'glass' } as const;
  if (face === 'o') return makeTile(run, 'omen', 0);
  const suit = ({ c: 'coin', m: 'moon', k: 'knot' } as const)[face[0] as 'c' | 'm' | 'k'];
  return makeTile(run, suit, Number(face.slice(1)), enh ? enhMap[enh as keyof typeof enhMap] : 'none');
}

interface Setup {
  hand: string[];
  draws: string[];
  target: number;
  tallies?: number;
  burns?: number;
  gold?: number;
  hour?: number;
  bossId?: string;
  trinkets?: string[];
  fortunes?: string[];
}

function lessonRun(id: string, s: Setup): RunState {
  const run = newRun({ seedText: `TRAIN-${id}` });
  run.tutorial = id;
  run.hour = s.hour ?? 0;
  if (s.bossId) run.bossId = s.bossId;
  run.hand = s.hand.map((x) => t(run, x));
  const draws = s.draws.map((x) => t(run, x));
  run.drawPile = [...draws].reverse(); // draws come off the end
  run.bag = [...run.hand, ...draws];
  run.discard = [];
  run.grid = Array(9).fill(null);
  run.target = s.target;
  run.score = 0;
  run.talliesLeft = s.tallies ?? 2;
  run.burnsLeft = s.burns ?? 0;
  run.talliesMax = run.talliesLeft;
  run.burnsMax = run.burnsLeft;
  run.gold = s.gold ?? 4;
  run.trinkets = (s.trinkets ?? []).map((id) => makeTrinket(run, id));
  run.fortunes = [...(s.fortunes ?? [])];
  return run;
}

const hasPattern = (c: LessonCtx, p: string) => previewLines(c.run).some((x) => x.pattern === p && !x.disabled);
const filled = (c: LessonCtx) => c.run.grid.filter(Boolean).length;
const n = (c: LessonCtx, k: string) => c.count[k] ?? 0;
/** The hour's debt was met (the player may already have moved on to the market). */
const cleared = (c: LessonCtx) => c.run.phase === 'reward' || c.run.phase === 'shop';

export const LESSONS: Lesson[] = [
  {
    id: 'basics', title: 'First Weave', blurb: 'Place tiles on the Loom, read the lines, and make your first Tally.',
    build: () => lessonRun('basics', {
      hand: ['c4', 'm5', 'k6', 'c5', 'm4'],
      draws: ['k5', 'c6', 'm6', 'k4', 'c4', 'm5', 'k6', 'c5', 'm4', 'k5'],
      target: 250,
    }),
    steps: [
      { text: 'Welcome to the Night Market. You owe the Moon, and you pay it in points woven on this 3×3 grid: <b>the Loom</b>.', hl: '.loom' },
      { text: 'This is your <b>hand</b>. Click any tile to pick it up.', hl: '.hand', until: (c) => c.selected.length > 0 || filled(c) > 0 },
      { text: 'Now click an <b>empty cell</b> to place it. Tip: the center cell belongs to 4 lines — more than any other.', hl: '.cell:not(.filled):not(.sealed)', until: (c) => filled(c) >= 1 },
      { text: 'Every row, column and diagonal is a <b>line</b> — 8 in total. When a line is full, its label shows the pattern it makes. Place a few more tiles.', hl: '.marker', until: (c) => filled(c) >= 5 },
      { text: 'Fill the last cells. When the Loom is full it <b>Tallies</b> automatically and scores every line.', hl: '.loom', until: (c) => n(c, 'tally') >= 1 },
      { text: 'Each scoring line added <span class="c">Chips</span> and <span class="m">Mult</span> to one shared pool. Your score is <b>Chips × Mult</b>, so more scoring lines means much bigger numbers.', hl: '.cm, .cm-total' },
      { text: 'Your score counts toward the <b>debt</b> for this round. Reach it before you run out of Tallies.', hl: '.ledger, .counters', until: cleared },
    ],
    done: cleared,
    outro: 'You paid your first debt. Next, learn which patterns are worth the most.',
  },
  {
    id: 'patterns', title: 'Patterns & Crossing Lines', blurb: 'Build a Triad and a Chain, and see how one tile scores in several lines.',
    build: () => lessonRun('patterns', {
      hand: ['c7', 'm7', 'k7', 'm3', 'm4'],
      draws: ['m5', 'c2', 'k9', 'c8', 'm6', 'k1', 'c3', 'k4', 'm9', 'c5'],
      target: 600,
    }),
    steps: [
      { text: 'Each line scores only its <b>best pattern</b>. Open <b>Patterns</b><span class="kbd-only"> (or press P)</span> to see them all, best at the top, then close it.', hl: '[data-act="patterns"]', until: (c) => (c.count.patterns ?? 0) >= 1 },
      { text: 'You hold three 7s. Put all three in one line to make a <b>Triad</b> (same number).', hl: '.hand', until: (c) => hasPattern(c, 'triad') },
      { text: 'Now make a <b>Chain</b>: the 3, 4 and 5 of Moons in one line (consecutive numbers, one suit). The 5 is in your hand now.', hl: '.hand', until: (c) => hasPattern(c, 'chain') },
      { text: 'Lines cross, so a tile can count in up to four of them. Try to fill the rest so other lines also make something — a Pair, a Prism (one of each suit) or a Thread (one suit).', hl: '.loom', until: (c) => n(c, 'tally') >= 1 },
      { text: 'Watch how the score built up line by line. Clear the debt to finish.', until: cleared },
    ],
    done: cleared,
    outro: 'Triads and Chains are strong; Echoes (three identical tiles) are the strongest of all.',
  },
  {
    id: 'burning', title: 'Burning Bad Draws', blurb: 'Throw away tiles you cannot use and draw fresh ones.',
    build: () => lessonRun('burning', {
      hand: ['c1', 'k9', 'm5', 'c8', 'k2'],
      draws: ['m6', 'm7', 'm8', 'c6', 'c7', 'k6', 'k7', 'm4', 'c5', 'k8', 'm3', 'c4'],
      target: 900, burns: 2,
    }),
    steps: [
      { text: 'Not every hand is good. <b>Burn</b> throws away the tiles you select and draws new ones. You get 2 Burns each round.', hl: '.counters' },
      { text: 'Click <b>two or more</b> tiles to select them — they lift up.', hl: '.hand', until: (c) => c.selected.length >= 2 || n(c, 'burn') > 0 },
      { text: 'Now press <b>Burn</b>.', hl: '.btn.burn', until: (c) => n(c, 'burn') >= 1 },
      { text: 'Fresh tiles! Finish the round. (If several tiles are selected, clicking a cell places the last one you picked.)', hl: '.hand', until: cleared },
    ],
    done: cleared,
    outro: 'Burns are limited each round, and some Collectors take them away — use them wisely.',
  },
  {
    id: 'spirits', title: 'Spirit Tiles', blurb: 'Named tiles with abilities: when scored, by position, and while held.',
    build: () => lessonRun('spirits', {
      hand: ['@lantern_boy', '@bell_ringer', '@paper_crane', 'c5', 'k5'],
      draws: ['m5', 'c4', 'k3', 'm4', 'c6', 'k6', 'm3', 'c2', 'k4', 'm6', 'c3'],
      target: 800,
    }),
    steps: [
      { text: 'The glowing tiles are <b>Spirit Tiles</b>. Each has a number and suit like any tile, plus an ability. <b>Hover</b> one (or press and hold it) to read it.', hl: '.tile.spirit' },
      { text: 'Abilities trigger in different ways. <b>Lantern Boy</b> adds Mult each time it scores. Place it in the <b>center</b> so it can score in up to 4 lines.', hl: '[data-cell="4"]', until: (c) => c.run.grid[4]?.spirit?.id === 'lantern_boy' },
      { text: '<b>Bell Ringer</b> makes every tile in its row score again. Put it in the <b>middle row</b> next to Lantern Boy.', hl: '[data-cell="3"], [data-cell="5"]', until: (c) => [3, 5].some((i) => c.run.grid[i]?.spirit?.id === 'bell_ringer') },
      { text: '<b>Paper Crane</b> is different: it only helps while it stays <b>in your hand</b>. Keep it there and fill the Loom with other tiles.', hl: '.hand', until: (c) => n(c, 'tally') >= 1 },
      { text: 'Spirits can also trigger when placed, change nearby tiles forever, pay gold, or grow stronger every time they score. Collect them at the Night Market (5 Spirit slots to start). They live in your Bag with the other tiles.', hl: '.bag-btn', until: cleared },
    ],
    done: cleared,
    outro: 'Spirits level up to 3 (merge a duplicate or pay to upgrade) and can come in rare Editions.',
  },
  {
    id: 'trinkets', title: 'Trinkets & Order', blurb: 'Passive charms on your rack, and why their order matters.',
    build: () => lessonRun('trinkets', {
      hand: ['c3', 'm3', 'k3', 'c5', 'm6'],
      draws: ['k4', 'c4', 'm4', 'k5', 'c6', 'm5', 'k6', 'c7', 'm7', 'k2'],
      target: 1200, tallies: 1, trinkets: ['night_owl', 'abacus'],
    }),
    steps: [
      { text: '<b>Trinkets</b> sit on your rack at the top and are always active. Hover them to read what they do.', hl: '.rack' },
      { text: 'Trinkets fire <b>left to right</b>. ×Mult is worth more when it comes last, after +Mult is added. Hover <b>Night Owl</b> and press <b>▶</b> to move it right of Abacus.', hl: '.rack', until: (c) => c.run.trinkets[c.run.trinkets.length - 1]?.id === 'night_owl' },
      { text: 'Now weave and Tally. This round has a single Tally, so Night Owl\'s ×2 fires. Watch the rack react.', hl: '.loom', until: (c) => n(c, 'tally') >= 1 },
      { text: 'Order mattered: (Mult + Abacus) × 2 beats (Mult × 2) + Abacus.', until: (c) => cleared(c) || c.run.phase === 'gameover' },
    ],
    done: (c) => cleared(c) || c.run.phase === 'gameover',
    outro: 'You can hold 5 trinkets. Umbral-edition trinkets give an extra slot.',
  },
  {
    id: 'market', title: 'The Night Market', blurb: 'Buy, merge, upgrade and sell. Editions, interest and saving.',
    build: () => {
      const run = lessonRun('market', { hand: [], draws: ['c1', 'c2', 'c3', 'm1', 'm2', 'm3', 'k1', 'k2', 'k3'], target: 1, gold: 25 });
      run.bag.push(makeSpiritTile(run, 'peddler'));
      run.trinkets = [makeTrinket(run, 'abacus')];
      run.hour = 1;
      const shop: ShopItem[] = [
        { kind: 'trinket', trinketId: 'jade_frog', edition: 'gilt', cost: 6, sold: false },
        { kind: 'spirit', tile: makeSpiritTile(run, 'peddler'), edition: 'base', cost: 5, sold: false },
        { kind: 'spirit', tile: makeSpiritTile(run, 'tea_auntie', 'moonlit'), edition: 'moonlit', cost: 9, sold: false },
        { kind: 'tile', tile: makeTile(run, 'coin', 7, 'ember'), cost: 3, sold: false },
        { kind: 'star', pattern: 'triad', cost: 3, sold: false },
      ];
      run.shop = shop;
      run.phase = 'shop';
      run.target = targetFor(run, 1, 1);
      return run;
    },
    steps: [
      { text: 'Between rounds you visit the <b>Night Market</b>. Gold comes from clearing rounds, unused Tallies, and <b>interest</b>: $1 for every $5 you hold (up to $5).', hl: '.purse' },
      { text: '<b>Constellations</b> level up a pattern for the rest of the run. Tap <b>The Three Sisters</b> to read it, then press <b>Buy</b> to level up Triads.', hl: '.star-card', until: (c) => c.run.levels.triad >= 2 },
      { text: 'You already own a <b>Peddler</b> spirit. Buying another one <b>merges</b> them: tap the Peddler stall and press <b>Merge</b> to take it to level 2.', hl: '.spirit-card', until: (c) => c.run.bag.some((x) => x.spirit?.id === 'peddler' && x.spirit.level >= 2) },
      { text: 'Your Spirit Tiles live in the top bar, next to your Trinkets. You can <b>upgrade</b> them here: tap the Peddler up there, then Upgrade it to level 3.', hl: '.sp-rack', until: (c) => c.run.bag.some((x) => x.spirit?.id === 'peddler' && x.spirit.level >= 3) },
      { text: '<b>Editions</b> are rare variants. This Tea Auntie is <b>Moonlit</b> (×1.5 Mult when it scores); the Jade Frog is <b>Silvered</b> (+40 Chips). See all variants in the Collection.', hl: '.ed-moonlit, .ed-gilt' },
      { text: 'Trinkets can be sold for half price. Hover <b>Abacus</b> on the rack and press <b>Sell</b>.', hl: '.rack', until: (c) => n(c, 'sell') >= 1 },
      { text: 'Saving earns interest, but the Moon\'s <b>tithe</b> is due after every Collector. When you are ready, head into the next round.', hl: '[data-act="leave"]', until: (c) => c.run.phase === 'play' },
    ],
    done: (c) => c.run.phase === 'play',
    outro: 'Reroll stalls when nothing fits your build, and use the Eraser to thin out tiles you do not want.',
  },
  {
    id: 'fortunes', title: 'Fortunes, Seals & Packs', blurb: 'One-shot consumables that reshape your tiles, and the Wax Seals they stamp.',
    build: () => lessonRun('fortunes', {
      hand: ['c7', 'm7', 'k7', 'c4', 'm2'],
      draws: ['k5', 'c6', 'm6', 'k3', 'c5', 'm5', 'k6', 'c3', 'm4', 'k4'],
      target: 1400, tallies: 3, fortunes: ['vermilion_stamp', 'ink_brush'],
    }),
    steps: [
      { text: 'These are <b>Fortunes</b>: one-shot consumables. You hold a few at a time, and they come from booster packs, seals and some Spirits. Hover one to read it.', hl: '.fortune-tray' },
      { text: 'Click the <b>Vermilion Stamp</b>, select <b>one 7</b> in your hand, then press <b>Use</b>.', hl: '.fortune-tray, .hand', until: (c) => c.run.stats.fortunesUsed >= 1 },
      { text: 'That 7 now carries a <b>Vermilion Seal</b> (the red wax dot): it scores one extra time, every time. Tiles keep Fortune changes for the rest of the run. Hover it to check.', hl: '.hand' },
      { text: 'Now the <b>Ink Brush</b>: select up to two tiles and Use it to make them Inked (+20 Chips each time they score).', hl: '.fortune-tray, .hand', until: (c) => c.run.stats.fortunesUsed >= 2 },
      { text: 'Weave a Triad of 7s with your sealed tile in the middle row or column, then Tally and clear the debt.', hl: '.loom', until: cleared },
    ],
    done: cleared,
    outro: 'In the Night Market, booster packs offer Fortunes, sealed tiles, pattern levels and Spirits. There are four seals: Vermilion, Gold, Jade and Indigo.',
  },
  {
    id: 'collectors', title: 'Collectors & the Tithe', blurb: 'Boss rounds bend the rules; then the Moon wants its gold.',
    build: () => lessonRun('collectors', {
      hand: ['c6', 'm6', 'k6', 'c7', 'm8'],
      draws: ['k8', 'c8', 'm7', 'k7', 'c5', 'm5', 'k5', 'c9', 'm9', 'k9', 'c4'],
      target: 700, hour: 2, bossId: 'tax_man', gold: 3,
    }),
    steps: [
      { text: 'The last round of each night is a <b>Collector</b>. Each one breaks a rule. <b>The Tax Man</b> bars the center cell, then a new cell after every Tally. You can see tonight\'s Collector from Dusk onward, so plan ahead.', hl: '.hour-card, [data-cell="4"]' },
      { text: 'Without the center, corners matter most (3 lines each). Fill the Loom and Tally.', hl: '.loom', until: (c) => n(c, 'tally') >= 1 },
      { text: 'Clear the debt.', until: cleared },
      { text: 'After a Collector, you pay the <b>Moon\'s tithe</b>. If you cannot pay, the run ends — so never spend your last coins before a Collector. Press <b>Pay the Tithe</b>.', hl: '[data-act="collect"]', until: (c) => c.run.phase === 'shop' || c.run.phase === 'gameover' },
    ],
    done: (c) => c.run.phase === 'shop' || c.run.phase === 'gameover',
    outro: 'That is everything. Survive 8 nights to win — then try higher Debts and new Satchels.',
  },
];

export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(LESSONS.map((l) => [l.id, l]));

function ctx(): LessonCtx | null {
  if (!S.tut || !S.run) return null;
  return { run: S.run, count: S.tut.count, selected: S.ui.selected };
}

export function startLesson(id: string) {
  const lesson = LESSON_BY_ID[id];
  S.run = lesson.build();
  S.tut = { lessonId: id, step: 0, count: {}, complete: false };
  S.ui.selected = [];
  S.ui.lastTotal = null;
  S.ui.modal = null;
  S.screen = 'game';
}

export function tutEvent(name: string) {
  if (S.tut) S.tut.count[name] = (S.tut.count[name] ?? 0) + 1;
}

/** Advance through any satisfied steps. Returns true if the lesson just completed. */
export function tutAdvance(): boolean {
  const c = ctx();
  if (!c || !S.tut || S.tut.complete) return false;
  const lesson = LESSON_BY_ID[S.tut.lessonId];
  while (S.tut.step < lesson.steps.length) {
    const st = lesson.steps[S.tut.step];
    if (st.until && st.until(c)) S.tut.step++;
    else break;
  }
  if (S.tut.step >= lesson.steps.length - 1 && lesson.done(c)) {
    S.tut.complete = true;
    if (!S.profile.lessonsDone.includes(lesson.id)) S.profile.lessonsDone.push(lesson.id);
    return true;
  }
  return false;
}

export function tutNext() {
  if (!S.tut) return;
  const lesson = LESSON_BY_ID[S.tut.lessonId];
  if (S.tut.step < lesson.steps.length - 1) S.tut.step++;
}

let lastCoachKey = '';

export function coachHtml(): string {
  if (!S.tut) return '';
  const lesson = LESSON_BY_ID[S.tut.lessonId];
  const idx = LESSONS.indexOf(lesson);
  if (S.tut.complete) {
    const nextL = LESSONS[idx + 1];
    return `<div class="coach done">
      <div class="coach-head"><span>Training · ${idx + 1}/${LESSONS.length}</span></div>
      <h3>Lesson complete ✓</h3>
      <p>${lesson.outro}</p>
      <div class="coach-actions">
        ${nextL ? `<button class="btn primary" data-act="start-lesson" data-id="${nextL.id}">Next: ${nextL.title} →</button>` : '<button class="btn primary" data-act="setup">Start a real run →</button>'}
        <button class="btn" data-act="training">Training menu</button>
      </div>
    </div>`;
  }
  const step = lesson.steps[S.tut.step];
  const c = ctx();
  const failed = c && c.run.phase === 'gameover' && !lesson.done(c);
  const key = `${lesson.id}:${S.tut.step}`;
  const enter = key !== lastCoachKey ? 'enter' : '';
  lastCoachKey = key;
  return `<div class="coach ${enter}">
    <div class="coach-head"><span>Training · ${lesson.title}</span><span>${S.tut.step + 1}/${lesson.steps.length}</span></div>
    <p>${failed ? 'Not quite — the debt was not met. Try the lesson again; read the line labels as you place tiles.' : step.text}</p>
    <div class="coach-actions">
      ${!failed && !step.until ? '<button class="btn primary" data-act="tut-next">Next</button>' : ''}
      <button class="btn mini-btn" data-act="start-lesson" data-id="${lesson.id}">Restart</button>
      <button class="btn mini-btn" data-act="training">Exit</button>
    </div>
  </div>`;
}

export function tutHighlight(): string | undefined {
  if (!S.tut || S.tut.complete) return undefined;
  return LESSON_BY_ID[S.tut.lessonId].steps[S.tut.step]?.hl;
}
