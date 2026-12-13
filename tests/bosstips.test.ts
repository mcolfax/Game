import { describe, expect, it } from 'vitest';
import { BOSSES, BOSS_TIPS } from '../src/game/bosses';

describe('Collector tips', () => {
  it('every Collector has a counter-tip', () => {
    for (const b of BOSSES) expect(BOSS_TIPS[b.id], b.id).toBeTruthy();
    expect(Object.keys(BOSS_TIPS).sort()).toEqual(BOSSES.map((b) => b.id).sort());
  });
});

import { newRun, startHour, burn, applyTally, place, handSize } from '../src/game/run';
import { scoreTally, previewLines } from '../src/game/scoring';

function bossRun(id: string) {
  const run = newRun('boss-' + id);
  run.hour = 2;
  run.bossId = id;
  startHour(run);
  return run;
}

describe('new Collectors', () => {
  it('The Ferryman charges $2 per Burn', () => {
    const run = bossRun('ferryman');
    run.gold = 5;
    expect(burn(run, [0])).toBe(true);
    expect(run.gold).toBe(3);
  });
  it('The Tide takes a tile from the hand and washes it after a Tally', () => {
    const run = bossRun('tide');
    expect(handSize(run)).toBe(handSize(bossRun('ox')) - 1);
    const before = run.hand.map((t) => t.id);
    place(run, 0, 0);
    const kept = run.hand.map((t) => t.id);
    applyTally(run, scoreTally(run));
    expect(run.hand.some((t) => kept.includes(t.id))).toBe(false);
    expect(before.length).toBeGreaterThan(0);
  });
  it('The Spider only scores lines through the center', () => {
    const run = bossRun('spider');
    for (let c = 0; c < 9 && run.hand.length; c++) place(run, 0, c);
    const res = scoreTally(run);
    expect(res.lines.every((l) => l.line.cells.includes(4))).toBe(true);
    void previewLines;
  });
  it('The Wanderer trims hand size and Burns', () => {
    const base = newRun('wander');
    const run = bossRun('wanderer');
    expect(run.burnsLeft).toBe(base.burnsLeft - 1);
    expect(run.hand.length).toBe(base.hand.length - 1);
  });
});
