// What a run's betting comes to, for sizing items that care about wagers. Three passes over the same seeds:
// - "off": Glim's offers off, the game as it is;
// - "pass": offers as the seed posts them, the bot passing every one (the wager log only);
// - "every": the bot takes every wager Glim offers, Second Wind included, and always keeps going to Over the Line's line.
// For each: run wins, the Night reached, wagers posted, offered, won and lost a run, what they paid and cost, and each
// kind's record. Offers never shift the deal, so the bot plays the same tiles in each pass until a wager changes what it
// has.
// Usage: npx tsx scripts/bet-probe.ts [runs] [satchel] [debt,debt,...] [passes: off,pass,every]
import { playRun, type RunRecord } from './bot';
import { WAGERS } from '../src/game/wagers';

const N = Number(process.argv[2] ?? 150);
const satchel = process.argv[3] ?? 'plain';
const debts = (process.argv[4] ?? '1,3,6').split(',').map(Number);
const passes = (process.argv[5] ?? 'off,pass,every').split(',');
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(0)}%` : '-');
const per = (n: number, d: number) => (d ? (n / d).toFixed(2) : '-');

for (const debt of debts) {
  console.log(`\n=== Debt ${debt}, ${satchel} satchel, ${N} runs ===`);
  const pass = (bets: Parameters<typeof playRun>[7]) =>
    Array.from({ length: N }, (_, i) => playRun(`BP${debt}-${i}`, satchel, debt, i + 1, undefined, undefined, false, bets));
  const night = (rs: RunRecord[]) => rs.reduce((a, r) => a + (r.won ? 8 : r.night), 0) / rs.length;
  const line = (name: string, rs: RunRecord[]) => {
    const won = rs.filter((r) => r.won).length, tithe = rs.filter((r) => r.cause === 'tithe').length;
    const gold = rs.flatMap((r) => r.gold);
    console.log(`${name.padEnd(6)} wins ${pct(won, N).padStart(4)}, average Night ${night(rs).toFixed(2)}, lost to the tithe ${pct(tithe, N).padStart(4)}, ` +
      `gold at a shop ${gold.length ? (gold.reduce((a, g) => a + g, 0) / gold.length).toFixed(1) : '-'}`);
  };
  const off = passes.includes('off') ? pass(false) : null;
  if (off) line('off', off);
  for (const mode of ['pass', 'every'] as const) {
    if (!passes.includes(mode)) continue;
    const rs = pass(mode === 'every' ? { every: true, log: true } : { log: true });
    line(mode, rs);
    const bets = rs.flatMap((r) => r.bets ?? []);
    const offered = bets.filter((b) => b.state !== 'waiting');
    const won = bets.filter((b) => b.state === 'won'), lost = bets.filter((b) => b.state === 'lost');
    const nights = rs.reduce((a, r) => a + (r.won ? 7 : Math.max(0, r.night - 1)), 0); // Nights 2+ reached
    console.log(`       a run: ${per(bets.length, N)} posted, ${per(offered.length, N)} offered, ${per(won.length, N)} won, ${per(lost.length, N)} lost; ` +
      `paid $${per(won.reduce((a, b) => a + b.pay, 0), N)}, cost $${per(lost.reduce((a, b) => a + b.stake, 0), N)}; ` +
      `${per(offered.length, nights)} offered and ${per(won.length, nights)} won a Night from Night 2`);
    if (mode !== 'every') continue;
    for (const w of WAGERS) {
      const k = bets.filter((b) => b.id === w.id), ko = k.filter((b) => b.state !== 'waiting'), kw = k.filter((b) => b.state === 'won');
      console.log(`       ${w.name.padEnd(14)} posted ${per(k.length, N)}, offered ${pct(ko.length, k.length).padStart(4)}, won ${pct(kw.length, ko.length).padStart(4)}` +
        ` (${kw.length}/${ko.length})`);
    }
    const byNight: string[] = [];
    for (let n = 2; n <= 8; n++) {
      const nb = bets.filter((b) => b.night === n), no = nb.filter((b) => b.state !== 'waiting');
      byNight.push(`N${n} ${no.length} offered, ${pct(nb.filter((b) => b.state === 'won').length, no.length)} won`);
    }
    console.log(`       by Night: ${byNight.join('; ')}`);
    // Wins a run, as a spread: how many runs see 0, 1, 2, ... wagers won.
    const spread = new Map<number, number>();
    for (const r of rs) { const k = (r.bets ?? []).filter((b) => b.state === 'won').length; spread.set(k, (spread.get(k) ?? 0) + 1); }
    console.log(`       wagers won in a run: ${[...spread].sort((a, b) => a[0] - b[0]).map(([k, c]) => `${k}: ${pct(c, N)}`).join(', ')}`);
    // In won runs only, the wins (a build's ceiling).
    const wr = rs.filter((r) => r.won);
    if (wr.length) console.log(`       in won runs: ${per(wr.reduce((a, r) => a + (r.bets ?? []).filter((b) => b.state === 'won').length, 0), wr.length)} won, ` +
      `${per(wr.reduce((a, r) => a + (r.bets ?? []).filter((b) => b.state === 'lost').length, 0), wr.length)} lost`);
  }
}
