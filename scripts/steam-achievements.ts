// Prints the game's achievements as a table for entering in Steamworks (Your app → Stats & Achievements).
// The "API Name" there must match the id here exactly: the game unlocks achievements by id.
//
//   npm run steam:achievements            a Markdown table
//   npm run steam:achievements -- --csv   CSV
import { ACHIEVEMENTS } from '../src/game/achievements';

const csv = process.argv.includes('--csv');
const rows = ACHIEVEMENTS.map((a) => ({ api: a.id, name: a.name, desc: a.desc, hidden: a.secret ? 'yes' : 'no', group: a.group }));
if (csv) {
  const f = (s: string) => `"${s.replace(/"/g, '""')}"`;
  console.log('API Name,Display Name,Description,Hidden,Group');
  for (const r of rows) console.log([r.api, r.name, r.desc, r.hidden, r.group].map(f).join(','));
} else {
  console.log('| API Name | Display name | Description | Hidden | Group |\n|---|---|---|---|---|');
  for (const r of rows) console.log(`| ${r.api} | ${r.name} | ${r.desc} | ${r.hidden} | ${r.group} |`);
  console.log(`\n${rows.length} achievements.`);
}
