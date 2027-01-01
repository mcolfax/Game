// Erasing a tile at the Night Market: it steps forward out of the bag and something you never see rubs back and forth
// over it, top to bottom, until nothing is left. (Options 1A and 2A of the "Erase a tile" board.)
import type { Tile } from '../game/types';
import { tileName } from './components';
import { FxStage, centre, POP } from './fx-stage';
import { motion } from './motion';
import { stageScale } from './stage';

/** Play it over the open window, then call `done` to draw the market. With Motion off it plays nothing and returns the result to say. */
export function playErase(t: Tile, from: HTMLElement | null, done: () => void): string | null {
  const said = `${tileName(t)} erased`, note = 'gone from your bag';
  if (motion() === 'off') return `${said}, ${note}`;
  void show(t, from, said, note, done);
  return null;
}

async function show(t: Tile, from: HTMLElement | null, said: string, note: string, done: () => void): Promise<void> {
  const u = Math.max(3, Math.min(Math.round(4 * stageScale()), Math.floor(innerHeight * 0.4 / 30))), w = u * 28, h = u * 30;
  const s = new FxStage(w / 56);
  let drawn = false;
  const finish = () => { if (!drawn) { drawn = true; done(); } };
  try {
    const r = from?.getBoundingClientRect(), x = innerWidth / 2, y = innerHeight * 0.42, p = r?.width ? centre(r) : { x, y };
    if (from) from.style.opacity = '0'; // (not `visibility`: it may hold the keyboard's focus)
    const shade = s.shade();
    s.sound('place');
    const el = s.tile(t, s.soft ? x : p.x, s.soft ? y : p.y, w, false, { s: (r?.width || w) / w, o: s.soft ? 0 : 1 });
    await s.to(el, { x, y, s: 1, o: 1 }, 280, POP);
    await s.wait(90);
    const sweep = await s.rub(el);
    void sweep();
    const say = s.say([said], x, y + h / 2 + 14, note, 1);
    await s.read(1300);
    void s.gone(say);
    await s.to(shade, { o: 0 }, 240);
    s.release();
    finish();
    if (!s.soft) document.querySelector('.mkt-bag')?.animate([{ transform: 'none' }, { transform: 'scale(1.15)', offset: 0.35 }, { transform: 'none' }], { duration: 260 });
  } catch (e) { console.error(e); } finally { s.remove(); finish(); }
}
