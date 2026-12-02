// Dump every item that can have art: npx tsx art/tools/catalog.ts > art/market/catalog.json
import { TRINKETS } from '../../src/game/trinkets';
import { SPIRITS } from '../../src/game/spirits';
import { CHARTERS } from '../../src/game/charters';
import { FORTUNES } from '../../src/game/fortunes';
import { PACKS } from '../../src/game/run';
import { BOSSES } from '../../src/game/bosses';
const out: any[] = [];
for (const t of TRINKETS as any[]) out.push({ kind: 'trinket', id: t.id, name: t.name, rarity: t.rarity, desc: t.desc });
for (const s of SPIRITS as any[]) out.push({ kind: 'spirit', id: s.id, name: s.name, rarity: s.rarity, suit: s.suit, desc: s.desc(1, 0), flavor: s.flavor });
for (const c of CHARTERS as any[]) out.push({ kind: 'charter', id: c.id, name: c.name, desc: c.desc });
for (const f of FORTUNES as any[]) out.push({ kind: 'fortune', id: f.id, name: f.name, group: f.group, desc: f.desc });
for (const [id, p] of Object.entries(PACKS)) out.push({ kind: 'pack', id, name: p.name, desc: p.desc });
for (const b of BOSSES as any[]) out.push({ kind: 'collector', id: b.id, name: b.name, desc: b.desc });
console.log(JSON.stringify(out, null, 1));
