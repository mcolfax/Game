import { KIND_LABEL } from '../game/unlocks';
import type { RunState, ShopItem } from '../game/types';
import {
  activeBoss, isSealed, openCells, handSize, titheFor, targetFor, sellPrice, canSell, trinketSlots, spirits, spiritSlots,
  checkBuy, price, spiritSellPrice, spiritUpgradeCost, MAX_SPIRIT_LEVEL, HOUR_NAMES, NIGHTS, ERASER_COST,
} from '../game/run';
import { previewLines, fmt } from '../game/scoring';
import { PATTERNS, PATTERN_ORDER, patternValue } from '../game/patterns';
import { TRINKET_BY_ID } from '../game/trinkets';
import { SPIRIT_BY_ID } from '../game/spirits';
import { BOSS_BY_ID } from '../game/bosses';
import { SATCHEL_BY_ID, DEBTS } from '../game/satchels';
import { EDITIONS } from '../game/editions';
import { S } from './store';
import { tileHtml, trinketInfoHtml, trinketSlotHtml, spiritInfoHtml, editionTag, ENH_INFO, SUIT_NAME, tileName, g } from './components';
import { moonArt } from './icons';

function rackHtml(r: RunState, inShop: boolean): string {
  const boss = activeBoss(r);
  const slots: string[] = [];
  const n = Math.max(trinketSlots(r), r.trinkets.length);
  for (let i = 0; i < n; i++) {
    const t = r.trinkets[i];
    if (!t) { slots.push(`<div class="trinket empty"></div>`); continue; }
    const disabled = i === 0 && !!boss?.disableFirstTrinket;
    const body = `${trinketInfoHtml(t, r)}
      ${disabled ? '<p class="warn">Stolen by the Thief this hour.</p>' : ''}
      <div class="tip-actions">
        <button class="mini" data-act="move" data-uid="${t.uid}" data-dir="-1" ${i === 0 ? 'disabled' : ''} title="Move left">◀</button>
        <button class="mini" data-act="move" data-uid="${t.uid}" data-dir="1" ${i === r.trinkets.length - 1 ? 'disabled' : ''} title="Move right">▶</button>
        ${inShop ? `<button class="mini sell" data-act="sell" data-uid="${t.uid}" ${canSell(r, t.uid) ? '' : 'disabled'}>Sell $${sellPrice(t)}</button>` : ''}
      </div>`;
    slots.push(trinketSlotHtml(t, { disabled, open: S.ui.openTrinket === t.uid, body }));
  }
  return `<div class="rack" aria-label="Trinkets">${slots.join('')}<div class="rack-count">${r.trinkets.length}/${trinketSlots(r)}</div></div>`;
}

export function topbar(r: RunState | null, inShop: boolean): string {
  return `<header class="topbar">
    <button class="brand" data-act="menu" title="Main menu"><span class="brand-moon">☾</span> Debt to the Moon</button>
    ${r ? rackHtml(r, inShop) : ''}
    <div class="settings">
      <button class="icon-btn" data-act="speed" title="Scoring speed">${S.ui.speed}×</button>
      <button class="icon-btn" data-act="mute" title="Sound effects">${S.ui.muted ? '✕' : '♪'}</button>
      <button class="icon-btn ${S.ui.music ? '' : 'off'}" data-act="music" title="Music">♫</button>
      <button class="icon-btn" data-act="help" title="Rules">?</button>
    </div>
  </header>`;
}

function hourCard(r: RunState): string {
  const boss = activeBoss(r);
  const tonight = BOSS_BY_ID[r.bossId];
  return `<div class="hour-card ${boss ? 'is-boss' : ''}">
    <div class="night">Night ${r.night} <span>/ ${r.endless ? '∞' : NIGHTS}</span>${r.tutorial ? '' : ` · <span title="${esc2(DEBTS[r.debt - 1].desc)}">Debt ${r.debt}</span>`}</div>
    <div class="hour-name">${HOUR_NAMES[r.hour]}</div>
    <div class="hour-dots">${[0, 1, 2].map((h) => `<i class="${h < r.hour ? 'done' : h === r.hour ? 'now' : ''}"></i>`).join('')}</div>
    ${r.tutorial && !boss ? '' : boss
      ? `<div class="boss"><span class="bg">${g(boss.glyph)}</span><div><b>${boss.name}</b><p>${boss.desc}</p></div></div>`
      : `<div class="boss upcoming"><span class="bg">${g(tonight.glyph)}</span><div><small>Tonight's Collector</small><b>${tonight.name}</b><p>${tonight.desc}</p></div></div>`}
  </div>`;
}

const esc2 = (s: string) => s.replace(/"/g, '&quot;');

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
    <div class="cm-total" id="cmTotal">${S.ui.lastTotal !== null ? `<small>last Tally</small>${fmt(S.ui.lastTotal)}` : '&nbsp;'}</div>
    <div class="counters">
      <div><label>Tallies</label><b class="c-tally">${r.talliesLeft}</b></div>
      <div><label>Burns</label><b class="c-burn">${r.burnsLeft}</b></div>
      <div><label>Purse</label><b class="c-gold" id="gold">$${r.gold}</b></div>
    </div>
    <div class="tithe">Tithe due at dawn: <b>$${titheFor(r, r.night)}</b></div>
  </aside>`;
}

function rightPanel(r: RunState): string {
  const rows = PATTERN_ORDER.map((id) => {
    const p = PATTERNS[id];
    const v = patternValue(id, r.levels[id]);
    return `<li data-pattern="${id}"><span class="pn">${p.name}<small>lv ${r.levels[id]}</small></span><span class="pv"><i class="c">${v.chips}</i>×<i class="m">${v.mult}</i></span><span class="pr">${p.rule}</span></li>`;
  }).join('');
  const sp = spirits(r);
  return `<aside class="panel right">
    <h3>Patterns</h3>
    <ul class="patterns">${rows}</ul>
    <p class="note">Each line scores its best pattern. All lines pool into one Chips × Mult.</p>
    <div class="spirit-strip" title="Spirit Tiles in your bag">
      ${sp.map((t) => `<span class="sp-chip rar-${SPIRIT_BY_ID[t.spirit!.id].rarity}" data-tip="tile:${t.id}">${g(SPIRIT_BY_ID[t.spirit!.id].glyph)}</span>`).join('') || '<span class="muted">No Spirit Tiles yet</span>'}
    </div>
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
    const arrow = { r: '◂', c: '▾', d: id === 'd0' ? '↘' : '↙' }[id[0] as 'r' | 'c' | 'd'];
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

// Only newly drawn tiles play the deal animation.
const dealt = new Set<number>();

function handBar(r: RunState): string {
  const boss = activeBoss(r);
  const busy = S.ui.animating || r.phase !== 'play';
  const tiles = r.hand.map((t, i) => {
    const sel = S.ui.selected.includes(t.id) ? 'sel' : '';
    const held = t.spirit && SPIRIT_BY_ID[t.spirit.id].onHeld ? 'held-power' : '';
    const fresh = dealt.has(t.id) ? '' : 'fresh';
    dealt.add(t.id);
    return tileHtml(t, { hidden: boss?.hideSuits, cls: `in-hand ${sel} ${held} ${fresh}`, attrs: `data-act="hand" data-id="${t.id}" data-hand-tile="${t.id}" draggable="true" data-i="${i}" style="--i:${i}"` });
  }).join('');
  const placed = r.grid.some((g) => g !== null);
  const canBurn = !busy && r.burnsLeft > 0 && S.ui.selected.length > 0;
  const open = openCells(r).length;
  return `<footer class="handbar">
    <button class="btn burn" data-act="burn" ${canBurn ? '' : 'disabled'} title="Discard selected tiles and redraw (B)">Burn<small>${S.ui.selected.length ? `${S.ui.selected.length} selected` : 'select tiles'}</small></button>
    <div class="hand" style="--n:${r.hand.length}">${tiles}</div>
    <button class="btn primary tally" data-act="tally" ${!busy && placed ? '' : 'disabled'} title="Score the Loom now (Space)">Tally<small>${open ? `${open} open` : 'full'}</small></button>
    <div class="hand-hint">${S.ui.selected.length ? 'Click an empty cell to place your last-picked tile' : `Hand ${r.hand.length}/${handSize(r)} · pick a tile, then a cell · hover tiles to inspect`}</div>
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

export function playView(r: RunState): string {
  return `<div class="screen play">
    ${topbar(r, false)}
    ${leftPanel(r)}
    ${boardHtml(r)}
    ${rightPanel(r)}
    ${handBar(r)}
    ${r.phase === 'reward' ? rewardOverlay(r) : ''}
  </div>`;
}

// ---------------------------------------------------------------- market

function shopCard(item: ShopItem, i: number, r: RunState): string {
  const chk = checkBuy(r, i);
  const btn = item.sold
    ? `<button class="btn" disabled>Sold</button>`
    : `<button class="btn ${chk.ok ? 'primary' : ''}" data-act="buy" data-i="${i}" ${chk.ok ? '' : 'disabled'}>${chk.label}</button>`;
  const ed = item.edition && item.edition !== 'base' ? `ed-${item.edition}` : '';
  if (item.kind === 'trinket') {
    const d = TRINKET_BY_ID[item.trinketId!];
    return `<div class="card trinket-card rarity-${d.rarity} ${ed} ${item.sold ? 'sold' : ''}" data-tip="trinketdef:${d.id}:${item.edition ?? 'base'}">
      <div class="card-kind">Trinket · ${d.rarity}</div>
      <div class="big-glyph">${g(d.glyph)}</div><h4>${d.name}</h4>${editionTag(item.edition ?? 'base')}<p>${d.desc}</p>${btn}</div>`;
  }
  if (item.kind === 'spirit') {
    const t = item.tile!;
    const d = SPIRIT_BY_ID[t.spirit!.id];
    return `<div class="card spirit-card rar-${d.rarity} ${item.sold ? 'sold' : ''}">
      <div class="card-kind">Spirit Tile · ${d.rarity}</div>
      <div class="tile-wrap">${tileHtml(t)}</div><h4>${d.name}</h4>
      <div class="tags"><span class="tag">${d.trigger}</span><span class="tag imp">${d.impact}</span>${editionTag(t.edition)}</div>
      <p>${d.desc(1, 0)}</p>${btn}</div>`;
  }
  if (item.kind === 'tile') {
    const t = item.tile!;
    const desc = t.suit === 'omen' ? 'Wild. Counts as whatever tile makes each line best. Gives 5 Chips.'
      : [t.enh !== 'none' ? ENH_INFO[t.enh].desc : 'A plain tile. More copies of a number make Triads likelier.', t.edition !== 'base' ? `${EDITIONS[t.edition].name}: ${EDITIONS[t.edition].tileDesc}` : ''].filter(Boolean).join(' ');
    return `<div class="card tile-card ${item.sold ? 'sold' : ''}">
      <div class="card-kind">Tile for your bag</div>
      <div class="tile-wrap">${tileHtml(t)}</div><h4>${tileName(t)}${t.enh !== 'none' ? ` · ${ENH_INFO[t.enh].label}` : ''}</h4>
      <p>${desc}</p>${btn}</div>`;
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

function spiritShelf(r: RunState): string {
  const sp = spirits(r);
  const cards = sp.map((t) => {
    const d = SPIRIT_BY_ID[t.spirit!.id];
    const lvl = t.spirit!.level;
    const upCost = spiritUpgradeCost(t, r.mods.priceAdd);
    return `<div class="shelf-item rar-${d.rarity}">
      ${tileHtml(t, { cls: 'shelf-tile' })}
      <div class="shelf-body">
        <b>${d.name}</b> <small>Lv ${lvl}</small> ${editionTag(t.edition)}
        <p>${d.desc(lvl, t.spirit!.n)}</p>
        <div class="shelf-actions">
          ${lvl < MAX_SPIRIT_LEVEL ? `<button class="mini up" data-act="upgrade" data-id="${t.id}" ${r.gold >= upCost ? '' : 'disabled'} title="Lv ${lvl + 1}: ${esc2(d.desc(lvl + 1, t.spirit!.n))}">Upgrade $${upCost}</button>` : '<span class="maxed">Max level</span>'}
          <button class="mini sell" data-act="sell-spirit" data-id="${t.id}">Sell $${spiritSellPrice(t)}</button>
        </div>
      </div>
    </div>`;
  }).join('');
  return `<section class="spirit-shelf">
    <div class="shelf-head"><h3>Your Spirit Tiles</h3><span>${sp.length}/${spiritSlots(r)} slots</span></div>
    ${cards || '<p class="muted">No Spirit Tiles yet. Buy one from a stall — buying a copy of one you own merges it to the next level.</p>'}
  </section>`;
}

export function shopView(r: RunState): string {
  const boss = r.hour === 2 ? BOSS_BY_ID[r.bossId] : null;
  const eraseCost = price(r, ERASER_COST);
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
        <span>Debt <b>${fmt(targetFor(r, r.night, r.hour))}</b></span>
        <span>Tithe at dawn <b>$${titheFor(r, r.night)}</b></span>
        ${boss ? `<span class="boss-warn">${g(boss.glyph)} ${boss.name}: ${boss.desc}</span>` : ''}
      </div>
      <div class="stalls">${r.shop.map((it, i) => shopCard(it, i, r)).join('')}</div>
      ${spiritShelf(r)}
      <div class="shop-actions">
        <button class="btn" data-act="reroll" ${r.gold >= r.rerollCost ? '' : 'disabled'}>Reroll stalls $${r.rerollCost}</button>
        <button class="btn" data-act="eraser" ${!r.eraserUsed && r.gold >= eraseCost && r.bag.length > 12 ? '' : 'disabled'}>${r.eraserUsed ? 'Eraser used' : `Erase a tile $${eraseCost}`}</button>
        <button class="btn" data-act="bag">View bag (${r.bag.length})</button>
        <button class="btn primary big" data-act="leave">${r.hour === 2 ? 'Face the Collector' : r.hour === 0 ? `Begin Night ${r.night}` : `Into ${HOUR_NAMES[r.hour]}`} →</button>
      </div>
    </div>
  </div>`;
}

export function endView(r: RunState): string {
  const won = r.phase === 'victory';
  const sat = SATCHEL_BY_ID[r.satchelId];
  return `<div class="screen end ${won ? 'won' : 'lost'}">
    <div class="sheet">
      ${moonArt()}
      <h1>${won ? 'Dawn, Debt-Free' : r.endless ? 'The Endless Night Ends' : 'The Moon Collects'}</h1>
      <p class="sub">${won ? 'Eight nights paid in full. The Moon tips its hat.' : r.gameOverReason}</p>
      ${S.unlockedNow.length ? `<div class="unlocks"><h3>Unlocked for every future run</h3><div class="unlock-cards">${S.unlockedNow.map((u) => `<div class="unlock-card k-${u.kind}">
          <span class="u-glyph">${g(u.glyph)}</span><small>${u.kind === 'debt' ? 'Debt level' : KIND_LABEL[u.kind]}</small><b>${u.name}</b><p>${u.cond}</p></div>`).join('')}</div></div>` : ''}
      <ul class="stats">
        <li><span>Reached</span><b>Night ${r.night} · ${HOUR_NAMES[r.hour]}</b></li>
        <li><span>Satchel · Debt</span><b>${sat.name} · ${r.debt}</b></li>
        <li><span>Best Tally</span><b>${fmt(r.stats.bestTally)}</b></li>
        <li><span>Most lines in one Tally</span><b>${r.stats.bestLines}</b></li>
        <li><span>Spirits gathered</span><b>${spirits(r).map((t) => g(SPIRIT_BY_ID[t.spirit!.id].glyph)).join(' ') || '—'}</b></li>
        <li><span>Seed</span><b>${r.seedText}</b></li>
      </ul>
      <div class="title-actions">
        ${won ? '<button class="btn primary big" data-act="endless">Keep Weaving (Endless) →</button>' : ''}
        <button class="btn ${won ? '' : 'primary big'}" data-act="new-run">New Run</button>
        <button class="btn" data-act="retry">Retry Seed</button>
        <button class="btn" data-act="menu">Main Menu</button>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------- modals

export function rulesHtml(): string {
  return `<ol>
    <li><b>The Loom</b> is a 3×3 grid. Pick a tile from your hand, then click an empty cell.</li>
    <li>When the Loom is full (or you press <b>Tally</b>), all <b>8 lines</b> — 3 rows, 3 columns, 2 diagonals — are checked.</li>
    <li>Each line scores its best <b>pattern</b>. Every scoring line adds its Chips and Mult to one shared pool, and each tile in it adds its number in Chips. The center cell sits on 4 lines!</li>
    <li>Score = <span class="c">Chips</span> × <span class="m">Mult</span>. Reach the hour's debt within your Tallies.</li>
    <li><b>Burn</b>: select tiles and discard them for fresh draws. Limited per hour.</li>
    <li><b>Spirit Tiles</b> are named tiles with abilities. Some fire when scored, some when placed, some only while kept in hand, some change the whole Loom. Level them up to 3 by merging duplicates or upgrading.</li>
    <li><b>Trinkets</b> sit on your rack and fire left to right. Put ×Mult trinkets last.</li>
    <li>Each night: Dusk, Midnight and a <b>Collector</b> who bends the rules. After the Collector you pay the Moon's <b>tithe</b> in gold — if you can't, the run ends.</li>
    <li><b>Editions</b> are rare variants of tiles and trinkets: Gilt (+40 Chips), Lacquered (+8 Mult), Moonlit (×1.5 Mult), Eclipse (scores again / +1 trinket slot).</li>
  </ol>
  <h3>Patterns</h3>
  <ul class="help-patterns">${PATTERN_ORDER.map((id) => `<li><b>${PATTERNS[id].name}</b> — ${PATTERNS[id].rule}</li>`).join('')}</ul>`;
}

export function modalHtml(): string {
  const m = S.ui.modal;
  if (!m) return '';
  if (m === 'help') {
    return `<div class="overlay" data-act="close-bg"><div class="sheet help">
      <h2>How to Play</h2>${rulesHtml()}
      <div class="row-actions"><button class="btn primary" data-act="close">Got it</button><button class="btn" data-act="training">Open Training</button></div>
    </div></div>`;
  }
  if (m === 'welcome') {
    return `<div class="overlay"><div class="sheet welcome">
      ${moonArt()}
      <h2>Welcome to the Night Market</h2>
      <p>You owe the Moon. You pay it back by weaving tiles on the Loom.</p>
      <p>New here? The <b>Training</b> grounds teach the whole game in seven short, hands-on lessons (about 10 minutes). You can open them any time from the main menu.</p>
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
  const r = S.run!;
  const erasing = m === 'eraser';
  const inPile = new Set(r.drawPile.map((t) => t.id));
  const faded = (id: number) => (r.phase === 'play' && !inPile.has(id) ? 'drawn' : '');
  const sp = r.bag.filter((t) => t.spirit);
  const spiritRow = sp.length && !erasing
    ? `<div class="bag-row"><h4>Spirit Tiles · ${sp.length}/${spiritSlots(r)}</h4><div class="bag-tiles">${sp.map((t) => tileHtml(t, { cls: `mini-tile ${faded(t.id)}` })).join('')}</div></div>`
    : '';
  const groups = (['coin', 'moon', 'knot', 'omen'] as const).map((s) => {
    const ts = r.bag.filter((t) => t.suit === s && !t.spirit).sort((a, b) => a.rank - b.rank);
    if (!ts.length) return '';
    return `<div class="bag-row"><h4>${SUIT_NAME[s]}s · ${ts.length}</h4><div class="bag-tiles">${ts.map((t) =>
      tileHtml(t, { cls: `mini-tile ${faded(t.id)} ${erasing ? 'erasable' : ''}`, attrs: erasing ? `data-act="erase" data-id="${t.id}"` : '' }),
    ).join('')}</div></div>`;
  }).join('');
  return `<div class="overlay" data-act="close-bg"><div class="sheet bag">
    <h2>${erasing ? `Erase a tile ($${price(r, ERASER_COST)})` : 'Your Bag'}</h2>
    <p class="sub">${erasing ? 'Choose a plain tile to remove forever. Thinner bags mean likelier patterns. (Sell spirits from the shelf instead.)' : r.phase === 'play' ? 'Faded tiles are already drawn this hour. Hover a tile to inspect it.' : `${r.bag.length} tiles.`}</p>
    ${spiritRow}${groups}
    <button class="btn" data-act="close">Close</button>
  </div></div>`;
}

export { spiritInfoHtml };
