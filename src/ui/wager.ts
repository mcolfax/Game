// Glim's wagers, on screen (rules in game/wagers.ts). Four pieces, as picked on the wager canvas:
//
// 1. The offer (1C·B): before the deal, a gold box rises over the Loom from the opening hand, which waits below it
//    face down. Take it (Enter) or Pass (Esc). The box sinks back and the hand turns over left to right (3A·B).
//    In the round (2A·B): the number the bet is made from is spotlit and swells, the box unrolls over the Loom, and the
//    number flies into the bet, turning into the number to beat on the way: the Loom's score ×2 (Call Your Shot), or
//    the debt ×¾ (Let It Ride, on the Tally that pays the round). Take is held until the box is open, so an Enter meant
//    for a Tally does not take the bet. Second Wind's box comes on the last Tally when it leaves the round unpaid: one
//    more Tally for a price on the tithe, with the run's price ladder under it, and "Lose the round" in place of Pass.
//    While it waits, a "+1" from Glim sits beside the Tallies, so the player knows the safety net is there.
//    Over the Line, taken before the deal, brings the in-round box back on each Tally that leaves the round paid but
//    short of Glim's line: Keep going (Enter) or Stop here (Esc). While it rides on a paid round, the left panel's
//    numbers read against the line instead of the debt. Top That's box comes after a big Tally that leaves the round
//    unpaid, on the later Nights: the Tally's score flies out of the round's score into the bet as the number to beat.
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
import { ODDS_WORD, WAGER_BY_ID, WIND_PRICES, wagerBet, wagerNow, wagerOnOffer, wagerPay, wagerSlipWords, wagerStake, windPrice } from '../game/wagers';
import { titheFor } from '../game/run';
import { fmt } from '../game/scoring';
import { stageScale } from './stage';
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
const MID_MS = 3000; // the in-round offer's whole moment (style.css: wg-unroll, wg-tok, wg-need, wg-spot)
const MID_OPEN = 920; // ...by when its box has unrolled and Take can be pressed

/** Which round a moment belongs to, so a new round (or run) never shows an old one. */
const keyOf = (r: RunState) => `${r.seedText}|${r.night}|${r.hour}|${r.reckoning ? 1 : 0}`;
/** Time scale: the Game speed setting quickens it like everything else. */
const k = () => 1 / Math.max(1, S.ui.speed || 1);
const motion = () => S.ui.fx;

let rise: { key: string; t0: number } | null = null;
let answer: { key: string; t0: number; took: boolean; n: number; ask: boolean } | null = null; // n: hand tiles that turn over; ask: it was Glim's keep-going ask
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

/** The player answered Glim's offer (the run already holds the answer): the box sinks and, before the deal, the hand turns over. */
export function answerWager(r: RunState, took: boolean, rerender: () => void) {
  const c = wagerNow(r);
  const ask = isAsk(r, c);
  const n = c && WAGER_BY_ID[c.id].when === 'before' && !ask && !peeking(r) ? r.hand.length : 0; // (seen through the Peeking Glass, nothing turns over)
  answer = { key: keyOf(r), t0: performance.now(), took, n, ask };
  if (motion() === 'off') return;
  later(SINK_MS + 20, rerender); // the box is gone: draw the round without it
  if (motion() === 'full') for (let i = 0; i < n; i++) later(TURN_AT + i * TURN_GAP + 200, () => sfx.draw(i));
  if (took && !ask) later(PRINT_AT + 60, () => sfx.print(0));
}

/** Is this Glim's ask on a paid round (Over the Line: keep going or stop), up or just answered "Keep going"? Over the
 *  Line's own offer comes before the deal, with nothing scored. */
const isAsk = (r: RunState, c: WagerPost | null | undefined): boolean => !!c && !!WAGER_BY_ID[c.id].chase && r.score >= r.target;

/** A wager offered during the round has just come up (a tile was placed): its moment starts now. */
export function wagerOffered(r: RunState, rerender: () => void) {
  rise = { key: keyOf(r), t0: performance.now() };
  if (motion() !== 'off') later(MID_OPEN + 10, rerender); // the box is open: Take can be pressed
}

/** For each in-round wager: the number its bet is made from (where it sits in the left panel), and what turns it into
 *  the number to beat. */
const MAKES: Partial<Record<WagerPost['id'], { from: 'gain' | 'debt' | 'score'; plus: boolean; x: string }>> = {
  callYourShot: { from: 'gain', plus: true, x: '×2' },
  letItRide: { from: 'debt', plus: false, x: '×¾' },
  topThat: { from: 'score', plus: true, x: '' }, // the Tally just played, gone into the round's score: the number to beat as it is
};

/** A bet riding on the Tally to come once the round is already paid: what that Tally must score, which the left panel's
 *  projection is measured against in place of the debt (Let It Ride: Glim's number; Over the Line: what is left to the
 *  line). Null otherwise. */
export function betTarget(r: RunState): number | null {
  const c = wagerNow(r);
  if (!c || c.state !== 'taken' || c.need == null || r.score < r.target) return null;
  return WAGER_BY_ID[c.id].chase ? Math.max(0, c.need - r.score) : c.need;
}

/** Over the Line riding on a paid round: its line, which the scale's numbers read against in place of the debt. */
export function lineTarget(r: RunState): number | null {
  const c = wagerNow(r);
  return c && c.state === 'taken' && WAGER_BY_ID[c.id].chase && c.need != null && r.score >= r.target ? c.need : null;
}

/** Is the in-round box still opening? Take waits for it (an Enter meant for a Tally must not take the bet). */
const opening = (r: RunState) => motion() !== 'off' && !!rise && rise.key === keyOf(r) && since(rise.t0) < MID_OPEN * k();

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

/** Glim's card is up in place of the receipt (the round paid and a wager was decided in it). A bought kind (Second
 *  Wind) has no card: Glim had his moment when it was offered, and the receipt shows its price. */
export function wagerCardShowing(r: RunState): boolean {
  const w = r.phase === 'reward' ? r.reward?.wager : undefined;
  if (!w || WAGER_BY_ID[w.id].bought) return false;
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

/** The Peeking Glass (a trinket of Glim's kit) is on the rack: Glim's wagers before the deal show the hand. */
const peeking = (r: RunState) => r.trinkets.some((t) => t.id === 'peeking_glass');

/** Glim's offer is up before the deal. */
const beforeDeal = (r: RunState) => r.phase === 'play' && wagerOnOffer(r) && WAGER_BY_ID[wagerNow(r)!.id].when === 'before' && !wagerNow(r)!.ask;

/** The hand is held face down under Glim's offer (before the deal), unless the Peeking Glass shows it. */
export function handHeld(r: RunState): boolean {
  return beforeDeal(r) && !peeking(r);
}

/** The hand shows face up under Glim's offer before the deal, through the Peeking Glass. */
export function handPeeked(r: RunState): boolean {
  return beforeDeal(r) && peeking(r);
}

/** The hand sits above the dim: held face down under the offer before the deal, or turning over as the box sinks. */
export function handOverDim(r: RunState): boolean {
  if (!wagerBoxShowing(r)) return false;
  const c = r.wager?.cur;
  return !!c && WAGER_BY_ID[c.id].when === 'before' && !isAsk(r, c);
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

/** The caption over the held hand (face down, or face up through the Peeking Glass). */
export function heldCaption(peeked = false): string {
  return `<span class="wg-cap" aria-hidden="true">Your opening hand · ${peeked ? 'through the Peeking Glass' : 'face down'}</span>`;
}

/** Glim's offer: over the Loom, before the deal. */
export function wagerOverlay(r: RunState): string {
  const key = keyOf(r);
  const leaving = !wagerOnOffer(r) && !!answer && answer.key === key;
  const c = leaving ? (r.wager?.cur ?? null) : wagerNow(r);
  if (!c) return '';
  const def = WAGER_BY_ID[c.id];
  const ask = isAsk(r, c); // Over the Line on a paid round: keep going, or stop
  const mid = def.when === 'during' || ask;
  // (an in-round offer's moment starts in wagerOffered; one found already up, as in a reopened save, shows open at once)
  if (!rise || rise.key !== key) rise = { key, t0: performance.now() - (mid ? MID_MS * k() : 0) };
  const el = leaving ? since(answer!.t0) : Math.min(since(rise.t0), (mid ? MID_MS : RISE_MS) * k() + 50);
  const tithe = titheFor(r, r.night);
  const kbd = (key2: string) => `<kbd>${key2}</kbd>`;
  const hold = leaving || (mid && opening(r));
  // In the round, the left panel's numbers are spotlit (the dim is the spot's shadow) and a token carries the number the
  // bet is made from into it.
  const mk = MAKES[c.id];
  const fx = mid ? `<div class="wg-spot" aria-hidden="true"></div>${leaving || !mk ? '' : `<div class="wg-tok" data-from="${mk.from}" aria-hidden="true"><span class="wg-tok-a">${mk.plus ? '+' : ''}${fmt(c.base ?? 0)}${mk.x ? `<i>${mk.x}</i>` : ''}</span><span class="wg-tok-b">${fmt(c.need ?? 0)}</span></div>`}` : '';
  const stake = wagerStake(c);
  const terms = ask
    ? `<div class="wg-term"><span class="k">Keep going</span><span class="v win">Reach ${fmt(c.need ?? 0)}: ${money(wagerPay(def, c, r))} ${oddsBadge(def.odds)}</span></div>
      <div class="wg-term"><span class="k">Stop here</span><span class="v lose">Tithe at dawn +${money(stake)} <small>(${money(tithe)} → ${money(tithe + stake)})</small></span></div>`
    : def.bought
    ? `<div class="wg-term"><span class="k">If you take it</span><span class="v win">One more Tally</span></div>
      <div class="wg-term"><span class="k">It costs</span><span class="v lose">Tithe at dawn +${money(stake)} <small>(${money(tithe)} → ${money(tithe + stake)})</small></span></div>`
    : `<div class="wg-term"><span class="k">If you win</span><span class="v win">${money(wagerPay(def, c, r))} ${oddsBadge(def.odds)}${def.at === 'pay' ? ' <small>the round’s pay again</small>' : ''}</span></div>
      <div class="wg-term"><span class="k">If you lose</span><span class="v lose">Tithe at dawn +${money(stake)} <small>(${money(tithe)} → ${money(tithe + stake)})</small></span></div>`;
  // Second Wind's price climbs each time it is taken in a run: the ladder, with the ones taken struck through.
  const used = r.wager?.winds ?? 0;
  const ladder = def.bought ? `<div class="wg-ladder"><span class="k">The price climbs</span>${WIND_PRICES.map((p, i) => `<span class="${i < used ? 'used' : i === used ? 'now' : ''}">${money(p)}</span>`).join('')}</div>` : '';
  const label = ask ? 'Glim · the debt is paid' : def.at === 'short' ? 'Glim · out of Tallies' : def.at === 'pay' ? 'Glim · the round is paid' : def.at === 'tally' ? 'Glim · a big Tally' : mid ? 'Glim · a wager' : 'Glim · before the deal';
  const left = r.talliesLeft;
  const bet = ask
    ? `The debt is paid. Glim’s line is <b class="wg-need">${fmt(c.need ?? 0)}</b>, ${fmt(Math.max(0, (c.need ?? 0) - r.score))} to go, with ${left} ${left === 1 ? 'Tally' : 'Tallies'} left. Each one you play is $1 less on the receipt.`
    : `${wagerBet(def, c.hour, c)}${mid ? '' : ' Your hand turns over when you answer.'}`;
  return `<div class="overlay wager-overlay wg-offer-ov ${mid ? 'wg-mid-ov' : ''} ${leaving ? 'wg-leaving' : ''}" style="--k:${k()};--el:${-Math.round(el)}ms">${fx}<div class="sheet wager wg-offer ${mid ? 'wg-mid' : ''} ${ask ? 'wg-ask' : ''} ${leaving ? 'wg-sink' : mid ? 'wg-unroll' : 'wg-rise'}" role="dialog" aria-modal="true" aria-labelledby="wg-title" aria-describedby="wg-bet">
    <div class="wg-head">
      <div class="wg-por">${glimImg('open', 'wg-p', 'Glim, the Moon’s actuary')}</div>
      <div class="wg-words">
        <div class="wg-lbl">${label}</div>
        <h2 id="wg-title">${def.name}</h2>
        <p class="wg-bet" id="wg-bet">${bet}</p>
      </div>
    </div>
    <div class="wg-terms">
      ${terms}
    </div>${ladder}
    <div class="wg-btns">
      <button class="btn primary" data-act="wager-take" ${hold ? 'disabled' : ''}>${ask ? 'Keep going' : 'Take it'} ${S.ui.kbdHints ? kbd('Enter') : ''}</button>
      <button class="btn" data-act="wager-pass" ${hold ? 'disabled' : ''}>${ask ? 'Stop here' : def.at === 'short' ? 'Lose the round' : 'Pass'} ${S.ui.kbdHints ? kbd('Esc') : ''}</button>
    </div>
  </div></div>`;
}

/** The slip in the Skip row, once a wager is taken: riding, won (a green tick) or lost (stamped MISSED). */
export function wagerSlip(r: RunState): string {
  const c = wagerNow(r);
  if (!c || (c.state !== 'taken' && c.state !== 'won' && c.state !== 'lost')) return '';
  const def = WAGER_BY_ID[c.id];
  const key = keyOf(r);
  const printing = !!answer && answer.key === key && answer.took && !answer.ask && motion() !== 'off' && since(answer.t0) < (PRINT_AT + PRINT_MS + 100) * k();
  // (a bought kind, Second Wind, is settled 'lost' the moment it is taken: that is its price, not a miss)
  const missed = c.state === 'lost' && !def.bought;
  const stamping = missed && !!miss && miss.key === key && motion() !== 'off' && since(miss.t0) < (STAMP_MS + 200) * k();
  const el = printing ? since(answer!.t0) : stamping ? since(miss!.t0) : 0;
  const what = def.bought ? `one more Tally, tonight’s tithe went up $${wagerStake(c)}` : c.state === 'won' ? 'won' : missed ? `missed: tonight’s tithe went up $${wagerStake(c)}` : 'riding';
  const amount = def.bought ? `<b class="wg-cost">Tithe +${money(wagerStake(c))}</b>` : `<b>+${money(wagerPay(def, c, r))}</b>`;
  return `<div class="wg-slip ${def.bought ? 'wg-bought' : `wg-${c.state}`} ${printing ? 'wg-printing' : ''} ${stamping ? 'wg-stamping' : ''}" data-tip="wager:${c.id}:${c.hour}:${c.state}" tabindex="-1"
      role="status" aria-label="Glim’s ${def.bought ? '' : 'wager, '}${def.name}: ${what}" style="--k:${k()};--el:${-Math.round(el)}ms">
    <span class="wg-paper">${glimImg('open', 'wg-ico')}<span class="wg-st">${def.bought ? def.name : `${def.name} · ${wagerSlipWords(def, c)}`}</span>${amount}${c.marked ? '<i class="wg-mark" title="Marked Coin: pays double" aria-hidden="true">×2</i>' : ''}${c.state === 'won' ? '<i class="wg-tick" aria-hidden="true">✓</i>' : ''}</span>
    ${missed ? '<span class="wg-missed" aria-hidden="true">Missed</span>' : ''}
  </div>`;
}

/** Tonight's tithe after a lost wager: a class for its colour (and its tick up, just after the loss). */
export function wagerTitheMark(r: RunState): { cls: string; style: string; note: string } {
  const c = r.wager?.tithe[r.night] ? r.wager : null;
  if (!c) return { cls: '', style: '', note: '' };
  const key = keyOf(r);
  const fresh = !!miss && miss.key === key && motion() !== 'off' && since(miss.t0) < (STAMP_MS + POP_MS + 100) * k();
  return {
    cls: `wg-raised ${fresh ? 'wg-pop' : ''}`,
    style: fresh ? `--k:${k()};--el:${-Math.round(since(miss!.t0))}ms` : '',
    note: `. Lost to Glim tonight: +$${r.wager!.tithe[r.night]}`,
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
      ${won ? `<div class="wg-big win">+${money(wagerPay(def, w, r))}</div>` : `<div class="wg-big lose">Tithe ${money(w.was ?? 0)} → ${money(w.now ?? 0)}</div>`}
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

/** The slip's description (hover, or hold on touch). `run` gives an in-round bet's numbers. */
export function wagerInfoHtml(id: string, hour: number, state: string, run?: RunState | null): string | null {
  const def = WAGER_BY_ID[id as keyof typeof WAGER_BY_ID];
  if (!def) return null;
  const c = run?.wager?.cur?.id === id ? run.wager.cur : null;
  if (def.bought) {
    // Second Wind: a Tally on credit, at the run's next price (or the price it was taken at).
    const price = c?.stake ?? (run ? windPrice(run) : null) ?? WIND_PRICES[0];
    const now = state === 'lost' ? `<p class="small"><b>Taken.</b> One more Tally; tonight’s tithe went up $${price}.</p>`
      : `<p class="small">Posted this round: if your last Tally leaves ${HOUR_WORD[hour] ?? 'the round'} unpaid, Glim offers one more.</p>`;
    return `<div class="info"><b>${def.name}</b> <small>Glim · a Tally on credit</small><p>When your last Tally leaves the round unpaid, Glim offers one more, for $${price} on tonight’s tithe. If it falls short too, the run ends. Each one taken this run costs more: ${WIND_PRICES.map((p) => `$${p}`).join(', ')}.</p>${now}</div>`;
  }
  const now = state === 'won' ? '<p class="small"><b>Won.</b> It pays with the round.</p>'
    : state === 'lost' ? `<p class="small"><b>Missed.</b> Tonight’s tithe went up $${wagerStake(c)}.</p>`
    : '<p class="small">Riding on this round.</p>';
  return `<div class="info"><b>${def.name}</b> <small>Glim’s wager · ${ODDS_WORD[def.odds]} odds</small><p>${wagerBet(def, hour, c)} Win: +$${wagerPay(def, c, run)} with the round’s pay. Lose: tonight’s tithe +$${wagerStake(c)}, ${def.loseWhen}.</p>${now}</div>`;
}

const HOUR_WORD = ['Dusk', 'Midnight'];

/** While Second Wind is posted and waiting, beside the Tallies: a "+1" from Glim, so the player knows one more Tally
 *  can be had if the last one falls short (hover for the terms). Empty otherwise. */
export function windMark(r: RunState): string {
  const c = wagerNow(r);
  if (r.phase !== 'play' || !c || c.state !== 'waiting' || !WAGER_BY_ID[c.id].bought) return '';
  const price = windPrice(r);
  return `<span class="wg-wind" data-tip="wager:${c.id}:${c.hour}:waiting" tabindex="-1" role="note" aria-label="Second Wind: if your last Tally falls short, Glim offers one more for $${price} on tonight’s tithe">${glimImg('open', 'wg-ico')}+1</span>`;
}

/** While a wager that a Burn loses is riding (Cold Hands), the Burn button says so: its name, or null. */
export function burnLoses(r: RunState): string | null {
  const c = wagerNow(r);
  return c && c.state === 'taken' && WAGER_BY_ID[c.id].lostOnBurn ? WAGER_BY_ID[c.id].name : null;
}

/**
 * After each render, while an in-round offer is up: put the spotlight round the left panel's score (the scale and the
 * Chips × Mult box) and start the token at the Loom's score, flying to the bet's number. Positions are in the
 * overlay's own pixels (the stage may be scaled), set on every render because the overlay is patched in place.
 */
export function placeWagerFx(): void {
  const ov = document.querySelector<HTMLElement>('.wg-mid-ov');
  if (!ov) return;
  const o = ov.getBoundingClientRect();
  const kk = (ov.offsetWidth ? o.width / ov.offsetWidth : stageScale()) || 1; // screen px per layout px
  const shown = (el: Element | null): el is HTMLElement => !!el && (el as HTMLElement).offsetParent !== null && el.getBoundingClientRect().width > 0;
  const parts = ['.panel.left .ledger', '#cmWrap'].map((q) => document.querySelector(q)).filter(shown);
  const spot = ov.querySelector<HTMLElement>('.wg-spot');
  if (spot && parts.length) {
    const rs = parts.map((p) => p.getBoundingClientRect());
    const l = Math.min(...rs.map((b) => b.left)), t = Math.min(...rs.map((b) => b.top));
    const rr = Math.max(...rs.map((b) => b.right)), bb = Math.max(...rs.map((b) => b.bottom));
    const pad = 6;
    Object.assign(spot.style, { left: `${(l - o.left) / kk - pad}px`, top: `${(t - o.top) / kk - pad}px`, width: `${(rr - l) / kk + 2 * pad}px`, height: `${(bb - t) / kk + 2 * pad}px` });
  }
  const tok = ov.querySelector<HTMLElement>('.wg-tok');
  const to = ov.querySelector('.wg-need');
  if (!tok || !to) return;
  // From: the debt on the scale (Let It Ride); the round's score, which the Tally just played went into (Top That); or
  // the Loom's score, "+N" on the scale (compact stage) or the number in "this Loom scores N"; else the middle of the spot.
  let from: DOMRect | null = null;
  const debt = document.querySelector('.panel.left .ledger .target');
  if (tok.dataset.from === 'debt' && shown(debt)) from = debt.getBoundingClientRect();
  const score = document.getElementById('score');
  if (tok.dataset.from === 'score' && shown(score)) from = score.getBoundingClientRect();
  const gain = document.getElementById('ledgerGain');
  if (!from && shown(gain) && gain.textContent?.trim()) from = gain.getBoundingClientRect();
  const total = document.getElementById('cmTotal');
  if (!from && shown(total)) {
    const txt = [...total.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
    if (txt) { const range = document.createRange(); range.selectNode(txt); from = range.getBoundingClientRect(); }
  }
  if (!from && spot) from = spot.getBoundingClientRect();
  if (!from) return;
  const end = to.getBoundingClientRect();
  const ex = (end.left + end.width / 2 - o.left) / kk, ey = (end.top + end.height / 2 - o.top) / kk;
  const sx = (from.left + from.width / 2 - o.left) / kk, sy = (from.top + from.height / 2 - o.top) / kk;
  Object.assign(tok.style, { left: `${ex}px`, top: `${ey}px` });
  tok.style.setProperty('--dx', `${Math.round(sx - ex)}px`);
  tok.style.setProperty('--dy', `${Math.round(sy - ey)}px`);
  ov.classList.add('wg-placed');
}
