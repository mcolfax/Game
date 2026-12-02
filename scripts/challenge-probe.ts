// Quick win-rate check for challenge runs against a plain Debt 1 run, using the shopping bot.
// Usage: npx tsx scripts/challenge-probe.ts [runs]
import { playRun } from './bot';
import { CHALLENGES } from '../src/game/challenges';

const runs = Number(process.argv[2] ?? 60);
const rows: [string, string | undefined][] = [['Plain, Debt 1', undefined], ...CHALLENGES.map((c) => [c.name, c.id] as [string, string])];
for (const [name, id] of rows) {
  const recs = Array.from({ length: runs }, (_, i) => playRun(`CP${id ?? 'plain'}-${i}`, 'plain', 1, i + 1, id));
  const wins = recs.filter((r) => r.won).length;
  const avgHours = recs.reduce((a, r) => a + r.hoursCleared, 0) / runs;
  console.log(`${name.padEnd(16)} win ${String(Math.round((100 * wins) / runs)).padStart(3)}%  avg rounds cleared ${avgHours.toFixed(1)} / 24`);
}
