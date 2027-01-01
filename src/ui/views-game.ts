import { backdropFor, firstWin, weatherFor } from './backdrop';
import { stickerLine, BORROW_ROUNDS } from '../game/stickers';
import { lanternsSvg } from './lanterns';
import { KIND_LABEL } from '../game/unlocks';
import { CHALLENGE_BY_ID } from '../game/challenges';
import type { BestTally, HourLog, PackOption, RunState, ShopItem, Tile } from '../game/types';
import {
  activeBoss, isSealed, openCells, markedTrinket, mirrored, tollFor, taxCell, handFace, suitHidden, hoardShare, playedThisRound, fareCell, handSize, titheFor, targetFor, sellPrice, canSell, trinketSlots, spirits, spiritSlots,
  checkBuy, price, spiritSellPrice, spiritUpgradeCost, MAX_SPIRIT_LEVEL, HOUR_NAMES, RECKONING_NAMES, hourName, canReckon, NIGHTS, ERASER_COST,
  checkFortune, checkPick, fortuneSlots, itemCost, interestCap, PACKS, packShape, FORTUNE_SELL, checkCharter, canSkip, charterCost,
  canTally, SCALE_BREAK,
  debtWoven,
} from '../game/run';
import { cannotChange, FORTUNE_BY_ID } from '../game/fortunes';
import { SEALS, SEAL_IDS } from '../game/seals';
import { previewLines, fmt, projectTally, rootChips } from '../game/scoring';
import { PATTERNS, PATTERN_ORDER, patternValue } from '../game/patterns';
import { endCloth, panelCloth, rewardCloth } from './cloth';
import { LOOM_PATTERNS } from '../game/loom-patterns';
import { TRINKET_BY_ID } from '../game/trinkets';
import { SPIRIT_BY_ID } from '../game/spirits';
import { BOSS_BY_ID, BOSS_TIPS, RECKONING_IDS } from '../game/bosses';
import { SATCHEL_BY_ID, DEBTS } from '../game/satchels';
import { EDITIONS } from '../game/editions';
import { S } from './store';
import { suitSvg } from './icons';
import { CHARTER_BY_ID } from '../game/charters';
import { charterChips, tagChips, charterInfoHtml, spiritTileInfo } from './components';
import { artImg, artIcon, artUrl, collectorPic } from './art';
import { revealState, revealVars, revealBitsHtml } from './pack-reveal';
import { tossOverlay, tossShowing, tossTitheMark } from './toss';
import { WAGER_STAKE, wagerCost, wagerOnOffer } from '../game/wagers';
import { betTarget, lineTarget, burnLoses, handHeld, handOverDim, handPeeked, handTurn, heldCaption, lostLineLabel, pocketedSlot, stakeReceipt, stakedItem, tileBackHtml, wagerBoxShowing, wagerCard, wagerCardGhost, wagerCardShowing, wagerOverlay, wagerLineLabel, wagerSlip, wagerTitheMark } from './wager';
import { TAG_BY_ID } from '../game/tags';
import { tileHtml, trinketInfoHtml, trinketSlotHtml, spiritLabel, spiritInfoHtml, ENH_INFO, SUIT_NAME, tileName, g, fortuneInfoHtml } from './components';
import { moonArt, moonPath, moonPhaseSvg, scaleHtml, type MoonMood } from './icons';
import { failCause, failQuip, winQuip } from './moon-talk';
import { gateCtxFromProfile } from './dialogue-gates';
import { ledgerStatus } from '../game/ledger';
import { collectorExit, collectorSaysFor } from './collector-lines';
import { ledgerSummary, dailyReach, prettyDay, prettyWeek, weekReach, boardHtml as dailyBoardHtml, pauseModal, settingsModal, quickRefHtml, inboxModal } from './views-menu';
import { touchUI } from './input';
import { cornerHtml, handFan } from './hand-fan';
import { playtestMode } from './playtest';
import { esc, dealBadge } from './components';
import { runShareCode } from '../game/share';
import { boardAvailable } from './leaderboard';

/** Empty places: a bare brass peg on the Trinket rail, a dashed slot for a Spirit (rack.css). */
const EMPTY_PEG = '<div class="trinket empty" title="Empty Trinket peg"></div>';
const EMPTY_SPIRIT = '<div class="sp-slot empty" title="Empty Spirit slot"></div>';

/** The Trinket rail: a peg for every slot, held trinkets hanging from theirs. `--n` lets rack.css fit any number. */
function rackHtml(r: RunState, inShop: boolean): string {
  const boss = activeBoss(r);
  const marked = markedTrinket(r);
  const slots: string[] = [];
  const n = Math.max(trinketSlots(r), r.trinkets.length);
  const staked = stakedItem(r)?.uid;
  for (let i = 0; i < n; i++) {
    const t = r.trinkets[i];
    if (!t) { slots.push(EMPTY_PEG); continue; }
    const disabled = t.uid === marked;
    const body = `${trinketInfoHtml(t, r)}
      ${disabled ? `<p class="warn">Marked by ${boss?.name ?? 'the Thief'}: does nothing ${inShop ? 'in the first Tally' : 'this Tally'}.</p>` : ''}
      <div class="tip-actions">
        <button class="mini" data-act="move" data-uid="${t.uid}" data-dir="-1" ${i === 0 ? 'disabled' : ''} title="Move left">◀</button>
        <button class="mini" data-act="move" data-uid="${t.uid}" data-dir="1" ${i === r.trinkets.length - 1 ? 'disabled' : ''} title="Move right">▶</button>
        ${inShop ? `<button class="mini sell" data-act="sell" data-uid="${t.uid}" ${canSell(r, t.uid) ? '' : 'disabled'}>Sell $${sellPrice(t)}</button>` : ''}
      </div>`;
    const slot = trinketSlotHtml(t, { disabled, open: S.ui.openTrinket === t.uid, body });
    slots.push(t.uid === staked ? slot.replace('<div class="trinket ', '<div class="trinket wg-staked ') : slot);
  }
  placePocketed(r, slots);
  return `<div class="rack" aria-label="Trinkets" style="--n:${slots.length}"><div class="rail">${slots.join('')}</div><div class="rack-count">${r.trinkets.length}/${trinketSlots(r)}</div></div>`;
}

/** Rounds repaid so far, out of the whole run (24), for the Moon's phase. */
export function moonProgress(r: RunState): { paid: number; total: number } {
  const total = NIGHTS * 3;
  const paid = r.phase === 'victory' ? total : (r.night - 1) * 3 + r.hour + (r.phase === 'reward' ? 1 : 0);
  return { paid: Math.min(total, paid), total };
}

/** Which face the Moon wears: its mood darkens as the Nights run out; it grins through Collector rounds,
 *  is stunned when you win and laughs when you lose. */
/** The Moon's anger climbs with each round of the Reckoning: stern (Principal), angry (Vig), furious (Penalty). */
export function reckFace(hour: number): MoonMood {
  return hour <= 0 ? 'reckoning1' : hour === 1 ? 'reckoning2' : 'reckoning';
}

export function moonMood(r: RunState | null): MoonMood {
  if (!r || r.tutorial) return 'smug';
  if (r.phase === 'victory') return r.reckoning ? 'paid' : 'stunned';
  if (r.phase === 'gameover') return 'laugh';
  if (r.reckoning) return reckFace(r.hour);
  if (r.phase === 'play' && activeBoss(r)) return 'grin';
  return r.night <= 2 ? 'smug' : r.night <= 4 ? 'greedy' : r.night <= 6 ? 'impatient' : 'furious';
}

/** A pixel speaker (9×9, two screen pixels to one) for the sound-effects toggle. It stays the same when sound is off:
 *  the button dims instead, the way the music button does. */
const SPEAKER = '<svg class="speaker" viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 3h2v3h-2zM2 2h1v5h-1zM3 1h1v7h-1zM4 0h1v9h-1zM6 3h1v3h-1zM7 1h1v1h-1zM8 2h1v5h-1zM7 7h1v1h-1z"/></svg>';

/** The racks on the left, the icons (☰ menu last) on the right. No title mark: the window and the menus carry the name,
 *  and the round's place in the run is in the left panel and on each reward screen. */
export function topbar(r: RunState | null, inShop: boolean): string {
  return `<header class="topbar">
    ${r ? rackHtml(r, inShop) : ''}
    ${r ? (inShop ? spiritRackHtml(r) : spiritsButton(r)) : ''}
    <div class="settings">
      <button class="icon-btn" data-act="speed" title="Scoring speed">${S.ui.speed}×</button>
      <button class="icon-btn ${S.ui.muted ? 'off' : ''}" data-act="mute" title="Sound effects" aria-label="Sound effects" aria-pressed="${!S.ui.muted}">${SPEAKER}</button>
      <button class="icon-btn ${S.ui.music ? '' : 'off'}" data-act="music" title="Music" aria-label="Music" aria-pressed="${S.ui.music}">♫</button>
      <button class="icon-btn" data-act="help" title="Rules">?</button>
      ${playtestMode() === 'on' ? '<button class="icon-btn fb-btn" data-act="feedback" title="Send feedback to the developer">✎</button>' : ''}
      <button class="icon-btn menu-btn" data-act="pause" title="Menu (Esc)" aria-label="Menu">☰</button>
    </div>
  </header>`;
}

/** What the Moon is saying in the Reckoning (kept on the run so rebuilding the screen never changes it). */
export function moonBubble(r: RunState): string {
  return r.reckoning && r.moonSays ? `<div class="reck-bubble" role="status">${moonArt(r.phase === 'victory' ? 'paid' : reckFace(r.hour), 'moon-art reck-face')}<div><div class="who">The Moon</div><p>${esc(r.moonSays)}</p></div></div>` : '';
}

/** Wilbur behind his counter: poke him for a quip, which opens in a bubble beside him. A gold "!" by his shoulder says
 *  there is something new while the bubble is closed. */
export function merchantBubble(): string {
  const m = S.ui.merchant;
  if (!m) return '';
  const mood = m.flash ?? m.mood; // a passing reaction, or the face of the line he is saying
  const url = artUrl('merchant', mood);
  const face = url ? `<img class="art-img merchant-face" src="${url}" alt="" draggable="false">` : '<span class="merchant-face fallback" aria-hidden="true">☉</span>';
  const open = S.ui.wilburOpen;
  const more = open ? m.queue.length > 0 : S.ui.wilburSeen !== m.say;
  const label = open ? (more ? 'Hear more from Wilbur' : 'Chat with Wilbur') : more ? 'Wilbur has something to say' : 'Poke Wilbur';
  const title = open ? (more ? 'He has more to say' : 'Poke Wilbur') : 'Hear Wilbur';
  const bang = !open && more ? '<span class="merchant-bang" aria-hidden="true">!</span>' : '';
  const say = open ? `<div class="say" role="status"><div class="who">Wilbur Fizzlebottom</div><p>${esc(m.say)}${more ? ' <span class="more-cue" aria-hidden="true">▸</span>' : ''}</p></div>` : '';
  return `<div class="merchant-bubble mood-${mood}${open ? '' : ' tap'}${more ? ' more' : ''}"><button class="merchant-pic" data-act="merchant" aria-label="${label}" title="${title}">${face}${bang}</button>${say}</div>`;
}

function hourCard(r: RunState): string {
  const boss = activeBoss(r);
  const tonight = BOSS_BY_ID[r.bossId];
  // In the Collector's round its rule is the headline; before that, one quiet line (the rule is a hover away).
  // A Collector whose rule changes from Tally to Tally shows only where it stands now: the full rule was read in its
  // entrance, and hovering, holding or the controller's A brings it back (data-tip). One whose rule stays put shows the rule,
  // less its "Asks for …" (the scale shows the debt). When that is the whole rule (`whole`), no description opens to repeat it,
  // unless a short phone has cut it (showTip in main.ts).
  const now = boss ? bossNow(r) : '';
  const collector = r.tutorial && !boss ? '' : boss
    ? `<div class="boss ${!now && !ASKS.test(boss.desc) ? 'whole' : ''}" data-tip="collector:${boss.id}"><span class="bg">${collectorPic(boss.id, g(boss.glyph))}</span><div>${boss.finale ? '<small>The final Collector</small>' : ''}<b>${boss.name}</b>${now || `<p>${boss.desc.replace(ASKS, '')}</p>`}</div></div>`
    : `<div class="boss-next" data-tip="collector:${tonight.id}">${collectorPic(tonight.id, g(tonight.glyph), 'sm')}<span>${tonight.finale ? 'Final Collector' : 'Collector'}: <b>${tonight.name}</b></span></div>`;
  return `<div class="hour-card ${boss ? 'is-boss' : ''} ${tonight?.finale ? 'is-finale' : ''} ${r.reckoning ? 'is-reck' : ''}">
    <div class="hc-top"><span class="night">${r.reckoning ? 'The Reckoning' : `Night ${r.night}<span>/${r.endless ? '∞' : NIGHTS}</span>`}</span>
      <span title="Round ${r.hour + 1} of 3">${lanternsSvg(r.hour)}</span></div>
    <div class="hour-name">${r.reckoning ? `Round ${r.hour + 1} of 3` : boss ? 'The Collector' : HOUR_NAMES[r.hour]}</div>
    ${collector}
  </div>
  ${skipButton(r)}`;
}

/** The "Asks for 40% less." a Collector's rule ends with: the card leaves it to the scale, which shows the debt itself. */
const ASKS = / Asks for \d+% (?:less|more)\.$/;

const CELL_NAMES = ['top-left corner', 'top edge', 'top-right corner', 'left edge', 'center', 'right edge', 'bottom-left corner', 'bottom edge', 'bottom-right corner'];

/** Where a Collector whose rule changes from Tally to Tally stands now (in the market: where it will start). */
function bossNow(r: RunState): string {
  const boss = activeBoss(r);
  if (!boss || (r.phase !== 'play' && r.phase !== 'shop')) return '';
  const when = r.phase === 'shop' ? 'First Tally' : 'This Tally';
  const parts: string[] = [];
  if (boss.movingSeal) parts.push(`${when}: the ${CELL_NAMES[taxCell(r)]} is barred.`);
  if (boss.ringTurn) parts.push('At the Tally the outer tiles ride one step clockwise: the line tags read the Loom after the turn.');
  if (boss.mirrorLoom) parts.push(`${when}: the Loom is ${mirrored(r) ? 'upside down' : 'upright'}.`);
  const toll = tollFor(r);
  if (toll) parts.push(`${when}'s toll: $${toll}${r.phase === 'play' && r.gold < toll ? ', and you cannot pay it: half score' : ''}.`);
  if (boss.stealTrinket) {
    const m = r.trinkets.find((t) => t.uid === markedTrinket(r));
    parts.push(m ? `${when}: ${TRINKET_BY_ID[m.id].name} is marked.` : 'No trinkets to mark.');
  }
  if (boss.fareTile && r.phase === 'play') {
    const f = fareCell(r);
    parts.push(f >= 0 ? `This Tally he takes your ${tileName(r.grid[f]!)}, in the ${CELL_NAMES[f]}.` : 'He takes the highest tile you place.');
  }
  if (boss.impostors && r.phase === 'play') {
    const out = r.grid.filter((t) => t?.impostor).length + r.discard.filter((t) => t.impostor).length;
    parts.push(`Impostors unmasked: ${out} of ${boss.impostors}.`);
  }
  if (boss.repeatsHalve && r.phase === 'play') {
    const played = playedThisRound(r);
    const xs = PATTERN_ORDER.filter((p) => played[p]).map((p) => `${PATTERNS[p].name} ×${played[p]}`);
    parts.push(xs.length ? `Scored this round: ${xs.join(', ')}.` : 'Nothing scored yet: every pattern pays in full.');
  }
  if (boss.inOrder && r.phase === 'play') {
    const next = openCells(r)[0];
    if (next !== undefined) parts.push(`Your next tile goes in the ${CELL_NAMES[next]}.`);
  }
  if (boss.hoardTax) {
    const pct = Math.round(hoardShare(r) * 100);
    parts.push(r.phase === 'shop' ? `Holding $${Math.max(0, r.gold)}: the debt is ${pct}% bigger.` : `You came in with $${r.hoardGold ?? 0}: the debt is ${pct}% bigger.`);
  }
  return parts.length ? `<em class="boss-now">${parts.join(' ')}</em>` : '';
}

/** Skip Dusk or Midnight for a Tag (only before anything has been done this round). Once the round is under way
 *  the offer closes but its row stays, greyed out, so the panel below it never jumps up on the first tile. */
function skipButton(r: RunState): string {
  const slip = wagerSlip(r); // a taken wager of Glim's prints its slip here instead (ui/wager.ts)
  if (slip) return slip;
  const t = r.skipTag && r.hour < 2 && !r.tutorial ? TAG_BY_ID[r.skipTag] : undefined;
  if (!t) return '';
  const label = `<span>Skip ${HOUR_NAMES[r.hour]} for</span> <b>${artIcon('tag', t.id, g(t.glyph))} ${t.name}</b>`;
  if (!canSkip(r)) return `<div class="skip-btn closed" aria-disabled="true" data-tip="tag:${t.id}" title="${wagerOnOffer(r) ? 'Answer Glim first: pass on the wager and the Skip is yours.' : 'Too late to skip: a round can only be skipped before you place a tile, Burn or use a Fortune in it.'}">${label}</div>`;
  return `<button class="skip-btn" data-act="skip-round" data-tip="tag:${t.id}" title="Skip ${HOUR_NAMES[r.hour]}: no pay and no market after it, but take the Tag.">
    ${label}</button>`;
}

const esc2 = (s: string) => s.replace(/"/g, '&quot;');

/** The last Tally's total while it is still on show: the round goes on, the Loom is empty again, no tile placed yet. */
function justScored(r: RunState): number | null {
  const s = S.ui.scored;
  return s && r.phase === 'play' && !S.ui.animating && performance.now() < s.until && !r.grid.some(Boolean) ? s.total : null;
}

/** Live Chips × Mult for the Loom as it stands, before you Tally (like Balatro's hand preview). */
export function projectionHtml(r: RunState, res?: { chips: number; mult: number; total: number; lines: unknown[]; read: number }, previewing = false): string {
  const live = r.phase === 'play' && !S.ui.animating;
  const p = res ?? (live && S.ui.preview ? projectTally(r) : null);
  // Riding Call Your Shot or Over the Line: what counts is the number Glim called, or what is left to Glim's line.
  const bet = betTarget(r);
  const toLine = lineTarget(r) != null;
  const need = bet ?? Math.max(0, r.target - r.score);
  const chips = p && p.lines.length ? fmt(p.chips) : '0';
  const mult = p && p.lines.length ? fmt(p.mult) : '0';
  let total = '';
  if (p && p.lines.length) {
    const pays = p.total >= need;
    const say = bet != null && toLine ? (pays ? 'reaches Glim’s line ✓' : `${Math.round((100 * p.total) / Math.max(1, need))}% of the ${fmt(need)} to Glim’s line`)
      : bet != null ? (pays ? 'makes Glim’s number ✓' : `${Math.round((100 * p.total) / Math.max(1, need))}% of Glim’s ${fmt(need)}`)
      : pays ? 'pays the round ✓' : `${Math.round((100 * p.total) / Math.max(1, need))}% of the ${fmt(need)} still owed`;
    total = `<div class="cm-total proj ${pays ? 'pays' : ''}" id="cmTotal"><small>${previewing ? 'if placed here' : 'this Loom scores'}</small>${fmt(p.total)}<small class="need">${say}</small></div>`;
  } else if (justScored(r) !== null) {
    total = `<div class="cm-total just-scored" id="cmTotal"><small>the last Tally scored</small>${fmt(justScored(r)!)}</div>`;
  } else {
    // At rest the box only hints: a finished Tally's score has already gone into the scale's running total. A complete
    // line with no pattern scores nothing, so then the hint says that instead of asking for a line that is already there.
    const hint = !live || !S.ui.preview ? '' : p?.read ? 'no complete line makes a pattern' : 'complete a line to see its score';
    total = `<div class="cm-total" id="cmTotal"><small class="cm-hint">${hint}</small></div>`;
  }
  return `<div class="cm-wrap ${S.ui.preview ? '' : 'bare'}" id="cmWrap"><div class="cm ${p && p.lines.length && live ? 'is-proj' : ''}">
      <div class="chips" id="chips">${chips}</div><span class="x">×</span><div class="mult" id="mult">${mult}</div>
    </div>${total}</div>`;
}

/** The compact stage has no room for a total beside the plates, so what the Loom would score is written in the debt
 *  box, on a line of its own over the score ("+6,785"), green once it pays the round. Empty until a line is complete, and a grey "+0" while the
 *  complete lines make no pattern; a Tally rolls its total here, and it stays on show a moment after. */
export function scaleGainHtml(r: RunState, res?: { total: number; lines: unknown[]; read: number }, previewing = false): string {
  const live = r.phase === 'play' && !S.ui.animating;
  if (!S.ui.preview) return '<div class="ledger-gain" id="ledgerGain"></div>'; // the score number counts up as the Tally plays instead
  const p = res ?? (live ? projectTally(r) : null);
  const when = previewing ? 'Placed here, the Loom would score' : 'Tally now and the Loom scores';
  if (p?.read && !p.lines.length) return `<div class="ledger-gain nil" id="ledgerGain" title="${when} nothing: no complete line makes a pattern.">+0</div>`;
  if (!p || !p.lines.length) {
    const last = justScored(r);
    return last === null ? '<div class="ledger-gain" id="ledgerGain"></div>' : `<div class="ledger-gain just-scored ${last ? '' : 'nil'}" id="ledgerGain" title="Your last Tally scored ${fmt(last)}.">+${fmt(last)}</div>`;
  }
  const bet = betTarget(r);
  const pays = p.total >= (bet ?? Math.max(0, r.target - r.score));
  const toLine = lineTarget(r) != null;
  const tip = `${when} ${fmt(p.total)}${pays ? (bet != null ? (toLine ? ', enough to reach Glim’s line' : ', enough to make Glim’s number') : ', enough to pay the round') : bet != null ? (toLine ? ` of the ${fmt(bet)} to Glim’s line` : ` of the ${fmt(bet)} Glim called`) : ''}.`;
  return `<div class="ledger-gain ${pays ? 'pays' : ''}" id="ledgerGain" title="${tip}">+${fmt(p.total)}</div>`;
}

/** Pixel sprites for what a round gives you: a tally stick per Tally, a flame per Burn. Spent ones stay as hollow sockets / ash. */
const STICK = '<path class="o" d="M1 0h3v1h1v7h-1v1h-3v-1h-1v-7h1z"/><rect class="a" x="1" y="1" width="3" height="7"/><rect class="h" x="1" y="1" width="1" height="7"/><rect class="d" x="3" y="1" width="1" height="7"/>';
const FLAME = '<path class="a" d="M3 0h1v2h1v2h1v3h-1v1h-3v-1h-1v-3h1v-2h1z"/><path class="h" d="M3 3h1v1h1v2h-1v1h-1v-1h-1v-2h1z"/>';
function pip(kind: 'tally' | 'burn', on: boolean, just: boolean): string {
  const vb = kind === 'tally' ? '0 0 5 9' : '0 0 7 9';
  return `<svg class="pip pip-${kind} ${on ? 'on' : 'off'}${just ? ' just' : ''}" viewBox="${vb}" shape-rendering="crispEdges" aria-hidden="true">${kind === 'tally' ? STICK : FLAME}</svg>`;
}
/** A row of marks: left of max, drawn at a glance. Past 8 it shows one mark and ×n. `just` hops the sprite that was spent a moment ago. */
function pips(left: number, max: number, kind: 'tally' | 'burn', just: boolean, cap = 8): string {
  const m = Math.max(max, left);
  const label = `${left} of ${m}`;
  if (m > cap) return `<span class="pip-row" role="img" aria-label="${label}">${pip(kind, left > 0, false)}<em>×${left}</em></span>`;
  const marks = Array.from({ length: m }, (_, i) => pip(kind, i < left, just && i === left)).join('');
  return `<span class="pip-row ${m > 3 ? 'many' : ''}" role="img" aria-label="${label}">${marks}</span>`;
}

/** Tonight's tithe after Glim's Toss: a class for its colour, and a few words for its title. */
const tossClass = (r: RunState): string => { const c = r.toss?.calls[r.night]; return c === 'tails' || (c === 'heads' && !titheFor(r, r.night)) ? `toss-${c}` : ''; }; // (not the waived green with a Last Call owed)
const tossNote = (r: RunState): string => { const c = r.toss?.calls[r.night]; return c === 'heads' ? ". Glim's Toss came up heads: waived tonight" : c === 'tails' ? ". Glim's Toss came up tails: doubled tonight" : ''; };

function leftPanel(r: RunState): string {
  const spent = S.ui.justSpent;
  S.ui.justSpent = ''; // the hop plays once, on the first draw after the spend
  const f = Math.min(1, r.score / Math.max(1, r.target));
  const line = lineTarget(r); // Over the Line riding on a paid round: the numbers read against Glim's line
  const proj = r.phase === 'play' && !S.ui.animating && S.ui.preview ? projectTally(r) : undefined; // scored once for the plates and the scale
  return `<aside class="panel left ${r.hour === 2 ? 'boss-hour' : ''}">
    ${hourCard(r)}
    <div class="ledger ${S.ui.preview ? 'previews' : ''}" title="Pay the round's debt before your Tallies run out. The scale levels as you pay.">
      ${(() => { const sc = scaleHtml(f, r.score >= r.target, r.score >= r.target * SCALE_BREAK); return sc ? `<span class="ledger-scale">${sc}</span>` : `<span class="ledger-moon">${moonPhaseSvg(f, { size: 54, mood: moonMood(r) })}</span>`; })()}
      <div class="ledger-nums">${line != null ? '<label class="wg-line-lbl" title="The debt is paid. Over the Line: reach Glim’s line, or stop">Glim’s line</label>' : ''}
        <div class="ledger-line"><b id="score" class="score">${fmt(r.score)}</b>${scaleGainHtml(r, proj)}<span class="owed"><span class="of">/</span> <b class="target ${line != null ? 'wg-line' : ''}">${fmt(line ?? r.target)}</b></span></div></div>
    </div>
    ${projectionHtml(r, proj)}
    <div class="counters ledger-rows">
      <div title="Tallies left: each one scores the Loom"><label>Tallies</label><span class="pips">${pips(r.talliesLeft, r.talliesMax ?? r.talliesLeft, 'tally', spent === 't')}</span><b class="c-tally">${r.talliesLeft}</b></div>
      <div title="Burns left: swap out tiles from your hand"><label>Burns</label><span class="pips">${pips(r.burnsLeft, r.burnsMax ?? r.burnsLeft, 'burn', spent === 'b')}</span><b class="c-burn">${r.burnsLeft}</b></div>
      <div class="money-row">
        <div title="Your gold"><label>Purse</label><b class="c-gold" id="gold">$${r.gold}</b></div>
        ${(() => { const wm = wagerTitheMark(r); return `<div class="tithe-cell ${r.gold < titheFor(r, r.night) ? 'short' : ''} ${tossClass(r)} ${wm.cls}" style="${wm.style}" title="Paid to the Moon at dawn, after the Collector's round${tossNote(r)}${wm.note}${r.gold < titheFor(r, r.night) ? '. Your purse cannot cover it yet.' : ''}"><label>Tithe</label><b>$${titheFor(r, r.night)}</b></div>`; })()}
      </div>
    </div>
    ${fortuneTray(r)}
  </aside>`;
}

/** Ids of tiles currently selected as Fortune targets. */
export function fortuneSelection(r: RunState): number[] {
  return r.phase === 'play' ? S.ui.selected : S.ui.packSel;
}

/** The Fortune now waiting for tiles: a held one that is open, else a pack's chosen one. */
function aimingFortune(r: RunState): string | null {
  const held = S.ui.fortune >= 0 ? r.fortunes[S.ui.fortune] : undefined;
  if (held) return held;
  const o = r.phase === 'shop' && r.pack ? r.pack.options[packFocus(r)] : undefined;
  return o?.fortuneId ?? null;
}
/** Why the Fortune now open can do nothing to this tile, or null. Says nothing a Collector hides: a Spirit dressed up by
 *  the Masked Guest, or a hidden suit, is left to be picked. */
export function fortuneRefuses(r: RunState, tileId: number): string | null {
  const id = aimingFortune(r), t = (r.phase === 'play' ? r.hand : r.pack?.dealt ?? []).find((x) => x.id === tileId);
  return id && t ? cannotChange(id, r.phase === 'play' ? handFace(r, t) : t, suitHidden(r, t)) : null;
}

/** Held Fortunes: click one to open it, then Use (on selected tiles) or Sell. */
export function fortuneTray(r: RunState): string {
  const n = fortuneSlots(r);
  const slots: string[] = [];
  for (let i = 0; i < Math.max(n, r.fortunes.length); i++) {
    const id = r.fortunes[i];
    if (!id) { slots.push('<div class="fortune empty" title="Empty Fortune slot"></div>'); continue; }
    const f = FORTUNE_BY_ID[id];
    slots.push(`<button class="fortune grp-${f.group.toLowerCase()} ${S.ui.fortune === i ? 'open' : ''}" data-act="fortune" data-i="${i}" ${S.ui.fortune === i ? '' : `data-tip="fortune:${id}"`}><span class="fg ${artImg('fortune', id) ? 'fg-art' : ''}">${artImg('fortune', id) || g(f.glyph)}</span><span class="fn">${f.name}</span></button>`);
  }
  const open = S.ui.fortune >= 0 && r.fortunes[S.ui.fortune] ? S.ui.fortune : -1;
  let panel = '';
  if (open >= 0) {
    const f = FORTUNE_BY_ID[r.fortunes[open]];
    const chk = checkFortune(r, open, fortuneSelection(r));
    panel = `<div class="fortune-panel"><p><b>${f.name}</b> ${f.desc}</p>
      <div class="row-actions"><button class="btn ${chk.ok ? 'primary' : ''}" data-act="use-fortune" data-i="${open}" ${chk.ok ? '' : 'disabled'}>${chk.label || 'Use'}</button>
      <button class="mini sell" data-act="sell-fortune" data-i="${open}">Sell $${FORTUNE_SELL}</button></div></div>`;
  }
  return `<div class="fortune-tray"><div class="ft-head"><label>Fortunes</label><small>${r.fortunes.length}/${n}</small></div><div class="ft-slots">${slots.join('')}</div>${panel}</div>`;
}

function rightPanel(r: RunState): string {
  const sp = spirits(r);
  const live = r.phase === 'play' || r.phase === 'reward';
  const left = live ? r.drawPile : r.bag;
  const bySuit = (['coin', 'moon', 'knot', 'omen'] as const).map((su) => ({ su, n: left.filter((t) => !t.spirit && t.suit === su).length }));
  const spLeft = left.filter((t) => t.spirit).length;
  return `<aside class="panel right">
    <button class="side-btn" data-act="patterns" title="Pattern values and levels (P)">
      <span class="sb-head"><b>Patterns</b><kbd>P</kbd></span>
      <small>See what each line can make and its current level</small>
    </button>
    <button class="side-btn bag-btn" data-act="bag" title="Tiles left to draw (V)">
      <span class="sb-head"><b>Bag</b><span class="bag-num">${left.length}<small>/${r.bag.length}</small></span><kbd>V</kbd></span>
      <span class="bag-suits">${bySuit.filter((x) => x.n || x.su !== 'omen').map((x) => `<span class="bs suit-${x.su}" title="${SUIT_NAME[x.su]}s left">${x.su === 'omen' ? '✦' : suitSvg(x.su, 14)}<b>${x.n}</b></span>`).join('')}${sp.length ? `<span class="bs bs-spirit" title="Spirit Tiles left">${g('✺')}<b>${spLeft}</b></span>` : ''}</span>
    </button>
    ${tonightCard(r)}
    ${r.tutorial ? '' : runInfoCard(r)}
    ${r.tutorial ? '' : panelCloth(r.cloth ?? [], S.ui.colorMode)}
  </aside>`;
}

/** Tonight's three rounds at a glance: what each one asks. */
function tonightCard(r: RunState): string {
  const boss = BOSS_BY_ID[r.bossId];
  if (r.reckoning) {
    const rows = [0, 1, 2].map((h) => {
      const state = h < r.hour ? 'done' : h === r.hour ? 'now' : '';
      return `<li class="${state}"><span class="tn-mark">${state === 'done' ? '✓' : state === 'now' ? '▸' : ''}</span><span class="tn-name">${RECKONING_NAMES[h]}</span><b>${fmt(h === r.hour ? r.target : targetFor(r, r.night, h))}</b></li>`;
    }).join('');
    return `<section class="side-card tonight"><h4>The Reckoning <small>the Moon, in person</small></h4><ol class="tn-rounds">${rows}</ol><p class="tn-boss-desc">${boss.desc}</p></section>`;
  }
  const rows = [0, 1, 2].map((h) => {
    const state = h < r.hour ? 'done' : h === r.hour ? 'now' : '';
    // The Collector's picture stands in the mark's column until their round, so every name starts at the same edge.
    const pic = h === 2 ? collectorPic(boss.id, g(boss.glyph), 'sm') : '';
    const label = h === 2 ? `<span class="tn-boss">${state === 'now' ? `${pic} ` : ''}${boss.name}</span>` : HOUR_NAMES[h];
    return `<li class="${state}"><span class="tn-mark">${state === 'done' ? '✓' : state === 'now' ? '▸' : pic}</span><span class="tn-name">${label}</span><b>${fmt(h === r.hour ? r.target : targetFor(r, r.night, h))}</b></li>`;
  }).join('');
  return `<section class="side-card tonight">
    <h4>Tonight</h4>
    <ol class="tn-rounds">${rows}</ol>
    ${r.tutorial || activeBoss(r) ? '' : `<p class="tn-boss-desc">${boss.desc}</p>`}
  </section>`;
}

function runInfoCard(r: RunState): string {
  const sat = SATCHEL_BY_ID[r.satchelId];
  return `<section class="side-card run-info">
    ${r.challenge ? `<div><span>Challenge</span><b data-tip="challenge:${r.challenge}">${CHALLENGE_BY_ID[r.challenge]?.name ?? ''}</b></div>` : ''}
    <div><span>Satchel</span><b>${sat.name}</b></div>
    <div title="${esc2(DEBTS[r.debt - 1].desc)}"><span>Debt</span><b>${r.debt}</b></div>
    <div><span>Seed</span><b class="mono">${r.daily ? `<span class="daily-tag">Daily · ${prettyDay(r.daily)}</span>` : r.weekly ? `<span class="daily-tag">Endless Week · ${prettyWeek(r.weekly)}</span>` : esc(r.seedText)}</b></div>
    ${r.charters.length ? `<div><span>Charters</span><b class="charter-row">${charterChips(r.charters)}</b></div>` : ''}
    ${r.tags.length ? `<div><span>Tags waiting</span><b class="charter-row">${tagChips(r.tags)}</b></div>` : ''}
  </section>`;
}

/** Balatro-style "run info": every pattern, its level and value. */
function patternsModal(r: RunState): string {
  const rows = PATTERN_ORDER.map((id) => {
    const p = PATTERNS[id];
    const v = patternValue(id, r.levels[id]);
    return `<li><span class="pn">${p.name}<small>lv ${r.levels[id]}</small></span><span class="pv"><i class="c">${v.chips}</i> × <i class="m">${v.mult}</i></span><span class="pr">${p.rule}</span></li>`;
  }).join('');
  return `<div class="overlay" data-act="close-bg"><div class="sheet patterns-sheet">
    <h2>Patterns</h2>
    <p class="sub">Each full line scores its best pattern, best first. All scoring lines pool into one Chips × Mult, and every tile in a line adds its number in Chips.</p>
    <ul class="patterns">${rows}</ul>
    <h3 class="secret-h">Secret patterns</h3>
    <p class="sub">Read across the whole Loom after its lines: each adds its Chips and Mult, then multiplies the Mult.</p>
    <ul class="patterns secret">${secretRows()}</ul>
    <button class="btn" data-act="close">Close</button>
  </div></div>`;
}

/** Secret Loom patterns: named once found (profile.seen.loom), otherwise ??? with a hint. */
function secretRows(): string {
  const found = S.profile.seen.loom ?? [];
  return LOOM_PATTERNS.map((p) => found.includes(p.id)
    ? `<li><span class="pn">${p.name}</span><span class="pv"><i class="c">+${p.chips}</i> <i class="m">+${p.mult}</i> <i class="x">×${p.x}</i></span><span class="pr">${p.rule}</span></li>`
    : `<li class="unknown"><span class="pn">???</span><span class="pv"><i class="x">×${p.x}</i></span><span class="pr">${p.hint}</span></li>`).join('');
}

/** Counts of tiles by suit (rows) and number (columns). */
function bagGrid(tiles: Tile[], all: Tile[], sumLabel = 'Left'): string {
  const suits = ['coin', 'moon', 'knot'] as const;
  const head = `<tr><th></th>${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<th>${n}</th>`).join('')}<th>${sumLabel}</th></tr>`;
  const rows = suits.map((su) => {
    const cells = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
      const c = tiles.filter((t) => !t.spirit && t.suit === su && t.rank === n).length;
      const tot = all.filter((t) => !t.spirit && t.suit === su && t.rank === n).length;
      return `<td class="${tot === 0 ? 'none' : c === 0 ? 'out' : ''}">${tot ? c : '·'}</td>`;
    }).join('');
    const n = tiles.filter((t) => !t.spirit && t.suit === su).length;
    return `<tr><th class="suit-${su}">${suitSvg(su, 16)}</th>${cells}<td class="sum">${n}</td></tr>`;
  }).join('');
  const om = tiles.filter((t) => !t.spirit && t.suit === 'omen').length;
  const omAll = all.filter((t) => !t.spirit && t.suit === 'omen').length;
  return `<div class="bag-grid-wrap"><table class="bag-grid">${head}${rows}</table>
    ${omAll ? `<p class="muted">Omens (wild): ${om} of ${omAll} left</p>` : ''}</div>`;
}

function boardHtml(r: RunState): string {
  const boss = activeBoss(r);
  const prev = previewLines(r);
  const turned = mirrored(r);
  const flipLine = (id: string) => (turned && id[0] !== 'd' ? `${id[0]}${2 - Number(id[1])}` : id); // the rows and columns swap ends when the Loom is turned
  const marker = (id0: string, pos: string) => {
    const id = flipLine(id0);
    const p = prev.find((x) => x.line.id === id)!;
    const state = p.disabled ? 'off' : p.pattern ? 'ready' : p.full ? 'dead' : '';
    // The Parrot: a repeated pattern shows the share of its bonus it still pays.
    const share = p.repeat ? ` <i class="m-share">${['', '½', '¼', '⅛'][p.repeat] ?? `1/${2 ** p.repeat}`}</i>` : '';
    const text = p.disabled ? '✕' : p.pattern ? PATTERNS[p.pattern].name + share : p.full ? '—' : '';
    const arrow = { r: '◂', c: '▾', d: id === 'd0' ? '↘' : '↙' }[id[0] as 'r' | 'c' | 'd'];
    return `<div class="marker ${state} ${pos}" data-line="${id}" title="${p.line.label}"><span class="ar">${arrow}</span><span class="mt">${text}</span></div>`;
  };
  // The Funhouse turns the Loom 180 degrees (every other Tally): the cell you see at position i then holds logical cell
  // 8 - i, so a tile lands where you click.
  const flip = turned;
  // The Hawker (and the Principal) fill the Loom in reading order: the next cell glows, and a tile played anywhere lands there.
  const next = boss?.inOrder && r.phase === 'play' ? openCells(r)[0] ?? -1 : -1;
  // The Ferryman: the tile he will take as his fare when you Tally.
  const fare = r.phase === 'play' ? fareCell(r) : -1;
  const cells = r.grid.map((_, i) => {
    const L = flip ? 8 - i : i;
    const t = r.grid[L];
    const sealed = isSealed(r, L);
    const inner = t ? tileHtml(t, { cls: 'placed' }) + (L === fare ? '<span class="fare-mark" title="The Ferryman takes this tile as his fare: it will not score">⚓\uFE0E</span>' : '') : sealed ? '<span class="seal">⊘</span>' : '';
    const key = 'QWEASDZXC'[i];
    // A Rooted tile that has stayed through a Tally glows, with a badge of what it adds at the next one.
    const root = t?.enh === 'rooted' && t.rootN ? `<span class="rootbadge" data-id="${t.id}" data-v="${rootChips(t)}" title="Rooted: +${rootChips(t)} Chips at the next Tally">+${rootChips(t)}</span>` : '';
    return `<div class="cell ${sealed ? 'sealed' : ''} ${t ? 'filled' : ''} ${root ? 'rooted' : ''} ${L === fare ? 'fare' : ''} ${L === next ? 'next' : ''} ${next >= 0 && !t && L !== next ? 'later' : ''}" data-cell="${i}" data-lcell="${L}" data-act="cell" data-i="${i}" style="grid-area:g${i}"${L === next ? ' title="Tiles go in reading order: the next one lands here"' : ''}>${inner}${root}${!t && !sealed ? `<span class="key">${key}</span>` : ''}</div>`;
  }).join('');
  return `<main class="board">
    <div class="loom ${boss ? 'boss-loom' : ''} ${turned ? 'mirrored' : ''} ${boss?.ringTurn ? 'carousel-loom' : ''}">
      ${boss?.ringTurn ? '<div class="carousel-mark" title="The Carousel: when you Tally, the eight outer tiles ride one step clockwise round the center before the Loom is read. The line tags already read the turned Loom."><span class="cm-ar">↻</span><span class="cm-t">turns at the Tally</span></div>' : ''}
      ${marker('d0', 'm-d0')}${marker('c0', 'm-c0')}${marker('c1', 'm-c1')}${marker('c2', 'm-c2')}${marker('d1', 'm-d1')}
      ${marker('r0', 'm-r0')}${marker('r1', 'm-r1')}${marker('r2', 'm-r2')}
      ${cells}
    </div>
  </main>`;
}

// Only newly drawn tiles play the deal animation. Each round reshuffles the whole bag, so the record starts again
// with every round: a tile seen in an earlier round deals in like the rest instead of already being there.
const dealt = new Set<number>();
let dealtRound = '';

function handBar(r: RunState): string {
  const boss = activeBoss(r);
  const busy = S.ui.animating || r.phase !== 'play';
  const round = `${r.seedText}|${r.night}|${r.hour}|${r.reckoning ? 1 : 0}`;
  if (round !== dealtRound) { dealtRound = round; dealt.clear(); }
  // Under Glim's offer the opening hand is dealt face down; it turns over when the offer is answered (ui/wager.ts).
  const faceDown = handHeld(r);
  // More tiles than an upright phone is wide overlap (ui/hand-fan.ts). (Not innerWidth: a page that is ever too wide zooms out, and that grows.)
  const fan = document.documentElement.classList.contains('staged') ? null : handFan(r.hand.length, document.documentElement.clientWidth, innerHeight);
  const inRow = (html: string, i: number) => (fan && i >= fan.front ? html.replace('class="tile ', 'class="tile front ') : html);
  const tiles = faceDown ? r.hand.map((t, i) => { const fresh = !dealt.has(t.id); dealt.add(t.id); return inRow(tileBackHtml(i, fresh), i); }).join('') + heldCaption() : r.hand.map((t, i) => {
    const sel = S.ui.selected.includes(t.id) ? 'sel' : '';
    const face = handFace(r, t); // a Spirit the Masked Guest disguises gets no HELD badge
    const held = face.spirit && SPIRIT_BY_ID[face.spirit.id].onHeld ? 'held-power' : '';
    const fresh = dealt.has(t.id) ? '' : 'fresh';
    dealt.add(t.id);
    const turn = handTurn(r, i);
    const no = r.phase === 'play' && fortuneRefuses(r, t.id) ? 'cant' : '';
    const html = tileHtml(face, { hidden: boss?.hideSuits, cls: `in-hand ${sel} ${held} ${fresh} ${no} ${turn.cls}`, attrs: `data-act="hand" data-id="${t.id}" data-hand-tile="${t.id}" draggable="false" data-i="${i}" style="--i:${i};${turn.style}"` });
    const corner = fan?.corners ? cornerHtml({ suit: face.suit, rank: face.rank, enh: face.enh, hidden: !!boss?.hideSuits && face.suit !== 'omen', spirit: !!face.spirit }) : '';
    return inRow(corner || turn.lid ? html.replace(/<\/div>\s*$/, `${corner}${turn.lid}</div>`) : html, i);
  }).join('') + (handPeeked(r) ? heldCaption(true) : '');
  const placed = canTally(r);
  const canBurn = !busy && r.burnsLeft > 0 && S.ui.selected.length > 0;
  const open = openCells(r).length;
  const fOpen = S.ui.fortune >= 0 ? FORTUNE_BY_ID[r.fortunes[S.ui.fortune]] : undefined;
  return `<footer class="handbar ${handOverDim(r) ? 'wg-held' : ''}">
    ${(() => {
      // With Cold Hands riding, a Burn loses the bet: the button says so (ui/wager.ts).
      const bet = r.burnsLeft > 0 ? burnLoses(r) : null;
      const title = r.burnsLeft <= 0 ? 'No Burns left this round' : bet ? `Burning loses ${bet}: tonight's tithe goes up $${WAGER_STAKE} (B)` : 'Discard selected tiles and redraw (B)';
      const small = r.burnsLeft <= 0 ? 'none left' : bet ? 'loses wager' : S.ui.selected.length ? `${S.ui.selected.length} selected` : 'select tiles';
      return `<button class="btn burn ${r.burnsLeft <= 0 ? 'spent' : ''} ${bet ? 'wg-burn-bet' : ''}" data-act="burn" ${canBurn ? '' : 'disabled'} title="${title}">Burn<small>${small}</small></button>`;
    })()}
    <div class="hand${fan ? ` fan${fan.rows > 1 ? ' rows' : ''}${fan.corners ? ' corners' : ''}` : ''}" style="--n:${r.hand.length}${fan ? `;--pitch:${fan.pitch.toFixed(2)}px;--cols:${fan.front}` : ''}">${tiles}</div>
    <button class="btn primary tally-btn" data-act="tally" ${!busy && placed ? '' : 'disabled'} title="Score the Loom now (Space)">Tally<small>${open ? `${open} open` : 'full'}</small></button>
    <div class="hand-hint">${fOpen?.target ? `${fOpen.name}: select ${fOpen.target.min === fOpen.target.max ? fOpen.target.min : `up to ${fOpen.target.max}`} tile${fOpen.target.max > 1 ? 's' : ''}, then Use` : S.ui.selected.length ? `${touchUI() ? 'Tap' : 'Click'} an empty cell to place your last-picked tile` : `Hand ${r.hand.length}/${handSize(r)} · ${touchUI() ? `drag a tile to a cell, or tap tile then cell · ${S.ui.inspect === 'tap' ? 'tap a tile once to read it' : 'hold a tile to inspect'}` : `pick a tile, then a cell · ${S.ui.inspect === 'tap' ? 'tap a tile once to read it' : 'hover or hold a tile to inspect'}`}`}</div>
  </footer>`;
}

/** The Moon lighting up as the run's debt is repaid, over one dot per round (the Collector's a little larger). The
 *  newest dot fills and sends out a ring of light as the Moon fills (juice.ts playMoonLedger). On a Collector's
 *  sheet the portrait stands in for the Moon, so `moon` is false there. */
function moonLedger(r: RunState, moon = true): string {
  const { paid, total } = moonProgress(r);
  const tonight = Math.ceil(paid / 3);
  const nights = Array.from({ length: NIGHTS }, (_, n) => `<span class="ml-night">${[0, 1, 2].map((h) => {
    const i = n * 3 + h + 1;
    const cls = [i < paid ? 'on' : i === paid ? 'new' : '', h === 2 ? 'boss' : '', i < paid && n + 1 === tonight ? 'tn' : ''].join(' ');
    return `<i class="${cls}" style="--j:${h}"><span class="fl"></span><span class="rg"></span></i>`;
  }).join('')}</span>`).join('');
  return `<div class="moon-ledger ${moon ? '' : 'no-moon'}" data-from="${(paid - 1) / total}" data-to="${paid / total}">
    ${moon ? moonPhaseSvg((paid - 1) / total, { cls: 'ml-moon', face: paid >= total, mood: moonMood(r) }) : ''}
    <div class="ml-text"><b>${paid} of ${total}</b> rounds repaid to the Moon</div>
    <div class="ml-track" aria-hidden="true">${nights}</div>
  </div>`;
}

// The payout tallies itself line by line. The screen is rebuilt on every state change, so the clock lives here:
// a rebuild mid-tally carries on from where it was (negative delays), and a finished tally stays finished.
const TALLY_STEP = 420;
let tallyClock = { key: '', t0: 0 };

/** One line of the tally: its label, the number it counts up to (ui/tally.ts), and when (ms) it appears. */
function tallyRow(cls: string, label: string, value: number, pre: string, at: number, post = ''): string {
  return `<li class="tr ${cls}" style="--at:${at}ms"><span>${label}</span><i></i><b class="num" data-to="${value}" data-pre="${pre}" data-post="${post}" data-at="${at}">${pre}${fmt(value)}${post}</b></li>`;
}

/** A line of the tally in words, not a sum (a stake wager's: what a win made of the item, or that Glim keeps it). */
function wordsRow(cls: string, label: string, words: string, at: number): string {
  return `<li class="tr ${cls}" style="--at:${at}ms"><span>${label}</span><i></i><b class="wg-words-v">${words}</b></li>`;
}

function rewardOverlay(r: RunState): string {
  const rw = r.reward!;
  const reck = !!r.reckoning;
  const after = r.gold + rw.total;
  const boss = r.hour === 2 && !reck ? BOSS_BY_ID[r.bossId] : undefined;
  const key = `${r.seedText}.${r.night}.${r.hour}.${r.stats.tallies}`;
  if (tallyClock.key !== key) tallyClock = { key, t0: performance.now() };
  const elapsed = performance.now() - tallyClock.t0;
  // Opening beats: the stamp, then the lines.
  let at = boss ? 700 : 150;
  const rows: string[] = [];
  const next = () => { const t = at; at += TALLY_STEP; return t; };
  rows.push(tallyRow('rc-debt', 'Debt paid', r.score, '', next(), ` of ${fmt(r.target)}`));
  for (const l of rw.lines) rows.push(l.wager ? tallyRow('wg-line', wagerLineLabel(l.label), l.amount, '+$', next()) : tallyRow('', l.label, l.amount, '+$', next()));
  const stake = stakeReceipt(rw.wager); // a stake wager pays or costs its item, in words
  if (stake?.won) rows.push(wordsRow('wg-line', stake.label, stake.text, next()));
  rows.push(tallyRow('tot', 'Earned', rw.total, '+$', next()));
  rows.push(tallyRow('rc-purse', 'In your purse', after, '$', next()));
  if (stake && !stake.won) rows.push(wordsRow('wg-line wg-lost wg-wide', stake.label, stake.text, next()));
  else if (rw.wager?.state === 'lost' || (rw.wager?.id === 'lastCall' && rw.wager.state === 'won')) rows.push(tallyRow('wg-line wg-lost', lostLineLabel(rw.wager), wagerCost(r, rw.wager), 'Tithe +$', next()));
  const call = r.hour === 2 && !reck ? r.toss?.calls[r.night] : undefined; // Glim's Toss, tonight
  if (rw.tithe) {
    rows.push(tallyRow('tithe', call === 'tails' ? "The Moon's tithe, doubled" : call === 'heads' ? 'Tithe waived, Last Call owed' : "The Moon's tithe", rw.tithe, '−$', next()));
    rows.push(after < rw.tithe ? tallyRow('short', 'You cannot cover it', rw.tithe - after, '$', next(), ' short') : tallyRow('left', 'You will have left', after - rw.tithe, '$', next()));
  } else if (call === 'heads') rows.push(tallyRow('tithe waived', "The Moon's tithe, waived", 0, '−$', next()));
  // The receipt's stamp lands after the last line has printed.
  const stampAt = at + 120;
  at += 300;
  const done = elapsed > at + 600;
  const short = !!rw.tithe && after < rw.tithe;
  const ticket = `${String(r.night).padStart(2, '0')}${r.hour + 1}${String(r.stats.tallies % 100).padStart(2, '0')}`;
  const exit = boss ? { ...collectorExit(boss.id), say: collectorSaysFor(r, boss.id) } : null;
  return `<div class="overlay"><div class="sheet reward ${boss ? 'rw-collector' : ''} ${done ? 'rw-done' : ''}" data-key="${key}" data-el="${Math.round(elapsed)}" style="--el:${Math.round(elapsed)}ms">
    ${boss ? `<div class="rw-story">
      <div class="rw-eyebrow">Night ${r.night} of ${NIGHTS} · Collector paid</div>
      <div class="rw-pic">${collectorPic(boss.id, `<span class="rw-glyph">${g(boss.glyph)}</span>`, 'lg')}<span class="rw-stamp" style="--at:350ms">SENT HOME</span></div>
      <h2>${boss.name}</h2>
      <p class="rw-say">“${exit!.say}”</p>
      <p class="rw-lift"><b>Their rule, lifted:</b> ${exit!.lifted}</p>
      ${moonLedger(r, false)}
    </div>`
      : reck ? `${moonBubble(r)}<h2>${RECKONING_NAMES[r.hour]} Settled</h2>`
      : `${r.tutorial ? '' : moonLedger(r)}<h2>${HOUR_NAMES[r.hour]} Settled</h2>`}
    <div class="receipt" style="--stamp:${stampAt}ms">
      <div class="rc-head" aria-hidden="true"><span>Night Market</span><span>No. ${ticket}</span></div>
      <ul class="tally">${rows.join('')}</ul>
      <div class="rc-stamp ${short ? 'short' : ''}" aria-hidden="true">${short ? 'Short' : 'Paid'}</div>
    </div>
    ${wagerCardGhost(r)}
    <button class="btn primary big" data-act="collect">${reck && r.hour === 2 ? 'Collect Your Dawn' : rw.tithe ? (after < rw.tithe ? 'Face the Moon' : 'Pay the Tithe') : call === 'heads' ? 'Greet the Dawn' : 'To the Night Market'}</button>
  </div>${r.tutorial ? '' : rewardCloth(r.cloth ?? [], S.ui.colorMode, Math.round(elapsed))}</div>`;
}

export function playView(r: RunState): string {
  // data-scene names the Collector whose painting stands behind the round (loom-bg.ts). Empty, it is the lantern street
  // (street.ts), which reads data-hour and data-weather. See backdrop.ts for which is which.
  const scene = backdropFor(r, S.profile, S.ui.backdrop);
  // data-next: the round after's painting, so it can be made ready while this round is played.
  const next = r.reckoning ? RECKONING_IDS[r.hour + 1] ?? '' : r.hour < 2 ? backdropFor(r, S.profile, S.ui.backdrop, r.hour + 1) : '';
  // data-dawn: how much of the round's Tallies are used, 0..1; the sky behind the Loom warms toward dawn with it.
  const dawn = r.talliesMax ? Math.max(0, Math.min(1, (r.talliesMax - r.talliesLeft) / r.talliesMax)) : 0;
  return `<div class="screen play" data-scene="${scene}" data-night="${r.night}" data-hour="${r.hour}" data-weather="${weatherFor(r.night)}" data-next="${next}" data-dawn="${dawn.toFixed(2)}">
    ${topbar(r, false)}
    ${leftPanel(r)}
    ${boardHtml(r)}
    ${r.phase === 'play' ? moonBubble(r) : ''}
    ${rightPanel(r)}
    ${handBar(r)}
    ${r.phase === 'play' && wagerBoxShowing(r) ? wagerOverlay(r) : ''}
    ${r.phase === 'reward' ? (wagerCardShowing(r) ? wagerCard(r) : rewardOverlay(r)) : ''}
  </div>`;
}

// ---------------------------------------------------------------- market

/** Compact face of a market item: art, name and a one-line kind (details open on click). */
function wareFace(item: ShopItem, r: RunState): { art: string; name: string; kind: string; cls: string; tip: string; detail: string; badge?: string } {
  const ed = item.edition && item.edition !== 'base' ? `ed-${item.edition}` : '';
  if (item.kind === 'trinket') {
    const d = TRINKET_BY_ID[item.trinketId!];
    return {
      // A Debt 3+ deal (stickers.ts): the card frame takes the deal's colour and the line under the name says it.
      art: artImg('trinket', d.id) || `<span class="ware-glyph rar-${d.rarity}">${g(d.glyph)}</span>`, name: d.name,
      kind: item.sticker ? `<span class="stk-say">${stickerLine(item)}</span>` : `Trinket · ${d.rarity}`,
      cls: `trinket-card rarity-${d.rarity} ${ed} ${item.sticker ? `stk-${item.sticker}` : ''}`, tip: `trinketdef:${d.id}:${item.edition ?? 'base'}`,
      detail: trinketInfoHtml({ id: d.id, edition: item.edition ?? 'base', sticker: item.sticker }, r),
      badge: dealBadge(item.sticker, BORROW_ROUNDS, item.sticker ? stickerLine(item) : ''),
    };
  }
  if (item.kind === 'spirit') {
    const t = item.tile!;
    const d = SPIRIT_BY_ID[t.spirit!.id];
    return {
      art: tileHtml(t), name: d.name, kind: `Spirit · ${d.rarity}`, cls: `spirit-card rar-${d.rarity} ${t.edition !== 'base' ? `ed-${t.edition}` : ''}`, tip: '',
      detail: spiritInfoHtml(d, 1, t.edition),
    };
  }
  if (item.kind === 'pack') {
    const k = PACKS[item.packKind!];
    const { options: opts, picks } = packShape(item.packKind!, item.big);
    return {
      art: artImg('pack', item.packKind!) || `<span class="pack-glyph">${g(k.glyph)}</span>`, name: `${item.big ? 'Big ' : ''}${k.name}`, kind: `Pick ${picks} of ${opts}`,
      cls: `pack-card pack-${item.packKind} ${item.big ? 'big' : ''}`, tip: '',
      detail: `<div class="info"><b>${item.big ? 'Big ' : ''}${k.name}</b><p>${k.desc} <b>Pick ${picks} of ${opts}.</b></p></div>`,
    };
  }
  if (item.kind === 'tile') {
    const t = item.tile!;
    // The enhancement goes on the second line, so a long name ("4 of Knots · Ember") never runs out of the card.
    const full = `${tileName(t)}${t.enh !== 'none' ? ` · ${ENH_INFO[t.enh].label}` : ''}`;
    const kind = t.enh !== 'none' ? `${ENH_INFO[t.enh].label} tile` : 'Tile for your bag';
    return { art: tileHtml(t), name: tileName(t), kind, cls: 'tile-card', tip: '', detail: `<div class="info"><b>${full}</b><p>${tileDesc(t)}</p></div>` };
  }
  const p = PATTERNS[item.pattern!];
  const lv = r.levels[item.pattern!];
  const now = patternValue(item.pattern!, lv);
  const nxt = patternValue(item.pattern!, lv + 1);
  return {
    art: artImg('star', item.pattern!) || '<span class="ware-glyph star">✦</span>', name: p.star, kind: `${p.name} → Lv ${lv + 1}`, cls: 'star-card', tip: '',
    detail: `<div class="info"><b>${p.star}</b> <small>Constellation</small><p>Raise <b>${p.name}</b> to level ${lv + 1}:<br><span class="c">${now.chips}→${nxt.chips}</span> Chips × <span class="m">${now.mult}→${nxt.mult}</span> Mult</p></div>`,
  };
}

/** The type shown on each market card's ribbon (colour per type is in style.css). */
const WARE_TYPE: Record<string, string> = { trinket: 'Trinket', spirit: 'Spirit', tile: 'Tile', star: 'Constellation', pack: 'Pack', charter: 'Charter' };
/** A sold ware or a taken choice: no longer a stop for Tab, but the keyboard can rest there when nothing else is for sale
 *  (rack-keys.ts). */
const OFF_SALE = 'tabindex="-1" aria-disabled="true"';
/** One market slot: price tag, card, and (when selected) its details with the Buy button. */
function wareSlot(key: string, face: { art: string; name: string; kind: string; cls: string; tip: string; detail: string; badge?: string }, cost: number, sold: boolean, buy: string, r: RunState): string {
  const open = S.ui.ware === key && !sold;
  const ty = /\b(trinket|spirit|tile|star|pack|charter)-card\b/.exec(face.cls)?.[1] ?? '';
  return `<div class="ware-slot ${open ? 'open' : ''} ${sold ? 'sold' : ''}">
    <div class="price-tag ${sold ? '' : r.gold >= cost ? '' : 'short'}">${sold ? 'Sold' : cost === 0 ? 'Free' : `$${cost}`}</div>
    <div class="ware ${face.cls} ${ty ? `t-${ty}` : ''}" role="button" ${sold ? OFF_SALE : `tabindex="0" aria-expanded="${open}" data-act="ware" data-i="${key}"`} ${face.tip && !open && !touchUI() ? `data-tip="${face.tip}"` : ''}>
      ${ty ? `<div class="ware-rib">${WARE_TYPE[ty]}</div>` : ''}<div class="ware-art">${face.art}</div>
      <div class="ware-name">${face.name}</div>
      <div class="ware-kind">${face.kind}</div>${face.badge ?? ''}
    </div>
    ${open ? `<div class="ware-pop">${face.detail}${buy}</div>` : ''}
  </div>`;
}

/** The button in a ware's details box is reached with Tab from its ware (rack-keys.ts), not again where the box sits in the page. */
const BOX_BTN = 'tabindex="-1"';
function buyButton(i: number, r: RunState): string {
  const chk = checkBuy(r, i);
  return `<button class="btn ${chk.ok ? 'primary' : ''}" data-act="buy" data-i="${i}" ${BOX_BTN} ${chk.ok ? '' : 'disabled'}>${chk.label}</button>`;
}

function shopCard(item: ShopItem, i: number, r: RunState): string {
  return wareSlot(`${i}`, wareFace(item, r), itemCost(r, item), item.sold, buyButton(i, r), r);
}

/** One good standing on Wilbur's counter: its picture, with a price tag and type ribbon on the counter below. What it
 *  does is read on the counter front (see stallNote), so the good itself carries no words. */
function stallWare(item: ShopItem, i: number, r: RunState): string {
  const face = wareFace(item, r);
  const cost = itemCost(r, item);
  const open = S.ui.ware === `${i}` && !item.sold;
  const ty = item.kind;
  const price = item.sold ? 'Sold' : cost === 0 ? 'Free' : `$${cost}`;
  return `<div class="ware-slot ${open ? 'open' : ''} ${item.sold ? 'sold' : ''}">
    <div class="ware ${face.cls} t-${ty}" role="button" aria-label="${esc2(`${face.name}, ${WARE_TYPE[ty]}, ${price}`)}" ${item.sold ? OFF_SALE : `tabindex="0" aria-expanded="${open}" data-act="ware" data-i="${i}"`} ${face.tip && !open && !touchUI() ? `data-tip="${face.tip}"` : ''}>
      <div class="ware-art">${face.art}</div>
      <div class="price-tag ${item.sold || r.gold >= cost ? '' : 'short'}">${price}</div>
      <div class="ware-rib">${WARE_TYPE[ty]}</div>${face.badge ?? ''}
    </div>
  </div>`;
}

/** The counter front: the details and Buy button of the good picked up (a bottom sheet on narrow screens). */
function stallNote(r: RunState): string {
  const i = r.shop.findIndex((it, n) => it.kind !== 'pack' && !it.sold && S.ui.ware === `${n}`);
  if (i >= 0) return `<div class="ware-pop">${wareFace(r.shop[i], r).detail}${buyButton(i, r)}</div>`;
  return `<div class="stall-hint"><b>On the counter</b><p>${touchUI() ? 'Tap' : 'Click'} something to read it. Reroll swaps everything here.</p></div>`;
}

/** The goods shelf: Wilbur's stall, under its awning. It stands empty in the Reckoning and the first lessons. */
function stall(r: RunState): string {
  const goods = r.shop.map((it, i) => [it, i] as const).filter(([it]) => it.kind !== 'pack');
  const wilbur = r.reckoning || !S.ui.merchant ? '' : `<div class="merchant-slot">${merchantBubble()}</div>`;
  return `<section class="mkt-shelf stall n${goods.length}" aria-label="${wilbur ? "Wilbur's stall" : 'The stall'}">
    <div class="stall-awning" aria-hidden="true"></div>
    <div class="stall-back">${wilbur}<div class="ware-row">${goods.map(([it, i]) => stallWare(it, i, r)).join('')}</div></div>
    <div class="stall-front">${stallNote(r)}</div>
  </section>`;
}

/** This Night's Charter (like a Balatro voucher): a one-time upgrade for the rest of the run. Stays through rerolls. */
function charterStall(r: RunState): string {
  if (!r.charterOffer) {
    return `<div class="ware-slot sold"><div class="price-tag">${r.charters.length ? 'Signed' : '—'}</div>
      <div class="ware charter-card" role="button" ${OFF_SALE}><div class="ware-art"><span class="ware-glyph">✒</span></div><div class="ware-name">${r.charters.length ? 'Signed tonight' : 'Closed'}</div>
      <div class="ware-kind">${r.charters.length ? 'New one next Night' : 'None left'}</div></div></div>`;
  }
  const c = CHARTER_BY_ID[r.charterOffer];
  const chk = checkCharter(r);
  const buy = `<button class="btn ${chk.ok ? 'primary' : ''}" data-act="buy-charter" ${BOX_BTN} ${chk.ok ? '' : 'disabled'}>${chk.label}</button>`;
  return wareSlot('charter', {
    art: artImg('charter', c.id) || `<span class="ware-glyph">${g(c.glyph)}</span>`, name: c.name, kind: `Charter${c.tier === 2 ? ' · tier 2' : ''}`,
    cls: `charter-card tier-${c.tier}`, tip: `charter:${c.id}`, detail: charterInfoHtml(c),
  }, charterCost(r), false, buy, r);
}

function tileDesc(t: Tile): string {
  if (t.suit === 'omen') return 'Wild. Counts as whatever tile makes each line best. Gives 5 Chips.';
  return [
    t.enh !== 'none' ? ENH_INFO[t.enh].desc : 'A plain tile. More copies of a number make Triads likelier.',
    t.edition !== 'base' ? `${EDITIONS[t.edition].name}: ${EDITIONS[t.edition].tileDesc}` : '',
    t.seal ? `${SEALS[t.seal].name}: ${SEALS[t.seal].desc}` : '',
  ].filter(Boolean).join(' ');
}

/** Compact face and full details for one pack option. */
function packFace(r: RunState, o: PackOption): { art: string; name: string; kind: string; cls: string; detail: string } {
  if (o.kind === 'fortune') {
    const f = FORTUNE_BY_ID[o.fortuneId!];
    // Inside a pack the targeting hint below the tiles replaces the general one.
    const detail = fortuneInfoHtml(f).replace(/<p class="next-lv">Select tiles[^<]*<\/p>/, '');
    return { art: artImg('fortune', f.id) || `<span class="ware-glyph fortune-g">${g(f.glyph)}</span>`, name: f.name, kind: `Fortune · ${f.group}`, cls: 'fortune-card', detail };
  }
  if (o.kind === 'tile') {
    const t = o.tile!;
    const full = `${tileName(t)}${t.enh !== 'none' ? ` · ${ENH_INFO[t.enh].label}` : ''}`;
    const kind = t.enh !== 'none' ? `${ENH_INFO[t.enh].label} tile` : 'Tile for your bag';
    return { art: tileHtml(t), name: tileName(t), kind, cls: 'tile-card', detail: `<div class="info"><b>${full}</b><p>${tileDesc(t)}</p></div>` };
  }
  if (o.kind === 'star') {
    const pt = PATTERNS[o.pattern!];
    const lv = r.levels[o.pattern!];
    const now = patternValue(o.pattern!, lv);
    const nxt = patternValue(o.pattern!, lv + 1);
    return {
      art: '<span class="ware-glyph star">✦</span>', name: pt.star, kind: `${pt.name} → Lv ${lv + 1}`, cls: 'star-card',
      detail: `<div class="info"><b>${pt.star}</b> <small>Constellation</small><p>Raise <b>${pt.name}</b> to level ${lv + 1}:<br><span class="c">${now.chips}→${nxt.chips}</span> Chips × <span class="m">${now.mult}→${nxt.mult}</span> Mult</p></div>`,
    };
  }
  const t = o.tile!;
  const d = SPIRIT_BY_ID[t.spirit!.id];
  return { art: tileHtml(t), name: d.name, kind: `Spirit · ${d.rarity}`, cls: `spirit-card rar-${d.rarity}`, detail: spiritInfoHtml(d, 1, t.edition) };
}

/** The pack option whose details are showing: the one picked, else the first still on offer. */
export function packFocus(r: RunState): number {
  const p = r.pack!;
  const open = (i: number) => i >= 0 && i < p.options.length && !p.taken.includes(i);
  if (open(S.ui.packOpt)) return S.ui.packOpt;
  return p.options.findIndex((_, i) => !p.taken.includes(i));
}

/** Header line: a one-pick pack just says "Choose one"; "more" only appears once a pick has been made. */
function packLeftText(picks: number, left: number): string {
  if (picks <= 1) return 'Choose one';
  const word = left === 1 ? 'one' : String(left);
  return left === picks ? `Choose ${word}` : `Choose ${word} more`;
}

function packOverlay(r: RunState): string {
  const p = r.pack!;
  const left = p.picks - p.taken.length;
  const focus = packFocus(r);
  const cards = p.options.map((o, i) => {
    const f = packFace(r, o);
    const taken = p.taken.includes(i);
    return `<div class="ware-slot ${i === focus ? 'open' : ''} ${taken ? 'sold' : ''}" style="--i:${i}">
      <div class="ware ${f.cls}" role="button" ${taken ? OFF_SALE : `tabindex="0" aria-pressed="${i === focus}" data-act="pack-opt" data-i="${i}"`}>
        <div class="ware-art">${f.art}</div><div class="ware-name">${f.name}</div><div class="ware-kind">${taken ? 'Taken' : f.kind}</div>
      </div></div>`;
  }).join('');
  // Every option's details are laid out in the same spot and only the focused one is visible, so the
  // sheet is always as tall as the longest option and never resizes as you click between them.
  let targeting = false;
  const details = p.options.map((o, i) => {
    const f = packFace(r, o);
    const isFocus = i === focus;
    const btn = (keep: boolean, primary: boolean) => {
      const chk = checkPick(r, i, keep, isFocus ? S.ui.packSel : []);
      return `<button class="btn ${chk.ok && primary ? 'primary' : ''}" ${isFocus ? `data-act="pack-pick" data-i="${i}" data-keep="${keep ? 1 : 0}"` : 'tabindex="-1"'} ${chk.ok ? '' : 'disabled'}>${chk.label}</button>`;
    };
    let actions = btn(false, true);
    let hint = '';
    if (o.kind === 'fortune') {
      const fd = FORTUNE_BY_ID[o.fortuneId!];
      const canKeep = checkPick(r, i, true).ok;
      const sel = isFocus ? S.ui.packSel.length : 0;
      if (fd.playOnly) actions = btn(true, true);
      else if (fd.target) {
        if (isFocus) targeting = true;
        const n = fd.target.min === fd.target.max ? `${fd.target.min}` : `${fd.target.min}–${fd.target.max}`;
        hint = `Pick ${n} tile${fd.target.max > 1 ? 's' : ''} below, then Use. ${sel ? `<b>${sel} selected.</b>` : ''}`;
        actions = `${btn(false, true)}${btn(true, !canKeep ? false : sel === 0)}`;
      } else actions = `${btn(false, true)}${btn(true, false)}`;
    }
    return `<div class="pack-detail ${isFocus ? 'on' : ''}" ${isFocus ? '' : 'aria-hidden="true"'}>${f.detail}<p class="pack-hint">${hint}</p><div class="pack-actions">${actions}</div></div>`;
  }).join('');
  const detail = `<div class="pack-details">${details}${focus < 0 ? '<div class="pack-detail on"><p class="muted">All picks made.</p></div>' : ''}</div>`;
  const dealt = p.dealt.length ? `<div class="pack-dealt ${targeting ? '' : 'idle'}"><h4>Tiles from your bag <small>${targeting ? 'changes are permanent' : 'for Fortunes that change tiles'}</small></h4>
    <div class="bag-tiles">${p.dealt.map((t) => {
      const sel = targeting && S.ui.packSel.includes(t.id);
      return tileHtml(t, { cls: `mini-tile ${sel ? 'sel' : ''} ${targeting && fortuneRefuses(r, t.id) ? 'cant' : ''}`, button: targeting, attrs: targeting ? `tabindex="0" aria-pressed="${sel}" ${fortuneRefuses(r, t.id) ? 'aria-disabled="true"' : ''} data-act="pack-tile" data-id="${t.id}"` : '' });
    }).join('')}</div></div>` : '';
  // Just bought: the envelope shakes and bursts before the choices appear (see pack-reveal.ts). Clicking skips it.
  const rv = revealState(p);
  const envelope = rv ? `<div class="pk-envelope" aria-hidden="true">${artImg('pack', p.kind)}</div>` : '';
  const fxLayer = rv ? `<div class="pk-fx" aria-hidden="true"><div class="pk-ring"></div>${revealBitsHtml(rv.plan)}</div>` : '';
  return `<div class="overlay pack-overlay"><div class="sheet pack-sheet pack-${p.kind}${rv ? ` revealing fx-${rv.plan.level}${rv.plan.jolt ? ' jolt' : ''}` : ''}" style="${rv ? revealVars(rv.plan, rv.el) : ''}">
    ${rv ? '<div class="pk-skipper" data-act="pack-skip-anim"></div>' : ''}${fxLayer}
    <div class="pack-top"><h2>${p.name}</h2><span class="pack-left">${packLeftText(p.picks, left)}</span>
      <button class="btn pack-skip" data-act="pack-skip">${p.taken.length ? 'Done' : 'Skip pack'}</button></div>
    <div class="pack-stage" style="--n:${p.options.length}"><div class="ware-row pack-row" style="--n:${p.options.length}">${cards}</div>${envelope}</div>
    ${detail}
    ${dealt}
    ${p.dealt.length && r.fortunes.length ? fortuneTray(r) : ''}
  </div></div>`;
}

/** A trinket Glim has just won (ui/wager.ts): greyed, back in its old slot until Glim's card closes, taking the
 *  place of an empty slot so the rack keeps its length. */
function placePocketed(r: RunState, slots: string[]): void {
  const p = pocketedSlot(r);
  if (!p) return;
  const at = p.slot >= 0 && p.slot <= slots.length ? p.slot : slots.length;
  slots.splice(at, 0, p.html);
  const e = slots.lastIndexOf(EMPTY_PEG);
  if (e > at) slots.splice(e, 1);
}

/** In a round the Spirit Tiles fold into one button (they are in the bag, and do nothing until drawn): it opens
 *  spiritsModal. Nothing is shown while you hold none. A staked one marks the button. */
function spiritsButton(r: RunState): string {
  const n = spirits(r).length, staked = stakedItem(r)?.tile != null;
  if (!n) return '';
  return `<button class="btn sp-btn ${staked ? 'wg-staked' : ''}" data-act="spirits" title="Your Spirit Tiles" aria-label="Your Spirit Tiles, ${n} of ${spiritSlots(r)} slots${staked ? ', one staked' : ''}">Spirits <b>${n}/${spiritSlots(r)}</b></button>`;
}

/** The window behind the Spirits button: every Spirit Tile held and what it does. */
function spiritsModal(r: RunState): string {
  const sp = spirits(r), staked = stakedItem(r)?.tile;
  const rows = sp.map((t) => {
    const d = SPIRIT_BY_ID[t.spirit!.id];
    return `<li class="rar-${d.rarity}">${tileHtml(t, { bag: true, cls: 'mini-tile' })}<div><b>${d.name}</b><small>Lv ${t.spirit!.level} · ${d.rarity}${t.id === staked ? ' · staked' : ''}</small><p>${d.desc(t.spirit!.level, t.spirit!.n)}</p></div></li>`;
  }).join('');
  return `<div class="overlay" data-act="close-bg"><div class="sheet spirits-sheet">
    <h2>Your Spirits</h2>
    <p class="sub">${sp.length} of ${spiritSlots(r)} slots. They wait in your bag until you draw them. Upgrade or sell them in the market.</p>
    <ul class="sp-list">${rows}</ul>
    <button class="btn" data-act="close">Close</button>
  </div></div>`;
}

/** The market's Spirit slots, in the top bar beside the Trinket rack. Only the slots you have unlocked are drawn (5, plus
 *  one per Shelf Charter). Tap one (or Enter on it, rack-keys.ts) to read, upgrade or sell it. */
function spiritRackHtml(r: RunState): string {
  const sp = spirits(r);
  const n = Math.max(spiritSlots(r), sp.length);
  const slots: string[] = [];
  for (let i = 0; i < n; i++) {
    const t = sp[i];
    if (!t) { slots.push(EMPTY_SPIRIT); continue; }
    const d = SPIRIT_BY_ID[t.spirit!.id];
    const lvl = t.spirit!.level;
    const open = S.ui.openSpirit === t.id;
    const upCost = spiritUpgradeCost(t, r.mods.priceAdd);
    const pop = open ? `<div class="ware-pop sp-pop">${spiritTileInfo(t)}
      <div class="tip-actions">
        ${lvl < MAX_SPIRIT_LEVEL ? `<button class="btn ${r.gold >= upCost ? 'primary' : ''}" data-act="upgrade" data-id="${t.id}" ${r.gold >= upCost ? '' : 'disabled'}>Upgrade to Lv ${lvl + 1} · $${upCost}</button>` : '<button class="btn" disabled>Max level</button>'}
        <button class="btn" data-act="sell-spirit" data-id="${t.id}">Sell $${spiritSellPrice(t)}</button>
      </div></div>` : '';
    slots.push(`<div class="sp-slot rar-${d.rarity} ${open ? 'open' : ''}" data-act="spirit-slot" aria-expanded="${open}" role="button" tabindex="0" aria-label="${esc2(spiritLabel(t))}" data-id="${t.id}" title="${esc2(d.name)}">
      ${tileHtml(t, { cls: 'sp-tile' })}<span class="slot-lv">Lv ${lvl}</span>${pop}</div>`);
  }
  return `<div class="sp-rack" aria-label="Spirit Tiles" style="--n:${slots.length}"><div class="shelf">${slots.join('')}</div><div class="rack-count">${sp.length}/${spiritSlots(r)}</div></div>`;
}

export function shopView(r: RunState): string {
  const boss = r.hour === 2 || r.reckoning ? BOSS_BY_ID[r.bossId] : null;
  const eraseCost = price(r, ERASER_COST);
  const goods = r.shop.map((it, i) => [it, i] as const);
  const packs = goods.filter(([it]) => it.kind === 'pack').map(([it, i]) => shopCard(it, i, r));
  const nextLabel = r.reckoning ? (r.hour === 0 ? 'Face the Moon' : `Into ${hourName(r)}`) : r.hour === 2 ? 'Face the Collector' : r.hour === 0 ? `Begin Night ${r.night}` : `Into ${HOUR_NAMES[r.hour]}`;
  return `<div class="screen shop">
    ${topbar(r, true)}
    <div class="market">
      <div class="market-head">
        <div>
          <h1>The Night Market</h1>
          ${r.reckoning && r.moonSays ? moonBubble(r) : `<p class="sub">${touchUI() ? 'Tap' : 'Click'} anything for details. Everything has a price.</p>`}
        </div>
        <div class="market-right">${fortuneTray(r)}<div class="purse" title="Interest: $1 per $5 held, up to $${interestCap(r)}">$${r.gold}</div></div>
      </div>
      <div class="mkt">
        <aside class="mkt-side">
          <button class="btn primary big mkt-next" data-act="leave">${nextLabel} →<small>Debt ${fmt(targetFor(r, r.night, r.hour))}</small></button>
          <button class="btn mkt-reroll" data-act="reroll" ${r.gold >= r.rerollCost ? '' : 'disabled'}>Reroll <b>${r.rerollCost === 0 ? 'free' : `$${r.rerollCost}`}</b></button>
          <div class="mkt-minor">
            <button class="btn" data-act="eraser" ${!r.eraserUsed && r.gold >= eraseCost && r.bag.length > 12 ? '' : 'disabled'} title="Remove one tile from your bag for good">${r.eraserUsed ? 'Eraser used' : `Erase a tile $${eraseCost}`}</button>
            <button class="btn mkt-bag" data-act="bag" title="See every tile in your bag (V)">Bag (${r.bag.length})</button>
          </div>
          <div class="mkt-notes">
            ${r.reckoning ? '' : (() => { const m = tossTitheMark(r); return `<div class="mkt-tithe ${m.cls}"><span>Tithe at dawn</span><b style="${m.style}">${m.icon}$${titheFor(r, r.night)}</b></div>`; })()}
            ${boss ? `<div class="boss-warn"><span class="bw-head">${collectorPic(boss.id, g(boss.glyph))}<span class="bw-name">${boss.name}</span></span><small>${boss.desc}</small></div>` : ''}
            ${r.marketTags.length ? `<div class="market-tags"><span>Tags in play</span>${tagChips(r.marketTags)}</div>` : ''}
          </div>
        </aside>
        <div class="mkt-main">
          ${stall(r)}
          <div class="mkt-lower">
            <section class="mkt-shelf charter-shelf"><h3>Charter <small>lasts all run</small>${r.charters.length ? `<span class="charter-owned">${charterChips(r.charters)}</span>` : ''}</h3><div class="ware-row">${charterStall(r)}</div></section>
            ${packs.length ? `<section class="mkt-shelf mkt-packs${packs.length > 2 ? ' rows' : ''}"><h3>Booster packs</h3><div class="ware-row">${packs.join('')}</div></section>` : ''}
          </div>
        </div>
      </div>
    </div>
    ${r.pack ? packOverlay(r) : tossShowing(r) ? tossOverlay(r) : ''}
  </div>`;
}

const compact = (n: number) => n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : `${Math.round(n)}`;

/** Score paid vs debt owed for every hour played, on a log scale (debts grow fast). */
function runChart(hours: HourLog[]): string {
  if (!hours.length) return '';
  const W = 480, H = 180, L = 40, R = 14, T = 14, B = 30;
  const vals = hours.flatMap((h) => (h.skipped ? [h.target] : [h.target, Math.max(1, h.score)]));
  const lo = Math.log10(Math.max(1, Math.min(...vals) * 0.7));
  const hi = Math.log10(Math.max(...vals) * 1.3);
  const x = (i: number) => (hours.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (hours.length - 1));
  const y = (v: number) => T + (1 - (Math.log10(Math.max(1, v)) - lo) / (hi - lo || 1)) * (H - T - B);
  const ticks: number[] = [];
  for (let e = Math.ceil(lo); e <= Math.floor(hi); e++) for (const m of [1, 3]) { const v = m * 10 ** e; if (Math.log10(v) >= lo && Math.log10(v) <= hi) ticks.push(v); }
  const grid = ticks.map((v) => `<line class="ch-grid" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text class="ch-tick" x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${compact(v)}</text>`).join('');
  const nights = hours.map((h, i) => (h.hour === 0 || i === 0 ? `<text class="ch-tick" x="${x(i)}" y="${H - 10}" text-anchor="${hours.length === 1 ? 'middle' : 'start'}">N${h.night}</text>${i ? `<line class="ch-night" x1="${x(i) - 0.5 * (x(1) - x(0))}" x2="${x(i) - 0.5 * (x(1) - x(0))}" y1="${T}" y2="${H - B}"/>` : ''}` : '')).join('');
  const path = (f: (h: HourLog) => number, gaps = false) => {
    let pen = 'M';
    return hours.map((h, i) => {
      if (gaps && h.skipped) { pen = 'M'; return ''; }
      const seg = `${pen}${x(i).toFixed(1)},${y(f(h)).toFixed(1)}`;
      pen = 'L';
      return seg;
    }).join('');
  };
  const pts = hours.map((h, i) => {
    if (h.skipped) return `<g class="ch-pt skip"><title>Night ${h.night} · ${HOUR_NAMES[h.hour]}: skipped for a Tag</title><circle class="ch-hit" cx="${x(i)}" cy="${y(h.target)}" r="12"/><circle class="ch-skip" cx="${x(i)}" cy="${y(h.target)}" r="4"/></g>`;
    const tip = `Night ${h.night} · ${HOUR_NAMES[h.hour]}${h.bossId ? ` (${BOSS_BY_ID[h.bossId].name})` : ''}: paid ${fmt(h.score)} of ${fmt(h.target)} in ${h.tallies.length} ${h.tallies.length === 1 ? 'Tally' : 'Tallies'}`;
    return `<g class="ch-pt ${h.paid ? 'ok' : 'miss'}"><title>${tip}</title><circle class="ch-hit" cx="${x(i)}" cy="${y(h.score)}" r="12"/>
      <circle class="ch-score" cx="${x(i)}" cy="${y(h.score)}" r="${h.bossId ? 5 : 4}"/></g>`;
  }).join('');
  return `<figure class="run-chart">
    <figcaption><b>Your ledger, round by round</b><span class="ch-legend"><i class="lg-score"></i>Paid <i class="lg-debt"></i>Debt owed <small>(log scale · larger dots are Collectors)</small></span></figcaption>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Score paid versus debt owed for each of ${hours.length} rounds">
      ${grid}${nights}
      <path class="ch-debt" d="${path((h) => h.target)}"/>
      <path class="ch-line" d="${path((h) => Math.max(1, h.score), true)}"/>
      ${pts}
    </svg></figure>`;
}

function bestTallyHtml(b: BestTally): string {
  const lineChips = b.lines.reduce((a, l) => a + l.chips, 0);
  const lineMult = b.lines.reduce((a, l) => a + l.mult, 0);
  const restC = b.chips - lineChips, restM = b.mult - lineMult;
  const num = (n: number) => fmt(Math.round(n * 10) / 10);
  const rows = b.lines.map((l) => `<tr><td>${l.label}</td><td class="pat">${PATTERNS[l.pattern].name}</td><td class="c">+${num(l.chips)}</td><td class="m">+${num(l.mult)}</td></tr>`).join('');
  const rest = Math.abs(restC) > 0.05 || Math.abs(restM) > 0.05
    ? `<tr class="rest"><td colspan="2">Held spirits, trinkets & ×Mult</td><td class="c">${restC >= 0 ? '+' : ''}${num(restC)}</td><td class="m">${restM >= 0 ? '+' : ''}${num(restM)}</td></tr>` : '';
  return `<section class="best-tally">
    <h3>Best Tally · ${fmt(b.total)} <small>Night ${b.night} · ${HOUR_NAMES[b.hour]}</small><button class="btn bt-card-btn" data-act="tally-card" data-i="run">Print card</button></h3>
    <div class="bt-body">
      <div class="mini-loom">${b.cells.map((t) => (t ? tileHtml(t, { cls: 'bt-tile' }) : '<div class="mini-empty"></div>')).join('')}</div>
      <table class="bt-lines"><tr><th>Line</th><th>Pattern</th><th>Chips</th><th>Mult</th></tr>${rows}${rest}
        <tr class="sum"><td colspan="2">Total</td><td class="c">${num(b.chips)}</td><td class="m">×${num(b.mult)}</td></tr></table>
    </div></section>`;
}

function finalBagHtml(r: RunState): string {
  const sp = spirits(r);
  const enh = r.bag.filter((t) => t.enh !== 'none').length;
  const eds = r.bag.filter((t) => t.edition !== 'base').length;
  const seals = r.bag.filter((t) => t.seal).length;
  const extras = [enh && `${enh} enhanced`, eds && `${eds} with an Edition`, seals && `${seals} sealed`].filter(Boolean).join(' · ');
  return `<section class="final-bag"><h3>Final bag · ${r.bag.length} tiles</h3>
    ${bagGrid(r.bag, r.bag, 'All')}
    <p class="muted">${sp.length ? `Spirits: ${sp.map((t) => `<span class="fb-sp" data-tip="tile:${t.id}">${g(SPIRIT_BY_ID[t.spirit!.id].glyph)} ${SPIRIT_BY_ID[t.spirit!.id].name}</span>`).join(', ')}` : 'No Spirit Tiles'}${extras ? ` · ${extras}` : ''}</p>
  </section>`;
}

/** The end of an Endless Week run: this week's best Tally, and the board. Winning the eight nights is only the start. */
function weeklyEndHtml(r: RunState): string {
  const best = S.profile.weekly?.[r.weekly!];
  const won = r.phase === 'victory' && !r.endless;
  return `<div class="daily-end weekly-end ${r.weeklyNewBest ? 'new' : ''}">
    <b>Endless Week · ${prettyWeek(r.weekly!)}${boardAvailable() ? ' <button class="mini" data-act="weekly-board">Leaderboard</button>' : ''}</b>
    <span>${r.weeklyNewBest ? `New best Tally this week: ${fmt(best?.bestTally ?? r.stats.bestTally)}!` : best ? `This week's best Tally: ${fmt(best.bestTally)} · ${weekReach(best.night)}` : ''}</span>
    <small>${won ? 'Keep Weaving: only your biggest single Tally counts, and Endless is where they grow.' : best ? `${best.attempts} ${best.attempts === 1 ? 'try' : 'tries'} this week · Retry plays this week's seed again` : ''}</small>
  </div>`;
}

function dailyEndHtml(r: RunState): string {
  const best = S.profile.daily?.[r.daily!];
  return `<div class="daily-end ${r.dailyNewBest ? 'new' : ''}">
    <b>Daily Moon · ${prettyDay(r.daily!)}${boardAvailable() ? ' <button class="mini" data-act="daily-board">Leaderboard</button>' : ''}</b>
    <span>${r.dailyNewBest ? 'New personal best for today!' : best ? `Today's best: ${dailyReach(best)} · ${fmt(best.paid)} debt paid` : ''}</span>
    ${best ? `<small>${best.attempts} ${best.attempts === 1 ? 'try' : 'tries'} today · Retry plays today's seed again</small>` : ''}
    ${S.ui.boardDay === r.daily ? `<div class="daily-board">${dailyBoardHtml()}</div>` : ''}
  </div>`;
}

/** `extra`: more cards for the strip (a won run's win stickers, when it also unlocked something: one strip, not two). */
function unlockedNowHtml(extra = ''): string {
  return S.unlockedNow.length || extra ? `<div class="unlocks"><h3>Unlocked for every future run</h3><div class="unlock-cards">${extra}${S.unlockedNow.map((u) => `<div class="unlock-card k-${u.kind}">
          <span class="u-glyph">${u.kind === 'debt' ? g(u.glyph) : u.kind === 'kit' ? artIcon('glim', 'glad', g(u.glyph)) : artIcon(u.kind, u.id, g(u.glyph))}</span><small>${u.kind === 'debt' ? 'Debt level' : KIND_LABEL[u.kind]}</small><b>${u.name}</b><p>${u.cond}</p></div>`).join('')}</div></div>` : '';
}

/** The first win opens the Collectors' paintings (backdrop.ts): a card that says so, and where to choose. On the stage a card
 *  shows only its name, so the name says both. */
function backdropsCard(r: RunState): string {
  return firstWin(r, S.profile) ? `<div class="unlock-card k-backdrop"><span class="u-glyph">${artIcon('collector', r.bossId, g('◐'))}</span><small>Backdrops</small><b>Painted backdrops · Settings</b><p>Collectors now bring their paintings. Choose in Settings, Display.</p></div>` : '';
}

/** On the stage the run's chart, stats and bag open in a window (runDetailsHtml): the way in sits at the foot of the
 *  statement it expands on, so the action row below keeps to one line. Hidden on a scrolling page, where they follow inline. */
const DETAILS_FOOT = '<div class="st-foot"><button class="mini end-details-btn" data-act="run-details">Run details →</button></div>';

function paidMoons(): string {
  return `<ol class="fall-moons win-moons" aria-label="All ${NIGHTS} nights paid">${Array.from({ length: NIGHTS }, () =>
    `<li class="done"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" class="dk"/><path d="${moonPath(1)}" class="lit"/></svg></li>`).join('')}</ol>`;
}

/** Win stickers this run raised: each item it ended holding, with its new ☾ (the highest Debt won holding it). */
function stickersHtml(r: RunState): string {
  const up = r.stats.stickers ?? [];
  if (!up.length) return '';
  const items = up.map((k) => {
    const [kind, id] = [k[0], k.slice(2)];
    const d = kind === 't' ? TRINKET_BY_ID[id] : SPIRIT_BY_ID[id];
    if (!d) return '';
    const icon = artIcon(kind === 't' ? 'trinket' : 'spirit', id, g(d.glyph));
    return `<li title="${esc(d.name)}: won to Debt ${r.debt}"><span class="ws-icon">${icon}</span><span class="sticker inline d${r.debt}">☾︎ ${r.debt}</span></li>`;
  }).join('');
  return `<section class="win-stickers" aria-label="New win stickers"><h3>New win stickers</h3><ul>${items}</ul></section>`;
}

/** The win stickers as one card in the Unlocked strip: a ☾ and how many, the names on hover. */
function stickerChip(r: RunState): string {
  const up = r.stats.stickers ?? [];
  if (!up.length) return '';
  const names = up.map((k) => (k[0] === 't' ? TRINKET_BY_ID[k.slice(2)] : SPIRIT_BY_ID[k.slice(2)])?.name).filter(Boolean).join(', ');
  return `<div class="unlock-card k-sticker" title="New win stickers: ${esc(names)}"><span class="u-glyph"><span class="sticker inline d${r.debt}">☾︎ ${r.debt}</span></span><small>Win stickers</small><b>${up.length} new</b><p>${esc(names)}</p></div>`;
}

export function endView(r: RunState): string {
  if (r.reckoning) return reckEndView(r);
  if (r.phase !== 'victory') return lostEndView(r);
  return winEndView(r);
}

/** The end of the Reckoning: the Moon beaten, or the Moon collecting. */
function reckEndView(r: RunState): string {
  const won = r.phase === 'victory';
  const sat = SATCHEL_BY_ID[r.satchelId];
  const hours = (r.stats.hours ?? []).filter((h) => h.night === NIGHTS + 1);
  const rows = [0, 1, 2].map((h) => {
    const log = hours.find((x) => x.hour === h);
    const paid = log?.paid ?? false;
    return `<div class="${paid ? 'paid' : h === r.hour && !won ? 'short' : ''}"><dt>${RECKONING_NAMES[h]}</dt><span class="lead"></span><dd>${log ? `${fmt(log.score)} of ${fmt(log.target)}` : 'Not reached'}</dd></div>`;
  }).join('');
  return `<div class="screen end ${won ? 'won won-v2' : 'lost lost-v2'}">
    <div class="sheet">
      <div class="lost-hero">
        ${moonArt(won ? 'paid' : 'laugh', 'moon-art lost-moon')}
        <div class="lost-bubble" role="status"><div class="who">The Moon</div><p>${esc(r.moonSays ?? '')}</p></div>
      </div>
      <h1>${won ? 'Nothing Left Owed' : 'The Moon Collects'}</h1>
      <p class="lost-reach">${won ? 'Principal, vig and penalty, paid' : `Fell in <b>${RECKONING_NAMES[r.hour]}</b>`} · ${sat.name}, Debt ${r.debt}</p>
      <div class="lost-board">
        <section class="stmt ${won ? 'paid-stmt' : ''}" aria-label="Statement of account">
          <div class="st-head"><h2>The Reckoning<br>${won ? 'Closed' : 'Left open'}</h2><div class="stamp">${won ? 'PAID IN FULL' : 'UNPAID'}</div></div>
          <dl class="st-rows">${rows}</dl>
          ${DETAILS_FOOT}
        </section>
        <aside class="teach moonish">
          ${moonArt(won ? 'paid' : reckFace(r.hour), 'moon-art teach-moon')}
          <h3>${won ? 'The ledger is closed' : 'The ledger stays open'}</h3>
          <div class="sub">The Moon, in person</div>
          <p class="tip">${won
            ? 'You paid the principal, then the vig, then the penalty. Your Night 8 win stays on the books, and the Moon has nothing left to collect.'
            : `${BOSS_TIPS[RECKONING_IDS[r.hour]] ?? r.stats.death} Your Night 8 win still counts, and the Moon will come again with your next win.`}</p>
        </aside>
      </div>
      ${unlockedNowHtml()}
      <div class="title-actions">
        <button class="btn primary big" data-act="new-run">New Run</button>
        ${won ? '<button class="btn" data-act="run-print">Print this run</button>' : ''}
        <button class="btn" data-act="menu">Main Menu</button>
      </div>
      <div class="end-details">${runDetailsHtml(r)}</div>
    </div>
    ${endCloth(r.cloth ?? [], r.phase === 'victory', S.ui.colorMode)}
  </div>`;
}

/** The screen after the eight nights are paid: the Moon's one parting line, a stamped statement, and the finale Collector sent home. */
function winEndView(r: RunState): string {
  const sat = SATCHEL_BY_ID[r.satchelId];
  const boss = BOSS_BY_ID[r.bossId];
  const exit = boss ? { ...collectorExit(boss.id), say: collectorSaysFor(r, boss.id) } : undefined;
  r.stats.quip ||= winQuip({ debt: r.debt, daily: !!r.daily, bossId: r.bossId, night: r.night, gate: gateCtxFromProfile(S.profile) });
  let tithes = 0;
  for (let n = 1; n <= NIGHTS; n++) tithes += titheFor(r, n);
  return `<div class="screen end won won-v2">
    <div class="sheet">
      <div class="lost-hero">
        ${moonArt('stunned', 'moon-art lost-moon')}
        <div class="lost-bubble" role="status"><div class="who">The Moon</div><p>${esc(r.stats.quip)}</p></div>
      </div>
      <h1>Dawn, Debt-Free</h1>
      <p class="lost-reach">Eight nights paid · ${sat.name}, Debt ${r.debt}${r.daily ? ` · Daily Moon ${prettyDay(r.daily)}` : r.weekly ? ` · Endless Week ${prettyWeek(r.weekly)}` : ''}</p>
      <div class="lost-board">
        <section class="stmt paid-stmt" aria-label="Statement of account">
          <div class="st-head"><h2>Statement<br>of account</h2><div class="stamp">PAID IN FULL</div></div>
          <dl class="st-rows">
            <div class="paid"><dt>Nights settled</dt><span class="lead"></span><dd>${NIGHTS} of ${NIGHTS}</dd></div>
            <div><dt>Debt woven</dt><span class="lead"></span><dd>${fmt(debtWoven(r))}</dd></div>
            <div><dt>Tithes paid</dt><span class="lead"></span><dd>$${fmt(tithes)}</dd></div>
            <div><dt>Gold earned</dt><span class="lead"></span><dd>$${fmt(r.stats.goldEarned)}</dd></div>
            <div class="short"><dt>Still owed</dt><span class="lead"></span><dd>0</dd></div>
          </dl>
          <div class="st-track"><div class="cap"><span>The eight nights</span><span>${NIGHTS} paid</span></div>${paidMoons()}</div>
          ${DETAILS_FOOT}
        </section>
        ${boss && exit ? `<aside class="teach home">
          <div class="rw-pic">${collectorPic(boss.id, `<span class="rw-glyph">${g(boss.glyph)}</span>`, 'lg')}<span class="rw-stamp" style="--at:250ms">SENT HOME</span></div>
          <h3>${boss.name}</h3>
          <div class="sub">Collector · Night ${NIGHTS}</div>
          <p class="say">\u201C${esc(exit.say)}\u201D</p>
          <p class="tip"><b>Held over you:</b> ${boss.desc}</p>
          <p class="tip lifted"><b>Now lifted:</b> ${exit.lifted}</p>
        </aside>` : ''}
      </div>
      ${r.daily ? dailyEndHtml(r) : ''}${r.weekly ? weeklyEndHtml(r) : ''}
      ${S.unlockedNow.length || firstWin(r, S.profile) ? unlockedNowHtml(stickerChip(r) + backdropsCard(r)) : stickersHtml(r)}
      ${canReckon(r) && !S.profile.reckoningWon ? `<p class="muted ledger-note">${ledgerSummary()}</p>` : ''}
      <div class="title-actions">
        ${canReckon(r) && ledgerStatus(S.profile).due ? '<button class="btn primary big reck-btn" data-act="reckoning">The Moon wants her interest →</button>' : ''}
        <button class="btn ${canReckon(r) && ledgerStatus(S.profile).due ? '' : 'primary big'}" data-act="endless">Keep Weaving (Endless) →</button>
        <button class="btn" data-act="run-print">Print this run</button>
        <button class="btn" data-act="new-run">New Run</button>
        <button class="btn" data-act="retry">Retry Seed</button>
        <button class="btn" data-act="menu">Main Menu</button>
        ${playtestMode() === 'on' ? '<button class="btn" data-act="feedback">✎ How was that run?</button>' : ''}
      </div>
      <div class="end-details">${runDetailsHtml(r)}</div>
    </div>
    ${endCloth(r.cloth ?? [], r.phase === 'victory', S.ui.colorMode)}
  </div>`;
}

/**
 * The run's chart, stats and final bag. Below the summary on a scrolling page; on the stage (where screens
 * never scroll) it opens in its own window from the "Run details" button instead.
 */
export function runDetailsHtml(r: RunState): string {
  const sat = SATCHEL_BY_ID[r.satchelId];
  const hours = r.stats.hours ?? [];
  return `${runChart(hours)}
      <div class="end-grid">
        ${r.stats.best ? bestTallyHtml(r.stats.best) : ''}
        <ul class="stats">
          <li><span>Satchel · Debt</span><b>${sat.name} · ${r.debt}</b></li>
          <li><span>Tallies · Fortunes used</span><b>${r.stats.tallies} · ${r.stats.fortunesUsed}</b></li>
          <li><span>Most lines in one Tally</span><b>${r.stats.bestLines}</b></li>
          <li>${seedRow(r)}</li>
        </ul>
      </div>
      ${finalBagHtml(r)}`;
}

/** The run's seed, with its share code and a Copy button where the run can be shared. */
function seedRow(r: RunState): string {
  if (r.daily) return `<span>Seed</span><b>Daily Moon · ${prettyDay(r.daily)}</b>`;
  if (r.weekly) return `<span>Seed</span><b>Endless Week · ${prettyWeek(r.weekly)}</b>`;
  const code = runShareCode(r);
  if (!code) return `<span>Seed</span><b>${esc(r.seedText)}</b>`;
  return `<span>Seed code</span><b class="seed-cell"><code class="seed-code" title="Seed ${esc(r.seedText)}, with this run's Satchel, Debt and collection">${esc(code)}</code> <button class="mini" data-act="copy-seed" data-code="${esc(code)}">Copy</button></b>`;
}

/** Eight small moons: the nights paid in full, the night the run fell on (red), and those never reached. */
function fallenMoons(night: number): string {
  return `<ol class="fall-moons" aria-label="Fell on night ${night} of ${NIGHTS}">${Array.from({ length: NIGHTS }, (_, i) => {
    const st = i + 1 < night ? 'done' : i + 1 === night ? 'fall' : 'todo';
    const path = moonPath(st === 'todo' ? 0 : st === 'fall' ? 0.4 : 1);
    return `<li class="${st}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" class="dk"/>${path ? `<path d="${path}" class="lit"/>` : ''}</svg></li>`;
  }).join('')}</ol>`;
}

/** The screen after a lost run: the Moon's one parting line, a stamped statement of account, and what to learn from it. */
function lostEndView(r: RunState): string {
  const sat = SATCHEL_BY_ID[r.satchelId];
  const cause = failCause(r.gameOverReason, r.hour);
  const boss = cause === 'collector' ? BOSS_BY_ID[r.bossId] : undefined;
  const tithe = r.reward?.tithe ?? 0;
  // [what was asked, what the run had, label of the have-row, unit]
  const owed = cause === 'tithe' ? tithe : r.target;
  const had = cause === 'tithe' ? r.gold : r.score;
  const short = Math.max(0, owed - had);
  const rows: [string, string][] = cause === 'bag'
    ? [['Tiles left to draw', '0']]
    : [[cause === 'tithe' ? 'Tithe due' : boss ? `${boss.name} wanted` : `${HOUR_NAMES[r.hour]} wanted`, `${cause === 'tithe' ? '$' : ''}${fmt(owed)}`], [cause === 'tithe' ? 'Gold in hand' : 'Woven', `${cause === 'tithe' ? '$' : ''}${fmt(had)}`]];
  const stamp = cause === 'tithe' ? 'SHORT' : cause === 'bag' ? 'EMPTY' : 'UNPAID';
  const mood: MoonMood = cause === 'tithe' ? 'smug' : cause === 'bag' ? 'grin' : 'laugh';
  r.stats.quip ||= failQuip({ reason: r.gameOverReason, hour: r.hour, night: r.night, boss: boss?.name ?? 'The Collector', short: cause === 'tithe' ? `$${fmt(short)}` : fmt(short), gate: { ...gateCtxFromProfile(S.profile), reckoning: !!r.reckoning, ratio: owed > 0 ? had / owed : 0 } });
  const tip = boss && BOSS_TIPS[boss.id] ? BOSS_TIPS[boss.id] : r.stats.death;
  const teachName = boss ? boss.name : cause === 'tithe' ? 'The tithe' : cause === 'bag' ? 'The empty bag' : `${HOUR_NAMES[r.hour]} unpaid`;
  const sub = boss ? `Collector · Night ${r.night}` : 'What went wrong';
  return `<div class="screen end lost lost-v2">
    <div class="sheet">
      <div class="lost-hero">
        ${moonArt(mood, 'moon-art lost-moon')}
        <div class="lost-bubble" role="status"><div class="who">The Moon</div><p>${esc(r.stats.quip)}</p></div>
      </div>
      <h1>${r.endless ? 'The Endless Night Ends' : 'The Moon Collects'}</h1>
      <p class="lost-reach">Fell on <b>Night ${r.night}</b> · ${HOUR_NAMES[r.hour]} · ${sat.name}, Debt ${r.debt}</p>
      <div class="lost-board">
        <section class="stmt" aria-label="Statement of account">
          <div class="st-head"><h2>Statement of account<br>Night ${r.night} of ${NIGHTS}</h2><div class="stamp">${stamp}</div></div>
          <dl class="st-rows">
            <div class="paid"><dt>Nights settled</dt><span class="lead"></span><dd>${r.night - 1} of ${NIGHTS}</dd></div>
            ${rows.map(([k, v]) => `<div><dt>${k}</dt><span class="lead"></span><dd>${v}</dd></div>`).join('')}
            <div class="short"><dt>${cause === 'bag' ? 'Tallies unplayed' : 'Still owed'}</dt><span class="lead"></span><dd>${cause === 'bag' ? r.talliesLeft : `${cause === 'tithe' ? '$' : ''}${fmt(short)}`}</dd></div>
          </dl>
          <div class="st-track"><div class="cap"><span>The eight nights</span><span>${r.night - 1} paid · fell on ${r.night}</span></div>${fallenMoons(r.night)}</div>
          ${DETAILS_FOOT}
        </section>
        <aside class="teach ${boss ? '' : 'moonish'}">
          ${boss ? collectorPic(boss.id, '', 'lg') : moonArt(mood, 'moon-art teach-moon')}
          <h3>${teachName}</h3>
          <div class="sub">${sub}</div>
          <p class="tip"><b>${boss ? `How to beat ${boss.name}:` : 'Next time:'}</b> ${tip}</p>
        </aside>
      </div>
      ${r.daily ? dailyEndHtml(r) : ''}${r.weekly ? weeklyEndHtml(r) : ''}
      <div class="title-actions">
        <button class="btn primary big" data-act="new-run">New Run</button>
        <button class="btn" data-act="retry">Retry Seed</button>
        <button class="btn" data-act="menu">Main Menu</button>
        ${playtestMode() === 'on' ? '<button class="btn" data-act="feedback">✎ How was that run?</button>' : ''}
      </div>
      ${unlockedNowHtml()}
      <div class="end-details">${runDetailsHtml(r)}</div>
    </div>
    ${endCloth(r.cloth ?? [], r.phase === 'victory', S.ui.colorMode)}
  </div>`;
}

// ---------------------------------------------------------------- modals

export function rulesHtml(): string {
  return `<ol>
    <li><b>The Loom</b> is a 3×3 grid. Pick a tile from your hand, then click an empty cell.</li>
    <li>When the Loom is full (or you press <b>Tally</b>), all <b>8 lines</b> — 3 rows, 3 columns, 2 diagonals — are checked.</li>
    <li>Each line scores its best <b>pattern</b>. Every scoring line adds its Chips and Mult to one shared pool, and each tile in it adds its number in Chips. The center cell sits on 4 lines!</li>
    <li>Score = <span class="c">Chips</span> × <span class="m">Mult</span>. Reach the round's debt within your Tallies.</li>
    <li><b>Burn</b>: select tiles and discard them for fresh draws. Limited per round.</li>
    <li><b>Spirit Tiles</b> are named tiles with abilities. Some fire when scored, some when placed, some only while kept in hand, some change the whole Loom. Level them up to 3 by merging duplicates or upgrading.</li>
    <li><b>Trinkets</b> sit on your rack and fire left to right. Put ×Mult trinkets last.</li>
    <li>Each night has three <b>rounds</b>: Dusk, Midnight and a <b>Collector</b> who bends the rules. After the Collector you pay the Moon's <b>tithe</b> in gold — if you can't, the run ends.</li>
    <li><b>Fortunes</b> are one-shot consumables you hold in a few slots. Most change tiles you select (permanently): enhance them, dye their suit, stamp a seal. Others level patterns, give gold or extra Tallies.</li>
    <li><b>Booster packs</b> in the Night Market let you choose one item (two from a Big pack): Fortunes, tiles, pattern levels or a Spirit Tile.</li>
    <li><b>Wax Seals</b> sit on a tile: ${SEAL_IDS.map((k) => `<b>${SEALS[k].name.split(' ')[0]}</b> (${SEALS[k].desc.replace(/\.$/, '')})`).join(', ')}.</li>
    <li><b>Editions</b> are rare variants of tiles and trinkets: Silvered (+40 Chips), Lacquered (+8 Mult), Moonlit (×1.5 Mult), Umbral (scores again / +1 trinket slot).</li>
    ${S.profile.wins > 0 ? `<li><b>The Moon's ledger</b>: every win adds interest, and the first win with each Satchel adds more. When the interest and Satchel bars are full (see Records), your next win ends with <b>the Reckoning</b>: three more rounds against the Moon herself, with a market between each. Losing costs you nothing, since the win is already on the books, and she returns with your next win.</li>` : ''}
  </ol>
  <h3>Patterns</h3>
  <ul class="help-patterns">${PATTERN_ORDER.map((id) => `<li><b>${PATTERNS[id].name}</b> — ${PATTERNS[id].rule}</li>`).join('')}</ul>`;
}

export function modalHtml(): string {
  const m = S.ui.modal;
  if (!m) return '';
  if (m === 'pause') return pauseModal();
  if (m === 'settings') return settingsModal();
  if (m === 'inbox') return inboxModal();
  if (m === 'quick-ref') {
    return `<div class="overlay" data-act="close-bg"><div class="sheet quick-ref-sheet">${quickRefHtml()}
      <div class="row-actions"><button class="btn primary" data-act="close">Close</button></div></div></div>`;
  }
  if (m === 'run-details' && S.run) {
    return `<div class="overlay" data-act="close-bg"><div class="sheet run-details-sheet">
      <h2>Run details</h2>${runDetailsHtml(S.run)}
      <div class="row-actions"><button class="btn primary" data-act="close">Close</button></div>
    </div></div>`;
  }
  if (m === 'help') {
    return `<div class="overlay" data-act="close-bg"><div class="sheet help">
      <h2>How to Play</h2>${rulesHtml()}
      <div class="row-actions"><button class="btn primary" data-act="${S.ui.helpFromPause ? 'pause' : 'close'}">${S.ui.helpFromPause ? '← Back' : 'Got it'}</button><button class="btn" data-act="training">Open Training</button></div>
    </div></div>`;
  }
  if (m === 'welcome') {
    return `<div class="overlay"><div class="sheet welcome">
      ${moonArt()}
      <h2>Welcome to the Night Market</h2>
      <p>You owe the Moon. You pay it back by weaving tiles on the Loom.</p>
      <p>New here? The <b>Training</b> grounds teach the whole game in eight short, hands-on lessons (about 10 minutes). You can open them any time from the main menu.</p>
      <div class="row-actions col">
        <button class="btn primary big" data-act="start-lesson" data-id="basics">Start Training (recommended)</button>
        <button class="btn" data-act="skip-welcome">Skip — I'll learn by playing</button>
      </div>
    </div></div>`;
  }
  if (m === 'abandon') {
    return `<div class="overlay" data-act="close-bg"><div class="sheet">
      <h2>Abandon this run?</h2><p class="sub">Your saved run will be lost and counted as a loss.</p>
      <div class="row-actions"><button class="btn primary" data-act="abandon-confirm">Abandon run</button><button class="btn" data-act="close">Keep it</button></div>
    </div></div>`;
  }
  if (m === 'feedback') return feedbackModal();
  const r = S.run!;
  if (m === 'patterns') return patternsModal(r);
  if (m === 'spirits') return spiritsModal(r);
  const erasing = m === 'eraser';
  const live = r.phase === 'play' || r.phase === 'reward';
  const inPile = new Set(r.drawPile.map((t) => t.id));
  const remainingOnly = live && !erasing && S.ui.bagView === 'remaining';
  const shown = (t: Tile) => !remainingOnly || inPile.has(t.id);
  const faded = (id: number) => (live && !inPile.has(id) ? 'drawn' : '');
  // Spirit Tiles sit in their own suit's section, after the plain tiles of the same rank.
  const groups = (['coin', 'moon', 'knot', 'omen'] as const).map((s) => {
    const ts = r.bag.filter((t) => t.suit === s && shown(t) && !(erasing && t.spirit)).sort((a, b) => a.rank - b.rank || +!!a.spirit - +!!b.spirit);
    if (!ts.length) return '';
    const nsp = ts.filter((t) => t.spirit).length;
    return `<div class="bag-row"><h4>${SUIT_NAME[s]}s · ${ts.length}${nsp ? ` <small class="bag-sp-count">incl. ${nsp} Spirit${nsp > 1 ? 's' : ''}</small>` : ''}</h4><div class="bag-tiles">${ts.map((t) =>
      tileHtml(t, { bag: true, cls: `mini-tile ${faded(t.id)} ${erasing && !t.spirit ? 'erasable' : ''}`, button: erasing, attrs: erasing ? `tabindex="0" aria-pressed="false" data-act="erase" data-id="${t.id}"` : '' }),
    ).join('')}</div></div>`;
  }).join('');
  const spAll = spirits(r).length;
  return `<div class="overlay" data-act="close-bg"><div class="sheet bag${erasing ? ' erase-sheet" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="eraseTitle" aria-describedby="eraseNote' : ''}">
    <h2${erasing ? ' id="eraseTitle"' : ''}>${erasing ? `Erase a tile ($${price(r, ERASER_COST)})` : 'Your Bag'}</h2>
    ${live && !erasing ? `<nav class="tabs bag-tabs">
        <button class="tab ${remainingOnly ? 'on' : ''}" data-act="bag-view" data-id="remaining">Left to draw · ${r.drawPile.length}</button>
        <button class="tab ${remainingOnly ? '' : 'on'}" data-act="bag-view" data-id="all">Whole bag · ${r.bag.length}</button></nav>` : ''}
    <p class="sub"${erasing ? ' id="eraseNote"' : ''}>${erasing ? 'Choose a plain tile to remove forever. Thinner bags mean likelier patterns. (Sell Spirits from the top bar instead.)' : live ? (remainingOnly ? 'Tiles still in the draw pile this round. Your hand, the Loom and burned tiles come back next round.' : 'Faded tiles are already drawn this round.') + ' Hover or hold a tile to inspect it.' : `${r.bag.length} tiles. Every round starts with the whole bag shuffled.`}</p>
    ${erasing ? '' : bagGrid(remainingOnly ? r.drawPile : r.bag, r.bag)}
    ${erasing ? '' : `<p class="bag-sp-slots">Spirit Tiles: ${spAll} of ${spiritSlots(r)} slots</p>`}${groups}
    <button class="btn" data-act="close">Close</button>
  </div></div>`;
}

export { spiritInfoHtml };

// ---------------------------------------------------------------- playtest feedback

const RATING_WORDS = ['', 'Not fun', 'Meh', 'Okay', 'Good', 'Loved it'];

function feedbackModal(): string {
  const f = S.ui.fb;
  if (f.state === 'sent') {
    return `<div class="overlay" data-act="close-bg"><div class="sheet fb-sheet">
      <h2>Thank you!</h2><p class="sub">Your note reached the developer. Every bit of feedback shapes the next build.</p>
      <div class="row-actions"><button class="btn primary" data-act="close">Back to the game</button></div>
    </div></div>`;
  }
  const r = S.run && !S.run.tutorial ? S.run : null;
  const stars = [1, 2, 3, 4, 5].map((n) => `<button class="fb-star ${f.rating >= n ? 'on' : ''}" data-act="fb-rate" data-n="${n}" aria-label="${n}: ${RATING_WORDS[n]}">${f.rating >= n ? '★' : '☆'}</button>`).join('');
  return `<div class="overlay" data-act="close-bg"><div class="sheet fb-sheet">
    <h2>Send feedback</h2>
    <p class="sub">What felt great, what felt unfair, what confused you? It goes straight to the developer${r ? `, with this run's details (Night ${r.night}, seed <code>${esc(r.seedText)}</code>)` : ''}.</p>
    <div class="fb-stars">${stars}<span class="fb-word">${RATING_WORDS[f.rating] || 'How fun is it so far?'}</span></div>
    <textarea id="fbText" maxlength="2000" rows="5" placeholder="e.g. The Ink Thief felt impossible on Night 4…">${esc(f.text)}</textarea>
    ${f.state === 'error' ? '<p class="fb-err">That didn\'t send. Check your connection and try again.</p>' : ''}
    <div class="row-actions">
      <button class="btn primary" data-act="fb-send" ${f.state === 'sending' || (!f.text.trim() && !f.rating) ? 'disabled' : ''}>${f.state === 'sending' ? 'Sending…' : 'Send'}</button>
      <button class="btn" data-act="close">Cancel</button>
    </div>
    <p class="fine">Saved privately with this playtest. Only the developer can read it.</p>
  </div></div>`;
}
