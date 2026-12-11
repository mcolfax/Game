// What Second Wind does to a run at its worst: the same seeds played twice by the balance bot, once with Glim's offers
// off and once with them on, taking every Second Wind and passing every other wager. Offers never shift the deal, so
// the difference is Second Wind's alone.
// Usage: npx tsx scripts/wind-probe.ts [runs] [satchel] [debt,debt,...]
import { playRun, type RunRecord } from './bot';

const N = Number(process.argv[2] ?? 200);
const satchel = process.argv[3] ?? 'plain';
const debts = (process.argv[4] ?? '1,3,6').split(',').map(Number);

const pct = (n: number, d: number) => `${((100 * n) / Math.max(1, d)).toFixed(1)}%`;
console.log(`${N} runs a row, ${satchel} satchel. "saved": lost without it, won with it.`);
console.log('debt  won (off → wind)      avg night        cause tithe (off → wind)   winds a run  saved  lost a won run');
for (const debt of debts) {
  const off: RunRecord[] = [], on: RunRecord[] = [];
  for (let i = 0; i < N; i++) {
    off.push(playRun(`WP${debt}-${i}`, satchel, debt, i + 1));
    on.push(playRun(`WP${debt}-${i}`, satchel, debt, i + 1, undefined, undefined, false, true));
  }
  const won = (rs: RunRecord[]) => rs.filter((r) => r.won).length;
  const night = (rs: RunRecord[]) => rs.reduce((a, r) => a + (r.won ? 8 : r.night), 0) / rs.length;
  const tithe = (rs: RunRecord[]) => rs.filter((r) => r.cause === 'tithe').length;
  const winds = on.reduce((a, r) => a + (r.winds ?? 0), 0) / N;
  const saved = on.filter((r, i) => r.won && !off[i].won).length;
  const spoiled = on.filter((r, i) => !r.won && off[i].won).length;
  console.log(`${String(debt).padEnd(5)} ${pct(won(off), N).padStart(6)} → ${pct(won(on), N).padEnd(10)}  ${night(off).toFixed(2)} → ${night(on).toFixed(2).padEnd(7)}  ${pct(tithe(off), N).padStart(6)} → ${pct(tithe(on), N).padEnd(14)}  ${winds.toFixed(2).padStart(6)}       ${String(saved).padStart(4)}   ${String(spoiled).padStart(4)}`);
}
