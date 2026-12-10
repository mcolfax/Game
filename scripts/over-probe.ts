// Over the Line by the balance bot: how often a round's line is reached, Night by Night, and what the wager does to whole
// runs. Passes over the same seeds:
// - "scan": Over the Line posted in every Dusk and Midnight from Night 2 with a line out of reach, so the bot plays every
//   Tally of every round; each round's running score then says, for any line, whether it would have been reached and
//   how many Tallies (each $1 off the receipt) chasing it would have cost;
// - "off": Glim's offers off, the game as it was (and every Tally recorded, for the Hot Hand numbers);
// - "posted": Glim's offers as the seed posts them, the bot taking every Over the Line (and keeping going to the line)
//   and passing every other wager: what it does to a run.
// Offers never shift the deal, so the bot plays the same tiles in each pass until a wager changes what it has.
// Usage: npx tsx scripts/over-probe.ts [runs] [satchel] [debt,debt,...] [passes: scan,off,posted]
import { playRun, type RunRecord } from './bot';
import { OVER_NIGHT, OVER_X, WAGER_STAKE, ODDS_PAY } from '../src/game/wagers';

const N = Number(process.argv[2] ?? 150);
const satchel = process.argv[3] ?? 'plain';
const debts = (process.argv[4] ?? '1,3,6').split(',').map(Number);
const passes = (process.argv[5] ?? 'scan,off,posted').split(',');
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(0)}%` : '-');
const XS = [1.5, 2, 2.5, 3, 4];

type T = NonNullable<RunRecord['tallies']>[number];

for (const debt of debts) {
  console.log(`\n=== Debt ${debt}, ${satchel} satchel, ${N} runs ===`);
  const seeds = Array.from({ length: N }, (_, i) => [`OP${debt}-${i}`, i + 1] as const);

  if (passes.includes('scan')) {
    // Each round's Tallies, in order, from runs where every round posts Over the Line with a line out of reach.
    const rounds: Array<{ night: number; target: number; cum: number[] }> = [];
    for (const [seed, bot] of seeds) {
      const rec = playRun(seed, satchel, debt, bot, undefined, undefined, false, { over: true, overEvery: true, overX: 1000, tallies: true });
      let cur: { key: string; night: number; target: number; cum: number[] } | null = null;
      for (const t of rec.tallies ?? []) {
        const key = `${t.night}|${t.hour}`;
        if (!cur || cur.key !== key) { cur = { key, night: t.night, target: t.target, cum: [] }; rounds.push(cur); }
        cur.cum.push((cur.cum[cur.cum.length - 1] ?? 0) + t.total);
      }
    }
    console.log(`Line scan: reached (what taking it is worth on average, chasing to the end: $${ODDS_PAY.fair} a win, $${WAGER_STAKE} a loss, $1 a Tally spent chasing). Rounds the bot lost outright left out.`);
    console.log(`night  rounds  ${XS.map((x) => `${x}× the debt`.padEnd(16)).join('')}  middle score`);
    for (let n = 2; n <= 8; n++) {
      const rs = rounds.filter((r) => r.night === n && r.cum[r.cum.length - 1] >= r.target);
      if (!rs.length) continue;
      const cols = XS.map((x) => {
        let won = 0, chased = 0;
        for (const r of rs) {
          const paid = r.cum.findIndex((c) => c >= r.target);
          const at = r.cum.findIndex((c) => c >= x * r.target);
          if (at >= 0) won++;
          chased += (at >= 0 ? at : r.cum.length - 1) - paid;
        }
        const ev = (won * ODDS_PAY.fair - (rs.length - won) * WAGER_STAKE - chased) / rs.length;
        return `${pct(won, rs.length).padStart(4)} (${(ev >= 0 ? '+' : '') + ev.toFixed(1)})`.padEnd(16);
      });
      const ratios = rs.map((r) => r.cum[r.cum.length - 1] / r.target).sort((a, b) => a - b);
      console.log(`${String(n).padStart(5)}  ${String(rs.length).padStart(6)}  ${cols.join('')}  ${ratios[Math.floor(ratios.length / 2)].toFixed(2)}× the debt`);
    }
  }

  const off: RunRecord[] = passes.includes('off') || passes.includes('posted')
    ? seeds.map(([seed, bot]) => playRun(seed, satchel, debt, bot, undefined, undefined, false, { tallies: true })) : [];

  if (passes.includes('posted')) {
    const posted = seeds.map(([seed, bot]) => playRun(seed, satchel, debt, bot, undefined, undefined, false, { over: true }));
    const won = (rs: RunRecord[]) => rs.filter((r) => r.won).length;
    const night = (rs: RunRecord[]) => rs.reduce((a, r) => a + (r.won ? 8 : r.night), 0) / rs.length;
    const tithe = (rs: RunRecord[]) => rs.filter((r) => r.cause === 'tithe').length;
    const taken = posted.flatMap((r) => r.overs ?? []);
    const saved = posted.filter((r, i) => r.won && !off[i].won).length;
    const spoiled = posted.filter((r, i) => !r.won && off[i].won).length;
    console.log(`As posted (${OVER_X}× the debt, from Night ${OVER_NIGHT}), the bot taking every one and keeping going: wins ${pct(won(off), N)} → ${pct(won(posted), N)} ` +
      `(${saved} runs won that were lost, ${spoiled} lost that were won), average Night ${night(off).toFixed(2)} → ${night(posted).toFixed(2)}, lost to the tithe ` +
      `${pct(tithe(off), N)} → ${pct(tithe(posted), N)}; taken ${(taken.length / N).toFixed(2)} a run, won ${pct(taken.filter((o) => o.won).length, taken.length)}, ` +
      `${(taken.reduce((a, o) => a + o.chased, 0) / Math.max(1, taken.length)).toFixed(2)} Tallies spent chasing each`);
  }

  if (passes.includes('off')) {
    // Hot Hand: after a Tally of 6 or more lines that leaves the round unpaid with a Tally and tiles left, how often the
    // next Tally does it again, and how often other bets on it would land.
    const ts = off.flatMap((r) => r.tallies ?? []);
    const hot: Array<[T, T]> = [];
    for (let i = 0; i + 1 < ts.length; i++) {
      const a = ts[i], b = ts[i + 1];
      if (a.lines >= 6 && !a.paid && a.left > 0 && a.hand > 0 && b.night === a.night && b.hour === a.hour) hot.push([a, b]);
    }
    const by = (hs: Array<[T, T]>, f: (a: T, b: T) => boolean) => pct(hs.filter(([a, b]) => f(a, b)).length, hs.length);
    const eight = hot.filter(([a]) => a.lines === 8);
    console.log(`Hot Hand moments: ${hot.length} (${(hot.length / N).toFixed(2)} a run; Tallies of 6+ lines: ${pct(ts.filter((t) => t.lines >= 6).length, ts.length)} of all). Next Tally: ` +
      `6+ lines ${by(hot, (_a, b) => b.lines >= 6)}, as many lines or more ${by(hot, (a, b) => b.lines >= a.lines)}, all 8 lines ${by(hot, (_a, b) => b.lines >= 8)} ` +
      `(after an 8: ${by(eight, (_a, b) => b.lines >= 8)} of ${eight.length}), beats its score ${by(hot, (a, b) => b.total > a.total)}, 1.5× its score ${by(hot, (a, b) => b.total >= 1.5 * a.total)}, ` +
      `pays the rest of the round ${by(hot, (a, b) => b.paid)}`);
    for (let n = 2; n <= 8; n += 2) {
      const hs = hot.filter(([a]) => a.night === n || a.night === n + 1);
      if (hs.length) console.log(`  Nights ${n}-${Math.min(8, n + 1)}: ${hs.length} moments; again 6+ lines ${by(hs, (_a, b) => b.lines >= 6)}, all 8 ${by(hs, (_a, b) => b.lines >= 8)}, beats its score ${by(hs, (a, b) => b.total > a.total)}`);
    }
  }
}
