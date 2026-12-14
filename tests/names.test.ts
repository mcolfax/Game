import { describe, expect, it } from 'vitest';
import { SPIRITS, EVOLVED } from '../src/game/spirits';
import { TRINKETS } from '../src/game/trinkets';
import { CHARTERS } from '../src/game/charters';
import { FORTUNES } from '../src/game/fortunes';
import { BOSSES } from '../src/game/bosses';
import { TAGS } from '../src/game/tags';
import { SATCHELS } from '../src/game/satchels';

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
});
