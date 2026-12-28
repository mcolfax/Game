import { describe, it, expect } from 'vitest';
import { newRun, applyTally, makeSpiritTile } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import { defaultProfile, recordRunEnd } from '../src/game/profile';
import { ACHIEVEMENTS, evaluateAchievements } from '../src/game/achievements';
import type { Tile } from '../src/game/types';

const tile = (id: number, suit: Tile['suit'], rank: number): Tile => ({ id, suit, rank, enh: 'none', edition: 'base' });

describe('achievements', () => {
  it('have unique Steam-style ids', () => {
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
    for (const a of ACHIEVEMENTS) expect(a.id).toMatch(/^ACH_[A-Z0-9_]+$/);
  });

  it('a fresh profile has none, and each is earned once', () => {
    const p = defaultProfile();
    expect(evaluateAchievements({ p })).toEqual([]);
    const run = newRun('ACH');
    run.trinkets = [];
    run.grid = Array.from({ length: 9 }, (_, i) => tile(900 + i, 'coin', 5));
    applyTally(run, scoreTally(run));
    const got = evaluateAchievements({ p, run }).map((a) => a.id);
    expect(got).toContain('ACH_FIRST_TALLY');
    expect(got).toContain('ACH_ECHO');
    expect(got).toContain('ACH_ECHO_3');
    expect(got).toContain('ACH_ALL_LINES');
    expect(evaluateAchievements({ p, run })).toEqual([]);
  });

  it('a Pure Thread earns its own achievement, and other Looms do not', () => {
    const p = defaultProfile();
    const run = newRun('ACH-PURE');
    run.trinkets = [];
    run.grid = Array.from({ length: 9 }, (_, i) => tile(900 + i, 'coin', 5));
    applyTally(run, scoreTally(run));
    expect(evaluateAchievements({ p, run }).map((a) => a.id)).not.toContain('ACH_PURE_THREAD');
    run.grid = Array.from({ length: 9 }, (_, i) => tile(920 + i, 'moon', i + 1));
    applyTally(run, scoreTally(run));
    expect(evaluateAchievements({ p, run }).map((a) => a.id)).toContain('ACH_PURE_THREAD');
  });

  it('notes a clutch Collector payment on the last Tally', () => {
    const run = newRun('ACH2');
    run.trinkets = [];
    run.hour = 2;
    run.talliesLeft = 1;
    run.score = 0;
    run.target = 10;
    run.grid = Array.from({ length: 9 }, (_, i) => tile(900 + i, 'coin', 5));
    applyTally(run, scoreTally(run));
    expect(run.stats.feats).toContain('clutch');
    expect(run.stats.feats).toContain('oneTallyBoss');
  });

  it('a won run against a final Collector counts toward Every Face of the Moon', () => {
    const p = defaultProfile();
    const run = newRun('ACH3');
    run.bossId = 'eclipse';
    run.phase = 'victory';
    run.bag.push(makeSpiritTile(run, 'lantern_boy'));
    recordRunEnd(p, run);
    expect(p.finalesBeaten).toEqual(['eclipse']);
    expect(evaluateAchievements({ p, run }).map((a) => a.id)).toContain('ACH_WIN');
  });
});
