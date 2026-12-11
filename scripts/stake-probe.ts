// Sizing a "stake" wager (an item on the line: Spirit's Due, Trade Up): how often a round can be cleared within a few
// Tallies, Night by Night, so the bet can be set where a win is likely but not certain. Plays the same seeds with
// Glim's offers off and records every Tally of a Dusk or Midnight from Night 2; also what the bot holds when each
// Night starts, the items such a wager could stake (a Spirit Tile below level 3, a common or uncommon trinket).
// Usage: npx tsx scripts/stake-probe.ts [runs] [debts] [from Night]
import { playRun } from './bot';

const N = Number(process.argv[2] ?? 200);
const debts = (process.argv[3] ?? '1,3').split(',').map(Number);
const FROM = Number(process.argv[4] ?? 3);
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(0)}%` : '-');

for (const debt of debts) {
  const rs = Array.from({ length: N }, (_, i) => playRun(`BP${debt}-${i}`, 'plain', debt, i + 1, undefined, undefined, false, { tallies: true }));
  // Rounds by Night: the Tally that paid it (1-based), or 0 if it was never paid.
  const byNight = new Map<number, number[]>();
  const staked: Array<{ paidAt: number; scored: boolean; inPaying: boolean }> = [];
  const eligible = [0];
  for (const r of rs) {
    const rounds = new Map<string, { night: number; paidAt: number; n: number; stake?: number; scored: boolean; inPaying: boolean }>();
    for (const t of r.tallies ?? []) {
      const k = `${t.night}|${t.hour}`;
      // The Spirit staked: one of those below level 3 in the bag when the round starts, picked by the round.
      const x = rounds.get(k) ?? { night: t.night, paidAt: 0, n: 0, stake: t.own?.length ? t.own[(t.night * 2 + t.hour) % t.own.length] : undefined, scored: false, inPaying: false };
      x.n++;
      const hit = x.stake !== undefined && !!t.scored?.includes(x.stake);
      if (hit && !x.paidAt) x.scored = true;
      if (t.paid && !x.paidAt) { x.paidAt = x.n; x.inPaying = hit; }
      rounds.set(k, x);
    }
    for (const x of rounds.values()) {
      if (x.night < FROM) continue;
      byNight.set(x.night, [...(byNight.get(x.night) ?? []), x.paidAt]);
      if (x.stake !== undefined) staked.push(x);
      eligible[0]++;
    }
  }
  console.log(`\n=== Debt ${debt}, plain satchel, ${N} runs, Dusk and Midnight from Night ${FROM} ===`);
  console.log('Night  rounds  cleared in 1 Tally  in 2 or fewer  in 3 or fewer  at all');
  const all: number[] = [];
  for (const [night, xs] of [...byNight.entries()].sort((a, b) => a[0] - b[0])) {
    all.push(...xs);
    const within = (k: number) => xs.filter((p) => p > 0 && p <= k).length;
    console.log(`${String(night).padStart(5)}  ${String(xs.length).padStart(6)}  ${pct(within(1), xs.length).padStart(18)}  ${pct(within(2), xs.length).padStart(13)}  ${pct(within(3), xs.length).padStart(13)}  ${pct(within(99), xs.length).padStart(6)}`);
  }
  const within = (k: number) => all.filter((p) => p > 0 && p <= k).length;
  console.log(`  all  ${String(all.length).padStart(6)}  ${pct(within(1), all.length).padStart(18)}  ${pct(within(2), all.length).padStart(13)}  ${pct(within(3), all.length).padStart(13)}  ${pct(within(99), all.length).padStart(6)}`);
  // Spirit's Due, if the bet were tied to the Spirit staked (the bot plays as ever, not for the bet).
  const S = staked.length;
  console.log(`  rounds with a Spirit below level 3 to stake: ${pct(S, eligible[0])}; of those, the staked Spirit scores before the round is paid: ${pct(staked.filter((x) => x.scored).length, S)}; scores in the Tally that pays it: ${pct(staked.filter((x) => x.inPaying).length, S)}; round cleared within 2 Tallies: ${pct(staked.filter((x) => x.paidAt > 0 && x.paidAt <= 2).length, S)}`);
  // What there is to stake, as the run ended (the bot rarely sells).
  const spirits = rs.filter((r) => r.spirits.length > 0).length;
  const trinkets = rs.filter((r) => r.trinkets.length > 0).length;
  console.log(`  runs ending with a Spirit Tile: ${pct(spirits, N)}; with a trinket: ${pct(trinkets, N)}`);
}
