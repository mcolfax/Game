import { describe, it, expect } from 'vitest';
import { newRun, startHour, applyTally, computeReward, collectReward, leaveShop, beginReckoning, canReckon, activeBoss, targetFor, canTally, NIGHTS } from '../src/game/run';
import { defaultProfile, recordRunEnd } from '../src/game/profile';
import { BOSSES, BOSS_BY_ID, BOSS_TIPS, RECKONING_IDS } from '../src/game/bosses';
import { RECK_LINES, reckLine, tallyKey } from '../src/ui/reckoning-talk';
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

  it('Principal only Tallies a full Loom', () => {
    const run = wonRun();
    beginReckoning(run);
    leaveShop(run);
    run.grid[0] = run.hand.pop()!;
    expect(canTally(run)).toBe(false);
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
      expect(pool.length, k).toBeGreaterThanOrEqual(4);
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
});
