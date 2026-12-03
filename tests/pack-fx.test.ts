import { describe, expect, it } from 'vitest';
import { planReveal, revealTier, KIND_RING } from '../src/ui/pack-fx';

describe('pack reveal plan', () => {
  it('is off when effects are off', () => {
    expect(planReveal('spirit', 0, 'off', true)).toBeNull();
  });

  it('full uses the tuned values and scales with the tier', () => {
    const p0 = planReveal('tile', 0, 'full', true)!;
    expect(p0.windowMs).toBe(1120);
    expect(p0.angles[0]).toBe(3);
    expect(p0.angles[3]).toBe(16);
    expect(p0.bits).toHaveLength(40);
    expect(p0.jolt).toBe(8);
    expect(p0.ring).toBe(KIND_RING.tile);
    const p3 = planReveal('tile', 3, 'full', true)!;
    expect(p3.bits.length).toBeGreaterThan(p0.bits.length);
    expect(p3.peak).toBeGreaterThan(p0.peak);
    expect(p3.angles[3]).toBeGreaterThan(p0.angles[3]);
    expect(p3.ring).toBe('var(--rar-legendary)');
    expect(planReveal('tile', 2, 'full', true)!.ring).toBe('var(--rar-rare)');
  });

  it('angles and brightness only ever build up', () => {
    const p = planReveal('star', 1, 'full', true)!;
    for (let i = 1; i < 4; i++) {
      expect(p.angles[i]).toBeGreaterThan(p.angles[i - 1]);
      expect(p.bright[i]).toBeGreaterThan(p.bright[i - 1]);
      expect(p.scales[i]).toBeGreaterThan(p.scales[i - 1]);
    }
  });

  it('is deterministic, so a re-render mid-animation does not move the sparks', () => {
    expect(planReveal('fortune', 2, 'full', true)!.bits).toEqual(planReveal('fortune', 2, 'full', true)!.bits);
  });

  it('screen shake off removes the jolt only', () => {
    const p = planReveal('spirit', 1, 'full', false)!;
    expect(p.jolt).toBe(0);
    expect(p.bits.length).toBeGreaterThan(0);
  });

  it('gentle has no shaking, flashing, sparks or jolt, and never flies the choices', () => {
    const p = planReveal('spirit', 3, 'gentle', true)!;
    expect(p.angles.every((a) => a === 0)).toBe(true);
    expect(p.bits).toHaveLength(0);
    expect(p.jolt).toBe(0);
    expect(p.fly).toBe(false);
    expect(p.peak).toBeLessThanOrEqual(0.3);
    expect(p.burstScale).toBeLessThan(1.1);
  });

  it('total time grows with the number of choices and stays under about 3 s', () => {
    const p = planReveal('tile', 0, 'full', true)!;
    expect(p.totalMs(5)).toBeGreaterThan(p.totalMs(2));
    expect(p.totalMs(6)).toBeLessThan(3000);
  });

  it('tier counts the best choice, plus one for a Big pack, capped at 3', () => {
    expect(revealTier([0, 0, 0], false)).toBe(0);
    expect(revealTier([0, 2, 1], false)).toBe(2);
    expect(revealTier([0, 0], true)).toBe(1);
    expect(revealTier([3, 3], true)).toBe(3);
    expect(revealTier([], false)).toBe(0);
  });
});
