// Difficulty-curve probe: per Night and round, the share of rounds paid by Tally 1 / 2 / 3, the fail rate, and where runs end.
// Usage: npx tsx scripts/curve-probe.ts [--runs 300] [--debt 1] [--satchel plain]
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { playRun, type RunRecord } from './bot';
import { HOUR_NAMES } from '../src/game/run';

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const runs = Number(arg('--runs', '300')), debt = Number(arg('--debt', '1')), satchel = arg('--satchel', 'plain');

if (process.argv.includes('--worker')) {
  const k = Number(arg('--worker', '0')), n = Number(arg('--of', '1'));
  const out: RunRecord[] = [];
  for (let i = k; i < runs; i += n) out.push(playRun(`C${satchel}${debt}-${i}`, satchel, debt, i + 1, undefined, undefined, false, { rounds: true }));
  process.stdout.write(JSON.stringify(out));
} else {
  const n = Math.max(1, cpus().length);
  const parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise<RunRecord[]>((res, rej) => {
    const p = spawn('npx', ['tsx', 'scripts/curve-probe.ts', '--worker', String(k), '--of', String(n), '--runs', String(runs), '--debt', String(debt), '--satchel', satchel]);
    let buf = ''; p.stdout.on('data', (d) => (buf += d)); p.on('close', () => { try { res(JSON.parse(buf)); } catch (e) { rej(e); } });
  })));
  const recs = parts.flat();
  const pc = (a: number, b: number) => (b ? `${Math.round((100 * a) / b)}%` : '–');
  console.log(`${satchel}, Debt ${debt}, ${recs.length} runs, win ${pc(recs.filter((r) => r.won).length, recs.length)}`);
  console.log('\n| Night | Round | Reached | Tally 1 | Tally 2 | Tally 3 | Fail | Avg Tallies |\n|---|---|---|---|---|---|---|---|');
  const tot = { t1: 0, n: 0 };
  for (let night = 1; night <= 8; night++) for (let h = 0; h < 3; h++) {
    const rs = recs.flatMap((r) => (r.rounds ?? []).filter((x) => x.night === night && x.hour === h));
    if (!rs.length) continue;
    const c = (u: number) => rs.filter((x) => x.paid && x.used === u).length;
    const fail = rs.filter((x) => !x.paid).length;
    const avg = rs.reduce((a, x) => a + x.used, 0) / rs.length;
    console.log(`| ${night} | ${HOUR_NAMES[h]} | ${rs.length} | ${pc(c(1), rs.length)} | ${pc(c(2), rs.length)} | ${pc(c(3), rs.length)} | ${pc(fail, rs.length)} | ${avg.toFixed(2)} |`);
    if (night <= 3 && h < 3) { tot.t1 += c(1); tot.n += rs.length; }
  }
  console.log(`\nNights 1-3 first-Tally pay: ${pc(tot.t1, tot.n)}`);
  console.log('\nRuns ending by Night (losses): ' + [1, 2, 3, 4, 5, 6, 7, 8].map((nt) => `N${nt}:${recs.filter((r) => !r.won && r.night === nt).length}`).join(' '));
}
