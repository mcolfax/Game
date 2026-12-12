// How hard is a run where every wager must be taken (the On the Hook challenge)? The same seeds, played: with no Glim;
// taking every wager Glim offers (on about half the Nights); the same and flipping every Toss; with Glim every Night
// (Glim's Book) as well; and the On the Hook challenge itself, which should play like the row above it.
// Usage: npx tsx scripts/hook-probe.ts [runs] [setup,setup,...]
import { playRun, type RunRecord } from './bot';

const N = Number(process.argv[2] ?? 120);
const only = process.argv[3]?.split(',');
const setups: [string, (i: number) => RunRecord][] = [
  ['no Glim', (i) => playRun(`GP-${i}`, 'plain', 1, i + 1)],
  ['every wager', (i) => playRun(`GP-${i}`, 'plain', 1, i + 1, undefined, undefined, false, { every: true, log: true })],
  ['every + Toss', (i) => playRun(`GP-${i}`, 'plain', 1, i + 1, undefined, undefined, false, { every: true, toss: true, log: true })],
  ['every Night + Toss', (i) => playRun(`GP-${i}`, 'plain', 1, i + 1, undefined, undefined, false, { every: true, toss: true, log: true, give: ['glims_book'] })],
  ['On the Hook', (i) => playRun(`GP-${i}`, 'plain', 1, i + 1, 'on_the_hook', undefined, false, { log: true })],
];
for (const [name, play] of setups) {
  if (only && !only.includes(name)) continue;
  const recs = Array.from({ length: N }, (_, i) => play(i));
  const wins = recs.filter((r) => r.won).length;
  const rounds = recs.reduce((a, r) => a + r.hoursCleared, 0) / N;
  const bets = recs.flatMap((r) => r.bets ?? []);
  const won = bets.filter((b) => b.state === 'won').length;
  const tithe = recs.filter((r) => r.cause === 'tithe').length;
  const tosses = recs.reduce((a, r) => a + (r.tosses ?? 0), 0);
  console.log(`${name.padEnd(20)} win ${String(Math.round((100 * wins) / N)).padStart(3)}%  rounds ${rounds.toFixed(1)}/24  wagers ${(bets.length / N).toFixed(2)}/run (won ${bets.length ? Math.round((100 * won) / bets.length) : 0}%)  tosses ${(tosses / N).toFixed(2)}/run  tithe deaths ${tithe}`);
}
