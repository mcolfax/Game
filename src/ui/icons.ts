import type { Suit } from '../game/types';
import { artUrl } from './art';
import { S } from './store';
import { createBagStore } from './shuffle-bags';

/** The Moon's moods (src/assets/art/moon/<mood>.webp); views pick one with moonMood(). */
export type MoonMood = 'smug' | 'greedy' | 'impatient' | 'furious' | 'grin' | 'stunned' | 'laugh' | 'reckoning' | 'reckoning1' | 'reckoning2' | 'paid';

// Hand-drawn-feeling suit glyphs as inline SVG (no image assets needed).
export function suitSvg(suit: Suit, size = 40): string {
  const s = `width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"`;
  switch (suit) {
    case 'coin':
      return `<svg ${s}><path fill="currentColor" fill-rule="evenodd" d="M20 5a15 15 0 1 1 0 30a15 15 0 1 1 0-30zM15 15h10v10h-10z"/><circle cx="20" cy="20" r="12.2" fill="none" stroke="var(--tile)" stroke-width="1.2" opacity=".55"/></svg>`;
    case 'moon':
      return `<svg ${s}><path fill="currentColor" d="M27 5.5A15 15 0 1 0 27 34.5A12 12 0 1 1 27 5.5Z"/><circle cx="30" cy="11" r="1.6" fill="currentColor"/><circle cx="33" cy="17" r="1" fill="currentColor"/></svg>`;
    case 'knot':
      return `<svg ${s}><g fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M20 20C14 12 14 5 20 5s6 7 0 15z"/><path d="M20 20c6 8 6 15 0 15s-6-7 0-15z"/><path d="M20 20c-8 6-15 6-15 0s7-6 15 0z"/><path d="M20 20c8-6 15-6 15 0s-7 6-15 0z"/></g></svg>`;
    case 'omen':
      return `<svg ${s}><path fill="none" stroke="currentColor" stroke-width="2.6" d="M4 20Q20 5 36 20Q20 35 4 20Z"/><circle cx="20" cy="20" r="6" fill="currentColor"/><circle cx="22" cy="18" r="1.8" fill="var(--omen-bg)"/><path stroke="currentColor" stroke-width="2" d="M20 3v4M20 33v4M8 8l3 3M32 8l-3 3"/></svg>`;
  }
}

let inkUid = 0;
const INK = '#2a1a14';
/** Tile suit symbols in the "inked" style: the classic shapes with a dark ink outline, a soft gradient and one
 *  highlight, to sit with the outlined pixel art. Small icons elsewhere keep suitSvg(). */
export function suitInked(suit: Suit, size = 40): string {
  const id = `ink${++inkUid}`;
  const s = `width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true"`;
  const knot = ['M20 20C14 12 14 5 20 5s6 7 0 15z', 'M20 20c6 8 6 15 0 15s-6-7 0-15z', 'M20 20c-8 6-15 6-15 0s7-6 15 0z', 'M20 20c8-6 15-6 15 0s-7 6-15 0z'].map((d) => `<path d="${d}"/>`).join('');
  switch (suit) {
    case 'coin':
      return `<svg ${s}><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0c25a"/><stop offset="1" stop-color="#a86a0e"/></linearGradient></defs>
        <path fill="url(#${id})" stroke="${INK}" stroke-width="1.8" fill-rule="evenodd" d="M20 4.5a15.5 15.5 0 1 1 0 31a15.5 15.5 0 1 1 0-31zM15 15h10v10h-10z"/>
        <circle cx="20" cy="20" r="11.6" fill="none" stroke="#7a4a08" stroke-width="1" opacity=".6"/><path d="M10 14a11 11 0 0 1 7-6" stroke="#fff6d0" stroke-width="2" fill="none" stroke-linecap="round" opacity=".85"/></svg>`;
    case 'moon':
      return `<svg ${s}><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f8fe6"/><stop offset="1" stop-color="#2d4c9c"/></linearGradient></defs>
        <path fill="url(#${id})" stroke="${INK}" stroke-width="1.1" d="M27 5.5A15 15 0 1 0 27 34.5A12 12 0 1 1 27 5.5Z"/><path d="M12 11a13 13 0 0 0-3 9" stroke="#c9d6ff" stroke-width="1.8" fill="none" stroke-linecap="round" opacity=".8"/>
        <circle cx="30" cy="11" r="1.9" fill="#2d4c9c" stroke="${INK}" stroke-width=".8"/><circle cx="33" cy="17" r="1.2" fill="#2d4c9c"/></svg>`;
    case 'knot':
      return `<svg ${s}><g fill="none" stroke-linecap="round"><g stroke="${INK}" stroke-width="5.8">${knot}</g><g stroke="#c43a24" stroke-width="3.4">${knot}</g>
        <g stroke="#ff9a80" stroke-width="1" opacity=".8"><path d="M17.5 8.5c.5-2 1.5-3 2.5-3"/><path d="M8 17.5c-2 .5-2.5 1.5-2.5 2.5"/></g></g></svg>`;
    case 'omen':
      return `<svg ${s}><path fill="#3a2550" stroke="#ffd98a" stroke-width="2.6" d="M4 20Q20 5 36 20Q20 35 4 20Z"/><circle cx="20" cy="20" r="6" fill="#ffd98a" stroke="${INK}" stroke-width="1"/><circle cx="20" cy="20" r="2.6" fill="${INK}"/><circle cx="22" cy="18" r="1.4" fill="#fff"/><path stroke="#ffd98a" stroke-width="2" stroke-linecap="round" d="M20 3v4M20 33v4M8 8l3 3M32 8l-3 3"/></svg>`;
  }
}

export function moonArt(mood: MoonMood = 'smug', cls = 'moon-art'): string {
  const url = artUrl('moon', mood);
  if (url) return `<img class="${cls} moon-img mood-${mood}" src="${url}" alt="" draggable="false">`;
  return `<svg class="${cls}" viewBox="0 0 200 200" aria-hidden="true">
    <defs>
      <radialGradient id="mg" cx="40%" cy="38%" r="65%"><stop offset="0" stop-color="#fff6dc"/><stop offset=".7" stop-color="#f0d79a"/><stop offset="1" stop-color="#c79a4a"/></radialGradient>
    </defs>
    <circle cx="100" cy="100" r="78" fill="url(#mg)"/>
    <circle cx="74" cy="80" r="11" fill="#d9b46a" opacity=".55"/>
    <circle cx="128" cy="118" r="16" fill="#d9b46a" opacity=".45"/>
    <circle cx="112" cy="66" r="6" fill="#d9b46a" opacity=".5"/>
    <circle cx="84" cy="132" r="7" fill="#d9b46a" opacity=".5"/>
    <path d="M62 104q10 8 20 0M118 104q10 8 20 0" stroke="#7a5626" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M90 140q10 -6 20 0" stroke="#7a5626" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`;
}

/** Lit part of a waxing moon: f = 0 (new, dark) to 1 (full). The light grows from the right. */
export function moonPath(f: number, cx = 50, cy = 50, r = 40): string {
  const t = Math.max(0, Math.min(1, f));
  if (t <= 0.001) return '';
  if (t >= 0.999) return `M${cx} ${cy - r}A${r} ${r} 0 1 1 ${cx} ${cy + r}A${r} ${r} 0 1 1 ${cx} ${cy - r}Z`;
  const rx = Math.abs(1 - 2 * t) * r;
  // Right half of the disc, then back along the terminator: bulging right is a crescent, left is gibbous.
  return `M${cx} ${cy - r}A${r} ${r} 0 0 1 ${cx} ${cy + r}A${rx.toFixed(2)} ${r} 0 0 ${t < 0.5 ? 0 : 1} ${cx} ${cy - r}Z`;
}

/** The balance scale that shows how much of the round's debt is repaid: coins in one pan, the debt's iron weight in the other,
 *  the beam levelling as you pay. When the round is paid it swings past level and settles with the coin side heavier. Returns ''
 *  when the sprites are missing (the caller falls back to the Moon). Pixel art lives in src/assets/art/scale/. */
let scaleAngle = 13;
let scalePaidShown = false;
/** How the scale gave way (style.css .brk-*): a different one each time it breaks, kept while the panel redraws. */
export const BREAKS = ['snap', 'split', 'buckle', 'burst'] as const;
export type ScaleBreak = (typeof BREAKS)[number];
let breakKind: ScaleBreak = BREAKS[Math.floor(Math.random() * BREAKS.length)];
const breakBags = createBagStore('dttm:scale-breaks', () => BREAKS.length);
/** The next break style: all four play once before any repeats, never the same as the last, and the bag is saved so a relaunch continues it. */
export function nextBreak(rnd: () => number = Math.random): ScaleBreak {
  return BREAKS[breakBags.deal('scale', BREAKS.length, rnd)];
}
export const forgetBreaks = (): void => breakBags.forget();
const PILE_MAX = 21;
/** Where gold bar i sits in the left pan, in sprite pixels from the pan's hanging ring: rows of 6, 5, 4, 3, 2, 1 stacked on
 *  the dish (Pawnbroker's brass: the dish's rim is row 30, so the bottom row rests just inside it, behind the chains). */
function pileXY(i: number): [number, number] {
  let r = 0, n = 6, rest = i;
  while (rest >= n && n > 1) { rest -= n; n--; r++; }
  return [Math.round(((rest - (n - 1) / 2) * 3.2 - 2) * 10) / 10, 30 - 2 * (r + 1)];
}
const pileCount = (t: number, paid: boolean) => paid ? PILE_MAX : t <= 0.004 ? 0 : Math.min(PILE_MAX, Math.ceil(t * PILE_MAX));
const pileCoin = (i: number, delay = -1) => { const [x, y] = pileXY(i); return `<i class="ps-c${delay >= 0 ? ' new' : ''}" style="--x:${x};--y:${y}${delay > 0 ? `;--d:${delay}ms` : ''}"></i>`; };
/** `broken`: the scale already gave way under an overpayment (see scaleBreak); redraws of the panel keep it broken, without replaying the snap. */
export function scaleHtml(f: number, paid: boolean, broken = false): string {
  const u = (k: string) => artUrl('scale', k);
  if (!u('post') || !u('beam') || !u('pan') || !u('weight')) return '';
  const t = Math.max(0, Math.min(1, f));
  const a1 = paid ? -5 : Math.round((1 - t) * 130) / 10;
  const a0 = scaleAngle;
  scaleAngle = a1;
  const n = pileCount(t, paid);
  const coins = Array.from({ length: n }, (_, i) => pileCoin(i)).join('');
  if (!paid) scalePaidShown = false;
  if (broken) paid = false;
  const rock = paid && !scalePaidShown;   // the swing past level plays once, not again on the redraw after it
  if (rock) scalePaidShown = true;
  const moving = Math.abs(a0 - a1) > 0.05 || rock;
  // The post is two clipped copies (a Buckle topples the top one) and the beam two halves (a Split breaks it at the hub),
  // drawn as one piece until the scale breaks. The weight and the gold sit behind the pans' chains, on the dish.
  const half = (side: 'l' | 'r') => `<span class="ps-half ${side}"><img class="ps-beam" src="${u('beam')}" alt="" draggable="false">${side === 'l'
    ? `<span class="ps-pan l" data-n="${n}"><span class="ps-pile">${coins}</span><img src="${u('pan')}" alt="" draggable="false"></span>`
    : `<span class="ps-pan r"><img class="ps-w" src="${u('weight')}" alt="" draggable="false"><img src="${u('pan')}" alt="" draggable="false"></span>`}</span>`;
  return `<span class="pscale ${paid ? 'is-paid' : ''} ${moving && !broken ? 'moving' : ''} ${broken ? `broke settled brk-${breakKind}` : ''}" style="--a0:${a0}deg;--a1:${a1}deg" role="img" aria-label="${Math.round(t * 100)}% of the debt repaid">
    <img class="ps-post lo" src="${u('post')}" alt="" draggable="false">
    <span class="ps-up"><img class="ps-post hi" src="${u('post')}" alt="" draggable="false"><span class="ps-arm">${half('l')}${half('r')}</span></span></span>`;
}

/** Move the scale on screen to f (0..1 of the debt repaid) without redrawing the panel: the beam eases to its new angle and loose
 *  coins land in the left pan to match (`land`: wait for the gold flying in from a scoring beat first). With `paid` it plays the swing
 *  past level. Used while a Tally plays. */
export function scaleSet(f: number, paid = false, land = false): void {
  const el = document.querySelector<HTMLElement>('.pscale');
  if (!el) return;
  const t = Math.max(0, Math.min(1, f));
  const a1 = paid ? -5 : Math.round((1 - t) * 130) / 10;
  el.style.setProperty('--a0', `${scaleAngle}deg`);
  scaleAngle = a1;
  el.classList.remove('moving');
  el.classList.add('live');
  if (paid) {
    scalePaidShown = true;
    el.classList.remove('is-paid');
    void el.offsetWidth;
    el.classList.add('is-paid');
  }
  el.style.setProperty('--a1', `${a1}deg`);
  el.setAttribute('aria-label', `${Math.round(t * 100)}% of the debt repaid`);
  const pan = el.querySelector<HTMLElement>('.ps-pan.l');
  const pile = pan?.querySelector<HTMLElement>('.ps-pile');
  if (!pan || !pile) return;
  const have = pile.children.length, want = pileCount(t, paid);
  if (want < have) { for (let i = have; i > want; i--) pile.lastElementChild?.remove(); }
  else if (want > have) {
    const wait = land && document.documentElement.dataset.motion === 'full' ? 480 / (S.ui.speed || 1) : 0;
    pile.insertAdjacentHTML('beforeend', Array.from({ length: want - have }, (_, k) => pileCoin(have + k, Math.round(wait + k * 45))).join(''));
  }
  pan.setAttribute('data-n', String(want));
}

/** Strain on the scale as an overpayment climbs: 0 is calm, 1 shakes hard (a little more is the last second before it breaks). */
export function scaleStrain(amp: number): void {
  const el = document.querySelector<HTMLElement>('.pscale');
  if (!el) return;
  const a = Math.max(0, Math.min(1.6, amp));
  el.style.setProperty('--amp', a.toFixed(2));
  el.classList.toggle('strain', a > 0.02);
}

/** The scale gives way, a different way each time (nextBreak, a shuffle bag): Snap (the beam cracks and falls off the post with both pans),
 *  Split (the beam breaks in two at the hub and the gold sprays out), Buckle (the post folds halfway up and the top topples)
 *  or Burst (the gold erupts from the pan, the pans fly off and the beam spins away). */
export function scaleBreak(kind: ScaleBreak = nextBreak()): void {
  const el = document.querySelector<HTMLElement>('.pscale');
  if (!el) return;
  breakKind = kind;
  el.classList.remove('strain', 'is-paid', 'moving', ...BREAKS.map((b) => `brk-${b}`));
  el.classList.add(`brk-${kind}`);
  if ((kind === 'split' || kind === 'burst') && document.documentElement.dataset.motion === 'full') scaleBits(el, kind === 'burst');
  void el.offsetWidth;
  el.classList.add('broke');
  el.setAttribute('aria-label', 'The debt scale broke: the round is overpaid');
}

/** Gold flying out of the left pan as the scale breaks: the pile's bars (a Burst throws more, higher). */
function scaleBits(el: HTMLElement, burst: boolean): void {
  const pan = el.querySelector<HTMLElement>('.ps-pan.l img');
  const pile = el.querySelector<HTMLElement>('.ps-pile');
  if (!pan) return;
  const box = el.getBoundingClientRect(), p = pan.getBoundingClientRect();
  const x = p.left + p.width / 2 - box.left, y = p.top + p.height * 0.7 - box.top;
  const n = Math.max(5, pile?.children.length ?? 0) + (burst ? 10 : 0);
  pile?.replaceChildren();
  const bits = Array.from({ length: n }, (_, i) => {
    const dx = burst ? (Math.random() - 0.5) * 120 : (Math.random() - 0.5) * 70 - 10;
    const dy = burst ? -30 - Math.random() * 40 + 160 * Math.random() : 40 + Math.random() * 60;
    const ms = Math.round((burst ? 1100 : 900) + Math.random() * 450);
    return `<i class="ps-bit" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--dx:${dx.toFixed(1)};--dy:${dy.toFixed(1)};--r:${Math.round((Math.random() - 0.5) * 800)};animation-duration:${ms}ms;animation-delay:${i * 12}ms"></i>`;
  }).join('');
  el.insertAdjacentHTML('beforeend', `<span class="ps-fx">${bits}</span>`);
  setTimeout(() => el.querySelector('.ps-fx')?.remove(), 2400);
}

let moonUid = 0;
/** The Moon as a debt meter: dark where still owed, lit where repaid. */
export function moonPhaseSvg(f: number, opts: { cls?: string; size?: number; face?: boolean; mood?: MoonMood } = {}): string {
  const id = `mp${++moonUid}`;
  const full = f >= 0.999;
  const url = artUrl('moon', opts.mood ?? 'smug');
  if (url) {
    // The illustrated Moon: a faint ghost where the debt is still owed, lit from the right as it is repaid.
    const img = `<image href="${url}" x="9" y="9" width="82" height="82" preserveAspectRatio="xMidYMid meet"/>`;
    return `<svg class="moon-phase has-art ${opts.cls ?? ''} ${full ? 'is-full' : ''}" viewBox="0 0 100 100" ${opts.size ? `width="${opts.size}" height="${opts.size}"` : ''} aria-hidden="true">
    <defs><clipPath id="${id}c"><path class="mp-clip" d="${moonPath(f)}"/></clipPath></defs>
    <circle cx="50" cy="50" r="40" class="mp-dark"/>
    <g opacity=".16">${img}</g>
    <g clip-path="url(#${id}c)">${img}</g>
  </svg>`;
  }
  return `<svg class="moon-phase ${opts.cls ?? ''} ${full ? 'is-full' : ''}" viewBox="0 0 100 100" ${opts.size ? `width="${opts.size}" height="${opts.size}"` : ''} aria-hidden="true">
    <defs>
      <radialGradient id="${id}g" cx="42%" cy="38%" r="70%"><stop offset="0" stop-color="#fff6dc"/><stop offset=".7" stop-color="#f0d79a"/><stop offset="1" stop-color="#c79a4a"/></radialGradient>
      <clipPath id="${id}c"><path class="mp-clip" d="${moonPath(f)}"/></clipPath>
    </defs>
    <circle cx="50" cy="50" r="40" class="mp-dark"/>
    <g clip-path="url(#${id}c)">
      <circle cx="50" cy="50" r="40" fill="url(#${id}g)"/>
      <circle cx="37" cy="40" r="5.5" fill="#d9b46a" opacity=".55"/><circle cx="64" cy="59" r="8" fill="#d9b46a" opacity=".45"/>
      <circle cx="56" cy="33" r="3" fill="#d9b46a" opacity=".5"/><circle cx="42" cy="66" r="3.5" fill="#d9b46a" opacity=".5"/>
      ${opts.face ? '<path d="M31 52q5 4 10 0M59 52q5 4 10 0M45 70q5 -3 10 0" stroke="#7a5626" stroke-width="2.2" fill="none" stroke-linecap="round"/>' : ''}
    </g>
    <circle cx="50" cy="50" r="40" class="mp-rim"/>
  </svg>`;
}
