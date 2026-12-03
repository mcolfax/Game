// Items for the second art pass: npx tsx art/tools/catalog2.ts
import { TAGS } from '../../src/game/tags';
import { SATCHELS } from '../../src/game/satchels';
import { ACHIEVEMENTS } from '../../src/game/achievements';
import { CHALLENGES } from '../../src/game/challenges';
import { PATTERNS, PATTERN_ORDER } from '../../src/game/patterns';
const out: any[] = [];
for (const t of TAGS as any[]) out.push({ kind: 'tag', id: t.id, name: t.name, desc: t.desc });
for (const s of SATCHELS as any[]) out.push({ kind: 'satchel', id: s.id, name: s.name, desc: s.desc });
for (const c of CHALLENGES as any[]) out.push({ kind: 'challenge', id: c.id, name: c.name, desc: c.desc ?? c.blurb });
for (const a of ACHIEVEMENTS as any[]) out.push({ kind: 'achievement', id: a.id, name: a.name, desc: a.desc });
for (const id of PATTERN_ORDER as any[]) { const p = (PATTERNS as any)[id]; out.push({ kind: 'star', id, name: p.star, desc: `${p.name}: ${p.rule}` }); }
console.log(JSON.stringify(out, null, 1));
