// How often can the shopping bot actually afford each Spirit rarity, and does owning a legendary change the win rate?
// Per rarity: Spirit offers seen, offers affordable while keeping the bot's own tithe reserve, buys, and the win rate of
// runs that bought a legendary vs runs that did not. Plan: docs/improvement-plan.md item 4.
// Usage: npx tsx scripts/legendary-probe.ts [runs] [debt]
import { playRun, shopHook } from './bot';
import { SPIRIT_BY_ID } from '../src/game/spirits';

const runs = Number(process.argv[2] ?? 200);
const debt = Number(process.argv[3] ?? 1);
const RARITIES = ['common', 'uncommon', 'rare', 'legendary'] as const;
const offers: Record<string, number> = {}, affordable: Record<string, number> = {}, buys: Record<string, number> = {};
const costs: Record<string, number[]> = {}, shortBy: number[] = [];
for (const r of RARITIES) { offers[r] = 0; affordable[r] = 0; buys[r] = 0; costs[r] = []; }

shopHook.fn = (run, reserve) => {
  for (const it of run.shop) {
    if (it.kind !== 'spirit' || it.sold) continue;
    const rar = SPIRIT_BY_ID[it.tile!.spirit!.id].rarity;
    offers[rar]++;
    costs[rar].push(it.cost);
    if (run.gold - it.cost >= reserve) affordable[rar]++;
    else if (rar === 'legendary') shortBy.push(it.cost + reserve - run.gold);
  }
};

let withLeg = 0, winsWith = 0, winsWithout = 0, without = 0;
for (let i = 0; i < runs; i++) {
  const rec = playRun(`LP-${i}`, 'plain', debt, i + 1);
  for (const id of rec.bought) {
    if (id.startsWith('s:')) buys[SPIRIT_BY_ID[id.slice(2)].rarity]++;
  }
  const hasLeg = rec.bought.some((id) => id.startsWith('s:') && SPIRIT_BY_ID[id.slice(2)].rarity === 'legendary');
  if (hasLeg) { withLeg++; if (rec.won) winsWith++; } else { without++; if (rec.won) winsWithout++; }
}
shopHook.fn = undefined;

const pct = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : 'n/a').padStart(4);
console.log(`Debt ${debt}, ${runs} plain bot runs`);
console.log('rarity      offers  affordable        buys  typical cost');
for (const r of RARITIES) {
  const c = [...costs[r]].sort((a, b) => a - b);
  console.log(`${r.padEnd(10)} ${String(offers[r]).padStart(6)}  ${String(affordable[r]).padStart(6)} ${pct(affordable[r], offers[r])}  ${String(buys[r]).padStart(6)}  $${c[Math.floor(c.length / 2)] ?? '-'}`);
}
shortBy.sort((a, b) => a - b);
console.log(`unaffordable legendaries: median $${shortBy[Math.floor(shortBy.length / 2)] ?? '-'} short`);
console.log(`win with a legendary:    ${pct(winsWith, withLeg)}  (${winsWith}/${withLeg} runs)`);
console.log(`win without a legendary: ${pct(winsWithout, without)}  (${winsWithout}/${without} runs)`);
