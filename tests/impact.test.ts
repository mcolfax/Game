import { describe, expect, it } from 'vitest';
import { impactOf } from '../src/ui/impact';

describe('the weight of a hit', () => {
  it('is its share of the round\'s debt: nudge under 4%, knock to 25%, blow over', () => {
    const of = (share: number) => impactOf(share * 30_000, 30_000);
    expect([0, 0.039].map(of)).toEqual(['nudge', 'nudge']);
    expect([0.04, 0.1, 0.25].map(of)).toEqual(['knock', 'knock', 'knock']);
    expect([0.26, 4].map(of)).toEqual(['blow', 'blow']);
  });
  it('makes the same gain smaller against a bigger debt, and a loss is only a nudge', () => {
    expect([600_000, 120_000, 30_000].map((debt) => impactOf(18_600, debt))).toEqual(['nudge', 'knock', 'blow']);
    expect(impactOf(-5000, 100)).toBe('nudge');
    expect(impactOf(10, 0)).toBe('blow');
  });
});
