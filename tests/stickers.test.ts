import { describe, it, expect } from 'vitest';
import { newRun, makeSpiritTile } from '../src/game/run';
import { defaultProfile, recordRunEnd } from '../src/game/profile';
import type { RunState } from '../src/game/types';

const wonRun = (debt: number, opts: { challenge?: string; lost?: boolean } = {}): RunState => {
  const run = newRun({ seedText: `STK${debt}`, debt, challenge: opts.challenge });
  run.trinkets = [{ uid: 1, id: 'abacus', n: 0, edition: 'base' }];
  run.bag.push(makeSpiritTile(run, 'lantern_boy'));
  run.phase = opts.lost ? 'gameover' : 'victory';
  return run;
};

describe('win stickers', () => {
  it('a won run stickers every trinket and Spirit Tile it ended holding with its Debt', () => {
    const p = defaultProfile();
    const run = wonRun(3);
    recordRunEnd(p, run);
    expect(p.itemWins.trinkets.abacus).toBe(3);
    expect(p.itemWins.spirits.lantern_boy).toBe(3);
    expect(run.stats.stickers).toEqual(['t:abacus', 's:lantern_boy']);
  });

  it('only ever goes up, and lists only the stickers that went up', () => {
    const p = defaultProfile();
    recordRunEnd(p, wonRun(4));
    const lower = wonRun(2);
    recordRunEnd(p, lower);
    expect(p.itemWins.trinkets.abacus).toBe(4);
    expect(lower.stats.stickers).toEqual([]);
  });

  it('lost runs and Challenge wins give no sticker', () => {
    const p = defaultProfile();
    recordRunEnd(p, wonRun(1, { lost: true }));
    recordRunEnd(p, wonRun(1, { challenge: 'ashless' }));
    expect(p.itemWins).toEqual({ trinkets: {}, spirits: {} });
  });
});
