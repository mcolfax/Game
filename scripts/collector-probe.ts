// How often each Collector ends a run in full bot runs (Plain Satchel, Debt 1), with that Collector forced
// on every night before the last. Unlike boss-probe.ts, the bot here has real builds (Spirits, levels).
// Usage: npx tsx scripts/collector-probe.ts [runs] [id,id,...]
import { playRun } from './bot';
import { BOSSES } from '../src/game/bosses';

const N = Number(process.argv[2] ?? 120);
const ids = process.argv[3]?.split(',') ?? BOSSES.filter((b) => !b.finale).map((b) => b.id);
const rows: [string, number, number, number][] = [];
for (const id of ids) {
  let faced = 0, lost = 0, nights = 0;
  for (let i = 0; i < N; i++) {
    const r = playRun(`C${i}`, 'plain', 1, i + 1, undefined, id);
    const last = r.won ? 8 : r.night;
    faced += Math.min(7, r.won ? 7 : r.hour === 2 ? last : last - 1);
    if (!r.won && r.hour === 2 && r.night < 8) lost++;
    nights += last;
  }
  rows.push([id, lost / Math.max(1, faced), nights / N, faced]);
  console.log(`${id.padEnd(14)} lost ${(100 * lost / Math.max(1, faced)).toFixed(1).padStart(5)}% of its rounds   avg night ${(nights / N).toFixed(2)}   (${faced} rounds)`);
}
