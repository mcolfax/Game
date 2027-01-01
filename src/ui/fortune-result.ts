// What a Fortune did to the tiles it was used on, in plain words: "3 of Knots is now 7 of Coins". Worked out from the
// tiles before and after, so every Fortune (and any new one) says exactly what happened.
import type { Tile } from '../game/types';
import { FORTUNE_BY_ID } from '../game/fortunes';
import { EDITIONS } from '../game/editions';
import { SEALS } from '../game/seals';
import { ENH_INFO, SUIT_NAME, tileName } from './components';

const count = (n: number) => `${n} tile${n === 1 ? '' : 's'}`;
const and = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** Whether anything a player can see on the tile differs. */
export const tileChanged = (a: Tile, b: Tile | null): boolean =>
  !b || a.suit !== b.suit || a.rank !== b.rank || a.enh !== b.enh || a.edition !== b.edition || (a.seal ?? '') !== (b.seal ?? '');

/** One tile's change as a sentence. */
function oneLine(a: Tile, b: Tile): string {
  const is: string[] = [], lost: string[] = [];
  if (a.suit !== b.suit || a.rank !== b.rank) is.push(tileName(b));
  if (a.enh !== b.enh) { if (b.enh !== 'none') is.push(ENH_INFO[b.enh].label); else lost.push(ENH_INFO[a.enh].label); }
  if (a.edition !== b.edition) { if (b.edition !== 'base') is.push(EDITIONS[b.edition].name); else lost.push(EDITIONS[a.edition].name); }
  const parts = is.length ? [`is now ${and(is)}`] : [];
  if (a.seal !== b.seal) { if (b.seal) parts.push(`has ${/^[AEIOU]/.test(SEALS[b.seal].name) ? 'an' : 'a'} ${SEALS[b.seal].name}`); else lost.push(SEALS[a.seal!].name); }
  if (lost.length) parts.push(`lost its ${and(lost)}`);
  return `${tileName(a)} ${and(parts)}`;
}

/** The result as one or more lines. `after[i]` is null when that tile was destroyed. */
export function fortuneResult(before: Tile[], after: (Tile | null)[]): string[] {
  const hit = before.map((a, i) => ({ a, b: after[i] ?? null })).filter(({ a, b }) => tileChanged(a, b));
  if (!hit.length) return ['Nothing changed: the tiles already matched'];
  const gone = hit.filter((h) => !h.b).length;
  const left = hit.filter((h): h is { a: Tile; b: Tile } => !!h.b);
  const out = gone ? [`${count(gone)} destroyed, gone from your bag`] : [];
  // Several tiles changed the same single way (a Brush, a Dye) make one line.
  const only = (f: (a: Tile, b: Tile) => boolean) => left.length > 1 && left.every(({ a, b }) => f(a, b));
  const b0 = left[0]?.b;
  if (b0 && only((a, b) => b.enh !== 'none' && b.enh === b0.enh && !tileChanged({ ...a, enh: b.enh }, b))) out.push(`${count(left.length)} are now ${ENH_INFO[b0.enh].label}`);
  else if (b0 && only((a, b) => b.suit === b0.suit && a.suit !== b.suit && !tileChanged({ ...a, suit: b.suit }, b))) out.push(`${count(left.length)} are now ${SUIT_NAME[b0.suit]}s`);
  else out.push(...left.map(({ a, b }) => oneLine(a, b)));
  return out;
}

/** What the change is worth, in a few words: "+20 Chips each time it scores". Nothing for a new number or suit, or for a mix. */
export function resultNote(before: Tile[], after: (Tile | null)[]): string {
  const notes = new Set<string>();
  before.forEach((a, i) => {
    const b = after[i];
    if (!b || !tileChanged(a, b) || a.suit !== b.suit || a.rank !== b.rank) return;
    if (a.enh !== b.enh && b.enh !== 'none') notes.add(ENH_INFO[b.enh].desc);
    if (a.seal !== b.seal && b.seal) notes.add(SEALS[b.seal].desc);
    if (a.edition !== b.edition && b.edition !== 'base') notes.add(EDITIONS[b.edition].tileDesc);
  });
  return notes.size === 1 ? [...notes][0] : '';
}

/** While a Collector hides the suits: what was done, without a word on what any tile is or was. */
export function unseenResult(id: string, after: (Tile | null)[]): string[] {
  const gone = after.filter((t) => !t).length;
  if (gone) return [`${count(gone)} destroyed, gone from your bag`];
  if (id === 'mirror') return ['The first tile is now a copy of the second'];
  return [`${FORTUNE_BY_ID[id].name} used on ${count(after.length)}`, 'The suits stay hidden'];
}
