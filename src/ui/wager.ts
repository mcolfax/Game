// Glim's wagers, on screen (rules in game/wagers.ts). Four pieces, as picked on the wager canvas:
//
// 1. The offer (1C·B): before the deal, a gold box rises over the Loom from the opening hand, which waits below it
//    face down. Take it (Enter) or Pass (Esc). The box sinks back and the hand turns over left to right (3A·B).
// 2. The slip (4A·B): a taken wager prints into the Skip row as a paper slip. A miss stamps it MISSED and greys it,
//    and tonight's tithe ticks up in red on the left and in Tonight. A win puts a green tick on it. While a wager that
//    a Burn loses is riding (Cold Hands), the Burn button's second line reads "loses wager" in red (burnLoses).
// 3. Settling up (5B·C, with A's face swap): when the round pays, Glim's card comes first (expectant, then sour on a
//    win or glad on a loss); "To the receipt" shrinks it away and Glim's face stamps the wager's line on the receipt.
// 4. The odds word (7A·A): Short, Fair or Long, set by the payout. It does not move.
//
// Like the Toss and the pack reveal, nothing animates by itself: the screen is rebuilt on every change, so each piece
// asks how far through its moment it is when drawn and CSS carries on from there (--el, a negative delay). --k scales
// it all with the Game speed setting. Reduced motion fades in place; Off shows each end state at once.
import type { RunState, WagerPost } from '../game/types';
import { ODDS_WORD, WAGER_BY_ID, WAGER_STAKE, wagerBet, wagerNow, wagerOnOffer, wagerPay } from '../game/wagers';
import { titheFor } from '../game/run';
import { S } from './store';
import { sfx } from './audio';
import { artUrl } from './art';

/** Milliseconds at Normal speed. */
const RISE_MS = 470; // the box rises from the hand (350) and settles (120)
const SINK_MS = 270; // the box sinks back on an answer
const TURN_AT = 180; // the hand starts turning over this long after the answer
const TURN_EACH = 500; // one tile's turn
const TURN_GAP = 90; // between tiles
const PRINT_AT = 300; // the slip prints after the box has gone
const PRINT_MS = 600;
const STAMP_MS = 380; // the MISSED stamp lands, then the tithe ticks
const POP_MS = 300;
const FACE_AT = 1000; // Glim's face changes on the card
const LEAVE_MS = 350; // the card shrinks away to the receipt

/** Which round a moment belongs to, so a new round (or run) never shows an old one. */
const keyOf = (r: RunState) => `${r.seedText}|${r.night}|${r.hour}|${r.reckoning ? 1 : 0}`;
/** Time scale: the Game speed setting quickens it like everything else. */
const k = () => 1 / Math.max(1, S.ui.speed || 1);
const motion = () => S.ui.fx;

let rise: { key: string; t0: number } | null = null;
let answer: { key: string; t0: number; took: boolean; n: number } | null = null;
let miss: { key: string; t0: number } | null = null;
let card: { key: string; t0: number; left: number } | null = null;
let timers: number[] = [];

/** Forget every moment (a new run, or leaving the game). */
export function resetWager() {
  timers.forEach((t) => clearTimeout(t));
  timers = [];
  rise = answer = miss = card = null;
}

const since = (t0: number) => performance.now() - t0;
const later = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms * k()));

// ---------------------------------------------------------------- moments, started by main.ts

/** The player answered Glim's offer (the run already holds the answer): the box sinks and the hand turns over. */
export function answerWager(r: RunState, took: boolean, rerender: () => void) {
  answer = { key: keyOf(r), t0: performance.now(), took, n: r.hand.length };
  if (motion() === 'off') return;
  later(SINK_MS + 20, rerender); // the box is gone: draw the round without it
  if (motion() === 'full') for (let i = 0; i < r.hand.length; i++) later(TURN_AT + i * TURN_GAP + 200, () => sfx.draw(i));
  if (took) later(PRINT_AT + 60, () => sfx.print(0));
}

/** A Tally (or, for Cold Hands, a Burn) just settled this round’s wager. A loss stamps the slip and ticks the tithe up. */
export function wagerSettled(r: RunState, outcome: 'won' | 'lost' | null) {
  if (outcome !== 'lost') return;
  miss = { key: keyOf(r), t0: performance.now() };
  if (motion() !== 'off') later(120, () => sfx.tossTails());
}

/** Is the offer box up (or still sinking away)? Play waits on it, and Enter / Esc answer it. */
export function wagerBoxShowing(r: RunState): boolean {
  if (r.phase !== 'play') return false;
  if (wagerOnOffer(r)) return true;
  return !!answer && answer.key === keyOf(r) && motion() !== 'off' && since(answer.t0) < SINK_MS * k();
}

/** Glim's card is up in place of the receipt (the round paid and a wager was decided in it). */
export function wagerCardShowing(r: RunState): boolean {
  const w = r.phase === 'reward' ? r.reward?.wager : undefined;
  if (!w) return false;
  return !(card && card.key === keyOf(r) && card.left > 0);
}

/** "To the receipt": the card shrinks away and the receipt prints, Glim's face stamping the wager's line. */
export function leaveWagerCard(r: RunState) {
  const key = keyOf(r);
  if (!card || card.key !== key) card = { key, t0: performance.now(), left: 0 };
  card.left = performance.now();
}

// ---------------------------------------------------------------- pieces of markup

const glimImg = (mood: string, cls: string, alt = '') => {
  const u = artUrl('glim', mood);
  return u ? `<img class="${cls}" src="${u}" alt="${alt}" draggable="false">` : '';
};
const money = (n: number) => `$${n}`;
const oddsBadge = (odds: keyof typeof ODDS_WORD) => `<span class="wg-odds wg-odds-${odds}">${ODDS_WORD[odds]}</span>`;

/** The pixel crescent on a face-down tile (16 x 16 art pixels, gold on the tile's indigo back). */
const CRESCENT = (() => {
  const rows = ['', '', '     ##', '    ##', '   ###', '  ####', '  ###', '  ###', '  ####', '  ####', '  #####', '   ######   #', '    ########', '     ######'];
  let d = '';
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) if (row[x] === '#') d += `M${x} ${y}h1v1h-1z`; });
  return `<svg class="wg-cres" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#e8b04a" d="${d}"/></svg>`;
})();

/** One face-down tile of the held hand. */
export function tileBackHtml(i: number, fresh: boolean): string {
  return `<div class="tile in-hand wg-back ${fresh ? 'fresh' : ''}" role="img" aria-label="Face-down tile" style="--i:${i}">${CRESCENT}</div>`;
}

/** The hand is held face down under Glim's offer. */
export function handHeld(r: RunState): boolean {
  return r.phase === 'play' && wagerOnOffer(r);
}

/** Classes and style for a hand tile while the hand turns over after the answer (empty once it has). */
export function handTurn(r: RunState, i: number): { cls: string; style: string; lid: string } {
  if (!answer || answer.key !== keyOf(r) || motion() === 'off') return { cls: '', style: '', lid: '' };
  const el = since(answer.t0) / k();
  const at = motion() === 'full' ? TURN_AT + i * TURN_GAP : TURN_AT;
  const each = motion() === 'full' ? TURN_EACH : 240;
  if (el > at + each || i >= answer.n) return { cls: '', style: '', lid: '' };
  return { cls: 'wg-turn', style: `--wg-at:${Math.round(at - el)}ms;--k:${k()}`, lid: `<i class="wg-lid" aria-hidden="true">${CRESCENT}</i>` };
}

/** The caption over the held hand. */
export function heldCaption(): string {
  return '<span class="wg-cap" aria-hidden="true">Your opening hand · face down</span>';
}

/** Glim's offer: over the Loom, before the deal. */
export function wagerOverlay(r: RunState): string {
  const key = keyOf(r);
  const leaving = !wagerOnOffer(r) && !!answer && answer.key === key;
  const c = leaving ? (r.wager?.cur ?? null) : wagerNow(r);
  if (!c) return '';
  const def = WAGER_BY_ID[c.id];
  if (!rise || rise.key !== key) rise = { key, t0: performance.now() };
  const el = leaving ? since(answer!.t0) : Math.min(since(rise.t0), RISE_MS * k() + 50);
  const tithe = titheFor(r, r.night);
  const kbd = (key2: string) => `<kbd>${key2}</kbd>`;
  return `<div class="overlay wager-overlay wg-offer-ov ${leaving ? 'wg-leaving' : ''}" style="--k:${k()};--el:${-Math.round(el)}ms"><div class="sheet wager wg-offer ${leaving ? 'wg-sink' : 'wg-rise'}" role="dialog" aria-modal="true" aria-labelledby="wg-title" aria-describedby="wg-bet">
    <div class="wg-head">
      <div class="wg-por">${glimImg('open', 'wg-p', 'Glim, the Moon’s actuary')}</div>
      <div class="wg-words">
        <div class="wg-lbl">Glim · before the deal</div>
        <h2 id="wg-title">${def.name}</h2>
        <p class="wg-bet" id="wg-bet">${wagerBet(def, c.hour)} Your hand turns over when you answer.</p>
      </div>
    </div>
    <div class="wg-terms">
      <div class="wg-term"><span class="k">If you win</span><span class="v win">${money(wagerPay(def))} ${oddsBadge(def.odds)}</span></div>
      <div class="wg-term"><span class="k">If you lose</span><span class="v lose">Tithe at dawn +${money(WAGER_STAKE)} <small>(${money(tithe)} → ${money(tithe + WAGER_STAKE)})</small></span></div>
    </div>
    <div class="wg-btns">
      <button class="btn primary" data-act="wager-take" ${leaving ? 'disabled' : ''}>Take it ${S.ui.kbdHints ? kbd('Enter') : ''}</button>
      <button class="btn" data-act="wager-pass" ${leaving ? 'disabled' : ''}>Pass ${S.ui.kbdHints ? kbd('Esc') : ''}</button>
    </div>
  </div></div>`;
}

/** The slip in the Skip row, once a wager is taken: riding, won (a green tick) or lost (stamped MISSED). */
export function wagerSlip(r: RunState): string {
  const c = wagerNow(r);
  if (!c || (c.state !== 'taken' && c.state !== 'won' && c.state !== 'lost')) return '';
  const def = WAGER_BY_ID[c.id];
  const key = keyOf(r);
  const printing = !!answer && answer.key === key && answer.took && motion() !== 'off' && since(answer.t0) < (PRINT_AT + PRINT_MS + 100) * k();
  const stamping = c.state === 'lost' && !!miss && miss.key === key && motion() !== 'off' && since(miss.t0) < (STAMP_MS + 200) * k();
  const el = printing ? since(answer!.t0) : stamping ? since(miss!.t0) : 0;
  const what = c.state === 'won' ? 'won' : c.state === 'lost' ? 'missed: tonight’s tithe went up $3' : 'riding';
  return `<div class="wg-slip wg-${c.state} ${printing ? 'wg-printing' : ''} ${stamping ? 'wg-stamping' : ''}" data-tip="wager:${c.id}:${c.hour}:${c.state}" tabindex="-1"
      role="status" aria-label="Glim’s wager, ${def.name}: ${what}" style="--k:${k()};--el:${-Math.round(el)}ms">
    <span class="wg-paper">${glimImg('open', 'wg-ico')}<span class="wg-st">${def.name} · ${def.slip}</span><b>+${money(wagerPay(def))}</b>${c.state === 'won' ? '<i class="wg-tick" aria-hidden="true">✓</i>' : ''}</span>
    ${c.state === 'lost' ? '<span class="wg-missed" aria-hidden="true">Missed</span>' : ''}
  </div>`;
}

/** Tonight's tithe after a lost wager: a class for its colour (and its tick up, just after the loss). */
export function wagerTitheMark(r: RunState): { cls: string; style: string; note: string } {
  const c = r.wager?.tithe[r.night] ? r.wager : null;
  if (!c) return { cls: '', style: '', note: '' };
  const key = keyOf(r);
  const fresh = !!miss && miss.key === key && motion() !== 'off' && since(miss.t0) < (STAMP_MS + POP_MS + 100) * k();
  const n = r.wager!.tithe[r.night] / WAGER_STAKE;
  return {
    cls: `wg-raised ${fresh ? 'wg-pop' : ''}`,
    style: fresh ? `--k:${k()};--el:${-Math.round(since(miss!.t0))}ms` : '',
    note: `. Glim’s wager${n > 1 ? 's' : ''} lost tonight: +$${r.wager!.tithe[r.night]}`,
  };
}

/** Glim's card when the round pays: the wager's result, Glim's face, and the way to the receipt. */
export function wagerCard(r: RunState): string {
  const w = r.reward!.wager!;
  const def = WAGER_BY_ID[w.id];
  const key = keyOf(r);
  if (!card || card.key !== key) {
    card = { key, t0: performance.now(), left: 0 };
    if (motion() !== 'off') later(FACE_AT, () => (w.state === 'won' ? sfx.gold() : sfx.tossTails())); // the player's sound, not Glim's
  }
  const el = since(card.t0);
  const won = w.state === 'won';
  const done = motion() === 'off' || el > (FACE_AT + 600) * k();
  return `<div class="overlay wager-overlay wg-card-ov ${done ? 'wg-done' : ''}" style="--k:${k()};--el:${-Math.round(el)}ms"><div class="sheet wager wg-card ${won ? 'wg-won' : 'wg-lost'} ${done ? 'wg-done' : ''}" role="dialog" aria-modal="true" aria-labelledby="wg-card-title">
    <div class="wg-por big">${glimImg('open', 'wg-p wg-p1', '')}${glimImg(won ? 'sour' : 'glad', 'wg-p wg-p2', won ? 'Glim, soured' : 'Glim, pleased')}</div>
    <div class="wg-words">
      <div class="wg-lbl" id="wg-card-title">${def.name} · ${won ? 'you won' : 'you lost'}</div>
      ${won ? `<div class="wg-big win">+${money(wagerPay(def))}</div>` : `<div class="wg-big lose">Tithe ${money(w.was ?? 0)} → ${money(w.now ?? 0)}</div>`}
      <p class="wg-say">“${won ? def.sayWin : def.sayLose}”</p>
      <div class="wg-btns"><button class="btn primary" data-act="wager-receipt">To the receipt ${S.ui.kbdHints ? '<kbd>Enter</kbd>' : ''}</button></div>
    </div>
  </div></div>`;
}

/** The card shrinking away over the receipt, just after "To the receipt". */
export function wagerCardGhost(r: RunState): string {
  const w = r.reward?.wager;
  if (!w || !card || card.key !== keyOf(r) || !card.left || motion() === 'off') return '';
  const el = since(card.left);
  if (el > LEAVE_MS * k()) return '';
  return `<div class="wg-ghost ${w.state === 'won' ? 'wg-won' : 'wg-lost'}" aria-hidden="true" style="--k:${k()};--el:${-Math.round(el)}ms">${glimImg(w.state === 'won' ? 'sour' : 'glad', 'wg-p')}</div>`;
}

/** The wager's line on the receipt, label first: Glim's face stamps it as it prints. */
export function wagerStamp(): string {
  return glimImg('open', 'wg-stamp');
}

/** A wager line's words on the receipt: they type in after Glim's face stamps the line. */
export function wagerLineLabel(label: string): string {
  return `${wagerStamp()}<em class="wg-type">${label}</em>`;
}

/** The receipt's line for a lost wager (not counted in Earned): what it put on tonight's tithe. */
export function lostLineLabel(w: WagerPost): string {
  return wagerLineLabel(WAGER_BY_ID[w.id].name);
}

/** The slip's description (hover, or hold on touch). */
export function wagerInfoHtml(id: string, hour: number, state: string): string | null {
  const def = WAGER_BY_ID[id as keyof typeof WAGER_BY_ID];
  if (!def) return null;
  const now = state === 'won' ? '<p class="small"><b>Won.</b> It pays with the round.</p>'
    : state === 'lost' ? `<p class="small"><b>Missed.</b> Tonight’s tithe went up $${WAGER_STAKE}.</p>`
    : '<p class="small">Riding on this round.</p>';
  return `<div class="info"><b>${def.name}</b> <small>Glim’s wager · ${ODDS_WORD[def.odds]} odds</small><p>${wagerBet(def, hour)} Win: +$${wagerPay(def)} with the round’s pay. Lose: tonight’s tithe +$${WAGER_STAKE}, ${def.loseWhen}.</p>${now}</div>`;
}

/** While a wager that a Burn loses is riding (Cold Hands), the Burn button says so: its name, or null. */
export function burnLoses(r: RunState): string | null {
  const c = wagerNow(r);
  return c && c.state === 'taken' && WAGER_BY_ID[c.id].lostOnBurn ? WAGER_BY_ID[c.id].name : null;
}
