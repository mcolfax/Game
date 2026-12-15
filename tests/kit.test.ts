// Glim's kit: the items that care about wagers (kit.ts), their unlock, and where they may be offered.
import { describe, it, expect } from 'vitest';
import { applyTally, burn, buyCharter, checkFortune, collectReward, makeSpiritTile, makeTrinket, newRun, place, rollShop, startHour, useFortune, NIGHTS } from '../src/game/run';
import { ODDS_PAY, WAGER_BY_ID, glimHour, passWager, postWager, takeWager, wagerKind, wagerNow, wagerOnOffer, wagerPay, wagerRides, SHOT_X } from '../src/game/wagers';
import { KIT_ITEMS, KIT_UNLOCK, isKit, offerable } from '../src/game/kit';
import { UNLOCKS, evaluateUnlocks, isUnlocked, lockedContent, unlockFor } from '../src/game/unlocks';
import { dailyLocked } from '../src/game/daily';
import { defaultProfile } from '../src/game/profile';
import { STICK_MULT, TRINKET_BY_ID, WARMER_X } from '../src/game/trinkets';
import { SPIRIT_BY_ID } from '../src/game/spirits';
import { FORTUNE_BY_ID } from '../src/game/fortunes';
import { CHARTER_BY_ID } from '../src/game/charters';
import { projectTally } from '../src/game/scoring';
import type { RunState, WagerId } from '../src/game/types';
import type { ScoreResult } from '../src/game/scoring';

const run = (seed = 'K1', night = 2, hour = 0, locked: string[] = []): RunState => {
  const r = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked });
  r.night = night;
  r.hour = hour;
  startHour(r);
  return r;
};
const tally = (total: number): ScoreResult => ({ events: [], chips: total, mult: 1, total, gold: 0, lines: [], shattered: [], read: 0, loom: [] });
/** The first seed `${tag}0`, `${tag}1`… whose round posts `kind` (nothing posted the round before). */
const seedFor = (kind: WagerId, night = 2, hour = 0, tag = 'KT'): string => {
  for (let i = 0; i < 10000; i++) {
    const seed = `${tag}${i}`;
    if (wagerKind(seed, night, hour, null, { night, burnsLeft: 3, bag: [], trinkets: [] } as unknown as RunState) === kind) return seed;
  }
  throw new Error(`no seed posts ${kind}`);
};
/** A Night 2 Dusk round with Cold Hands taken. */
const riding = (tag = 'KR'): RunState => {
  const r = run(seedFor('coldHands', 2, 0, tag));
  expect(takeWager(r)).toBe(true);
  return r;
};
const table = (id: string) => TRINKET_BY_ID[id] ?? SPIRIT_BY_ID[id] ?? FORTUNE_BY_ID[id] ?? CHARTER_BY_ID[id];

describe("Glim's kit: unlock and offers", () => {
  it('names real items: four trinkets, a Spirit Tile, two Fortunes and a Charter pair', () => {
    for (const id of KIT_ITEMS) expect(table(id), id).toBeDefined();
    expect(KIT_ITEMS.filter((id) => TRINKET_BY_ID[id]).length).toBe(4);
    expect(KIT_ITEMS.filter((id) => SPIRIT_BY_ID[id]).length).toBe(1);
    expect(KIT_ITEMS.filter((id) => FORTUNE_BY_ID[id]).length).toBe(2);
    expect(CHARTER_BY_ID.glims_favour.requires).toBe('glims_book');
  });

  it('is locked on a fresh profile, together, and unlocks the first time a wager is won', () => {
    const p = defaultProfile();
    for (const id of KIT_ITEMS) expect(lockedContent(p)).toContain(id);
    expect(isUnlocked(p, 'trinket', 'notched_stick')).toBe(false);
    expect(isUnlocked(p, 'spirit', 'slip_runner')).toBe(false);
    expect(unlockFor('trinket', 'hand_warmer')?.id).toBe(KIT_UNLOCK);
    // a run with no wager won unlocks nothing of the kit
    const r = riding();
    expect(evaluateUnlocks({ p, run: r, live: true }).some((u) => u.kind === 'kit')).toBe(false);
    // win it
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(wagerNow(r)?.state).toBe('won');
    expect(r.wager?.won).toBe(1);
    const fresh = evaluateUnlocks({ p, run: r, live: true });
    expect(fresh.map((u) => u.kind)).toContain('kit');
    for (const id of KIT_ITEMS) expect(lockedContent(p)).not.toContain(id);
    expect(isUnlocked(p, 'trinket', 'notched_stick')).toBe(true);
    // the Daily leaves it locked for everyone
    for (const id of KIT_ITEMS) expect(dailyLocked()).toContain(id);
    expect(UNLOCKS.filter((u) => u.kind === 'kit').length).toBe(1);
  });

  it('a lost wager does not unlock it', () => {
    const p = defaultProfile();
    const r = riding('KL');
    expect(burn(r, [0])).toBe(true); // (a Burn loses Cold Hands)
    expect(wagerNow(r)?.state).toBe('lost');
    expect(r.wager?.won ?? 0).toBe(0);
    expect(evaluateUnlocks({ p, run: r, live: true }).some((u) => u.kind === 'kit')).toBe(false);
  });

  it('is offered only while Glim posts: never with offers off, in a tutorial or practice, or while locked', () => {
    const r = run();
    for (const id of KIT_ITEMS) expect(offerable(r, id)).toBe(true);
    expect(offerable({ ...r, wagersOff: true }, 'hand_warmer')).toBe(false);
    expect(offerable({ ...r, tutorial: 'basics' }, 'slip_runner')).toBe(false);
    expect(offerable({ ...r, practice: true }, 'marked_coin')).toBe(false);
    expect(offerable({ ...r, locked: ['glims_book'] }, 'glims_book')).toBe(false);
    expect(offerable({ ...r, wagersOff: true }, 'abacus')).toBe(true); // the rest of the market is untouched
    expect(isKit('abacus')).toBe(false);
  });

  it('a locked run never sees a kit item in the market, and an open one does', () => {
    const seen = (locked: string[], wagersOff = false) => {
      const ids = new Set<string>();
      for (let i = 0; i < 300; i++) {
        const r = run(`KM${i}`, 3, 0, locked);
        r.wagersOff = wagersOff;
        for (const it of rollShop(r)) ids.add(it.trinketId ?? it.tile?.spirit?.id ?? '');
      }
      return [...ids].filter(isKit);
    };
    expect(seen(lockedContent(defaultProfile()))).toEqual([]);
    expect(seen([], true)).toEqual([]);
    expect(seen([]).length).toBeGreaterThan(0);
  });
});

describe("Glim's kit: the items", () => {
  it('Notched Stick gains Mult for good for each wager won, not for a loss', () => {
    const r = riding('KS');
    const t = makeTrinket(r, 'notched_stick');
    r.trinkets.push(t);
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(t.n).toBe(1);
    const r2 = riding('KS2');
    const t2 = makeTrinket(r2, 'notched_stick');
    r2.trinkets.push(t2);
    place(r2, 0, 4);
    applyTally(r2, tally(1));
    expect(t2.n).toBe(0);
    // it scores what it holds
    const r3 = run('KS3', 2, 0);
    const t3 = makeTrinket(r3, 'notched_stick');
    t3.n = 2;
    for (let cell = 0; cell < 4; cell++) place(r3, 0, cell);
    const before = projectTally(r3).mult;
    r3.trinkets.push(t3);
    expect(projectTally(r3).mult).toBeGreaterThanOrEqual(before + 2 * STICK_MULT);
    expect(TRINKET_BY_ID.notched_stick.liveDesc!(t3, r3)).toContain(`+${2 * STICK_MULT} Mult`);
  });

  it('Hand Warmer multiplies a Tally only while a wager rides', () => {
    // (a round with Cold Hands taken whose Loom scores a line after six tiles)
    let r: RunState | null = null;
    for (let i = 0; i < 30 && !r; i++) {
      const q = riding(`KH${i}x`);
      for (let cell = 0; cell < 6; cell++) place(q, 0, cell);
      if (projectTally(q).lines.length) r = q;
    }
    if (!r) throw new Error('no Loom scores');
    const p = projectTally(r);
    r.trinkets.push(makeTrinket(r, 'hand_warmer'));
    expect(wagerRides(r)).toBe(true);
    expect(projectTally(r).mult).toBeCloseTo(p.mult * WARMER_X, 5);
    r.wager!.cur!.state = 'passed';
    expect(wagerRides(r)).toBe(false);
    expect(projectTally(r).mult).toBeCloseTo(p.mult, 5);
  });

  it('The Calling Card brings Glim on more Nights, never fewer', () => {
    let plain = 0, card = 0;
    for (let i = 0; i < 400; i++) {
      const seed = `CC${i}`;
      const r = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
      for (let n = 2; n <= NIGHTS; n++) {
        const without = glimHour(seed, n, r) != null;
        r.trinkets.push(makeTrinket(r, 'calling_card'));
        const withCard = glimHour(seed, n, r) != null;
        r.trinkets.pop();
        if (without) expect(withCard).toBe(true);
        plain += +without; card += +withCard;
      }
    }
    expect(card).toBeGreaterThan(plain * 1.1);
    expect(card).toBeLessThan(400 * (NIGHTS - 1)); // not every Night: that is Glim's Book
  });

  it('The Bookie\'s Whistle owes an extra visit, on the next Night Glim was not coming', () => {
    const seed = Array.from({ length: 500 }, (_, i) => `BW${i}`).find((sd) => glimHour(sd, 3) == null)!;
    const r = run(seedFor('coldHands', 2, 0, 'BW'));
    r.seedText = seed;
    passWager(r); // (a Fortune waits until Glim's offer is answered)
    r.fortunes.push('bookies_whistle');
    expect(FORTUNE_BY_ID.bookies_whistle.blocked?.(r)).toBe(false);
    expect(useFortune(r, r.fortunes.indexOf('bookies_whistle'))).toBeTruthy(); // the way the market uses it
    expect(r.fortunes).not.toContain('bookies_whistle');
    expect(r.wager!.owe).toBe(1);
    expect(glimHour(seed, 3, r)).not.toBeNull();
    r.wager!.owe = 2;
    expect(FORTUNE_BY_ID.bookies_whistle.blocked?.(r)).toBeTruthy(); // two owed at most
    r.phase = 'shop'; r.fortunes.push('bookies_whistle');
    expect(useFortune(r, r.fortunes.indexOf('bookies_whistle'))).toBe(false); // in the market too
    expect(r.wager!.owe).toBe(2);
    r.phase = 'play';
    r.wagersOff = true;
    expect(FORTUNE_BY_ID.bookies_whistle.blocked?.(r)).toBeTruthy();
  });

  it('The Slip Runner multiplies each time it scores while a wager rides, more at higher levels', () => {
    expect(SPIRIT_BY_ID.slip_runner.desc(1, 0)).toContain('×1.5');
    expect(SPIRIT_BY_ID.slip_runner.desc(3, 0)).toContain('×2.5');
    const scored = (take: boolean, seed = 'KN') => {
      const r = run(seedFor('coldHands', 2, 0, seed));
      if (take) takeWager(r); else r.wager!.cur!.state = 'passed';
      // the Runner in the centre, with a row through it
      r.hand.unshift(makeSpiritTile(r, 'slip_runner'));
      place(r, 0, 4);
      place(r, 0, 3);
      place(r, 0, 5);
      return projectTally(r);
    };
    // (a seed whose opening hand makes that row score)
    const seed = ['KN', 'KM', 'KP', 'KQ', 'KS'].find((t) => scored(false, t).lines.some((l) => l.line.cells.includes(4)))!;
    const off = scored(false, seed), on = scored(true, seed);
    expect(off.lines.some((l) => l.line.cells.includes(4))).toBe(true); // (this seed's row through the centre scores)
    expect(on.mult).toBeCloseTo(off.mult * 1.5, 5);
  });

  it('Call Your Shot is offered on the Loom as it would score riding, so the kit cannot make it a sure thing', () => {
    // A Call Your Shot round, with the Hand Warmer: the offer's numbers already count its ×2.
    for (let i = 0; i < 40; i++) {
      const r = run(seedFor('callYourShot', 2, 0, `KC${i}x`));
      r.trinkets.push(makeTrinket(r, 'hand_warmer'));
      for (let cell = 0; cell < 8 && wagerNow(r)?.state === 'waiting'; cell++) place(r, 0, cell);
      if (!wagerOnOffer(r)) continue;
      const c = wagerNow(r)!;
      const shown = projectTally(r); // what the Loom shows while the offer is up: the Warmer counted
      expect(c.base).toBe(shown.total);
      expect(c.need).toBe(Math.ceil(shown.total * SHOT_X));
      r.wager!.cur!.state = 'waiting';
      expect(projectTally(r).total).toBeLessThan(shown.total); // not riding, the Warmer adds nothing
      return;
    }
    throw new Error('no Call Your Shot offer');
  });

  it('Marked Coin needs a wager riding, marks it once, and a marked win pays double', () => {
    const r = run(seedFor('coldHands', 2, 0, 'KK'));
    r.fortunes = ['marked_coin'];
    expect(checkFortune(r, 0, []).ok).toBe(false); // Glim's offer is up: answer it first
    takeWager(r);
    expect(checkFortune(r, 0, [])).toEqual({ ok: true, label: 'Use' });
    expect(useFortune(r, 0)).toBeTruthy();
    expect(wagerNow(r)?.marked).toBe(true);
    expect(wagerPay(WAGER_BY_ID.coldHands, wagerNow(r), r)).toBe(2 * ODDS_PAY.short);
    r.fortunes = ['marked_coin'];
    expect(checkFortune(r, 0, []).label).toBe('Already marked');
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.reward!.lines.find((l) => l.wager)?.amount).toBe(2 * ODDS_PAY.short);
    collectReward(r);
    // with nothing riding, it waits
    const q = run('KQ', 2, 1);
    q.fortunes = ['marked_coin'];
    expect(checkFortune(q, 0, []).label).toBe(wagerOnOffer(q) ? 'Answer Glim first' : 'No wager riding');
  });

  it("Glim's Book brings Glim every Night from Night 2; Glim's Favour doubles what a win pays", () => {
    const r = run('KB', 2, 0);
    r.gold = 99;
    r.phase = 'shop';
    r.charterOffer = 'glims_book';
    expect(buyCharter(r)).toBe(true);
    expect(r.mods.glimNightly).toBe(1);
    let posts = 0;
    for (let n = 2; n <= NIGHTS; n++) {
      expect(glimHour('KB', n, r)).not.toBeNull();
      for (let h = 0; h < 2; h++) { r.phase = 'play'; r.night = n; r.hour = h; postWager(r); if (wagerNow(r)) posts++; }
    }
    expect(posts).toBe(NIGHTS - 1);
    r.phase = 'shop';
    r.charterOffer = 'glims_favour';
    expect(buyCharter(r)).toBe(true);
    expect(r.mods.wagerPayMult).toBe(2);
    expect(wagerPay(WAGER_BY_ID.coldHands, null, r)).toBe(2 * ODDS_PAY[WAGER_BY_ID.coldHands.odds]);
  });
});
