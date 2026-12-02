import { describe, expect, it } from 'vitest';
import { BOSSES, BOSS_TIPS } from '../src/game/bosses';

describe('Collector tips', () => {
  it('every Collector has a counter-tip', () => {
    for (const b of BOSSES) expect(BOSS_TIPS[b.id], b.id).toBeTruthy();
    expect(Object.keys(BOSS_TIPS).sort()).toEqual(BOSSES.map((b) => b.id).sort());
  });
});
