import { describe, expect, it } from 'vitest';
import { CHALLENGES } from '../src/game/challenges';
import { newRun, place, rollShop, collectReward, computeReward, interestCap, startHour, titheFor, baseTithe, NIGHTS } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import { fortuneSlots, randomFortune } from '../src/game/fortunes';
import { defaultProfile, recordRunEnd } from '../src/game/profile';
import { wagerNow, wagerOnOffer, wagerRoundOk } from '../src/game/wagers';
import { flipToss, tossOnOffer, tossRolls } from '../src/game/toss';
import { KIT_ITEMS, isKit, offerable } from '../src/game/kit';
import { CHARTER_BY_ID } from '../src/game/charters';
import type { RunState } from '../src/game/types';

const run = (challenge: string, seed = 'ch') => newRun({ seedText: seed, challenge, debt: 5, satchelId: 'pawn' });

describe('Challenge runs', () => {
  it('all start cleanly at Debt 1 on their own satchel', () => {
    for (const c of CHALLENGES) {
      const r = run(c.id);
      expect(r.challenge).toBe(c.id);
      expect(r.debt).toBe(1);
      expect(r.satchelId).toBe(c.satchelId);
      expect(r.hand.length).toBeGreaterThan(0);
    }
  });

  it('Ashless has no Burns and a bigger hand', () => {
    const r = run('ashless');
    expect(r.burnsLeft).toBe(0);
    expect(r.hand.length).toBe(6);
  });

  it('Spirits Only never sells trinkets', () => {
    const r = run('spirits_only');
    for (let i = 0; i < 20; i++) expect(rollShop(r).some((s) => s.kind === 'trinket')).toBe(false);
    expect(rollShop(r).filter((s) => s.kind === 'spirit').length).toBe(3);
  });

  it('Paper Moon scores every pattern at level 1 and sells no stars', () => {
    const r = run('paper_moon');
    for (let i = 0; i < 20; i++) {
      const shop = rollShop(r);
      expect(shop.some((s) => s.kind === 'star' || s.packKind === 'star')).toBe(false);
    }
    r.levels.pair = 9; r.levels.echo = 9; r.levels.triad = 9; r.levels.chain = 9; r.levels.stair = 9; r.levels.thread = 9; r.levels.prism = 9;
    const flat = run('paper_moon');
    for (let c = 0; c < 9; c++) { place(r, 0, c); place(flat, 0, c); }
    expect(scoreTally(r).total).toBe(scoreTally(flat).total);
  });

  it('Penny Pincher starts broke, earns no interest, and is paid more', () => {
    const r = run('penny_pincher');
    expect(r.gold).toBe(0);
    expect(interestCap(r)).toBe(0);
    r.gold = 50;
    const rw = computeReward(r);
    expect(rw.lines[0].amount).toBe(3 + 1);
    expect(rw.lines.some((l) => l.label.startsWith('Interest'))).toBe(false);
  });

  it('Glass Loom makes the bag and market tiles Glass', () => {
    const r = run('glass_loom');
    expect(r.bag.every((t) => t.enh === 'glass' || t.suit === 'omen' || t.spirit)).toBe(true);
    for (let i = 0; i < 10; i++) {
      const tile = rollShop(r).find((s) => s.kind === 'tile' && s.tile!.suit !== 'omen');
      if (tile) expect(tile.tile!.enh).toBe('glass');
    }
  });

  it("Fortune's Fool starts with 2 Fortunes and 4 slots", () => {
    const r = run('fortunes_fool');
    expect(r.fortunes.length).toBe(2);
    expect(fortuneSlots(r)).toBe(4);
    expect(r.hand.length).toBe(4);
  });

  it('a challenge win is recorded without unlocking Debts', () => {
    const p = defaultProfile();
    const r = run('ashless');
    r.phase = 'victory';
    recordRunEnd(p, r);
    expect(p.challengesWon).toEqual(['ashless']);
    expect(p.maxDebt).toBe(1);
    expect(p.history[0].challenge).toBe('ashless');
  });

  it('challenge runs can be played through a market', () => {
    for (const c of CHALLENGES) {
      const r = run(c.id, `m-${c.id}`);
      r.reward = computeReward(r);
      collectReward(r);
      expect(r.phase).toBe('shop');
    }
  });
});

describe('Empty bag', () => {
  it('ends the round instead of getting stuck when no tiles are left', async () => {
    const { applyTally } = await import('../src/game/run');
    const r = newRun({ seedText: 'empty', challenge: 'glass_loom' });
    r.target = 1e9;
    r.bag = r.hand.slice(0, 1); r.drawPile = []; r.discard = []; r.hand = r.hand.slice(0, 1);
    place(r, 0, 4);
    const res = scoreTally(r);
    res.shattered = [r.grid[4]!.id];
    applyTally(r, res);
    expect(r.phase).toBe('gameover');
    expect(r.gameOverReason).toContain('ran out of tiles');
  });
});

describe('Closed Book', () => {
  /** A Closed Book run, or (control) a plain Debt 1 run on the same seed, with Glim's offers on in Settings. */
  const book = (seed: string, closed = true): RunState => {
    const r = closed ? run('closed_book', seed) : newRun({ seedText: seed, satchelId: 'plain', debt: 1 });
    r.wagersOff = false;
    return r;
  };

  it('keeps Glim away for the whole run, whatever Settings say: no wager is posted on any round', () => {
    let control = 0;
    for (let i = 0; i < 40; i++) {
      for (const closed of [true, false]) {
        const r = book(`CB${i}`, closed);
        expect(!!r.noGlim).toBe(closed);
        for (let n = 2; n < NIGHTS; n++) {
          for (const h of [0, 1]) {
            r.night = n; r.hour = h; startHour(r);
            if (closed) {
              expect(wagerRoundOk(r)).toBe(false);
              expect(wagerNow(r)).toBeNull();
              expect(wagerOnOffer(r)).toBe(false);
            } else if (wagerNow(r)) control++;
          }
        }
      }
    }
    expect(control).toBeGreaterThan(40); // the same seeds, played plain, do meet Glim
  });

  it("not even Glim's Book brings him", () => {
    const r = book('CB-book');
    CHARTER_BY_ID.glims_book.apply(r.mods);
    for (let n = 2; n < NIGHTS; n++) { r.night = n; r.hour = 0; startHour(r); expect(wagerNow(r)).toBeNull(); }
  });

  it('has no Toss before the Collector, so the tithe is never waived or doubled', () => {
    for (let night = 2; night < NIGHTS; night++) {
      const seed = Array.from({ length: 2000 }, (_, i) => `CBT${i}`).find((s) => tossRolls(s, night))!;
      for (const closed of [true, false]) {
        const r = book(seed, closed);
        r.night = night; r.hour = 1; r.phase = 'play';
        r.reward = computeReward(r);
        collectReward(r);
        expect(r.phase).toBe('shop');
        expect(tossOnOffer(r)).toBe(!closed);
        if (closed) {
          expect(r.toss?.nights ?? []).toEqual([]);
          expect(flipToss(r)).toBeNull();
          expect(titheFor(r, night)).toBe(baseTithe(r, night));
        }
      }
    }
  });

  it("never offers Glim's kit: not in the market, packs, Fortunes or the Charter Office", () => {
    const r0 = book('CB-kit');
    for (const id of KIT_ITEMS) expect(offerable(r0, id)).toBe(false);
    expect(offerable(r0, 'abacus')).toBe(true); // the rest of the market is untouched
    const seen = (closed: boolean) => {
      const ids = new Set<string>();
      for (let i = 0; i < 300; i++) {
        const r = book(`CBK${i}`, closed);
        for (const it of rollShop(r)) ids.add(it.trinketId ?? it.tile?.spirit?.id ?? '');
        r.reward = computeReward(r);
        collectReward(r); // opens the market: the Charter Office makes its offer
        ids.add(r.charterOffer ?? '');
        for (let k = 0; k < 4; k++) ids.add(randomFortune(r));
      }
      return [...ids].filter(isKit).sort();
    };
    expect(seen(true)).toEqual([]);
    expect(seen(false).length).toBeGreaterThan(0); // played plain, the same seeds offer some of it
  });

  it('counts as a challenge win like any other', () => {
    const p = defaultProfile();
    const r = run('closed_book');
    r.phase = 'victory';
    recordRunEnd(p, r);
    expect(p.challengesWon).toEqual(['closed_book']);
    expect(p.history[0].challenge).toBe('closed_book');
  });
});

describe('Challenge achievements', () => {
  it('unlock on a first challenge win and track every challenge', async () => {
    const { evaluateAchievements, ACH_BY_ID } = await import('../src/game/achievements');
    const p = defaultProfile();
    p.challengesWon = ['ashless'];
    const got = evaluateAchievements({ p }).map((a) => a.id);
    expect(got).toContain('ACH_CHALLENGE');
    expect(got).not.toContain('ACH_CHALLENGES_ALL');
    expect(ACH_BY_ID.ACH_CHALLENGES_ALL.progress!(p)).toEqual([1, CHALLENGES.length]);
    p.challengesWon = CHALLENGES.map((c) => c.id);
    expect(evaluateAchievements({ p }).map((a) => a.id)).toContain('ACH_CHALLENGES_ALL');
  });
});
