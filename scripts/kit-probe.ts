// What Glim's kit (the wager items, src/game/kit.ts) is worth to a player who takes every wager Glim offers. The bot is
// handed the items from the start, with the rest of the kit locked so the market never adds more, and plays the same
// seeds as a bettor with no kit, and as a player who passes every wager.
// For each: run wins, the Night reached, and wagers offered, won and lost a run, with what they paid and cost.
// Usage: npx tsx scripts/kit-probe.ts [runs] [debt] [setups: pass,every,stick,...]
import { playRun, type BotBets, type RunRecord } from './bot';

const N = Number(process.argv[2] ?? 150);
const debt = Number(process.argv[3] ?? 1);
const SETUPS: Record<string, { give: string[]; every: boolean }> = {
  pass: { give: [], every: false },
  every: { give: [], every: true },
  stick: { give: ['notched_stick'], every: true },
  warmer: { give: ['hand_warmer'], every: true },
  runner: { give: ['slip_runner'], every: true },
  book: { give: ['glims_book'], every: true },
  favour: { give: ['glims_book', 'glims_favour'], every: true },
  'book+stick+warmer': { give: ['glims_book', 'notched_stick', 'hand_warmer'], every: true },
  'pass+book': { give: ['glims_book'], every: false },
  // Controls: ordinary uncommon trinkets given the same way, to tell the kit apart from a free trinket on Night 1.
  owl: { give: ['night_owl'], every: true },
  'book+owl+snowball': { give: ['glims_book', 'night_owl', 'snowball'], every: true },
};
const names = process.argv[4]?.split(',') ?? Object.keys(SETUPS);
const pct = (n: number, d: number) => (d ? `${((100 * n) / d).toFixed(0)}%` : '-');
const per = (n: number, d: number) => (d ? (n / d).toFixed(2) : '-');

console.log(`=== Debt ${debt}, plain satchel, ${N} runs a setup ===`);
for (const name of names) {
  const s = SETUPS[name];
  const bets: BotBets = { every: s.every, log: true, noKit: true, give: s.give };
  const rs: RunRecord[] = Array.from({ length: N }, (_, i) => playRun(`BP${debt}-${i}`, 'plain', debt, i + 1, undefined, undefined, false, bets));
  const won = rs.filter((r) => r.won).length;
  const night = rs.reduce((a, r) => a + (r.won ? 8 : r.night), 0) / N;
  const bs = rs.flatMap((r) => r.bets ?? []);
  const offered = bs.filter((b) => b.state !== 'waiting').length;
  const w = bs.filter((b) => b.state === 'won');
  const l = bs.filter((b) => b.state === 'lost' && b.id !== 'secondWind');
  const paid = w.reduce((a, b) => a + b.pay, 0);
  const cost = l.reduce((a, b) => a + b.stake, 0);
  console.log(`${name.padEnd(18)} wins ${pct(won, N).padStart(4)}, Night ${night.toFixed(2)}; a run: ${per(bs.length, N)} posted, ${per(offered, N)} offered, ` +
    `${per(w.length, N)} won, ${per(l.length, N)} lost (${pct(w.length, w.length + l.length)} won); paid $${per(paid, N)}, cost $${per(cost, N)}`);
}
