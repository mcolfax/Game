import { describe, it, expect } from 'vitest';
import { newRun, rollShop } from '../src/game/run';
import { decodeShare, encodeShare, fitShare, isUpcomingDailySeed, LOCKABLE, runShare, runShareCode, SHARE_GATES, type SharedRun } from '../src/game/share';
import { KIT_ITEMS } from '../src/game/kit';
import { SATCHELS } from '../src/game/satchels';
import { CHALLENGES } from '../src/game/challenges';
import { dailyLocked } from '../src/game/daily';

const fresh = dailyLocked(); // everything lockable still locked, as on a new profile
/** The items of the unlocks picked by index (a code records whole unlocks), in LOCKABLE order. */
const shutBy = (pick: (i: number) => boolean) => {
  const ids = new Set(SHARE_GATES.filter((_, i) => pick(i)).flat());
  return LOCKABLE.filter((id) => ids.has(id));
};
const own = (locked: string[], extra: Partial<Parameters<typeof fitShare>[1]> = {}) =>
  ({ locked, satchelOpen: () => true, maxDebt: 8, challengesOpen: true, ...extra });

/** Everything a run deals that does not depend on how it is played: the bag, the first hand, the Collector and the first market. */
function dealt(code: string, ownLocked: string[]) {
  const fit = fitShare(decodeShare(code)!, own(ownLocked));
  const r = newRun({ seedText: fit.share.seed, satchelId: fit.share.satchelId, debt: fit.share.debt, challenge: fit.share.challenge, locked: fit.locked });
  return JSON.stringify({ bag: r.bag, hand: r.hand, boss: r.bossId, shop: rollShop(r), rng: r.rng });
}

describe('share codes', () => {
  it('round-trip every Satchel, Debt and Challenge with any collection', () => {
    for (const [i, sat] of SATCHELS.entries()) {
      const s: SharedRun = {
        seed: 'K7P2QXM', satchelId: sat.id, debt: (i % 8) + 1,
        challenge: i % 3 === 0 ? CHALLENGES[i % CHALLENGES.length].id : undefined,
        locked: shutBy((j) => (j + i) % 3 === 0),
      };
      const code = encodeShare(s);
      expect(code.startsWith('K7P2QXM-')).toBe(true);
      expect(decodeShare(code)).toEqual(s);
      expect(decodeShare(` ${code.toLowerCase()} `)).toEqual(s);
    }
  });

  it('are short: seed, dash, at most 10 more letters for today\'s unlockables', () => {
    expect(encodeShare({ seed: 'K7P2QXM', satchelId: 'plain', debt: 1, locked: [...LOCKABLE] })).toMatch(/^K7P2QXM-[A-Z2-9]{6}$/);
    expect(encodeShare({ seed: 'K7P2QXM', satchelId: 'plain', debt: 1, locked: [] }).length).toBeLessThanOrEqual(8 + 6 + Math.ceil(LOCKABLE.length / 5));
  });

  it('are not mistaken for plain seeds, practice seeds or typos', () => {
    expect(decodeShare('K7P2QXM')).toBeNull();
    expect(decodeShare('MY-SEED')).toBeNull();
    expect(decodeShare('MOON-PIE-DAY')).toBeNull();
    expect(decodeShare('@MOON-AAAAAA')).toBeNull();
    const code = encodeShare({ seed: 'K7P2QXM', satchelId: 'tide', debt: 3, locked: [] });
    // One changed letter anywhere after the seed fails the check.
    for (let i = 8; i < code.length; i++) {
      const c = code[i] === 'B' ? 'C' : 'B';
      expect(decodeShare(code.slice(0, i) + c + code.slice(i + 1))).toBeNull();
    }
    // So does a different seed with the same tail.
    expect(decodeShare(`K7P2QXN${code.slice(7)}`)).toBeNull();
  });

  it('read an unlockable added after the code was made as locked', () => {
    // A code from a build with fewer unlockables has a shorter mask; the newest ones are read as locked.
    const s = decodeShare(encodeShare({ seed: 'ABC', satchelId: 'plain', debt: 1, locked: [] }))!;
    expect(s.locked).toEqual([]);
    const short = encodeShare({ seed: 'ABC', satchelId: 'plain', debt: 1, locked: shutBy((i) => i >= 5) });
    expect(decodeShare(short)!.locked).toEqual(shutBy((i) => i >= 5));
  });

  it('keep Glim\'s kit together: one unlock, every kit item', () => {
    expect(LOCKABLE).toEqual(expect.arrayContaining([...KIT_ITEMS]));
    const open = decodeShare(encodeShare({ seed: 'ABC', satchelId: 'plain', debt: 1, locked: fresh.filter((id) => !(KIT_ITEMS as readonly string[]).includes(id)) }))!;
    for (const id of KIT_ITEMS) expect(open.locked).not.toContain(id);
    const shut = decodeShare(encodeShare({ seed: 'ABC', satchelId: 'plain', debt: 1, locked: [KIT_ITEMS[0]] }))!;
    expect([...shut.locked].sort()).toEqual([...KIT_ITEMS].sort());
  });

  it('carry a run\'s setup, and skip runs that cannot be replayed', () => {
    const r = newRun({ seedText: 'K7P2QXM', satchelId: 'tide', debt: 4, locked: shutBy((i) => i < 7) });
    expect(runShare(r)).toEqual({ seed: 'K7P2QXM', satchelId: 'tide', debt: 4, challenge: undefined, locked: shutBy((i) => i < 7) });
    expect(runShareCode({ ...r, practice: true })).toBeNull();
    expect(runShareCode({ ...r, tutorial: 'basics' })).toBeNull();
    expect(runShareCode({ ...r, seedText: '@MOON' })).toBeNull();
    // A Challenge's own banned items are part of run.locked but are put back by the Challenge itself, not the code.
    const ch = CHALLENGES.find((c) => c.noItems?.length)!;
    const cr = newRun({ seedText: 'K7P2QXM', challenge: ch.id, locked: [] });
    expect(runShare(cr)!.locked).toEqual([]);
    expect(decodeShare(runShareCode(cr)!)!.challenge).toBe(ch.id);
  });
});

describe('a shared run plays the same', () => {
  it('for a player with the same unlocks', () => {
    const code = encodeShare({ seed: 'K7P2QXM', satchelId: 'tide', debt: 3, locked: shutBy((i) => i < 9) });
    expect(dealt(code, shutBy((i) => i < 9))).toBe(dealt(code, shutBy((i) => i < 9)));
  });

  it('for a player with more unlocks than the sharer: the code keeps the extras out', () => {
    const sharer = fresh; // a new player shares...
    const code = encodeShare({ seed: 'QX7P2KM', satchelId: 'plain', debt: 1, locked: sharer });
    const veteran: string[] = []; // ...with someone who has unlocked everything
    const played = newRun({ seedText: 'QX7P2KM', satchelId: 'plain', debt: 1, locked: sharer }); // the run the sharer played
    expect(dealt(code, veteran)).toBe(JSON.stringify({ bag: played.bag, hand: played.hand, boss: played.bossId, shop: rollShop(played), rng: played.rng }));
    const fit = fitShare(decodeShare(code)!, own(veteran));
    expect(fit.extraLocked).toBe(0);
    expect(fit.setupOk).toBe(true);
  });

  it('as near as it can for a player with fewer unlocks, and says so', () => {
    const code = encodeShare({ seed: 'QX7P2KM', satchelId: 'plain', debt: 1, locked: [] });
    const fit = fitShare(decodeShare(code)!, own(fresh));
    expect(fit.extraLocked).toBe(LOCKABLE.length);
    // Nothing locked is ever opened by a code.
    for (const id of fresh) expect(fit.locked).toContain(id);
  });

  it('says what is missing when the Satchel, Debt or Challenges are locked', () => {
    const code = encodeShare({ seed: 'ABC', satchelId: 'tide', debt: 5, locked: [] });
    const fit = fitShare(decodeShare(code)!, own([], { satchelOpen: (id) => id === 'plain', maxDebt: 2 }));
    expect(fit.setupOk).toBe(false);
    expect(fit.missing).toEqual(['the Tide Satchel', 'Debt 5']);
    // A Challenge brings its own Satchel, so that Satchel need not be unlocked.
    const ch = CHALLENGES.find((c) => c.satchelId !== 'plain')!;
    const chFit = fitShare(decodeShare(encodeShare({ seed: 'ABC', satchelId: ch.satchelId, debt: 1, challenge: ch.id, locked: [] }))!, own([], { satchelOpen: (id) => id === 'plain' }));
    expect(chFit.setupOk).toBe(true);
    expect(fitShare(chFit.share, own([], { challengesOpen: false })).missing).toHaveLength(1);
  });
});

describe('Daily Moon seeds', () => {
  it('cannot be played ahead of time as a typed seed', () => {
    expect(isUpcomingDailySeed('DAILY-2026-12-11', '2026-12-11')).toBe(true);
    expect(isUpcomingDailySeed('daily-2026-12-12', '2026-12-11')).toBe(true);
    expect(isUpcomingDailySeed('DAILY-2026-12-10', '2026-12-11')).toBe(false);
    expect(isUpcomingDailySeed('K7P2QXM', '2026-12-11')).toBe(false);
  });
});
