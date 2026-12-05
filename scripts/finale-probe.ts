// How often a finale Collector (Night 8) beats the bot, among runs that reach it (Plain Satchel, Debt 1).
// Usage: npx tsx scripts/finale-probe.ts <finale id> [runs]   (ids: moon_herself, eclipse, blood_moon)
import { playRun } from './bot';

const [id, runs = '300'] = process.argv.slice(2);
let reached = 0, lost = 0;
for (let i = 0; i < Number(runs); i++) {
  const r = playRun(`F${i}`, 'plain', 1, i + 1, undefined, id);
  const died = !r.won && r.night === 8 && r.hour === 2;
  if (r.won || died) { reached++; if (died) lost++; }
}
console.log(`${id.padEnd(14)} lost ${(100 * lost / Math.max(1, reached)).toFixed(0).padStart(3)}% of its rounds  (${lost}/${reached} runs that reached it, of ${runs})`);
