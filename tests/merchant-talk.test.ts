import { describe, it, expect, beforeEach } from 'vitest';
import {
  MERCHANT_LINES, pickMerchantLine, greetKey, buyKey, chatKey, chatTiers, hasPool, _forgetMerchantBags, type MerchantKey, type PoolId,
} from '../src/ui/merchant-talk';
import { BEATS, BEAT_GAP, dueBeat, relationship, type StoryCtx } from '../src/ui/merchant-story';
import { COLLECTOR_LINES, SATCHEL_LINES } from '../src/ui/merchant-lines';
import { GAGS, GAG_NIGHTS, GAGS_PER_RUN, activeGags, pickGag } from '../src/ui/merchant-gags';
import { SEASONED } from '../src/ui/dialogue-gates';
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
    expect(total).toBeGreaterThanOrEqual(950);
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
        const { say } = pickMerchantLine(id, { night: 3, gold: 9, gate: SEASONED });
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
    // Glim's wager in the round just played: half the time he has a word about it, even before the Collector
    expect(greetKey({ ...base, hour: 1, wager: 'won' }, top)).toBe('greetWagerWon');
    expect(greetKey({ ...base, hour: 2, bossId: 'fog', wager: 'lost' }, top)).toBe('greetWagerLost');
    expect(greetKey({ ...base, hour: 2, bossId: 'fog', wager: 'lost' }, () => 0.6)).toBe('boss:fog');
    expect(greetKey({ ...base, night: 1, wager: 'won' }, none)).toBe('greetFirst');
    expect(greetKey({ ...base, visits: 2 }, none)).toBe('greet');
    expect(greetKey({ ...base, visits: 20 }, none)).toBe('greetRegular');
    expect(greetKey({ ...base, visits: 80 }, none)).toBe('greetFriend');
  });

  it('gives every Satchel a few lines, and has a word for each of Glim’s outcomes', () => {
    for (const s of SATCHELS) expect(SATCHEL_LINES[s.id].length, s.id).toBeGreaterThanOrEqual(5);
    for (const k of ['greetWagerWon', 'greetWagerLost', 'tossHeads', 'tossTails', 'tossPass'] as const) expect(MERCHANT_LINES[k].length, k).toBeGreaterThanOrEqual(6);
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

describe('Wilbur Fizzlebottom: running gags', () => {
  const MAXL = 200;
  it('has six gags of eight stages, each fitting the bubble, none repeated', () => {
    expect(GAGS).toHaveLength(6);
    const seen = new Set<string>();
    for (const g of GAGS) {
      expect(g.stages, g.id).toHaveLength(GAG_NIGHTS);
      for (const s of g.stages) for (const t of [s.say, s.then?.say].filter(Boolean) as string[]) {
        expect(t.length, t).toBeLessThanOrEqual(MAXL);
        expect(seen.has(t), t).toBe(false);
        seen.add(t);
      }
      expect(g.stages[GAG_NIGHTS - 1].mood, `${g.id} pays off happily`).toBe('glad');
      expect(g.stages[GAG_NIGHTS - 1].then, `${g.id} has a tag line`).toBeTruthy();
    }
  });

  it('picks three gags for a run from its seed, the same three every time', () => {
    const a = activeGags('SEED-1');
    expect(a).toHaveLength(GAGS_PER_RUN);
    expect(new Set(a).size).toBe(GAGS_PER_RUN);
    expect(activeGags('SEED-1')).toEqual(a);
    expect(new Set(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((s) => activeGags(s).join())).size).toBeGreaterThan(1);
  });

  it('speaks each gag at most once a Night, at the stage for the Night', () => {
    const told: Record<string, number> = {};
    const always = () => 0;
    const seed = 'SEED-2';
    const spoken: string[] = [];
    for (let i = 0; i < GAGS_PER_RUN + 2; i++) {
      const g = pickGag({ seed, night: 3, told }, always);
      if (!g) break;
      told[g.id] = 3;
      spoken.push(g.id);
      expect(g.stage).toBe(GAGS.find((x) => x.id === g.id)!.stages[2]);
    }
    expect(spoken.sort()).toEqual([...activeGags(seed)].sort()); // each once, then none left
    expect(pickGag({ seed, night: 4, told }, always)).not.toBeNull(); // a new Night, so they have more to say
  });

  it('stays quiet past Night 8, and sometimes by chance', () => {
    expect(pickGag({ seed: 'S', night: 9, told: {} }, () => 0)).toBeNull();
    expect(pickGag({ seed: 'S', night: 0, told: {} }, () => 0)).toBeNull();
    expect(pickGag({ seed: 'S', night: 2, told: {} }, () => 0.99)).toBeNull();
  });
});
