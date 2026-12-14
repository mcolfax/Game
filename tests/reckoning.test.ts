import { describe, it, expect } from 'vitest';
import { newRun, startHour, applyTally, computeReward, collectReward, leaveShop, beginReckoning, canReckon, activeBoss, targetFor, canTally, place, NIGHTS } from '../src/game/run';
import { defaultProfile, recordRunEnd } from '../src/game/profile';
import { BOSSES, BOSS_BY_ID, BOSS_TIPS, RECKONING_IDS } from '../src/game/bosses';
import { RECK_LINES, reckKey, reckLine, tallyKey, _forgetReckBags, type ReckKey } from '../src/ui/reckoning-talk';
import type { ScoreResult } from '../src/game/scoring';

const fakeTally = (total: number) => ({ total, chips: total, mult: 1, gold: 0, lines: [], shattered: [], events: [] }) as unknown as ScoreResult;

function wonRun() {
  const run = newRun({ seedText: 'RECK', satchelId: 'plain', debt: 1 });
  run.night = NIGHTS;
  run.phase = 'victory';
  return run;
}

describe('the Reckoning', () => {
  it('never appears as a normal Collector and every round has a tip', () => {
    for (const id of RECKONING_IDS) {
      expect(BOSS_BY_ID[id].reckoning).toBe(true);
      expect(BOSS_TIPS[id]).toBeTruthy();
    }
    for (const b of BOSSES.filter((x) => x.reckoning)) expect(b.finale).toBeFalsy();
    for (let i = 0; i < 40; i++) {
      const run = newRun({ seedText: `P${i}`, satchelId: 'plain' });
      run.night = NIGHTS;
      startHour(run);
      expect(BOSS_BY_ID[run.bossId]?.reckoning ?? false).toBe(false);
    }
  });

  it('is only offered after an ordinary win', () => {
    expect(canReckon(wonRun())).toBe(true);
    for (const extra of [{ daily: '2026-12-05' }, { challenge: 'x' }, { endless: true }, { tutorial: true }]) {
      expect(canReckon(Object.assign(wonRun(), extra))).toBe(false);
    }
    const lost = wonRun();
    lost.phase = 'gameover';
    expect(canReckon(lost)).toBe(false);
  });

  it('plays three rounds with their own rules and targets, with a market in between', () => {
    const run = wonRun();
    expect(beginReckoning(run)).toBe(true);
    expect(run.phase).toBe('shop');
    expect(run.reckoning).toBe(true);
    expect(run.bossId).toBe('reck_principal');
    expect(canReckon(run)).toBe(false);

    const targets = [0, 1, 2].map((h) => targetFor(run, run.night, h));
    expect(targets[0]).toBeLessThan(targets[1]);
    expect(targets[1]).toBeLessThan(targets[2]);

    for (let h = 0; h < 3; h++) {
      leaveShop(run);
      expect(run.phase).toBe('play');
      expect(run.hour).toBe(h);
      expect(activeBoss(run)?.id).toBe(RECKONING_IDS[h]);
      expect(run.target).toBe(targets[h]);
      run.score = run.target;
      run.reward = computeReward(run);
      expect(run.reward.tithe).toBe(0);
      run.phase = 'reward';
      collectReward(run);
      if (h < 2) {
        expect(run.phase).toBe('shop');
        expect(run.bossId).toBe(RECKONING_IDS[h + 1]);
      }
    }
    expect(run.phase).toBe('victory');
  });

  it('Principal fills the Loom in reading order', () => {
    const run = wonRun();
    beginReckoning(run);
    leaveShop(run);
    expect(place(run, 0, 6)).toBe(true);
    expect(run.grid[0]).not.toBeNull();
    expect(run.grid[6]).toBeNull();
    expect(canTally(run)).toBe(true);
  });

  it('Interest raises the debt after every short Tally, but not once paid', () => {
    const run = wonRun();
    beginReckoning(run);
    run.hour = 1;
    leaveShop(run);
    run.phase = 'play';
    startHour(run);
    const start = run.target;
    applyTally(run, fakeTally(1000));
    expect(run.target).toBeGreaterThan(start);
    expect(run.target).toBe(Math.round((start * 1.12) / 1000) * 1000);
    run.score = run.target;
    const paid = run.target;
    applyTally(run, fakeTally(10));
    expect(run.target).toBe(paid);
    expect(run.phase).toBe('reward');
  });

  it('losing leaves the ledger open and keeps the win; winning closes it', () => {
    const p = defaultProfile();
    p.interest = 12; p.stamps = ['plain', 'lantern', 'tide'];
    const base = wonRun();
    recordRunEnd(p, base);
    const wins = p.wins, runs = p.runs;
    beginReckoning(base);
    base.phase = 'gameover';
    recordRunEnd(p, base);
    expect(p.reckoningWon).toBe(false);
    expect(p.wins).toBe(wins);
    expect(p.runs).toBe(runs);
    expect(p.history[0].reckoning).toBe('lost');
    base.phase = 'victory';
    recordRunEnd(p, base);
    expect(p.reckoningWon).toBe(true);
    expect(p.history[0].reckoning).toBe('won');
    expect(p.wins).toBe(wins);
  });

  it('the Moon has plenty to say and fills in her blanks', () => {
    for (const [k, pool] of Object.entries(RECK_LINES)) {
      expect(pool.length, k).toBeGreaterThanOrEqual(6);
      expect(new Set(pool).size, k).toBe(pool.length);
    }
    for (const k of Object.keys(RECK_LINES) as Array<keyof typeof RECK_LINES>) {
      for (let i = 0; i < 20; i++) expect(reckLine(k, { sat: 'Plain Satchel', n: 5, short: '9,000' })).not.toMatch(/[{}]/);
    }
    expect(tallyKey({ ratio: 0.8, hour: 0, talliesLeft: 2 })).toBe('big');
    expect(tallyKey({ ratio: 0.1, hour: 1, talliesLeft: 2 })).toBe('compound');
    expect(tallyKey({ ratio: 0.1, hour: 0, talliesLeft: 2 })).toBe('weak');
    expect(tallyKey({ ratio: 0.1, hour: 0, talliesLeft: 1 })).toBe('last');
  });

  it('plays every line in a pool once before any repeats, and never the same line twice in a row', () => {
    _forgetReckBags();
    for (const k of Object.keys(RECK_LINES) as ReckKey[]) {
      const n = RECK_LINES[k].length;
      let prev = '';
      for (let round = 0; round < 3; round++) {
        const seen = new Set<string>();
        for (let i = 0; i < n; i++) {
          const line = reckLine(k, { sat: 'Plain Satchel', n: 2, short: '1,000', lost: 2 });
          expect(line, k).not.toBe(prev);
          seen.add(line);
          prev = line;
        }
        expect(seen.size, k).toBe(n);
      }
    }
  });

  it('remembers past Reckonings: a rematch after beating her, and how often she has collected', () => {
    expect(reckKey('open', { beaten: true, lost: 3 })).toBe('openRematch');
    expect(reckKey('open', { beaten: false, lost: 2 }, () => 0)).toBe('openAgain');
    expect(reckKey('open', { beaten: false, lost: 2 }, () => 0.9)).toBe('open');
    expect(reckKey('open', { beaten: false, lost: 0 }, () => 0)).toBe('open');
    expect(reckKey('win', { beaten: true, lost: 0 })).toBe('winAgain');
    expect(reckKey('win', { beaten: false, lost: 4 })).toBe('win');
    expect(reckKey('big', { beaten: true, lost: 4 })).toBe('big');
    const said = Array.from({ length: RECK_LINES.openAgain.length }, () => reckLine('openAgain', { lost: 2 }));
    expect(said.some((l) => l.includes('twice'))).toBe(true);
    expect(said.every((l) => !l.includes('{'))).toBe(true);
  });
});

import { ACHIEVEMENTS } from '../src/game/achievements';
import { SPIRIT_BY_ID } from '../src/game/spirits';
import { isUnlocked } from '../src/game/unlocks';
import { ledgerStatus } from '../src/game/ledger';

describe('what beating the Moon earns', () => {
  const ach = (id: string) => ACHIEVEMENTS.find((a) => a.id === id)!;
  const reckRun = (over: Record<string, unknown> = {}) => Object.assign(wonRun(), { reckoning: true }, over);

  it('unlocks The Usurer for the Reckoning win only', () => {
    const p = defaultProfile();
    expect(isUnlocked(p, 'spirit', 'usurer')).toBe(false);
    const run = reckRun();
    run.phase = 'gameover';
    recordRunEnd(p, run);
    expect(p.reckoningLosses).toBe(1);
    expect(isUnlocked(p, 'spirit', 'usurer')).toBe(false);
    run.phase = 'victory';
    const notes = recordRunEnd(p, run);
    expect(notes.some((n) => n.id === 'usurer')).toBe(true);
    expect(isUnlocked(p, 'spirit', 'usurer')).toBe(true);
    expect(ledgerStatus(p).paid).toBe(true);
  });

  it('The Usurer grows with each Tally already made this round', () => {
    const d = SPIRIT_BY_ID.usurer;
    const calls: number[] = [];
    const run = newRun('U');
    run.stats.hours.push({ night: run.night, hour: run.hour, target: 1, score: 0, tallies: [5, 5], paid: false });
    const c = { run, xMult: (n: number) => calls.push(n) } as never;
    d.onEnd!(c, { id: 1, spirit: { id: 'usurer', level: 1 } } as never, 4);
    expect(calls).toEqual([2]);
    run.stats.hours[0].tallies = [];
    d.onEnd!(c, { id: 1, spirit: { id: 'usurer', level: 1 } } as never, 4);
    expect(calls).toEqual([2]); // no Tallies yet: no bonus
  });

  it('has the Reckoning achievements', () => {
    const p = defaultProfile();
    expect(ach('ACH_RECKONING').check({ p })).toBe(false);
    p.reckoningWon = true;
    expect(ach('ACH_RECKONING').check({ p })).toBe(true);
    expect(ach('ACH_RECK_PERSIST').check({ p })).toBe(false);
    p.reckoningLosses = 3;
    expect(ach('ACH_RECK_PERSIST').check({ p })).toBe(true);
    const win = reckRun({ debt: 4 });
    win.phase = 'victory';
    expect(ach('ACH_RECK_DEBT4').check({ p, run: win })).toBe(true);
    expect(ach('ACH_RECK_DEBT4').check({ p, run: Object.assign(win, { debt: 3 }) })).toBe(false);
  });

  it('awards Vig-Free for paying The Vig in one Tally', () => {
    const run = reckRun();
    run.hour = 1;
    startHour(run);
    applyTally(run, fakeTally(run.target));
    expect(run.stats.feats).toContain('interestFree');
    const p = defaultProfile();
    expect(ach('ACH_RECK_INTEREST').check({ p, run })).toBe(true);
  });
});
