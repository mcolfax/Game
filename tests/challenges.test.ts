import { describe, expect, it } from 'vitest';
import { CHALLENGES } from '../src/game/challenges';
import { newRun, place, rollShop, collectReward, computeReward, interestCap } from '../src/game/run';
import { scoreTally } from '../src/game/scoring';
import { fortuneSlots } from '../src/game/fortunes';
import { defaultProfile, recordRunEnd } from '../src/game/profile';

const run = (challenge: string, seed = 'ch') => newRun({ seedText: seed, challenge, debt: 5, satchelId: 'pawn' });

describe('Challenge runs', () => {
  it('all start cleanly at Debt 1 on their own satchel', () => {
    for (const c of CHALLENGES) {
      const r = run(c.id);
      expect(r.challenge).toBe(c.id);
      expect(r.debt).toBe(1);
      expect(r.satchelId).toBe(c.satchelId);
      expect(r.hand.length).toBeGreaterThan(0);
    }
  });

  it('Ashless has no Burns and a bigger hand', () => {
    const r = run('ashless');
    expect(r.burnsLeft).toBe(0);
    expect(r.hand.length).toBe(6);
  });

  it('Spirits Only never sells trinkets', () => {
    const r = run('spirits_only');
    for (let i = 0; i < 20; i++) expect(rollShop(r).some((s) => s.kind === 'trinket')).toBe(false);
    expect(rollShop(r).filter((s) => s.kind === 'spirit').length).toBe(3);
  });

  it('Paper Moon scores every pattern at level 1 and sells no stars', () => {
    const r = run('paper_moon');
    for (let i = 0; i < 20; i++) {
      const shop = rollShop(r);
      expect(shop.some((s) => s.kind === 'star' || s.packKind === 'star')).toBe(false);
    }
    r.levels.pair = 9; r.levels.echo = 9; r.levels.triad = 9; r.levels.chain = 9; r.levels.stair = 9; r.levels.thread = 9; r.levels.prism = 9;
    const flat = run('paper_moon');
    for (let c = 0; c < 9; c++) { place(r, 0, c); place(flat, 0, c); }
    expect(scoreTally(r).total).toBe(scoreTally(flat).total);
  });

  it('Penny Pincher starts broke, earns no interest, and is paid more', () => {
    const r = run('penny_pincher');
    expect(r.gold).toBe(0);
    expect(interestCap(r)).toBe(0);
    r.gold = 50;
    const rw = computeReward(r);
    expect(rw.lines[0].amount).toBe(3 + 1);
    expect(rw.lines.some((l) => l.label.startsWith('Interest'))).toBe(false);
  });

  it('Glass Loom makes the bag and market tiles Glass', () => {
    const r = run('glass_loom');
    expect(r.bag.every((t) => t.enh === 'glass' || t.suit === 'omen' || t.spirit)).toBe(true);
    for (let i = 0; i < 10; i++) {
      const tile = rollShop(r).find((s) => s.kind === 'tile' && s.tile!.suit !== 'omen');
      if (tile) expect(tile.tile!.enh).toBe('glass');
    }
  });

  it("Fortune's Fool starts with 2 Fortunes and 4 slots", () => {
    const r = run('fortunes_fool');
    expect(r.fortunes.length).toBe(2);
    expect(fortuneSlots(r)).toBe(4);
    expect(r.hand.length).toBe(4);
  });

  it('a challenge win is recorded without unlocking Debts', () => {
    const p = defaultProfile();
    const r = run('ashless');
    r.phase = 'victory';
    recordRunEnd(p, r);
    expect(p.challengesWon).toEqual(['ashless']);
    expect(p.maxDebt).toBe(1);
    expect(p.history[0].challenge).toBe('ashless');
  });

  it('challenge runs can be played through a market', () => {
    for (const c of CHALLENGES) {
      const r = run(c.id, `m-${c.id}`);
      r.reward = computeReward(r);
      collectReward(r);
      expect(r.phase).toBe('shop');
    }
  });
});

describe('Empty bag', () => {
  it('ends the round instead of getting stuck when no tiles are left', async () => {
    const { applyTally } = await import('../src/game/run');
    const r = newRun({ seedText: 'empty', challenge: 'glass_loom' });
    r.target = 1e9;
    r.bag = r.hand.slice(0, 1); r.drawPile = []; r.discard = []; r.hand = r.hand.slice(0, 1);
    place(r, 0, 4);
    const res = scoreTally(r);
    res.shattered = [r.grid[4]!.id];
    applyTally(r, res);
    expect(r.phase).toBe('gameover');
    expect(r.gameOverReason).toContain('ran out of tiles');
  });
});

describe('Challenge achievements', () => {
  it('unlock on a first challenge win and track all six', async () => {
    const { evaluateAchievements, ACH_BY_ID } = await import('../src/game/achievements');
    const p = defaultProfile();
    p.challengesWon = ['ashless'];
    const got = evaluateAchievements({ p }).map((a) => a.id);
    expect(got).toContain('ACH_CHALLENGE');
    expect(got).not.toContain('ACH_CHALLENGES_ALL');
    expect(ACH_BY_ID.ACH_CHALLENGES_ALL.progress!(p)).toEqual([1, 6]);
    p.challengesWon = CHALLENGES.map((c) => c.id);
    expect(evaluateAchievements({ p }).map((a) => a.id)).toContain('ACH_CHALLENGES_ALL');
  });
});
