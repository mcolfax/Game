// Tally effects: the beats that give a Tally its weight. Each one is stepped pixel motion on the shared frame
// clock (motion.ts), aimed at positions taken once at the start of the Tally (rects.ts).
//   - Anticipation: a line's tiles hop in turn as the thread reaches them.
//   - Hit-stop: a ×Mult source flashes white for two frames while everything else holds still.
//   - Collision: the Chips and Mult plates slide into each other and the total comes out of the join.
//   - Odometer: the total rolls in on digit reels.
//   - Fire: a small pixel fire under the plates, in four tiers by how far past the debt the Tally runs.
//   - Coins: the Tally's gold arcs into the purse, which counts up coin by coin.
import { FRAME, beat, frames, motion } from './motion';
import { rectOf } from './rects';
import { arcSpark, freezeParticles, spark } from './particles';
import { reducedMotion } from './a11y';
import { fmt } from '../game/scoring';
import { sfx } from './audio';

const COIN = 'M2 0h3v1h1v1h1v3h-1v1h-1v1h-3v-1h-1v-1h-1v-3h1v-1h1z';
const STAR = 'M3 0h1v2h1v1h2v1h-2v1h-1v2h-1v-2h-1v-1h-2v-1h2v-1h1z';
const MOTE = 'M2 2h3v3h-3z';

/** One art pixel of a Loom tile, in layout px (tiles are 28 art px wide), and the stage's scale. Read once per Tally. */
let U = 3, K = 1;
export function prepareTallyFx(): void {
  const tile = document.querySelector<HTMLElement>('[data-lcell] .tile');
  if (tile?.offsetWidth) { U = tile.offsetWidth / 28; K = rectOf(tile).width / tile.offsetWidth || 1; }
  fire.tier = -1;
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
 * everything carries on (the ×Mult burst, the shake). Skipped below Full motion.
 */
export function hitStop(src: Element | null, ms = 90): void {
  if (reducedMotion()) return;
  const held = document.getAnimations().filter((a) => a.playState === 'running');
  held.forEach((a) => a.pause());
  freezeParticles(ms);
  if (src) frames(src, [{ filter: 'brightness(0) invert(1)' }, { filter: 'brightness(0) invert(1)' }, { filter: 'none' }], ms / 2);
  setTimeout(() => held.forEach((a) => { if (a.playState === 'paused') a.play(); }), ms);
}

// ---------------------------------------------------------------- collision and odometer

/** The plates slide together and bump; resolves at the moment they meet. */
export async function collidePlates(): Promise<void> {
  const chips = document.getElementById('chips'), mult = document.getElementById('mult');
  const x = document.querySelector('.cm .x');
  if (!chips || !mult || !x || reducedMotion()) return;
  const a = rectOf(chips), b = rectOf(mult), m = centre(x);
  // How far each plate travels to touch the ×, in layout px (the stage may be scaled).
  const dc = Math.max(0, (m.x - m.w / 2 - a.right) / K) + 3, dm = Math.max(0, (b.left - (m.x + m.w / 2)) / K) + 3;
  const poses = (d: number, s: number) => [
    { transform: 'none' }, { transform: `translateX(${s * d * 0.35}px)` }, { transform: `translateX(${s * d * 0.8}px)` },
    { transform: `translateX(${s * d}px) scale(1.06, .92)` }, { transform: `translateX(${s * d * 0.3}px)` }, { transform: 'none' },
  ];
  const f = beat(60);
  frames(chips, poses(dc, 1), f);
  frames(mult, poses(dm, -1), f);
  await new Promise((r) => setTimeout(r, f * 3));
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    spark(i % 2 ? MOTE : STAR, m.x, m.y, i % 2 ? 7 : 10, i % 3 ? '#ffd98a' : '#fff6d0', Math.round(Math.cos(ang) * 34), Math.round(Math.sin(ang) * 22), 90, 0, 520);
  }
}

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
    const turns = Math.min(2, digits - 1 - d++), n = Number(ch) + 10 * turns;
    const reel = document.createElement('span');
    reel.className = 'reel';
    const strip = document.createElement('span');
    strip.className = 'reel-strip';
    strip.textContent = Array.from({ length: n + 1 }, (_, k) => k % 10).join('\n');
    reel.append(strip);
    el.append(reel);
    // One reel step per digit passed, so each digit lands square on the line.
    const end = `translateY(${-n}em)`;
    const roll = strip.animate([{ transform: 'translateY(0)' }, { transform: end }], { duration: ms + d * 70, easing: `steps(${Math.max(1, n)}, end)`, fill: 'forwards' });
    // Commit the last digit outright, so an engine that stops a stepped animation one step short can't show the wrong number.
    // Then collapse the tall strip to the one digit it landed on: a 30-line strip left sitting in a layer can drop out of
    // the paint (the leading digits of the total went blank and "+47,351" read "+ ,351" until the stamp).
    roll.onfinish = () => { roll.cancel(); strip.style.transform = ''; strip.textContent = ch; };
  }
  el.setAttribute('aria-label', prefix + text);
}

// ---------------------------------------------------------------- fire tiers

/** Tiers by how much of what is still owed this one Tally pays. */
export const FIRE_TIERS = [{ at: 0.5, name: 'Smoulder' }, { at: 1, name: 'Flame' }, { at: 2, name: 'Blaze' }, { at: 4, name: 'Moonfire' }];
export function fireTier(ratio: number): number {
  let t = -1;
  FIRE_TIERS.forEach((f, i) => { if (ratio >= f.at) t = i; });
  return t;
}

interface Flame { cv: HTMLCanvasElement; heat: Uint8Array; w: number; h: number }
const fire = { tier: -1, flames: [] as Flame[], timer: 0 };
// Dark at the bottom of the scale so the plate's digits always sit on something darker than themselves.
const EMBER = ['', '#2a120e', '#4a1810', '#6e1d14', '#8f2818', '#b4381f', '#d24a2c', '#e8783a'];
const MOON = ['', '#211a40', '#2f2352', '#432c6c', '#5b3888', '#7646a6', '#9558c4', '#b47ae0'];

/**
 * Raise the fire to tier `t` (it never drops back during a Tally). The fire burns inside the Chips and Mult plates,
 * behind their numbers. Returns true if it rose.
 */
export function setFire(t: number): boolean {
  if (t <= fire.tier) return false;
  fire.tier = t;
  const cm = document.querySelector<HTMLElement>('.cm');
  if (!cm) return true;
  cm.dataset.fire = FIRE_TIERS[t].name.toLowerCase();
  if (!fire.flames.length || !fire.flames[0].cv.isConnected) {
    fire.flames = [];
    for (const plate of [document.getElementById('chips'), document.getElementById('mult')]) {
      if (!plate) continue;
      const cv = document.createElement('canvas');
      cv.className = 'cm-fire';
      cv.setAttribute('aria-hidden', 'true');
      // One fire pixel is 3 CSS px, like the Tally and Burn pips.
      const w = Math.max(8, Math.ceil(plate.offsetWidth / 3)), h = Math.max(8, Math.ceil(plate.offsetHeight / 3));
      cv.width = w; cv.height = h;
      cv.style.width = `${w * 3}px`;
      cv.style.height = `${h * 3}px`;
      plate.prepend(cv);
      fire.flames.push({ cv, heat: new Uint8Array(w * h), w, h });
    }
    clearInterval(fire.timer);
    if (motion() === 'full') fire.timer = window.setInterval(stepFire, FRAME);
  }
  // Below Full motion the fire is drawn until it has filled out, then holds still.
  if (motion() !== 'full') for (let i = 0; i < 24; i++) stepFire();
  else stepFire();
  return true;
}

function stepFire(): void {
  if (!fire.flames.length || !fire.flames[0].cv.isConnected) { clearInterval(fire.timer); fire.flames = []; return; }
  const t = Math.max(0, fire.tier), src = [4, 5, 6, 7][t], decay = [2.6, 2.3, 2, 1.8][t];
  const pal = t === 3 ? MOON : EMBER;
  for (const { cv, heat, w, h } of fire.flames) {
    const g = cv.getContext('2d');
    if (!g) continue;
    for (let x = 0; x < w; x++) heat[(h - 1) * w + x] = Math.random() < 0.85 ? src : src - 2;
    for (let y = 0; y < h - 1; y++) for (let x = 0; x < w; x++) {
      const from = heat[(y + 1) * w + Math.min(w - 1, Math.max(0, x + ((Math.random() * 3) | 0) - 1))];
      heat[y * w + x] = Math.max(0, from - ((Math.random() * decay) | 0) - (Math.random() < 0.3 ? 1 : 0));
    }
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < heat.length; i++) {
      const v = Math.min(7, heat[i]);
      if (!v) continue;
      g.fillStyle = pal[v];
      g.fillRect(i % w, (i / w) | 0, 1, 1);
    }
  }
}

/** Change a score plate's number without touching the fire burning inside it. */
export function setPlate(el: HTMLElement, text: string): void {
  const t = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE);
  if (t) t.nodeValue = text;
  else el.append(text);
}

/** Put the fire out (the Tally is over and the screen is about to be redrawn). */
export function endFire(): void {
  clearInterval(fire.timer);
  fire.flames = [];
  fire.tier = -1;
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

/** Leave nothing running that belongs to an old screen. */
export function resetTallyFx(): void { endFire(); }
