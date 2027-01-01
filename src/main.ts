import { fitMoonTalk, initMoonTalk, moveMenuFocus, resetMenuTalk } from './ui/moon-talk';
import { pickMerchantLine, greetKey, buyKey, chatKey, hasPool, type PoolId } from './ui/merchant-talk';
import { motion, pace, READ, tallySpeed, TALLY_BASE } from './ui/motion';
import { dueBeat } from './ui/merchant-story';
import { pickGag } from './ui/merchant-gags';
import { chatPool, dueGlimBeat, fillGlim, pickGlimLine, pitchKey, resultKey } from './ui/glim-talk';
import './fonts.css';
import { fitText, initStage, refitStage, stageScale } from './ui/stage';
import { initFitNumbers } from './ui/fit-numbers';
import { fitPopovers, liftPopovers } from './ui/popfit';
import { initUpdater, checkAtLaunch, applyAtLaunch, isBootUpdating, checkNow, hideUpdate, restartToUpdate, LAUNCH_HOLD_MS } from './ui/updater';
import { inApp, isFullscreen, setFullscreen, quitApp } from './ui/native';
import './style.css';
import './stall.css';
import './entrance.css';
import { collectorEntrance, entrancesOn } from './ui/collector-entrance';
import './round.css';
import './scenes.css';
import './loom.css';
import './cabinet.css';
import './title.css';
import { paintNight } from './ui/night-sky';
import './cloth.css';
import './run-print.css';
import './rack.css';
import './short-phone.css';
import './hand-fan.css';
import { BOSS_BY_ID } from './game/bosses';
import { SATCHEL_BY_ID } from './game/satchels';
import type { RunState, ScoreEvent, Tile } from './game/types';
import {
  newRun, place, burn, applyTally, collectReward, buy, sell, reroll, leaveShop, eraseTile, moveTrinket,
  sellSpirit, upgradeSpirit, itemCost, continueEndless, beginReckoning, gridFull, activeBoss,
  useFortune, sellFortune, pickPack, closePack, buyCharter, skipRound,
  canTally, canPlace, landingCell, rollShop, makeSpiritTile, startHour, SCALE_BREAK, titheFor, suitHidden,
} from './game/run';
import { reckKey, reckLine, roundOpenKey, tallyKey, type ReckKey } from './ui/reckoning-talk';
import { collectorSaysFor } from './ui/collector-lines';
import { gateCtxFromProfile, type GateCtx } from './ui/dialogue-gates';
import { FORTUNE_BY_ID, FORTUNES } from './game/fortunes';
import { TRINKET_BY_ID } from './game/trinkets';
import { scoreTally, projectPlacement, projectTally, previewLines, fmt, type ScoreResult } from './game/scoring';
import { LOOM_PATTERN_BY_ID, type LoomPatternId } from './game/loom-patterns';
import { PATTERNS } from './game/patterns';
import { randomSeedText } from './game/rng';
import { dailyKey, dailySeed, dailyLocked, prevDailyKey, nextDailyAt, dailyNow } from './game/daily';
import { isUpcomingDailySeed, runShareCode, encodeShare, decodeShare, LOCKABLE } from './game/share';
import { evaluateAchievements, type AchDef } from './game/achievements';
import { practiceTarget, beginPractice } from './game/practice';
import { flipToss, passToss, tossStakes } from './game/toss';
import { closeToss, skipToss, startToss, tossFlying, tossShowing } from './ui/toss';
import { passWager, takeWager, wagerAsking, wagerNow, wagerOnOffer } from './game/wagers';
import { answerWager, betTarget, leaveWagerCard, placeWagerFx, resetWager, wagerBoxShowing, wagerCardShowing, wagerOffered, wagerSettled } from './ui/wager';
import { saveProfile, saveRun, loadRun, clearRun, recordRunEnd, markSeen, noteProgress, defaultProfile, checkProfileUnlocks, type UnlockNote } from './game/profile';
import { lockedContent, isUnlocked, KIND_LABEL } from './game/unlocks';
import { rackFx } from './ui/rack-fx';
import { luckyFx, ironFx, ironHandFx, rootFx, stickerFx } from './ui/tile-fx';
import { lightTiles, flashTiles } from './ui/tile-light';
import { evolveFx } from './ui/evolve-fx';
import { artIcon, artImg } from './ui/art';
import { showTallyCard } from './ui/tally-card';
import { showRunPrint } from './ui/run-print';
import { halfHeld } from './game/evolutions';
import { HAS_MUSIC, sfx, setMuted, preloadMusic, startMusic, ensureAudio, stopMusic, setMood, duckMusic, musicState, soundTest } from './ui/audio';
import { scaleSet, scaleStrain, scaleBreak } from './ui/icons';
import { carouselRide } from './ui/carousel-fx';
import { traceLine, addFx, callout, coinBurst, paidStamp, spiritFx, editionFx, sealFx, wildFx, transformFx, growFx, tollFx, goldSwipeFx, ghostFx, glassFx, playMoonLedger, LINE_CELLS } from './ui/juice';
import { startReveal, skipReveal, placeRevealFx } from './ui/pack-reveal';
import { COLOR_ORDER } from './ui/colorblind';
import { applyA11y, markRarity } from './ui/a11y';
import { hoverLabel, liftHovered, liftTitles, restoreTitles } from './ui/hover-labels';
import { SPIRIT_BY_ID, isEvolved } from './game/spirits';
import { S, saveSettings, type CollectionTab, type RecordsTab, type Screen } from './ui/store';
import { playView, shopView, endView, modalHtml, projectionHtml, scaleGainHtml, merchantBubble, topbar, fortuneRefuses } from './ui/views-game';
import { menuView, setupView, trainingView, collectionView, recordsView, challengesView } from './ui/views-menu';
import { coachHtml, tutAdvance, tutEvent, tutNext, tutHighlight, startLesson } from './ui/tutorial';
import { tipContent, esc, g } from './ui/components';
import { eraserKey, heldPress, keepRackFocus, leaveRack, rackKey } from './ui/rack-keys';
import { closeRacks, rackClick, racksOpen, racksWait, syncRacks } from './ui/rack-view';
import { initInputSensing } from './ui/input';
import { playTally } from './ui/tally';
import { burnTime, captureBurn, playBurn } from './ui/burn-fx';
import { captureFortune, playNewFortunes, playStars, type Cast } from './ui/fortune-fx';
import { gainedFx, intoBag, noteSources } from './ui/gain-fx';
import { playBagChange } from './ui/bag-fx';
import { playErase } from './ui/erase-fx';
import { captureHand, playDraw } from './ui/deal-fx';
import { ditherWipe, endingScene, wipeBusy } from './ui/scene-fx';
import { flapReroll, rerollBusy } from './ui/market-fx';
import { holdRects, releaseRects, rectOf } from './ui/rects';
import { impactOf, hit, paidHit } from './ui/impact';
import { startCount, raiseCount, countTo, countName, countNothing, countTrinket, countTotal, landTotal, hop } from './ui/count-fx';
import { prepareTallyFx, hopLine, hitStop, coinsToPurse } from './ui/tally-fx';
import { initGamepad, padAfterRender } from './ui/gamepad';
import { nextChoice, setRowKey } from './ui/set-row';
import { startStreet } from './ui/street';
import { isBackdrop } from './ui/backdrop';
import { backdropDiag } from './ui/pixel-bg';
import { runBoot, hideBoot, runStudio } from './ui/boot';
import { startLoomBackground } from './ui/loom-bg';
import { makeRenderer, sceneFor, COLLECTOR_SCENES } from './ui/loom-scenes';
import { makeGlBackground, paintingSource } from './ui/loom-gl';
import { COLLECTOR_PAINTINGS } from './ui/collector-paintings';
import { startMarketTextFit, fit as fitMarketText, fitBubble } from './ui/fit';
import { sendRemote } from './ui/diag-remote';
import { initDiag, crumb, noteRender, diagReport } from './ui/diag';
import { initPlaytest, sendDiag, loadDiagSummary, runContext, GAME_VERSION, isPlaytestOwner, loadInbox, noteRunStart, sendFeedback, sendRunSummary } from './ui/playtest';
import { boardAvailable, submitDailyResult, flushDailyResults, loadBoard, syncDailyClock, renameBoardPlayer, setBoardPosting, boardPlayer, submitWeeklyResult, flushWeeklyResults, loadWeekBoard } from './ui/leaderboard';
import { weekKey, prevWeekKey, weeklySeed, isUpcomingWeeklySeed } from './game/weekly';
import { shareFor, seedHintHtml, copyText } from './ui/seed-share';

// Automatic diagnostics (errors, stutters, flickers, crashes): started first so that nothing below goes unseen.
initDiag({
  version: GAME_VERSION,
  send: async (rec) => {
    const r = await sendDiag(rec);
    if (r !== null) return r;
    // No playtest store: the desktop app (Mac, Windows, Steam Deck) reports to the developer's own database unless the player opted out.
    return inApp && S.ui.reports ? sendRemote(rec) : true;
  },
  // The desktop app quits without the page hearing of it; the app notes each clean quit itself (src-tauri/src/lib.rs).
  lastCleanExit: inApp ? () => import('@tauri-apps/api/core').then((m) => m.invoke<number | null>('last_clean_exit')) : undefined,
  context: () => ({
    screen: S.screen, modal: S.ui.modal, fx: S.ui.fx, music: S.ui.music, muted: S.ui.muted, animating: S.ui.animating,
    bg: backdropDiag(), // what draws the backdrops: the graphics card (which), or the processor (and why)
    ...(S.run && !S.run.tutorial ? { run: runContext(S.run), hand: S.run.hand.length, bag: S.run.bag.length } : {}),
    ...(S.run?.tutorial ? { tutorial: S.tut?.lessonId } : {}),
  }),
});
setMuted(S.ui.muted);
// Nothing is drawn until boot() at the bottom (the page's own splash shows until then).
let booted = false;

const app = document.getElementById('app')!;
initStage(app, () => { syncFullscreen(); render(); });
initFitNumbers(app);
// The menu's Fullscreen label follows the real state (Esc, F11, the OS's own controls).
function syncFullscreen() {
  void isFullscreen().then((f) => { if (f !== S.ui.fullscreen) { S.ui.fullscreen = f; render(); } });
}
syncFullscreen();
const coachRoot = mk('coach-root');
const toastRoot = mk('toast-root');
const tipRoot = mk('tip-root');

function mk(id: string): HTMLElement {
  const el = document.createElement('div');
  el.id = id;
  document.body.appendChild(el);
  return el;
}

const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector(sel) as T | null;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The Game speed as it stands now (Settings › Game speed, or the speed button on the top bar). */
const speed = () => tallySpeed();
/** Waits `ms` of Tally time: milliseconds at Normal speed, played at the Game speed as it stands each moment, so a
 *  speed changed while a Tally plays takes hold at once, even partway through a beat. */
function beatSleep(ms: number): Promise<void> {
  return new Promise((done) => {
    let left = ms, last = performance.now();
    const tick = () => {
      const now = performance.now();
      left -= (now - last) * speed();
      last = now;
      if (left <= 0) done();
      else setTimeout(tick, Math.min(50, left / speed()));
    };
    tick();
  });
}
/** A pause to read something, which a click or a key cuts short. */
function readPause(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((done) => {
    const end = () => { clearTimeout(t); removeEventListener('pointerdown', end, true); removeEventListener('keydown', end, true); done(); };
    const t = setTimeout(end, ms);
    addEventListener('pointerdown', end, true);
    addEventListener('keydown', end, true);
  });
}
/** How long a Tally's total stays up once it has landed: 2.5s at normal speed, never under 2s at the faster ones. */
const readMs = (sp: number) => Math.max(2000, 2500 / sp);
/** After a Tally that leaves the round going, its total stays on show until `until` (or until a tile is placed). */
function keepScored(total: number, until: number): void {
  const mark = { total, until };
  S.ui.scored = mark;
  setTimeout(() => {
    if (S.ui.scored !== mark) return;
    S.ui.scored = null;
    document.querySelectorAll('.just-scored').forEach((e) => e.classList.add('gone'));
  }, Math.max(0, until - performance.now()));
}

// ---------------------------------------------------------------- toasts & hints

/** Toasts queue so a burst (unlocks + achievements) never buries the screen. */
const toastQueue: (() => void)[] = [];
const maxToasts = () => (matchMedia('(max-width: 640px)').matches ? 1 : 2);
/** Where the toasts sit on the staged layout: on the play screen, in the right column's empty space under its last card
 *  and above the hand bar (so never over the Loom, the hand, Tally or the rules on the left); in the market, under its
 *  buttons on the left (clear of the shelves and the Fortunes tray); on any other screen, top
 *  right under the icon bar. Phones and unstaged windows keep the CSS placement. The root is not inside the scaled
 *  stage, so this works in screen pixels. */
function placeToasts() {
  const s = toastRoot.style;
  toastRoot.classList.toggle('slim', stageScale() < 0.8);
  const col = document.querySelector<HTMLElement>('.screen.play .panel.right, .screen.shop .mkt-side');
  const bar = document.querySelector<HTMLElement>('.screen:not(.play) .settings, .screen.play .settings');
  if (!document.documentElement.classList.contains('staged') || matchMedia('(max-width: 640px)').matches) {
    for (const k of ['left', 'top', 'right', 'bottom', 'width', 'max-height']) s.removeProperty(k);
    toastRoot.classList.remove('docked', 'tight');
    return;
  }
  toastRoot.classList.add('docked');
  const last = col && [...col.children].reverse().find((e) => (e as HTMLElement).offsetHeight > 0);
  if (col && last) {
    const c = col.getBoundingClientRect();
    const hand = document.querySelector('.handbar')?.getBoundingClientRect().top ?? document.querySelector('.screen.shop .mkt')?.getBoundingClientRect().bottom ?? c.bottom;
    // (a column that reaches the hand bar, on a sideways phone, still leaves the toast on screen, over its foot)
    const top = Math.min(last.getBoundingClientRect().bottom + 8, hand - 56);
    s.left = `${c.left}px`; s.width = `${c.width}px`; s.right = 'auto'; s.bottom = 'auto';
    const room = Math.max(48, hand - top - 8);
    s.top = `${top}px`; s.maxHeight = `${room}px`;
    toastRoot.classList.toggle('tight', room < 110);
  } else {
    const top = (bar?.getBoundingClientRect().bottom ?? 56) + 8;
    s.left = 'auto'; s.right = '16px'; s.bottom = 'auto'; s.width = '320px';
    s.top = `${top}px`; s.maxHeight = `${Math.max(120, innerHeight - top - 16)}px`;
    toastRoot.classList.remove('tight');
  }
}
addEventListener('resize', () => { placeToasts(); fitToasts(); });
function pumpToasts() {
  placeToasts();
  // Toasts that would not fit in the room left (the play screen's column can be short) wait their turn.
  while (toastQueue.length && toastRoot.childElementCount < maxToasts()) toastQueue.shift()!();
  fitToasts();
}
const toastStarts = new WeakMap<Element, () => void>();
/** Only the toasts that fit the room are on show (the first always is); the others wait, unseen and not yet counting down,
 *  until the room is there (a toast goes, the screen changes). */
function fitToasts() {
  const room = toastRoot.classList.contains('docked') ? parseFloat(toastRoot.style.maxHeight) : Infinity;
  const kids = [...toastRoot.children] as HTMLElement[];
  kids.forEach((k) => k.classList.remove('held'));
  kids.forEach((k, i) => { if (i > 0 && k.offsetTop + k.offsetHeight > room) k.classList.add('held'); });
  for (const k of kids) if (!k.classList.contains('held')) { toastStarts.get(k)?.(); toastStarts.delete(k); }
}

function toast(html: string, kind: 'info' | 'hint' | 'ability' | 'unlock' | 'achievement' = 'info', ms = 4500, onGone?: () => void) {
  toastQueue.push(() => {
    const el = document.createElement('div');
    el.className = `toast t-${kind}`;
    el.innerHTML = `<div>${html}</div><button class="x" aria-label="Dismiss">✕</button>`;
    let gone = false;
    const remove = () => {
      if (gone) return;
      gone = true;
      el.remove();
      onGone?.();
      pumpToasts();
    };
    el.querySelector('.x')!.addEventListener('click', remove);
    let timers: number[] = [];
    const expire = (life: number) => {
      timers.forEach(clearTimeout);
      timers = [window.setTimeout(() => el.classList.add('out'), life), window.setTimeout(remove, life + 400)];
    };
    // Its clock starts when it is first on show: a toast held back for want of room does not run out unseen.
    toastStarts.set(el, () => expire(toastQueue.length ? Math.min(ms, 3000) : ms));
    // Where room is short the text is cut to two lines: a tap opens the whole of it and holds it until tapped again.
    el.addEventListener('click', (e) => {
      if ((e.target as Element).closest('.x') || (!el.classList.contains('open') && !toastRoot.classList.contains('tight'))) return;
      const open = el.classList.toggle('open');
      if (open) { timers.forEach(clearTimeout); timers = []; el.classList.remove('out'); } else expire(2500);
    });
    toastRoot.appendChild(el);
  });
  pumpToasts();
}

/** One-time onboarding tips shown during real runs, one at a time. Each belongs to the screen it explains. */
type HintScreen = 'play' | 'shop' | 'pack';
const hintQueue: { key: string; html: string; screen: HintScreen }[] = [];
let hintShowing = false;
/** The screen a tip can be about right now ('' when none: the menu, the end screen, a finished run). */
function hintScreen(): HintScreen | '' {
  const r = S.run;
  if (S.screen !== 'game' || !r) return '';
  if (r.pack) return 'pack';
  return r.phase === 'play' || r.phase === 'reward' ? 'play' : r.phase === 'shop' ? 'shop' : '';
}
let hintOn: HintScreen | '' = '';
/** A tip on show whose screen has gone (the run ended, the market opened) goes too, and the queue moves on. */
function dropStaleHint() {
  if (hintShowing && hintOn !== hintScreen()) (toastRoot.querySelector('.toast.t-hint .x') as HTMLElement | null)?.click();
}
function showNextHint() {
  let next = hintQueue.shift();
  // A tip whose screen has gone by is dropped, and forgotten as seen so it can come again where it belongs.
  while (next && next.screen !== hintScreen()) {
    S.profile.hintsSeen = S.profile.hintsSeen.filter((k) => k !== next!.key);
    saveProfile(S.profile);
    next = hintQueue.shift();
  }
  if (!next) {
    hintShowing = false;
    return;
  }
  hintShowing = true;
  hintOn = next.screen;
  toast(`<b>Tip</b> ${next.html}`, 'hint', 8000, showNextHint);
}
function hint(key: string, html: string, screen: HintScreen) {
  if (S.profile.hintsSeen.includes(key)) return;
  S.profile.hintsSeen.push(key);
  saveProfile(S.profile);
  hintQueue.push({ key, html, screen });
  if (!hintShowing) showNextHint();
}

function runHints(r: RunState) {
  if (r.tutorial) return;
  if (r.phase === 'play') {
    if (S.profile.lessonsDone.length === 0) hint('first-run', 'Pick a tile, then a cell. Fill the Loom to score all 8 lines at once. Training lessons are in the main menu.', 'play');
    if (r.hand.some((t) => t.spirit)) hint('spirit-in-hand', 'A Spirit Tile! Hover it to read its ability. Some only work while kept in your hand.', 'play');
    if (activeBoss(r) && !r.reckoning) hint('first-boss', "A Collector round: one rule is bent. After this round you must pay the Moon's tithe.", 'play');
    if (r.fortunes.length) hint('first-fortune', 'You hold a Fortune. Click it (left panel), select tiles in your hand if it needs them, then press Use.', 'play');
  }
  if (r.pack) hint('first-pack', 'A booster pack! Pick what you want. Fortunes can be used right away on the tiles dealt from your bag, or kept.', 'pack');
  if (r.phase === 'shop') hint('first-market', 'The Night Market. Buy a copy of a Spirit Tile you own to merge it, or upgrade it on the shelf. Saved gold earns interest.', 'shop');
}

// ---------------------------------------------------------------- render

let recordedKey = '';

/** Toast for anything unlocked outside the end screen (mid-run or after a lesson). */
function announceUnlocks(list: UnlockNote[]) {
  for (const u of list) {
    sfx.unlock();
    toast(`<b>Unlocked: ${u.name}</b><br><small>${u.kind === 'debt' ? 'Debt level' : KIND_LABEL[u.kind]} · ${u.cond}. Available from your next run.</small>`, 'unlock', 6000);
  }
}

function announceAchievements(list: AchDef[]) {
  for (const a of list) {
    sfx.unlock();
    toast(`<span class="ach-glyph">${artIcon('achievement', a.id, `${a.glyph}\uFE0E`)}</span><b>Achievement: ${a.name}</b><br><small>${a.desc}</small>`, 'achievement', 6000);
  }
}

/** Bookkeeping that must happen before drawing: run end, saves, collection discovery. */
function syncRun(r: RunState) {
  if (r.tutorial || r.practice) return;
  let changed = markSeen(S.profile, 'bosses', r.bossId);
  const see = (kind: Parameters<typeof markSeen>[1], id: string | undefined) => { if (id) changed = markSeen(S.profile, kind, id) || changed; };
  // A tile shows its Spirit, Seal, Edition and Enhancement: seeing the tile counts as seeing each of them.
  const seeTile = (t: Tile | undefined) => {
    if (!t) return;
    if (isEvolved(t.spirit?.id)) see('evolutions', t.spirit!.id);
    else see('spirits', t.spirit?.id);
    see('seals', t.seal);
    if (t.edition !== 'base') see('editions', t.edition);
    if (t.enh !== 'none') see('enhancements', t.enh);
  };
  for (const it of r.shop) {
    if (it.kind === 'trinket') { see('trinkets', it.trinketId); if (it.edition && it.edition !== 'base') see('editions', it.edition); }
    seeTile(it.tile);
  }
  for (const o of r.pack?.options ?? []) { see('fortunes', o.fortuneId); seeTile(o.tile); }
  for (const t of r.bag) seeTile(t);
  for (const t of r.grid) seeTile(t ?? undefined);
  // Owning both halves of a recipe shows its silhouette in the Collection (evolutions.ts).
  for (const t of r.bag) if (t.spirit && !isEvolved(t.spirit.id)) see('owned', t.spirit.id);
  for (const t of r.trinkets) see('owned', t.id);
  for (const t of r.trinkets) { see('trinkets', t.id); if (t.edition !== 'base') see('editions', t.edition); }
  for (const f of r.fortunes) see('fortunes', f);
  // A secret Loom pattern made for the first time is named in the Patterns list from now on.
  for (const f of r.stats.feats ?? []) {
    if (!f.startsWith('loom:')) continue;
    const id = f.slice(5) as LoomPatternId;
    if (markSeen(S.profile, 'loom', id)) {
      changed = true;
      sfx.unlock();
      toast(`<b>Secret pattern: ${LOOM_PATTERN_BY_ID[id].name}</b><br><small>${LOOM_PATTERN_BY_ID[id].rule}. It is in your Patterns list now.</small>`, 'unlock', 7000);
    }
  }

  if (r.phase === 'gameover' || r.phase === 'victory') {
    const key = `${r.seedText}|${r.phase}|${r.endless}|${r.night}|${!!r.reckoning}`;
    if (recordedKey !== key) {
      recordedKey = key;
      S.unlockedNow = recordRunEnd(S.profile, r);
      sendRunSummary(r);
      if (r.daily && S.profile.daily[r.daily]) {
        const day = r.daily;
        void submitDailyResult(day, S.profile.daily[day]).then(() => refreshBoard(day));
      }
      if (r.weekly && S.profile.weekly?.[r.weekly]) {
        const week = r.weekly;
        void submitWeeklyResult(week, S.profile.weekly[week]).then(() => { if (S.ui.boardKind === 'weekly') refreshWeekBoard(week); });
      }
      announceAchievements(evaluateAchievements({ p: S.profile, run: r }));
      saveProfile(S.profile);
    }
    if (r.phase === 'gameover') clearRun();
    else saveRun(r);
  } else {
    noteRunStart(r);
    saveRun(r);
    announceUnlocks(noteProgress(S.profile, r));
    announceAchievements(evaluateAchievements({ p: S.profile, run: r }));
    changed = true;
  }
  if (changed) saveProfile(S.profile);
}

function syncMood() {
  const r = S.run;
  // A lost run sinks the theme underwater until the player leaves the end screen.
  setMood(S.screen !== 'game' || !r ? 'menu' : r.phase === 'gameover' ? 'fail' : r.phase === 'shop' ? 'market' : 'night');
}

// Browsers only allow audio after a user gesture.
let musicStarted = false;
const kickMusic = () => {
  if (musicStarted) { ensureAudio(); return; } // later presses: wake the audio up again if it went quiet
  if (!S.ui.music) return;
  musicStarted = true;
  syncMood();
  startMusic();
};
document.addEventListener('pointerdown', kickMusic, { capture: true });
document.addEventListener('keydown', kickMusic, { capture: true });
document.addEventListener('visibilitychange', () => { if (!document.hidden) ensureAudio(); });

/** One choice in the Settings window: apply it (with whatever side effect it needs), save, redraw. */
function setOption(key: string, val: string): void {
  switch (key) {
    case 'music': S.ui.music = val === 'on'; if (S.ui.music) startMusic(); else stopMusic(); break;
    case 'sound': S.ui.muted = val !== 'on'; setMuted(S.ui.muted); break;
    case 'speed': S.ui.speed = Number(val) || 1; break;
    case 'shake': S.ui.shake = val === 'on'; break;
    case 'fx': if (val === 'full' || val === 'gentle' || val === 'off') S.ui.fx = val; break;
    case 'colorMode': if ((COLOR_ORDER as string[]).includes(val)) { S.ui.colorMode = val as typeof S.ui.colorMode; } break;
    case 'portrait': S.ui.portrait = val === 'on'; break;
    case 'font': if (val === 'normal' || val === 'plain') S.ui.font = val; break;
    case 'contrast': S.ui.contrast = val === 'on'; break;
    case 'crisp': S.ui.crisp = val === 'on'; refitStage(); break;
    case 'marks': S.ui.marks = val === 'on'; break;
    case 'kbdHints': S.ui.kbdHints = val === 'on'; break;
    case 'preview': S.ui.preview = val === 'on'; previewCell = -1; break;
    case 'labels': S.ui.labels = val === 'on'; break;
    case 'wagers': S.ui.wagers = val === 'on'; break;
    case 'backdrop': if (isBackdrop(val)) S.ui.backdrop = val; break;
    case 'reports': S.ui.reports = val === 'on'; break;
    case 'swapXY': S.ui.swapXY = val === 'on'; break;
    case 'inspect': if (val === 'hover' || val === 'tap') { S.ui.inspect = val; inspected = ''; hideTip(); } break;
    case 'textSize': if (val === 'auto' || val === 'large' || val === 'normal') { S.ui.textSize = val; refitStage(); } break;
    case 'fullscreen': void setFullscreen(val === 'on').then(syncFullscreen); return;
    default: return;
  }
  saveSettings();
  applyA11y();
  render();
}

/** The last screen drawn, without its windows (see render()). */
let lastBase = '';
/** The run whose Tally is playing out on the board, from the Tally's first redraw until its scoring animation ends. */
let tallyRun: RunState | null = null;
let lastBubble = ''; // Wilbur's speech bubble as it is in `lastBase` (patchMerchantBubble keeps the two in step)

function render() {
  if (!booted) return;
  restoreTitles();
  const restoreRackFocus = keepRackFocus();
  noteRender();
  syncMood();
  const r = S.run;
  if (S.screen === 'game' && r) {
    r.wagersOff = !S.ui.wagers;
    // (turning offers off passes one that is up, except Over the Line's ask on a paid round, which is a wager already
    // taken: passing that would lose it)
    if (r.wagersOff && wagerOnOffer(r) && !wagerAsking(r)) passWager(r);
    syncRun(r);
    if (S.tut && r.tutorial && tutAdvance()) { announceUnlocks(checkProfileUnlocks(S.profile)); announceAchievements(evaluateAchievements({ p: S.profile })); saveProfile(S.profile); sfx.win(); }
  }
  // Wilbur greets you once per market visit, and goes quiet in the Reckoning (the Moon holds the stage there).
  if (S.screen === 'game' && r && r.phase === 'shop' && !r.reckoning && !r.tutorial) {
    if (!S.ui.merchant) { S.ui.wilburOpen = false; wilburArrives(r); }
  } else S.ui.merchant = null;
  if (S.screen === 'game' && r && !r.tutorial) glimTalks(r);
  let html = '';
  switch (S.screen) {
    case 'menu': html = menuView(); break;
    case 'setup': html = setupView(); break;
    case 'training': html = trainingView(); break;
    case 'collection': html = collectionView(); break;
    case 'records': html = recordsView(); break;
    case 'challenges': html = challengesView(); break;
    case 'game':
      if (!r) { S.screen = 'menu'; html = menuView(); break; }
      if (r.phase === 'play' || r.phase === 'reward' || (r.tutorial && r.phase === 'gameover')) html = playView(r);
      else if (r.phase === 'shop') html = shopView(r);
      else html = endView(r);
      break;
  }
  // Overlays that are open before and after this render keep their place: no replayed entrance, same scroll.
  // The pack reveal's classes come and go as it plays; the window is still the same one.
  const sheetKey = (el: Element) => el.className.replace(/\b(revealing|jolt|fx-\w+)\b/g, '').replace(/\s+/g, ' ').trim();
  const openSheets = new Map<string, number>();
  app.querySelectorAll('.overlay > .sheet').forEach((el) => openSheets.set(sheetKey(el), el.scrollTop));
  const modal = modalHtml();
  // When only a window that is open before and after this render changed (a Settings choice, a tile picked inside a
  // booster pack), swap just the window and leave the screen behind it alone: rebuilding it on every click made it
  // flash, restarted its looping animations and re-decoded its art.
  const next = document.createElement('template');
  next.innerHTML = html + modal;
  const nextOverlays = Array.from(next.content.querySelectorAll('.overlay'));
  // The Fortune tray changes on every open/close of a Fortune; it is swapped on its own so the screen around it does not redraw.
  const nextTrays = Array.from(next.content.querySelectorAll('.fortune-tray')).filter((el) => !el.closest('.overlay'));
  // The screen without its windows and its Fortune tray: they are taken out for a moment, the rest is read off, and
  // they go back (cheaper than copying the whole page to take them out of the copy).
  const holes = [...nextOverlays.filter((el) => !el.parentElement?.closest('.overlay')), ...nextTrays].map((el) => {
    const hole = document.createComment('');
    el.replaceWith(hole);
    return () => hole.replaceWith(el);
  });
  // The Moon drawings number their clip paths afresh on every draw; that alone is not a change.
  const baseKey = next.innerHTML.replace(/\bmp\d+c\b/g, 'mpc');
  const bubbleKey = next.content.querySelector('.merchant-bubble')?.outerHTML ?? '';
  holes.forEach((putBack) => putBack());
  const oldOverlays = Array.from(app.querySelectorAll('.overlay'));
  const oldTrays = Array.from(app.querySelectorAll('.fortune-tray')).filter((el) => !el.closest('.overlay'));
  const midTally = !!tallyRun && tallyRun === r && S.screen === 'game' && r.phase === 'play' && lastScreenKind === 'game:play';
  if (midTally) {
    // A Tally is playing: the board is drawn by the Tally itself (the running Chips × Mult, the lit lines, the scale,
    // the big plates), none of which is in the run's state, so patching the page would put it all back to 0 mid-count. Only
    // the windows (the pause menu, Settings, the rules) and the top bar's buttons are brought up to date; the Tally's
    // own redraw at its end patches the rest.
    const topOld = Array.from(app.querySelectorAll<HTMLElement>(':scope > .overlay'));
    const topNew = nextOverlays.filter((el) => el.parentNode === next.content) as HTMLElement[];
    if (topOld.length === topNew.length) topOld.forEach((el, i) => { if (!morphOverlay(el, topNew[i])) el.replaceWith(topNew[i]); });
    else { topOld.forEach((el) => el.remove()); app.append(...topNew); }
    const bar = app.querySelector('.topbar .settings'), nextBar = next.content.querySelector('.topbar .settings');
    if (bar && nextBar) morphChildren(bar, nextBar);
  } else if (lastBase === baseKey && oldTrays.length === nextTrays.length && oldOverlays.length === nextOverlays.length && (oldOverlays.length || oldTrays.length)) {
    oldOverlays.forEach((el, i) => { if (!morphOverlay(el as HTMLElement, nextOverlays[i] as HTMLElement)) el.replaceWith(nextOverlays[i]); });
    // (a Fortune's details box is lifted out of its tray by popfit, so it is not swapped with it: take it away here)
    app.querySelectorAll(':scope > .fortune-panel').forEach((el) => el.remove());
    oldTrays.forEach((el, i) => el.replaceWith(nextTrays[i]));
  } else if (S.screen === 'game' && r?.phase === 'shop' && lastScreenKind === 'game:shop' && !oldOverlays.length && !nextOverlays.length) {
    // The market: update the page in place instead of rebuilding it, so the stalls' art is not torn down and reloaded and no
    // looping effect restarts on every click (rebuilding the whole screen showed as a flicker).
    app.querySelectorAll(':scope > .ware-pop, :scope > .fortune-panel').forEach((el) => el.remove()); // (popfit lifts these out of the page)
    morphChildren(app, next.content);
    fitMarketText(); // the in-place update resets the fitted font sizes without adding or removing nodes, so the observer misses it
    fitBubble();
  } else {
    // Every other change: patch the page into its new state rather than rebuilding it, keeping each element that comes
    // out exactly the same (see patchChildren). A rebuild re-parsed, re-styled and re-laid-out the whole screen on every
    // click, and reloaded its art. The result is the same page, with the same behaviour where anything did change.
    app.querySelectorAll(':scope > .ware-pop, :scope > .fortune-panel').forEach((el) => el.remove()); // (popfit lifts these out of the page)
    const focused = document.activeElement;
    dropHeldPoses(app);
    patchPage(app, next.content);
    // A rebuild took the keyboard focus away (the focused button was replaced); do the same, or Space and Enter would
    // press whatever was clicked last.
    if (focused instanceof HTMLElement && focused.isConnected && app.contains(focused)) focused.blur();
  }
  if (lastScreenKind.split(':')[0] !== S.screen) window.scrollTo(0, 0); // a new screen starts at its top (upright, pages scroll)
  lastScreenKind = S.screen === 'game' && r ? `game:${r.phase}` : S.screen;
  lastBase = midTally ? '' : baseKey; // (after a redraw mid-Tally the page is not what baseKey says: the next one patches it all)
  lastBubble = bubbleKey;
  app.querySelectorAll('.overlay > .sheet').forEach((el) => {
    const top = openSheets.get(sheetKey(el));
    if (top === undefined) return;
    el.parentElement!.classList.add('steady');
    el.scrollTop = top;
  });
  hideTip();
  showHeld(); // a description being held stays up across the redraw
  const fbText = $<HTMLTextAreaElement>('#fbText');
  if (fbText) fbText.addEventListener('input', () => {
    const was = !!S.ui.fb.text.trim();
    S.ui.fb.text = fbText.value;
    // Enable Send once there is something to send, without re-rendering (which would drop focus).
    const send = $<HTMLButtonElement>('[data-act="fb-send"]');
    if (send && was !== !!fbText.value.trim()) send.disabled = !fbText.value.trim() && !S.ui.fb.rating;
  });
  const seed = $<HTMLInputElement>('#seedInput');
  if (seed) seed.addEventListener('input', () => onSeedInput(seed));
  const nameBox = $<HTMLInputElement>('#boardName');
  if (nameBox) nameBox.addEventListener('input', () => (S.ui.nameEdit = nameBox.value));

  if (S.screen === 'game' && r) {
    while (r.log.length) toast(r.log.shift()!, 'ability', 3500);
    runHints(r);
    if (r.phase === 'reward') playMoonLedger(`${r.seedText}|${r.night}|${r.hour}`);
  }
  padAfterRender();
  // The open description boxes come out of the page before the text fit measures it: a long one hanging below its
  // shelf is not the market overflowing, and must not make the whole screen's text step down (it then stayed down).
  liftPopovers();
  restoreRackFocus();
  fitText();
  syncRacks(racksUsable());
  fitPopovers();
  fitMoonTalk();
  paintNight();
  lightTiles();
  placeRevealFx();
  placeWagerFx();
  markRarity(app);
  rackFx();
  rootFx();
  evolveFx(S.run);
  // Fortunes just given fly to their slots, once those are on show and nothing else is playing.
  if (S.screen === 'game' && (r?.phase === 'play' || r?.phase === 'shop') && !S.ui.animating && !S.ui.modal && !wipeBusy()) gainedFx(r, (html) => toast(html, 'ability', 3500));
  stickerFx(S.run, (h) => toast(h, 'info', 3200));
  playTally();
  renderCoach();
  dropStaleHint();
  placeToasts();
  collectorEntrance(r, render);
  fitToasts();
  liftHovered();
}

/** The racks can be opened large (ui/rack-view.ts): the board or the market is on show, and nothing is playing over it. */
function racksUsable(): boolean {
  return S.screen === 'game' && !S.ui.modal && !S.ui.animating && (S.run?.phase === 'play' || S.run?.phase === 'shop') && !document.querySelector('#app .overlay');
}

/** Update an open window in place: the dimmed, blurred backdrop and the sheet stay the same elements, and only what is
 *  inside the sheet is swapped. Replacing the whole window re-creates its backdrop blur, which flashes on some GPUs
 *  (the Steam Deck) even when nothing about it changed. False when the two are not the same kind of window. */
let lastScreenKind = '';
/** Make `oldParent`'s children match `fresh`'s, reusing every node that can stay (same tag), so unchanged parts are never rebuilt. */
function morphChildren(oldParent: Node, fresh: Node): void {
  const want = Array.from(fresh.childNodes);
  want.forEach((n, i) => {
    const o = oldParent.childNodes[i];
    if (!o) { oldParent.appendChild(n); return; }
    if (o.nodeType === 3 && n.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    if (o.nodeType !== 1 || n.nodeType !== 1 || (o as Element).tagName !== (n as Element).tagName) { oldParent.replaceChild(n, o); return; }
    const oe = o as Element, ne = n as Element;
    for (const a of Array.from(oe.attributes)) if (!ne.hasAttribute(a.name)) oe.removeAttribute(a.name);
    for (const a of Array.from(ne.attributes)) if (oe.getAttribute(a.name) !== a.value) oe.setAttribute(a.name, a.value);
    if (oe instanceof HTMLInputElement || oe instanceof HTMLTextAreaElement) { oe.value = (ne as HTMLInputElement).value; return; }
    morphChildren(oe, ne);
  });
  while (oldParent.childNodes.length > want.length) oldParent.removeChild(oldParent.lastChild!);
}

/** A kept element must also look like a fresh one: let go of the end pose a finished scripted effect holds on it (a Web
 *  Animation with fill forwards, such as the ending scene's fallen tiles), which a rebuild dropped with the element.
 *  Effects still playing carry on, and CSS animations are left to the styles. */
function dropHeldPoses(root: Element): void {
  for (const a of root.getAnimations?.({ subtree: true }) ?? []) {
    if (a.playState !== 'finished' || 'animationName' in a || 'transitionProperty' in a) continue;
    const fill = a.effect?.getTiming().fill;
    if (fill === 'forwards' || fill === 'both') a.cancel();
  }
}

/** Make `parent`'s children match `fresh`'s (whose nodes are moved in where needed). An element is kept, and only its
 *  contents patched, when it is the same tag with exactly the same attributes, as written, as its replacement. Anything
 *  else is replaced outright, just as rebuilding the page would: an element whose class or style changed (so it plays
 *  the entrance animation its new class asks for, and transitions nothing), one a script marked after the last render
 *  (a gamepad highlight, a rarity badge, a tally's glow), and every text field (whose typed text a rebuild resets). */
function patchPage(parent: Node, fresh: DocumentFragment): void {
  patchChildren(parent, fresh, !fresh.querySelector('input, textarea, select'));
}
function patchChildren(parent: Node, fresh: Node, noFields: boolean): void {
  let o = parent.firstChild, n = fresh.firstChild;
  while (n) {
    const nextN = n.nextSibling; // (n may be moved out of `fresh` below)
    if (!o) { parent.appendChild(n); n = nextN; continue; }
    const nextO = o.nextSibling;
    const type = o.nodeType;
    if (type === n.nodeType && (type === Node.TEXT_NODE || type === Node.COMMENT_NODE)) {
      if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
    } else if (type === Node.ELEMENT_NODE && n.nodeType === Node.ELEMENT_NODE && sameElement(o as Element, n as Element)) {
      // A whole part that came out the same is left as it is (checked natively, which is much quicker than walking it;
      // it would miss text typed into a field, hence `noFields`).
      if (!(noFields && o.isEqualNode(n))) patchChildren(o, n, noFields);
    } else {
      parent.replaceChild(n, o);
    }
    o = nextO; n = nextN;
  }
  while (o) { const nextO = o.nextSibling; parent.removeChild(o); o = nextO; }
}
const TEXT_FIELDS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
function sameElement(o: Element, n: Element): boolean {
  if (o.tagName !== n.tagName || TEXT_FIELDS.has(o.tagName)) return false; // (an HTML and an SVG tag never share a tagName's case)
  const want = n.attributes, have = o.attributes;
  if (want.length !== have.length) return false;
  for (let i = 0; i < want.length; i++) if (o.getAttribute(want[i].name) !== want[i].value) return false;
  return true;
}

function morphOverlay(oldEl: HTMLElement, nextEl: HTMLElement): boolean {
  const base = (e: Element) => e.className.replace(/\bsteady\b/g, '').replace(/\s+/g, ' ').trim();
  if (base(oldEl) !== base(nextEl) || oldEl.children.length !== nextEl.children.length) return false;
  const kids = Array.from(oldEl.children), fresh = Array.from(nextEl.children);
  if (!kids.every((k, i) => k.tagName === fresh[i].tagName && k.classList.contains('sheet') && fresh[i].classList.contains('sheet'))) return false;
  kids.forEach((k, i) => {
    const f = fresh[i];
    for (const a of Array.from(k.attributes)) if (!f.hasAttribute(a.name)) k.removeAttribute(a.name);
    for (const a of Array.from(f.attributes)) if (k.getAttribute(a.name) !== a.value) k.setAttribute(a.name, a.value);
    k.replaceChildren(...Array.from(f.childNodes));
  });
  return true;
}

function renderCoach() {
  coachRoot.innerHTML = S.screen === 'game' && S.tut ? coachHtml() : '';
  document.querySelectorAll('.tut-hl').forEach((e) => e.classList.remove('tut-hl'));
  const hl = S.screen === 'game' ? tutHighlight() : undefined;
  if (hl) document.querySelectorAll(hl).forEach((e) => e.classList.add('tut-hl'));
}

// ---------------------------------------------------------------- tooltips

function showTip(el: HTMLElement) {
  // A tile being carried over the Loom: the descriptions of what it passes over stay hidden (they'd cover the cells it is aiming at).
  if (touchDrag?.ghost) return hideTip();
  // While a Tally plays, nothing opens over the Loom: a mouse left on the last tile placed would cover the count.
  if (tallyPlaying && el.closest('.loom, .handbar')) return hideTip();
  // Market wares have their own details box (click one); a second hover or hold box on top of it only doubles up.
  if (el.closest('.ware-slot') && (S.ui.ware !== null || S.ui.inspect === 'tap' || lastPointer !== 'mouse')) return hideTip();
  // Something already bought is only a faint outline on the stall: it is described where it went, not here.
  if (el.closest('.ware-slot.sold')) return hideTip();
  // A picked Spirit on the market table already shows its details card.
  if (el.closest('.sp-slot.open, .trinket.open')) return hideTip();
  // An opened Fortune shows its details in the panel under the tray; no second description on top of it.
  if (el.closest('.fortune.open')) return hideTip();
  // The Collector card already shows the whole rule, uncut: the description would only repeat it.
  const rule = el.matches('.boss.whole') ? el.querySelector('p') : null;
  if (rule && rule.scrollHeight <= rule.clientHeight + 1) return hideTip();
  const html = tipContent(el.dataset.tip!, S.run);
  if (!html) return;
  tipRoot.innerHTML = html;
  placeTip(el, 'show');
}

/** Put the filled tip box above `el`, or below it where there is no room. */
function placeTip(el: Element, cls: string) {
  clearTimeout(labelTimer);
  tipRoot.className = cls;
  const r = el.getBoundingClientRect();
  const tw = tipRoot.offsetWidth;
  const th = tipRoot.offsetHeight;
  const left = Math.max(8, Math.min(window.innerWidth - tw - 8, r.left + r.width / 2 - tw / 2));
  let top = r.top - th - 10;
  if (top < 8) top = r.bottom + 10;
  tipRoot.style.left = `${left}px`;
  tipRoot.style.top = `${top}px`;
}

/** A button's short label (Settings > Accessibility > Hover labels), once the mouse has rested on it. */
let labelTimer = 0;
function showLabelSoon() {
  hideTip();
  const label = S.ui.labels ? hoverLabel() : undefined;
  if (!label) return;
  labelTimer = window.setTimeout(() => {
    if (!label.el.isConnected || tallyPlaying || touchDrag?.ghost) return;
    tipRoot.textContent = label.text;
    placeTip(label.el, 'show label');
  }, 450);
}

function hideTip() {
  clearTimeout(labelTimer);
  tipRoot.className = '';
}

// Phones fire a compatibility "mouseover" after every tap; hover tooltips are only for a real mouse
// (touch players press and hold instead, below).
let lastPointer = 'mouse';
// After Esc / B closes a description, a mouse resting on the item must not bring a hover tip straight back (the redraw makes the
// browser report a fresh hover); the tip waits until the pointer moves again.
let tipQuiet = false;
document.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; tipQuiet = false; }, { capture: true });
document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { lastPointer = 'mouse'; tipQuiet = false; } }, { capture: true });
document.addEventListener('mouseover', (e) => {
  liftTitles(e.target as Element); // (for a touch as well: its bubble is no more wanted than a mouse's)
  if (lastPointer !== 'mouse' || tipQuiet) return;
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tip]');
  if (el) showTip(el);
  else showLabelSoon();
});
// The pointer left the window, or pressed something: a label has done its job.
document.documentElement.addEventListener('mouseleave', () => { restoreTitles(); if (tipRoot.classList.contains('label')) hideTip(); else clearTimeout(labelTimer); });
document.addEventListener('pointerdown', () => { if (tipRoot.classList.contains('label')) hideTip(); else clearTimeout(labelTimer); }, { capture: true });

// Placement preview: with a tile picked, hovering an empty cell shows what the Loom would score.
let previewCell = -1;
function setProjection(cell: number, tileId?: number) {
  const r = S.run;
  const wrap = $('#cmWrap');
  if (!r || !wrap || S.ui.animating || r.phase !== 'play' || !S.ui.preview) return;
  document.querySelectorAll('.cell-proj').forEach((e) => e.remove());
  document.querySelectorAll('.cell.landing').forEach((e) => e.classList.remove('landing'));
  const id = tileId ?? S.ui.selected[S.ui.selected.length - 1];
  const idx = r.hand.findIndex((t) => t.id === id);
  const tile = r.hand[idx];
  const picked = cell;
  // The Funhouse: the Loom is shown turned round, so the logical cell is the opposite one. The Hawker: the tile lands in the
  // next cell in reading order, wherever it is held.
  if (cell >= 0) cell = landingCell(r, cell);
  if (cell < 0 || !tile || !canPlace(r, idx, picked)) {
    previewCell = -1;
    wrap.outerHTML = projectionHtml(r);
    const gain = $('#ledgerGain');
    if (gain) gain.outerHTML = scaleGainHtml(r);
    return;
  }
  previewCell = picked;
  const land = $(`[data-lcell="${cell}"]`); // where the tile would land (the Funhouse shows it under the pointer)
  const mark = (text: string, cls = '') => {
    const tag = document.createElement('span');
    tag.className = `cell-proj ${cls}`;
    tag.textContent = text;
    land?.appendChild(tag);
    if (activeBoss(r)?.inOrder && cell !== picked) land?.classList.add('landing');
  };
  // A tile whose suit is hidden: any figure for it here would tell its suit, or what is on it. The panel keeps to the Loom as it is.
  if (suitHidden(r, tile)) {
    wrap.outerHTML = projectionHtml(r);
    const now = $('#ledgerGain');
    if (now) now.outerHTML = scaleGainHtml(r);
    mark('?');
    return;
  }
  const before = projectTally(r).total;
  const res = projectPlacement(r, idx, picked)!;
  wrap.outerHTML = projectionHtml(r, res, true);
  const onScale = $('#ledgerGain');
  if (onScale) onScale.outerHTML = scaleGainHtml(r, res, true);
  const gain = res.total - before;
  // (a loss is said too: an Iron tile leaving the hand can cost more than its line brings)
  mark(gain < 0 ? `−${fmt(-gain)}` : `+${fmt(gain)}`, gain > 0 ? 'up' : '');
}
document.addEventListener('mouseover', (e) => {
  if (!S.run || S.run.phase !== 'play' || S.ui.selected.length === 0) return;
  const c = (e.target as HTMLElement).closest<HTMLElement>('.cell');
  const r = S.run;
  const idx = r.hand.findIndex((t) => t.id === S.ui.selected[S.ui.selected.length - 1]);
  const cell = c && canPlace(r, idx, Number(c.dataset.i)) ? Number(c.dataset.i) : -1;
  if (cell !== previewCell) setProjection(cell);
});

// "Tap first" inspecting (Settings > Accessibility): the first tap on a tile only shows its details; a second tap on the
// same tile does what a tap normally does. Nothing has to be held. Tapping anywhere else just closes the details.
let inspected = '';
document.addEventListener('click', (e) => {
  if (S.ui.inspect !== 'tap') return;
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tip^="tile:"]');
  if (el && racksWait(el)) return; // packed Spirit slots open first
  if (!el) { inspected = ''; hideTip(); return; }
  const key = el.dataset.tip!;
  if (inspected === key) { inspected = ''; hideTip(); return; }
  inspected = key;
  showTip(el);
  e.stopPropagation();
  e.preventDefault();
}, { capture: true });

// Descriptions show only while an item is held: pressed and held with a finger (below) or with the controller's A button
// (gamepad.ts sends padhold / padholdend), and they go away on release. A mouse still shows them on hover. A hold keeps
// its description across a redraw (the screen is rebuilt on every change), so a re-render mid-hold does not drop it.
let holdTip = '';
function showHeld(): void {
  const el = holdTip ? document.querySelector<HTMLElement>(`[data-tip="${holdTip}"]`) : null;
  if (el) showTip(el); else holdTip = '';
}
function endHold(): void {
  if (!holdTip) return;
  holdTip = '';
  hideTip();
}
document.addEventListener('padhold', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tip]');
  if (!el) return;
  holdTip = el.dataset.tip!;
  showTip(el);
});
document.addEventListener('padholdend', endHold);
// Touch: press and hold a tile (or anything with a tooltip) to read it. The tap that ends a hold is swallowed.
let holdTimer = 0;
let held = false;
let holdAt = { x: 0, y: 0 };
document.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' || S.ui.inspect === 'tap') return;
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tip]');
  held = false;
  clearTimeout(holdTimer);
  endHold();
  if (!el || el.closest('.ware-slot') || racksWait(el)) { hideTip(); return; } // (a hold on packed racks opens them, as a tap does)
  holdAt = { x: e.clientX, y: e.clientY };
  // A deliberate hold, not a slow tap: a finger on a handheld rests on a tile for a moment before it lifts.
  holdTimer = window.setTimeout(() => { held = true; holdTip = el.dataset.tip!; showTip(el); navigator.vibrate?.(10); }, 650);
});
// Letting go ends the hold, and the description with it.
for (const ev of ['pointerup', 'pointercancel'] as const) document.addEventListener(ev, (e) => { if ((e as PointerEvent).pointerType !== 'mouse') endHold(); });
for (const ev of ['pointerup', 'pointercancel', 'pointermove'] as const) {
  document.addEventListener(ev, (e) => {
    // (touch pointermoves report no movementX/Y, so measure from where the finger went down; a resting finger jitters)
    if (ev === 'pointermove' && Math.hypot((e as PointerEvent).clientX - holdAt.x, (e as PointerEvent).clientY - holdAt.y) < 14) return;
    clearTimeout(holdTimer);
  });
}
document.addEventListener('click', (e) => {
  if (!held) return;
  held = false;
  e.stopPropagation();
  e.preventDefault();
}, { capture: true });
document.addEventListener('contextmenu', (e) => { if ((e.target as HTMLElement).closest('[data-tip]')) e.preventDefault(); });

// ---------------------------------------------------------------- run actions

function resetFortuneUi() {
  S.ui.fortune = -1;
  S.ui.packSel = [];
}

/** Show what a Fortune did (fortune-fx.ts). The run has already changed and is saved here; only the picture waits. */
function showCast(r: RunState, cast: Cast, name: string, drawn: () => void = () => {}) {
  syncRun(r);
  const draw = () => { render(); drawn(); };
  const said = cast.play(draw);
  if (said) { toast(`<b>${name}</b> ${said}`, 'ability', 4000); draw(); } // Motion is Off: nothing plays, the result is just said
}

function doUseFortune(idx: number) {
  const r = S.run;
  if (!r || S.ui.animating) return;
  const id = r.fortunes[idx];
  const sel = r.phase === 'play' ? S.ui.selected : S.ui.packSel;
  const def = FORTUNE_BY_ID[id];
  const kept = captureHand();
  const cast = captureFortune(r, id, sel, true, $(`[data-act="fortune"][data-i="${idx}"] .fg`));
  const inHand = r.phase === 'play';
  if (useFortune(r, idx, sel) === false) { sfx.error(); render(); return; }
  if (inHand) S.ui.selected = [];
  resetFortuneUi();
  tutEvent('fortune');
  showCast(r, cast, def.name, () => { if (inHand && def.id === 'ash') playDraw(kept, 0); });
}

function startRun(seed?: string, daily?: string, challenge?: string, weekly?: string) {
  let text = (seed ?? S.ui.seedInput).trim().toUpperCase() || randomSeedText();
  // Tomorrow's Daily Moon is not to be practised ahead of time, nor today's played outside the Daily (where it would not count).
  if (!daily && !weekly && isUpcomingWeeklySeed(text, weekKey())) {
    sfx.error();
    toast('<b>That is an Endless Week seed.</b> Play it from Endless Week on the main menu.', 'hint', 5000);
    return;
  }
  if (!daily && isUpcomingDailySeed(text, dailyKey())) {
    sfx.error();
    toast('<b>That is a Daily Moon seed.</b> Play it from Daily Moon on the main menu.', 'hint', 5000);
    return;
  }
  // A share code (seed plus Satchel, Debt, Challenge and collection; see game/share.ts) plays the sharer's run, as far as
  // this player's own unlocks allow: nothing locked is ever opened by a code.
  const fit = !daily && !weekly && !challenge ? shareFor(S.profile, text) : null;
  let locked = lockedContent(S.profile);
  if (fit) {
    text = fit.share.seed;
    locked = fit.locked;
    if (fit.setupOk) {
      S.ui.setup = { satchelId: fit.share.satchelId, debt: fit.share.debt };
      challenge = fit.share.challenge;
    }
  }
  resetWager();
  S.ui.seedInput = '';
  clearRun();
  if (!isUnlocked(S.profile, 'satchel', S.ui.setup.satchelId)) S.ui.setup.satchelId = 'plain';
  // The Endless Week deals like the Daily: Plain Satchel, Debt 1 and the starting collection, the same for everyone.
  S.run = daily
    ? newRun({ seedText: dailySeed(daily), satchelId: 'plain', debt: 1, locked: dailyLocked(), daily })
    : weekly ? newRun({ seedText: weeklySeed(weekly), satchelId: 'plain', debt: 1, locked: dailyLocked(), weekly })
    : newRun({ seedText: text, satchelId: S.ui.setup.satchelId, debt: S.ui.setup.debt, locked, challenge });
  const target = !daily && !weekly && !challenge ? practiceTarget(text) : null;
  if (target) { beginPractice(S.run, target); toast(`<b>Practice</b> ${BOSS_BY_ID[target].name}. Nothing from this run is recorded.`, 'hint', 6000); }
  S.tut = null;
  S.unlockedNow = [];
  S.ui.selected = [];
  S.ui.lastTotal = null;
  S.ui.scored = null;
  S.ui.modal = null;
  resetFortuneUi();
  S.screen = 'game';
  window.scrollTo(0, 0);
  sfx.place();
  render();
}

/** A tile the open Fortune cannot change shakes its head and says why, instead of being picked. */
function refuseTile(sel: string, why: string) {
  const el = $(sel);
  sfx.error();
  callout(el, why, 'refuse');
  if (motion() === 'full') el?.animate([0, -7, 7, -5, 5, -2, 0].map((x) => ({ translate: `${x}px 0` })), { duration: 380 });
}

function selectTile(id: number) {
  const r = S.run;
  if (!r || S.ui.animating || r.phase !== 'play') return;
  const i = S.ui.selected.indexOf(id);
  const no = i < 0 && fortuneRefuses(r, id);
  if (no) { refuseTile(`[data-hand-tile="${id}"]`, no); return; }
  if (i >= 0) S.ui.selected.splice(i, 1);
  else S.ui.selected.push(id);
  sfx.select();
  render();
}

function placeAt(cell: number, tileId?: number) {
  const r = S.run;
  if (!r || S.ui.animating || r.phase !== 'play') return;
  const id = tileId ?? S.ui.selected[S.ui.selected.length - 1];
  if (id === undefined) { flashHint(); return; }
  const handIdx = r.hand.findIndex((t) => t.id === id);
  const before = r.grid.map((t) => (t ? { id: t.id, suit: t.suit, enh: t.enh, seal: t.seal } : null));
  const waiting = wagerNow(r)?.state === 'waiting';
  const at = landingCell(r, cell); // (before placing: in reading order it moves on to the next cell once the tile is down)
  if (!place(r, handIdx, cell)) {
    sfx.error();
    return;
  }
  if (waiting && wagerOnOffer(r)) wagerOffered(r, render); // Call Your Shot: Glim's box comes up as this tile lands
  cell = at;
  S.ui.selected = S.ui.selected.filter((s) => s !== id && r.hand.some((t) => t.id === s));
  tutEvent('place');
  if (r.grid[cell]?.spirit) sfx.gold(); else sfx.place();
  render();
  $(`[data-lcell="${cell}"] .tile`)?.classList.add('drop');
  let k = 0;
  r.grid.forEach((t, i) => {
    const b = before[i];
    if (!t || !b || b.id !== t.id || i === cell) return;
    const kind = t.suit !== b.suit ? t.suit : t.enh !== b.enh ? t.enh : t.seal !== b.seal ? (t.seal as string) : '';
    if (kind) transformFx($(`[data-lcell="${cell}"]`), $(`[data-lcell="${i}"]`), kind, 220 + k++ * 220);
  });
  if (gridFull(r)) setTimeout(() => void doTally(), 260);
}

function flashHint() {
  const h = $('.hand');
  h?.classList.remove('nudge');
  void (h as HTMLElement | null)?.offsetWidth;
  h?.classList.add('nudge');
}

function doBurn() {
  const r = S.run;
  if (!r || S.ui.animating) return;
  const idxs = S.ui.selected.map((id) => r.hand.findIndex((t) => t.id === id)).filter((i) => i >= 0);
  const sweepers = r.grid.map((t) => (t?.spirit ? t.spirit.n : -1));
  const goldBefore = r.gold;
  const ghosts = captureBurn(idxs.map((i) => r.hand[i].id)); // copies to burn away once the hand is redrawn
  const kept = captureHand();
  noteSources(kept); // (a Jade Seal's Fortune flies out of the tile that burned)
  const riding = wagerNow(r)?.state === 'taken';
  if (!burn(r, idxs)) { sfx.error(); return; }
  if (riding && wagerNow(r)?.state === 'lost') wagerSettled(r, 'lost'); // Cold Hands: the slip is stamped, the tithe ticks up
  S.ui.selected = [];
  tutEvent('burn');
  sfx.burn();
  S.ui.justSpent = 'b';
  render();
  playBurn(ghosts);
  playDraw(kept, burnTime(ghosts.length));
  r.grid.forEach((t, i) => { if (t?.spirit && sweepers[i] >= 0 && t.spirit.n > sweepers[i]) growFx($(`[data-lcell="${i}"]`), t.spirit.n - sweepers[i], 1); });
  if (goldBefore > r.gold) tollFx($('#gold'), $('.boss .bg') ?? $('.hour-card'), goldBefore - r.gold);
}

// ---------------------------------------------------------------- scoring animation

function popup(el: Element | null, text: string, tone: string) {
  if (!el) return;
  const r = rectOf(el);
  const p = document.createElement('div');
  p.className = `pop tone-${tone}`;
  p.textContent = text;
  p.style.left = `${r.left + r.width / 2 + (Math.random() * 24 - 12)}px`;
  // Elements near the top edge (the trinket rack) get their popup below instead.
  p.style.top = `${r.top < 110 ? r.bottom + 64 : r.top + r.height * 0.3}px`;
  addFx(p);
  setTimeout(() => p.remove(), 1100);
}

function bump(el: Element | null, cls = 'bump') {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

/** Per-Tally animation state: which spirits have announced themselves, the big plates, and the running score. */
const tallyFx = { called: new Set<number>(), plates: null as ReturnType<typeof startCount>, running: 0, specials: 0 };

function spiritAt(ev: ScoreEvent) {
  const r = S.run!;
  const t = ev.cell !== undefined ? r.grid[ev.cell] : ev.handTileId !== undefined ? r.hand.find((h) => h.id === ev.handTileId) : null;
  return t?.spirit ? t : null;
}

/**
 * Signature animations for the things that are not a plain tile scoring: Spirit Tiles, Trinkets, editions,
 * seals and repeats. The first two special beats of a Tally play in full, then they compress, and a
 * very long Tally falls back to the plain pop so it never drags (q below).
 */
function specialFx(ev: ScoreEvent, target: Element | null, chipsEl: Element | null, multEl: Element | null, sp: ReturnType<typeof spiritAt>) {
  const spiritBeat = !!sp && ev.tone !== 'info';
  const edition = ev.fx?.startsWith('ed-') ? ev.fx.slice(3) : '';
  const seal = ev.fx?.startsWith('seal-') ? ev.fx.slice(5) : '';
  const money = ev.tone === 'gold' && ev.cell !== undefined && !seal && !spiritBeat;
  const wild = !!ev.wildAs && spiritBeat;
  const grow = ev.fx === 'grow';
  const lucky = ev.fx === 'lucky', iron = ev.fx === 'iron';
  const special = spiritBeat || wild || grow || !!edition || !!seal || money || !!ev.again || lucky || iron;
  if (!special) return;
  const n = tallyFx.specials++;
  const q = n < 2 ? 1 : n < 12 ? 0.6 : 0;
  if (q <= 0) return;
  if (spiritBeat) spiritFx(target, SPIRIT_BY_ID[sp!.spirit!.id].rarity, q, chipsEl);
  if (wild) wildFx(target, ev.wildAs!, q);
  if (grow) growFx(target, ev.gain ?? 0, q);
  if (edition) editionFx(target, edition, q, multEl, chipsEl);
  if (seal) sealFx(target, seal, q);
  if (money) goldSwipeFx(target, q);
  if (lucky) luckyFx(target, q);
  if (iron) { if (target?.matches('.hand')) ironHandFx(target); else ironFx(target, q); }
  if (ev.again) ghostFx(target?.querySelector('.tile') ?? target);
}

/** The secret-pattern reveal: one line every LOOM_STEP_MS, then the name. */
const LOOM_STEP_MS = 150;
const LOOM_REVEAL_MS = 8 * LOOM_STEP_MS + 500;

function playEvent(ev: ScoreEvent, i: number) {
  // The big plates at the Loom are what the eye follows and what every effect aims at; the panel's keep step.
  const { chips: chipsEl, mult: multEl } = tallyFx.plates ?? { chips: $('#chips'), mult: $('#mult') };
  // What this beat adds, weighed against the round's debt (impact.ts).
  const was = tallyFx.running, now = ev.chips * ev.mult;
  const how = impactOf(now - was, S.run!.target);
  if (ev.tone !== 'info') tallyFx.running = now;
  if (ev.tone === 'pattern' && ev.loom) {
    // A secret Loom pattern: the eight lines trace in gold one after another, each tagged at its end (a Lo Shu's
    // lines all add to 15), then the whole Loom lights and the name lands. doTally waits LOOM_REVEAL_MS for it.
    document.querySelectorAll('.lit').forEach((e) => e.classList.remove('lit'));
    const lp = LOOM_PATTERN_BY_ID[ev.loom];
    const step = LOOM_STEP_MS / speed();
    const read = new Map(previewLines(S.run!).map((p) => [p.line.id, p.pattern]));
    Object.keys(LINE_CELLS).forEach((id, k) => {
      setTimeout(() => {
        traceLine(id, 260 / speed());
        for (const c of LINE_CELLS[id]) $(`[data-lcell="${c}"]`)?.classList.add('lit');
        const p = read.get(id);
        const tagText = ev.loom === 'loshu' ? '15' : p ? PATTERNS[p].name : '';
        if (tagText) popup($(`[data-lcell="${LINE_CELLS[id][2]}"]`), tagText, 'gold');
        sfx.line(k + 4);
      }, k * step);
    });
    setTimeout(() => {
      document.querySelectorAll('[data-lcell]').forEach((e) => e.classList.add('lit'));
      flashTiles([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      countName(lp.name);
      coinBurst($('.loom'), 18);
      sfx.paid();
    }, 8 * step + 120 / speed());
  } else if (ev.tone === 'pattern' && ev.lineId) {
    document.querySelectorAll('.lit').forEach((e) => e.classList.remove('lit'));
    $(`[data-line="${ev.lineId}"]`)?.classList.add('lit');
    for (const c of LINE_CELLS[ev.lineId]) $(`[data-lcell="${c}"]`)?.classList.add('lit');
    if (ev.pattern) countName(PATTERNS[ev.pattern].name);
    bump($('[data-act="patterns"]'), 'flash');
    traceLine(ev.lineId, 320 / speed());
    flashTiles(LINE_CELLS[ev.lineId]);
    hopLine(LINE_CELLS[ev.lineId], Math.max(240, Math.min(700, (320 / speed()) * 1.8)));
    sfx.line(i % 12);
  } else {
    // An Iron tile the player cannot see is Iron: the whole hand answers for it, so the count is honest and no tile is
    // pointed at. (A held Spirit is named even then, so it still answers for itself.)
    const held = ev.handTileId !== undefined ? S.run!.hand.find((t) => t.id === ev.handTileId) : undefined;
    const veiled = !!held && ev.fx === 'iron' && suitHidden(S.run!, held);
    const target = veiled ? $('.hand')
      : ev.trinketUid !== undefined ? $(`[data-trinket="${ev.trinketUid}"]`)
      : ev.handTileId !== undefined ? $(`[data-hand-tile="${ev.handTileId}"]`)
      : ev.cell !== undefined ? $(`[data-lcell="${ev.cell}"]`) : $('.ct-x');
    // A trinket's effect is written on its card beside the Loom (the rack is dimmed); everything else pops where it happens.
    const inst = ev.trinketUid !== undefined ? S.run!.trinkets.find((t) => t.uid === ev.trinketUid) : undefined;
    if (inst) {
      const d = TRINKET_BY_ID[inst.id];
      countTrinket(inst.uid, artImg('trinket', d.id) || g(d.glyph), d.name, ev.tone === 'chips' ? `${ev.text} Chips` : ev.text, ev.tone);
    } else popup(target, veiled ? `Your hand ${ev.text}` : ev.text, ev.tone);
    // A spirit's first action this Tally gets a name tag and a bell.
    const sp = veiled ? null : spiritAt(ev);
    if (sp && !tallyFx.called.has(sp.id) && ev.tone !== 'info') {
      tallyFx.called.add(sp.id);
      callout(target, SPIRIT_BY_ID[sp.spirit!.id].name, `rar-${SPIRIT_BY_ID[sp.spirit!.id].rarity}`);
      sfx.spirit();
    }
    if (ev.text === 'Shattered!') { sfx.shatter(); glassFx(target); }
    specialFx(ev, target, chipsEl, multEl, sp);
    if (ev.tone === 'xmult') {
      // Hit-stop, for a blow: the source flashes white and the screen holds for a moment, then the hit lands.
      const big = /×([2-9]|1\d)/.test(ev.text), stop = how === 'blow';
      if (stop) { hitStop(inst ? $('.ct-trinket .art-img') : (veiled ? null : target?.querySelector('.tile')) ?? target); sfx.hitstop(); }
      setTimeout(() => sfx.xmult(big), stop ? 90 : 0);
    }
    if (ev.trinketUid !== undefined) bump(target, 'jiggle');
    else if (veiled) document.querySelectorAll('.hand [data-hand-tile]').forEach((t) => bump(t, 'ping')); // (lit out of the dimmed hand together)
    else if (ev.handTileId !== undefined) bump(target, 'ping');
    else if (ev.cell !== undefined) bump(target?.querySelector('.tile') ?? null, 'ping');
    if (ev.tone === 'chips') sfx.chips(i % 15);
    else if (ev.tone === 'mult') sfx.mult(i % 15);
    else if (ev.tone === 'xmult') { /* sounds with the hit-stop above */ }
    else if (ev.tone === 'gold') sfx.gold();
    else sfx.info();
  }
  const chips = fmt(ev.chips), mult = fmt(ev.mult);
  countTo(chips, mult);
  for (const [el, text] of [[$('#chips'), chips], [$('#mult'), mult]] as const) if (el) el.textContent = text;
  // The hit lands on the plate that changed; a pattern moves both, and Mult carries its weight. A blow's hit-stop goes first.
  const land = () => {
    if (ev.tone === 'chips') hit(chipsEl, how, true);
    else if (ev.tone === 'pattern') { hop(chipsEl, 1.06); hit(multEl, how); }
    else if (ev.tone === 'mult' || ev.tone === 'xmult') hit(multEl, how);
    if (how === 'blow') sfx.fire(1);
  };
  if (ev.tone === 'xmult' && how === 'blow') setTimeout(land, 90); else land();
  // The debt scale takes the running Tally as it builds: its beam levels and gold piles up in the left pan. The points
  // beside it wait for the total to fly over and land on them (landTotal, in doTally).
  const run = S.run;
  if (run && ev.tone !== 'info') {
    scaleSet((run.score + now) / Math.max(1, run.target));
  }
}

/** The Moon speaks in the Reckoning: the line is kept on the run so the screen can be rebuilt without it changing. */
function moonSay(r: RunState, key: ReckKey): void {
  if (!r.reckoning) return;
  const lost = S.profile.reckoningLosses ?? 0;
  r.moonSays = reckLine(reckKey(key, { beaten: S.profile.reckoningWon, lost }), { sat: SATCHEL_BY_ID[r.satchelId]?.name, n: S.profile.wins, short: fmt(Math.max(0, r.target - r.score)), lost });
}

/** What the characters may know of the player now: the profile, and where this run stands (see ui/dialogue-gates.ts). */
const runGate = (r: RunState): GateCtx => ({ ...gateCtxFromProfile(S.profile), night: r.night, hour: r.hour, reckoning: !!r.reckoning });

/** Wilbur speaks in the Night Market. The line is kept in S.ui so the market can be rebuilt without it changing. */
function merchantSay(key: PoolId, keep: { bought?: number } = {}): void {
  const r = S.run;
  if (!r || r.reckoning) return;
  const { say, mood } = pickMerchantLine(key, { night: r.night, gold: r.gold, gate: runGate(r) });
  const was = S.ui.merchant;
  S.ui.merchant = { say, mood, bought: keep.bought ?? was?.bought ?? 0, queue: [], once: was?.once ?? [], mine: was?.mine ?? [], chats: was?.chats };
}

// When he talks (docs/design/wilbur-rules.html): one line when you arrive, kept for the whole market. A new line has
// to be earned (a big purchase, the first sale, the first dear reroll, a skipped pack, a poke, Glim's Toss closing, or
// one of the rare moments); everything else only makes him pull a face for a moment.

/** True the first time `what` happens in this market. */
function wilburOnce(what: string): boolean {
  const m = S.ui.merchant;
  if (!m) return false;
  const once = (m.once ??= []);
  if (once.includes(what)) return false;
  once.push(what);
  return true;
}

let faceTimer = 0;
/** He pulls a face for a moment and goes back to the face of his line; the words stay. */
function wilburFace(mood: 'open' | 'glad' | 'wry' | 'sour'): void {
  const m = S.ui.merchant;
  if (!m) return;
  m.flash = mood;
  clearTimeout(faceTimer);
  faceTimer = window.setTimeout(() => {
    if (S.ui.merchant !== m || !m.flash) return;
    m.flash = undefined;
    if (document.querySelector('.merchant-bubble')) patchMerchantBubble();
  }, 1500);
}

/** He walks into view: the next beat of his story if one is due (the rest of it comes as the portrait is poked), otherwise a greeting. */
function wilburArrives(r: RunState): void {
  const w = S.profile.wilbur;
  let gag: ReturnType<typeof pickGag> = null;
  w.visits++;
  const beat = dueBeat({ visits: w.visits, spent: w.spent, wins: S.profile.wins, reckoningWon: S.profile.reckoningWon, told: w.told, since: w.visits - w.lastBeat });
  if (beat) {
    w.told++; w.lastBeat = w.visits;
    const [first, ...rest] = beat.lines;
    S.ui.merchant = { say: first.say, mood: first.mood, bought: 0, queue: rest };
  } else if (r.hour !== 2 && (gag = pickGag({ seed: r.seedText, night: r.night, told: r.wilburGags ??= {} }))) {
    // A running gag for this run, a stage further on than the last time he told it.
    (r.wilburGags ??= {})[gag.id] = r.night;
    S.ui.merchant = { say: gag.stage.say, mood: gag.stage.mood, bought: 0, queue: gag.stage.then ? [gag.stage.then] : [] };
  } else {
    const last = S.profile.history[0];
    // The round just played (the market opens with the next round's hour): a wager of Glim's in it that was settled.
    const c = r.wager?.cur;
    const wager = c && c.night === r.night && c.hour === r.hour - 1 && (c.state === 'won' || c.state === 'lost') ? c.state : undefined;
    const key = greetKey({ night: r.night, hour: r.hour, gold: r.gold, visits: w.visits, bossId: r.bossId, satchelId: r.satchelId, daily: !!r.daily, lastRun: last ? (last.won ? 'won' : 'lost') : undefined, wager, evo: halfHeld(r) });
    // A greeting about the Collector uses up his line about the Collector (otherwise it comes when a ware is opened).
    if (key === 'greetBoss' || key.startsWith('boss:')) S.ui.merchant = { say: '', mood: 'open', bought: 0, queue: [], once: ['collector'] };
    merchantSay(key, { bought: 0 });
  }
  saveProfile(S.profile);
}

/** Poking his portrait: the next line of the story he is in the middle of, or else something off the cuff. */
/** Swap in his new line without redrawing the market, so nothing else on the screen restarts its animations. */
function patchMerchantBubble(): void {
  const old = document.querySelector('.merchant-bubble');
  if (!old || !S.ui.merchant) { render(); return; }
  const t = document.createElement('template');
  t.innerHTML = merchantBubble();
  const bubble = t.content.firstElementChild!;
  // The screen is now drawn with the new bubble; note that, or the next render would take the bubble for a change
  // still to make and redraw the whole page, replacing an open window (a pack mid-reveal) instead of updating it.
  if (lastBubble && lastBase.includes(lastBubble)) {
    const now = bubble.outerHTML;
    lastBase = lastBase.replace(lastBubble, () => now);
    lastBubble = now;
  }
  old.replaceWith(bubble);
  hideTip();
  liftHovered();
  padAfterRender();
}
function wilburChats(): void {
  const m = S.ui.merchant;
  if (m) m.flash = undefined;
  const next = m?.queue.shift();
  if (m && next) { m.say = next.say; m.mood = next.mood; return; }
  // Plain chat: three lines a market, then one to say he has a shop to run, then only a look.
  const chats = m?.chats ?? 0;
  if (chats >= 4) { wilburFace('wry'); return; }
  merchantSay(chats < 3 ? chatKey(S.profile.wilbur.told) : 'chatDone');
  if (S.ui.merchant) S.ui.merchant.chats = chats + 1;
}

/** Glim's Toss has just closed: a word about it, unless he is partway through a story or a gag (then only a face). */
function wilburOnToss(key: 'tossHeads' | 'tossTails' | 'tossPass'): void {
  const m = S.ui.merchant;
  if (!m) return;
  if (m.queue.length) { wilburFace(key === 'tossTails' ? 'sour' : 'glad'); return; }
  merchantSay(key);
}

/** A sale: a line for the first one in a market, a wry face after that. */
function wilburSold(): void {
  if (wilburOnce('sell')) merchantSay('sell'); else wilburFace('wry');
}

/** A legendary Spirit Tile is for sale on the shelf right now (only Spirits come in legendary). */
function shelfHasLegend(r: RunState): boolean {
  return r.shop.some((s) => !s.sold && s.kind === 'spirit' && SPIRIT_BY_ID[s.tile!.spirit!.id]?.rarity === 'legendary');
}

/** A reroll: a sour line if a legendary went back in the crater or the price has just got dear, else a wry face. */
function wilburRerolled(r: RunState, lostLegend: boolean): void {
  if (lostLegend) merchantSay('lostLegend');
  else if (r.rerollCost >= 4 && wilburOnce('dear')) merchantSay('rerollDear');
  else wilburFace('wry');
}

let leaving = false;

/** Gold he has taken from you this market counts toward his story. */
function wilburPaid(gold: number): void {
  if (gold <= 0) return;
  S.profile.wilbur.spent += gold;
  saveProfile(S.profile);
}

// ---------------------------------------------------------------- Glim's lines (ui/glim-talk.ts)
// The same rules as Wilbur's: one line per moment, kept for it; pokes bring the rest of a story beat, then three plain
// chats a Night, then one to say he is busy, then only a look. His story is counted in offers (profile.glim).

const glimRound = (r: RunState) => `${r.seedText}|${r.night}|${r.hour}|${r.reckoning ? 1 : 0}`;
const glimNight = (r: RunState) => `${r.seedText}|${r.night}`;
const glimCtx = (r: RunState) => ({ night: r.night, gold: r.gold, tithe: titheFor(r, r.night), beaten: S.profile.glim.won, gate: runGate(r) });

/** On each render: a line for any moment of his that has just begun (an offer, his card, the Toss). */
function glimTalks(r: RunState): void {
  const g = S.ui.glim;
  if (wagerOnOffer(r) && g.offer?.key !== glimRound(r)) glimOffers(r);
  const w = r.phase === 'reward' ? r.reward?.wager : undefined;
  if (w && (w.state === 'won' || w.state === 'lost') && wagerCardShowing(r) && g.card?.key !== glimRound(r)) {
    const { say, mood } = pickGlimLine(resultKey(w.state, w.id), glimCtx(r));
    g.card = { key: glimRound(r), say, mood };
    S.profile.glim[w.state === 'won' ? 'won' : 'lost']++;
    g.last = { seed: r.seedText, state: w.state };
    saveProfile(S.profile);
  }
  if (tossShowing(r) && g.toss?.key !== glimNight(r)) g.toss = { key: glimNight(r), offer: pickGlimLine('tossOffer', glimCtx(r)).say };
}

/** A wager is offered: the rest of a story beat if one is under way, the next beat if one is due, else an opener. */
function glimOffers(r: RunState): void {
  const g = S.ui.glim, p = S.profile.glim;
  const key = glimRound(r);
  p.seen++;
  const queued = g.queue.shift();
  const due = queued ? null : dueGlimBeat({ seen: p.seen, taken: p.taken, beaten: p.won, flips: p.flips, wins: S.profile.wins, reckoningWon: S.profile.reckoningWon, told: p.told, since: p.seen - p.lastBeat });
  if (queued) g.offer = { key, ...queued };
  else if (due) {
    p.told = due.told; p.lastBeat = p.seen;
    const fill = (l: { mood: 'open' | 'glad' | 'wry' | 'sour'; say: string }) => ({ mood: l.mood, say: fillGlim(l.say, glimCtx(r)) });
    const [first, ...rest] = due.beat.lines.map(fill);
    g.offer = { key, ...first };
    g.queue = rest;
  } else {
    const c = wagerNow(r)!;
    const last = S.profile.history[0];
    const pool = pitchKey({
      kind: c.id, night: r.night, hour: r.hour, gold: r.gold,
      // Glim posts from Night 2's first round: that one is his first offer of the run.
      first: r.night === 2 && r.hour === 0,
      lastRun: last ? (last.won ? 'won' : 'lost') : undefined,
      last: g.last?.seed === r.seedText ? g.last.state : undefined,
    });
    g.offer = { key, ...pickGlimLine(pool, glimCtx(r)) };
  }
  saveProfile(S.profile);
}

let glimFaceTimer = 0;
/** Poking his portrait on an offer: the next story line, else plain chat (three a Night), else only a look. */
function glimChats(): void {
  const r = S.run, o = S.ui.glim.offer;
  if (!r || !o) return;
  o.flash = undefined;
  const next = S.ui.glim.queue.shift();
  if (next) { Object.assign(o, next); return; }
  const c = S.ui.glim.chats;
  if (c.key !== glimNight(r)) { c.key = glimNight(r); c.n = 0; }
  const pool = chatPool(c.n);
  if (!pool) {
    o.flash = 'wry';
    clearTimeout(glimFaceTimer);
    glimFaceTimer = window.setTimeout(() => { if (S.ui.glim.offer === o && o.flash) { o.flash = undefined; if (S.run && wagerOnOffer(S.run)) render(); } }, 1500);
    return;
  }
  c.n++;
  Object.assign(o, pickGlimLine(pool, glimCtx(r)));
}

/** The top bar's speed, sound and music buttons. While a Tally plays only the buttons are brought up to date: a full
 *  redraw would put the board back as the run's state has it, wiping the Tally's running Chips × Mult, lit lines and
 *  scale back to nothing mid-count. The Tally's own redraw at its end catches up the rest. */
function renderToggles(): void {
  const bar = $('.topbar .settings');
  if (!S.ui.animating || !bar) return render();
  const fresh = document.createElement('template');
  fresh.innerHTML = topbar(S.run, false);
  const next = fresh.content.querySelector('.settings');
  if (next) morphChildren(bar, next);
}

/** True from the start of a Tally to its end (S.ui.animating is also set by the ending scene). */
let tallyPlaying = false;
/** A click, tap, Space, Enter or the controller's A while a Tally plays hurries it to 4x. The press that starts a Tally
 *  never does: the listeners run before doTally sets `tallyPlaying`, and a held key's repeats are ignored. */
function hurryTally(): void {
  if (tallyPlaying && S.ui.animating && !S.ui.modal) pace.hurry = true;
}
// A press on the top bar (menu, speed, sound, rules) does that button's job and leaves the pace alone.
addEventListener('pointerdown', (e) => { if (!(e.target instanceof Element && e.target.closest('.settings'))) hurryTally(); }, true);
addEventListener('dttm:hurry', hurryTally);
addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) hurryTally(); }, true);

async function doTally() {
  const r = S.run;
  if (!r || S.ui.animating || r.phase !== 'play') return;
  if (!canTally(r)) return;
  S.ui.animating = true;
  tallyPlaying = true;
  pace.hurry = false;
  if (!r.tutorial && S.ui.speed < 3) hint('hurry', `${matchMedia('(hover: none)').matches ? 'Tap' : 'Click'} to speed up the count`, 'play');
  S.ui.selected = [];
  // The rest of the screen dims while the Tally plays (round.css). The backdrop dims too, but keeps moving.
  document.documentElement.classList.add('tallying');
  hideTip();
  render();
  tallyFx.plates = startCount();
  tallyRun = r; // from here a redraw (a menu opened, a setting changed) leaves the board to the Tally (see render)
  holdRects(); // nothing is redrawn until the Tally ends: measure the targets once
  raiseCount();
  prepareTallyFx();
  const ridden = !!activeBoss(r)?.ringTurn;
  const res: ScoreResult = scoreTally(r);
  // The Carousel: scoreTally has turned the ring; the tiles ride round on the page before anything scores.
  if (ridden) await carouselRide(speed());
  tallyFx.called.clear();
  tallyFx.specials = 0;
  // (riding Call Your Shot the Tally is measured against Glim's number; riding Over the Line, against what is left to his line)
  const ref = betTarget(r) ?? Math.max(1, r.target - r.score);
  tallyFx.running = 0;
  duckMusic(true);
  if (!res.events.length) {
    countNothing('Nothing woven…');
    sfx.error();
    await beatSleep(700);
  }
  // Pacing like Balatro: the first beats are slow enough to read, then each one comes a little
  // quicker, so long chains build up speed. After the tiles and lines, the end-of-Tally effects
  // (trinkets that act on the whole Loom) get a short pause and a readable floor of their own.
  let endStart = 0;
  res.events.forEach((ev, k) => { if (ev.cell !== undefined || ev.tone === 'pattern') endStart = k + 1; });
  // A trinket's card is words, not a number: it stays up long enough to read, longest the first time it fires.
  const read = new Set<number>();
  let i = 0;
  for (const ev of res.events) {
    if (i === endStart && i > 0) { countName(''); await beatSleep(450); }
    playEvent(ev, i);
    if (ev.loom) await sleep(LOOM_REVEAL_MS / speed());
    const special = ev.tone === 'xmult' || (i >= endStart && ev.trinketUid !== undefined);
    i++;
    // Opening beats are slow enough to follow tile by tile; each one after comes about 6% quicker, down to a floor.
    const base = ev.tone === 'pattern' ? 950 : special ? 800 : 700;
    const floor = ev.tone === 'pattern' ? 360 : special ? 420 : 170;
    const card = ev.trinketUid === undefined ? 0 : read.has(ev.trinketUid) ? READ.again : READ.trinket;
    if (ev.trinketUid !== undefined) read.add(ev.trinketUid);
    await beatSleep(Math.max(floor, card, base * Math.pow(0.94, i)));
    // Hit-stop: let big multipliers land.
    if (ev.tone === 'xmult') await beatSleep(160);
  }
  document.querySelectorAll('.lit').forEach((e) => e.classList.remove('lit'));
  const ratio = res.total / ref;
  // Chips and Mult collide, the total stands large over the Loom, then lands in the debt box as the new score.
  if (res.events.length) { await countTotal(res.total, 450 / speed()); }
  const landed = performance.now() + 450 / speed(); // when the reels have settled on the total
  sfx.total();
  await beatSleep(res.events.length ? READ.total : 350);
  const scoreEl = $<HTMLElement>('#score');
  await landTotal(scoreEl, () => { if (scoreEl) scoreEl.textContent = fmt(r.score + res.total); });
  if (S.ui.preview) {
    // With previews on, the panel's own readout of this Loom keeps the total: under the plates, or on the compact stage's scale.
    const gain = $('#ledgerGain'), under = $('#cmTotal');
    if (gain) { gain.textContent = `+${fmt(res.total)}`; gain.classList.toggle('nil', !res.total); }
    if (under) under.textContent = `= ${fmt(res.total)}`;
  }
  // Paying far more than the round needs (SCALE_BREAK, 1.6x, or more) overloads the scale: it trembles harder and harder, then breaks.
  // (Riding Over the Line, the round was paid by the Tally before: the scale stays paid, and breaks only if this one
  // takes it past 1.6x for the first time.)
  const already = r.score >= r.target;
  const over = r.score < r.target * SCALE_BREAK && r.score + res.total >= r.target * SCALE_BREAK;
  if (over) for (const amp of [0.25, 0.5, 0.75, 1]) { scaleStrain(amp); await beatSleep(300); }
  const paid = !already && r.score + res.total >= r.target;
  if (!already) scaleSet((r.score + res.total) / Math.max(1, r.target), paid && !over);
  if (over) { scaleStrain(1.5); await beatSleep(900); scaleBreak(); coinBurst($('.pscale') ?? scoreEl, 30); }
  if (paid) {
    paidHit($('.pscale') ?? scoreEl);
    paidStamp();
    coinBurst($('#score'), ratio >= 3 ? 24 : 14);
    sfx.paid();
  }
  const coinMs = res.gold ? coinsToPurse(scoreEl, $('#gold'), r.gold, res.gold) : 0;
  await Promise.all([beatSleep(paid ? 900 : 450), sleep(coinMs)]);
  duckMusic(false);
  tallyRun = null;
  releaseRects();
  document.documentElement.classList.remove('tallying');
  const owed = Math.max(1, r.target - r.score);
  const goldBefore = r.gold;
  const riding = wagerNow(r)?.state === 'taken';
  const waiting = wagerNow(r)?.state === 'waiting';
  applyTally(r, res);
  const bet = wagerNow(r)?.state;
  if (riding && (bet === 'won' || bet === 'lost')) wagerSettled(r, bet);
  // Over the Line, riding: Glim holds the paid round open and asks, keep going?
  const offered = (waiting || riding || wagerNow(r)?.id === 'lastCall') && wagerOnOffer(r); // (Last Call: the round was about to end the run)
  if (offered) wagerOffered(r, render);
  const tollPaid = goldBefore + res.gold - r.gold;
  const after = r as RunState;
  // The Collector's parting line is chosen now, while the round's last Tally and margin are known, and saved with the run.
  if (after.phase === 'reward' && r.hour === 2 && !after.reckoning) collectorSaysFor(r, r.bossId);
  if (after.reckoning) {
    if (after.phase === 'reward') moonSay(r, r.hour === 0 ? 'paid1' : r.hour === 1 ? 'paid2' : 'win');
    else if (after.phase === 'gameover') moonSay(r, 'lose');
    else moonSay(r, tallyKey({ ratio: res.total / owed, hour: r.hour, talliesLeft: r.talliesLeft }));
  }
  // The total stays up long enough to read. If the round is over (paid, or out of Tallies), the payout sheet or the
  // end of the run waits for it; a click or a key cuts the wait short. If the round goes on, you can play at once and
  // the total stays on show a while longer (at least 1.5s after the redraw), until you place a tile.
  const readUntil = landed + readMs(speed() / TALLY_BASE);
  // The round is over, but the panel is not redrawn until the end screen: spend the Tally's stick now, so a lost run
  // does not show its last Tally as still there.
  if (after.phase !== 'play') spendTallyPip(r.talliesLeft);
  if (after.phase !== 'play') await readPause(readUntil - performance.now());
  else keepScored(res.total, Math.max(readUntil, performance.now() + 1500));
  tutEvent('tally');
  // The run is over: the Loom acts it out before the end screen (the sound starts with it).
  const ending = (r.phase as RunState['phase']) === 'gameover' ? 'loss' : (r.phase as RunState['phase']) === 'victory' ? 'win' : null;
  if (ending) { if (ending === 'loss') sfx.lose(); else sfx.win(); await endingScene(ending); }
  S.ui.lastTotal = res.total;
  S.ui.justSpent = 't';
  S.ui.animating = false;
  tallyPlaying = false;
  pace.hurry = false;
  render();
  if (tollPaid > 0) tollFx($('#gold'), $('.boss .bg') ?? $('.hour-card'), tollPaid);
  const phase = r.phase as RunState['phase'];
  if (phase === 'reward') sfx.win();
  else if (phase === 'gameover' && !ending) sfx.lose();
  else if (phase === 'play' && !offered) sfx.dawn((r.talliesMax ?? r.talliesLeft) - r.talliesLeft - 1);
}

// ---------------------------------------------------------------- actions

/** Patch the Tallies row in place (a full redraw would wipe the Loom the ending scene still needs): hollow the sticks
 *  past `left`, hop the one just spent, and update the number. */
function spendTallyPip(left: number) {
  const row = document.querySelector('.counters .pip-row');
  const sticks = row ? [...row.querySelectorAll<SVGElement>('.pip-tally')] : [];
  sticks.forEach((s, i) => {
    const on = i < left;
    s.classList.toggle('on', on);
    s.classList.toggle('off', !on);
    s.classList.toggle('just', !on && i === left);
  });
  const em = row?.querySelector('em'); // past 8 sticks: one mark and ×n
  if (em) { em.textContent = `×${left}`; sticks[0]?.classList.toggle('on', left > 0); sticks[0]?.classList.toggle('off', left <= 0); }
  const n = document.querySelector('.counters .c-tally');
  if (n) n.textContent = String(left);
}

function refreshInbox() {
  if (!isPlaytestOwner()) return;
  S.ui.inbox = 'loading';
  render();
  loadDiagSummary().then((d) => { S.ui.diag = d; }, () => { S.ui.diag = null; });
  loadInbox().then((box) => { S.ui.inbox = box ?? 'error'; }, () => { S.ui.inbox = 'error'; }).finally(() => { if (S.screen === 'records') render(); });
}

/** Load the shared Daily Moon board for a day (leaderboard.ts: the hosted page's own store, or the server board). */
let boardAsk = 0;
function refreshBoard(day = dailyKey()) {
  if (!boardAvailable()) return;
  const ask = ++boardAsk;
  S.ui.board = 'loading';
  S.ui.boardDay = day;
  render();
  // Anything that could not be sent before (offline) goes first, so the board shows it.
  void flushDailyResults(S.profile.daily ?? {}).catch(() => [])
    .then(() => loadBoard(day))
    .then((b) => { if (ask === boardAsk) { S.ui.board = b ? b.rows : 'error'; S.ui.boardTotal = b?.total ?? 0; } }, () => { if (ask === boardAsk) S.ui.board = 'error'; })
    .finally(() => { if (ask === boardAsk) render(); });
}

/** Load the shared Endless Week board for a week (its Monday). */
let wboardAsk = 0;
function refreshWeekBoard(week = weekKey()) {
  if (!boardAvailable()) return;
  const ask = ++wboardAsk;
  S.ui.wboard = 'loading';
  S.ui.wboardWeek = week;
  render();
  void flushWeeklyResults(S.profile.weekly ?? {}).catch(() => [])
    .then(() => loadWeekBoard(week))
    .then((b) => { if (ask === wboardAsk) { S.ui.wboard = b ? b.rows : 'error'; S.ui.wboardTotal = b?.total ?? 0; } }, () => { if (ask === wboardAsk) S.ui.wboard = 'error'; })
    .finally(() => { if (ask === wboardAsk) render(); });
}
/** Refresh whichever board Records › Leaderboards is showing. */
const refreshShownBoard = () => (S.ui.boardKind === 'weekly' ? refreshWeekBoard(S.ui.wboardWeek || weekKey()) : refreshBoard(S.ui.boardDay || dailyKey()));

/** The New Run seed box changed: keep the text, and when it is a share code, pick its Satchel and Debt (if unlocked). */
let seedHintFor = '';
function onSeedInput(input: HTMLInputElement) {
  S.ui.seedInput = input.value;
  const hint = $('#seedHint');
  if (hint) hint.innerHTML = seedHintHtml(S.profile, input.value);
  const fit = shareFor(S.profile, input.value);
  const key = fit?.setupOk ? `${fit.share.satchelId}|${fit.share.debt}` : '';
  if (key === seedHintFor) return;
  seedHintFor = key;
  if (!fit?.setupOk || (S.ui.setup.satchelId === fit.share.satchelId && S.ui.setup.debt === fit.share.debt)) return;
  S.ui.setup = { satchelId: fit.share.satchelId, debt: fit.share.debt };
  // A redraw replaces the text box: put the caret back where it was.
  const at = input.selectionStart ?? input.value.length;
  render();
  const again = $<HTMLInputElement>('#seedInput');
  if (again) { again.focus(); again.setSelectionRange(at, at); }
}

/** Copy a run's share code (the run on screen, or one from Records). */
function copySeed(code: string | null | undefined) {
  if (!code) { sfx.error(); return; }
  void copyText(code).then((ok) => {
    if (ok) { sfx.select(); toast(`<b>Seed code copied</b> <code>${esc(code)}</code><br><small>Paste it into New Run's seed box to play the same run.</small>`, 'info', 5000); }
    else toast(`<b>Your seed code</b> <code>${esc(code)}</code><br><small>Copying was blocked here: write it down, or select it in Run details.</small>`, 'hint', 9000);
  });
}

function go(screen: Screen) {
  crumb(`go ${screen}`);
  resetMenuTalk(); // the Moon opens with a new line each time the menu opens
  if (screen === 'records' && S.screen !== 'records') queueMicrotask(() => { refreshInbox(); if (S.ui.boardKind === 'weekly') refreshWeekBoard(); else refreshBoard(); });
  S.screen = screen;
  window.scrollTo(0, 0);
  S.ui.modal = null;
  S.ui.confirmReset = false;
  render();
}

function leaveLesson() {
  if (S.tut) { S.tut = null; S.run = null; }
}

function act(name: string, el: HTMLElement, e: Event) {
  const r = S.run;
  crumb(`${name}${el.dataset.id ? ':' + el.dataset.id : ''} [${S.screen}${S.ui.modal ? '/' + S.ui.modal : ''}${r ? '/' + r.phase : ''}]`);
  switch (name) {
    // ---- menus
    case 'menu': S.ui.modal = null; leaveLesson(); go('menu'); break;
    case 'setup':
      leaveLesson();
      {
        const saved = loadRun();
        // A finished (won) run waiting at the endless prompt is already recorded: just let it go.
        if (saved?.phase === 'victory') clearRun();
        else if (saved) { S.ui.modal = 'abandon'; render(); break; }
      }
      go('setup');
      break;
    case 'abandon-confirm': {
      const saved = loadRun();
      if (saved && saved.phase !== 'victory') {
        saved.phase = 'gameover';
        recordRunEnd(S.profile, saved);
        saveProfile(S.profile);
        // An abandoned Daily or Endless Week counts as a loss: post it now, as a finished one is.
        if (saved.daily) void flushDailyResults(S.profile.daily ?? {}).catch(() => []);
        if (saved.weekly) void flushWeeklyResults(S.profile.weekly ?? {}).catch(() => []);
      }
      clearRun();
      S.run = null;
      if (S.ui.pendingChallenge) { const id = S.ui.pendingChallenge; S.ui.pendingChallenge = null; S.ui.modal = null; startRun(undefined, undefined, id); break; }
      go('setup');
      break;
    }
    case 'continue': {
      const saved = loadRun();
      if (!saved) { render(); break; }
      S.run = saved;
      S.tut = null;
      S.ui.selected = [];
      S.ui.lastTotal = null;
      go('game');
      break;
    }
    case 'training': leaveLesson(); go('training'); break;
    case 'collection': S.ui.collectionTab = 'unlocks'; S.ui.collectionPage = 0; S.ui.collectionPick = null; go('collection'); break;
    case 'records': go('records'); break;
    case 'tally-card': {
      // The run's own best Tally, or one of the five kept in Records.
      const r = S.run, i = el.dataset.i;
      const rec = i === 'run' ? (r?.stats.best ? { ...r.stats.best, seed: r.seedText, debt: r.debt, satchelId: r.satchelId, date: new Date().toISOString().slice(0, 10), daily: !!r.daily } : null) : S.profile.topTallies?.[Number(i)];
      if (rec) void showTallyCard(rec);
      break;
    }
    case 'run-print': if (S.run?.phase === 'victory') void showRunPrint(S.run); break;
    case 'challenges': leaveLesson(); go('challenges'); break;
    case 'start-challenge': {
      const saved = loadRun();
      if (saved && saved.phase !== 'victory') { S.ui.pendingChallenge = el.dataset.id!; S.ui.modal = 'abandon'; render(); break; }
      if (saved) clearRun();
      startRun(undefined, undefined, el.dataset.id!);
      break;
    }
    case 'col-tab': S.ui.collectionTab = el.dataset.id as CollectionTab; S.ui.collectionPage = 0; S.ui.collectionPick = null; render(); break;
    case 'col-page': S.ui.collectionPage = Math.max(0, Number(el.dataset.n)); S.ui.collectionPick = null; render(); break;
    case 'col-pick': S.ui.collectionPick = el.dataset.id!; render(); break;
    case 'col-level': S.ui.collectionLevel = Number(el.dataset.lv); render(); break;
    case 'pick-satchel': S.ui.setup.satchelId = el.dataset.id!; S.ui.setupPeek = null; sfx.select(); render(); break;
    case 'peek-satchel': S.ui.setupPeek = el.dataset.id!; render(); break;
    case 'pick-debt': S.ui.setup.debt = Number(el.dataset.lv); sfx.select(); render(); break;
    case 'start': startRun(); break;
    case 'new-run': S.run = null; go('setup'); break;
    case 'retry':
      if (r?.daily) startRun(undefined, r.daily === dailyKey() ? r.daily : dailyKey());
      else if (r?.weekly) startRun(undefined, undefined, undefined, weekKey());
      // The same run again: its share code keeps the Satchel, Debt, Challenge and collection it was played with.
      else if (r) { S.ui.setup = { satchelId: r.satchelId, debt: r.debt }; startRun(runShareCode(r) ?? r.seedText); }
      break;
    case 'daily': startRun(undefined, dailyKey()); break;
    case 'weekly': startRun(undefined, undefined, undefined, weekKey()); break;
    case 'endless': if (r) { continueEndless(r); sfx.buy(); render(); } break;
    case 'reckoning': if (r && beginReckoning(r)) { moonSay(r, 'open'); sfx.buy(); render(); } break;
    case 'reset-profile': S.ui.confirmReset = true; render(); break;
    case 'reset-profile-no': S.ui.confirmReset = false; render(); break;
    case 'reset-profile-yes':
      S.ui.confirmReset = false;
      S.profile = defaultProfile();
      S.profile.onboarded = true;
      saveProfile(S.profile);
      clearRun();
      S.run = null;
      render();
      break;
    // ---- training
    case 'start-lesson':
      S.profile.onboarded = true;
      saveProfile(S.profile);
      startLesson(el.dataset.id!);
      sfx.place();
      render();
      break;
    case 'tut-next': tutNext(); render(); break;
    case 'skip-welcome': S.profile.onboarded = true; saveProfile(S.profile); S.ui.modal = null; render(); break;
    // ---- play
    case 'hand': selectTile(Number(el.dataset.id)); break;
    case 'cell': placeAt(Number(el.dataset.i)); break;
    case 'burn': doBurn(); break;
    case 'tally': void doTally(); break;
    case 'collect': {
      if (!r || wipeBusy() || S.ui.animating) break;
      const wasBoss = r.hour === 2;
      collectReward(r);
      resetFortuneUi();
      tutEvent('collect');
      const end = r.phase as RunState['phase'];
      if (end === 'shop') {
        // The Loom gives way to the Night Market behind the curtain.
        void ditherWipe(() => { if (wasBoss) sfx.gold(); else sfx.buy(); render(); }, true);
      } else if (end === 'gameover' || end === 'victory') {
        // The run ends here (the last tithe paid, or not): the receipt clears and the Loom acts it out first.
        S.ui.animating = true;
        document.querySelector('.sheet.reward')?.closest('.overlay')?.remove();
        if (end === 'gameover') sfx.lose(); else sfx.win();
        void endingScene(end === 'gameover' ? 'loss' : 'win').then(() => { S.ui.animating = false; render(); });
      } else render();
      break;
    }
    // ---- market
    case 'ware': { const k = el.dataset.i ?? null; S.ui.ware = S.ui.ware === k ? null : k; if (S.ui.ware !== null && r && r.hour === 2 && !r.reckoning && wilburOnce('collector')) merchantSay(hasPool(`boss:${r.bossId}`) ? `boss:${r.bossId}` : 'greetBoss'); sfx.select(); render(); break; }
    case 'merchant':
      // Wilbur speaks on tap: the first poke shows his line, later pokes chat as before.
      if (!S.ui.wilburOpen) { S.ui.wilburOpen = true; S.ui.wilburSeen = S.ui.merchant?.say ?? ''; sfx.select(); patchMerchantBubble(); break; }
      wilburChats(); sfx.select(); patchMerchantBubble(); break;
    case 'buy': {
      S.ui.ware = null; S.ui.packOpt = -1;
      const i = Number(el.dataset.i), item = r?.shop[i];
      const cost = r && item ? itemCost(r, item) : 0, poor = !!r && !!item && !item.sold && r.gold < cost;
      const art = item?.kind === 'tile' ? $(`.stall [data-act="ware"][data-i="${i}"] .ware-art .tile`)?.getBoundingClientRect() ?? null : null;
      const goldBefore = r?.gold ?? 0, uidsBefore = new Set(r?.trinkets.map((t) => t.uid) ?? []);
      if (r && item && buy(r, i)) {
        tutEvent('buy'); sfx.buy(); resetFortuneUi(); startReveal(r.pack);
        const rarity = item.kind === 'trinket' ? TRINKET_BY_ID[item.trinketId!]?.rarity : item.kind === 'spirit' ? SPIRIT_BY_ID[item.tile!.spirit!.id]?.rarity : undefined;
        const bought = S.ui.merchant?.bought ?? 0;
        wilburPaid(cost);
        const m = S.ui.merchant;
        if (m) { m.bought = bought + 1; (m.mine ??= []).push(...r.trinkets.filter((t) => !uidsBefore.has(t.uid)).map((t) => t.uid)); }
        const rare = rarity === 'rare' || rarity === 'legendary';
        if (rarity === 'legendary') merchantSay('buyLegend');
        else if (r.gold <= 0 && wilburOnce('spentOut')) merchantSay('spentOut');
        else if (r.shop.every((s) => s.sold) && wilburOnce('soldOut')) merchantSay('soldOut');
        else if (rare || cost * 2 >= goldBefore || bought === 2) merchantSay(buyKey(item.kind, cost, { rare, bought }));
        else wilburFace('glad');
      } else { sfx.error(); if (poor || (item && !item.sold)) wilburFace('sour'); }
      render();
      if (art && item?.sold) void intoBag(item.tile!, art);
      break;
    }
    case 'sell': {
      const uid = Number(el.dataset.uid);
      if (r && sell(r, uid)) { tutEvent('sell'); sfx.gold(); if (S.ui.merchant?.mine?.includes(uid)) merchantSay('buyback'); else wilburSold(); }
      S.ui.openTrinket = -1; render(); break;
    }
    case 'sell-spirit': if (r && sellSpirit(r, Number(el.dataset.id))) { tutEvent('sell'); sfx.gold(); wilburSold(); } render(); break;
    case 'upgrade': if (r && upgradeSpirit(r, Number(el.dataset.id))) { tutEvent('upgrade'); sfx.xmult(); } else sfx.error(); render(); break;
    case 'move':
      if (r && !S.ui.animating) { moveTrinket(r, Number(el.dataset.uid), Number(el.dataset.dir) as -1 | 1); tutEvent('move'); sfx.select(); render(); }
      break;
    case 'spirit-slot': S.ui.openSpirit = S.ui.openSpirit === Number(el.dataset.id) ? -1 : Number(el.dataset.id); sfx.select(); render(); break;
    case 'trinket': S.ui.openTrinket = S.ui.openTrinket === Number(el.dataset.uid) ? -1 : Number(el.dataset.uid); render(); break;
    case 'reroll':
      if (rerollBusy()) break;
      S.ui.ware = null;
      // The stalls flip over like a departures board (market-fx.ts); a reroll you cannot pay for just buzzes.
      if (r && r.phase === 'shop' && r.gold >= r.rerollCost) { const lost = shelfHasLegend(r); void flapReroll(() => { if (reroll(r)) { sfx.reroll(); wilburRerolled(r, lost); } else sfx.error(); render(); }); }
      else { const lost = !!r && shelfHasLegend(r); if (r && reroll(r)) { sfx.reroll(); wilburRerolled(r, lost); } else { sfx.error(); wilburFace('sour'); } render(); }
      break;
    case 'skip-round': {
      const tag = r?.skipTag, bag = r?.bag.map((t) => ({ ...t })) ?? [], levels = { ...r?.levels } as RunState['levels'], held = r?.fortunes.length ?? 0;
      const msg = r && !S.ui.animating ? skipRound(r) : false;
      if (!r || !msg) { sfx.error(); render(); break; }
      sfx.unlock();
      S.ui.selected = [];
      syncRun(r);
      // A Tag that changes the bag, the patterns or your Fortunes is seen to do it before the next round is drawn.
      const said = tag === 'gild' || tag === 'seal' ? playBagChange(bag, r.bag, render)
        : tag === 'stars' ? playStars(r, levels, render)
        : tag === 'fortune' && r.fortunes.length > held ? playNewFortunes(r, held, render) : msg;
      if (said !== null) { toast(`<b>Round skipped</b> ${said || msg}`, 'ability', 3000); render(); }
      break;
    }
    case 'buy-charter': S.ui.ware = null; if (r && (() => { const g0 = r.gold, ok = buyCharter(r); if (ok) { wilburPaid(g0 - r.gold); merchantSay('buyCharter', { bought: (S.ui.merchant?.bought ?? 0) + 1 }); } return ok; })()) { sfx.xmult(); toast(`<b>Charter signed</b> it lasts for the rest of the run.`, 'ability', 2500); } else sfx.error(); render(); break;
    // ---- fortunes & packs
    case 'fortune': S.ui.fortune = S.ui.fortune === Number(el.dataset.i) ? -1 : Number(el.dataset.i);
      if (r) { S.ui.selected = S.ui.selected.filter((t) => !fortuneRefuses(r, t)); S.ui.packSel = S.ui.packSel.filter((t) => !fortuneRefuses(r, t)); } // (tiles it cannot change are put back)
      sfx.select(); render(); break;
    case 'use-fortune': doUseFortune(Number(el.dataset.i)); break;
    case 'sell-fortune': if (r && sellFortune(r, Number(el.dataset.i))) sfx.gold(); resetFortuneUi(); render(); break;
    case 'pack-opt': S.ui.packOpt = Number(el.dataset.i); S.ui.packSel = []; sfx.select(); render(); break;
    case 'pack-tile': {
      const id = Number(el.dataset.id);
      const i = S.ui.packSel.indexOf(id);
      const no = r && i < 0 ? fortuneRefuses(r, id) : null;
      if (no) { refuseTile(`.pack-dealt [data-id="${id}"]`, no); break; }
      if (i >= 0) S.ui.packSel.splice(i, 1); else S.ui.packSel.push(id);
      sfx.select();
      render();
      break;
    }
    case 'pack-pick': {
      if (!r) break;
      const o = r.pack?.options[Number(el.dataset.i)];
      // A Fortune used here is seen to happen (fortune-fx.ts), and the window waits for it.
      const art = $(`.pack-row [data-act="pack-opt"][data-i="${el.dataset.i}"] .ware-art > *`), artAt = art?.getBoundingClientRect() ?? null;
      const cast = o?.fortuneId && el.dataset.keep !== '1' ? captureFortune(r, o.fortuneId, S.ui.packSel, false, art) : null;
      const msg = pickPack(r, Number(el.dataset.i), el.dataset.keep === '1', S.ui.packSel);
      if (msg === false) { sfx.error(); render(); break; }
      sfx.buy();
      if (!cast) toast(msg, 'ability', 2500);
      wilburFace('glad');
      S.ui.packSel = [];
      S.ui.packOpt = -1;
      tutEvent('pack');
      if (cast) showCast(r, cast, FORTUNE_BY_ID[o!.fortuneId!].name); else render();
      if (o?.kind === 'tile') void intoBag(o.tile!, artAt);
      break;
    }
    case 'pack-skip-anim': {
      // The skip layer covers the cards, so a click meant for one lands here: skip the animation and select that card too.
      skipReveal();
      const under = e instanceof MouseEvent && (e.clientX || e.clientY)
        ? document.elementsFromPoint(e.clientX, e.clientY).find((n): n is HTMLElement => n instanceof HTMLElement && n.dataset.act === 'pack-opt')
        : undefined;
      if (under) { S.ui.packOpt = Number(under.dataset.i); S.ui.packSel = []; sfx.select(); }
      render();
      break;
    }
    // ---- Glim's Toss (game/toss.ts, ui/toss.ts)
    case 'toss-flip': {
      if (!r || tossFlying()) break;
      const stakes = tossStakes(r);
      const face = flipToss(r);
      if (!face) break;
      S.profile.glim.flips++;
      saveProfile(S.profile);
      if (S.ui.glim.toss) S.ui.glim.toss.result = pickGlimLine(face === 'heads' ? 'tossHeads' : 'tossTails', glimCtx(r)).say;
      startToss(r, face, stakes, render);
      render();
      break;
    }
    case 'toss-pass': if (r && passToss(r)) { sfx.select(); wilburOnToss('tossPass'); render(); } break;
    case 'toss-skip': skipToss(); render(); break;
    case 'toss-done': if (!tossFlying()) { const call = r?.toss?.calls[r.night]; closeToss(); sfx.select(); if (call === 'heads' || call === 'tails') wilburOnToss(call === 'heads' ? 'tossHeads' : 'tossTails'); render(); } break;
    // ---- Glim's wagers (game/wagers.ts, ui/wager.ts)
    case 'wager-take': if (r && wagerOnOffer(r)) {
      const asked = wagerAsking(r); // Over the Line on a paid round: this is "Keep going"
      takeWager(r);
      S.profile.glim.taken++; saveProfile(S.profile);
      if (asked) sfx.select(); else sfx.buy();
      answerWager(r, true, render);
      render();
    } break;
    case 'wager-pass': if (r && passWager(r)) {
      S.ui.glim.last = { seed: r.seedText, state: 'passed' };
      if ((r.phase as RunState['phase']) === 'gameover') {
        // Last Call, let go: the box clears and the Loom acts the run's end out before the end screen.
        S.ui.animating = true;
        document.querySelector('.wager-overlay')?.remove();
        sfx.lose();
        void endingScene('loss').then(() => { S.ui.animating = false; render(); });
        break;
      }
      sfx.select(); answerWager(r, false, render); render();
      if ((r.phase as RunState['phase']) === 'reward') sfx.win(); // Over the Line's "Stop here": the round pays
    } break;
    case 'glim': glimChats(); sfx.select(); render(); break;
    case 'wager-receipt': if (r && wagerCardShowing(r)) { leaveWagerCard(r); sfx.print(0); render(); } break;
    case 'pack-skip': if (r) { S.ui.packOpt = -1; closePack(r); merchantSay('packSkip'); resetFortuneUi(); tutEvent('pack'); render(); } break;
    case 'leave': {
      if (!r || wipeBusy() || leaving) break;
      const go = () => { leaving = false; void ditherWipe(() => { S.ui.ware = null; resetFortuneUi(); leaveShop(r); if (r.reckoning) moonSay(r, roundOpenKey(r.hour)); tutEvent('leave'); S.ui.selected = []; S.ui.lastTotal = null; if (!activeBoss(r)) sfx.place(); else if (!entrancesOn(r)) sfx.collector(); render(); }); };
      // Leaving without buying a thing gets a parting line, and a moment to read it.
      if (!r.reckoning && S.ui.merchant && !S.ui.merchant.bought && motion() !== 'off') { merchantSay('leaveEmpty'); patchMerchantBubble(); leaving = true; window.setTimeout(go, 1100); } else go();
      break;
    }
    // ---- modals & settings
    case 'bag': S.ui.modal = 'bag'; render(); break;
    case 'bag-view': S.ui.bagView = el.dataset.id as 'remaining' | 'all'; render(); break;
    case 'spirits': S.ui.modal = 'spirits'; render(); break;
    case 'patterns': S.ui.modal = 'patterns'; tutEvent('patterns'); render(); break;
    case 'eraser': S.ui.modal = 'eraser'; render(); break;
    case 'erase': {
      const t = r?.bag.find((x) => x.id === Number(el.dataset.id));
      if (!r || !t || !eraseTile(r, t.id)) { sfx.error(); render(); break; }
      S.ui.modal = null;
      syncRun(r);
      const drawn = () => { merchantSay('erase'); render(); };
      const said = playErase(t, el, drawn); // (it is rubbed out over the window, which closes after)
      if (said) { sfx.burn(); toast(said, 'ability', 3000); drawn(); }
      break;
    }
    case 'settings-tab': { const t = el.dataset.id; if (t === 'game' || t === 'display' || t === 'access') { S.ui.settingsTab = t; render(); } break; }
    case 'settings': S.ui.helpFromPause = el.dataset.from === 'pause'; S.ui.modal = 'settings'; render(); break;
    case 'sound-test': soundTest(); window.setTimeout(render, 600); break;
    case 'set-next': nextChoice(el); break;
    case 'set': setOption(el.dataset.key ?? '', el.dataset.val ?? ''); break;
    case 'help': S.ui.helpFromPause = el.dataset.from === 'pause'; S.ui.modal = 'help'; render(); break;
    case 'pause': if (S.ui.modal === 'welcome') break; S.ui.helpFromPause = false; S.ui.modal = S.ui.modal === 'pause' ? null : 'pause'; render(); break;
    case 'close': S.ui.modal = null; S.ui.pendingChallenge = null; render(); break;
    // ---- playtest feedback
    case 'feedback':
      if (S.ui.fb.state === 'sent' || S.ui.fb.state === 'error') S.ui.fb = { rating: 0, text: '', state: 'idle' };
      S.ui.modal = 'feedback'; render(); $<HTMLTextAreaElement>('#fbText')?.focus(); break;
    case 'fb-rate': S.ui.fb.rating = Number(el.dataset.n); sfx.select(); render(); break;
    case 'fb-send': {
      if (S.ui.fb.state === 'sending') break;
      S.ui.fb.state = 'sending'; render();
      void sendFeedback(S.ui.fb.text.trim(), S.ui.fb.rating, S.run, S.screen).then((ok) => {
        S.ui.fb = ok ? { rating: 0, text: '', state: 'sent' } : { ...S.ui.fb, state: 'error' };
        if (S.ui.modal === 'feedback') render();
      });
      break;
    }
    case 'inbox-refresh': refreshInbox(); break;
    case 'board-refresh': refreshShownBoard(); break;
    case 'board-kind': S.ui.boardKind = el.dataset.kind === 'weekly' ? 'weekly' : 'daily'; refreshShownBoard(); break;
    case 'wboard-week': refreshWeekBoard(el.dataset.week === 'prev' ? prevWeekKey(weekKey()) : weekKey()); break;
    case 'weekly-board': {
      const week = r?.weekly ?? weekKey();
      S.ui.recordsTab = 'leaderboard'; S.ui.recordsPage = 0; S.ui.boardKind = 'weekly';
      go('records');
      if (week !== weekKey()) queueMicrotask(() => refreshWeekBoard(week));
      break;
    }
    case 'board-day': refreshBoard(el.dataset.day === 'prev' ? prevDailyKey(dailyKey()) : dailyKey()); break;
    case 'board-name': S.ui.nameEdit = boardPlayer().name; render(); $<HTMLInputElement>('#boardName')?.select(); break;
    case 'board-name-cancel': S.ui.nameEdit = null; render(); break;
    case 'board-name-save': {
      const name = $<HTMLInputElement>('#boardName')?.value ?? S.ui.nameEdit ?? '';
      S.ui.nameEdit = null;
      void renameBoardPlayer(name).then((ok) => {
        if (!ok) toast('Your new name is saved here and goes to the board with your next Daily Moon.', 'hint', 5000);
        refreshShownBoard();
      });
      render();
      break;
    }
    case 'board-post': setBoardPosting(el.dataset.on === '1'); if (el.dataset.on === '1') refreshShownBoard(); else render(); break;
    case 'daily-board': {
      // Records › Daily leaderboard, on this Daily's day (going to Records loads today's first; the later ask wins).
      const day = r?.daily ?? dailyKey();
      S.ui.recordsTab = 'leaderboard'; S.ui.recordsPage = 0;
      go('records');
      if (day !== dailyKey()) queueMicrotask(() => refreshBoard(day));
      break;
    }
    case 'copy-seed': copySeed(el.dataset.code || (r ? runShareCode(r) : null)); break;
    case 'close-bg': if (e.target === el) { S.ui.modal = null; render(); } break;
    case 'speed': S.ui.speed = S.ui.speed >= 3 ? 1 : S.ui.speed + 1; saveSettings(); renderToggles(); break;
    case 'mute': S.ui.muted = !S.ui.muted; setMuted(S.ui.muted); saveSettings(); renderToggles(); break;
    case 'music': S.ui.music = !S.ui.music; if (S.ui.music) startMusic(); else stopMusic(); saveSettings(); renderToggles(); break;
    case 'shake': S.ui.shake = !S.ui.shake; saveSettings(); render(); break;
    case 'fullscreen': void setFullscreen(!S.ui.fullscreen).then(syncFullscreen); break;
    case 'portrait': S.ui.portrait = !S.ui.portrait; saveSettings(); refitStage(); render(); break;
    case 'text-size': S.ui.textSize = S.ui.textSize === 'auto' ? 'large' : S.ui.textSize === 'large' ? 'normal' : 'auto'; saveSettings(); refitStage(); render(); break;
    case 'quit': void quitApp(); break;
    case 'update-check': if (S.ui.modal === 'pause') { S.ui.modal = null; render(); } checkNow(); break;
    case 'update-restart': void restartToUpdate(); break;
    case 'update-hide': hideUpdate(); break;
    case 'rec-tab': S.ui.recordsTab = el.dataset.id as RecordsTab; S.ui.recordsPage = 0; S.ui.clothPick = 0; if (S.ui.recordsTab === 'leaderboard') refreshShownBoard(); render(); break;
    case 'cloth-pick': S.ui.clothPick = Number(el.dataset.n); render(); break;
    case 'rec-page': S.ui.recordsPage = Math.max(0, Number(el.dataset.n)); render(); break;
    case 'inbox': S.ui.modal = 'inbox'; refreshInbox(); render(); break;
    case 'quick-ref': S.ui.modal = 'quick-ref'; render(); break;
    case 'run-details': S.ui.modal = 'run-details'; render(); break;
  }
}

document.addEventListener('click', (e) => {
  let target = e.target as HTMLElement;
  if (rackClick(e, racksUsable(), S.ui.openTrinket >= 0 || S.ui.openSpirit >= 0)) { hideTip(); return; }
  // The market's tilted (3D) Spirit table: a press can register on the table itself while the pointer is on a
  // Spirit (the slot lifts on hover), so the click falls through to the table. Ask what is really under the pointer.
  const el = target.closest<HTMLElement>('[data-act]');
  // A market ware's details box closes when you click anywhere else (clicking another ware just swaps to its own).
  const awayFromWare = S.ui.ware !== null && !target.closest('.ware-slot, .ware-pop');
  if (awayFromWare) S.ui.ware = null;
  // Likewise a trinket on the rack: its description (and Sell / move buttons) closes when you click anywhere else.
  const awayFromTrinket = S.ui.openTrinket >= 0 && !target.closest('.trinket, .tr-pop');
  if (awayFromTrinket) S.ui.openTrinket = -1;
  const awayFromSpirit = S.ui.openSpirit >= 0 && !target.closest('.sp-slot, .sp-pop');
  if (awayFromSpirit) S.ui.openSpirit = -1;
  if (!el || (el as HTMLButtonElement).disabled) { if (awayFromWare || awayFromTrinket || awayFromSpirit) render(); return; }
  e.stopPropagation();
  act(el.dataset.act!, el, e);
});

// Drag a hand tile onto a cell, with a finger, pen, mouse or trackpad. One pointer-based system for all of
// them: a Steam Deck's touchscreen can arrive as touch or (under Steam's mouse emulation) as a mouse, and
// either way it must drag. A floating copy follows the pointer, the cell under it lights up with the score
// preview, and letting go places the tile. A short tap or click still selects.
let touchDrag: { id: number; src: HTMLElement; x0: number; y0: number; ghost: HTMLElement | null; cell: number; finger: boolean } | null = null;
let swallowClick = false;
/** How far a finger must travel before it is dragging a tile; less is a tap that wobbled. */
const DRAG_FINGER_PX = 18;
app.addEventListener('pointerdown', (e) => {
  if ((e.pointerType === 'mouse' && e.button !== 0) || S.ui.animating || S.run?.phase !== 'play') return;
  const src = (e.target as HTMLElement).closest<HTMLElement>('[data-act="hand"]');
  if (!src) return;
  touchDrag = { id: Number(src.dataset.id), src, x0: e.clientX, y0: e.clientY, ghost: null, cell: -1, finger: e.pointerType !== 'mouse' };
});
document.addEventListener('pointermove', (e) => {
  const d = touchDrag;
  if (!d) return;
  if (!d.ghost) {
    if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < (d.finger ? DRAG_FINGER_PX : 10)) return;
    clearTimeout(holdTimer);
    hideTip();
    const rect = d.src.getBoundingClientRect();
    d.ghost = d.src.cloneNode(true) as HTMLElement;
    // The copy must not replay the hand's deal-in animation (it would override the transform below and swoop in from the screen's corner).
    d.ghost.classList.remove('fresh', 'sel', 'dragging');
    d.ghost.classList.add('drag-ghost');
    d.ghost.style.animation = 'none';
    d.ghost.style.transition = 'none';
    d.ghost.style.width = `${rect.width}px`;
    d.ghost.style.height = `${rect.height}px`;
    document.body.appendChild(d.ghost);
    d.src.classList.add('dragging');
    if (d.finger) navigator.vibrate?.(8);
  }
  // A finger hides what's under it, so the tile rides above it and aims just above the fingertip.
  const lift = d.finger ? 0.9 : 0.5;
  d.ghost.style.transform = `translate(${e.clientX - d.ghost.offsetWidth / 2}px, ${e.clientY - d.ghost.offsetHeight * lift}px) rotate(-4deg) scale(1.08)`;
  const under = document.elementFromPoint(e.clientX, e.clientY - (d.finger ? d.ghost.offsetHeight * 0.4 : 0))?.closest<HTMLElement>('.cell');
  const r = S.run;
  const picked = under ? Number(under.dataset.i) : -1;
  const cell = r && picked >= 0 && canPlace(r, r.hand.findIndex((t) => t.id === d.id), picked) ? picked : -1;
  if (cell !== d.cell) {
    document.querySelectorAll('.cell.drag-over').forEach((c) => c.classList.remove('drag-over'));
    if (cell >= 0 && r) $(`[data-lcell="${landingCell(r, cell)}"]`)?.classList.add('drag-over'); // where it would land
    d.cell = cell;
    setProjection(cell, d.id);
  }
}, { passive: true });
function endTouchDrag(drop: boolean, e?: PointerEvent) {
  const d = touchDrag;
  touchDrag = null;
  if (!d?.ghost) return;
  d.ghost.remove();
  d.src.classList.remove('dragging');
  document.querySelectorAll('.cell.drag-over').forEach((c) => c.classList.remove('drag-over'));
  // Let go on the tile it started on, hardly moved: that was a tap, not a drag. Let the click through to select it.
  if (e && d.cell < 0 && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 40 && d.src.contains(document.elementFromPoint(e.clientX, e.clientY))) { setProjection(-1); return; }
  swallowClick = true;
  setTimeout(() => { swallowClick = false; }, 50);
  if (drop && d.cell >= 0) placeAt(d.cell, d.id);
  else setProjection(-1);
}
document.addEventListener('pointerup', (e) => {
  const d = touchDrag;
  // A finger that wobbled past the browser's own tap allowance (about 15px) gets no click at all, so the tap would be lost.
  // Treat it as the tap it was: pick the tile now, and swallow a click if one does turn up.
  if (d && !d.ghost && d.finger && !held && S.ui.inspect !== 'tap' && S.run?.phase === 'play' && d.src.isConnected) {
    const dist = Math.hypot(e.clientX - d.x0, e.clientY - d.y0);
    if (dist >= 8 && dist < DRAG_FINGER_PX) {
      touchDrag = null;
      swallowClick = true;
      setTimeout(() => { swallowClick = false; }, 350);
      act('hand', d.src, e);
      return;
    }
  }
  endTouchDrag(true, e);
});
document.addEventListener('pointercancel', () => endTouchDrag(false));
document.addEventListener('click', (e) => { if (swallowClick) { swallowClick = false; e.stopPropagation(); e.preventDefault(); } }, { capture: true });
// The browser's own drag (images, text) would fight the pointer drag above.
app.addEventListener('dragstart', (e) => e.preventDefault());
/** Close any open description box (market ware, trinket, Spirit, Fortune, or a tooltip). Returns whether one was open. */
function closeDescriptions(): boolean {
  const tipOpen = !!document.querySelector('#tip-root.show:not(.label)'); // (a button's label is no description to close first)
  const was = S.ui.ware !== null || S.ui.openTrinket >= 0 || S.ui.openSpirit >= 0 || S.ui.fortune >= 0;
  if (!was && !tipOpen) return false;
  S.ui.ware = null; S.ui.openTrinket = -1; S.ui.openSpirit = -1; S.ui.fortune = -1;
  inspected = ''; holdTip = ''; tipQuiet = true; hideTip();
  if (was) render();
  return true;
}
window.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).tagName === 'TEXTAREA' && e.key !== 'Escape') return;
  if ((e.target as HTMLElement).tagName === 'INPUT') {
    const id = (e.target as HTMLElement).id;
    if (e.key === 'Enter' && id === 'seedInput') startRun();
    else if (e.key === 'Enter' && id === 'boardName') $<HTMLButtonElement>('[data-act="board-name-save"]')?.click();
    else if (e.key === 'Escape' && id === 'boardName') { S.ui.nameEdit = null; render(); }
    return;
  }
  if (S.ui.modal === 'settings' && setRowKey(e)) return;
  // In the market, and at Glim's wagers, one press does one thing: a key still held down never spends or sells again.
  if (S.screen === 'game' && S.run && (S.run.phase === 'shop' || wagerBoxShowing(S.run) || wagerCardShowing(S.run)) && heldPress(e)) return;
  if (e.key === 'Escape' && S.ui.modal && S.ui.modal !== 'welcome') {
    // Rules opened from the pause menu go back to it (like their "← Back" button); every other sheet just closes.
    S.ui.modal = (S.ui.modal === 'help' || S.ui.modal === 'settings') && S.ui.helpFromPause ? 'pause' : null;
    S.ui.helpFromPause = false;
    S.ui.pendingChallenge = null;
    render();
    return;
  }
  // Menu sub-screens (New Run, Training, Collection, Records, Challenges): Esc / the controller's B goes back to the main menu.
  if (e.key === 'Escape' && !S.ui.modal && S.ui.ware === null && ['setup', 'training', 'collection', 'records', 'challenges'].includes(S.screen)) { act('menu', document.body, e); return; }
  // Esc / a controller's B closes whatever description box is open: a market ware's, a trinket's, a Spirit's, a Fortune's, or a hover / tap tip.
  // A description that only follows the mouse is not one the player opened. With tiles picked up, Esc puts them back
  // straight away (hiding that description too) instead of spending the press on it.
  const hoverTipOnly = !inspected && !holdTip && S.ui.ware === null && S.ui.openTrinket < 0 && S.ui.openSpirit < 0 && S.ui.fortune < 0;
  if (e.key === 'Escape' && hoverTipOnly && S.ui.selected.length > 0 && S.screen === 'game' && S.run?.phase === 'play') { tipQuiet = true; hideTip(); }
  else if (e.key === 'Escape' && closeDescriptions()) return;
  if (e.key === 'Escape' && racksOpen()) { closeRacks(); return; }
  // With tiles picked up in the hand, Esc (a controller's B) puts them back before it does anything else.
  if (e.key === 'Escape' && !S.ui.modal && S.screen === 'game' && S.run?.phase === 'play' && S.ui.selected.length > 0) {
    S.ui.selected = [];
    sfx.select();
    render();
    return;
  }
  // On a focused trinket or Spirit in the top bar, a market ware or a pack's choice, Enter and Space do what a click does
  // and nothing else. (Under the curtain between scenes they do nothing: a click cannot reach the page there either.)
  if (!S.ui.modal && S.screen === 'game' && rackKey(e, { busy: S.ui.animating || wipeBusy() })) return;
  if (S.ui.modal === 'eraser' && eraserKey(e, S.ui.animating || wipeBusy())) return;
  // Glim's Toss: Enter flips (or skips the flip, or goes back to the market), Esc says "Not tonight" (or the same).
  if ((e.key === 'Enter' || e.key === 'Escape') && !S.ui.modal && S.screen === 'game' && S.run?.phase === 'shop' && document.querySelector('#app .toss-overlay')) {
    e.preventDefault();
    // (The offer's buttons stay in the page, disabled, under the result: look for the result's button first.)
    const btn = tossFlying() ? $<HTMLElement>('[data-act="toss-skip"]') : $<HTMLElement>('[data-act="toss-done"]') ?? $<HTMLElement>(e.key === 'Enter' ? '[data-act="toss-flip"]' : '[data-act="toss-pass"]');
    btn?.click();
    return;
  }
  // Glim's wagers: Enter takes the offer and Esc passes; on Glim's card when the round pays, either goes to the receipt.
  if ((e.key === 'Enter' || e.key === 'Escape') && !S.ui.modal && S.screen === 'game' && S.run && (wagerBoxShowing(S.run) || wagerCardShowing(S.run))) {
    if (e.key === 'Enter' && document.activeElement?.matches('.wg-poke')) return; // Enter on his focused portrait pokes him
    e.preventDefault();
    const btn = $<HTMLButtonElement>('[data-act="wager-receipt"]') ?? $<HTMLButtonElement>(e.key === 'Enter' ? '[data-act="wager-take"]' : '[data-act="wager-pass"]');
    if (btn && !btn.disabled) btn.click();
    return;
  }
  // Desktop app: Esc with nothing open leaves fullscreen (then the window closes like any other); F11 toggles it.
  // A controller's B button sends a synthetic Escape, which must not do this.
  if (e.key === 'Escape' && e.isTrusted && inApp && S.ui.fullscreen) { void setFullscreen(false).then(syncFullscreen); return; }
  if (e.key === 'F11') { e.preventDefault(); void setFullscreen(!S.ui.fullscreen).then(syncFullscreen); return; }
  const r = S.run;
  if (S.screen === 'game' && r && (S.ui.modal === null || S.ui.modal === 'bag' || S.ui.modal === 'patterns') && (e.key === 'p' || e.key === 'P' || e.key === 'v' || e.key === 'V')) {
    const want = e.key.toLowerCase() === 'p' ? 'patterns' : 'bag';
    S.ui.modal = S.ui.modal === want ? null : want;
    if (want === 'patterns') tutEvent('patterns');
    render();
    return;
  }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !S.ui.modal && document.querySelector('.dawn-list')) { e.preventDefault(); moveMenuFocus(e.key === 'ArrowDown' ? 1 : -1); return; }
  if (S.screen !== 'game' || !r || S.ui.modal) return;
  if (r.phase === 'reward' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $<HTMLElement>('[data-act="collect"]')?.click(); return; }
  if (r.phase !== 'play' || wagerBoxShowing(r)) return;
  const k = e.key.toUpperCase();
  if (/^[1-9QWEASDZXCBT]$/.test(k)) { leaveRack(); closeRacks(); }
  if (/^[1-9]$/.test(k)) { const t = r.hand[Number(k) - 1]; if (t) selectTile(t.id); return; }
  const cell = 'QWEASDZXC'.indexOf(k);
  if (cell >= 0 && k.length === 1) { placeAt(cell); return; }
  if (k === 'B') doBurn();
  if (k === ' ' || k === 'T' || k === 'ENTER') { e.preventDefault(); void doTally(); }
});

// Keyboard hints only where there is a keyboard; playtest feedback only on the hosted page.
initInputSensing(render);
initGamepad(kickMusic);
// The desktop app is a game, not a web page: no browser context menu (a long touch on the Steam Deck opens
// it) and no text selection while dragging tiles.
if (inApp) {
  document.documentElement.classList.add('in-app');
  document.addEventListener('contextmenu', (e) => { if (!(e.target as HTMLElement).closest('input, textarea')) e.preventDefault(); });
}
initMoonTalk();
initPlaytest(render);

// The Daily Moon: take the day from the leaderboard server's clock where it can be reached (a device whose clock is wrong
// still plays the same Daily as everyone else), send any result that could not be sent before, and redraw the menu when
// the next Daily rises at 00:00 UTC.
void syncDailyClock().then((synced) => {
  if (synced && (S.screen === 'menu' || S.screen === 'records')) render();
  return Promise.all([flushDailyResults(S.profile.daily ?? {}), flushWeeklyResults(S.profile.weekly ?? {})]);
}).catch(() => undefined);
(function dailyRollover() {
  const wait = Math.min(2 ** 31 - 1, Math.max(1000, nextDailyAt() - dailyNow() + 1500));
  setTimeout(() => {
    if (S.screen === 'records' && S.ui.recordsTab === 'leaderboard') { if (S.ui.boardKind === 'weekly') refreshWeekBoard(weekKey()); else refreshBoard(dailyKey()); }
    else if (S.screen === 'menu' || S.screen === 'records') render();
    dailyRollover();
  }, wait);
})();

// First launch: offer the training grounds.
if (!S.profile.onboarded) S.ui.modal = 'welcome';

// Hook for automated play-testing from the browser console / Playwright: always in dev, and in any build opened
// with ?e2e (the viewport suite in tests/e2e drives the production build this way).
if (import.meta.env.DEV || new URLSearchParams(location.search).has('e2e')) {
  (window as unknown as Record<string, unknown>).__dttm = { S, render, hint, hintQueue, scaleBreak, toast, diagReport, musicState, newRun, startHour, rollShop, BOSS_BY_ID, makeSpiritTile, SPIRIT_BY_ID, FORTUNES,
    // tests/e2e/backgrounds.e2e.ts: each backdrop scene drawn by the JS and the GPU renderer, side by side
    bg: { makeRenderer, makeGlBackground, paintingSource, sceneFor, COLLECTOR_SCENES, COLLECTOR_PAINTINGS },
    // tests/e2e/patch.e2e.ts: real screens patched into one another must come out exactly as freshly built
    patchPage,
    // tests/e2e/daily-share.e2e.ts: share codes and the Daily's day
    share: { encodeShare, decodeShare, runShareCode, LOCKABLE }, dailyKey };
}

startStreet();
startLoomBackground();
startMarketTextFit();

// Boot. The loading screen from index.html stays up while fonts, art and (in the desktop app) the music are loaded
// and decoded behind it (src/ui/boot.ts), so the menu that appears is already warm: on a Steam Deck the audio
// engine's start-up can otherwise stall the page for seconds. A timeout means nothing can keep the menu away.
function boot() {
  if (booted) return;
  booted = true;
  applyA11y();
  render();
  initUpdater(); // quiet background update checks from here on
  // Let the menu paint underneath, then fade the loading screen off it.
  requestAnimationFrame(() => requestAnimationFrame(hideBoot));
}
// Launch order: (1) an update check, which holds back the first screen only briefly; (2) the studio card, with
// loading already under way behind it, (3) the loading screen (until fonts, art and music are loaded), (4) the menu.
// The check goes on behind (2) and (3) when the network is slow, and a newer version found by the end of either installs on the loading screen and relaunches the app.
async function launch() {
  let found: Awaited<ReturnType<typeof checkAtLaunch>> = null;
  const check = checkAtLaunch().then((u) => { found = u; });
  const updateIfFound = async () => {
    const update = found;
    if (!update || booted) return;
    found = null; // one try: if the install fails, carry on to the menu
    document.getElementById('studio')?.remove();
    document.documentElement.classList.remove('pre');
    await applyAtLaunch(update);
  };
  await Promise.race([check, new Promise((r) => setTimeout(r, LAUNCH_HOLD_MS))]);
  await updateIfFound();
  document.documentElement.classList.remove('pre');
  const studio = runStudio();
  // The desktop app waits for the music to decode behind the loading screen. On the web the menu does not wait for it (the
  // hosted page carries the track inline: decoding it first would hold the menu back); it decodes once the menu is up.
  const loaded = runBoot(studio, inApp && HAS_MUSIC && S.ui.music ? [preloadMusic] : []);
  await studio;
  await updateIfFound();
  await loaded;
  await updateIfFound();
  if (!inApp && HAS_MUSIC && S.ui.music) setTimeout(() => { void preloadMusic(); }, 1500);
}
void launch().then(boot, boot);
// Safety net: a stuck load never keeps the menu away, but a real update download is allowed to finish.
setTimeout(function waitThenBoot() { if (isBootUpdating()) setTimeout(waitThenBoot, 1000); else boot(); }, 30000);

addEventListener('resize', () => requestAnimationFrame(fitPopovers));
