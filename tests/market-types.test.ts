import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dist, type Mode } from './cvd';

// The market's type ribbons are coloured by type (--tc in src/style.css). Each ribbon also says its type in words, so
// colour is never the only cue; still, the colours should stay apart for the common kinds of colour blindness.
const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
const TYPES = ['trinket', 'spirit', 'tile', 'star', 'pack', 'charter'] as const;
const colour = (t: string) => new RegExp(`\\.t-${t} \\{ --tc: (#[0-9a-fA-F]{6}); \\}`).exec(css)?.[1] ?? '';
const MODES: Mode[] = ['normal', 'protan', 'deutan', 'tritan'];

describe('market type colours', () => {
  it('are all defined', () => {
    for (const t of TYPES) expect(colour(t), `--tc for ${t}`).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('stay apart for ordinary vision and the three common colour blindnesses', () => {
    const rows: string[] = [];
    let worst = Infinity;
    for (const m of MODES) for (let i = 0; i < TYPES.length; i++) for (let j = i + 1; j < TYPES.length; j++) {
      const d = dist(colour(TYPES[i]), colour(TYPES[j]), m);
      if (d < 10) rows.push(`${m}: ${TYPES[i]} / ${TYPES[j]} = ${d.toFixed(1)}`);
      worst = Math.min(worst, d);
    }
    expect(rows, `pairs that are hard to tell apart (CIEDE2000 under 10):\n${rows.join('\n')}`).toEqual([]);
    expect(worst).toBeGreaterThanOrEqual(10);
  });
});
