import { describe, it, expect, beforeEach } from 'vitest';
import {
  MERCHANT_LINES, pickMerchantLine, greetKey, buyKey, chatKey, chatTiers, hasPool, _forgetMerchantBags, type MerchantKey, type PoolId,
} from '../src/ui/merchant-talk';
import { BEATS, BEAT_GAP, dueBeat, relationship, type StoryCtx } from '../src/ui/merchant-story';
import { COLLECTOR_LINES, SATCHEL_LINES } from '../src/ui/merchant-lines';
import { BOSSES } from '../src/game/bosses';
import { SATCHELS } from '../src/game/satchels';

const keys = Object.keys(MERCHANT_LINES) as MerchantKey[];
const pools: PoolId[] = [...keys, ...Object.keys(COLLECTOR_LINES).map((k) => `boss:${k}` as PoolId), ...Object.keys(SATCHEL_LINES).map((k) => `sat:${k}` as PoolId)];
const MAX = 200; // longest line his bubble holds
const ctx = (o: Partial<StoryCtx> = {}): StoryCtx => ({ visits: 0, spent: 0, wins: 0, reckoningWon: false, told: 0, since: 99, ...o });

describe('Wilbur Fizzlebottom: barks', () => {
  beforeEach(() => _forgetMerchantBags());

  it('has plenty of lines per situation, none duplicated, none too long for the bubble', () => {
    const seen = new Set<string>();
    for (const id of pools) {
      const lines = id.startsWith('boss:') ? COLLECTOR_LINES[id.slice(5)] : id.startsWith('sat:') ? SATCHEL_LINES[id.slice(4)] : MERCHANT_LINES[id as MerchantKey];
      expect(lines.length, id).toBeGreaterThanOrEqual(id.startsWith('boss:') || id.startsWith('sat:') ? 2 : 4);
      expect(new Set(lines).size, id).toBe(lines.length);
      for (const l of lines) {
        expect(l.length, l).toBeLessThanOrEqual(MAX);
        expect(seen.has(l), `duplicate across pools: ${l}`).toBe(false);
        seen.add(l);
      }
    }
  });

  it('has a lot to say', () => {
    const total = pools.reduce((n, id) => n + (hasPool(id) ? pickPoolSize(id) : 0), 0) + BEATS.reduce((n, b) => n + b.lines.length, 0);
    expect(total).toBeGreaterThanOrEqual(400);
  });

  it('has lines for every Collector and every Satchel', () => {
    for (const b of BOSSES.filter((b) => !('reckoning' in b && b.reckoning))) expect(hasPool(`boss:${b.id}`), b.id).toBe(true);
    for (const s of SATCHELS) expect(hasPool(`sat:${s.id}`), s.id).toBe(true);
  });

  it('plays every line once before any repeats, and never twice in a row', () => {
    for (const id of pools) {
      const n = pickPoolSize(id);
      const seen = new Set<string>();
      let prev = '';
      for (let i = 0; i < n * 3; i++) {
        const { say } = pickMerchantLine(id, { night: 3, gold: 9 });
        if (i < n) seen.add(say);
        if (n > 1) expect(say, id).not.toBe(prev);
        prev = say;
      }
      expect(seen.size, id).toBe(n);
    }
  });

  it('fills in every placeholder', () => {
    for (const id of pools) for (let i = 0; i < pickPoolSize(id); i++) {
      expect(pickMerchantLine(id, { night: 4, gold: 12, cost: 6 }).say, id).not.toMatch(/[{}]|\$\{/);
    }
  });

  it('picks a greeting that fits the moment', () => {
    const base = { night: 3, hour: 0, gold: 10, visits: 2 };
    const top = () => 0; // the roll that always takes the special case
    const none = () => 0.99; // the roll that never does
    expect(greetKey({ ...base, hour: 2, bossId: 'fog' }, top)).toBe('boss:fog');
    expect(greetKey({ ...base, hour: 2, bossId: 'nobody' }, top)).toBe('greetBoss');
    expect(greetKey({ ...base, gold: 40 }, top)).toBe('greetRich');
    expect(greetKey({ ...base, gold: 1 }, top)).toBe('greetBroke');
    expect(greetKey({ ...base, night: 7 }, top)).toBe('greetLate');
    expect(greetKey({ ...base, night: 1, lastRun: 'lost' }, top)).toBe('greetAfterLoss');
    expect(greetKey({ ...base, night: 1, lastRun: 'won' }, top)).toBe('greetAfterWin');
    expect(greetKey({ ...base, night: 1, daily: true }, top)).toBe('greetDaily');
    expect(greetKey({ ...base, night: 1, satchelId: 'tide' }, () => 0.7)).toBe('sat:tide');
    expect(greetKey({ ...base, night: 1 }, none)).toBe('greetFirst');
    expect(greetKey({ ...base, visits: 2 }, none)).toBe('greet');
    expect(greetKey({ ...base, visits: 20 }, none)).toBe('greetRegular');
    expect(greetKey({ ...base, visits: 80 }, none)).toBe('greetFriend');
  });

  it('picks a purchase pool that fits', () => {
    expect(buyKey('trinket', 12)).toBe('buyDear');
    expect(buyKey('trinket', 6, { rare: true })).toBe('buyRare');
    expect(buyKey('tile', 3, { bought: 2 })).toBe('buyStreak');
    expect(buyKey('tile', 3)).toBe('buyTile');
    expect(buyKey('pack', 4)).toBe('buyPack');
  });

  it('opens deeper chat as the story is told', () => {
    expect(chatTiers(0)).toEqual([0]);
    expect(chatTiers(3)).toEqual([0, 1]);
    expect(chatTiers(11)).toEqual([0, 1, 2, 3, 4]);
    expect(chatKey(0)).toBe('chat0');
    expect(chatKey(13, () => 0)).toBe('chat4');
  });
});

describe('Wilbur Fizzlebottom: story', () => {
  it('has thirteen beats, each with a few lines that fit the bubble', () => {
    expect(BEATS).toHaveLength(13);
    expect(new Set(BEATS.map((b) => b.id)).size).toBe(13);
    for (const b of BEATS) {
      expect(b.lines.length, b.id).toBeGreaterThanOrEqual(3);
      for (const l of b.lines) expect(l.say.length, l.say).toBeLessThanOrEqual(MAX);
    }
  });

  it('tells the first beat at once and the rest in order, with a few markets between', () => {
    expect(dueBeat(ctx({ visits: 1, told: 0 }))?.id).toBe('introductions');
    expect(dueBeat(ctx({ visits: 2, told: 1, since: 1 }))).toBeNull(); // too soon
    expect(dueBeat(ctx({ visits: 4, told: 1, since: BEAT_GAP }))?.id).toBe('the_stock');
    expect(dueBeat(ctx({ visits: 7, told: 2, since: 5 }))).toBeNull(); // not enough markets yet
    expect(dueBeat(ctx({ visits: 8, told: 2, since: 5 }))?.id).toBe('the_crash');
  });

  it('gates the later beats on spending, wins and beating the Moon', () => {
    expect(dueBeat(ctx({ visits: 60, told: 6, spent: 100 }))).toBeNull();
    expect(dueBeat(ctx({ visits: 60, told: 6, spent: 150 }))?.id).toBe('the_mark_five');
    expect(dueBeat(ctx({ visits: 90, told: 8, wins: 0 }))).toBeNull();
    expect(dueBeat(ctx({ visits: 90, told: 8, wins: 1 }))?.id).toBe('the_offer');
    expect(dueBeat(ctx({ visits: 500, told: 10, spent: 5000, wins: 9 }))).toBeNull(); // the Moon is not beaten
    expect(dueBeat(ctx({ visits: 500, told: 10, reckoningWon: true }))?.id).toBe('paid_in_full');
    expect(dueBeat(ctx({ visits: 500, told: 11, reckoningWon: true, since: 7 }))).toBeNull();
    expect(dueBeat(ctx({ visits: 500, told: 11, reckoningWon: true, since: 8 }))?.id).toBe('the_test_flight');
    expect(dueBeat(ctx({ visits: 500, told: 12, reckoningWon: true, since: 10 }))?.id).toBe('the_new_sign');
    expect(dueBeat(ctx({ visits: 500, told: 13, reckoningWon: true }))).toBeNull(); // the story is over
  });

  it('knows how well he knows you', () => {
    expect(relationship(0)).toBe('stranger');
    expect(relationship(8)).toBe('regular');
    expect(relationship(45)).toBe('friend');
  });
});

function pickPoolSize(id: PoolId): number {
  return id.startsWith('boss:') ? COLLECTOR_LINES[id.slice(5)].length : id.startsWith('sat:') ? SATCHEL_LINES[id.slice(4)].length : MERCHANT_LINES[id as MerchantKey].length;
}
