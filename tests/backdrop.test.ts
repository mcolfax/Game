import { describe, expect, it } from 'vitest';
import { backdropFor, firstWin, isBackdrop, ownedBackdrops, shuffledBackdrop, weatherFor, WEATHERS } from '../src/ui/backdrop';
import { streetSize } from '../src/ui/street';
import { newRun } from '../src/game/run';
import type { RunState } from '../src/game/types';

const IDS = ['ox', 'fog', 'weaver', 'spider', 'juggler', 'parrot'];
const run = (over: Partial<RunState> = {}): RunState => ({ ...newRun('BACKDROP'), night: 1, hour: 0, bossId: 'ox', ...over });
const who = (wins: number, bosses = IDS) => ({ wins, seen: { bosses } as never });

describe('backdrops', () => {
  it('gives each Night its own weather, and goes round again in Endless', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(weatherFor)).toEqual([...WEATHERS]);
    expect(weatherFor(9)).toBe(weatherFor(1));
    expect(weatherFor(0)).toBe(weatherFor(1));
  });

  it('keeps to the street all night, the Collector included, until the first win', () => {
    for (const pick of ['weather', 'collectors', 'shuffle'] as const) for (const hour of [0, 1, 2]) expect(backdropFor(run({ hour }), who(0), pick)).toBe('');
    expect(ownedBackdrops(who(0))).toEqual([]);
  });

  it('after a win follows the setting', () => {
    expect([0, 1, 2].map((hour) => backdropFor(run({ hour }), who(1), 'weather'))).toEqual(['', '', '']);
    expect([0, 1, 2].map((hour) => backdropFor(run({ hour }), who(1), 'collectors'))).toEqual(['', '', 'ox']);
    expect(IDS).toContain(backdropFor(run({ hour: 1 }), who(1), 'shuffle'));
    expect(backdropFor(run({ hour: 2 }), who(1), 'shuffle')).toBe('ox');
    expect(backdropFor(run({ hour: 0 }), who(1, []), 'shuffle')).toBe('');
  });

  it('shuffles only paintings the player owns, each once before any comes back', () => {
    const owned = ownedBackdrops(who(3, [...IDS, 'ox', 'nobody']));
    expect(owned).toEqual(IDS);
    const dealt = Array.from({ length: 24 }, (_, k) => shuffledBackdrop(owned, 'SEED', 1 + Math.floor(k / 3), k % 3));
    expect(new Set(dealt.slice(0, 6)).size).toBe(6);
    dealt.forEach((id, k) => { if (k) expect(id).not.toBe(dealt[k - 1]); });
    expect(new Set(['A', 'B', 'C', 'D', 'E'].map((s) => shuffledBackdrop(owned, s, 1, 0))).size).toBeGreaterThan(1);
  });

  it('never shuffles in the painting tonight\'s Collector is about to bring, nor one twice in a night', () => {
    for (let n = 3; n <= IDS.length; n++) for (let night = 1; night <= 16; night++) for (const bossId of IDS.slice(0, n)) {
      const r = run({ night, bossId }), p = who(1, IDS.slice(0, n));
      const three = [0, 1, 2].map((h) => backdropFor(r, p, 'shuffle', h));
      expect(new Set(three).size, `${n} owned, night ${night}: ${three}`).toBe(3);
      expect(backdropFor({ ...r, hour: 1 }, p, 'shuffle')).toBe(three[1]); // the same when it is made ready early
    }
    expect(backdropFor(run(), who(1, ['ox']), 'shuffle')).toBe('ox'); // the only one there is
  });

  it('tells the player once, on the win that opens them', () => {
    const won = run({ phase: 'victory' });
    expect(firstWin(won, who(1))).toBe(true);
    expect(firstWin(won, who(2))).toBe(false);
    expect(firstWin(run({ phase: 'gameover' }), who(1))).toBe(false);
    expect(firstWin({ ...won, reckoning: true } as never, who(1))).toBe(false);
    expect(firstWin({ ...won, practice: true } as never, who(1))).toBe(false);
  });

  it('takes only settings it knows', () => { expect(isBackdrop('shuffle')).toBe(true); expect(isBackdrop('swirl')).toBe(false); });
});

describe('the street', () => {
  it('fills the window with whole device pixels, never past the edge of the picture', () => {
    for (const [w, h, dpr] of [[1440, 900, 1], [1280, 800, 1], [1920, 1080, 1], [2560, 1080, 1], [844, 390, 3], [390, 844, 3], [1280, 720, 1.5], [336, 192, 1]]) {
      const { W, H, px } = streetSize(w, h, dpr);
      expect(Number.isInteger(Math.round(px * dpr * 1e6) / 1e6)).toBe(true);
      expect(W * px).toBeGreaterThanOrEqual(w - 1e-6); expect(H * px).toBeGreaterThanOrEqual(h - 1e-6);
      expect(W).toBeLessThanOrEqual(336); expect(H).toBeLessThanOrEqual(192);
    }
  });
});
