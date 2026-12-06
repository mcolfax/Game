import { describe, it, expect } from 'vitest';
import { practiceTarget, practiceSeeds, beginPractice } from '../src/game/practice';
import { newRun, activeBoss } from '../src/game/run';

describe('practice seeds', () => {
  it('recognises collector ids, aliases and Reckoning rounds', () => {
    expect(practiceTarget('@FOG')).toBe('fog');
    expect(practiceTarget('@MOON')).toBe('moon_herself');
    expect(practiceTarget('@VIG')).toBe('reck_interest');
    expect(practiceTarget('@HOLLOW_MONK')).toBe('hollow_monk');
    expect(practiceTarget('TC7')).toBeNull();
    expect(practiceTarget('@NOPE')).toBeNull();
  });
  it('every listed practice seed resolves', () => {
    for (const s of practiceSeeds()) expect(practiceTarget(s.toUpperCase()), s).not.toBeNull();
  });
  it('jumps into the fight and marks the run practice', () => {
    for (const [seed, night, hour] of [['@FOG', 1, 2], ['@ECLIPSE', 8, 2], ['@RECKONING', 9, 0], ['@PENALTY', 9, 2]] as const) {
      const run = newRun('X');
      beginPractice(run, practiceTarget(seed)!);
      expect(run.practice).toBe(true);
      expect(run.phase).toBe('play');
      expect([run.night, run.hour]).toEqual([night, hour]);
      expect(activeBoss(run)).toBeTruthy();
      expect(run.target).toBeGreaterThan(0);
    }
  });
});
