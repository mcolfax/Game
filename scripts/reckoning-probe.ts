// How the Reckoning plays for the shopping bot: of the runs that win the eight nights, how many go on to pay
// each of the Moon's three rounds. Usage: npx tsx scripts/reckoning-probe.ts [runs] [debt] [satchel]
import { playRun } from './bot';

const N = Number(process.argv[2] ?? 150);
const debt = Number(process.argv[3] ?? 1);
const satchel = process.argv[4] ?? 'plain';
let wins = 0;
const reached = [0, 0, 0, 0];
const ratios: number[][] = [[], [], []];
for (let i = 0; i < N; i++) {
  const r = playRun(`R${satchel}${debt}-${i}`, satchel, debt, i + 1, undefined, undefined, true);
  if (!r.won || !r.reck) continue;
  wins++;
  for (let k = 0; k <= r.reck.paid; k++) reached[k]++;
  for (let h = 0; h < 3; h++) if (r.reck.ratio[h] !== undefined) ratios[h].push(r.reck.ratio[h]);
}
const pct = (n: number, d: number) => `${(100 * n / Math.max(1, d)).toFixed(0)}%`;
const med = (a: number[]) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)].toFixed(2) : '-');
console.log(`${satchel} Debt ${debt}: ${wins} of ${N} runs won the eight nights`);
const names = ['The Principal', 'The Interest', 'The Penalty'];
for (let h = 0; h < 3; h++) console.log(`${names[h].padEnd(14)} reached ${String(reached[h]).padStart(3)}  paid ${pct(reached[h + 1], reached[h]).padStart(4)} of those   median score/debt ${med(ratios[h])}`);
console.log(`Moon beaten: ${pct(reached[3], wins)} of winning runs`);
