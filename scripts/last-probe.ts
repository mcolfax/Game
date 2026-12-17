// Last Call by the balance bot: when a run would end, Glim offers one more Tally with the debt marked up (LAST_X times
// what the round was short by). At every offer the bot plays that one extra Tally on a copy of the run, so one pass says,
// for any markup, how often it would be won. A second pass takes every Last Call at the game's own markup to see what it
// does to whole runs. (Glim's chance of making the offer is forced to 1 here for the sample, so offered counts are
// per lost run, not per run.)
// Usage: npx tsx scripts/last-probe.ts [runs] [satchel] [debt,debt,...] [markup,markup,...] [passes: scan,take]
import { playRun } from './bot';
import * as W from '../src/game/wagers';

const N = Number(process.argv[2] ?? 200);
const satchel = process.argv[3] ?? 'plain';
const debts = (process.argv[4] ?? '1,3,6').split(',').map(Number);
const xs = (process.argv[5] ?? '1.5,2,3,4,5').split(',').map(Number);
const passes = (process.argv[6] ?? 'scan,take').split(',');
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(0)}%` : '-');
W.lastCallTuning.chance = 1;

console.log(`Last Call: game markup ${W.LAST_X}×, tithe +$${W.LAST_TITHE}`);
for (const debt of debts) {
  const seeds = Array.from({ length: N }, (_, i) => [`LC${debt}-${i}`, i + 1] as const);
  const base = seeds.map(([seed, bot]) => playRun(seed, satchel, debt, bot, undefined, undefined, false, { last: false }));
  const offers = base.flatMap((r) => r.lastOffers ?? []);
  console.log(`\n=== Debt ${debt}, ${satchel}, ${N} runs: ${offers.length} runs reached a Last Call ===`);
  if (passes.includes('scan') && offers.length) {
    const gaps = offers.map((o) => o.gap / o.target).sort((a, b) => a - b);
    console.log(`gap left as a share of the debt: median ${gaps[Math.floor(gaps.length / 2)].toFixed(2)}, quartiles ${gaps[Math.floor(gaps.length / 4)].toFixed(2)}–${gaps[Math.floor((3 * gaps.length) / 4)].toFixed(2)}`);
    console.log(`markup  ${['all', ...Array.from({ length: 8 }, (_, i) => `N${i + 1}`)].map((h) => h.padEnd(10)).join('')}`);
    for (const x of xs) {
      const cols = [offers, ...Array.from({ length: 8 }, (_, i) => offers.filter((o) => o.night === i + 1))].map((os) => {
        const w = os.filter((o) => o.got >= Math.ceil(o.gap * x)).length;
        return (os.length ? `${pct(w, os.length)} (${os.length})` : '-').padEnd(10);
      });
      console.log(`${(x + '×').padEnd(8)}${cols.join('')}`);
    }
  }
}
