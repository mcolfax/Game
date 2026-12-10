import { describe, it, expect } from 'vitest';
import { applyTally, baseTithe, canPlace, canSkip, canTally, burn, collectReward, computeReward, leaveShop, newRun, place, skipRound, startHour, titheFor, NIGHTS } from '../src/game/run';
import { ODDS_PAY, WAGERS, WAGER_STAKE, passWager, postWager, takeWager, wagerKind, wagerNow, wagerOnOffer, wagerRoundOk, wagerTaken } from '../src/game/wagers';
import { flipToss, tossFace, tossRolls } from '../src/game/toss';
import type { RunState } from '../src/game/types';
import type { ScoreResult } from '../src/game/scoring';

const run = (seed = 'W1', night = 2, hour = 0): RunState => {
  const r = newRun({ seedText: seed, satchelId: 'plain', debt: 1, locked: [] });
  r.night = night;
  r.hour = hour;
  startHour(r);
  return r;
};

/** A Tally that scores `total` (nothing else happens in it). */
const tally = (total: number): ScoreResult => ({ events: [], chips: total, mult: 1, total, gold: 0, lines: [], shattered: [] });

describe("Glim's wagers: One and Done", () => {
  it('is posted on Dusk from Night 2, not on Night 1, the Collector, tutorials, practice or the Reckoning', () => {
    expect(wagerNow(run('W1', 1, 0))).toBeNull();
    const dusk = run('W1', 2, 0);
    expect(wagerNow(dusk)?.id).toBe('oneAndDone');
    expect(wagerOnOffer(dusk)).toBe(true);
    expect(wagerNow(run('W1', 3, 2))).toBeNull();
    const reck = newRun({ seedText: 'W1', satchelId: 'plain', debt: 1, locked: [] });
    reck.night = 4; reck.reckoning = true; reck.hour = 0; startHour(reck);
    expect(wagerNow(reck)).toBeNull();
    const tut = newRun({ seedText: 'W1', satchelId: 'plain', debt: 1, locked: [] });
    tut.night = 4; tut.tutorial = 'basics'; startHour(tut);
    expect(wagerNow(tut)).toBeNull();
    const pr = newRun({ seedText: 'W1', satchelId: 'plain', debt: 1, locked: [] });
    pr.night = 4; pr.practice = true; startHour(pr);
    expect(wagerNow(pr)).toBeNull();
  });

  it('is never posted with offers turned off', () => {
    const r = newRun({ seedText: 'W1', satchelId: 'plain', debt: 1, locked: [] });
    r.wagersOff = true; r.night = 3; startHour(r);
    expect(wagerRoundOk(r)).toBe(false);
    expect(wagerNow(r)).toBeNull();
    expect(wagerOnOffer(r)).toBe(false);
  });

  it('never posts the same kind twice running: Midnight after a Dusk wager has none (with one kind so far)', () => {
    const r = run('W2', 3, 0);
    expect(wagerNow(r)?.id).toBe('oneAndDone');
    passWager(r);
    r.hour = 1; startHour(r);
    expect(wagerNow(r)).toBeNull();
    // the Collector posts none, so the next Dusk can post it again
    r.hour = 2; startHour(r);
    r.night = 4; r.hour = 0; startHour(r);
    expect(wagerNow(r)?.id).toBe('oneAndDone');
    expect(wagerKind('W2', 4, 1, 'oneAndDone')).toBeNull();
    expect(wagerKind('W2', 4, 1, null)).toBe('oneAndDone');
  });

  it('holds play while the offer waits: no placing, Burning, Tallying or skipping', () => {
    const r = run('W3', 2, 0);
    expect(wagerOnOffer(r)).toBe(true);
    expect(canPlace(r, 0, 4)).toBe(false);
    expect(place(r, 0, 4)).toBe(false);
    expect(burn(r, [0])).toBe(false);
    expect(canSkip(r)).toBe(false);
    expect(skipRound(r)).toBe(false);
    expect(canTally(r)).toBe(false);
    expect(takeWager(r)).toBe(true);
    expect(wagerOnOffer(r)).toBe(false);
    expect(canPlace(r, 0, 4)).toBe(true);
  });

  it('taking it gives up the Skip; passing keeps it', () => {
    const a = run('W4', 2, 0);
    takeWager(a);
    expect(wagerTaken(a)).toBe(true);
    expect(canSkip(a)).toBe(false);
    const b = run('W4', 2, 0);
    passWager(b);
    expect(wagerTaken(b)).toBe(false);
    expect(canSkip(b)).toBe(true);
    expect(takeWager(b)).toBe(false); // answered: no second answer
  });

  it('wins when the first Tally clears the round, and pays $9 (Long) with the round', () => {
    const r = run('W5', 2, 0);
    takeWager(r);
    expect(place(r, 0, 4)).toBe(true);
    const gold = r.gold;
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(wagerNow(r)?.state).toBe('won');
    const line = r.reward!.lines.find((l) => l.wager);
    expect(line).toEqual({ label: 'One and Done', amount: ODDS_PAY.long, wager: true });
    expect(ODDS_PAY.long).toBe(9);
    expect(r.reward!.wager?.state).toBe('won');
    const total = r.reward!.total;
    collectReward(r);
    expect(r.gold).toBe(gold + total);
    expect(baseTithe(r, 2)).toBe(6); // a won wager leaves the tithe alone
  });

  it('loses when the first Tally falls short: tonight\'s tithe goes up $3 at once, and the round plays on', () => {
    const r = run('W6', 2, 0);
    takeWager(r);
    const before = titheFor(r, 2);
    place(r, 0, 4);
    applyTally(r, tally(Math.floor(r.target / 2)));
    expect(r.phase).toBe('play');
    const c = wagerNow(r)!;
    expect(c.state).toBe('lost');
    expect(titheFor(r, 2)).toBe(before + WAGER_STAKE);
    expect(c.was).toBe(before);
    expect(c.now).toBe(before + WAGER_STAKE);
    expect(canSkip(r)).toBe(false);
    // clearing the round later pays as usual, with no wager line, and the receipt knows it was lost
    place(r, 0, 4);
    applyTally(r, tally(r.target));
    expect(r.phase).toBe('reward');
    expect(r.reward!.lines.some((l) => l.wager)).toBe(false);
    expect(r.reward!.wager?.state).toBe('lost');
    // the stake stays on the Night: it is paid at dawn after the Collector
    collectReward(r);
    expect(r.hour).toBe(1);
    expect(titheFor(r, 2)).toBe(before + WAGER_STAKE);
  });

  it('does not settle on a later Tally when passed, and a pass changes nothing', () => {
    const r = run('W7', 2, 0);
    passWager(r);
    place(r, 0, 4);
    applyTally(r, tally(1));
    expect(wagerNow(r)?.state).toBe('passed');
    expect(titheFor(r, 2)).toBe(6);
  });

  it('a lost stake is doubled or waived by Glim\'s Toss along with the rest of the tithe', () => {
    let seed = '';
    for (let i = 0; i < 10000 && !seed; i++) if (tossRolls(`WT${i}`, 3) && tossFace(`WT${i}`, 3) === 'tails') seed = `WT${i}`;
    const r = run(seed, 3, 0);
    takeWager(r);
    place(r, 0, 4);
    applyTally(r, tally(1));
    expect(titheFor(r, 3)).toBe(8 + WAGER_STAKE);
    // through Midnight to the market before the Collector, where the Toss comes up tails
    r.hour = 1; startHour(r); r.reward = computeReward(r); r.phase = 'reward'; collectReward(r);
    expect(r.phase).toBe('shop');
    expect(flipToss(r)).toBe('tails');
    expect(titheFor(r, 3)).toBe(2 * (8 + WAGER_STAKE));
  });

  it('never shifts the deal: the hand and the bag are the same with offers on or off', () => {
    for (let i = 0; i < 20; i++) {
      const a = newRun({ seedText: `D${i}`, satchelId: 'plain', debt: 1, locked: [] });
      const b = newRun({ seedText: `D${i}`, satchelId: 'plain', debt: 1, locked: [] });
      b.wagersOff = true;
      for (const r of [a, b]) { r.night = 3; startHour(r); }
      expect(a.hand.map((t) => t.id)).toEqual(b.hand.map((t) => t.id));
      expect(a.drawPile.map((t) => t.id)).toEqual(b.drawPile.map((t) => t.id));
      expect(a.rng.s).toEqual(b.rng.s);
      expect(wagerNow(a)).not.toBeNull();
      expect(wagerNow(b)).toBeNull();
    }
  });

  it('is posted again the same way after the market (leaving the shop starts the round)', () => {
    const r = run('W8', 2, 2);
    r.reward = computeReward(r); r.phase = 'reward'; collectReward(r);
    expect(r.night).toBe(3);
    expect(r.phase).toBe('shop');
    leaveShop(r);
    expect(r.hour).toBe(0);
    expect(wagerOnOffer(r)).toBe(true);
  });

  it('survives a save: JSON round-trip keeps the post and the stakes', () => {
    const r = run('W9', 4, 0);
    takeWager(r);
    place(r, 0, 4);
    applyTally(r, tally(1));
    const back = JSON.parse(JSON.stringify(r)) as RunState;
    expect(wagerNow(back)?.state).toBe('lost');
    expect(titheFor(back, 4)).toBe(10 + WAGER_STAKE);
    // and an old save with no wager state posts as usual
    const old = JSON.parse(JSON.stringify(run('W9', 1, 0))) as RunState;
    expect(old.wager).toBeUndefined();
    old.night = 5; startHour(old);
    expect(wagerNow(old)?.id).toBe('oneAndDone');
  });

  it('posts on every Dusk from Night 2 through the last Night, for any seed', () => {
    for (let i = 0; i < 30; i++) {
      for (let n = 2; n <= NIGHTS; n++) {
        const r = run(`E${i}`, n, 0);
        expect(wagerNow(r)?.id).toBe('oneAndDone');
      }
    }
    expect(WAGERS.length).toBe(1);
  });

  it('postWager on a round outside the rhythm clears the last post', () => {
    const r = run('W10', 2, 0);
    r.hour = 2;
    postWager(r);
    expect(r.wager?.cur).toBeNull();
  });
});
