// A Fortune used on tiles inside a booster pack, "Step forward" (picked from the Fortune effects board): the window
// dims, the chosen tiles come to the middle at a large size, change there one art pixel at a time, hold with the result
// written under them, then drop into the Bag as the window closes (or back into the row, when the pack has picks left).
// The run changes and is saved first; only the picture waits. So the tiles are copied before the Fortune is used
// (captureForward) and the copies are what changes on screen (play).
// A tap or a key jumps to the result; another closes it. Reduced motion: soft fades only. Off: the result is just said.
import type { RunState, Tile } from '../game/types';
import { artMask } from './burn-fx';
import { sfx } from './audio';
import { tileHtml } from './components';
import { fortuneResult, tileChanged } from './fortune-result';
import { beat, FRAME, motion } from './motion';
import { stageScale } from './stage';

const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const TW = 28, TH = 30; // a tile's art grid (pixel-tiles.ts)
const STEPS = 9, FRONT = 0.13;
const GAP = 16;
/** Two presses closer than this are one double tap: the press on Use must not also skip what it started. */
const DOUBLE_TAP = 300;

/** When each art pixel turns: 0 first (left) to 1 last, dithered so the front is ragged. */
const order = (x: number, y: number) => (x / TW) * 0.85 + (B4[y % 4][x % 4] / 16) * 0.15;

/** The tile's art pixel on the big stage, in whole CSS px: about twice what it was, as far as `n` of them fit the screen. */
export function forwardPixel(source: number, n: number, screenW: number, screenH: number): number {
  const fitW = (screenW * 0.9 - (n - 1) * GAP) / (n * TW), fitH = (screenH * 0.4) / TH;
  return Math.max(1, Math.floor(Math.min(Math.max(2, Math.round(source * 2)), fitW, fitH)));
}

const sourceOf = (id: number) => document.querySelector<HTMLElement>(`.pack-dealt [data-tip="tile:${id}"]`);

export interface Forward {
  /** Play it, then call `done` (which redraws the page). With Motion off it plays nothing and returns the result to say. */
  play(done: () => void): string | null;
}

/** Copy the chosen tiles as they are now, before the Fortune is used. Null when there is nothing to show. */
export function captureForward(run: RunState, ids: number[]): Forward | null {
  const live = ids.map((id) => run.pack?.dealt.find((t) => t.id === id)).filter((t): t is Tile => !!t);
  if (!live.length) return null;
  const before = live.map((t) => ({ ...t }));
  return {
    play(done) {
      const after = live.map((t) => (run.bag.some((b) => b.id === t.id) ? t : null));
      const lines = fortuneResult(before, after);
      if (motion() === 'off') return lines.join('<br>');
      void show(before, after, lines, done);
      return null;
    },
  };
}

async function show(before: Tile[], after: (Tile | null)[], lines: string[], done: () => void): Promise<void> {
  const full = motion() === 'full';
  const from = before.map((t) => sourceOf(t.id));
  const rects = from.map((el) => el?.getBoundingClientRect() ?? null);
  const u = forwardPixel((rects.find((r) => r?.width)?.width ?? 56 * stageScale()) / TW, before.length, innerWidth, innerHeight);
  const w = u * TW, h = u * TH;
  const face = (t: Tile) => tileHtml(t, { attrs: `style="--ts:${w}px"` }).replace(/ data-tip="[^"]*"/, '');

  const root = document.createElement('div');
  root.className = 'sf-fx';
  root.innerHTML = `<div class="sf-shade"></div><div class="sf-stage"><div class="sf-tiles" style="gap:${GAP}px" aria-hidden="true">${before.map((a, i) => {
    const b = after[i];
    return `<div class="sf-tile" style="width:${w}px;height:${h}px"><div class="sf-old">${face(a)}</div>${b && tileChanged(a, b) ? `<div class="sf-new">${face(b)}</div>` : ''}<canvas width="${TW}" height="${TH}"></canvas></div>`;
  }).join('')}</div><div class="sf-say" role="status"></div></div>`;
  document.body.appendChild(root);
  const $$ = (s: string) => Array.from(root.querySelectorAll<HTMLElement>(s));
  const shade = $$('.sf-shade')[0], tiles = $$('.sf-tile'), say = $$('.sf-say')[0];

  // A press hurries the part that is playing: the change jumps to its result, and the result closes.
  let hurry = false, wake = () => {}, last = performance.now();
  const press = () => {
    if (performance.now() - last < DOUBLE_TAP) return;
    last = performance.now();
    hurry = true;
    for (const a of root.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().iterations !== Infinity) a.finish();
    wake();
  };
  const key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (!e.repeat) press();
  };
  addEventListener('keydown', key, true);
  root.addEventListener('click', press);
  const wait = (ms: number) => (hurry ? Promise.resolve() : new Promise<void>((res) => { const t = setTimeout(res, ms); wake = () => { clearTimeout(t); res(); }; }));
  const play = (el: Element, kf: Keyframe[], ms: number, easing = 'ease-out') => { if (!hurry) el.animate(kf, { duration: ms, easing, fill: 'backwards' }); };

  /** The transform that puts a big tile over a place on the page. */
  const over = (el: HTMLElement, r: DOMRect) => {
    const b = el.getBoundingClientRect();
    return `translate(${r.left + r.width / 2 - b.left - b.width / 2}px, ${r.top + r.height / 2 - b.top - b.height / 2}px) scale(${r.width / b.width})`;
  };

  /** Turn one tile from its old face to its new one (or to nothing), left to right with a bright front. */
  const change = async (el: HTMLElement, gone: boolean) => {
    const old = el.querySelector<HTMLElement>('.sf-old')!, now = el.querySelector<HTMLElement>('.sf-new'), cv = el.querySelector('canvas')!;
    if (!now && !gone) return;
    if (gone) sfx.burn(); else sfx.place();
    if (full) {
      const g = cv.getContext('2d')!;
      const mask = (m: HTMLElement, keep: (x: number, y: number) => boolean) => {
        const url = `url(${artMask(keep, w, h)})`;
        m.style.setProperty('-webkit-mask', `${url} 0 0 / 100% 100%`);
        m.style.setProperty('mask', `${url} 0 0 / 100% 100%`);
      };
      for (let i = 1; i < STEPS && !hurry; i++) {
        const p = (i / STEPS) * (1 + FRONT);
        mask(old, (x, y) => p - order(x, y) <= FRONT);
        if (now) { mask(now, (x, y) => p - order(x, y) > FRONT); now.style.visibility = 'visible'; }
        g.clearRect(0, 0, TW, TH);
        g.fillStyle = gone ? '#c9c2d4' : '#ffd98a';
        // (not on the tile's outermost pixels, so the front keeps to its shape)
        for (let y = 1; y < TH - 1; y++) for (let x = 1; x < TW - 1; x++) { const d = p - order(x, y); if (d > 0 && d <= FRONT) g.fillRect(x, y, 1, 1); }
        await wait(beat(FRAME * 0.6));
      }
      g.clearRect(0, 0, TW, TH);
      now?.style.removeProperty('mask');
      now?.style.removeProperty('-webkit-mask');
      if (now) play(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: 0.35 }, { transform: 'scale(1)' }], beat(220));
    } else {
      play(old, [{ opacity: 1 }, { opacity: 0 }], beat(350));
      if (now) play(now, [{ opacity: 0 }, { opacity: 1 }], beat(350));
    }
    if (now) now.style.visibility = 'visible';
    old.style.visibility = 'hidden';
    if (!full) await wait(beat(350));
  };

  try {
    // 1. The window dims and the chosen tiles step up to the middle.
    from.forEach((el) => { if (el) el.style.visibility = 'hidden'; });
    sfx.select();
    play(shade, [{ opacity: 0 }, { opacity: 1 }], beat(240));
    tiles.forEach((el, i) => {
      const r = rects[i];
      play(el, full && r ? [{ transform: over(el, r) }, { transform: 'none' }] : [{ opacity: 0 }, { opacity: 1 }], beat(320), full ? 'cubic-bezier(.3,1.4,.5,1)' : 'ease-out');
    });
    await wait(beat(380));
    // 2. They change: one after another, or all together when they are destroyed.
    if (after.some((t) => !t)) await Promise.all(tiles.map((el, i) => change(el, !after[i])));
    else for (const el of tiles) { await change(el, false); await wait(beat(120)); }
    // 3. The result holds long enough to read, whatever was hurried to get here.
    hurry = false;
    say.innerHTML = `<div class="sf-plate">${lines.map((l) => `<div>${l}</div>`).join('')}</div>`;
    play(say, full ? [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0 }, { opacity: 1 }], 200);
    await wait(beat(1100 + (lines.length - 1) * 500));
  } catch (e) {
    console.error(e); // never leave the game behind the curtain
  }
  // 4. The page is drawn as it now is, and the tiles drop to where they live.
  removeEventListener('keydown', key, true);
  root.removeEventListener('click', press); // (it still covers the page until the tiles land, so nothing under them is hovered)
  from.forEach((el) => { if (el) el.style.visibility = ''; });
  done();
  if (hurry) { root.remove(); return; }
  play(shade, [{ opacity: 1 }, { opacity: 0 }], 260);
  shade.style.opacity = '0';
  play(say, [{ opacity: 1 }, { opacity: 0 }], 160);
  say.style.opacity = '0';
  const bag = document.querySelector('.mkt-bag')?.getBoundingClientRect();
  tiles.forEach((el, i) => {
    if (after[i]) {
      const home = sourceOf(before[i].id)?.getBoundingClientRect(), to = home ?? bag;
      if (full && to?.width) {
        // Onto the Bag button it shrinks to the button's height; back in the row it lands at the tile's own size.
        const spot = home ?? new DOMRect(to.left + to.width / 2 - (to.height * TW) / TH / 2, to.top, (to.height * TW) / TH, to.height);
        play(el, [{ transform: 'none', opacity: 1 }, { transform: over(el, spot), opacity: home ? 1 : 0.5 }], 360, 'cubic-bezier(.5,0,.6,1)');
      } else play(el, [{ opacity: 1 }, { opacity: 0 }], 260);
    }
    el.style.opacity = '0';
  });
  if (full && after.some(Boolean)) sfx.draw();
  setTimeout(() => root.remove(), 380);
}
