// A hand too wide for an upright phone. The largest standing hand is 13 tiles (5, two Pocket charters, the Blank Domino, a
// level 3 Street Juggler, the Ashless challenge and the Juggler's own round), and tiles placed before a Tally can add 13
// more (nine Indigo Seals, a Night Porter, a Rickshaw Runner): 26. So past what fits, the tiles overlap like a hand of
// cards; where that would leave less than a fingertip of each they stand in two rows, the front one low, so the hand is
// never taller than one row. Where the overlap hides too much of the suit, the tile's corner carries it (cornerClass).
import { cornerClass, type TileSpec } from './pixel-tiles';

/** A hand tile's width there: 28 art pixels of 2px. */
const TILE = 56;
/** The least that is left clear at each side of the screen, in all. */
const EDGE = 8;
/** One row while at least this much of every tile shows (px). */
export const FINGER = 24;
/** Below this the suit in the middle of a tile no longer reads from its left part. */
const SUIT = 34;

export interface HandFan { pitch: number; rows: 1 | 2; corners: boolean; front: number }

/** How `n` tiles stand in a window `w` x `h` px, or null when they fit side by side. `front`: the first tile of the front row. */
export function handFan(n: number, w: number, h: number): HandFan | null {
  const gap = w < 360 && h < 844 ? 2 : 5; // (.hand's own gap: style.css, short-phone.css)
  const room = w - EDGE;
  if (w > 640 || n * TILE + (n - 1) * gap <= room) return null;
  const step = (k: number) => Math.min(TILE, (room - TILE) / (k - 1));
  const one = (room - TILE) / (n - 1);
  if (one >= FINGER) return { pitch: one, rows: 1, corners: one < SUIT, front: n };
  const front = Math.ceil(n / 2);
  return { pitch: step(front), rows: 2, corners: true, front };
}

/** The corner a covered tile shows: its number over a small mark of its suit. Decorative: the tile's own label says it. */
export const cornerHtml = (s: TileSpec): string => `<i class="corner ${cornerClass(s)}" aria-hidden="true"></i>`;
