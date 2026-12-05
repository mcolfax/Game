// Compares runs with a given Spirit against a control. Default: every run starts owning it (BOT_GIVE); PROBE_MODE=hunt instead hunts it in the shop.
// Control: run again with an unused id (e.g. none) to get the baseline.
// Usage: npx tsx scripts/legend-probe.ts <spirit id> [runs] [satchel] [debt]   (JSON line on stdout)
import { playRun } from './bot';

const [id, runs = '120', satchel = 'plain', debt = '1'] = process.argv.slice(2);
// 'give' mode (default) starts every run with the Spirit; 'hunt' only hunts it in the shop.
const mode = process.env.PROBE_MODE ?? 'give';
if (mode === 'hunt') process.env.BOT_HUNT = id; else if (id !== 'none') process.env.BOT_GIVE = id;
let got = 0, gotWon = 0, gotHours = 0, miss = 0, missWon = 0, missHours = 0;
for (let i = 0; i < Number(runs); i++) {
  const r = playRun(`L${i}`, satchel, Number(debt), i + 1, undefined, undefined, mode === 'hunt' ? 'legend' : 'standard');
  if (mode === 'give' || r.bought.includes('s:' + id)) { got++; gotWon += +r.won; gotHours += r.hoursCleared; }
  else { miss++; missWon += +r.won; missHours += r.hoursCleared; }
}
console.log(JSON.stringify({ id, runs: Number(runs), got, gotWin: gotWon / Math.max(1, got), gotHours: gotHours / Math.max(1, got), miss, missWin: missWon / Math.max(1, miss), missHours: missHours / Math.max(1, miss) }));
