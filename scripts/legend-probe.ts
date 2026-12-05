// Hunts one Legendary Spirit per run (BOT_HUNT) and compares runs that got it against runs that did not.
// Usage: npx tsx scripts/legend-probe.ts <spirit id> [runs] [satchel] [debt]   (JSON line on stdout)
import { playRun } from './bot';

const [id, runs = '120', satchel = 'plain', debt = '1'] = process.argv.slice(2);
process.env.BOT_HUNT = id;
let got = 0, gotWon = 0, gotHours = 0, miss = 0, missWon = 0, missHours = 0;
for (let i = 0; i < Number(runs); i++) {
  const r = playRun(`L${i}`, satchel, Number(debt), i + 1, undefined, undefined, 'legend');
  if (r.bought.includes('s:' + id)) { got++; gotWon += +r.won; gotHours += r.hoursCleared; }
  else { miss++; missWon += +r.won; missHours += r.hoursCleared; }
}
console.log(JSON.stringify({ id, runs: Number(runs), got, gotWin: gotWon / Math.max(1, got), gotHours: gotHours / Math.max(1, got), miss, missWin: missWon / Math.max(1, miss), missHours: missHours / Math.max(1, miss) }));
