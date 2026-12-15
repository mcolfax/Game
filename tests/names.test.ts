import { describe, expect, it } from 'vitest';
import { SPIRITS, EVOLVED } from '../src/game/spirits';
import { TRINKETS } from '../src/game/trinkets';
import { CHARTERS } from '../src/game/charters';
import { FORTUNES } from '../src/game/fortunes';
import { BOSSES } from '../src/game/bosses';
import { TAGS } from '../src/game/tags';
import { SATCHELS } from '../src/game/satchels';
import { EDITIONS } from '../src/game/editions';
import { ENH_INFO } from '../src/ui/components';
import { SEALS } from '../src/game/seals';

// Patterns (Prism, Pair, ...) are excluded on purpose: they are not items. The Charter that used to share the
// Prism pattern's name is now "Prismatic Glass".
const norm = (s: string) => s.toLowerCase().replace(/^the\s+/, '').trim();

describe('item names are unique across kinds', () => {
  it('no two Spirits, trinkets, Charters, Fortunes, Collectors, Tags or Satchels share a name', () => {
    const groups: Record<string, { name: string }[]> = {
      spirit: [...SPIRITS, ...EVOLVED], trinket: TRINKETS, charter: CHARTERS, fortune: FORTUNES,
      collector: BOSSES, tag: TAGS, satchel: SATCHELS,
    };
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const [kind, list] of Object.entries(groups)) {
      for (const it of list) {
        const key = norm(it.name);
        const prev = seen.get(key);
        if (prev) clashes.push(`"${it.name}" is both ${prev} and ${kind}`);
        else seen.set(key, kind);
      }
    }
    expect(clashes).toEqual([]);
  });

  it('Edition, enhancement and seal names clash with nothing, and the gold family shares no word stem', () => {
    const items: [string, string][] = [];
    for (const [kind, list] of Object.entries({
      spirit: [...SPIRITS, ...EVOLVED], trinket: TRINKETS, charter: CHARTERS, fortune: FORTUNES,
      collector: BOSSES, tag: TAGS, satchel: SATCHELS,
    } as Record<string, { name: string }[]>)) for (const it of list) items.push([norm(it.name), kind]);
    const mods: [string, string][] = [
      ...Object.values(EDITIONS).filter((e) => e.id !== 'base').map((e): [string, string] => [norm(e.name), 'edition']),
      ...Object.values(ENH_INFO).filter((e) => e.label).map((e): [string, string] => [norm(e.label), 'enhancement']),
      ...Object.values(SEALS).map((s): [string, string] => [norm(s.name), 'seal']),
    ];
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    for (const [n, kind] of mods) {
      const prev = seen.get(n);
      if (prev) clashes.push(`"${n}" is both ${prev} and ${kind}`);
      seen.set(n, kind);
      for (const [m, k] of items) if (m === n) clashes.push(`"${n}" (${kind}) is also a ${k}`);
    }
    expect(clashes).toEqual([]);
    const stems = mods.flatMap(([n, kind]) => n.split(/\s+/).map((w): [string, string] => [w.replace(/(ed|ing|s)$/, '').replace(/^gild$|^gilt$/, 'gil'), kind + ':' + n]));
    const gold = stems.filter(([w]) => /^(gil|gold|silver)/.test(w));
    expect(new Set(gold.map(([w]) => w)).size).toBe(gold.length);
  });
});
