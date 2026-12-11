import { describe, it, expect } from 'vitest';
import { newRun, rollShop, computeReward, reroll } from '../src/game/run';
import { defaultProfile, recordRunEnd, noteProgress } from '../src/game/profile';
import { UNLOCKS, isUnlocked, lockedContent, unlockName } from '../src/game/unlocks';
import { SATCHEL_BY_ID } from '../src/game/satchels';
import { SPIRIT_BY_ID } from '../src/game/spirits';
import { TRINKET_BY_ID } from '../src/game/trinkets';

const win = (p: ReturnType<typeof defaultProfile>, satchelId: string, debt = 1) => {
  const run = newRun({ seedText: 'W', satchelId, debt });
  run.night = 8;
  run.phase = 'victory';
  return recordRunEnd(p, run);
};

describe('unlocks', () => {
  it('every entry points at real content', () => {
    for (const u of UNLOCKS) {
      if (u.kind === 'kit') continue; // Glim's kit holds several items (tests/kit.test.ts)
      const table = u.kind === 'satchel' ? SATCHEL_BY_ID : u.kind === 'spirit' ? SPIRIT_BY_ID : TRINKET_BY_ID;
      expect(table[u.id], `${u.kind}:${u.id}`).toBeDefined();
      expect(unlockName(u)).toBeTruthy();
    }
  });

  it('a fresh profile starts with only the plain satchel and leaves locked content out of the market', () => {
    const p = defaultProfile();
    expect(isUnlocked(p, 'satchel', 'plain')).toBe(true);
    expect(isUnlocked(p, 'satchel', 'tide')).toBe(false);
    const locked = lockedContent(p);
    expect(locked).toContain('kirin');
    const run = newRun({ seedText: 'L', locked });
    for (let i = 0; i < 60; i++) {
      run.night = 5;
      for (const it of rollShop(run)) {
        if (it.kind === 'spirit') expect(locked).not.toContain(it.tile!.spirit!.id);
        if (it.kind === 'trinket') expect(locked).not.toContain(it.trinketId);
      }
    }
  });

  it('winning with a satchel unlocks the next satchel, and records a debt sticker', () => {
    const p = defaultProfile();
    const got = win(p, 'plain', 2);
    const names = got.map((u) => u.name);
    expect(names).toContain("Scribe's Case");
    expect(names).toContain("Ascetic's Bowl");
    expect(names).toContain('Thunder Kirin');
    expect(names).toContain('Eclipse Satchel');
    expect(got.some((u) => u.kind === 'debt')).toBe(true);
    expect(p.satchelWins.plain).toBe(2);
    expect(isUnlocked(p, 'satchel', 'festival')).toBe(false);
    // Unlocks are permanent and only announced once.
    expect(win(p, 'plain').map((u) => u.name)).not.toContain("Scribe's Case");
  });

  it('three different satchel wins unlock Lady of Lanterns', () => {
    const p = defaultProfile();
    win(p, 'plain');
    win(p, 'tide');
    expect(isUnlocked(p, 'spirit', 'lady_lanterns')).toBe(false);
    win(p, 'merchant');
    expect(isUnlocked(p, 'spirit', 'lady_lanterns')).toBe(true);
    expect(isUnlocked(p, 'satchel', 'pearl')).toBe(true);
    expect(isUnlocked(p, 'satchel', 'pawn')).toBe(true);
  });

  it('mid-run milestones unlock immediately', () => {
    const p = defaultProfile();
    const run = newRun({ seedText: 'M' });
    run.gold = 45;
    expect(noteProgress(p, run).map((u) => u.id)).toContain('debt_collector');
    expect(noteProgress(p, run)).toHaveLength(0);
  });

  it('new satchels apply their rules', () => {
    const scribe = newRun({ seedText: 'A', satchelId: 'scribe' });
    expect(scribe.bag.every((t) => t.enh === 'inked')).toBe(true);
    const fest = newRun({ seedText: 'A', satchelId: 'festival' });
    expect(rollShop(fest).filter((i) => i.kind === 'spirit')).toHaveLength(3);
    const pawn = newRun({ seedText: 'A', satchelId: 'pawn' });
    pawn.gold = 60;
    expect(computeReward(pawn).lines.find((l) => l.label.startsWith('Interest'))!.amount).toBe(10);
    const fool = newRun({ seedText: 'A', satchelId: 'fool' });
    fool.phase = 'shop';
    fool.gold = 10;
    fool.shop = rollShop(fool);
    fool.rerollCost = 1;
    reroll(fool);
    reroll(fool);
    expect(fool.gold).toBe(8);
    const box = newRun({ seedText: 'A', satchelId: 'collector' });
    expect(box.bag.filter((t) => t.spirit).map((t) => SPIRIT_BY_ID[t.spirit!.id].rarity)).toEqual(['rare']);
  });
});
