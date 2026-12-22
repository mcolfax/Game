import { describe, expect, it } from 'vitest';
import { PATTERN_ORDER } from '../src/game/patterns';
import { applyTally, newRun, place } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import { CLOTH_BANDS, CLOTH_CAP, defaultProfile, loadRun, packBands, recordRunEnd, saveRun, unpackBands } from '../src/game/profile';
import type { Band, RunState } from '../src/game/types';
import { MOTIFS, clothsTab, endCloth, panelCloth, png, weave } from '../src/ui/cloth';

const mem = new Map<string, string>();
globalThis.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } as Storage;

const start = (seed = 'CLOTH') => newRun({ seedText: seed, satchelId: 'plain', debt: 1 });
/** Fill the Loom from the hand and score it, against a target of `target`. */
function playRound(run: RunState, target: number): void {
  run.target = target;
  for (let c = 0; c < 9 && run.hand.length; c++) place(run, 0, c);
  applyTally(run, scoreTally(run));
}
const band = (i: number): Band => ({ n: 1 + Math.floor(i / 3), h: i % 3, p: PATTERN_ORDER[i % 7], s: 'coin', ...(i % 3 === 2 ? { c: 'tide' } : {}) });

describe('cloth bands', () => {
  it('records one band when a round is won, and when it is lost', () => {
    const won = start();
    playRound(won, 1);
    expect(won.phase).toBe('reward');
    expect(won.cloth).toHaveLength(1);
    expect(won.cloth![0]).toMatchObject({ n: 1, h: 0 });

    const lost = start();
    lost.talliesLeft = 1;
    lost.wagersOff = true; // no Last Call holding the round open
    playRound(lost, 1e9);
    expect(lost.phase).toBe('gameover');
    expect(lost.cloth).toHaveLength(1);
  });

  it('records nothing until the round is settled, and keeps the best pattern across its Tallies', () => {
    const run = start();
    playRound(run, 1e9);
    expect(run.cloth).toBeUndefined();
    const first = run.stats.hours[0].weave!.p;
    playRound(run, 1);
    const best = run.cloth![0].p;
    if (first) expect(PATTERN_ORDER.indexOf(best!)).toBeLessThanOrEqual(PATTERN_ORDER.indexOf(first));
  });

  it('draws nothing from the random stream', () => {
    const a = start(), b = start();
    playRound(a, 1);
    // The same round without a cloth to add to: the Tally alone moves the stream.
    Object.defineProperty(b, 'cloth', { get: () => [], set: () => {} });
    playRound(b, 1);
    expect(a.rng).toEqual(b.rng);
    expect(a.hand).toEqual(b.hand);
  });

  it('loads a save from before cloths', () => {
    const run = start();
    delete run.cloth;
    saveRun(run);
    const back = loadRun()!;
    expect(back.cloth).toBeUndefined();
    expect(panelCloth(back.cloth ?? [], 'off')).toBe('');
    expect(endCloth(back.cloth ?? [], false, 'off')).toBe('');
    playRound(back, 1);
    expect(back.cloth).toHaveLength(1);
  });

  it('packs into the profile and back, capped', () => {
    const bands = [band(0), band(2), { n: 2, h: 0 }, { n: 9, h: 1, c: 'reck_interest', p: 'echo', s: 'knot' } as Band];
    expect(unpackBands(packBands(bands))).toEqual(bands);

    const p = defaultProfile();
    for (let i = 0; i < CLOTH_CAP + 5; i++) {
      const run = start(`S${i}`);
      run.cloth = Array.from({ length: CLOTH_BANDS + 4 }, (_, k) => band(k));
      run.phase = 'gameover';
      recordRunEnd(p, run);
    }
    expect(p.cloths).toHaveLength(CLOTH_CAP);
    expect(p.cloths![0]).toMatchObject({ seed: `S${CLOTH_CAP + 4}`, x: 4, won: false });
    expect(unpackBands(p.cloths![0].b)).toHaveLength(CLOTH_BANDS);
    expect(clothsTab(p.cloths!, 0, 0, 'off')).toContain('cl-band');
    expect(clothsTab([], 0, 0, 'off')).toContain('The loom is bare');
  });

  it('keeps one cloth for a run that goes on past its win', () => {
    const p = defaultProfile();
    const run = start();
    run.cloth = [band(0)];
    run.phase = 'victory';
    recordRunEnd(p, run);
    run.endless = true;
    run.phase = 'gameover';
    run.cloth.push(band(1));
    recordRunEnd(p, run);
    expect(p.cloths).toHaveLength(1);
    expect(p.cloths![0].won).toBe(true);
    expect(unpackBands(p.cloths![0].b)).toHaveLength(2);
  });
});

describe('cloth drawing', () => {
  it('gives every pattern its own motif', () => {
    const draw = (p: (typeof PATTERN_ORDER)[number]) => Array.from({ length: 6 * 72 }, (_, i) => MOTIFS[p](i % 72, Math.floor(i / 72))).join('');
    for (const p of PATTERN_ORDER) expect(MOTIFS[p]).toBeTypeOf('function');
    expect(new Set(PATTERN_ORDER.map(draw)).size).toBe(PATTERN_ORDER.length);
  });

  it('is a pure function of its bands, with taller Collector bands and a capped height', () => {
    const c = weave([band(0), band(2)], { end: 'hem' });
    expect(c).toEqual(weave([band(0), band(2)], { end: 'hem' }));
    expect(c.bands[1].h).toBeGreaterThan(c.bands[0].h);
    expect(c.rows).toHaveLength(c.h);
    const long = weave(Array.from({ length: 200 }, (_, i) => band(i)), { max: 40 });
    expect(long.bands).toHaveLength(40);
    expect(long.rolled).toBe(160);
    expect(png(c)).toMatch(/^data:image\/png;base64,iVBOR/);
  });
});
