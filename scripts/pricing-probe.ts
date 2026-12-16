// Spirit / Charter pricing probe: ablations of the market (and of the bot's own Spirit play) on the Plain Satchel at Debt 1,
// run in parallel, plus how each Spirit Tile was used (scripts/bot.ts RunRecord.spiritUse).
// Run: npx tsx scripts/pricing-probe.ts [--runs 400] [--cfg base,noSpirit,...] [--use]
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { playRun, shopHook, type RunRecord } from './bot';
import { SPIRIT_BY_ID, SPIRITS } from '../src/game/spirits';
import { CHARTERS } from '../src/game/charters';
import { TRINKETS } from '../src/game/trinkets';
import type { RunState } from '../src/game/types';

type Cfg = { hook?: (r: RunState) => void; give?: string[] };
const noSpirit = (r: RunState) => { r.shop = r.shop.filter((i) => i.kind !== 'spirit' && !(i.kind === 'pack' && i.packKind === 'spirit')); };
const noCharter = (r: RunState) => { r.charterOffer = null; };
const CFG: Record<string, Cfg> = {
  base: {},
  noSpirit: { hook: noSpirit },
  noCharter: { hook: noCharter },
  noTrinket: { hook: (r) => { r.shop = r.shop.filter((i) => i.kind !== 'trinket'); } },
  noPack: { hook: (r) => { r.shop = r.shop.filter((i) => i.kind !== 'pack'); } },
  // Spirit and Charter prices moved by hand, to see the price effect apart from the power effect.
  spiritFree: { hook: (r) => { for (const i of r.shop) if (i.kind === 'spirit') i.cost = 0; } },
  spiritMinus1: { hook: (r) => { for (const i of r.shop) if (i.kind === 'spirit') i.cost = Math.max(1, i.cost - 1); } },
  spiritMinus2: { hook: (r) => { for (const i of r.shop) if (i.kind === 'spirit') i.cost = Math.max(1, i.cost - 2); } },
  spiritMinus3: { hook: (r) => { for (const i of r.shop) if (i.kind === 'spirit') i.cost = Math.max(1, i.cost - 3); } },
  spiritMinus4: { hook: (r) => { for (const i of r.shop) if (i.kind === 'spirit') i.cost = Math.max(1, i.cost - 4); } },
  spiritPlus2: { hook: (r) => { for (const i of r.shop) if (i.kind === 'spirit') i.cost += 2; } },
  charter5: { hook: (r) => { if (r.charterOffer) r.marketTags.push('charter'); } },
  noSpiritNoCharter: { hook: (r) => { noSpirit(r); noCharter(r); } },
};

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : d; };
const RUNS = Number(arg('--runs', '400'));
const names = arg('--cfg', 'base,noSpirit,noCharter').split(',');

/** `S<c>/<u>/<r>/<l>`: change in every Spirit's price by rarity. `C<t1>/<t2>`: Charter prices. Joined with `&` to a hook config.
 *  Changes the defs themselves, so upgrade and sell prices follow (as a real edit to spirits.ts would). Returns an undo. */
function priced(name: string): { c: Cfg; undo: () => void } {
  const saved = [...SPIRITS.map((d) => [d, d.cost] as const), ...CHARTERS.map((d) => [d, d.cost] as const)];
  let c: Cfg = {};
  for (const part of name.split('&')) {
    if (part[0] === 'S' && /^S-?\d/.test(part)) {
      const [cm, un, ra, lg] = part.slice(1).split('/').map(Number);
      const by = { common: cm, uncommon: un, rare: ra, legendary: lg };
      for (const d of SPIRITS) d.cost = Math.max(1, d.cost + by[d.rarity]);
    } else if (part[0] === 'C' && /^C\d/.test(part)) {
      const [t1, t2] = part.slice(1).split('/').map(Number);
      for (const d of CHARTERS) d.cost = d.tier === 1 ? t1 : t2;
    } else if (CFG[part]) c = CFG[part];
  }
  return { c, undo: () => { for (const [d, v] of saved) d.cost = v; } };
}

function work(k: number, n: number) {
  const out: Record<string, RunRecord[]> = {};
  for (const name of names) {
    const { c, undo } = priced(name);
    shopHook.fn = c.hook;
    out[name] = [];
    for (let i = k; i < RUNS; i += n) {
      let g = name.startsWith('give:') ? name.slice(5).split('+') : c.give;
      // rand:<s|t>:<rarity>:<n>: n random items of that kind and rarity (a different draw each run), held from the start.
      if (name.startsWith('rand:')) {
        const [, kind, rarity, cnt] = name.split(':');
        const pool = (kind === 's' ? SPIRITS : TRINKETS).filter((d) => d.rarity === rarity).map((d) => d.id);
        g = [];
        for (let j = 0; j < Number(cnt); j++) { const id = pool[(i * 7919 + j * 104729 + 13) % pool.length]; if (!g.includes(id)) g.push(id); }
      }
      out[name].push(playRun(`SYS${i}`, 'plain', 1, i + 1, undefined, undefined, false, g ? { give: g } : false));
    }
    undo();
  }
  return out;
}

if (process.argv.includes('--worker')) {
  process.stdout.write(JSON.stringify(work(Number(arg('--worker', '0')), Number(arg('--of', '1')))));
} else {
  const n = cpus().length;
  const parts = await Promise.all(Array.from({ length: n }, (_, k) => new Promise<Record<string, RunRecord[]>>((res, rej) => {
    const p = spawn(process.execPath, [...process.execArgv, process.argv[1], ...process.argv.slice(2), '--worker', String(k), '--of', String(n)]);
    let buf = '';
    p.stdout.on('data', (d) => (buf += d));
    p.stderr.on('data', (d) => process.stderr.write(d));
    p.on('close', (code) => (code === 0 ? res(JSON.parse(buf)) : rej(new Error(`worker ${k} exited ${code}`))));
  })));
  const recs: Record<string, RunRecord[]> = {};
  for (const name of names) recs[name] = parts.flatMap((p) => p[name]);
  const se = (p: number, m: number) => Math.sqrt(p * (1 - p) / m) * 100;
  for (const name of names) {
    const r = recs[name];
    const w = r.filter((x) => x.won).length / r.length;
    const per = (pre: string) => r.reduce((a, x) => a + x.bought.filter((b) => b.startsWith(pre)).length, 0) / r.length;
    console.log(`${name.padEnd(18)} win ${(w * 100).toFixed(1)}% ±${se(w, r.length).toFixed(1)}  rounds ${(r.reduce((a, x) => a + x.hoursCleared, 0) / r.length).toFixed(2)}  spirits ${per('s:').toFixed(2)} trinkets ${per('t:').toFixed(2)} charters ${per('c:').toFixed(2)} packs ${per('p:').toFixed(2)}  tithe-losses ${(100 * r.filter((x) => x.cause === 'tithe').length / r.length).toFixed(0)}%  avg $ at market ${(r.reduce((a, x) => a + x.gold.reduce((p, q) => p + q, 0) / Math.max(1, x.gold.length), 0) / r.length).toFixed(1)}`);
  }
  if (process.argv.includes('--use')) {
    for (const name of names) {
      const agg: Record<string, { runs: number; owned: number; placed: number; scored: number; held: number; paid: number; lvl: number; wins: number }> = {};
      for (const x of recs[name]) for (const [id, u] of Object.entries(x.spiritUse ?? {})) {
        const a = (agg[id] ??= { runs: 0, owned: 0, placed: 0, scored: 0, held: 0, paid: 0, lvl: 0, wins: 0 });
        a.runs++; a.owned += u.owned; a.placed += u.placed; a.scored += u.scored; a.held += u.held; a.paid += u.paid; a.lvl += u.levelEnd; a.wins += x.won ? 1 : 0;
      }
      console.log(`\nSpirit use in ${name} (per owning run): id rarity trigger | runs | owned-tallies | %placed %scored %held | $paid | endLevel | win%`);
      for (const [id, a] of Object.entries(agg).sort((p, q) => q[1].runs - p[1].runs)) {
        const d = SPIRIT_BY_ID[id];
        console.log(`${id.padEnd(18)} ${d.rarity.padEnd(9)} ${d.trigger.padEnd(13)} | ${String(a.runs).padStart(3)} | ${(a.owned / a.runs).toFixed(1).padStart(5)} | ${(100 * a.placed / a.owned).toFixed(0).padStart(3)} ${(100 * a.scored / a.owned).toFixed(0).padStart(3)} ${(100 * a.held / a.owned).toFixed(0).padStart(3)} | ${(a.paid / a.runs).toFixed(1).padStart(5)} | ${(a.lvl / a.runs).toFixed(2)} | ${(100 * a.wins / a.runs).toFixed(0)}`);
      }
    }
  }
}
