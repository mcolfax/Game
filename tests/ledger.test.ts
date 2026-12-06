import { describe, it, expect } from 'vitest';
import { newRun } from '../src/game/run';
import { defaultProfile, recordRunEnd } from '../src/game/profile';
import { INTEREST_NEEDED, STAMPS_NEEDED, ledgerStatus, migrateLedger } from '../src/game/ledger';

const win = (p: ReturnType<typeof defaultProfile>, satchelId: string, extra: Record<string, unknown> = {}) => {
  const run = Object.assign(newRun({ seedText: 'L', satchelId, debt: 1 }), extra);
  run.night = 8;
  run.phase = 'victory';
  recordRunEnd(p, run);
};

describe("the Moon's ledger", () => {
  it('adds 1 interest per win, plus 1 for the first win with a Satchel', () => {
    const p = defaultProfile();
    win(p, 'plain');
    expect(p.interest).toBe(2);
    win(p, 'plain');
    expect(p.interest).toBe(3);
    win(p, 'lantern');
    expect(p.interest).toBe(5);
    expect(p.stamps).toEqual(['plain', 'lantern']);
  });

  it('ignores losses, dailies, challenges and endless extensions', () => {
    const p = defaultProfile();
    const lost = newRun({ seedText: 'L', satchelId: 'plain', debt: 1 });
    lost.phase = 'gameover';
    recordRunEnd(p, lost);
    win(p, 'plain', { daily: '2026-12-05' });
    win(p, 'plain', { challenge: 'x' });
    expect(p.interest).toBe(0);
    expect(p.stamps).toEqual([]);
  });

  it('needs both the interest and the stamps', () => {
    const p = defaultProfile();
    for (let i = 0; i < INTEREST_NEEDED; i++) win(p, 'plain');
    expect(p.interest).toBeGreaterThanOrEqual(INTEREST_NEEDED);
    expect(ledgerStatus(p).due).toBe(false); // one Satchel only
    win(p, 'lantern');
    win(p, 'tide');
    expect(p.stamps.length).toBe(STAMPS_NEEDED);
    expect(ledgerStatus(p).due).toBe(true);
    p.reckoningWon = true;
    expect(ledgerStatus(p).due).toBe(false);
  });

  it('is reachable in 9 wins across 3 Satchels', () => {
    const p = defaultProfile();
    for (const s of ['plain', 'lantern', 'tide']) win(p, s);
    for (let i = 0; i < 6; i++) win(p, 'plain');
    expect(ledgerStatus(p).due).toBe(true);
  });

  it('migrates older profiles from their wins and satchel wins', () => {
    const p = defaultProfile();
    delete (p as Partial<typeof p>).interest;
    p.wins = 4;
    p.satchelWins = { plain: 1, tide: 2 };
    migrateLedger(p);
    expect(p.interest).toBe(6);
    expect(p.stamps).toEqual(['plain', 'tide']);
  });
});
