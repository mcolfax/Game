import './style.css';
import type { RunState, Tile, TrinketInst, ScoreEvent, Enh, ShopItem } from './game/types';
import {
  newRun, place, burn, applyTally, collectReward, buy, sell, reroll, leaveShop, eraseTile, moveTrinket,
  activeBoss, isSealed, gridFull, openCells, handSize, titheFor, targetFor, sellPrice,
  HOUR_NAMES, NIGHTS, ERASER_COST,
} from './game/run';
import { scoreTally, previewLines, fmt, type ScoreResult } from './game/scoring';
import { PATTERNS, PATTERN_ORDER, patternValue } from './game/patterns';
import { TRINKET_BY_ID } from './game/trinkets';
import { BOSS_BY_ID } from './game/bosses';
import { randomSeedText } from './game/rng';
import { suitSvg, moonArt } from './ui/icons';
import { sfx, setMuted } from './ui/audio';

// ---------------------------------------------------------------- state

let run: RunState | null = null;

const ui = {
  selected: [] as number[], // tile ids, most recent last
  animating: false,
  modal: null as null | 'bag' | 'eraser' | 'help',
  speed: 1,
  muted: false,
  seedInput: '',
  openTrinket: -1,
  lastTotal: null as number | null,
};

const SETTINGS_KEY = 'dttm.settings';
try {
  const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}');
  if (typeof s.speed === 'number') ui.speed = s.speed;
  if (typeof s.muted === 'boolean') ui.muted = s.muted;
} catch { /* storage unavailable */ }
setMuted(ui.muted);

function saveSettings() {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify({ speed: ui.speed, muted: ui.muted })); } catch { /* ignore */ }
}

const app = document.getElementById('app')!;
const $ = <T extends Element = HTMLElement>(sel: string) => document.querySelector(sel) as T | null;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- small views

const ENH_INFO: Record<Enh, { label: string; desc: string }> = {
  none: { label: '', desc: '' },
  gilded: { label: 'Gilded', desc: 'Earns $1 when it scores (once per Tally).' },
  inked: { label: 'Inked', desc: '+20 Chips each time it scores.' },
  ember: { label: 'Ember', desc: '+4 Mult each time it scores.' },
  glass: { label: 'Glass', desc: '×1.5 Mult each time it scores. 1 in 4 chance to shatter after the Tally.' },
};

const SUIT_NAME = { coin: 'Coin', moon: 'Moon', knot: 'Knot', omen: 'Omen' } as const;

function tileName(t: Tile): string {
  if (t.suit === 'omen') return 'Omen';
  return `${t.rank} of ${SUIT_NAME[t.suit]}s${t.enh !== 'none' ? ` · ${ENH_INFO[t.enh].label}` : ''}`;
}

function tileHtml(t: Tile, opts: { hidden?: boolean; cls?: string; attrs?: string } = {}): string {
  const hidden = opts.hidden && t.suit !== 'omen';
  return `<div class="tile suit-${hidden ? 'hidden' : t.suit} enh-${t.enh} ${opts.cls ?? ''}" title="${hidden ? 'Hidden by the Fog' : tileName(t)}" ${opts.attrs ?? ''}>
    <span class="rank">${t.suit === 'omen' ? '' : t.rank}</span>
    <span class="glyph">${hidden ? '<b>?</b>' : suitSvg(t.suit)}</span>
    ${t.enh !== 'none' ? `<span class="enh-badge">${ENH_INFO[t.enh].label}</span>` : ''}
  </div>`;
}

function trinketTip(t: TrinketInst, r: RunState): string {
  const d = TRINKET_BY_ID[t.id];
  return d.liveDesc ? d.liveDesc(t, r) : d.desc;
}

function rackHtml(r: RunState, inShop: boolean): string {
  const boss = activeBoss(r);
  const slots: string[] = [];
  for (let i = 0; i < r.maxTrinkets; i++) {
    const t = r.trinkets[i];
    if (!t) { slots.push(`<div class="trinket empty"></div>`); continue; }
    const d = TRINKET_BY_ID[t.id];
    const disabled = i === 0 && boss?.disableFirstTrinket;
    const open = ui.openTrinket === t.uid ? 'open' : '';
    slots.push(`<div class="trinket rarity-${d.rarity} ${disabled ? 'disabled' : ''} ${open}" data-trinket="${t.uid}" data-act="trinket" data-uid="${t.uid}">
      <span class="tg">${d.glyph}</span>
      <div class="tip">
        <b>${d.name}</b><em>${d.rarity}</em>
        <p>${trinketTip(t, r)}</p>
        ${disabled ? '<p class="warn">Stolen by the Thief this hour.</p>' : ''}
        <div class="tip-actions">
          <button class="mini" data-act="move" data-uid="${t.uid}" data-dir="-1" ${i === 0 ? 'disabled' : ''}>◀</button>
          <button class="mini" data-act="move" data-uid="${t.uid}" data-dir="1" ${i === r.trinkets.length - 1 ? 'disabled' : ''}>▶</button>
          ${inShop ? `<button class="mini sell" data-act="sell" data-uid="${t.uid}">Sell $${sellPrice(t)}</button>` : ''}
        </div>
      </div>
    </div>`);
  }
  return `<div class="rack" aria-label="Trinkets">${slots.join('')}<div class="rack-count">${r.trinkets.length}/${r.maxTrinkets}</div></div>`;
}

function topbar(r: RunState, inShop: boolean): string {
  return `<header class="topbar">
    <div class="brand"><span class="brand-moon">☾</span> Debt to the Moon</div>
    ${rackHtml(r, inShop)}
    <div class="settings">
      <button class="icon-btn" data-act="speed" title="Scoring speed">${ui.speed}×</button>
      <button class="icon-btn" data-act="mute" title="Sound">${ui.muted ? '🔇' : '♪'}</button>
      <button class="icon-btn" data-act="help" title="How to play">?</button>
    </div>
  </header>`;
}

// ---------------------------------------------------------------- screens

function titleView(): string {
  return `<div class="screen title">
    <div class="title-inner">
      ${moonArt()}
      <h1>Debt to the <span>Moon</span></h1>
      <p class="tag">A night-market roguelike of tiles, lines and lunar debt.</p>
      <p class="blurb">You owe the Moon. Each night, weave tiles onto the Loom — every row, column and diagonal is a chance to score.
      Buy charms at the Night Market, bend the rules, and pay your tithe before dawn.</p>
      <div class="title-actions">
        <button class="btn primary big" data-act="start">Begin the Night</button>
        <div class="seed-row">
          <input id="seedInput" placeholder="Seed (optional)" maxlength="16" value="${ui.seedInput}" />
          <button class="btn" data-act="help">How to Play</button>
        </div>
      </div>
      <p class="fine">Prototype v0.1 · keyboard: 1–7 select · Q W E / A S D / Z X C place · B burn · Space tally</p>
    </div>
  </div>`;
}

function hourCard(r: RunState): string {
  const boss = activeBoss(r);
  const tonight = BOSS_BY_ID[r.bossId];
  return `<div class="hour-card ${boss ? 'is-boss' : ''}">
    <div class="night">Night ${r.night} <span>/ ${NIGHTS}</span></div>
    <div class="hour-name">${HOUR_NAMES[r.hour]}</div>
    <div class="hour-dots">${[0, 1, 2].map((h) => `<i class="${h < r.hour ? 'done' : h === r.hour ? 'now' : ''}"></i>`).join('')}</div>
    ${boss
      ? `<div class="boss"><span class="bg">${boss.glyph}</span><div><b>${boss.name}</b><p>${boss.desc}</p></div></div>`
      : `<div class="boss upcoming"><span class="bg">${tonight.glyph}</span><div><small>Tonight's Collector</small><b>${tonight.name}</b><p>${tonight.desc}</p></div></div>`}
  </div>`;
}

function leftPanel(r: RunState): string {
  const pct = Math.min(100, (r.score / r.target) * 100);
  return `<aside class="panel left">
    ${hourCard(r)}
    <div class="ledger">
      <div class="row"><label>Debt this hour</label><b class="target">${fmt(r.target)}</b></div>
      <div class="row"><label>Paid</label><b id="score" class="score">${fmt(r.score)}</b></div>
      <div class="progress"><div style="width:${pct}%"></div></div>
    </div>
    <div class="cm">
      <div class="chips" id="chips">0</div><span class="x">×</span><div class="mult" id="mult">0</div>
    </div>
    <div class="cm-total" id="cmTotal">${ui.lastTotal !== null ? `<small>last Tally</small>${fmt(ui.lastTotal)}` : '&nbsp;'}</div>
    <div class="counters">
      <div><label>Tallies</label><b class="c-tally">${r.talliesLeft}</b></div>
      <div><label>Burns</label><b class="c-burn">${r.burnsLeft}</b></div>
      <div><label>Purse</label><b class="c-gold" id="gold">$${r.gold}</b></div>
    </div>
    <div class="tithe">Tithe due at dawn: <b>$${titheFor(r.night)}</b></div>
  </aside>`;
}

function rightPanel(r: RunState): string {
  const rows = PATTERN_ORDER.map((id) => {
    const p = PATTERNS[id];
    const v = patternValue(id, r.levels[id]);
    return `<li data-pattern="${id}"><span class="pn">${p.name}<small>lv ${r.levels[id]}</small></span><span class="pv"><i class="c">${v.chips}</i>×<i class="m">${v.mult}</i></span><span class="pr">${p.rule}</span></li>`;
  }).join('');
  return `<aside class="panel right">
    <h3>Patterns</h3>
    <ul class="patterns">${rows}</ul>
    <p class="note">Each line scores its best pattern. All lines pool into one Chips × Mult.</p>
    <button class="btn wide" data-act="bag">Bag · ${r.drawPile.length} left / ${r.bag.length}</button>
  </aside>`;
}

function boardHtml(r: RunState): string {
  const boss = activeBoss(r);
  const prev = previewLines(r);
  const marker = (id: string, pos: string) => {
    const p = prev.find((x) => x.line.id === id)!;
    const state = p.disabled ? 'off' : p.pattern ? 'ready' : p.full ? 'dead' : '';
    const text = p.disabled ? '✕' : p.pattern ? PATTERNS[p.pattern].name : p.full ? '—' : '';
    const arrow = { r: '◂', c: '▴', d: id === 'd0' ? '◤' : '◥' }[id[0] as 'r' | 'c' | 'd'];
    return `<div class="marker ${state} ${pos}" data-line="${id}" title="${p.line.label}"><span class="ar">${arrow}</span><span class="mt">${text}</span></div>`;
  };
  const cells = r.grid.map((t, i) => {
    const sealed = isSealed(r, i);
    const inner = t ? tileHtml(t, { cls: 'placed' }) : sealed ? '<span class="seal">⊘</span>' : '';
    const key = 'QWEASDZXC'[i];
    return `<div class="cell ${sealed ? 'sealed' : ''} ${t ? 'filled' : ''}" data-cell="${i}" data-act="cell" data-i="${i}" style="grid-area:g${i}">${inner}${!t && !sealed ? `<span class="key">${key}</span>` : ''}</div>`;
  }).join('');
  return `<main class="board">
    <div class="loom ${boss ? 'boss-loom' : ''}">
      ${marker('d0', 'm-d0')}${marker('c0', 'm-c0')}${marker('c1', 'm-c1')}${marker('c2', 'm-c2')}${marker('d1', 'm-d1')}
      ${marker('r0', 'm-r0')}${marker('r1', 'm-r1')}${marker('r2', 'm-r2')}
      ${cells}
    </div>
    <div class="banner" id="banner"></div>
  </main>`;
}

function handBar(r: RunState): string {
  const boss = activeBoss(r);
  const busy = ui.animating || r.phase !== 'play';
  const tiles = r.hand.map((t, i) => {
    const sel = ui.selected.includes(t.id) ? 'sel' : '';
    return tileHtml(t, { hidden: boss?.hideSuits, cls: `in-hand ${sel}`, attrs: `data-act="hand" data-id="${t.id}" draggable="true" data-i="${i}" style="--i:${i}"` });
  }).join('');
  const placed = r.grid.some((g) => g !== null);
  const canBurn = !busy && r.burnsLeft > 0 && ui.selected.length > 0;
  return `<footer class="handbar">
    <button class="btn burn" data-act="burn" ${canBurn ? '' : 'disabled'} title="Discard selected tiles and redraw (B)">Burn<small>${ui.selected.length ? `${ui.selected.length} selected` : 'select tiles'}</small></button>
    <div class="hand" style="--n:${r.hand.length}">${tiles}</div>
    <button class="btn primary tally" data-act="tally" ${!busy && placed ? '' : 'disabled'} title="Score the Loom now (Space)">Tally<small>${openCells(r).length ? `${openCells(r).length} open` : 'full'}</small></button>
    <div class="hand-hint">${ui.selected.length ? 'Click an empty cell to place your last-picked tile' : `Hand ${r.hand.length}/${handSize(r)} · pick a tile, then a cell`}</div>
  </footer>`;
}

function rewardOverlay(r: RunState): string {
  const rw = r.reward!;
  const after = r.gold + rw.total;
  return `<div class="overlay"><div class="sheet reward">
    <h2>${r.hour === 2 ? 'The Collector is Paid' : `${HOUR_NAMES[r.hour]} Settled`}</h2>
    <p class="sub">Paid ${fmt(r.score)} against a debt of ${fmt(r.target)}</p>
    <ul class="earnings">${rw.lines.map((l) => `<li><span>${l.label}</span><b>+$${l.amount}</b></li>`).join('')}</ul>
    <div class="earn-total"><span>Earned</span><b>+$${rw.total}</b></div>
    ${rw.tithe ? `<div class="tithe-pay ${after < rw.tithe ? 'short' : ''}"><span>The Moon's tithe</span><b>−$${rw.tithe}</b></div>
      <p class="sub">${after < rw.tithe ? 'You cannot cover it…' : `You'll have $${after - rw.tithe} left.`}</p>` : ''}
    <button class="btn primary big" data-act="collect">${rw.tithe ? (after < rw.tithe ? 'Face the Moon' : 'Pay the Tithe') : 'To the Night Market'}</button>
  </div></div>`;
}

function playView(r: RunState): string {
  return `<div class="screen play">
    ${topbar(r, false)}
    ${leftPanel(r)}
    ${boardHtml(r)}
    ${rightPanel(r)}
    ${handBar(r)}
    ${r.phase === 'reward' ? rewardOverlay(r) : ''}
  </div>`;
}

function shopCard(item: ShopItem, i: number, r: RunState): string {
  const afford = r.gold >= item.cost;
  const full = item.kind === 'trinket' && r.trinkets.length >= r.maxTrinkets;
  const btn = item.sold
    ? `<button class="btn" disabled>Sold</button>`
    : `<button class="btn ${afford && !full ? 'primary' : ''}" data-act="buy" data-i="${i}" ${afford && !full ? '' : 'disabled'}>${full ? 'Rack full' : `Buy $${item.cost}`}</button>`;
  if (item.kind === 'trinket') {
    const d = TRINKET_BY_ID[item.trinketId!];
    return `<div class="card trinket-card rarity-${d.rarity} ${item.sold ? 'sold' : ''}">
      <div class="card-kind">Trinket · ${d.rarity}</div>
      <div class="big-glyph">${d.glyph}</div><h4>${d.name}</h4><p>${d.desc}</p>${btn}</div>`;
  }
  if (item.kind === 'tile') {
    const t = item.tile!;
    return `<div class="card tile-card ${item.sold ? 'sold' : ''}">
      <div class="card-kind">Tile for your bag</div>
      <div class="tile-wrap">${tileHtml(t)}</div><h4>${tileName(t)}</h4>
      <p>${t.suit === 'omen' ? 'Wild. Counts as whatever tile makes each line best. Gives 5 Chips.' : t.enh !== 'none' ? ENH_INFO[t.enh].desc : 'A plain tile. More copies of a number make Triads likelier.'}</p>${btn}</div>`;
  }
  const p = PATTERNS[item.pattern!];
  const lv = r.levels[item.pattern!];
  const now = patternValue(item.pattern!, lv);
  const nxt = patternValue(item.pattern!, lv + 1);
  return `<div class="card star-card ${item.sold ? 'sold' : ''}">
    <div class="card-kind">Constellation</div>
    <div class="big-glyph star">✦</div><h4>${p.star}</h4>
    <p>Raise <b>${p.name}</b> to level ${lv + 1}<br><span class="c">${now.chips}→${nxt.chips}</span> × <span class="m">${now.mult}→${nxt.mult}</span></p>${btn}</div>`;
}

function shopView(r: RunState): string {
  const boss = r.hour === 2 ? BOSS_BY_ID[r.bossId] : null;
  return `<div class="screen shop">
    ${topbar(r, true)}
    <div class="market">
      <div class="market-head">
        <div>
          <h1>The Night Market</h1>
          <p class="sub">Lanterns sway. Everything has a price.</p>
        </div>
        <div class="purse">$${r.gold}</div>
      </div>
      <div class="next-up">
        <span>Next: <b>Night ${r.night} · ${HOUR_NAMES[r.hour]}</b></span>
        <span>Debt <b>${fmt(targetFor(r.night, r.hour))}</b></span>
        <span>Tithe at dawn <b>$${titheFor(r.night)}</b></span>
        ${boss ? `<span class="boss-warn">${boss.glyph} ${boss.name}: ${boss.desc}</span>` : ''}
      </div>
      <div class="stalls">${r.shop.map((it, i) => shopCard(it, i, r)).join('')}</div>
      <div class="shop-actions">
        <button class="btn" data-act="reroll" ${r.gold >= r.rerollCost ? '' : 'disabled'}>Reroll stalls $${r.rerollCost}</button>
        <button class="btn" data-act="eraser" ${!r.eraserUsed && r.gold >= ERASER_COST && r.bag.length > 12 ? '' : 'disabled'}>${r.eraserUsed ? 'Eraser used' : `Erase a tile $${ERASER_COST}`}</button>
        <button class="btn" data-act="bag">View bag (${r.bag.length})</button>
        <button class="btn primary big" data-act="leave">${r.hour === 2 ? 'Face the Collector' : r.hour === 0 ? `Begin Night ${r.night}` : `Into ${HOUR_NAMES[r.hour]}`} →</button>
      </div>
    </div>
  </div>`;
}

function endView(r: RunState): string {
  const won = r.phase === 'victory';
  return `<div class="screen end ${won ? 'won' : 'lost'}">
    <div class="sheet">
      ${moonArt()}
      <h1>${won ? 'Dawn, Debt-Free' : 'The Moon Collects'}</h1>
      <p class="sub">${won ? 'Eight nights paid in full. The Moon tips its hat.' : r.gameOverReason}</p>
      <ul class="stats">
        <li><span>Reached</span><b>Night ${r.night} · ${HOUR_NAMES[r.hour]}</b></li>
        <li><span>Best Tally</span><b>${fmt(r.stats.bestTally)}</b></li>
        <li><span>Most lines in one Tally</span><b>${r.stats.bestLines}</b></li>
        <li><span>Tallies made</span><b>${r.stats.tallies}</b></li>
        <li><span>Seed</span><b>${r.seedText}</b></li>
      </ul>
      <div class="title-actions">
        <button class="btn primary big" data-act="start">New Run</button>
        <button class="btn" data-act="retry">Retry Seed</button>
        <button class="btn" data-act="title">Title</button>
      </div>
    </div>
  </div>`;
}

function modalHtml(): string {
  if (!ui.modal) return '';
  if (ui.modal === 'help') {
    return `<div class="overlay" data-act="close-bg"><div class="sheet help">
      <h2>How to Play</h2>
      <ol>
        <li><b>The Loom</b> is a 3×3 grid. Pick a tile from your hand, then click an empty cell.</li>
        <li>When the Loom is full (or you press <b>Tally</b>), all <b>8 lines</b> — 3 rows, 3 columns, 2 diagonals — are checked.</li>
        <li>Each line scores its best <b>pattern</b>. Every scoring line adds its Chips and Mult to one shared pool, and each tile in it adds its number in Chips. The center cell sits on 4 lines!</li>
        <li>Score = <span class="c">Chips</span> × <span class="m">Mult</span>. Reach the hour's debt within your Tallies.</li>
        <li><b>Burn</b>: select tiles and discard them for fresh draws. Limited per hour.</li>
        <li>Each night has three hours: Dusk, Midnight and a <b>Collector</b> who bends the rules. After the Collector you must pay the Moon's <b>tithe</b> in gold — if you can't, the run ends.</li>
        <li>Between hours, spend gold at the <b>Night Market</b>: Trinkets (passive powers, order matters), Tiles (with enhancements), and Constellations (level up a pattern). You earn interest on savings, so spending is a choice.</li>
      </ol>
      <h3>Patterns</h3>
      <ul class="help-patterns">${PATTERN_ORDER.map((id) => `<li><b>${PATTERNS[id].name}</b> — ${PATTERNS[id].rule}</li>`).join('')}</ul>
      <button class="btn primary" data-act="close">Got it</button>
    </div></div>`;
  }
  const r = run!;
  const erasing = ui.modal === 'eraser';
  const groups = (['coin', 'moon', 'knot', 'omen'] as const).map((s) => {
    const ts = r.bag.filter((t) => t.suit === s).sort((a, b) => a.rank - b.rank);
    if (!ts.length) return '';
    const inPile = new Set(r.drawPile.map((t) => t.id));
    return `<div class="bag-row"><h4>${SUIT_NAME[s]}s · ${ts.length}</h4><div class="bag-tiles">${ts.map((t) =>
      tileHtml(t, { cls: `mini-tile ${r.phase === 'play' && !inPile.has(t.id) ? 'drawn' : ''} ${erasing ? 'erasable' : ''}`, attrs: erasing ? `data-act="erase" data-id="${t.id}"` : '' }),
    ).join('')}</div></div>`;
  }).join('');
  return `<div class="overlay" data-act="close-bg"><div class="sheet bag">
    <h2>${erasing ? `Erase a tile ($${ERASER_COST})` : 'Your Bag'}</h2>
    <p class="sub">${erasing ? 'Choose a tile to remove forever. Thinner bags mean likelier patterns.' : r.phase === 'play' ? 'Faded tiles are already drawn this hour.' : `${r.bag.length} tiles.`}</p>
    ${groups}
    <button class="btn" data-act="close">Close</button>
  </div></div>`;
}

// ---------------------------------------------------------------- render

function render() {
  let html = '';
  if (!run || run.phase === 'title') html = titleView();
  else if (run.phase === 'play' || run.phase === 'reward') html = playView(run);
  else if (run.phase === 'shop') html = shopView(run);
  else html = endView(run);
  app.innerHTML = html + modalHtml();
  const seed = $<HTMLInputElement>('#seedInput');
  if (seed) seed.addEventListener('input', () => (ui.seedInput = seed.value));
}

// ---------------------------------------------------------------- actions

function startRun(seed?: string) {
  const text = (seed ?? ui.seedInput).trim().toUpperCase() || randomSeedText();
  run = newRun(text);
  ui.seedInput = ''; // a typed seed applies to one run only
  ui.selected = [];
  ui.lastTotal = null;
  ui.modal = null;
  sfx.place();
  render();
}

function selectTile(id: number) {
  if (!run || ui.animating || run.phase !== 'play') return;
  const i = ui.selected.indexOf(id);
  if (i >= 0) ui.selected.splice(i, 1);
  else ui.selected.push(id);
  sfx.select();
  render();
}

function placeAt(cell: number, tileId?: number) {
  if (!run || ui.animating || run.phase !== 'play') return;
  const id = tileId ?? ui.selected[ui.selected.length - 1];
  if (id === undefined) { flashHint(); return; }
  const handIdx = run.hand.findIndex((t) => t.id === id);
  if (!place(run, handIdx, cell)) { sfx.error(); return; }
  ui.selected = ui.selected.filter((s) => s !== id && run!.hand.some((t) => t.id === s));
  sfx.place();
  render();
  $(`[data-cell="${cell}"] .tile`)?.classList.add('drop');
  if (gridFull(run)) setTimeout(() => void doTally(), 260);
}

function flashHint() {
  const h = $('.hand');
  h?.classList.remove('nudge');
  void (h as HTMLElement | null)?.offsetWidth;
  h?.classList.add('nudge');
}

function doBurn() {
  if (!run || ui.animating) return;
  const idxs = ui.selected.map((id) => run!.hand.findIndex((t) => t.id === id)).filter((i) => i >= 0);
  if (!burn(run, idxs)) { sfx.error(); return; }
  ui.selected = [];
  sfx.burn();
  render();
}

function popup(el: Element | null, text: string, tone: string) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const p = document.createElement('div');
  p.className = `pop tone-${tone}`;
  p.textContent = text;
  p.style.left = `${r.left + r.width / 2 + (Math.random() * 24 - 12)}px`;
  // Elements near the top edge (the trinket rack) get their popup below instead.
  p.style.top = `${r.top < 110 ? r.bottom + 30 : r.top + r.height * 0.3}px`;
  document.body.appendChild(p);
  setTimeout(() => p.remove(), 1100);
}

function bump(el: Element | null, cls = 'bump') {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

function playEvent(ev: ScoreEvent, i: number) {
  const chipsEl = $('#chips');
  const multEl = $('#mult');
  if (ev.tone === 'pattern' && ev.lineId) {
    document.querySelectorAll('.lit').forEach((e) => e.classList.remove('lit'));
    $(`[data-line="${ev.lineId}"]`)?.classList.add('lit');
    for (const c of LINE_CELLS[ev.lineId]) $(`[data-cell="${c}"]`)?.classList.add('lit');
    const banner = $('#banner');
    if (banner && ev.pattern) {
      const v = patternValue(ev.pattern, run!.levels[ev.pattern]);
      banner.innerHTML = `<b>${PATTERNS[ev.pattern].name}</b> <span class="c">+${v.chips}</span> <span class="m">+${v.mult}</span>`;
      bump(banner, 'show');
    }
    bump($(`[data-pattern="${ev.pattern}"]`), 'flash');
    sfx.line(i % 12);
  } else {
    const target = ev.trinketUid !== undefined ? $(`[data-trinket="${ev.trinketUid}"]`) : ev.cell !== undefined ? $(`[data-cell="${ev.cell}"]`) : $('.cm');
    popup(target, ev.text, ev.tone);
    if (ev.trinketUid !== undefined) bump(target, 'jiggle');
    else if (ev.cell !== undefined) bump(target?.querySelector('.tile') ?? null, 'ping');
    if (ev.tone === 'chips') sfx.chips(i % 15);
    else if (ev.tone === 'mult') sfx.mult(i % 15);
    else if (ev.tone === 'xmult') sfx.xmult();
    else if (ev.tone === 'gold') sfx.gold();
    else sfx.info();
  }
  if (chipsEl) { chipsEl.textContent = fmt(ev.chips); if (ev.tone === 'chips' || ev.tone === 'pattern') bump(chipsEl); }
  if (multEl) { multEl.textContent = fmt(ev.mult); if (ev.tone !== 'chips') bump(multEl); }
}

const LINE_CELLS: Record<string, number[]> = {
  r0: [0, 1, 2], r1: [3, 4, 5], r2: [6, 7, 8], c0: [0, 3, 6], c1: [1, 4, 7], c2: [2, 5, 8], d0: [0, 4, 8], d1: [2, 4, 6],
};

async function countUp(el: HTMLElement | null, from: number, to: number, ms: number) {
  if (!el) return;
  const start = performance.now();
  return new Promise<void>((res) => {
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.floor(from + (to - from) * e));
      if (k < 1) requestAnimationFrame(step);
      else res();
    };
    requestAnimationFrame(step);
  });
}

async function doTally() {
  if (!run || ui.animating || run.phase !== 'play') return;
  if (!run.grid.some((g) => g !== null)) return;
  ui.animating = true;
  ui.selected = [];
  render();
  const res: ScoreResult = scoreTally(run);
  const sp = ui.speed;
  if (!res.events.length) {
    const banner = $('#banner');
    if (banner) { banner.innerHTML = '<b>Nothing woven…</b>'; bump(banner, 'show'); }
    sfx.error();
    await sleep(700 / sp);
  }
  let i = 0;
  for (const ev of res.events) {
    playEvent(ev, i);
    i++;
    const base = ev.tone === 'pattern' ? 360 : ev.tone === 'xmult' ? 380 : 190;
    await sleep(Math.max(ev.tone === 'pattern' ? 140 : 50, base * Math.pow(0.96, i)) / sp);
  }
  document.querySelectorAll('.lit').forEach((e) => e.classList.remove('lit'));
  const totalEl = $('#cmTotal');
  if (totalEl) { totalEl.textContent = `= ${fmt(res.total)}`; bump(totalEl, 'show'); }
  sfx.total();
  await sleep(350 / sp);
  const scoreEl = $<HTMLElement>('#score');
  await countUp(scoreEl, run.score, run.score + res.total, 700 / sp);
  if (res.gold) popup($('#gold'), `+$${res.gold}`, 'gold');
  await sleep(450 / sp);
  applyTally(run, res);
  ui.lastTotal = res.total;
  ui.animating = false;
  render();
  const phase = run.phase as RunState['phase']; // applyTally mutates phase
  if (phase === 'reward') sfx.win();
  else if (phase === 'gameover') sfx.lose();
}

function act(name: string, el: HTMLElement, e: Event) {
  if (name !== 'start' && name !== 'help' && name !== 'close' && name !== 'close-bg' && name !== 'speed' && name !== 'mute' && !run) return;
  switch (name) {
    case 'start': startRun(); break;
    case 'retry': startRun(run!.seedText); break;
    case 'title': run = null; render(); break;
    case 'hand': selectTile(Number(el.dataset.id)); break;
    case 'cell': placeAt(Number(el.dataset.i)); break;
    case 'burn': doBurn(); break;
    case 'tally': void doTally(); break;
    case 'collect': {
      const wasBoss = run!.hour === 2;
      collectReward(run!);
      if (run!.phase === 'shop') { if (wasBoss) sfx.gold(); else sfx.buy(); }
      else if (run!.phase === 'gameover') sfx.lose();
      else if (run!.phase === 'victory') sfx.win();
      render();
      break;
    }
    case 'buy': if (buy(run!, Number(el.dataset.i))) sfx.buy(); else sfx.error(); render(); break;
    case 'sell': if (sell(run!, Number(el.dataset.uid))) sfx.gold(); ui.openTrinket = -1; render(); break;
    case 'move': if (!ui.animating) { moveTrinket(run!, Number(el.dataset.uid), Number(el.dataset.dir) as -1 | 1); sfx.select(); render(); } break;
    case 'trinket': ui.openTrinket = ui.openTrinket === Number(el.dataset.uid) ? -1 : Number(el.dataset.uid); render(); break;
    case 'reroll': if (reroll(run!)) sfx.buy(); else sfx.error(); render(); break;
    case 'leave': leaveShop(run!); ui.selected = []; ui.lastTotal = null; sfx.place(); render(); break;
    case 'bag': ui.modal = 'bag'; render(); break;
    case 'eraser': ui.modal = 'eraser'; render(); break;
    case 'erase': if (eraseTile(run!, Number(el.dataset.id))) { sfx.burn(); ui.modal = null; } else sfx.error(); render(); break;
    case 'help': ui.modal = 'help'; render(); break;
    case 'close': ui.modal = null; render(); break;
    case 'close-bg': if (e.target === el) { ui.modal = null; render(); } break;
    case 'speed': ui.speed = ui.speed >= 4 ? 1 : ui.speed * 2; saveSettings(); render(); break;
    case 'mute': ui.muted = !ui.muted; setMuted(ui.muted); saveSettings(); render(); break;
  }
}

app.addEventListener('click', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  e.stopPropagation();
  act(el.dataset.act!, el, e);
});

// Drag and drop from hand to cell (desktop convenience; click-to-place works everywhere).
app.addEventListener('dragstart', (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-act="hand"]');
  if (!el || ui.animating) return;
  e.dataTransfer?.setData('text/plain', el.dataset.id!);
  el.classList.add('dragging');
});
app.addEventListener('dragover', (e) => {
  const cell = (e.target as HTMLElement).closest('.cell');
  if (cell) e.preventDefault();
});
app.addEventListener('drop', (e) => {
  const cell = (e.target as HTMLElement).closest<HTMLElement>('.cell');
  const id = e.dataTransfer?.getData('text/plain');
  if (!cell || !id) return;
  e.preventDefault();
  placeAt(Number(cell.dataset.i), Number(id));
});

window.addEventListener('keydown', (e) => {
  if ((e.target as HTMLElement).tagName === 'INPUT') {
    if (e.key === 'Enter') startRun();
    return;
  }
  if (e.key === 'Escape' && ui.modal) { ui.modal = null; render(); return; }
  if (!run || run.phase !== 'play' || ui.modal) {
    if (run?.phase === 'reward' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $<HTMLElement>('[data-act="collect"]')?.click(); }
    return;
  }
  const k = e.key.toUpperCase();
  if (/^[1-9]$/.test(k)) { const t = run.hand[Number(k) - 1]; if (t) selectTile(t.id); return; }
  const cell = 'QWEASDZXC'.indexOf(k);
  if (cell >= 0 && k.length === 1) { placeAt(cell); return; }
  if (k === 'B') doBurn();
  if (k === ' ' || k === 'T' || k === 'ENTER') { e.preventDefault(); void doTally(); }
});

// Dev-only hook for automated play-testing from the browser console / Playwright.
if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__dttm = { get run() { return run; }, ui, render };
}

render();
