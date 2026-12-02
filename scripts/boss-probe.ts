// Measures how much each Collector's rule cuts the bot's Tally score (before its targetMult),
// so Collector debts can be set to equal difficulty.
// Usage: npx tsx scripts/boss-probe.ts [id,id,...]  (no ids: every Collector)
import { newRun, startHour } from '../src/game/run';
import { BOSSES } from '../src/game/bosses';
import { playTally } from './bot';

const N = 300;
function avgFor(bossId: string | null): number {
  let sum = 0;
  for (let i = 0; i < N; i++) {
    const run = newRun({ seedText: `P${i}` });
    if (bossId) { run.bossId = bossId; run.hour = 2; } else run.hour = 0;
    startHour(run);
    run.target = 1e15;
    let best = 0;
    // Three tallies, like a real hour; the bot needs the hour total.
    for (let k = 0; k < run.talliesLeft + 2 && run.phase === 'play' && run.talliesLeft > 0; k++) best += playTally(run).total;
    sum += best;
  }
  return sum / N;
}
const base = avgFor(null);
console.log(`no collector: ${base.toFixed(0)} per hour`);
const only = process.argv[2]?.split(',');
for (const b of BOSSES.filter((x) => !only || only.includes(x.id))) {
  const v = avgFor(b.id);
  console.log(`${b.name.padEnd(20)} ${(v / base).toFixed(2)}× of normal   (current targetMult ${b.targetMult ?? 1})`);
}
