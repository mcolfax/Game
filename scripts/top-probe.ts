// Top That by the balance bot: after a big Tally that leaves the round unpaid, with a Tally and tiles left, how often the
// next Tally beats its score. Two passes over the same seeds:
// - "scan": Glim's offers off, the game as it is. "Big" is the Tally's own score as a share of the round's debt; Glim
//   offers it once a round, on the first Tally big enough, so only that one counts;
// - "posted": Glim's offers as the seed posts them, the bot taking every Top That and passing every other wager: what
//   it does to a run.
// Offers never shift the deal, so the bot plays the same tiles in each pass until a wager changes what it has.
// Usage: npx tsx scripts/top-probe.ts [runs] [satchel] [debt,debt,...] [shares: 0.3,0.4,...] [passes: scan,posted]
import { playRun, type RunRecord } from './bot';
import { ODDS_PAY, TOP_NIGHT, TOP_X, WAGER_STAKE } from '../src/game/wagers';

const N = Number(process.argv[2] ?? 150);
const satchel = process.argv[3] ?? 'plain';
const debts = (process.argv[4] ?? '1,3,6').split(',').map(Number);
const shares = (process.argv[5] ?? '0,0.25,0.33,0.4,0.5,0.6').split(',').map(Number);
const passes = (process.argv[6] ?? 'scan,posted').split(',');
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(0)}%` : '-');

type T = NonNullable<RunRecord['tallies']>[number];

for (const debt of debts) {
  console.log(`\n=== Debt ${debt}, ${satchel} satchel, ${N} runs ===`);
  const runs = Array.from({ length: N }, (_, i) => playRun(`OP${debt}-${i}`, satchel, debt, i + 1, undefined, undefined, false, { tallies: true }));

  if (passes.includes('scan')) {
    // Each round's Tallies, in order.
    const rounds: T[][] = [];
    for (const r of runs) {
      let cur: T[] = [];
      for (const t of r.tallies ?? []) {
        if (cur.length && (cur[0].night !== t.night || cur[0].hour !== t.hour)) { rounds.push(cur); cur = []; }
        cur.push(t);
      }
      if (cur.length) rounds.push(cur);
    }
    // For rounds `rs` and a share of the debt: the rounds with a Tally that big (the offer), and how often the next beats it.
    const col = (rs: T[][], s: number) => {
      let offers = 0, beat = 0;
      for (const r of rs) {
        const i = r.findIndex((a, k) => k + 1 < r.length && !a.paid && a.left > 0 && a.hand > 0 && a.total >= s * a.target);
        if (i < 0) continue;
        offers++;
        if (r[i + 1].total > r[i].total) beat++;
      }
      return `${pct(offers, rs.length).padStart(4)} offered, ${pct(beat, offers).padStart(4)}`.padEnd(20);
    };
    console.log('Per Night: for each share of the debt, the rounds with a Tally that big (the offer), and how often the next Tally beats it.');
    console.log(`night  rounds  ${shares.map((s) => `${Math.round(s * 100)}%+ of debt`.padEnd(20)).join('')}`);
    for (let n = 2; n <= 8; n++) {
      const rs = rounds.filter((r) => r[0].night === n);
      if (rs.length) console.log(`${String(n).padStart(5)}  ${String(rs.length).padStart(6)}  ${shares.map((s) => col(rs, s)).join('')}`);
    }
    for (const [lo, hi] of [[4, 8], [5, 8], [6, 8]] as const) {
      const rs = rounds.filter((r) => r[0].night >= lo && r[0].night <= hi);
      console.log(`${`${lo}-${hi}`.padStart(5)}  ${String(rs.length).padStart(6)}  ${shares.map((s) => col(rs, s)).join('')}`);
    }
  }

  if (passes.includes('posted')) {
    const posted = Array.from({ length: N }, (_, i) => playRun(`OP${debt}-${i}`, satchel, debt, i + 1, undefined, undefined, false, { top: true }));
    const won = (rs: RunRecord[]) => rs.filter((r) => r.won).length;
    const night = (rs: RunRecord[]) => rs.reduce((a, r) => a + (r.won ? 8 : r.night), 0) / rs.length;
    const tithe = (rs: RunRecord[]) => rs.filter((r) => r.cause === 'tithe').length;
    const taken = posted.flatMap((r) => r.tops ?? []);
    const w = taken.filter((t) => t.won).length;
    const ev = taken.length ? (w * ODDS_PAY.fair - (taken.length - w) * WAGER_STAKE) / taken.length : 0;
    console.log(`As posted (a Tally of ${TOP_X * 100}% of the debt or more, from Night ${TOP_NIGHT}), the bot taking every one: wins ${pct(won(runs), N)} → ${pct(won(posted), N)}, ` +
      `average Night ${night(runs).toFixed(2)} → ${night(posted).toFixed(2)}, lost to the tithe ${pct(tithe(runs), N)} → ${pct(tithe(posted), N)}; ` +
      `taken ${(taken.length / N).toFixed(2)} a run, won ${pct(w, taken.length)} (${ev >= 0 ? '+' : ''}$${ev.toFixed(2)} a take)`);
    for (let n = TOP_NIGHT; n <= 8; n++) {
      const ts = taken.filter((t) => t.night === n);
      if (ts.length) console.log(`  Night ${n}: ${ts.length} taken, won ${pct(ts.filter((t) => t.won).length, ts.length)}`);
    }
  }
}
