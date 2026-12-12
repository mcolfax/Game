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
// 5. The stake wagers (Spirit's Due, Trade Up), as picked on the stake wagers canvas: Glim names the item (2A). Spirit's
//    Due's offer shows both outcomes side by side (3B); Trade Up's shows the trinket and the rare it trades up to (4C).
//    Taken, the item lifts out of the top bar and drops onto the slip (5A·A), and its slot is ringed in dashed gold while
//    it is staked. Won: a twin merges into the Spirit (6A·C), or the trinket goes into Glim and the rare comes out (6A·B).
//    Lost: Glim pockets it (7A·C), and its slot in the top bar keeps it, greyed, until the card closes.
//
// Like the Toss and the pack reveal, nothing animates by itself: the screen is rebuilt on every change, so each piece
// asks how far through its moment it is when drawn and CSS carries on from there (--el, a negative delay). --k scales
// it all with the Game speed setting. Reduced motion fades in place; Off shows each end state at once.
import type { RunState, Tile, WagerPost } from '../game/types';
import { ODDS_WORD, WAGER_BY_ID, WIND_PRICES, mustTake, prizeName, stakeName, wagerBet, wagerNow, wagerOnOffer, wagerPay, wagerSlipWords, wagerStake, windPrice } from '../game/wagers';
import { titheFor } from '../game/run';
import { SPIRIT_BY_ID } from '../game/spirits';
import { TRINKET_BY_ID } from '../game/trinkets';
import { g, tileHtml } from './components';
import { fmt } from '../game/scoring';
import { stageScale } from './stage';
import { S } from './store';
import { sfx } from './audio';
import { artIcon, artUrl } from './art';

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
const FACE_AT = 1000; // Glim's face changes on the card (a stake wager's card: faceAt)
const FLY_MS = 1100; // a staked item's flight from the top bar onto the slip, which it lands on at FLY_LAND
const FLY_LAND = 1000;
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
/** (components.ts has one too, but it imports this file.) */
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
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

/** Glim's portrait on the offer, which can be poked for a chat, and his line (ui/glim-talk.ts; main.ts picks it). */
function glimSays(r: RunState, leaving: boolean): { por: string; say: string } {
  const o = S.ui.glim.offer?.key === keyOf(r) ? S.ui.glim.offer : null;
  const mood = o ? (o.flash ?? o.mood) : 'open';
  const more = !!o && S.ui.glim.queue.length > 0;
  const img = glimImg(mood, 'wg-p', '');
  const por = leaving
    ? `<div class="wg-por" aria-hidden="true">${img}</div>`
    : `<button class="wg-por wg-poke ${more ? 'more' : ''}" data-act="glim" aria-label="${more ? 'Hear more from Glim' : 'Chat with Glim'}" title="${more ? 'He has more to say' : 'Poke Glim'}">${img}</button>`;
  const say = o ? `<p class="wg-pitch" role="status">“${esc(o.say)}”${more ? ' <span class="more-cue" aria-hidden="true">▸</span>' : ''}</p>` : '';
  return { por, say };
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
  const glim = glimSays(r, leaving);
  // In the round, the left panel's numbers are spotlit (the dim is the spot's shadow) and a token carries the number the
  // bet is made from into it.
  const mk = MAKES[c.id];
  const fx = mid ? `<div class="wg-spot" aria-hidden="true"></div>${leaving || !mk ? '' : `<div class="wg-tok" data-from="${mk.from}" aria-hidden="true"><span class="wg-tok-a">${mk.plus ? '+' : ''}${fmt(c.base ?? 0)}${mk.x ? `<i>${mk.x}</i>` : ''}</span><span class="wg-tok-b">${fmt(c.need ?? 0)}</span></div>`}` : '';
  const stake = wagerStake(c);
  const terms = def.stakes
    ? ''
    : ask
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
  return `<div class="overlay wager-overlay wg-offer-ov ${mid ? 'wg-mid-ov' : ''} ${leaving ? 'wg-leaving' : ''}" style="--k:${k()};--el:${-Math.round(el)}ms">${fx}<div class="sheet wager wg-offer ${def.stakes ? 'wg-stake' : ''} ${mid ? 'wg-mid' : ''} ${ask ? 'wg-ask' : ''} ${leaving ? 'wg-sink' : mid ? 'wg-unroll' : 'wg-rise'}" role="dialog" aria-modal="true" aria-labelledby="wg-title" aria-describedby="wg-bet">
    <div class="wg-head">
      ${glim.por}
      <div class="wg-words">
        <div class="wg-lbl">${label}</div>
        <h2 id="wg-title">${def.name}</h2>
        <p class="wg-bet" id="wg-bet">${bet}</p>
        ${glim.say}
      </div>
    </div>
    ${def.stakes ? stakeTerms(r, c) : `<div class="wg-terms">
      ${terms}
    </div>`}${ladder}
    <div class="wg-btns">
      <button class="btn primary" data-act="wager-take" ${hold ? 'disabled' : ''}>${ask ? 'Keep going' : 'Take it'} ${S.ui.kbdHints ? kbd('Enter') : ''}</button>
      ${mustTake(r) // On the Hook: no Pass, only a note where it would be
        ? '<span class="wg-hooked">On the Hook<small>every wager is taken</small></span>'
        : `<button class="btn" data-act="wager-pass" ${hold ? 'disabled' : ''}>${ask ? 'Stop here' : def.at === 'short' ? 'Lose the round' : 'Pass'} ${S.ui.kbdHints ? kbd('Esc') : ''}</button>`}
    </div>
  </div></div>`;
}

/** The slip in the Skip row, once a wager is taken: riding, won (a green tick) or lost (stamped MISSED). */
export function wagerSlip(r: RunState): string {
  const c = wagerNow(r);
  if (!c || (c.state !== 'taken' && c.state !== 'won' && c.state !== 'lost')) return '';
  const def = WAGER_BY_ID[c.id];
  const key = keyOf(r);
  const staked = !!def.stakes;
  const printing = !!answer && answer.key === key && answer.took && !answer.ask && motion() !== 'off' && since(answer.t0) < ((staked ? FLY_MS : PRINT_AT + PRINT_MS) + 100) * k();
  // (a bought kind, Second Wind, is settled 'lost' the moment it is taken: that is its price, not a miss)
  const missed = c.state === 'lost' && !def.bought;
  const stamping = missed && !!miss && miss.key === key && motion() !== 'off' && since(miss.t0) < (STAMP_MS + 200) * k();
  const el = printing ? since(answer!.t0) : stamping ? since(miss!.t0) : 0;
  const what = def.bought ? `one more Tally, tonight’s tithe went up $${wagerStake(c)}` : c.state === 'won' ? 'won'
    : missed ? (staked ? `missed: Glim keeps the ${stakeName(c)} when the round is paid` : `missed: tonight’s tithe went up $${wagerStake(c)}`)
    : staked ? `riding, your ${stakeName(c)} staked` : 'riding';
  // A stake wager's slip shows the item, and what a win makes of it (the next level, or the rare).
  const amount = def.bought ? `<b class="wg-cost">Tithe +${money(wagerStake(c))}</b>`
    : staked ? `<b class="wg-to">→ ${c.tile != null ? `Lv ${(c.lv ?? 1) + 1}` : smallPic('trinket', c.prize)}</b>`
    : `<b>+${money(wagerPay(def, c, r))}</b>`;
  const ico = staked ? `<span class="wg-ico wg-ico-stake">${smallPic(c.tile != null ? 'spirit' : 'trinket', c.item)}</span>` : glimImg('open', 'wg-ico');
  // Taken just now: the item lifts out of its slot in the top bar and drops onto the slip (placeWagerFx sets its path).
  const fly = printing && staked && motion() === 'full' ? `<span class="wg-fly" aria-hidden="true">${stakeBigPic(r, c, c.lv ?? 1)}</span>` : '';
  return `<div class="wg-slip ${def.bought ? 'wg-bought' : `wg-${c.state}`} ${staked ? 'wg-staked' : ''} ${printing ? 'wg-printing' : ''} ${stamping ? 'wg-stamping' : ''}" data-tip="wager:${c.id}:${c.hour}:${c.state}" tabindex="-1"
      role="status" aria-label="Glim’s ${def.bought ? '' : 'wager, '}${def.name}: ${what}" style="--k:${k()};--el:${-Math.round(el)}ms;--land:${FLY_LAND}ms">
    <span class="wg-paper">${ico}<span class="wg-st">${def.bought ? def.name : `${def.name} · ${wagerSlipWords(def, c)}`}</span>${amount}${c.marked ? '<i class="wg-mark" title="Marked Coin: pays double" aria-hidden="true">×2</i>' : ''}${c.state === 'won' ? '<i class="wg-tick" aria-hidden="true">✓</i>' : ''}</span>
    ${missed ? '<span class="wg-missed" aria-hidden="true">Missed</span>' : ''}${fly}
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
  const face = faceAt(w);
  if (!card || card.key !== key) {
    card = { key, t0: performance.now(), left: 0 };
    if (motion() !== 'off') later(face, () => (w.state === 'won' ? sfx.gold() : sfx.tossTails())); // the player's sound, not Glim's
  }
  const el = since(card.t0);
  const won = w.state === 'won';
  const done = motion() === 'off' || el > (face + 800) * k();
  const stake = def.stakes ? (w.tile != null ? (won ? 'wg-merge' : 'wg-pocket') : won ? 'wg-swap' : 'wg-pocket') : '';
  const big = def.stakes ? stakeBig(r, w, stake, done)
    : won ? `<div class="wg-big win">+${money(wagerPay(def, w, r))}</div>` : `<div class="wg-big lose">Tithe ${money(w.was ?? 0)} → ${money(w.now ?? 0)}</div>`;
  return `<div class="overlay wager-overlay wg-card-ov ${done ? 'wg-done' : ''}" style="--k:${k()};--el:${-Math.round(el)}ms"><div class="sheet wager wg-card ${stake} ${won ? 'wg-won' : 'wg-lost'} ${done ? 'wg-done' : ''}" role="dialog" aria-modal="true" aria-labelledby="wg-card-title" style="--face:${face}ms">
    <div class="wg-por big">${glimImg('open', 'wg-p wg-p1', '')}${glimImg(won ? 'sour' : 'glad', 'wg-p wg-p2', won ? 'Glim, soured' : 'Glim, pleased')}</div>
    <div class="wg-words">
      <div class="wg-lbl" id="wg-card-title">${def.name} · ${won ? 'you won' : 'you lost'}</div>
      ${big}
      <p class="wg-say">“${esc(S.ui.glim.card?.key === key ? S.ui.glim.card.say : won ? def.sayWin : def.sayLose)}”</p>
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

/** A stake wager's line on the receipt, in words where a money wager has a sum: what a win made of the item, or that
 *  Glim keeps it (`label`), and a one-word result for the sum's column (`text`). Null for any other wager. */
export function stakeReceipt(w: WagerPost | null | undefined): { won: boolean; label: string; text: string } | null {
  if (!w || !WAGER_BY_ID[w.id].stakes || (w.state !== 'won' && w.state !== 'lost')) return null;
  const won = w.state === 'won';
  // (the words run the receipt's width under Glim's stamp; the wager's name is on the card and the slip)
  const text = !won ? `Glim keeps the ${stakeName(w)}` : w.tile != null ? `${stakeName(w)} → Lv ${(w.lv ?? 1) + 1}` : `${stakeName(w)} → ${prizeName(w)}`;
  return { won, label: wagerLineLabel(text), text: won ? 'won' : '' };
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
  if (def.stakes) {
    // A stake wager: the item named when it was posted, if the run still has the post.
    const spirit = def.stakes === 'spirit';
    const item = c?.item ? (spirit ? `your ${stakeName(c)}` : `the ${stakeName(c)}`) : spirit ? 'the Spirit' : 'the trinket';
    const win = spirit ? `${item} goes up a level` : `${item} becomes the ${c?.prize ? prizeName(c) : 'rare Glim names'}`;
    const now2 = state === 'won' ? `<p class="small"><b>Won.</b> ${spirit ? 'It went up a level.' : 'Traded up.'}</p>`
      : state === 'lost' ? `<p class="small"><b>Missed.</b> Glim keeps ${item}${c?.gone ? '' : ' when the round is paid'}.</p>`
      : '<p class="small">Riding on this round.</p>';
    return `<div class="info"><b>${def.name}</b> <small>Glim’s wager · a stake, not money</small><p>${wagerBet(def, hour, c)} Win: ${win}. Lose: Glim keeps ${item}, ${def.loseWhen}.</p>${now2}</div>`;
  }
  const now = state === 'won' ? '<p class="small"><b>Won.</b> It pays with the round.</p>'
    : state === 'lost' ? `<p class="small"><b>Missed.</b> Tonight’s tithe went up $${wagerStake(c)}.</p>`
    : '<p class="small">Riding on this round.</p>';
  return `<div class="info"><b>${def.name}</b> <small>Glim’s wager · ${ODDS_WORD[def.odds]} odds</small><p>${wagerBet(def, hour, c)} Win: +$${wagerPay(def, c, run)} with the round’s pay. Lose: tonight’s tithe +$${wagerStake(c)}, ${def.loseWhen}.</p>${now}</div>`;
}

const HOUR_WORD = ['Dusk', 'Midnight'];

// ---------------------------------------------------------------- stake wagers (Spirit's Due, Trade Up)

/** When Glim's face changes on the card: after a stake wager's item has had its moment (the merge, the swap, or Glim
 *  pocketing it), else at FACE_AT. Milliseconds at Normal speed, from the card's opening. */
function faceAt(w: WagerPost): number {
  if (!WAGER_BY_ID[w.id].stakes) return FACE_AT;
  return w.state !== 'won' ? 1350 : w.tile != null ? 2100 : 2300;
}

/** The staked Spirit as a tile at a level: the one in the bag, or (once Glim has it) one like it. */
function stakeTile(r: RunState, c: WagerPost, level: number): Tile {
  const t = r.bag.find((x) => x.id === c.tile);
  const d = SPIRIT_BY_ID[c.item ?? ''];
  const base: Tile = t ?? { id: -1, suit: d?.suit ?? 'moon', rank: d?.rank ?? 1, enh: 'none', edition: 'base', spirit: { id: c.item ?? '', level, n: 0 } };
  return { ...base, spirit: { ...base.spirit!, level } };
}

/** A stake's item, small (the slip, the receipt): its art, or its symbol where it has none. */
function smallPic(kind: 'spirit' | 'trinket', id: string | undefined): string {
  const d = kind === 'spirit' ? SPIRIT_BY_ID[id ?? ''] : TRINKET_BY_ID[id ?? ''];
  return d ? artIcon(kind, d.id, g(d.glyph)) : '';
}

/** A stake's item, large (the offer, the card, the flight onto the slip): the Spirit Tile at a level, or the trinket's art
 *  (`id`: another trinket, Trade Up's rare). */
function stakeBigPic(r: RunState, c: WagerPost, level: number, id?: string, cls = ''): string {
  if (c.tile != null && !id) return `<span class="wg-pic wg-pic-tile ${cls}">${tileHtml(stakeTile(r, c, level))}</span>`;
  return `<span class="wg-pic wg-pic-tr ${cls}">${smallPic('trinket', id ?? c.item)}</span>`;
}

/** A Spirit's words at its next level, the numbers that change picked out, then what they are now: "When it scores in
 *  a diagonal line: <b>×2.5</b> Mult. (now ×2)". Just the new words where the two do not line up word for word. */
function levelUpWords(id: string, lv: number): string {
  const d = SPIRIT_BY_ID[id];
  if (!d) return '';
  const a = d.desc(lv, 0).split(' '), b = d.desc(lv + 1, 0).split(' ');
  const was = a.filter((w, i) => w !== b[i]);
  if (a.length !== b.length || !was.length) return d.desc(lv + 1, 0);
  return `${b.map((w, i) => (w !== a[i] ? `<b>${w}</b>` : w)).join(' ')} <small>(now ${was.map((w) => w.replace(/[.,:;]$/, '')).join(', ')})</small>`;
}

/** The stake wager's offer, under the bet: both outcomes side by side (Spirit's Due), or the trinket, the rare it trades up
 *  to and the terms (Trade Up). */
function stakeTerms(r: RunState, c: WagerPost): string {
  if (c.tile != null) {
    const lv = c.lv ?? 1, n = r.bag.length;
    return `<div class="wg-outs">
      <div class="wg-out win">${stakeBigPic(r, c, lv + 1)}<div><span class="k">If it scores</span><p><b>Level ${lv + 1}:</b> ${levelUpWords(c.item ?? '', lv)}</p></div></div>
      <div class="wg-out lose">${stakeBigPic(r, c, lv, undefined, 'wg-grey')}<div><span class="k">If it doesn’t</span><p><b>Glim keeps it.</b> Your bag goes from ${n} tiles to ${n - 1}.</p></div></div>
    </div>`;
  }
  const a = TRINKET_BY_ID[c.item ?? ''], b = TRINKET_BY_ID[c.prize ?? ''];
  if (!a || !b) return '';
  const row = (d: typeof a) => `<div class="wg-it">${stakeBigPic(r, c, 1, d.id)}<div class="wg-it-w"><span class="nm">${d.name} <span class="wg-rar rar-${d.rarity}">${d.rarity}</span></span><span class="ds">${d.desc}</span></div></div>`;
  return `<div class="wg-trade">${row(a)}<span class="wg-arrow" aria-hidden="true">→</span>${row(b)}</div>
    <div class="wg-terms">
      <div class="wg-term"><span class="k">If you win</span><span class="v win">The ${b.name}, in its slot</span></div>
      <div class="wg-term"><span class="k">If you lose</span><span class="v lose">Glim keeps the ${a.name}</span></div>
    </div>`;
}

/** The stake wager's result on Glim's card, in place of the sum: the Spirit a level up (a twin merges in), the trinket
 *  swapped for the rare through Glim, or the item pocketed by Glim. `done`: the moment is over (the pocketed item is gone). */
function stakeBig(r: RunState, w: WagerPost, kind: string, done: boolean): string {
  const lv = w.lv ?? 1;
  if (kind === 'wg-merge') {
    return `<div class="wg-stk"><span class="wg-stk-pic">${stakeBigPic(r, w, lv, undefined, 'wg-twin')}${stakeBigPic(r, w, lv, undefined, 'wg-was')}${stakeBigPic(r, w, lv + 1, undefined, 'wg-now')}<i class="wg-ring" aria-hidden="true"></i></span>
      <span class="wg-stk-w"><span class="wg-stk-lv win">Level ${lv + 1}</span><span class="wg-stk-n">${stakeName(w)}</span></span></div>`;
  }
  if (kind === 'wg-swap') {
    return `<div class="wg-stk"><span class="wg-stk-pic">${stakeBigPic(r, w, 1, w.item, 'wg-go')}${stakeBigPic(r, w, 1, w.prize, 'wg-come')}</span>
      <span class="wg-names"><span class="wg-n1">${stakeName(w)}</span><span class="wg-n2">${prizeName(w)}</span></span></div>`;
  }
  return `<div class="wg-stk"><span class="wg-stk-pic ${done && motion() !== 'off' ? 'wg-pocketed' : ''}">${stakeBigPic(r, w, lv, undefined, 'wg-grab')}</span>
    <span class="wg-keep lose">Glim keeps the ${stakeName(w)}</span></div>`;
}

/** While a stake wager is on offer or riding (and its item not yet taken): the Spirit Tile's id or the trinket's uid, so
 *  the top bar can ring its slot. */
export function stakedItem(r: RunState): { tile?: number; uid?: number } | null {
  const c = wagerNow(r);
  if (!c || !WAGER_BY_ID[c.id].stakes || c.gone || r.phase !== 'play') return null;
  if (c.state !== 'offer' && c.state !== 'taken' && c.state !== 'lost') return null;
  return { tile: c.tile, uid: c.uid };
}

/** While Glim's card shows a stake that was lost: the item, greyed, for its old slot in the top bar (it is gone from the
 *  run already). It leaves when the card does. */
export function pocketedSlot(r: RunState): { kind: 'spirit' | 'trinket'; slot: number; html: string } | null {
  const w = r.phase === 'reward' ? r.reward?.wager : undefined;
  if (!w || !WAGER_BY_ID[w.id].stakes || w.state !== 'lost' || !wagerCardShowing(r)) return null;
  const c = r.wager?.cur;
  const slot = c && c.id === w.id && c.night === w.night && c.hour === w.hour ? c.slot ?? -1 : -1;
  if (w.tile != null) return { kind: 'spirit', slot, html: `<div class="sp-slot wg-gone" aria-hidden="true">${tileHtml(stakeTile(r, w, w.lv ?? 1), { cls: 'sp-tile' })}</div>` };
  const d = TRINKET_BY_ID[w.item ?? ''];
  return d ? { kind: 'trinket', slot, html: `<div class="trinket wg-gone rarity-${d.rarity}" aria-hidden="true"><span class="tg">${smallPic('trinket', d.id)}</span></div>` } : null;
}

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
  placeStakeFx();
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

/** Screen px per layout px for an element (the stage may be scaled). */
const scaleOf = (el: HTMLElement) => (el.offsetWidth ? el.getBoundingClientRect().width / el.offsetWidth : stageScale()) || 1;
const centre = (b: DOMRect) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });

/**
 * After each render, for the stake wagers: the flight of a just-staked item from its slot in the top bar onto the slip
 * (5A·A), and, on Glim's card, the way from the item to Glim's portrait for the swap (6A·B) and the pocketing (7A·C).
 */
function placeStakeFx(): void {
  const fly = document.querySelector<HTMLElement>('.wg-slip .wg-fly');
  const slip = fly?.closest<HTMLElement>('.wg-slip');
  if (fly && slip && !slip.classList.contains('wg-flying')) {
    const kk = scaleOf(slip);
    const s = slip.getBoundingClientRect();
    const to = slip.querySelector('.wg-ico-stake')?.getBoundingClientRect();
    const c = wagerNow(S.run!);
    const from = (c?.tile != null ? document.querySelector(`.sp-slot[data-id="${c.tile}"] .tile`) : document.querySelector(`.trinket[data-trinket="${c?.uid}"] .tg`))?.getBoundingClientRect();
    if (to && from && from.width > 0) {
      const a = centre(from), b = centre(to);
      Object.assign(fly.style, { left: `${(b.x - s.left) / kk}px`, top: `${(b.y - s.top) / kk}px` });
      fly.style.setProperty('--dx', `${Math.round((a.x - b.x) / kk)}px`);
      fly.style.setProperty('--dy', `${Math.round((a.y - b.y) / kk)}px`);
      const pic = fly.firstElementChild as HTMLElement | null;
      const pw = pic?.getBoundingClientRect().width || from.width;
      fly.style.setProperty('--s0', String(Math.round((from.width / pw) * 100) / 100));
      fly.style.setProperty('--s1', String(Math.round((to.width / pw) * 100) / 100));
      slip.classList.add('wg-flying');
    } else fly.remove(); // nothing to fly from (the top bar hidden): the slip simply prints
  }
  const card = document.querySelector<HTMLElement>('.wg-card.wg-swap, .wg-card.wg-pocket');
  if (card && !card.style.getPropertyValue('--gx')) {
    const kk = scaleOf(card);
    const por = card.querySelector('.wg-por')?.getBoundingClientRect();
    const pic = card.querySelector('.wg-stk-pic')?.getBoundingClientRect();
    if (por && pic) {
      const a = centre(por), b = centre(pic);
      card.style.setProperty('--gx', `${Math.round((a.x - b.x) / kk)}px`);
      card.style.setProperty('--gy', `${Math.round((a.y - b.y) / kk)}px`);
    }
  }
}
