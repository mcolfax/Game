import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import {
  GLIM_POOLS, GLIM_BEAT_GAP, CHATS_A_NIGHT, chatPool, dueGlimBeat, fillGlim, pickGlimLine, pitchKey, resultKey, _forgetGlimBags,
  type GlimPool, type PitchCtx,
} from '../src/ui/glim-talk';
import { GLIM_BEATS, type GlimStoryCtx } from '../src/ui/glim-lines';
import { WAGERS } from '../src/game/wagers';

// The tests run without a browser: a Map stands in for localStorage (the bags are saved there).
const store = new Map<string, string>();
beforeAll(() => {
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
});

const pools = Object.keys(GLIM_POOLS) as GlimPool[];
const toss = (id: GlimPool) => id.startsWith('toss');
const result = (id: GlimPool) => id === 'won' || id === 'lost' || id.startsWith('won:') || id.startsWith('lost:');
/** The Toss caption is one line (white-space: nowrap) beside the coin; the card and the offer box wrap. */
const maxLen = (id: GlimPool) => (toss(id) ? 24 : result(id) ? 100 : 120);
const story = (o: Partial<GlimStoryCtx> = {}): GlimStoryCtx => ({ seen: 0, taken: 0, beaten: 0, flips: 0, wins: 0, reckoningWon: false, told: 0, since: 99, ...o });
/** The id of the beat due next, if any. */
const due = (c: GlimStoryCtx) => dueGlimBeat(c)?.beat ?? null;
/** A fixed stand-in for Math.random. */
const always = (v: number) => () => v;

describe('Glim: lines', () => {
  beforeEach(() => { store.clear(); _forgetGlimBags(); });

  it('has well over a hundred quips, none duplicated anywhere, none too long for where they show', () => {
    const seen = new Set<string>();
    let n = 0;
    for (const id of pools) {
      const { lines } = GLIM_POOLS[id];
      expect(lines.length, id).toBeGreaterThanOrEqual(3);
      for (const l of lines) {
        expect(l.length, l).toBeLessThanOrEqual(maxLen(id));
        expect(seen.has(l), `duplicate: ${l}`).toBe(false);
        seen.add(l);
        n++;
      }
    }
    for (const b of GLIM_BEATS) for (const l of b.lines) {
      expect(l.say.length, l.say).toBeLessThanOrEqual(140);
      expect(seen.has(l.say), `duplicate: ${l.say}`).toBe(false);
      seen.add(l.say);
    }
    expect(n).toBeGreaterThanOrEqual(140);
  });

  it('has a pool of openers and results for every kind of wager, led on the card by the kind’s own line', () => {
    for (const w of WAGERS) {
      expect(GLIM_POOLS[`pitch:${w.id}`].lines.length, w.id).toBeGreaterThanOrEqual(3);
      expect(GLIM_POOLS[`won:${w.id}`].lines[0]).toBe(w.sayWin);
      expect(GLIM_POOLS[`lost:${w.id}`].lines[0]).toBe(w.sayLose);
    }
  });

  it('pulls the face that fits: sour when you win, glad when you lose', () => {
    expect(GLIM_POOLS.won.mood).toBe('sour');
    expect(GLIM_POOLS.lost.mood).toBe('glad');
    expect(GLIM_POOLS.tossHeads.mood).toBe('sour');
    expect(GLIM_POOLS.tossTails.mood).toBe('glad');
    for (const w of WAGERS) { expect(GLIM_POOLS[`won:${w.id}`].mood).toBe('sour'); expect(GLIM_POOLS[`lost:${w.id}`].mood).toBe('glad'); }
  });

  it('fills in every placeholder', () => {
    for (const id of pools) for (let i = 0; i < GLIM_POOLS[id].lines.length; i++) {
      expect(pickGlimLine(id, { night: 4, gold: 12, tithe: 9, beaten: 3 }).say, id).not.toMatch(/[{}]/);
    }
    expect(fillGlim('Night {n}, {gold} in hand, {tithe} due, {beaten} times', { night: 5, gold: 30, tithe: 12, beaten: 8 }))
      .toBe('Night 5, $30 in hand, $12 due, 8 times');
  });
});

describe('Glim: the shuffle bag', () => {
  beforeEach(() => { store.clear(); _forgetGlimBags(); });

  it('plays every line in a pool once before any repeats, and never the same line twice in a row', () => {
    for (const id of ['pitch', 'chat', 'won', 'tossOffer'] as GlimPool[]) {
      const size = GLIM_POOLS[id].lines.length;
      let last = '';
      for (let round = 0; round < 4; round++) {
        const got = new Set<string>();
        for (let i = 0; i < size; i++) {
          const { say } = pickGlimLine(id, { night: 3, gold: 9, tithe: 6 });
          expect(say, id).not.toBe(last);
          got.add(say);
          last = say;
        }
        expect(got.size, `${id}: one full bag`).toBe(size);
      }
    }
  });

  it('remembers its place across a relaunch, and starts afresh when a pool changes size', () => {
    const first = Array.from({ length: 5 }, () => pickGlimLine('chat').say);
    _forgetGlimBags(); // a relaunch: the bags come back from storage
    const rest = Array.from({ length: GLIM_POOLS.chat.lines.length - 5 }, () => pickGlimLine('chat').say);
    expect(new Set([...first, ...rest]).size).toBe(GLIM_POOLS.chat.lines.length);

    const saved = JSON.parse(store.get('dttm.glimtalk')!);
    saved.chat = { rest: [999], last: 0 }; // a line that no longer exists
    store.set('dttm.glimtalk', JSON.stringify(saved));
    _forgetGlimBags();
    expect(GLIM_POOLS.chat.lines).toContain(pickGlimLine('chat').say);
  });
});

describe('Glim: what he opens with', () => {
  const base: PitchCtx = { kind: 'coldHands', night: 3, hour: 0, gold: 10, first: false };

  it('marks his first offer of a run, and how the last run ended', () => {
    expect(pitchKey({ ...base, first: true, lastRun: 'won' }, always(0))).toBe('pitchRunWon');
    expect(pitchKey({ ...base, first: true, lastRun: 'lost' }, always(0))).toBe('pitchRunLost');
    expect(pitchKey({ ...base, first: true }, always(0))).toBe('pitchFirst');
  });

  it('remembers what you did with his last offer', () => {
    expect(pitchKey({ ...base, last: 'passed' }, always(0))).toBe('pitchAfterPass');
    expect(pitchKey({ ...base, last: 'won' }, always(0))).toBe('pitchAfterWon');
    expect(pitchKey({ ...base, last: 'lost' }, always(0))).toBe('pitchAfterLost');
  });

  it('notices the Collector next, a heavy or empty purse and a late Night', () => {
    expect(pitchKey({ ...base, hour: 1 }, always(0))).toBe('pitchBoss');
    expect(pitchKey({ ...base, gold: 40 }, always(0))).toBe('pitchRich');
    expect(pitchKey({ ...base, gold: 2 }, always(0))).toBe('pitchBroke');
    expect(pitchKey({ ...base, night: 7 }, always(0))).toBe('pitchLate');
  });

  it('otherwise talks up the wager in front of you, or anything at all', () => {
    expect(pitchKey(base, always(0))).toBe('pitch:coldHands');
    expect(pitchKey(base, always(0.99))).toBe('pitch');
    // With every occasion passed over, it still comes down to one of the two.
    expect(['pitch', 'pitch:oneAndDone']).toContain(pitchKey({ ...base, kind: 'oneAndDone', first: true, lastRun: 'won', last: 'lost', hour: 1, gold: 40, night: 8 }, always(0.99)));
  });

  it('says something about the kind of wager on his card half the time', () => {
    expect(resultKey('won', 'callYourShot', always(0))).toBe('won:callYourShot');
    expect(resultKey('lost', 'callYourShot', always(0.9))).toBe('lost');
  });
});

describe('Glim: pokes', () => {
  it('chats three times a Night, says once that he is busy, then only pulls a face', () => {
    expect(CHATS_A_NIGHT).toBe(3);
    expect([0, 1, 2, 3, 4, 9].map(chatPool)).toEqual(['chat', 'chat', 'chat', 'chatDone', null, null]);
  });
});

describe('Glim: his story', () => {
  it('has thirteen beats of three lines each, with unique ids', () => {
    expect(GLIM_BEATS.length).toBe(13);
    expect(new Set(GLIM_BEATS.map((b) => b.id)).size).toBe(13);
    for (const b of GLIM_BEATS) expect(b.lines.length, b.id).toBe(3);
  });

  it('introduces himself on his first offer', () => {
    expect(due(story({ seen: 1 }))?.id).toBe('introductions');
    expect(due(story({ seen: 0 }))).toBeNull();
  });

  it('tells the beats in order, with a gap of offers between them', () => {
    expect(due(story({ seen: 5, told: 1, since: GLIM_BEAT_GAP - 1 }))).toBeNull();
    expect(due(story({ seen: 5, told: 1, since: GLIM_BEAT_GAP }))?.id).toBe('the_actuary');
    // Many offers on, he still tells the next beat, not a later one.
    expect(due(story({ seen: 60, taken: 20, flips: 3, beaten: 12, wins: 2, told: 2 }))?.id).toBe('the_tab');
  });

  it('waits on what the beats are about: taking his wagers, flipping his coin, beating him', () => {
    const at = (id: string) => GLIM_BEATS.findIndex((b) => b.id === id);
    expect(due(story({ seen: 30, taken: 3, told: at('the_system') }))).toBeNull();
    expect(due(story({ seen: 30, taken: 4, told: at('the_system') }))?.id).toBe('the_system');
    expect(due(story({ seen: 40, flips: 0, told: at('the_coin') }))).toBeNull();
    expect(due(story({ seen: 40, flips: 1, told: at('the_coin') }))?.id).toBe('the_coin');
    expect(due(story({ seen: 40, beaten: 7, told: at('the_list') }))).toBeNull();
    expect(due(story({ seen: 40, beaten: 8, told: at('the_list') }))?.id).toBe('the_list');
  });

  it('passes over the beats that look ahead to the Reckoning once it is already won', () => {
    const side = GLIM_BEATS.findIndex((b) => b.id === 'the_side_bet');
    const won = story({ seen: 80, taken: 20, flips: 3, beaten: 12, wins: 1, reckoningWon: true, told: side });
    expect(dueGlimBeat(won)).toEqual({ beat: GLIM_BEATS[side + 2], told: side + 3 });
    expect(GLIM_BEATS[side + 2].id).toBe('square');
    expect(due({ ...won, reckoningWon: false })?.id).toBe('the_side_bet');
  });

  it('keeps the ending until the Moon has been beaten in the Reckoning', () => {
    const square = GLIM_BEATS.findIndex((b) => b.id === 'square');
    expect(due(story({ seen: 200, taken: 50, flips: 9, beaten: 30, wins: 5, told: square }))).toBeNull();
    expect(due(story({ seen: 200, taken: 50, flips: 9, beaten: 30, wins: 5, reckoningWon: true, told: square }))?.id).toBe('square');
    expect(due(story({ seen: 300, reckoningWon: true, told: GLIM_BEATS.length }))).toBeNull();
  });

  it('can always reach every beat, in order, in a long enough life', () => {
    let c = story({ seen: 0, taken: 0, beaten: 0, flips: 0, wins: 0, told: 0, since: 0 });
    let lastBeat = 0;
    for (let offer = 1; offer < 400 && c.told < GLIM_BEATS.length; offer++) {
      c = { ...c, seen: offer, taken: Math.floor(offer / 2), beaten: Math.floor(offer / 5), flips: Math.floor(offer / 10), wins: offer > 40 ? 1 : 0, reckoningWon: offer > 120 };
      c.since = c.seen - lastBeat;
      const next = dueGlimBeat(c);
      if (next) { expect(next.beat.id).toBe(GLIM_BEATS[c.told].id); c.told = next.told; lastBeat = c.seen; }
    }
    expect(c.told).toBe(GLIM_BEATS.length);
  });
});
