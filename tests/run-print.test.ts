import { describe, expect, it, vi } from 'vitest';
import type { Band, HourLog, RunState } from '../src/game/types';
import { weave } from '../src/ui/cloth';

vi.hoisted(() => {
  // The modules behind the card touch the page as they load; the words need none of it.
  vi.stubGlobal('addEventListener', () => {});
  vi.stubGlobal('window', { addEventListener() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }));
  vi.stubGlobal('document', { addEventListener() {}, documentElement: { dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, style: {} }, querySelector: () => null });
  const mem = new Map<string, string>();
  globalThis.localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) } as Storage;
});
import { debtWoven, newRun } from '../src/game/run';
import { CHALLENGES } from '../src/game/challenges';
import { STRIP, printName, printWords } from '../src/ui/run-print';

const hour = (i: number, over: Partial<HourLog> = {}): HourLog => ({ night: 1 + Math.floor(i / 3), hour: i % 3, target: 10, score: 1000, tallies: [1000], paid: true, ...over });
function won(over: Partial<RunState> = {}, hours = 24): RunState {
  const r = newRun({ seedText: '7E4JE7M', satchelId: 'plain', debt: 3 });
  r.phase = 'victory';
  r.stats.hours = Array.from({ length: hours }, (_, i) => hour(i));
  return Object.assign(r, over);
}

describe('the print of a won run', () => {
  it('says what the run did', () => {
    expect(printWords(won())).toEqual({ title: ['Dawn,', 'Debt-Free'], facts: ['Eight nights paid', '24,000 woven', 'Plain Satchel, Debt 3', 'Seed 7E4JE7M'] });
  });
  it('counts only the rounds that were paid', () => {
    const r = won();
    r.stats.hours[3] = hour(3, { paid: false, skipped: true, score: 999 });
    expect(debtWoven(r)).toBe(23000);
  });
  it('names the Daily, the Endless Week and the Challenge', () => {
    const last = (r: RunState) => printWords(r).facts.at(-1);
    expect(last(won({ daily: '2026-12-23' }))).toMatch(/^Daily Moon, .*23/);
    expect(last(won({ weekly: '2026-12-21' }))).toMatch(/^Endless Week, .*21.*27/);
    expect(printWords(won({ challenge: CHALLENGES[0].id })).facts).toContain(`Challenge: ${CHALLENGES[0].name}`);
  });
  it('closes the ledger after the Reckoning, with its three rounds counted', () => {
    const { title, facts } = printWords(won({ reckoning: true }, 27));
    expect(title.join(' ')).toBe('Nothing Left Owed');
    expect(facts).toContain('The Reckoning paid');
    expect(facts).toContain('27,000 woven');
  });
  it('makes a safe file name from any seed', () => {
    expect(printName(won())).toBe('debt-to-the-moon-paid-7e4je7m.png');
    expect(printName(won({ seedText: '../My  Seed!/' }))).toBe('debt-to-the-moon-paid-my-seed.png');
    expect(printName(won({ seedText: '月' }))).toBe('debt-to-the-moon-paid-run.png');
    expect(printName(won({ daily: '2026-12-23' }))).toBe('debt-to-the-moon-paid-daily-2026-12-23.png');
  });
  it('hangs a strip of the cloth with both woven edges and whole diamonds', () => {
    const boss: Band = { n: 1, h: 2, c: 'tide', s: 'coin' };
    const c = weave([boss], { end: 'hem' });
    expect(STRIP).toHaveLength(25);
    const row = STRIP.map((x) => c.rows[5][x]); // the diamonds' widest row; every colour has a darker twin (the weave's checker)
    const gold = row.map((px) => (px === '#e8b04a' || px === '#cc9b41' ? '#' : '.')).join('');
    expect(gold).toBe('.#########...#########...'.replace(/^\./, '..').slice(0, 25));
    expect([...row.slice(0, 2), ...row.slice(-2)].every((px) => px === '#241c49' || px === '#201940')).toBe(true);
  });
});
