// Tally effects: the beats that give a Tally its weight. Each one is stepped pixel motion on the shared frame
// clock (motion.ts), aimed at positions taken once at the start of the Tally (rects.ts).
//   - Anticipation: a line's tiles hop in turn as the thread reaches them.
//   - Hit-stop: a ×Mult source flashes white for two frames while everything else holds still.
//   - Odometer: the total rolls in on digit reels.
//   - Coins: the Tally's gold arcs into the purse, which counts up coin by coin.
import { tallyBeat as beat, frames } from './motion';
import { rectOf } from './rects';
import { arcSpark, freezeParticles } from './particles';
import { reducedMotion } from './a11y';
import { fmt } from '../game/scoring';
import { sfx } from './audio';

const COIN = 'M2 0h3v1h1v1h1v3h-1v1h-1v1h-3v-1h-1v-1h-1v-3h1v-1h1z';

/** One art pixel of a Loom tile, in layout px (tiles are 28 art px wide). Read once per Tally. */
let U = 3;
export function prepareTallyFx(): void {
  const tile = document.querySelector<HTMLElement>('[data-lcell] .tile');
  if (tile?.offsetWidth) U = tile.offsetWidth / 28;
}

const centre = (el: Element) => { const r = rectOf(el); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };

// ---------------------------------------------------------------- anticipation

/** The line's tiles hop one after another, timed to the thread crossing them (traceLine takes `traceMs`). */
export function hopLine(cells: number[], traceMs: number): void {
  if (reducedMotion()) return;
  cells.forEach((c, j) => {
    const t = document.querySelector(`[data-lcell="${c}"] .tile`);
    const u = U;
    frames(t, [
      { transform: 'none' }, { transform: `translateY(${-u}px)` }, { transform: `translateY(${-2 * u}px)` },
      { transform: `translateY(${-u}px)` }, { transform: `scale(1.06, .94)` }, { transform: 'none' },
    ], beat(55), { delay: traceMs * (0.12 + j * 0.36) });
  });
}

// ---------------------------------------------------------------- hit-stop

/**
 * A big hit: the source turns white for two frames while every other animation and sprite holds still, then
 * everything carries on (the sparks, the jolt). Skipped below Full motion.
 */
export function hitStop(src: Element | null, ms = 90): void {
  if (reducedMotion()) return;
  const held = document.getAnimations().filter((a) => a.playState === 'running');
  held.forEach((a) => a.pause());
  freezeParticles(ms);
  if (src) frames(src, [{ filter: 'brightness(0) invert(1)' }, { filter: 'brightness(0) invert(1)' }, { filter: 'none' }], ms / 2);
  setTimeout(() => held.forEach((a) => { if (a.playState === 'paused') a.play(); }), ms);
}

// ---------------------------------------------------------------- odometer

/** Show `text` with every digit on a reel that rolls up to it (the rightmost reels spin furthest). */
export function rollText(el: HTMLElement | null, prefix: string, value: number, ms: number): void {
  if (!el) return;
  const text = fmt(value);
  if (reducedMotion()) { el.textContent = prefix + text; return; }
  el.textContent = '';
  if (prefix) el.append(prefix);
  const digits = [...text].filter((c) => c >= '0' && c <= '9').length;
  let d = 0;
  for (const ch of text) {
    if (ch < '0' || ch > '9') { const s = document.createElement('span'); s.textContent = ch; el.append(s); continue; }
    const turns = Math.min(3, digits - 1 - d++), n = Number(ch) + 10 * turns;
    const reel = document.createElement('span');
    reel.className = 'reel';
    const strip = document.createElement('span');
    strip.className = 'reel-strip';
    // A box of set height per digit: as lines of one text, a browser that rounds line heights drifts further with every digit passed.
    for (let k = 0; k <= n; k++) { const cell = document.createElement('span'); cell.textContent = String(k % 10); strip.append(cell); }
    reel.append(strip);
    el.append(reel);
    // One reel step per digit passed, so each digit lands square on the line.
    const end = `translateY(${(-100 * n) / (n + 1)}%)`;
    const roll = strip.animate([{ transform: 'translateY(0)' }, { transform: end }], { duration: ms + d * 70, easing: `steps(${Math.max(1, n)}, end)`, fill: 'forwards' });
    // Settled, the reel becomes a plain digit: it sits on the line exactly like the commas, and can't show the wrong number.
    roll.onfinish = () => { reel.className = ''; reel.textContent = ch; };
  }
  el.setAttribute('aria-label', prefix + text);
}

// ---------------------------------------------------------------- coins into the purse

/** The Tally's gold arcs from `from` into the purse; the purse counts up as each coin lands. */
export function coinsToPurse(from: Element | null, purse: HTMLElement | null, startGold: number, gold: number): number {
  if (!purse || gold <= 0) return 0;
  const show = (v: number) => { purse.textContent = `$${v}`; };
  if (!from || reducedMotion()) { show(startGold + gold); return 0; }
  const a = centre(from), b = centre(purse);
  const n = Math.min(10, gold), dur = beat(620), gap = beat(80);
  let shown = startGold;
  for (let i = 0; i < n; i++) {
    const at = i * gap;
    arcSpark(COIN, a.x, a.y, 14, '#ffd34a', b.x - a.x + (i % 3 - 1) * 4, b.y - a.y, -70 - (i % 3) * 12, 360, at, dur);
    setTimeout(() => {
      // Spread the gold over the coins, so the last coin lands on the full amount.
      shown = startGold + Math.round((gold * (i + 1)) / n);
      show(shown);
      sfx.coin(i);
      frames(purse, [{ transform: 'none' }, { transform: `translateY(${-2 * U}px)` }, { transform: 'none' }], beat(50));
    }, at + dur * 0.95);
  }
  return n * gap + dur;
}
