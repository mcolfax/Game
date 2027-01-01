// Every Fortune is seen to happen (picked from the Fortune effects board; docs/design-language.md lists the picks).
// The run changes and is saved first and only the picture waits: the tiles are copied before the Fortune is used
// (captureFortune), the copies change on a stage over the page (play), and the page is redrawn when they have.
// In a booster pack, and for the Bronze Mirror anywhere, the tiles step forward to the middle; in the hand they change
// where they stand. Motion Off plays nothing: play() returns the result to say.
import type { PatternId, RunState, Tile } from '../game/types';
import { FORTUNE_BY_ID } from '../game/fortunes';
import { patternValue, PATTERNS } from '../game/patterns';
import { handFace, suitHidden } from '../game/run';
import { SPIRIT_BY_ID } from '../game/spirits';
import { WAGER_BY_ID, wagerNow, wagerPay } from '../game/wagers';
import { artImg, artUrl } from './art';
import { fortuneResult, resultNote, tileChanged, unseenResult } from './fortune-result';
import { centre, FxStage, IN, middleZ, OUT, POP, spot, type Actor, type TileActor } from './fx-stage';
import { motion } from './motion';

const GAP = 16;
/** A tile's art pixel stepped forward, in whole CSS px: about twice what it was, as far as `n` of them fit the screen. */
export function forwardPixel(source: number, n: number, screenW: number, screenH: number): number {
  const fitW = (screenW * 0.9 - (n - 1) * GAP) / (n * 28), fitH = (screenH * 0.4) / 30;
  return Math.max(1, Math.floor(Math.min(Math.max(2, Math.round(source * 2)), fitW, fitH)));
}

/** Each material's own colours: the front of the change, and its sparks. */
const PAINT: Record<string, { edge: string; cols: string[] }> = {
  ink_brush: { edge: '#4a4470', cols: ['#1d1a2d', '#4a4470', '#8f88c4'] },
  ember_coal: { edge: '#ffb060', cols: ['#ff7a2a', '#ffd98a', '#e5533a'] },
  glass_bead: { edge: '#ffffff', cols: ['#cfe6f7', '#ffffff', '#9bbbd6'] },
  dice_brush: { edge: '#9fe0a8', cols: ['#2f9e5e', '#9fe0a8', '#e3f2d4'] },
  iron_filings: { edge: '#eef1f6', cols: ['#9aa1b0', '#5b6273', '#eef1f6'] },
  root_water: { edge: '#8fb56a', cols: ['#5d7f3c', '#8fb56a', '#c8f0a0'] },
  gold_leaf: { edge: '#fff3c4', cols: ['#f1cf73', '#fff3c4', '#d9a53a'] },
  moon_dye: { edge: '#8fb0ff', cols: ['#4a6fd0', '#8fb0ff'] },
  coin_dye: { edge: '#ffd98a', cols: ['#e8b04a', '#ffd98a'] },
  knot_dye: { edge: '#8ff0cf', cols: ['#3fae8c', '#8ff0cf'] },
  vermilion_stamp: { edge: '', cols: ['#d8432f', '#ff8a6e'] },
  gold_stamp: { edge: '', cols: ['#e8b04a', '#ffe39a'] },
  jade_stamp: { edge: '', cols: ['#3fae8c', '#8ff0cf'] },
  indigo_stamp: { edge: '', cols: ['#6a6ee0', '#b4b8ff'] },
};
const CHIPS = ['#f5eedd', '#c9b98f', '#8a7a58'];
const LEAF = ['#5d7f3c', '#8fb56a', '#3f5a28'];
const SHEENS = ['gilt', 'lacquer', 'moonlit', 'eclipse'] as const;

/** A tile on show, as the page draws it. */
const handTile = (id: number) => document.querySelector<HTMLElement>(`[data-hand-tile="${id}"]`);
const packTile = (id: number) => document.querySelector<HTMLElement>(`.pack-dealt [data-tip="tile:${id}"]`);
/** The Fortune slots on show: a pack's own tray when its window has one. */
const slotRect = (i: number): DOMRect | null => {
  const trays = [...document.querySelectorAll<HTMLElement>('.fortune-tray')].filter((t) => t.offsetWidth);
  return trays[trays.length - 1]?.querySelectorAll('.fortune')[i]?.getBoundingClientRect() ?? null;
};

export interface Cast {
  /** Play it, then call `done` (which redraws the page). With Motion off it plays nothing and returns the result to say. */
  play(done: () => void): string | null;
}
interface Ctx {
  id: string; glyph: string; from: DOMRect | null; forward: boolean; hidden: boolean;
  /** The chosen tiles as they looked before and look after (null: destroyed), and where each stood. */
  before: Tile[]; after: (Tile | null)[]; rects: (DOMRect | null)[];
  lines: string[]; note: string;
}

/**
 * Copy what a Fortune is about to change. `held`: it comes from a Fortune slot, not straight out of a pack. `pic` is
 * its picture on the page, which is what flies. Call play() once it has been used.
 */
export function captureFortune(run: RunState, id: string, ids: number[], held: boolean, pic: HTMLElement | null): Cast {
  const from = pic?.getBoundingClientRect() ?? null;
  const def = FORTUNE_BY_ID[id];
  const inPack = run.phase === 'shop';
  const pool = inPack ? run.pack?.dealt ?? [] : run.hand;
  const live = def.target ? ids.map((t) => pool.find((x) => x.id === t)).filter((t): t is Tile => !!t) : [];
  // As the player sees them: a Collector may hide the suits, or dress a Spirit up as a plain tile.
  const seen = (t: Tile): Tile => ({ ...(inPack ? t : handFace(run, t)) });
  const before = live.map(seen), hidden = live.some((t) => suitHidden(run, t));
  const rects = live.map((t) => (inPack ? packTile(t.id) : handTile(t.id))?.getBoundingClientRect() ?? null);
  const was = { gold: run.gold, levels: { ...run.levels }, held: run.fortunes.length, bag: new Set(run.bag.map((t) => t.id)), gained: run.gained?.length ?? 0 };
  const wager = wagerNow(run), pay = wager ? wagerPay(WAGER_BY_ID[wager.id], wager, run) : 0;

  return {
    play(redraw) {
      // (its own picture leaves the slot while the copy is in the air)
      if (motion() !== 'off' && pic) pic.style.visibility = 'hidden';
      const done = () => { if (pic) pic.style.visibility = ''; redraw(); };
      if (def.target) {
        const after = live.map((t) => (run.bag.some((b) => b.id === t.id) ? seen(t) : null));
        const lines = hidden ? unseenResult(id, after) : fortuneResult(before, after);
        const note = hidden ? '' : resultNote(before, after);
        if (motion() === 'off') return lines.join('<br>');
        void guard(onTiles({ id, glyph: def.glyph, from, forward: inPack || id === 'mirror', hidden, before, after, rects, lines, note }, done), done);
        return null;
      }
      const act = ((): { say: string; show: (s: FxStage, it: () => Actor, home: () => void) => Promise<void> } | null => {
        switch (id) {
          case 'star_shower': return starsAct(run, was.levels);
          case 'coin_toss': { const gain = Math.min(15, was.gold); return { say: `+$${gain}`, show: (s, it) => purse(s, it(), was.gold, was.gold + gain) }; }
          case 'tea_leaves': {
            // They follow the Fortunes still held (the one used has left its slot); one the Fox sends back comes after them.
            const n = run.fortunes.length - ((run.gained ?? []).slice(was.gained).filter((g) => g.f).length), first = was.held - (held ? 1 : 0);
            return cardsAct(run.fortunes.slice(first, n).map((f, i) => ({ f, slot: first + i })), LEAF);
          }
          case 'sand_glass': return { say: '+1 Tally this round', show: (s, it, home) => counter(s, it(), 'Tallies', run.talliesLeft - 1, 1, home) };
          case 'kindling': return { say: '+2 Burns this round', show: (s, it, home) => counter(s, it(), 'Burns', run.burnsLeft - 2, 2, home) };
          case 'lantern_call': { const t = run.bag.find((b) => b.spirit && !was.bag.has(b.id)); return t ? { say: `${SPIRIT_BY_ID[t.spirit!.id].name} joins you`, show: (s, it, home) => lantern(s, it(), t, home) } : null; }
          case 'marked_coin': return wager ? { say: 'Win the wager and it pays double', show: (s, it, home) => marked(s, it(), WAGER_BY_ID[wager.id].name, pay, wagerPay(WAGER_BY_ID[wager.id], wager, run), home) } : null;
          case 'bookies_whistle': return { say: 'Glim will make an extra visit', show: (s, it) => whistle(s, it()) };
        }
        return null;
      })();
      if (!act) { done(); return null; }
      if (motion() === 'off') return act.say;
      void guard(overlay(id, def.glyph, from, act.show, done), done);
      return null;
    },
  };
}

/** Never leave the game behind the curtain: whatever goes wrong in a picture, the page is drawn. */
async function guard(p: Promise<void>, done: () => void): Promise<void> {
  try { await p; } catch (e) { console.error(e); document.querySelectorAll('.sf-fx').forEach((n) => n.remove()); done(); }
}

// ---------------------------------------------------------------- Fortunes that change tiles

async function onTiles(c: Ctx, done: () => void): Promise<void> {
  const n = c.before.length, source = (c.rects.find((r) => r?.width)?.width ?? 56) / 28;
  // No tile on the page to start from (it should never be): step forward instead, which needs none.
  const forward = c.forward || c.rects.some((r) => !r?.width);
  const w = forward ? forwardPixel(source, n, innerWidth, innerHeight) * 28 : c.rects[0]!.width, h = (w * 30) / 28;
  const s = new FxStage(w / 56), ids = c.before.map((t) => t.id);
  const page = (id: number) => (handTile(id) ?? packTile(id));
  const at = c.before.map((_, i) => (forward ? { x: innerWidth / 2 + (i - (n - 1) / 2) * (w + GAP), y: innerHeight / 2 - h * 0.2 } : centre(c.rects[i]!)));
  for (const id of ids) { const el = page(id); if (el) el.style.visibility = 'hidden'; }
  const shade = forward ? s.shade() : null;
  const tiles = c.before.map((t, i) => {
    const r = c.rects[i], from = r?.width ? { ...centre(r), s: r.width / w } : { ...at[i], s: 0.6 };
    return s.tile(t, from.x, from.y, w, c.hidden, forward ? from : {});
  });
  s.sound('select');
  if (forward) {
    if (s.soft) for (const [i, el] of tiles.entries()) { el._p = { ...el._p, ...at[i], s: 1, o: 0 }; void s.to(el, { o: 1 }, 240); }
    else tiles.forEach((el, i) => void s.to(el, { ...at[i], s: 1 }, 320, POP));
    await s.wait(380);
  }
  await change(s, c, tiles);

  const top = Math.min(...at.map((p) => p.y)) - h / 2, mid = at.reduce((a, p) => a + p.x, 0) / n;
  const say = s.say(c.lines, mid, forward ? at[0].y + h / 2 + 14 : top - 10, c.note, forward ? 1 : -1);
  await s.read(1100 + (c.lines.length - 1) * 450 + (c.note ? 250 : 0));

  // The page is drawn as it now is, and the copies go to where the tiles are.
  const closed = s.hurry;
  s.release();
  for (const id of ids) { const el = page(id); if (el) el.style.visibility = ''; }
  done();
  if (closed) { s.remove(); return; }
  if (shade) void s.to(shade, { o: 0 }, 260);
  void s.to(say, { o: 0 }, 160);
  const bag = spot('.mkt-bag', '.bag-btn');
  let flew = false;
  await Promise.all(tiles.map((el, i) => {
    if (!c.after[i]) return s.to(el, { o: 0 }, 1);
    const home = page(ids[i]);
    const r = home?.getBoundingClientRect();
    if (!r?.width) { flew = true; return s.home(el, bag, 360, 30); }
    if (s.soft) return s.to(el, { o: 0 }, 200);
    home!.style.visibility = 'hidden';
    return s.to(el, { ...centre(r), s: r.width / w }, 220).then(() => { home!.style.visibility = ''; });
  }));
  if (flew) s.sound('draw');
  s.remove();
}

/** The change itself: each kind of Fortune does its own work, on tiles standing at `el._p`. */
async function change(s: FxStage, c: Ctx, tiles: TileActor[]): Promise<void> {
  const z = s.z, go = tiles.map((el, i) => ({ el, a: c.before[i], b: c.after[i] })).filter((g) => !g.b || c.hidden || tileChanged(g.a, g.b));
  const from = c.from?.width ? centre(c.from) : { x: innerWidth / 2, y: innerHeight + 40 };
  const item = () => s.item('fortune', c.id, c.glyph, from.x, from.y);
  const group = FORTUNE_BY_ID[c.id].group;
  if (c.id === 'ash') {
    const it = item(), p = go[0]?.el._p;
    if (p) await s.arc(it, { x: p.x - 30 * z, y: p.y - 56 * z }, 320, 10);
    if (p) s.sparks(p.x, p.y - 36 * z, ['#8d8798', '#c9c2d4'], 12, 46, 24);
    void s.gone(it);
    s.sound('burn');
    await Promise.all(go.map(({ el }, i) => s.wait(i * 140).then(() => s.crumble(el))));
  } else if (c.hidden && c.id !== 'chisel') {
    // A Collector hides the suits: every tile gets the same plain sweep, whatever happened to it.
    s.sound('spirit');
    for (const g of go) if (g.b) await s.morph(g.el, g.b, { edge: '#c9c2d4' });
  } else if (group === 'Brush') {
    const it = item(), { edge, cols } = PAINT[c.id];
    for (const { el, b } of go) {
      const { x, y } = el._p;
      await s.arc(it, { x: x - 36 * z, y: y - 18 * z, r: -14 }, it._p.r ? 110 : 320, it._p.r ? 0 : 20);
      s.sound('draw', 2);
      void s.to(it, { x: x + 32 * z, r: 14 }, 380, 'linear');
      await s.morph(el, b!, { by: 'lr', ms: 380, edge });
      s.sparks(x, y, cols, 8);
    }
    s.sound('place');
    void s.gone(it);
  } else if (group === 'Dye') {
    const { edge } = PAINT[c.id];
    s.sound('spirit');
    await Promise.all(go.map(({ el, b }) => { s.ring(el._p.x, el._p.y, edge); return s.morph(el, b!, { by: 'out', ms: 460, edge }); }));
  } else if (group === 'Stamp') {
    const it = item(), { cols } = PAINT[c.id];
    for (const { el, b } of go) {
      const { x, y } = el._p, cx = x + 20 * z, cy = y - 23 * z;
      await s.arc(it, { x: cx, y: cy - 69 * z, s: 1.2 }, 340, 20);
      await s.wait(110);
      await s.to(it, { y: cy - 20 * z, s: 1 }, 120, IN);
      s.sound('register');
      s.show(el, b!);
      s.jolt(6);
      s.sparks(cx, cy, cols, 12, 40);
      await s.to(el, { y: y + 6 * z, s: 0.92 }, 60);
      await s.wait(130);
      void s.to(el, { y, s: 1 }, 240, POP);
      await s.to(it, { y: cy - 93 * z, o: 0 }, 260);
    }
    it.remove();
  } else if (c.id === 'chisel') {
    const it = item();
    for (const { el, b } of go) {
      const { x, y } = el._p;
      await s.arc(it, { x: x - 26 * z, y: y - 38 * z, r: -25 }, 260, 14);
      for (let tap = 0; tap < 2; tap++) {
        await s.to(it, { x: x - 16 * z, y: y - 26 * z, r: 8 }, 80, IN);
        s.sound('place');
        s.sparks(x - 18 * z, y - 18 * z, CHIPS, 7, 34, 10);
        if (!tap) { void s.shake(el, 2, 120); await s.to(it, { x: x - 26 * z, y: y - 38 * z, r: -25 }, 120); } else if (s.soft) await s.morph(el, b!); else { s.show(el, b!); void s.pop(el, 1.16); }
      }
      await s.wait(160);
    }
    void s.gone(it);
  } else if (c.id === 'moonlight' && go.length) {
    const { el, b } = go[0], { x, y } = el._p, it = item(), last = SHEENS.indexOf(b!.edition as (typeof SHEENS)[number]);
    await s.arc(it, { x, y: y - 76 * z }, 340, 10);
    // Quick, then slow, and it stops on yours. (Flashing by, so not under Reduced motion.)
    if (!s.soft) for (let i = 0; i < 8 && !s.hurry; i++) { s.show(el, { ...b!, edition: SHEENS[(last + 8 - (8 - i) + 4) % 4] }); s.sound('chips', i); await s.wait(70 + i * i * 4.4); }
    if (s.soft) await s.morph(el, b!); else s.show(el, b!);
    s.sound('unlock');
    s.ring(x, y);
    s.sparks(x, y, ['#ffffff', '#ffd98a'], 14);
    void s.gone(it);
    await s.pop(el, 1.22);
  } else {
    // The Bronze Mirror, and anything new: the next face sweeps across.
    for (const { el, b } of go) { s.sound('spirit'); if (b) await s.morph(el, b); else await s.crumble(el); s.ring(el._p.x, el._p.y); await s.pop(el, 1.1); }
  }
}

// ---------------------------------------------------------------- Fortunes that act on the run

/** One that needs no tile: its picture lifts off from where it was, its scene plays, and the page is redrawn.
 *  A scene calls `home` when it is ready for the page behind it to change; otherwise that happens at its end. */
async function overlay(id: string, glyph: string, from: DOMRect | null, show: (s: FxStage, it: () => Actor, home: () => void) => Promise<void>, done: () => void): Promise<void> {
  const s = new FxStage(middleZ()), p = from?.width ? centre(from) : { x: innerWidth / 2, y: innerHeight / 2 };
  let drawn = false;
  const home = () => { if (drawn) return; drawn = true; s.release(); done(); };
  s.sound('spirit');
  await show(s, () => s.item('fortune', id, glyph, p.x, p.y), home);
  home();
  s.remove();
}
const mid = () => ({ x: innerWidth / 2, y: innerHeight / 2 });

const card = (pic: string, name: string, small = '') => `<div class="sf-card"><span class="sf-pic">${pic}</span><b>${name}</b><small>${small}</small></div>`;

/** From one card's middle to the next (.sf-card is min(42vw, 190px) wide). */
const cardGap = () => Math.min(innerWidth * 0.42, 190) + Math.min(60, innerWidth * 0.04);

/** Two patterns level up: a card each, and a star falls into each of them. */
function starsAct(run: RunState, was: Record<PatternId, number>) {
  const up = (Object.keys(run.levels) as PatternId[]).filter((p) => run.levels[p] > was[p]);
  return {
    say: up.map((p) => `${PATTERNS[p].name} is now level ${run.levels[p]}`).join('<br>'),
    show: async (s: FxStage, it: () => Actor) => {
      const shade = s.shade(0.7), { x, y } = mid(), z = s.z;
      void s.gone(it());
      const cards = up.map((p, i) => ({ p, el: s.put(card(artImg('star', p), PATTERNS[p].name, `Level ${was[p]}`), x + (i - (up.length - 1) / 2) * cardGap(), y, { s: 0.4, o: 0 }) }));
      await Promise.all(cards.map((c) => s.to(c.el, { s: 1, o: 1 }, 260, POP)));
      for (const { p, el } of cards) {
        const a = patternValue(p, was[p]), b = patternValue(p, run.levels[p]), top = el._p.y - 40 * z;
        const star = s.put('<i class="sf-star"></i>', el._p.x + 90 * z, -20, { s: z * 0.9 });
        if (s.soft) star.remove(); else await s.to(star, { x: el._p.x, y: top, r: 180 }, 340, IN);
        star.remove();
        s.sound('mult', 8);
        s.ring(el._p.x, top);
        s.sparks(el._p.x, top, undefined, 12);
        el.classList.add('lit');
        el.querySelector('small')!.innerHTML = `Level ${was[p]} → ${run.levels[p]}<br>+${b.chips - a.chips} Chips · +${b.mult - a.mult} Mult`;
        void s.pop(el, 1.12);
        await s.wait(260);
      }
      await s.read(1300);
      if (s.hurry) return;
      void s.to(shade, { o: 0 }, 380);
      const at = spot('[data-act="patterns"]');
      await Promise.all(cards.map((c) => s.home(c.el, at, 380, 10)));
    },
  };
}
/** The Star Tag levels patterns too. */
export function playStars(run: RunState, was: Record<PatternId, number>, done: () => void): string | null {
  const a = starsAct(run, was);
  if (motion() === 'off') return a.say;
  void guard(overlay('star_shower', '✵', null, a.show, done), done);
  return null;
}

/** New Fortunes, face down, turned over in the middle and dropped into their slots. */
function cardsAct(made: { f: string; slot: number }[], sparks: string[]) {
  const names = made.map(({ f }) => FORTUNE_BY_ID[f].name);
  return {
    say: `New Fortune${names.length > 1 ? 's' : ''}: ${names.join(', ')}`,
    show: async (s: FxStage, it: () => Actor) => {
      const shade = s.shade(0.7), cup = it(), { x, y } = mid();
      await s.arc(cup, { x, y }, 300, 10);
      s.sparks(x, y, sparks, 12);
      void s.gone(cup);
      const cards = made.map(({ f }, i) => ({ f, el: s.put('<div class="sf-card back"><span class="sf-pic"></span><b>&nbsp;</b><small>&nbsp;</small></div>', x, y, { s: 0.5, o: s.soft ? 0 : 1 }), to: x + (i - (made.length - 1) / 2) * cardGap() }));
      await Promise.all(cards.map((c) => s.to(c.el, { x: c.to, s: 1, o: 1 }, 260, POP)));
      for (const [i, c] of cards.entries()) {
        const d = FORTUNE_BY_ID[c.f];
        s.sound('packLand', i);
        await s.to(c.el, { sx: 0.02 }, 120, IN);
        c.el.classList.remove('back');
        c.el.innerHTML = `<span class="sf-pic">${artImg('fortune', c.f) || d.glyph}</span><b>${d.name}</b><small>${d.desc}</small>`;
        await s.to(c.el, { sx: 1 }, 200, POP);
      }
      await s.read(1700);
      if (s.hurry) return;
      void s.to(shade, { o: 0 }, 340);
      await Promise.all(cards.map((c, i) => s.home(c.el, slotRect(made[i].slot), 340, 20)));
      s.hurry = false;
      s.sound('place');
    },
  };
}
/** The Fortune Tag makes them too. */
export function playNewFortunes(run: RunState, was: number, done: () => void): string | null {
  const a = cardsAct(run.fortunes.slice(was).map((f, i) => ({ f, slot: was + i })), ['#3fae8c', '#8ff0cf']);
  if (motion() === 'off') return a.say;
  void guard(overlay('tea_leaves', '❦', null, async (s, _it, home) => a.show(s, () => { const el = s.put('<i></i>', mid().x, mid().y); return el; }).then(home), done), done);
  return null;
}

/** The purse grows, counts up, and settles. */
async function purse(s: FxStage, it: Actor, from: number, to: number): Promise<void> {
  const el = document.querySelector<HTMLElement>('#gold') ?? document.querySelector<HTMLElement>('.purse');
  const r = el?.getBoundingClientRect(), p = r?.width ? centre(r) : mid();
  await s.arc(it, { ...p, s: 0.5 }, 320, 20);
  it.remove();
  s.sparks(p.x, p.y);
  const big = s.put(`<div class="sf-plate sf-gold">$${from}</div>`, p.x, p.y, { s: 0.7 });
  const w = big.offsetWidth * 0.8 + 8, h = big.offsetHeight * 0.8 + 8;
  const spot1 = { x: Math.max(w, Math.min(innerWidth - w, p.x)), y: Math.max(h, Math.min(innerHeight - h, p.y)) };
  await s.to(big, { ...spot1, s: 1.5 }, 160);
  const say = s.say([`+$${to - from}`], spot1.x, spot1.y + (spot1.y > innerHeight - 90 ? -62 : 62));
  const steps = Math.min(12, to - from);
  for (let i = 1; i <= steps; i++) { big.textContent = `$${Math.round(from + ((to - from) * i) / steps)}`; s.sound('coin', i); await s.wait(520 / steps); }
  await s.read(800);
  if (s.hurry) return;
  void s.to(say, { o: 0 }, 160);
  await s.to(big, { ...p, s: 0.7, o: s.soft ? 0 : 1 }, 180);
}

/** The Tallies or Burns counter steps forward, and its new marks drop in there. */
async function counter(s: FxStage, it: Actor, label: 'Tallies' | 'Burns', had: number, add: number, home: () => void): Promise<void> {
  const num = document.querySelector<HTMLElement>(label === 'Tallies' ? '.c-tally' : '.c-burn'), r = num?.parentElement?.getBoundingClientRect();
  const { x, y } = mid(), from = r?.width ? centre(r) : { x, y };
  const shade = s.shade(0.7), cls = label === 'Tallies' ? 'tally' : 'burn', cols = label === 'Tallies' ? ['#4cc7a0', '#b0f0d8'] : ['#e5533a', '#ffd98a'];
  const mark = '<i></i>';
  const el = s.put(`<div class="sf-plate sf-count ${cls}"><span>${label}</span><span class="marks">${had <= 6 ? mark.repeat(Math.max(0, had)) : ''}</span><b>${had}</b></div>`, from.x, from.y, { s: 0.6, o: s.soft ? 0 : 1 });
  void s.gone(it);
  await s.to(el, { x, y, s: Math.min(1.6, (innerWidth * 0.85) / el.offsetWidth), o: 1 }, 280, POP);
  for (let i = 1; i <= add; i++) {
    if (had <= 6) el.querySelector('.marks')!.insertAdjacentHTML('beforeend', mark);
    el.querySelector('b')!.textContent = String(had + i);
    if (label === 'Tallies') s.sound('chips', 4); else s.sound('fire', 1);
    s.sparks(x, y, cols, 12);
    await s.pop(el, 1.12);
  }
  const say = s.say([`+${add} ${label === 'Tallies' ? 'Tally' : 'Burns'} this round`], x, y + el.offsetHeight * 0.8 + 40);
  await s.read(900);
  if (s.hurry) return;
  home();
  void s.to(shade, { o: 0 }, 240);
  void s.to(say, { o: 0 }, 160);
  await s.to(el, { ...from, s: 0.6, o: s.soft ? 0 : 0.6 }, 260);
}

/** A Spirit steps out of the lantern's light, and waits for you to have read it. */
async function lantern(s: FxStage, it: Actor, t: Tile, home: () => void): Promise<void> {
  const { x, y: my } = mid(), z = s.z, y = my - 40 * z, d = SPIRIT_BY_ID[t.spirit!.id], w = Math.round(3 * Math.min(z, 1.7)) * 28;
  const shade = s.shade();
  await s.arc(it, { x, y, s: 1.5 }, 420, 10);
  s.sound('spirit');
  const glow = s.put(`<i class="sf-glow" style="width:${190 * z}px;height:${190 * z}px"></i>`, x, y, { o: 0, s: 0.4 });
  await s.to(glow, { o: 1, s: 1 }, 320);
  const el = s.tile(t, x, y, w, false, { s: 0.3, o: 0 });
  void s.gone(it);
  await s.to(el, { s: 1, o: 1 }, 300, POP);
  s.sound('unlock');
  s.sparks(x, y, undefined, 14);
  const say = s.say([`${d.name} joins you`], x, y + w * 0.75 + 46, `${d.desc(t.spirit!.level, t.spirit!.n)}<br><em>${matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click or press a key'} to go on</em>`);
  await s.read(1e7);
  s.hurry = false; // the press that ends the reading is not one that skips the way home
  home();
  void s.gone(say);
  void s.to(glow, { o: 0 }, 260);
  void s.to(shade, { o: 0 }, 300);
  s.sound('draw');
  await s.home(el, spot(`[data-act="spirit-slot"][data-id="${t.id}"]`, '.bag-btn', '.mkt-bag'), 400, 20);
}

/** The coin lands on Glim's slip, and what it pays doubles. */
async function marked(s: FxStage, it: Actor, name: string, from: number, to: number, home: () => void): Promise<void> {
  const shade = s.shade(0.7), { x, y } = mid(), z = s.z;
  const slip = s.put(`<div class="sf-slip"><span>${name}</span>pays <b>$${from}</b></div>`, x, y, { s: 0.8, o: 0 });
  await s.to(slip, { s: 1, o: 1 }, 220, POP);
  it.style.zIndex = '3';
  const cx = x + slip.offsetWidth / 2 + 8 * z;
  await s.arc(it, { x: cx, y }, 400, 40);
  s.sound('tossLand');
  s.jolt(3);
  s.sparks(cx, y);
  await s.to(it, { s: 0.75, r: -14 }, 120);
  const b = slip.querySelector('b')!;
  for (let i = from + 1; i <= to; i++) { b.textContent = `$${i}`; s.sound('coin', i - from); await s.wait(Math.min(45, 500 / (to - from))); }
  b.classList.add('up');
  void s.pop(slip, 1.08);
  const say = s.say(['Win it and it pays double'], x, y + slip.offsetHeight / 2 + 44);
  await s.read(1200);
  if (s.hurry) return;
  home();
  void s.to(shade, { o: 0 }, 300);
  void s.to(say, { o: 0 }, 160);
  void s.to(it, { o: 0 }, 260);
  await s.home(slip, spot('.wg-slip'), 340, 10);
}

/** Notes go off the edge of the screen, and Glim leans in to answer. */
async function whistle(s: FxStage, it: Actor): Promise<void> {
  const shade = s.shade(0.6), { x, y } = mid(), z = s.z, size = 104 * Math.max(1, Math.round(z));
  await s.arc(it, { x: x - 90 * z, y }, 300, 20);
  s.sound('toss');
  void s.shake(it, 4, 400);
  if (!s.soft) for (let i = 0; i < 4 && !s.hurry; i++) {
    const n = s.put(`<i class="sf-note">${i % 2 ? '♫' : '♪'}</i>`, x - 66 * z, y - 10 * z);
    void s.arc(n, { x: innerWidth + 40, y: y - (40 - i * 12) * z }, 620, 30 + i * 8).then(() => n.remove());
    await s.wait(120);
  }
  await s.wait(300);
  const u = artUrl('glim', 'glad');
  const glim = s.put(u ? `<img class="sf-glim" src="${u}" alt="" style="width:${size}px;height:${size}px">` : '<i></i>', innerWidth + size, y, { o: s.soft ? 0 : 1 });
  await s.to(glim, { x: Math.min(innerWidth - size * 0.45, x + 100 * z), r: -6, o: 1 }, 320, POP);
  s.say(['“I heard that.”'], Math.min(innerWidth - 110, x + 40 * z), y - size / 2 - 24);
  s.say(['Glim will make an extra visit'], x, y + size / 2 + 34);
  await s.read(1500);
  if (s.hurry) return;
  void s.to(shade, { o: 0 }, 240);
  await s.to(glim, { x: innerWidth + size, o: s.soft ? 0 : 1 }, 260, OUT);
}
