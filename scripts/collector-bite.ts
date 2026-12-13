// How much each Collector's rule bites a real build. Full bot runs (Plain Satchel, Debt 1) play as normal; at the
// door of every Collector round before the last Night, the run is copied and that same round is played once under
// each regular Collector and once with no rule at all: same build, same bag, same shuffle.
//   bite:  the round's score (all its Tallies, debt out of reach) under the rule ÷ with no rule. 1.00 = toothless.
//   paid:  share of those rounds the bot pays at the Collector's real debt (with its "asks for less").
//   gold:  gold the round leaves you after its reward, against no rule (the Toll Keeper, Ferryman and Miser).
// The bot sees through hidden suits and masks and never reorders trinkets, so the Fog, the Masked Guest and the
// Thief read softer here than for a person who plays them blind (and harder for the Thief: a person can move a dud
// trinket to the left).
// Usage: npx tsx scripts/collector-bite.ts [runs] [first run] [finales]   (prints one JSON line per Collector at the end)
// With `finales`, the same for the three Night 8 Collectors, at the door of Night 8.
import { playRun, playTally } from './bot';
import { BOSSES, BOSS_BY_ID } from '../src/game/bosses';
import { copyRun, leaveShop, collectReward } from '../src/game/run';
import type { RunState } from '../src/game/types';

const N = Number(process.argv[2] ?? 40);
const FROM = Number(process.argv[3] ?? 0);
const NONE = '__none';
BOSS_BY_ID[NONE] = { id: NONE, name: 'No rule', glyph: '', desc: '' };
const FINALES = process.argv[4] === 'finales';
const ids = [NONE, ...BOSSES.filter((b) => !!b.finale === FINALES && !b.reckoning).map((b) => b.id)];

type Row = { raw: number[]; paid: number; rounds: number; gold: number[]; ratio: number[] };
const rows: Record<string, Row> = Object.fromEntries(ids.map((id) => [id, { raw: [], paid: 0, rounds: 0, gold: [], ratio: [] }]));

function playRound(run: RunState) {
  for (let g = 0; g < 40 && run.phase === 'play'; g++) playTally(run);
}

for (let i = FROM; i < FROM + N; i++) {
  playRun(`B${i}`, 'plain', 1, i + 1, undefined, undefined, false, {
    atCollector(run) {
      if ((run.night === 8) !== FINALES) return;
      for (const id of ids) {
        // The whole round, with the debt out of reach: how much it scores.
        const a = copyRun(run);
        a.bossId = id;
        leaveShop(a);
        a.target = 1e15;
        playRound(a);
        // The same round at its real debt: paid or not, and the purse after the reward.
        const b = copyRun(run);
        b.bossId = id;
        const gold0 = b.gold;
        leaveShop(b);
        playRound(b);
        const row = rows[id];
        row.raw.push(a.score);
        row.rounds++;
        row.ratio.push(b.score / b.target);
        if (b.phase === 'reward') { row.paid++; collectReward(b); row.gold.push(b.gold - gold0); } else row.gold.push(NaN);
      }
    },
  });
}
for (const id of ids) console.log(JSON.stringify({ id, ...rows[id] }));
