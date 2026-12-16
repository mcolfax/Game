import { describe, it, expect, beforeEach } from 'vitest';
import { eligible, SEASONED } from '../src/ui/dialogue-gates';
import { MOON_LINES, MOON_GATES, pickLine, failCause, failQuip, winQuip, _forgetBagCache, type TalkKey } from '../src/ui/moon-talk';

const keys = Object.keys(MOON_LINES) as TalkKey[];

describe('Moon talk', () => {
  beforeEach(() => _forgetBagCache());

  it('has plenty of lines per item and none duplicated', () => {
    for (const k of keys) {
      expect(MOON_LINES[k].length, k).toBeGreaterThanOrEqual(/^(winHerself|winEclipse|winBlood)$/.test(k) ? 11 : /^(firstLaunch|firstLoss)$/.test(k) ? 8 : /^(failEarly|failLate|winHard|winDaily|paid)$/.test(k) ? 14 : 20);
      expect(new Set(MOON_LINES[k]).size, k).toBe(MOON_LINES[k].length);
    }
  });

  it('plays every line once before any repeats', () => {
    for (const k of keys) {
      // every line that fits the player's situation, once
      const n = MOON_LINES[k].filter((_, i) => eligible(MOON_GATES[k][i], SEASONED)).length;
      const seen = new Set<string>();
      for (let i = 0; i < n; i++) seen.add(pickLine(k, { night: 3, gate: SEASONED }));
      expect(seen.size, k).toBe(n);
    }
  });

  it('never repeats a line back to back, even across bags', () => {
    for (const k of keys) {
      let prev = '';
      for (let i = 0; i < MOON_LINES[k].length * 6; i++) {
        const line = pickLine(k, { night: 2, gate: SEASONED });
        expect(line).not.toBe(prev);
        prev = line;
      }
    }
  });

  it('fills in the night number', () => {
    const all = Array.from({ length: MOON_LINES.continue.length }, () => pickLine('continue', { night: 5, gate: SEASONED }));
    expect(all.some((l) => l.includes('Night 5'))).toBe(true);
    expect(all.every((l) => !l.includes('{n}'))).toBe(true);
  });

  it('reads how a run ended from the recorded reason', () => {
    expect(failCause("You could not pay the Moon's tithe of $18.", 2)).toBe('tithe');
    expect(failCause('Your bag ran out of tiles.', 1)).toBe('bag');
    expect(failCause('The Collector left unpaid. The Moon remembers.', 2)).toBe('collector');
    expect(failCause('Dusk passed and your ledger came up short.', 0)).toBe('hour');
  });

  it('fills in the Collector and shortfall for a lost run, and never leaves a placeholder', () => {
    for (let i = 0; i < 80; i++) {
      for (const [reason, hour, night] of [['The Collector left unpaid. The Moon remembers.', 2, 5], ['Dusk passed and your ledger came up short.', 0, 1], ["You could not pay the Moon's tithe of $18.", 2, 7], ['Your bag ran out of tiles.', 1, 3]] as const) {
        const q = failQuip({ reason, hour, night, boss: 'The Glutton', short: '260' });
        expect(q).not.toMatch(/\{\w+\}/);
      }
    }
  });
});

describe('winQuip', () => {
  it('picks a filled-in line for every kind of win', () => {
    for (const bossId of ['moon_herself', 'eclipse', 'blood_moon', 'x']) {
      for (const debt of [0, 4, 9]) for (const daily of [false, true]) {
        const q = winQuip({ debt, daily, bossId, night: 8 });
        expect(q.length).toBeGreaterThan(0);
        expect(q).not.toMatch(/\{\w+\}/);
      }
    }
  });
});
