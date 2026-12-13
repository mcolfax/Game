import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { TRINKETS } from '../src/game/trinkets';
import { MARKABLE } from '../src/ui/a11y';

// A trinket's rarity shows in the rack as a ledge along the bottom of its slot (src/style.css). It is coloured by
// the --rar-* tokens, which the colour-blind modes swap, and the Rarity marks setting badges the slot as well.
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');

describe('rarity in the trinket rack', () => {
  it('gives every trinket rarity a ledge in its --rar-* colour', () => {
    for (const r of new Set(TRINKETS.map((t) => t.rarity))) {
      expect(css).toContain(`.trinket.rarity-${r} { --ledge: var(--rar-${r}); }`);
    }
  });

  it('draws the ledge on filled slots only', () => {
    expect(css).toMatch(/\.trinket:not\(\.empty\)::before \{[^}]*background: var\(--ledge, transparent\)/);
  });

  it('keeps rack slots badged by the Rarity marks setting, so rarity is not colour alone', () => {
    expect(MARKABLE.split(',').map((s) => s.trim())).toContain('.trinket');
  });
});
