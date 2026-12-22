import { SATCHELS, SATCHEL_BY_ID, DEBTS } from '../game/satchels';
import { audioDiag } from './audio';
import { backdropStatus } from './pixel-bg';
import { canFullscreen, inApp, isHandheld } from './native';
import { isPhone, stageScale } from './stage';
import { touchUI } from './input';
import { COLOR_MODES, COLOR_ORDER } from './colorblind';
import { playtestMode, isPlaytestOwner, GAME_VERSION } from './playtest';
import { boardAvailable, boardConnecting, boardSource, boardPlayer, NAME_MAX } from './leaderboard';
import { seedHintHtml } from './seed-share';
import { runShareCode } from '../game/share';
import { BOSS_BY_ID as BOSSES_BY_ID } from '../game/bosses';
import { SPIRITS, SPIRIT_BY_ID } from '../game/spirits';
import { RECIPES } from '../game/evolutions';
import { TRINKETS, TRINKET_BY_ID } from '../game/trinkets';
import { BOSSES, BOSS_TIPS } from '../game/bosses';
import { FORTUNES } from '../game/fortunes';
import { SEALS, SEAL_IDS } from '../game/seals';
import { EDITIONS } from '../game/editions';
import { HOUR_NAMES, RECKONING_NAMES, NIGHTS } from '../game/run';
import { ledgerStatus } from '../game/ledger';
import { dailyKey, prevDailyKey, nextDailyAt, type DailyResult } from '../game/daily';
import { weekKey, prevWeekKey, nextWeekAt } from '../game/weekly';
import { ACHIEVEMENTS } from '../game/achievements';
import { fmt } from '../game/scoring';
import { loadRun, type Profile } from '../game/profile';
import { UNLOCKS, isUnlocked, unlockFor, unlockKey, unlockName, unlockGlyph, KIND_LABEL, type UnlockDef } from '../game/unlocks';
import type { Edition, Seal, Tile } from '../game/types';
import { S, type CollectionTab, type RecordsTab } from './store';
import { clothsTab } from './cloth';
import { g, tileHtml, spiritInfoHtml, trinketInfoHtml, fortuneInfoHtml, ENH_INFO, esc as escHtml } from './components';
import { moonArt, moonPath } from './icons';
import { talk as talkState, talkBubbleHtml, setReckoningPaid, setMenuGate, type TalkKey } from './moon-talk';
import { gateCtxFromProfile } from './dialogue-gates';
import { artIcon, artUrl, collectorPic } from './art';
import { LESSONS } from './tutorial';
import { CHALLENGES, CHALLENGE_UNLOCK_NIGHT, CHALLENGE_BY_ID } from '../game/challenges';

/** Small progress bar for an unlock condition, if it tracks progress. */
function progressHtml(u: UnlockDef, p: Profile): string {
  if (!u.progress) return '';
  const [cur, goal] = u.progress(p);
  return `<span class="u-prog"><i style="width:${Math.round((100 * cur) / goal)}%"></i></span><small class="u-num">${cur.toLocaleString()} / ${goal.toLocaleString()}</small>`;
}

/** Moon stickers showing the highest Debt won with a satchel (like stake stickers). */
function debtSticker(p: Profile, satchelId: string): string {
  const won = p.satchelWins[satchelId] ?? 0;
  if (!won) return '';
  return `<span class="sticker d${won}" title="Won with this satchel up to Debt ${won}">☾︎ ${won}</span>`;
}

function lockedCard(u: UnlockDef, p: Profile): string {
  return `<div class="info locked-card"><div class="info-head"><span class="info-glyph">⊘</span><div><b>Locked ${KIND_LABEL[u.kind]}</b><small>Unlock: ${u.cond}</small></div></div>${progressHtml(u, p)}</div>`;
}

function backBar(title: string): string {
  return `<header class="menu-bar"><button class="btn" data-act="menu">← Menu</button><h1>${title}</h1><span></span></header>`;
}

/** Row of the title menu: the whole row is the button, so it keeps its data-act. `big` draws its name as the one big button. */
function dawnItem(i: number, act: string, talk: TalkKey, name: string, note: string, opts: { primary?: boolean; big?: boolean; disabled?: boolean } = {}): string {
  return `<li><button class="dawn-item${opts.primary ? ' primary' : ''}${opts.big ? ' big-item' : ''}${i === talkState.idx ? ' cur' : ''}" data-act="${act}" data-idx="${i}" data-talk="${talk}"${opts.disabled ? ' aria-disabled="true"' : ''}><b>${name}</b><small>${note}</small></button></li>`;
}

/** Eight small moons, one per night: paid nights full, tonight lit gold, the rest waxing toward full. */
function nightMoons(night: number): string {
  return `<ol class="dawn-nights" aria-label="Night ${night} of ${NIGHTS}">${Array.from({ length: NIGHTS }, (_, i) => {
    const state = i + 1 < night ? 'done' : i + 1 === night ? 'now' : 'todo';
    const path = moonPath(state === 'todo' ? 0 : state === 'now' ? 0.55 : 1);
    return `<li class="${state}"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" class="dk"/>${path ? `<path d="${path}" class="lit"/>` : ''}</svg></li>`;
  }).join('')}</ol>`;
}

/** The Moon's ledger as two bars: interest accrued, and Satchels that have won. */
export function ledgerHtml(): string {
  const l = ledgerStatus(S.profile);
  const bar = (label: string, n: number, of: number) => `<div class="lg-row"><span>${label}</span><i><b style="width:${Math.min(100, Math.round((n / of) * 100))}%"></b></i><em>${Math.min(n, of)} / ${of}</em></div>`;
  return `<div class="ledger" aria-label="The Moon's ledger">${bar('Interest owed', l.interest, l.interestNeeded)}${bar('Satchels stamped', l.stamps, l.stampsNeeded)}</div>`;
}

/** The ledger as one short line (the victory screen has little spare room). */
export function ledgerSummary(): string {
  const l = ledgerStatus(S.profile);
  return l.due ? "The Moon's ledger is full." : `The Moon's ledger: interest ${Math.min(l.interest, l.interestNeeded)}/${l.interestNeeded} · Satchels ${Math.min(l.stamps, l.stampsNeeded)}/${l.stampsNeeded}`;
}

/** A line under the ledger bars: what the Moon is waiting for. */
export function ledgerNote(): string {
  const l = ledgerStatus(S.profile);
  return l.paid ? 'The ledger is closed. The Moon is paid in full.'
    : l.due ? 'The bars are full. Win a run and the Moon comes to collect.'
    : 'Every win adds interest, and the first win with each Satchel adds more.';
}

/** The ledger in a few words, for the Records item on the title screen. */
function ledgerWords(): string {
  const l = ledgerStatus(S.profile);
  return l.paid ? 'Moon paid' : l.due ? 'the Moon waits' : `ledger ${Math.min(l.interest, l.interestNeeded)}/${l.interestNeeded}`;
}

export function menuView(): string {
  const saved = loadRun();
  const p = S.profile;
  setReckoningPaid(!!p.reckoningWon);
  // What the Moon may know: the profile, and the saved run when there is one (no run: no night, so the player may be a newcomer).
  setMenuGate({ ...gateCtxFromProfile(p), ...(saved ? { night: saved.night, hour: saved.hour, reckoning: !!saved.reckoning } : {}) });
  const lessonsLeft = LESSONS.length - p.lessonsDone.length;
  const unlocked = UNLOCKS.filter((u) => p.unlocks.includes(unlockKey(u))).length;
  const chOpen = p.furthestNight >= CHALLENGE_UNLOCK_NIGHT;
  let i = 0;
  const items = [
    saved ? dawnItem(i++, 'continue', 'continue', 'Continue', saved.reckoning ? `The Reckoning · ${RECKONING_NAMES[saved.hour]}` : `Night ${saved.night} · ${HOUR_NAMES[saved.hour]}`, { primary: true }) : '',
    dawnItem(i++, 'setup', 'new', 'New Run', 'satchel & Debt', { primary: !saved, big: true }),
    dawnItem(i++, 'daily', 'daily', 'Daily Moon', dailyNote(p)),
    dawnItem(i++, 'weekly', 'weekly', 'Endless Week', weeklyNote(p)),
    dawnItem(i++, 'challenges', chOpen ? 'challengesOpen' : 'challengesLocked', 'Challenges', chOpen ? `${p.challengesWon.length}/${CHALLENGES.length} won` : `reach Night ${CHALLENGE_UNLOCK_NIGHT} to unlock`, { disabled: !chOpen }),
    dawnItem(i++, 'training', 'training', 'Training', lessonsLeft > 0 ? `${lessonsLeft} lesson${lessonsLeft > 1 ? 's' : ''} to go` : 'all lessons complete ✓'),
    dawnItem(i++, 'collection', 'collection', 'Collection', `${unlocked}/${UNLOCKS.length} unlocked`),
    dawnItem(i++, 'records', 'records', 'Records', `${p.runs} runs · ${p.wins} wins${p.wins > 0 ? ` · ${ledgerWords()}` : ''}`),
    dawnItem(i++, 'help', 'rules', 'Rules', 'how a night is played'),
  ].join('');
  const boss = saved ? BOSSES_BY_ID[saved.bossId] : undefined;
  const status = saved ? `<aside class="dawn-status" aria-label="Saved run">
      ${nightMoons(saved.night)}
      <dl>
        <div><dt>Tithe</dt><dd>${fmt(saved.target)}</dd></div>
        <div><dt>Collector</dt><dd>${boss ? boss.name : '—'}</dd></div>
        <div><dt>Satchel</dt><dd>${SATCHEL_BY_ID[saved.satchelId]?.name ?? ''}</dd></div>
      </dl>
    </aside>` : '';
  return `<div class="dawn-wrap">
    <canvas class="night-back" aria-hidden="true"></canvas>
    ${moonArt(p.reckoningWon ? 'title_paid' : 'title', 'night-moon')}
    <canvas class="night-front" aria-hidden="true"></canvas>
    <div class="screen title dawn${saved ? ' has-run' : ''}">
    <div class="dawn-main">
      <h1 class="dawn-head">${artUrl('logo', 'title') ? `<img class="title-logo" src="${artUrl('logo', 'title')}" alt="Debt to the Moon" draggable="false">` : 'Debt to the <span>Moon</span>'}</h1>
      <nav class="dawn-nav" aria-label="Main menu" data-night>
        <ul class="dawn-list">${items}</ul>
        ${playtestMode() === 'on' ? '<button class="btn fb-menu" data-act="feedback">✎ Send feedback</button>' : ''}
      </nav>
    </div>
    <div class="dawn-side">
      <div class="night-moon-space" data-night></div>
      ${talkBubbleHtml(saved?.night ?? 1)}
      ${status}
    </div>
    <div class="dawn-foot">
      <button class="btn" data-act="settings" data-from="menu">⚙ Settings</button>
      ${inApp ? '<button class="btn quit-btn" data-act="quit">Quit</button>' : ''}
      <p class="fine"><span class="ver">${GAME_VERSION}</span> <span class="kbd-only">· keyboard: ↑ ↓ Enter in the menu · 1–9 select · Q W E / A S D / Z X C place · B burn · Space tally${inApp ? ' · Esc leaves fullscreen' : ''}</span></p>
    </div>
  </div></div>`;
}

export function challengesView(): string {
  const p = S.profile;
  const cards = CHALLENGES.map((c) => {
    const won = p.challengesWon.includes(c.id);
    // The icon, name and Play share a header row, so the rules below get the card's full width (seven cards fit on the
    // stage in two rows of four; see html.staged .lessons.challenges).
    return `<li class="lesson challenge ${won ? 'won' : ''}">
      <div class="ch-head">
        <span class="ch-glyph">${artIcon('challenge', c.id, g(c.glyph))}</span>
        <b>${c.name}${won ? ' <span class="ch-won">✓ won</span>' : ''}</b>
        <button class="btn primary" data-act="start-challenge" data-id="${c.id}">Play</button>
      </div>
      <div class="ch-body">
        <p>${c.blurb}</p>
        <ul>${c.rules.map((r) => `<li>${r}</li>`).join('')}</ul>
        <small class="muted">${SATCHEL_BY_ID[c.satchelId].name} · Debt 1</small>
      </div>
    </li>`;
  }).join('');
  return `<div class="screen menu-screen challenges-screen">
    ${backBar('Challenges')}
    <section class="training">
      <p class="sub">Fixed rules that bend one part of the game hard. Each is played at Debt 1 with a set satchel. Wins here don't unlock Debts, but they are kept in your Records.</p>
      <ol class="lessons challenges">${cards}</ol>
    </section>
  </div>`;
}

/** Name of a challenge for history rows. */
export function challengeName(id?: string): string {
  return id ? CHALLENGE_BY_ID[id]?.name ?? '' : '';
}

/** New Run: a peddler's cabinet. Open satchels glow in lit niches, locked ones wait in the dark, and the one being looked
 *  at stands large on the counter (its niche empty). The wood and light are drawn by ui/night-sky.ts, to fit the boxes here. */
export function setupView(): string {
  const p = S.profile;
  const st = S.ui.setup;
  const peek = S.ui.setupPeek ? SATCHELS.find((s) => s.id === S.ui.setupPeek) : null;
  const shown = peek ?? SATCHEL_BY_ID[st.satchelId] ?? SATCHELS[0];
  const niches = SATCHELS.map((s) => {
    const open = isUnlocked(p, 'satchel', s.id);
    const u = unlockFor('satchel', s.id);
    const [cur, goal] = u?.progress?.(p) ?? [];
    // Locked satchels can be picked out too, to read how to unlock them; Begin starts with the last open one chosen.
    const cls = ['satchel', !open && 'locked', open && st.satchelId === s.id && 'chosen', S.ui.setupPeek === s.id && 'peek', s === shown && 'shown'].filter(Boolean).join(' ');
    return `<button class="${cls}" data-act="${open ? 'pick-satchel' : 'peek-satchel'}" data-id="${s.id}" aria-pressed="${open && st.satchelId === s.id}" title="${open ? escHtml(s.name) : 'Locked'}">
      <span class="sat-pic">${artIcon('satchel', s.id, g(s.glyph))}</span>
      ${open ? debtSticker(p, s.id) : `<small aria-hidden="true">${u?.cond ?? ''}</small>`}
      <span class="sr-only">${open ? `${s.name}. ${s.desc}` : `??? Locked: ${u?.cond ?? ''}${goal ? `. ${cur} / ${goal}` : ''}`}</span>
    </button>`;
  }).join('');
  const drawers = '<i class="drawer" aria-hidden="true"></i>'.repeat(3);
  const shownOpen = isUnlocked(p, 'satchel', shown.id);
  const shownUnlock = unlockFor('satchel', shown.id);
  const begins = SATCHEL_BY_ID[st.satchelId];
  const satchelDetail = `<div class="satchel-detail${shownOpen ? '' : ' locked'}">
      <div class="sat-text">
        <b>${shownOpen ? shown.name : '??? · Locked'}</b>
        <p>${shownOpen ? shown.desc : `Unlock: ${shownUnlock?.cond ?? ''}`}</p>
        ${!shownOpen && shownUnlock ? progressHtml(shownUnlock, p) : ''}
        ${!shownOpen && begins ? `<small>Begin takes the ${begins.name}.</small>` : ''}
      </div>
      <div class="sat-space" data-night><span class="sat-big">${artIcon('satchel', shown.id, g(shown.glyph))}</span></div>
    </div>`;
  const debts = DEBTS.map((d) => {
    const open = d.level <= p.maxDebt;
    return `<button class="debt ${open ? '' : 'locked'} ${st.debt === d.level ? 'chosen' : ''}" ${open ? `data-act="pick-debt" data-lv="${d.level}" aria-pressed="${st.debt === d.level}"` : 'disabled'} title="${d.name}: ${d.desc}">
      <b>${d.level}</b><span class="sr-only">${open ? d.name : 'Locked'}</span></button>`;
  }).join('');
  const rulesTo = (level: number) => {
    const list = DEBTS.filter((d) => d.level <= level && d.level > 1);
    return list.length ? list.map((d) => `<span>• ${d.desc}</span>`).join(' ') : '<span>No extra rules.</span>';
  };
  // The box is as tall as the rules of the highest Debt open, so choosing a Debt never moves anything.
  const debtRules = `<div class="debt-rules"><p><b>${DEBTS[st.debt - 1]?.name ?? ''}</b> ${rulesTo(st.debt)}</p><p class="sizer" aria-hidden="true"><b>${DEBTS[p.maxDebt - 1]?.name ?? ''}</b> ${rulesTo(p.maxDebt)}</p></div>`;
  return `<div class="screen menu-screen setup-screen">
    <canvas class="night-back" aria-hidden="true"></canvas>
    ${backBar('New Run')}
    <section class="setup">
      <div class="cabinet">
        <h2 class="sr-only">Choose a Satchel</h2>
        <div class="satchels" data-night>${niches}${drawers}</div>
        <p class="sub">Win with a satchel to unlock a new one. The ☾ sticker shows the highest Debt you have won with it.</p>
      </div>
      <div class="stall">
        ${satchelDetail}
        <div class="counter" data-night>
          <h2 class="sr-only">Choose your Debt</h2>
          <div class="debts"><span class="debt-label" aria-hidden="true">Debt</span>${debts}</div>
          ${debtRules}
          <div class="setup-go">
            <input id="seedInput" placeholder="Seed or share code, or @MOON to practice" aria-label="Seed or share code, or @MOON to practice" maxlength="32" spellcheck="false" autocomplete="off" value="${escHtml(S.ui.seedInput)}" />
            <button class="btn primary big" data-act="start">Begin the Night →</button>
          </div>
          <p id="seedHint" class="seed-hint" aria-live="polite">${seedHintHtml(p, S.ui.seedInput)}</p>
        </div>
      </div>
    </section>
  </div>`;
}

/** Chips, Mult, scoring order, enhancements, editions and economy at a glance. On the stage it opens in a window. */
export function quickRefHtml(): string {
  return `<div class="ref">
        <h2>Quick Reference</h2>
        <div class="ref-grid">
          <div><h4>Scoring order</h4><ol class="small">
            <li>Lines in order: rows, columns, diagonals</li>
            <li>Pattern Chips & Mult added</li>
            <li>Each tile: number, enhancement, edition, its ability, nearby spirits, trinkets</li>
            <li>Spirits held in hand</li><li>Spirits on the Loom</li><li>Trinkets, left to right</li></ol></div>
          <div><h4>Enhancements</h4><ul class="small">${(['gilded', 'inked', 'ember', 'glass', 'lucky', 'iron', 'rooted'] as const).map((e) => `<li><b>${ENH_INFO[e].label}</b> — ${ENH_INFO[e].desc}</li>`).join('')}</ul></div>
          <div><h4>Editions</h4><ul class="small">${(['gilt', 'lacquer', 'moonlit', 'eclipse'] as Edition[]).map((e) => `<li><b>${EDITIONS[e].name}</b> — tile: ${EDITIONS[e].tileDesc} trinket: ${EDITIONS[e].trinketDesc}</li>`).join('')}</ul></div>
          <div><h4>Economy</h4><ul class="small"><li>Rounds pay $3 / $4 / $6</li><li>+$1 per unused Tally</li><li>Interest: $1 per $5 held, max $5</li><li>Tithe due after every Collector</li></ul></div>
        </div>
      </div>`;
}

export function trainingView(): string {
  const done = new Set(S.profile.lessonsDone);
  const nextIdx = LESSONS.findIndex((l) => !done.has(l.id));
  const items = LESSONS.map((l, i) => `<li class="lesson ${done.has(l.id) ? 'done' : ''} ${i === nextIdx ? 'next' : ''}">
      <span class="ln">${done.has(l.id) ? '✓' : i + 1}</span>
      <div><b>${l.title}</b><p>${l.blurb}</p></div>
      <button class="btn ${i === nextIdx ? 'primary' : ''}" data-act="start-lesson" data-id="${l.id}">${done.has(l.id) ? 'Replay' : 'Start'}</button>
    </li>`).join('');
  return `<div class="screen menu-screen training-screen">
    ${backBar('Training Grounds')}
    <section class="training">
      <p class="sub">Short hands-on lessons with a guide. Each uses a fixed setup so you can focus on one idea. Replay any of them whenever you like — nothing here affects your runs.</p>
      <ol class="lessons">${items}</ol>
      <button class="btn quick-ref-btn" data-act="quick-ref">Quick Reference</button>
      <div class="ref-inline">${quickRefHtml()}</div>
    </section>
  </div>`;
}

/** One thing in the Collection's cabinet: it stands on a shelf, and is shown large with its details when picked. */
interface BinderEntry { key: string; icon: string; name: string; sub: string; cls: string; mark?: string; detail: () => string }

const upright = () => !document.documentElement.classList.contains('staged') && window.innerWidth <= 760;

/** Shelves and places per shelf: a page always fits the screen, so nothing scrolls (an upright phone scrolls a little). */
function cabinetShape(): [rows: number, cols: number] {
  if (upright()) return [4, 4];
  return [document.documentElement.classList.contains('stage-small') ? 3 : 4, 6];
}

/** Rows and columns of goals on a page. */
function goalShape(): [rows: number, cols: number] {
  if (upright()) return [10, 1];
  const c = document.documentElement.classList;
  return [c.contains('stage-small') ? (c.contains('phone') ? 3 : 4) : 6, 2];
}

/** A size for 256px art that is a whole power of two of it in device pixels, at most `max` screen px (never under
 *  `min` device px), given back in layout px. */
function artSize(max: number, min: number): number {
  const dpr = window.devicePixelRatio || 1;
  let n = min;
  while (n * 2 <= max * dpr && n < 1024) n *= 2;
  return n / dpr / stageScale();
}

function pager(page: number, pages: number): string {
  if (pages <= 1) return '';
  return `<nav class="binder-pager">
    <button class="btn mini-btn" data-act="col-page" data-n="${page - 1}" ${page <= 0 ? 'disabled' : ''}>‹ Prev</button>
    <span>Page ${page + 1} of ${pages}</span>
    <button class="btn mini-btn" data-act="col-page" data-n="${page + 1}" ${page >= pages - 1 ? 'disabled' : ''}>Next ›</button>
  </nav>`;
}

/** The win sticker standing by an item on its shelf. */
const winMark = (won = 0) => (won ? `<i class="bi-mark" aria-hidden="true">☾︎ ${won}</i>` : '');

/** A Collection card's second line, with its win sticker once it has one. */
const wonSub = (label: string, won = 0) => (won ? `${label} · ☾︎ ${won}` : label);

/** Unlocks and Achievements are lists: every goal is read at a glance, with what it takes and how far along it is. */
function goalRow(icon: string, group: string, name: string, cond: string, prog: string, state: string, cls: string): string {
  return `<li class="goal ${cls}"><span class="goal-pic" aria-hidden="true">${icon}</span><div class="goal-text"><small>${group}</small><b>${name}</b><p>${cond}</p>${prog ? `<div class="goal-prog">${prog}</div>` : ''}</div>${state ? `<span class="goal-state">${state}</span>` : ''}</li>`;
}

function goalRows(tab: 'unlocks' | 'achievements', p: Profile): string[] {
  if (tab === 'achievements') {
    return ACHIEVEMENTS.map((a) => {
      const got = (p.achievements ?? []).includes(a.id);
      if (a.secret && !got) return goalRow('?', a.group, '???', 'Secret achievement. Keep playing and you may stumble on it.', '', '', 'mystery');
      const pr = !got && a.progress ? a.progress(p) : null;
      const prog = pr ? `<span class="u-prog"><i style="width:${Math.round((100 * pr[0]) / pr[1])}%"></i></span><small class="u-num">${pr[0]} / ${pr[1]}</small>` : '';
      return goalRow(artIcon('achievement', a.id, g(a.glyph)), a.group, a.name, a.desc, prog, got ? 'Earned' : '', got ? 'done' : 'unmet');
    });
  }
  return (['satchel', 'spirit', 'trinket', 'kit'] as const).flatMap((k) => UNLOCKS.filter((u) => u.kind === k)).map((u) => {
    const done = p.unlocks.includes(unlockKey(u));
    const fallback = done ? g(unlockGlyph(u)) : '?';
    return goalRow(u.kind === 'kit' ? fallback : artIcon(u.kind, u.id, fallback), KIND_LABEL[u.kind], done ? unlockName(u) : '???', u.cond, done ? '' : progressHtml(u, p), done ? 'Unlocked' : 'Locked', done ? 'done' : 'locked');
  });
}

const mysteryDetail = (label: string, hint = 'Not yet found. Come across it in a run to add it here.') =>
  `<div class="info mystery-info"><div class="info-head"><span class="info-glyph">?</span><div><b>???</b><small>${label}</small></div></div><p>${hint}</p></div>`;

/** Records: the five biggest Tallies, each with a button that prints its card (ui/tally-card.ts). */
function topTalliesHtml(p: Profile): string {
  const list = p.topTallies ?? [];
  if (!list.length) return '';
  const rows = list.map((t, i) => `<tr><td>${i + 1}</td><td class="num">${fmt(t.total)}</td><td>Night ${t.night}</td><td>${t.daily ? 'Daily Moon' : t.weekly ? 'Endless Week' : `Debt ${t.debt}`}</td><td>${t.date}</td><td><button class="btn bt-card-btn" data-act="tally-card" data-i="${i}">Print card</button></td></tr>`).join('');
  return `<section class="top-tallies"><h3>Biggest Tallies</h3><div class="tt-wrap"><table class="rec-table"><tr><th>#</th><th>Tally</th><th>When</th><th>Run</th><th>Date</th><th></th></tr>${rows}</table></div></section>`;
}

function collectionEntries(tab: Exclude<CollectionTab, 'unlocks' | 'achievements'>, p: Profile): BinderEntry[] {
  // Seals, Editions and Enhancements stand as a 5 of Moons wearing them (the plain tile's shape until found).
  const demoTile = (enh: Tile['enh'] = 'none', edition: Edition = 'base', seal?: Seal) =>
    tileHtml({ id: 0, suit: 'moon', rank: 5, enh, edition, seal }).replace(/ data-tip="[^"]*"/, '');
  if (tab === 'spirits') {
    return (['common', 'uncommon', 'rare', 'legendary'] as const).flatMap((rar) => SPIRITS.filter((s) => s.rarity === rar).map((s): BinderEntry => {
      const label = `${rar[0].toUpperCase()}${rar.slice(1)} Spirit Tile`;
      if (!isUnlocked(p, 'spirit', s.id)) { const u = unlockFor('spirit', s.id)!; return { key: s.id, icon: artIcon('spirit', s.id, '?'), name: 'Locked', sub: label, cls: 'locked', detail: () => lockedCard(u, p) }; }
      if (!p.seen.spirits.includes(s.id)) return { key: s.id, icon: artIcon('spirit', s.id, '?'), name: '???', sub: rar, cls: 'mystery', detail: () => mysteryDetail(label) };
      return { key: s.id, icon: artIcon('spirit', s.id, g(s.glyph)), name: s.name, sub: wonSub(rar, p.itemWins.spirits[s.id]), mark: winMark(p.itemWins.spirits[s.id]), cls: `rar-${rar}`, detail: () => `<div class="lv-toggle">Level: ${[1, 2, 3].map((l) => `<button class="mini ${l === S.ui.collectionLevel ? 'on' : ''}" data-act="col-level" data-lv="${l}">Lv ${l}</button>`).join('')}</div>${spiritInfoHtml(s, S.ui.collectionLevel, 'base')}` };
    })).concat(RECIPES.map((r): BinderEntry => {
      // Evolutions sit after the legendaries: found, a silhouette with a clue (both halves owned), or unknown.
      const d = SPIRIT_BY_ID[r.into];
      const halves = `${SPIRIT_BY_ID[r.spirit].name} (level 3) + ${TRINKET_BY_ID[r.trinket].name}, held at dawn`;
      if (p.seen.evolutions.includes(r.into)) return { key: r.into, icon: artIcon('spirit', r.into, g(d.glyph)), name: d.name, sub: 'Evolution', cls: 'rar-evolved', detail: () => `${spiritInfoHtml(d, 3, 'base')}<p class="evo-recipe">${halves}</p>` };
      if (p.seen.owned.includes(r.spirit) && p.seen.owned.includes(r.trinket)) return { key: r.into, icon: artIcon('spirit', r.into, '?'), name: '???', sub: 'Evolution', cls: 'mystery evo-shadow', detail: () => mysteryDetail('Evolution', `You have owned both halves of this one: ${r.hint}. Hold both at dawn, with the Spirit at level 3.`) };
      return { key: r.into, icon: '?', name: '???', sub: 'Evolution', cls: 'mystery', detail: () => mysteryDetail('Evolution', 'A level 3 Spirit Tile and the right trinket, both held at dawn, fuse into this. Own both halves to see a clue.') };
    }));
  }
  if (tab === 'trinkets') {
    return TRINKETS.map((t): BinderEntry => {
      if (!isUnlocked(p, 'trinket', t.id)) { const u = unlockFor('trinket', t.id)!; return { key: t.id, icon: artIcon('trinket', t.id, '?'), name: 'Locked', sub: 'Trinket', cls: 'locked', detail: () => lockedCard(u, p) }; }
      if (!p.seen.trinkets.includes(t.id)) return { key: t.id, icon: artIcon('trinket', t.id, '?'), name: '???', sub: 'Trinket', cls: 'mystery', detail: () => mysteryDetail('Trinket') };
      const pw = p.itemWins.pawned?.[t.id];
      return { key: t.id, icon: artIcon('trinket', t.id, g(t.glyph)), name: t.name, sub: wonSub('Trinket', p.itemWins.trinkets[t.id]) + (pw ? ' · pawned' : ''), mark: winMark(p.itemWins.trinkets[t.id]), cls: pw ? 'pawn-won' : '', detail: () => trinketInfoHtml({ id: t.id, edition: 'base' }, null) };
    });
  }
  if (tab === 'collectors') {
    return BOSSES.map((b): BinderEntry => {
      const met = p.seen.bosses.includes(b.id);
      const sub = b.finale ? 'Final Collector' : 'Collector';
      return { key: b.id, icon: collectorPic(b.id, g(b.glyph), 'sm'), name: met ? b.name : '???', sub, cls: met ? '' : 'mystery',
        detail: () => met ? `<div class="info"><div class="info-head"><span class="info-glyph boss-g">${collectorPic(b.id, g(b.glyph), 'lg')}</span><div><b>${b.name}</b><small>${b.finale ? 'Final Collector · Night 8' : 'Collector'}</small></div></div><p>${b.desc}</p>${BOSS_TIPS[b.id] ? `<p class="muted small">${BOSS_TIPS[b.id]}</p>` : ''}</div>` : mysteryDetail(sub, 'Not yet met. Every Night ends with a Collector.') };
    });
  }
  if (tab === 'fortunes') {
    const seals = SEAL_IDS.map((k): BinderEntry => p.seen.seals.includes(k)
      ? { key: `seal-${k}`, icon: demoTile('none', 'base', k), name: SEALS[k].name, sub: 'Wax Seal', cls: '', detail: () => `<div class="info"><b>${SEALS[k].name}</b><small class="kind">Wax Seal</small><p>${SEALS[k].desc}</p></div>` }
      : { key: `seal-${k}`, icon: demoTile(), name: '???', sub: 'Wax Seal', cls: 'mystery', detail: () => mysteryDetail('Wax Seal') });
    const fortunes = FORTUNES.map((f): BinderEntry => p.seen.fortunes.includes(f.id)
      ? { key: f.id, icon: artIcon('fortune', f.id, g(f.glyph)), name: f.name, sub: 'Fortune', cls: '', detail: () => fortuneInfoHtml(f) }
      : { key: f.id, icon: artIcon('fortune', f.id, '?'), name: '???', sub: 'Fortune', cls: 'mystery', detail: () => mysteryDetail('Fortune') });
    return [...seals, ...fortunes];
  }
  if (tab === 'variants') {
    const eds = (['gilt', 'lacquer', 'moonlit', 'eclipse'] as Edition[]).map((e): BinderEntry => p.seen.editions.includes(e)
      ? { key: `ed-${e}`, icon: demoTile('none', e), name: EDITIONS[e].name, sub: 'Edition', cls: '', detail: () => `<div class="info"><b>${EDITIONS[e].name}</b><small class="kind">Edition</small><p>On a tile: ${EDITIONS[e].tileDesc}</p><p>On a trinket: ${EDITIONS[e].trinketDesc}</p></div>` }
      : { key: `ed-${e}`, icon: demoTile(), name: '???', sub: 'Edition', cls: 'mystery', detail: () => mysteryDetail('Edition') });
    const enhs = (['gilded', 'inked', 'ember', 'glass', 'lucky', 'iron', 'rooted'] as const).map((e): BinderEntry => p.seen.enhancements.includes(e)
      ? { key: `enh-${e}`, icon: demoTile(e), name: ENH_INFO[e].label, sub: 'Enhancement', cls: '', detail: () => `<div class="info"><b>${ENH_INFO[e].label}</b><small class="kind">Enhancement</small><p>${ENH_INFO[e].desc}</p></div>` }
      : { key: `enh-${e}`, icon: demoTile(), name: '???', sub: 'Enhancement', cls: 'mystery', detail: () => mysteryDetail('Enhancement') });
    return [...eds, ...enhs];
  }
  // satchels
  return SATCHELS.map((s): BinderEntry => {
    if (!isUnlocked(p, 'satchel', s.id)) return { key: s.id, icon: artIcon('satchel', s.id, '?'), name: '???', sub: 'Satchel', cls: 'mystery', detail: () => mysteryDetail('Satchel', `Unlock: ${unlockFor('satchel', s.id)?.cond ?? 'keep playing'}`) };
    return { key: s.id, icon: artIcon('satchel', s.id, g(s.glyph)), name: s.name, sub: p.satchelWins[s.id] ? `Won to Debt ${p.satchelWins[s.id]}` : 'Satchel', mark: winMark(p.satchelWins[s.id]), cls: '',
      detail: () => `<div class="info">${debtSticker(p, s.id)}<div class="info-head"><span class="info-glyph">${artIcon('satchel', s.id, g(s.glyph))}</span><div><b>${s.name}</b><small>${p.satchelWins[s.id] ? `Won up to Debt ${p.satchelWins[s.id]}` : 'Unlocked · not yet won'}</small></div></div><p>${s.desc}</p></div>` };
  });
}

export function collectionView(): string {
  const p = S.profile;
  const tab = S.ui.collectionTab;
  const tabs: [CollectionTab, string, number, number, string][] = [
    ['unlocks', 'Unlocks', UNLOCKS.filter((u) => p.unlocks.includes(unlockKey(u))).length, UNLOCKS.length, 'unlocked'],
    ['achievements', 'Achievements', ACHIEVEMENTS.filter((a) => (p.achievements ?? []).includes(a.id)).length, ACHIEVEMENTS.length, 'earned'],
    ['spirits', 'Spirit Tiles', p.seen.spirits.length, SPIRITS.length, 'found'],
    ['trinkets', 'Trinkets', p.seen.trinkets.filter((id) => !TRINKET_BY_ID[id]?.retired).length, TRINKETS.length, 'found'],
    ['collectors', 'Collectors', p.seen.bosses.filter((id) => BOSSES.some((b) => b.id === id)).length, BOSSES.length, 'met'],
    ['fortunes', 'Fortunes & Seals', p.seen.fortunes.filter((id) => FORTUNES.some((f) => f.id === id)).length + p.seen.seals.length, FORTUNES.length + SEAL_IDS.length, 'found'],
    ['variants', 'Editions & Enhancements', p.seen.editions.length + p.seen.enhancements.length, 11, 'found'],
    ['satchels', 'Satchels', SATCHELS.filter((s) => isUnlocked(p, 'satchel', s.id)).length, SATCHELS.length, 'unlocked'],
  ];
  const [, title, have, total, word] = tabs.find(([id]) => id === tab)!;
  const note = tab === 'achievements' ? "Milestones only: they don't unlock anything." : tab === 'unlocks' ? 'Wins and milestones unlock new satchels, Spirit Tiles and trinkets for every future run.' : '';

  const head = `<header class="cab-head"><h2>${title}</h2><span>${have} of ${total} ${word}</span>${note ? `<p>${note}</p>` : ''}</header>`;
  const pageOf = (n: number, per: number): [number, number] => { const pages = Math.max(1, Math.ceil(n / per)); return [Math.min(S.ui.collectionPage, pages - 1), pages]; };
  let body: string;
  if (tab === 'unlocks' || tab === 'achievements') {
    const goals = goalRows(tab, p);
    const [rows, cols] = goalShape();
    const per = rows * cols;
    const [page, pages] = pageOf(goals.length, per);
    body = `<div class="binder goals" style="--cols:${cols};--rows:${rows};--item:${artSize(64 * Math.min(1, stageScale()), 32)}px">${head}<ul class="goal-list">${goals.slice(page * per, page * per + per).join('')}</ul>${pager(page, pages)}</div>`;
  } else {
    const entries = collectionEntries(tab, p);
    const [rows, cols] = cabinetShape();
    const per = rows * cols;
    const [page, pages] = pageOf(entries.length, per);
    const shown = entries.slice(page * per, page * per + per);
    const pick = shown.find((e) => e.key === S.ui.collectionPick) ?? shown[0];
    const item = (e: BinderEntry) => `<button class="binder-item ${e.cls} ${e === pick ? 'picked' : ''}" data-act="col-pick" data-id="${e.key}" aria-pressed="${e === pick}"><span class="bi-icon" aria-hidden="true">${e.icon}</span>${e.mark ?? ''}<span class="bi-name"><b>${e.name}</b> <small>${e.sub}</small></span></button>`;
    const shelves = Array.from({ length: rows }, (_, r) => `<div class="cab-shelf">${shown.slice(r * cols, (r + 1) * cols).map(item).join('')}</div>`).join('');
    const short = window.innerHeight < 720 || upright();
    const size = `--item:${artSize(short ? 88 : 128, 64)}px;--hero:${artSize(upright() ? 176 : Math.min(256, window.innerHeight * 0.36), 128)}px;--cols:${cols};--rows:${rows}`;
    body = `<div class="binder" style="${size}">
      ${head}
      <div class="binder-grid">${shelves}</div>
      <aside class="binder-detail">${pick ? `<div class="cab-hero ${pick.cls}" aria-hidden="true">${pick.icon}</div>${pick.detail()}` : ''}</aside>
      ${pager(page, pages)}
    </div>`;
  }
  return `<div class="screen menu-screen collection-screen">
    ${backBar('Collection')}
    <nav class="tabs">${tabs.map(([id, name, n, of]) => `<button class="tab ${tab === id ? 'on' : ''}" data-act="col-tab" data-id="${id}">${name} ${n}/${of}</button>`).join('')}</nav>
    <section class="collection">${body}</section>
  </div>`;
}

/** "Night 3 · Midnight" or "Won", for a daily result. */
export function dailyReach(d: Pick<DailyResult, 'won' | 'night' | 'hour'>): string {
  return d.won ? 'Won ✓' : `Night ${d.night} · ${HOUR_NAMES[d.hour]}`;
}

export function prettyDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/** When the next Daily Moon rises (00:00 UTC), on this player's clock: "4 PM", or "5:30 AM" where the hour is split. */
export function nextDailyTime(): string {
  const at = new Date(nextDailyAt());
  return at.toLocaleTimeString(undefined, at.getMinutes() ? { hour: 'numeric', minute: '2-digit' } : { hour: 'numeric' });
}

function dailyNote(p: Profile): string {
  const key = dailyKey();
  const best = p.daily?.[key];
  return best ? `${prettyDay(key)} · best ${dailyReach(best)} · ${best.attempts} ${best.attempts === 1 ? 'try' : 'tries'}` : `${prettyDay(key)} · same seed for all · new at ${nextDailyTime()}`;
}

/** The Endless Week's line on the title screen: your best Tally this week, or when the week turns over. */
function weeklyNote(p: Profile): string {
  const best = p.weekly?.[weekKey()];
  if (best) return `best Tally ${fmt(best.bestTally)} · ${best.attempts} ${best.attempts === 1 ? 'try' : 'tries'}`;
  const days = Math.max(1, Math.ceil((nextWeekAt() - Date.now()) / 864e5));
  return `biggest Tally wins · ${days} ${days === 1 ? 'day' : 'days'} left`;
}

/** "Dec 7 – 13": a week, by its Monday. */
export function prettyWeek(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const a = new Date(y, m - 1, d), b = new Date(y, m - 1, d + 6);
  const mon = (x: Date) => x.toLocaleDateString(undefined, { month: 'short' });
  return mon(a) === mon(b) ? `${mon(a)} ${a.getDate()} – ${b.getDate()}` : `${prettyDay(key)} – ${mon(b)} ${b.getDate()}`;
}

/** How far an Endless Week run got: "Night 6", or "Endless · Night 11". */
export const weekReach = (night: number) => (night > NIGHTS ? `Endless · N${night}` : `Night&nbsp;${night}`);

/** Records › Leaderboards: the Daily Moon or the Endless Week. */
function boardKindPick(): string {
  const k = S.ui.boardKind;
  return `<nav class="board-kind" aria-label="Which leaderboard">
    <button class="mini ${k === 'daily' ? 'on' : ''}" data-act="board-kind" data-kind="daily" aria-pressed="${k === 'daily'}">Daily Moon</button>
    <button class="mini ${k === 'weekly' ? 'on' : ''}" data-act="board-kind" data-kind="weekly" aria-pressed="${k === 'weekly'}">Endless Week</button>
  </nav>`;
}

/** The shared Endless Week board for S.ui.wboardWeek: top 10, plus your own row if you are further down. */
export function weekBoardHtml(weeks = false): string {
  if (!boardAvailable()) return '';
  const b = S.ui.wboard;
  const now = weekKey();
  const week = S.ui.wboardWeek || now;
  const isNow = week === now;
  const count = Array.isArray(b) && S.ui.wboardTotal ? ` · ${S.ui.wboardTotal} ${S.ui.wboardTotal === 1 ? 'player' : 'players'}` : '';
  const pick = weeks ? `<span class="board-days">
      <button class="mini ${isNow ? 'on' : ''}" data-act="wboard-week" data-week="now" aria-pressed="${isNow}">This week</button>
      <button class="mini ${week === prevWeekKey(now) ? 'on' : ''}" data-act="wboard-week" data-week="prev" aria-pressed="${week === prevWeekKey(now)}">Last week</button>
    </span>` : '';
  const head = `<h3 class="board-head">Endless Week · ${prettyWeek(week)}${count} ${pick}<button class="mini" data-act="board-refresh">Refresh</button></h3>`;
  if (!b || b === 'loading') return `${head}<p class="muted">Loading…</p>`;
  if (b === 'error') return `${head}<p class="muted">Couldn't reach the leaderboard right now. Your result is kept and sent when it can be.</p>`;
  if (!b.length) return `${head}<p class="muted">${isNow ? 'No one has posted a Tally this week yet. One seed all week: win the eight nights, keep weaving, and your biggest Tally goes here.' : 'No one played that week.'}</p>`;
  const row = (r: (typeof b)[number], i: number) => `<tr class="${r.you ? 'you' : ''}"><td>${r.rank ?? i + 1}</td><td>${escHtml(r.name)}${r.you && boardSource() === 'remote' ? ' <small class="muted">(you)</small>' : ''}</td><td class="num">${fmt(r.bestTally)}</td><td>${weekReach(r.night)}</td><td>${r.attempts}</td></tr>`;
  const top = b.slice(0, 10).map(row);
  const mine = b.findIndex((r) => r.you);
  if (mine >= 10) top.push(row(b[mine], mine));
  return `${head}<div class="table-scroll"><table class="history lb-table"><thead><tr><th>#</th><th>Player</th><th>Best Tally</th><th>Reached</th><th>Tries</th></tr></thead><tbody>${top.join('')}</tbody></table></div>`;
}

export function recordsView(): string {
  const p = S.profile;
  const tab = S.ui.recordsTab;
  const per = document.documentElement.classList.contains('stage-small') ? 9 : 12;
  const paged = (rows: string[], head: string, empty: string) => {
    if (!rows.length) return `<p class="muted">${empty}</p>`;
    const pages = Math.ceil(rows.length / per);
    const page = Math.min(S.ui.recordsPage, pages - 1);
    return `<table class="history"><thead>${head}</thead><tbody>${rows.slice(page * per, page * per + per).join('')}</tbody></table>
      ${pages > 1 ? `<nav class="binder-pager"><button class="btn mini-btn" data-act="rec-page" data-n="${page - 1}" ${page <= 0 ? 'disabled' : ''}>‹ Prev</button><span>Page ${page + 1} of ${pages}</span><button class="btn mini-btn" data-act="rec-page" data-n="${page + 1}" ${page >= pages - 1 ? 'disabled' : ''}>Next ›</button></nav>` : ''}`;
  };
  let body = '';
  if (tab === 'leaderboard') {
    body = boardAvailable() ? `${boardKindPick()}${S.ui.boardKind === 'weekly' ? weekBoardHtml(true) : boardHtml(true)}${boardMeHtml()}`
      : boardConnecting() ? '<p class="muted">Connecting to the leaderboard…</p>'
      : '<p class="muted">The leaderboard is not available in this copy of the game. Your own Daily Moons are under Your Daily Moons.</p>';
  } else if (tab === 'daily') {
    const days = Object.keys(p.daily ?? {}).sort().reverse().slice(0, 28);
    body = paged(days.map((k) => { const d = p.daily[k]; return `<tr class="${d.won ? 'won' : ''}"><td>${prettyDay(k)}</td><td>${dailyReach(d)}</td><td>${fmt(d.paid)}</td><td>${fmt(d.bestTally)}</td><td>${d.attempts}</td></tr>`; }),
      '<tr><th>Day</th><th>Best result</th><th>Debt paid</th><th>Best Tally</th><th>Tries</th></tr>', `No daily runs yet. Everyone in the world gets the same seed each day, and a new one rises at ${nextDailyTime()}.`);
  } else if (tab === 'runs') {
    body = paged(p.history.map((h) => `<tr class="${h.won ? 'won' : ''}">
      <td>${new Date(h.date).toLocaleDateString()}</td><td>${SATCHEL_BY_ID[h.satchelId]?.name ?? h.satchelId}${h.challenge ? ` <small class="muted">· ${challengeName(h.challenge)}</small>` : ''}</td><td>${h.debt}</td>
      <td>${h.won ? (h.endless ? `Won · endless to N${h.night}` : h.reckoning === 'won' ? 'Won · Moon beaten' : h.reckoning === 'lost' ? 'Won · fell to the Moon' : 'Won') : `Night ${h.night} · ${HOUR_NAMES[h.hour]}`}</td><td>${fmt(h.bestTally)}</td><td><code>${escHtml(h.seed)}</code>${h.code ? ` <button class="mini copy-code" data-act="copy-seed" data-code="${escHtml(h.code)}" title="Copy this run's share code" aria-label="Copy the share code for seed ${escHtml(h.seed)}">Copy</button>` : ''}</td></tr>`),
      '<tr><th>Date</th><th>Satchel</th><th>Debt</th><th>Result</th><th>Best Tally</th><th>Seed</th></tr>', 'No runs yet. The Moon is waiting.');
  } else if (tab === 'cloths') {
    body = clothsTab(p.cloths ?? [], S.ui.clothPick, S.ui.recordsPage, S.ui.colorMode);
  } else {
    body = `<div class="stat-tiles">
        <div><label>Runs</label><b>${p.runs}</b></div><div><label>Wins</label><b>${p.wins}</b></div>
        <div><label>Furthest night</label><b>${p.furthestNight}</b></div><div><label>Best Tally</label><b>${fmt(p.bestTally)}</b></div>
        <div><label>Highest Debt won</label><b>${p.maxDebtWon || '—'}</b></div><div><label>Lessons</label><b>${p.lessonsDone.length}/${LESSONS.length}</b></div>
        <div><label>Achievements</label><b>${(p.achievements ?? []).length}/${ACHIEVEMENTS.length}</b></div>
      </div>
      ${topTalliesHtml(p)}
      <section class="rec-ledger"><h3>The Moon's ledger</h3>${S.profile.reckoningWon ? '<div class="stamp-paid">PAID IN FULL</div>' : ''}${ledgerHtml()}<p class="muted">${ledgerNote()}</p></section>
      ${isPlaytestOwner() ? '<p><button class="btn" data-act="inbox">Playtest inbox</button></p>' : ''}
      <div class="danger">${S.ui.confirmReset
        ? `<p>Erase all unlocks, records and lesson progress? This can't be undone.</p>
           <button class="btn danger-btn" data-act="reset-profile-yes">Yes, erase everything</button>
           <button class="btn" data-act="reset-profile-no">Cancel</button>`
        : '<button class="btn" data-act="reset-profile">Reset all progress…</button>'}</div>`;
  }
  const tabs: [RecordsTab, string][] = [['overview', 'Overview'], ['leaderboard', 'Leaderboards'], ['daily', 'Your Daily Moons'], ['runs', 'Recent runs'], ['cloths', 'Cloths']];
  return `<div class="screen menu-screen records-screen">
    ${backBar('Records')}
    <nav class="tabs">${tabs.map(([id, label]) => `<button class="tab ${tab === id ? 'on' : ''}" data-act="rec-tab" data-id="${id}">${label}</button>`).join('')}</nav>
    <section class="records">${body}</section>
  </div>`;
}

/** The playtest inbox (owner only), opened as a window from Records. */
export function inboxModal(): string {
  return `<div class="overlay" data-act="close-bg"><div class="sheet inbox-sheet">${inboxHtml()}
    <div class="row-actions"><button class="btn primary" data-act="close">Close</button></div></div></div>`;
}

// ---------------------------------------------------------------- Daily Moon leaderboard

/** The shared board for S.ui.boardDay: top 10, plus your own row if you are further down. `days` adds Today / Yesterday. */
export function boardHtml(days = false): string {
  if (!boardAvailable()) return '';
  const b = S.ui.board;
  const today = dailyKey();
  const day = S.ui.boardDay || today;
  const isToday = day === today;
  const count = Array.isArray(b) && S.ui.boardTotal ? ` · ${S.ui.boardTotal} ${S.ui.boardTotal === 1 ? 'player' : 'players'}` : '';
  const pick = days ? `<span class="board-days">
      <button class="mini ${isToday ? 'on' : ''}" data-act="board-day" data-day="today" aria-pressed="${isToday}">Today</button>
      <button class="mini ${day === prevDailyKey(today) ? 'on' : ''}" data-act="board-day" data-day="prev" aria-pressed="${day === prevDailyKey(today)}">Yesterday</button>
    </span>` : '';
  const head = `<h3 class="board-head">Leaderboard · ${prettyDay(day)}${count} ${pick}<button class="mini" data-act="board-refresh">Refresh</button></h3>`;
  if (!b || b === 'loading') return `${head}<p class="muted">Loading…</p>`;
  if (b === 'error') return `${head}<p class="muted">Couldn't reach the leaderboard right now. Your result is kept and sent when it can be.</p>`;
  if (!b.length) return `${head}<p class="muted">${isToday ? `No one has finished today's Daily Moon yet. Be the first. A new one rises at ${nextDailyTime()}.` : 'No one finished this Daily Moon.'}</p>`;
  const row = (r: (typeof b)[number], i: number) => `<tr class="${r.you ? 'you' : ''} ${r.won ? 'won' : ''}"><td>${r.rank ?? i + 1}</td><td>${escHtml(r.name)}${r.you && boardSource() === 'remote' ? ' <small class="muted">(you)</small>' : ''}</td><td>${dailyReach(r)}</td><td>${fmt(r.paid)}</td><td>${fmt(r.bestTally)}</td></tr>`;
  const top = b.slice(0, 10).map(row);
  const mine = b.findIndex((r) => r.you);
  if (mine >= 10) top.push(row(b[mine], mine));
  return `${head}<div class="table-scroll"><table class="history lb-table"><thead><tr><th>#</th><th>Player</th><th>Reached</th><th>Debt paid</th><th>Best Tally</th></tr></thead><tbody>${top.join('')}</tbody></table></div>`;
}

/** Your name on the server board, and whether your results are posted (the hosted page uses claude.ai names instead). */
function boardMeHtml(): string {
  if (boardSource() !== 'remote') return '';
  const me = boardPlayer();
  if (S.ui.nameEdit !== null) {
    return `<div class="board-me editing">
      <label for="boardName">Your name on the leaderboard</label>
      <input id="boardName" maxlength="${NAME_MAX}" spellcheck="false" autocomplete="off" value="${escHtml(S.ui.nameEdit)}" />
      <button class="btn mini-btn primary" data-act="board-name-save">Save</button>
      <button class="btn mini-btn" data-act="board-name-cancel">Cancel</button>
    </div>`;
  }
  return `<div class="board-me">
    ${me.post
      ? `<span>You appear as <b>${escHtml(me.name)}</b>.</span> <button class="btn mini-btn" data-act="board-name">Change name</button> <button class="btn mini-btn" data-act="board-post" data-on="0">Stop posting my results</button>`
      : '<span>Your Daily Moon and Endless Week results are not posted to the leaderboards.</span> <button class="btn mini-btn" data-act="board-post" data-on="1">Post my results</button>'}
  </div>`;
}

// ---------------------------------------------------------------- playtest inbox (owner only)

function inboxHtml(): string {
  const box = S.ui.inbox;
  const head = `<h2>Playtest inbox <button class="mini" data-act="inbox-refresh">Refresh</button></h2>`;
  if (box === null || box === 'loading') return `${head}<p class="muted">Loading what players sent…</p>`;
  if (box === 'error') return `${head}<p class="muted">Couldn't load the inbox right now.</p>`;
  if (!box.players) return `${head}<p class="muted">No playtest data yet. Share this page with playtesters as <b>Contributors</b> (Share menu) so their feedback and run summaries can be saved.</p>`;
  const runs = box.runs;
  const wins = runs.filter((r) => r.won).length;
  const deaths: Record<string, number> = {};
  for (const r of runs) if (!r.won && r.boss && r.round === 'The Collector') deaths[r.boss] = (deaths[r.boss] ?? 0) + 1;
  const topDeaths = Object.entries(deaths).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([id, n]) => `${escHtml(BOSSES_BY_ID[id]?.name ?? id)} (${n})`).join(', ');
  const rated = box.notes.filter((n) => n.rating > 0);
  const avgRating = rated.length ? (rated.reduce((a, n) => a + n.rating, 0) / rated.length).toFixed(1) : '—';
  const mins = runs.map((r) => r.minutes).filter((m): m is number => typeof m === 'number');
  const notes = box.notes.slice(0, 40).map((n) => `<li class="fb-note">
      <div class="fb-meta"><b>${escHtml(n.name)}</b> · ${new Date(n.at).toLocaleString()}${n.rating ? ` · ${'★'.repeat(n.rating)}` : ''}${n.run ? ` · Night ${Number(n.run.night) || '?'} · <code>${escHtml(String(n.run.seed ?? ''))}</code>` : ''}</div>
      ${n.text ? `<p>${escHtml(n.text)}</p>` : ''}</li>`).join('');
  const dg = S.ui.diag;
  const diagLine = dg
    ? `<p class="muted"><b>Diagnostics:</b> ${dg.total ? Object.entries(dg.byKind).map(([k, n]) => `${escHtml(k)} ${n}`).join(' · ') + '. Ask Claude Code to read <code>playtest/*/diag</code>.' : 'nothing reported, all quiet.'}</p>
      ${dg.latest.slice(0, 5).map((d) => `<p class="fb-meta">${new Date(d.at).toLocaleString()} · <b>${escHtml(d.kind)}</b> · ${escHtml(d.msg)}</p>`).join('')}`
    : '';
  return `${head}
    ${diagLine}
    <div class="stat-tiles">
      <div><label>Players</label><b>${box.players}</b></div><div><label>Runs</label><b>${runs.length}</b></div>
      <div><label>Win rate</label><b>${runs.length ? Math.round((100 * wins) / runs.length) + '%' : '—'}</b></div>
      <div><label>Avg rating</label><b>${avgRating}</b></div>
      <div><label>Median run</label><b>${mins.length ? mins.sort((a, b) => a - b)[Math.floor(mins.length / 2)] + ' min' : '—'}</b></div>
    </div>
    ${topDeaths ? `<p class="muted">Collectors ending the most runs: ${topDeaths}</p>` : ''}
    ${notes ? `<ul class="fb-notes">${notes}</ul>` : '<p class="muted">No written notes yet.</p>'}`;
}

/** One settings row: a name, a plain-language hint, and a set of choices (the current one is lit). */
function setRow(name: string, hint: string, key: string, choices: [string, string][], cur: string): string {
  return `<div class="set-row"><div class="set-text"><b>${name}</b><small>${hint}</small></div>
    <div class="seg" role="group" aria-label="${name}">${choices.map(([v, l]) => `<button class="seg-btn ${v === cur ? 'on' : ''}" data-act="set" data-key="${key}" data-val="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div></div>`;
}

/** The settings window: everything the player can tune, in one place, opened from the main menu or the pause menu.
 *  Three tabs keep it a fixed size that fits the stage without scrolling (see html.staged .sheet.prefs). */
export function settingsModal(): string {
  const onOff: [string, string][] = [['on', 'On'], ['off', 'Off']];
  const b = (v: boolean) => (v ? 'on' : 'off');
  const modes = COLOR_ORDER.map((k) => [k, COLOR_MODES[k].label] as [string, string]);
  const back = S.ui.helpFromPause ? '<button class="btn primary" data-act="pause">← Back</button>' : '<button class="btn primary" data-act="close">Done</button>';
  const tab = S.ui.settingsTab;
  const panels: Record<string, string> = {
    game: `<h3>Sound</h3>
      ${setRow('Music', 'The night-market tune.', 'music', onOff, b(S.ui.music))}
      ${setRow('Sound effects', 'Plucks, chimes and coins.', 'sound', onOff, b(!S.ui.muted))}
      <div class="set-row sound-check"><div class="set-text"><b>Sound check</b><small class="muted" data-sound-diag>${audioDiag()}</small></div><button class="btn" data-act="sound-test">Test sound</button></div>
      <h3>Play</h3>
      ${inApp ? setRow('Send crash reports', 'Anonymous: errors, slowdowns and crashes, with the game version and what screen you were on. No name or personal details.', 'reports', onOff, b(S.ui.reports)) : ''}
      ${setRow('Game speed', 'How fast scoring plays out.', 'speed', [['1', 'Normal'], ['2', 'Fast'], ['3', 'Fastest']], String(S.ui.speed))}
      ${setRow('Glim’s wagers', S.screen === 'game' && S.run?.noGlim
        ? 'This is a Closed Book run: Glim stays away until it ends, whichever you pick here.'
        : S.screen === 'game' && S.run?.mustBet
        ? 'This is an On the Hook run: Glim comes every Night until it ends, whichever you pick here.'
        : 'On some Nights, Glim turns up with a side bet, and now and then the Toss before the Collector. Off: no offers, and no wager items in the market.', 'wagers', onOff, b(S.ui.wagers))}
      ${setRow('Swap X / Y buttons', 'Controller: Y should Burn and X should Tally. Turn this on if yours are the other way round.', 'swapXY', onOff, b(S.ui.swapXY))}`,
    display: `${canFullscreen() && !isPhone() && !isHandheld() ? setRow('Fullscreen', 'Fill the screen.', 'fullscreen', onOff, b(S.ui.fullscreen)) : ''}
      ${!isPhone() ? setRow('Text size', 'Automatic grows text on big screens.', 'textSize', [['auto', 'Automatic'], ['normal', 'Standard'], ['large', 'Large']], S.ui.textSize) : ''}
      ${setRow('Font', 'Plain is a very legible typeface for all text.', 'font', [['normal', 'Game'], ['plain', 'Plain']], S.ui.font)}
      ${!isPhone() ? setRow('Sharp pixels', 'On: the game scales in whole steps so pixel art stays crisp. Off: fills the window exactly.', 'crisp', onOff, b(S.ui.crisp)) : ''}
      ${!touchUI() ? setRow('Keyboard hints', 'Shows key badges and shortcut lines. Only offered when a keyboard is in use.', 'kbdHints', onOff, b(S.ui.kbdHints)) : ''}
      ${setRow('High contrast', 'Brighter text and stronger borders.', 'contrast', onOff, b(S.ui.contrast))}
      ${isPhone() ? setRow('Upright play', 'Hold the phone upright.', 'portrait', onOff, b(S.ui.portrait)) : ''}
      <div class="set-row"><div class="set-text"><b>Backgrounds</b><small class="muted" data-gfx-diag>${backdropStatus()}</small></div></div>`,
    access: `${setRow('Motion', 'Full: shake, flash and sparks. Reduced: soft fades only. Off: nothing moves.', 'fx', [['full', 'Full'], ['gentle', 'Reduced'], ['off', 'Off']], S.ui.fx)}
      ${setRow('Screen shake', 'A small jolt on big moments (Full motion only).', 'shake', onOff, b(S.ui.shake))}
      ${setRow('Colour vision', 'Palettes for red–green or blue–yellow colour blindness.', 'colorMode', modes, S.ui.colorMode)}
      ${setRow('Rarity marks', 'Shows rarity as diamonds (◆ to ◆◆◆◆) as well as colour.', 'marks', onOff, b(S.ui.marks))}
      ${setRow('Score previews', 'On: shows what a tile would score (+N) as you hover a cell, and the Chips × Mult for the Loom before you Tally. Off: the numbers build as the Tally plays.', 'preview', onOff, b(S.ui.preview))}
      ${setRow('Inspecting tiles', 'Tap first: one tap reads a tile, a second tap uses it. No holding.', 'inspect', [['hover', 'Hover or hold'], ['tap', 'Tap first']], S.ui.inspect)}`,
  };
  const tabs: [string, string][] = [['game', 'Sound & play'], ['display', 'Display'], ['access', 'Accessibility']];
  return `<div class="overlay" data-act="close-bg"><div class="sheet prefs">
    <h2>Settings</h2>
    <nav class="tabs" role="tablist">${tabs.map(([id, l]) => `<button class="tab ${tab === id ? 'on' : ''}" role="tab" aria-selected="${tab === id}" data-act="settings-tab" data-id="${id}">${l}</button>`).join('')}</nav>
    <div class="prefs-body" role="tabpanel">${panels[tab]}</div>
    <div class="row-actions">${back}</div>
  </div></div>`;
}

/** The pause menu (controller Start, or the ☰ button): resume, rules, settings, back to the title, quit. */
export function pauseModal(): string {
  const inRun = S.screen === 'game' && !!S.run;
  return `<div class="overlay" data-act="close-bg"><div class="sheet pause">
    <h2>Paused</h2>
    <div class="pause-list">
      <button class="btn primary big" data-act="close">Resume</button>
      <button class="btn" data-act="help" data-from="pause">Rules</button>
      <button class="btn" data-act="settings" data-from="pause">Settings</button>
      ${inRun ? '<button class="btn" data-act="patterns">Patterns</button><button class="btn" data-act="bag">Your Bag</button>' : ''}
      ${inRun && !S.run!.daily && runShareCode(S.run!) ? '<button class="btn" data-act="copy-seed">Copy seed code</button>' : ''}
      <button class="btn" data-act="menu">${inRun ? 'Main menu (your run is saved)' : 'Main menu'}</button>
      ${inApp ? '<button class="btn quit-btn" data-act="quit">Quit game</button>' : ''}
    </div>
  </div></div>`;
}
