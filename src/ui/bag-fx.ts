// Tags that change tiles you cannot see (the Leaf Tag, the Wax Tag): the tiles hop out of the Bag button, change in
// front of you, and drop back in. Played before the page moves on to the next round.
import type { Tile } from '../game/types';
import { fortuneResult, tileChanged } from './fortune-result';
import { centre, FxStage, spot } from './fx-stage';
import { motion } from './motion';
import { stageScale } from './stage';

/** Play what changed in the bag, then call `done`. With nothing to show or Motion off it plays nothing and returns the result to say. */
export function playBagChange(before: Tile[], bag: Tile[], done: () => void): string | null {
  const now = new Map(bag.map((t) => [t.id, t]));
  const hit = before.filter((a) => now.has(a.id) && tileChanged(a, now.get(a.id)!)).map((a) => ({ a, b: now.get(a.id)! }));
  const lines = hit.length ? fortuneResult(hit.map((h) => h.a), hit.map((h) => h.b)) : [];
  if (!hit.length || motion() === 'off') return lines.join('<br>');
  void show(hit, lines, done);
  return null;
}

async function show(hit: { a: Tile; b: Tile }[], lines: string[], done: () => void): Promise<void> {
  const n = hit.length, u = Math.max(2, Math.min(Math.round(3 * stageScale()), Math.floor((innerWidth * 0.9 - (n - 1) * 20) / (n * 28))));
  const w = u * 28, h = u * 30, s = new FxStage(w / 56);
  let drawn = false;
  const finish = () => { if (!drawn) { drawn = true; done(); } };
  try {
    const from = spot('.bag-btn', '.mkt-bag'), p = from ? centre(from) : { x: innerWidth / 2, y: innerHeight }, y = innerHeight * 0.42;
    const shade = s.shade(0.7);
    s.sound('draw', 1);
    const els = hit.map(({ a }) => s.tile(a, p.x, p.y, w, false, { s: 0.3, o: s.soft ? 0 : 1 }));
    await Promise.all(els.map((el, i) => s.arc(el, { x: innerWidth / 2 + (i - (n - 1) / 2) * (w + 20), y, s: 1, o: 1 }, 380, 20)));
    for (const [i, el] of els.entries()) {
      const { a, b } = hit[i];
      s.sound(a.seal !== b.seal ? 'register' : 'gold');
      await s.morph(el, b, { ms: 300, edge: '#ffffff' });
      s.sparks(el._p.x, y, ['#f1cf73', '#fff3c4'], 8);
      await s.pop(el, 1.12, 160);
    }
    const say = s.say(lines, innerWidth / 2, y + h / 2 + 34 + lines.length * 14);
    await s.read(1200 + (lines.length - 1) * 450);
    if (!s.hurry) {
      void s.gone(say);
      void s.to(shade, { o: 0 }, 360);
      await Promise.all(els.map((el, i) => s.wait(i * 70).then(() => s.home(el, from, 340, 30))));
      s.sound('place');
    }
    s.release();
    finish();
  } catch (e) { console.error(e); } finally { s.remove(); finish(); }
}
