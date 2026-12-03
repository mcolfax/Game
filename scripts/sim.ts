// Balance simulator: plays hours with a greedy bot and reports score distributions
// per night so targets can be tuned. Run: npm run sim
import { newRun, place, landingCell, applyTally, openCells, targetFor, NIGHTS, startHour } from '../src/game/run';
import { scoreTally, previewLines } from '../src/game/scoring';
import { patternValue } from '../src/game/patterns';
import type { RunState } from '../src/game/types';

function quickValue(run: RunState): number {
  let chips = 0, mult = 0;
  for (const p of previewLines(run)) {
    if (!p.pattern || p.disabled) continue;
    const v = patternValue(p.pattern, run.levels[p.pattern]);
    chips += v.chips + 15; mult += v.mult;
  }
  return chips * mult;
}

function greedyMove(run: RunState): [number, number] {
  let best: [number, number] = [0, openCells(run)[0]], bestV = -1;
  for (let h = 0; h < run.hand.length; h++) for (const c of openCells(run)) {
    run.grid[c] = run.hand[h];
    // reward partial lines: count same-suit / near-rank adjacency
    const v = quickValue(run) + Math.random();
    run.grid[c] = null;
    if (v > bestV) { bestV = v; best = [h, c]; }
  }
  return best;
}

function playTally(run: RunState, greedy: boolean): number {
  while (openCells(run).length) {
    const [h, c] = greedy ? greedyMove(run) : [0, openCells(run)[0]];
    place(run, h, landingCell(run, c));
  }
  const res = scoreTally(run);
  run.talliesLeft = 99; run.score = -1e15; // keep phase in play
  applyTally(run, res);
  return res.total;
}

for (const greedy of [false, true]) {
  console.log(greedy ? '\nGREEDY (no trinkets, base levels)' : '\nRANDOM (no trinkets, base levels)');
  const run = newRun('SIM');
  const totals: number[] = [];
  for (let i = 0; i < 400; i++) { if (i % 3 === 0) startHour(run); totals.push(playTally(run, greedy)); }
  totals.sort((a, b) => a - b);
  const q = (p: number) => totals[Math.floor(p * (totals.length - 1))];
  console.log(`per tally  p10=${q(0.1)} p50=${q(0.5)} p90=${q(0.9)}  (3 tallies ≈ ${q(0.5) * 3})`);
}
console.log('\nTargets:');
const probe = newRun('PROBE');
for (let n = 1; n <= NIGHTS; n++) console.log(`night ${n}: ${[0, 1, 2].map((h) => targetFor(probe, n, h)).join(' / ')}`);
