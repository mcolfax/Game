// Fortunes given by something else (a burned Jade Seal, the Fox, the Cricket, dawn): a leaf flies out of what gave it to
// the Fortune slot, and opens there into the card with its name. It passes over the page and stops no one: no press is
// taken and nothing waits. Also tiles you take flying into the Bag.
import type { RunState, Tile } from '../game/types';
import { FORTUNE_BY_ID } from '../game/fortunes';
import { sfx } from './audio';
import { centre, FxStage, IN, POP, spot } from './fx-stage';
import type { HandRects } from './deal-fx';
import { motion } from './motion';
import { stageScale } from './stage';

let sources: HandRects = new Map();
/** Where the hand's tiles stood before they were burned or scored: what gave the Fortune may be gone once the page is redrawn. */
export function noteSources(at: HandRects): void { sources = at; }

const live = (s: string) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r?.width ? r : null; };

/** After a redraw with the Fortune slots on show: play what has just been given. `say` shows a message (Motion Off). */
export function gainedFx(run: RunState | null, say: (html: string) => void): void {
  const got = run?.gained;
  if (!run || !got?.length) return;
  delete run.gained;
  const at = sources;
  sources = new Map();
  got.forEach((g, i) => {
    const name = g.f ? FORTUNE_BY_ID[g.f].name : '';
    if (motion() === 'off') { say(name ? `<b>${name}</b> from ${g.from}` : `No room for a Fortune from ${g.from}`); return; }
    const cell = g.tile == null ? -1 : run.grid.findIndex((t) => t?.id === g.tile);
    const src = g.uid != null ? live(`.trinket[data-uid="${g.uid}"]`)
      : g.tile != null ? live(`[data-lcell="${cell}"]`) ?? live(`[data-hand-tile="${g.tile}"]`) ?? at.get(g.tile) ?? live(`[data-act="spirit-slot"][data-id="${g.tile}"]`) : null;
    setTimeout(() => void arrive(run, g, name, src), i * 420);
  });
}

async function arrive(run: RunState, g: NonNullable<RunState['gained']>[number], name: string, src: DOMRect | null): Promise<void> {
  const i = run.fortunes[g.slot] === g.f ? g.slot : g.f ? run.fortunes.lastIndexOf(g.f) : -1;
  const slots = [...document.querySelectorAll<HTMLElement>('.fortune-tray')].filter((t) => t.offsetWidth).pop()?.querySelectorAll<HTMLElement>('.fortune');
  const slot = i >= 0 ? slots?.[i] : undefined, tray = slot?.getBoundingClientRect() ?? spot('.fortune-tray');
  const s = new FxStage(Math.max(0.8, stageScale()), true);
  try {
    if (!g.f) { // no room: say so over what would have given it
      const p = src ?? tray;
      if (!p) return;
      sfx.error();
      s.say([`No room for a Fortune`], centre(p).x, p.top - 24, `from ${g.from}`);
      await s.wait(1700);
      return;
    }
    if (!tray) return;
    const to = centre(tray);
    const art = slot?.querySelector<HTMLElement>('.fg');
    if (art) art.style.visibility = 'hidden';
    if (src && !s.soft) {
      const p = centre(src);
      s.sparks(p.x, p.y, ['#3fae8c', '#8ff0cf'], 8);
      s.sound('root');
      const leaf = s.put('<i class="sf-leaf"></i>', p.x, p.y, { s: s.z });
      await s.arc(leaf, { ...to, r: 360 }, 560, 40);
      leaf.remove();
    }
    s.sound('packLand', 2);
    const d = FORTUNE_BY_ID[g.f], size = Math.min(tray.height, 48 * s.z) / s.z;
    const it = s.item('fortune', g.f, d.glyph, to.x, src ? to.y : to.y - 50 * s.z, size);
    it._p.s = src ? 0.3 : 1;
    s.lay(it);
    s.ring(to.x, to.y, '#8ff0cf');
    await s.to(it, { y: to.y, s: 1 }, 240, src ? POP : IN);
    if (art) art.style.visibility = '';
    it.remove();
    s.say([name], to.x, tray.top > 90 ? tray.top - 34 : tray.bottom + 34, `from ${g.from}`);
    await s.wait(1700);
  } finally { s.remove(); }
}

/** A tile just bought or taken from a pack flies from where it lay into the Bag. Call after the redraw. */
export async function intoBag(t: Tile, from: DOMRect | null): Promise<void> {
  const bag = [...document.querySelectorAll<HTMLElement>('.mkt-bag, .bag-btn')].find((b) => b.offsetWidth);
  if (!from?.width || !bag || motion() !== 'full') return;
  const s = new FxStage(from.width / 56, true);
  try {
    const p = centre(from), el = s.tile(t, p.x, p.y, from.width);
    s.sound('draw');
    await s.home(el, bag.getBoundingClientRect(), 420, 40);
    s.sound('place');
    bag.animate([{ transform: 'none' }, { transform: 'scale(1.15)', offset: 0.35 }, { transform: 'none' }], { duration: 260 });
  } finally { s.remove(); }
}
