// Systems audit probe: how much each system moves the bot's results at Debt 1, and how often each is engaged.
// Ablations use the built-in challenges where one removes a system, so a challenge's other rules are part of the delta.
// Run: npx tsx scripts/systems-probe.ts [runsPerConfig]
import { playRun, shopHook, type RunRecord } from './bot';
import type { RunState } from '../src/game/types';

const N = Number(process.argv[2] ?? 300);
type Cfg = { name: string; challenge?: string; bets?: boolean | Record<string, unknown>; hook?: (r: RunState) => void };
const CONFIGS: Cfg[] = [
  { name: 'baseline (no Glim)' },
  { name: 'Glim on, bot passes every wager', bets: {} },
  { name: 'Glim on, bot takes every wager and Toss', bets: { every: true, toss: true } },
  { name: 'no Burns (Ashless)', challenge: 'ashless' },
  { name: 'no pattern levels (Paper Moon)', challenge: 'paper_moon' },
  { name: 'no trinkets (Spirits Only)', challenge: 'spirits_only' },
  { name: 'no Charters', hook: (r) => { r.charterOffer = null; } },
  { name: 'no booster packs', hook: (r) => { r.shop = r.shop.filter((i) => i.kind !== 'pack'); } },
  { name: 'no Constellations in market', hook: (r) => { r.shop = r.shop.filter((i) => i.kind !== 'star'); } },
  { name: 'no Spirit Tiles in market', hook: (r) => { r.shop = r.shop.filter((i) => i.kind !== 'spirit' && !(i.kind === 'pack' && i.packKind === 'spirit')); } },
  { name: 'no Fortunes', hook: (r) => { r.fortunes = []; r.shop = r.shop.filter((i) => !(i.kind === 'pack' && i.packKind === 'fortune')); } },
];
const only = process.argv[3]?.split(',');

const out: Record<string, unknown>[] = [];
for (const c of CONFIGS.filter((_, i) => !only || only.includes(String(i)))) {
  shopHook.fn = c.hook;
  const recs: RunRecord[] = [];
  for (let i = 0; i < N; i++) recs.push(playRun(`SYS${i}`, 'plain', 1, i + 1, c.challenge, undefined, false, c.bets ?? false));
  const win = recs.filter((r) => r.won).length / N;
  const rounds = recs.reduce((a, r) => a + r.hoursCleared, 0) / N;
  const per = (p: string) => recs.reduce((a, r) => a + r.bought.filter((b) => b.startsWith(p)).length, 0) / N;
  const packKinds: Record<string, number> = {};
  for (const r of recs) for (const b of r.bought) if (b.startsWith('p:')) packKinds[b.slice(2)] = (packKinds[b.slice(2)] ?? 0) + 1 / N;
  const row = { config: c.name, win: +(win * 100).toFixed(1), rounds: +rounds.toFixed(2), spiritsBought: +per('s:').toFixed(2), trinketsBought: +per('t:').toFixed(2), chartersBought: +per('c:').toFixed(2), packsOpened: +per('p:').toFixed(2), packKinds: Object.fromEntries(Object.entries(packKinds).map(([k, v]) => [k, +v.toFixed(2)])) };
  out.push(row);
  console.log(JSON.stringify(row));
}
