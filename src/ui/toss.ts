// Glim's Toss, on screen (rules in game/toss.ts). The offer takes the middle of the Night Market before the
// Collector: Glim on the left, the two-sided coin in the middle, tonight's tithe on the right, the terms and two
// buttons below. "Flip the coin" sends the coin up turning over five times; it lands with a bounce on the Moon
// (heads: the tithe is waived) or on Glim (tails: it is doubled), Glim's face changes, the tithe card stamps the
// result, and "Back to the market" closes it.
//
// Like the pack reveal, nothing animates by itself: the screen is rebuilt on every change, so the overlay asks how
// far through the flip it is each time it is drawn and CSS picks up from there (negative animation-delay). A click,
// a tap or Enter skips to the end. The Game speed setting quickens it; Motion "Reduced" fades in place instead of
// throwing the coin; Motion "Off" shows the result at once.
import type { RunState } from '../game/types';
import { tossOnOffer, tossStakes } from '../game/toss';
import { S } from './store';
import { sfx } from './audio';
import { artUrl } from './art';
import { esc } from './components';

type Face = 'heads' | 'tails';

/** Milliseconds (at Normal speed) from the press to the end of the flip, by Motion setting. */
const FLIP_MS = { full: 1950, gentle: 500, off: 0 } as const;
/** How long the market's "Tithe at dawn" takes to settle after the window closes. */
const POP_MS = 700;

let cur: { key: string; face: Face; t0: number; total: number; stakes: [number, number, number]; timers: number[] } | null = null;
let pop: { key: string; t0: number } | null = null;
/** Which run and Night a flip belongs to, so a new run never shows an old coin. */
const keyOf = (r: RunState) => `${r.seedText}|${r.night}`;

/** Time scale: the Game speed setting quickens the Toss like everything else. */
const k = () => 1 / Math.max(1, S.ui.speed || 1);

/** Is the Toss window up: an offer waiting for an answer, or a flip whose result has not been closed yet. */
export function tossShowing(r: RunState): boolean {
  if (r.phase !== 'shop' || r.pack) return false;
  if (cur && cur.key === keyOf(r)) return true;
  return (S.ui.wagers || !!r.mustBet) && tossOnOffer(r); // On the Hook brings it whatever Settings say
}

/** The flip is still in the air (a click skips it). */
export function tossFlying(): boolean {
  return !!cur && performance.now() - cur.t0 < cur.total;
}

/**
 * The coin has been flipped (the run already holds the result): start the show. `stakes` is tonight's tithe as it
 * stood, then if heads, then if tails. `onSettled` redraws the screen once the coin has landed.
 */
export function startToss(r: RunState, face: Face, stakes: [number, number, number], onSettled: () => void) {
  stopTimers();
  const total = FLIP_MS[S.ui.fx] * k();
  const timers: number[] = [];
  const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms * k()));
  if (S.ui.fx === 'full') {
    sfx.toss(k());
    at(1100, () => sfx.tossLand());
  }
  at(S.ui.fx === 'full' ? 1400 : S.ui.fx === 'gentle' ? 300 : 0, () => (face === 'heads' ? sfx.gold() : sfx.tossTails()));
  timers.push(window.setTimeout(onSettled, total + 30));
  cur = { key: keyOf(r), face, t0: performance.now(), total, stakes, timers };
}

/** Jump to the end of the flip. */
export function skipToss() {
  if (!cur || !tossFlying()) return;
  stopTimers();
  cur.t0 = performance.now() - cur.total;
}

/** "Back to the market": close the window; the market's tithe settles to its new value. */
export function closeToss() {
  if (!cur) return;
  stopTimers();
  pop = { key: cur.key, t0: performance.now() };
  cur = null;
}

/** Forget the window (a new run, or leaving the game). */
export function resetToss() {
  stopTimers();
  cur = null;
  pop = null;
}

function stopTimers() { cur?.timers.forEach((t) => clearTimeout(t)); if (cur) cur.timers = []; }

const money = (n: number) => `$${n}`;
const coinImg = (face: Face, cls: string, alt = '') => {
  const u = artUrl('coin', face);
  return u ? `<img class="${cls}" src="${u}" alt="${alt}" draggable="false">` : `<span class="${cls} coin-fallback" aria-hidden="true">${face === 'heads' ? '☾' : '◉'}</span>`;
};
const glimImg = (mood: string, cls: string, alt: string) => {
  const u = artUrl('glim', mood);
  return u ? `<img class="${cls}" src="${u}" alt="${alt}" draggable="false">` : '';
};

/** The Toss window: the offer, or the flip and its result. */
export function tossOverlay(r: RunState): string {
  const flip = cur && cur.key === keyOf(r) ? cur : null;
  const [now, ifHeads, ifTails] = flip ? flip.stakes : tossStakes(r);
  const face: Face = flip?.face ?? 'heads';
  const heads = face === 'heads';
  const el = flip ? Math.min(performance.now() - flip.t0, flip.total) : 0;
  const flying = !!flip && el < flip.total;
  const state = flip ? `ts-flip${flying ? ' ts-flying' : ''}` : 'ts-offer';
  const kbd = (key: string) => `<kbd>${key}</kbd>`;
  const terms = `<div class="ts-terms">
      <div class="ts-term"><span class="k">${coinImg('heads', 'ts-ico')}Heads · the Moon</span><span class="v win">Tithe waived <small>(${money(now)} → ${money(ifHeads)})</small></span></div>
      <div class="ts-term"><span class="k">${coinImg('tails', 'ts-ico')}Tails · Glim</span><span class="v lose">Tithe doubled <small>(${money(now)} → ${money(ifTails)})</small></span></div>
    </div>`;
  const after = heads ? ifHeads : ifTails;
  // His lines come from ui/glim-talk.ts (main.ts picks them); these stand in if a window is drawn before he has spoken.
  const g = S.ui.glim.toss?.key === keyOf(r) ? S.ui.glim.toss : null;
  const offer = esc(g?.offer ?? 'Go on. Just one flip.');
  const said = esc(g?.result ?? (heads ? 'Heads?! Best of three?' : 'Tails! Tails! Pay up!'));
  // While the coin is in the air the whole window is one big skip button; its answer is announced once it lands.
  return `<div class="overlay toss-overlay"><div class="sheet toss ${state} ts-${face}" role="dialog" aria-modal="true" aria-labelledby="ts-title"
      style="--k:${k()};--el:${-Math.round(el)}ms;--turn:${heads ? 1800 : 1980}deg">
    <div class="ts-top">
      <figure class="ts-glim">
        <div class="ts-por">${glimImg('wry', 'ts-p1', 'Glim, the Moon’s bookie')}${flip ? glimImg(heads ? 'sour' : 'glad', 'ts-p2', heads ? 'Glim, soured' : 'Glim, pleased') : ''}</div>
        <figcaption class="ts-say"><span class="q1">“${offer}”</span>${flip ? `<span class="q2">“${said}”</span>` : ''}</figcaption>
      </figure>
      <div class="ts-stage" aria-hidden="true">
        <div class="ts-glow"></div>
        <svg class="ts-arcs" width="280" height="260" viewBox="0 0 280 260"><path d="M34 190 Q12 110 62 46 M246 70 Q268 150 218 214" fill="none" stroke="#e8b04a" stroke-width="4" stroke-dasharray="10 10" opacity=".55"/></svg>
        <div class="ts-shadow"></div>
        ${flip ? '<div class="ts-ring"></div>' : ''}
        <div class="ts-coin"><div class="ts-spin">${coinImg('heads', 'ts-face ts-heads')}${coinImg('tails', 'ts-face ts-tails')}</div></div>
      </div>
      <div class="ts-card">
        <label>Tithe at dawn</label>
        <div class="ts-val"><b class="v1">${money(now)}</b>${flip ? `<b class="v2 ${heads ? 'win' : 'lose'}">${money(after)}</b>` : ''}</div>
        <small class="ts-sub"><span class="win">${money(ifHeads)}</span> or <span class="lose">${money(ifTails)}</span></small>
        <small class="ts-purse">Purse ${money(r.gold)}</small>
        ${flip ? `<span class="ts-stamp ${heads ? 'win' : 'lose'}">${heads ? 'Waived' : 'Doubled'}</span>` : ''}
      </div>
    </div>
    <div class="ts-text">
      <div class="ts-offer" ${flip ? 'aria-hidden="true"' : ''}>
        <div class="ts-eyebrow">Glim’s book · the Toss</div>
        <h2 ${flip ? '' : 'id="ts-title"'}>Double or nothing on tonight’s tithe</h2>
        ${terms}
        <div class="ts-btns">
          <button class="btn primary big ts-flip" data-act="toss-flip" ${flip ? 'tabindex="-1" disabled' : ''}>Flip the coin ${kbd('Enter')}</button>
          ${r.mustBet // On the Hook: the coin must be flipped
            ? '<span class="ts-hooked">On the Hook<small>the coin must be flipped</small></span>'
            : `<button class="btn big ts-pass" data-act="toss-pass" ${flip ? 'tabindex="-1" disabled' : ''}>Not tonight ${kbd('Esc')}</button>`}
        </div>
        <p class="ts-foot">At most twice a run · never on Night 1 or the last Night</p>
      </div>
      ${flip ? `<div class="ts-result" ${flying ? 'aria-hidden="true"' : ''}>
        <div class="ts-eyebrow ${heads ? 'win' : 'lose'}">${coinImg(face, 'ts-ico')}The Toss · ${face}</div>
        <h2 id="ts-title">Tonight’s tithe is ${heads ? 'waived' : 'doubled'}</h2>
        <button class="btn primary big ts-back" data-act="toss-done" ${flying ? 'tabindex="-1"' : ''}>Back to the market ${kbd('Enter')}</button>
        <p class="sr-only" role="status">${flying ? '' : `${heads ? 'Heads, the Moon' : 'Tails, Glim'}. Tonight’s tithe is ${money(after)}.`}</p>
      </div>` : ''}
    </div>
    ${flying ? '<div class="ts-skipper" data-act="toss-skip" title="Skip"></div>' : ''}
  </div></div>`;
}

/** The market's "Tithe at dawn" after a Toss: a coin beside it, coloured by the result, settling in once when the window closes. */
export function tossTitheMark(r: RunState): { cls: string; style: string; icon: string } {
  const call = r.toss?.calls[r.night];
  if (call !== 'heads' && call !== 'tails') return { cls: '', style: '', icon: '' };
  let cls = `toss-${call}`, style = '';
  if (pop && pop.key === keyOf(r)) {
    const el = performance.now() - pop.t0;
    if (el < POP_MS * k()) { cls += ' toss-pop'; style = `--el:${-Math.round(el)}ms;--k:${k()}`; } else pop = null;
  }
  return { cls, style, icon: coinImg(call, 'toss-mark', call === 'heads' ? 'Waived by Glim’s Toss' : 'Doubled by Glim’s Toss') };
}
