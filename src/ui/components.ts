import { STICKER_INFO, stickerLine } from '../game/stickers';
import type { Sticker } from '../game/types';
import { tileClass } from './pixel-tiles';
import { lightLayer } from './tile-light-art';
import { artImg, artIcon, collectorPic } from './art';
import { wagerInfoHtml } from './wager';
import { BOSS_BY_ID } from '../game/bosses';
import { handFace, suitHidden } from '../game/run';
import { CHALLENGE_BY_ID } from '../game/challenges';
// Shared HTML building blocks: tiles, spirit/trinket cards and tooltip content.
import type { Edition, Enh, RunState, Seal, Tile, TrinketInst } from '../game/types';
import { TRINKET_BY_ID, copyTarget } from '../game/trinkets';
import { SPIRIT_BY_ID, type SpiritDef } from '../game/spirits';
import { EDITIONS } from '../game/editions';
import { SEALS } from '../game/seals';
import { FORTUNE_BY_ID, type FortuneDef } from '../game/fortunes';
import { CHARTER_BY_ID, type CharterDef } from '../game/charters';
import { TAG_BY_ID, type TagDef } from '../game/tags';
import { S } from './store';

/** Win sticker: the highest Debt you have won a run holding this trinket or Spirit Tile (Satchels carry the same ☾). */
export function winSticker(kind: 'trinkets' | 'spirits', id: string): string {
  const won = S.profile?.itemWins?.[kind]?.[id] ?? 0;
  const pawned = kind === 'trinkets' ? S.profile?.itemWins?.pawned?.[id] ?? 0 : 0;
  return (won ? `<span class="sticker inline d${won}" title="Won a run holding it, up to Debt ${won}">☾︎ ${won}</span>` : '')
    + (pawned ? `<span class="sticker inline pawn-won" title="Won a run while it was Pawned, up to Debt ${pawned}">Pawned ☾︎ ${pawned}</span>` : '');
}

export const ENH_INFO: Record<Enh, { label: string; desc: string }> = {
  none: { label: '', desc: '' },
  gilded: { label: 'Gilded', desc: 'Earns $1 when it scores (once per Tally).' },
  inked: { label: 'Inked', desc: '+20 Chips each time it scores.' },
  ember: { label: 'Ember', desc: '+4 Mult each time it scores.' },
  lucky: { label: 'Lucky', desc: 'Each time it scores: 1 in 5 for +20 Mult, and 1 in 15 for $8.' },
  iron: { label: 'Iron', desc: '×1.5 Mult while it stays in your hand when you Tally.' },
  rooted: { label: 'Rooted', desc: 'Stays on the Loom after a Tally until the round ends. +10 Chips when it scores, and +10 more for each Tally it has stayed.' },
  glass: { label: 'Glass', desc: '×1.5 Mult each time it scores. 1 in 4 chance to shatter after the Tally.' },
};

export const SUIT_NAME = { coin: 'Coin', moon: 'Moon', knot: 'Knot', omen: 'Omen' } as const;

/** Force text (not emoji) presentation for symbol glyphs. */
export const g = (glyph: string) => `${glyph}︎`;

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function tileName(t: Tile): string {
  if (t.spirit) return SPIRIT_BY_ID[t.spirit.id].name;
  if (t.suit === 'omen') return 'Omen';
  return `${t.rank} of ${SUIT_NAME[t.suit]}s`;
}

export function faceLabel(t: Tile): string {
  return t.suit === 'omen' ? 'Wild' : `${t.rank} of ${SUIT_NAME[t.suit]}s`;
}

/** A Spirit's level as a small dark plate with I, II or III in bronze, silver or gold. The level is the number of numerals as well as the
 *  colour, so it reads without colour. Drawn in whole art pixels: each numeral is a 3 x 3 serifed I, one pixel apart, on a plate 5 tall
 *  that grows with the level (7, 11, 15 wide) and sits centred under the glyph. */
function levelPlate(level: number): string {
  const lv = Math.max(1, Math.min(3, level));
  const w = 4 * lv + 3, left = 14 - (w - 1) / 2;
  const marks = Array.from({ length: lv }, (_, i) => { const x = 2 + i * 4; return `<g class="bar"><rect x="${x}" y="1" width="3" height="1"/><rect x="${x + 1}" y="2" width="1" height="1"/><rect x="${x}" y="3" width="3" height="1"/></g>`; }).join('');
  return `<svg class="lvl lv${lv}" style="left:calc(var(--u) * ${left});width:calc(var(--u) * ${w})" viewBox="0 0 ${w} 5" shape-rendering="crispEdges" aria-hidden="true"><rect class="pl" width="${w}" height="5"/>${marks}</svg>`;
}

/** A tile whose suit a Collector hides (the Fog, the Eclipse) keeps the rest to itself too: no enhancement, edition or seal. */
const veiled = (t: Tile): Tile => ({ ...t, enh: 'none', edition: 'base', seal: undefined });

export function tileHtml(t: Tile, opts: { hidden?: boolean; cls?: string; attrs?: string; button?: boolean; /** in the Bag view: described in full */ bag?: boolean } = {}): string {
  // The Masked Guest's impostor, unmasked on the Loom: a blank with the Guest's mask on it.
  if (t.impostor) return `<div role="img" aria-label="Impostor: a blank that scores nothing" class="tile impostor ${opts.cls ?? ''}" data-tip="tile:${t.id}" ${opts.attrs ?? ''}><span class="imp">☺</span></div>`;
  const hidden = !!opts.hidden && t.suit !== 'omen';
  if (hidden) t = veiled(t); // (so no class, mark or light below can give it away)
  const sp = t.spirit ? SPIRIT_BY_ID[t.spirit.id] : null;
  const ed = t.edition !== 'base' ? `ed-${t.edition}` : '';
  const tip = `data-tip="tile:${t.id}${opts.bag ? ':bag' : ''}"`;
  const enh = t.enh;
  // The face itself is a pixel sprite (src/ui/pixel-tiles.ts); this markup only adds what moves or changes colour.
  const px = tileClass({ suit: t.suit, rank: t.rank, enh, hidden, spirit: !!sp });
  if (sp) {
    return `<div aria-label="${sp.name} (Spirit Tile, level ${t.spirit!.level})" class="tile spirit rar-${sp.rarity} suit-${hidden ? 'hidden' : t.suit} ${px} ${ed} ${opts.cls ?? ''}" ${tip} ${opts.attrs ?? ''}>
      <i class="ring"></i><span class="sg">${artImg('spirit', sp.id) || g(sp.glyph)}</span>
      ${levelPlate(t.spirit!.level)}${sealDot(t)}
    </div>`;
  }
  let label = hidden ? `${t.rank}, suit hidden` : tileName(t) + (enh !== 'none' ? `, ${ENH_INFO[enh].label}` : '');
  // A tile the keyboard can choose says everything its face shows.
  if (opts.button) label = [label, t.edition !== 'base' ? EDITIONS[t.edition].name : '', t.seal ? SEALS[t.seal].name : ''].filter(Boolean).join(', ');
  return `<div role="${opts.button ? 'button' : 'img'}" aria-label="${label}" class="tile suit-${hidden ? 'hidden' : t.suit} enh-${enh} ${px} ${ed} ${opts.cls ?? ''}" ${hidden ? '' : tip} ${opts.attrs ?? ''}>${/\b(placed|in-hand)\b/.test(opts.cls ?? '') ? lightLayer({ suit: t.suit, rank: t.rank, enh, hidden }) : ''}${sealDot(t)}</div>`;
}

/** A Wax Seal: a pressed wax disc, lit from the top left and shadowed bottom right, with a symbol for what it does pressed into it
 *  (vermilion: a ring and dot, scores again; gold: an ingot; jade: a leaf, like the Fortune sprig; indigo: a plus, one more in hand).
 *  Drawn in whole art pixels like the tile art, so the symbol (not only the colour) tells the seals apart. */
const WAX = ['..oooo...', '.oooooooo', 'ooooooooo', 'ooooooooo', 'ooooooooo', 'ooooooooo', 'oooooooo.', '.ooooooo.', '...ooo...'];
const SEAL_GLYPH: Record<Seal, string[]> = {
  vermilion: ['.XXX.', 'X...X', 'X.X.X', 'X...X', '.XXX.'],
  gold: ['X...X', 'XXXXX', 'XXXXX', '.XXX.', '.....'],
  jade: ['..XXX', '.XXXX', 'XXXX.', 'XXX..', 'X....'],
  indigo: ['..X..', '..X..', 'XXXXX', '..X..', '..X..'],
};
/** Wax colours: main, lit edge, shaded edge and pressed-in symbol. */
const SEAL_SHADES: Record<Seal, [string, string, string]> = {
  vermilion: ['#d8432f', '#ff8a6e', '#7a1d12'],
  gold: ['#e8b04a', '#ffe39a', '#8a5a10'],
  jade: ['#3fae8c', '#8ff0cf', '#135a45'],
  indigo: ['#6a6ee0', '#b4b8ff', '#2a2e8a'],
};
const sealSvgCache = new Map<Seal, string>();
function sealSvg(seal: Seal): string {
  const hit = sealSvgCache.get(seal);
  if (hit) return hit;
  const [main, lit, dark] = SEAL_SHADES[seal];
  const wax = new Set<string>();
  WAX.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'o') wax.add(`${x},${y}`); }));
  const px = new Map<string, string>();
  for (const k of wax) {
    const [x, y] = k.split(',').map(Number);
    const top = !wax.has(`${x},${y - 1}`) || !wax.has(`${x - 1},${y}`);
    const bot = !wax.has(`${x},${y + 1}`) || !wax.has(`${x + 1},${y}`);
    px.set(k, top && !bot ? lit : bot ? dark : main);
  }
  const sym = new Set<string>();
  SEAL_GLYPH[seal].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') sym.add(`${x + 2},${y + 2}`); }));
  for (const k of sym) px.set(k, dark);
  for (const k of sym) { const [x, y] = k.split(',').map(Number); const n = `${x + 1},${y + 1}`; if (!sym.has(n) && px.get(n) === main) px.set(n, lit); }
  const rects = [...px].map(([k, c]) => { const [x, y] = k.split(','); return `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`; }).join('');
  const svg = `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  sealSvgCache.set(seal, svg);
  return svg;
}
/** Deal badges (Bound, Pawned): a small pixel mark in the slot's top-left corner, so a deal reads by shape and not only by
 *  outline colour (Editions use colour frames). Same whole-pixel SVG approach as the Wax Seal above.
 *  Keys: o = dark outline, m = body, l = lit edge, h = hole / pressed detail. */
const DEAL_ART: Record<'bound' | 'pawned', { rows: string[]; pal: Record<string, string> }> = {
  // A padlock: shackle on top, a steel body with a keyhole.
  bound: {
    rows: ['..ooooo..', '.ollllo..', '.ol...lo.', '.ol...lo.', 'ooooooooo', 'ollmmmmmo', 'olmmhmmmo', 'olmmhmmmo', 'ooooooooo'],
    pal: { o: '#06040e', l: '#f4f1e8', m: '#c9c2e0', h: '#06040e' },
  },
  // The pawnbroker's sign: three balls hung in a triangle.
  pawned: {
    rows: ['.ooo.ooo.', 'ohmmohmmo', 'ommmommmo', 'ommmommmo', '.ooooooo.', '..ohmmo..', '..ommmo..', '..ommmo..', '...ooo...'],
    pal: { o: '#06040e', m: '#ff6fc8', h: '#ffd1ee' },
  },
};
const dealSvgCache = new Map<string, string>();
function dealSvg(kind: 'bound' | 'pawned'): string {
  const hit = dealSvgCache.get(kind);
  if (hit) return hit;
  const { rows, pal } = DEAL_ART[kind];
  const rects = rows.flatMap((row, y) => [...row].map((ch, x) => (pal[ch] ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${pal[ch]}"/>` : ''))).join('');
  const svg = `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
  dealSvgCache.set(kind, svg);
  return svg;
}
/** The corner badge for a deal: a padlock (Bound), the three-ball pawn sign (Pawned) or the rounds left (Borrowed). */
export function dealBadge(sticker: Sticker | undefined, left?: number, title = ''): string {
  if (!sticker) return '';
  const t = title ? ` title="${title}"` : '';
  if (sticker === 'borrowed') return `<span class="stk-badge stk-n"${t}>${left ?? ''}</span>`;
  return `<span class="stk-badge stk-${sticker}-mark"${t}>${dealSvg(sticker)}</span>`;
}

/** The seal's mark on a tile (also used by the rules binder's demo tile). */
export function sealMark(seal: Seal): string {
  return `<span class="seal-dot seal-${seal}" title="${SEALS[seal].name}">${sealSvg(seal)}</span>`;
}
function sealDot(t: Tile): string {
  return t.seal ? sealMark(t.seal) : '';
}

export function sealLine(t: Tile): string {
  return t.seal ? `<p class="seal-line"><span class="tag seal-tag seal-${t.seal}">${SEALS[t.seal].name}</span> ${SEALS[t.seal].desc}</p>` : '';
}

export function fortuneInfoHtml(f: FortuneDef): string {
  return `<div class="info fortune-info">
    <div class="info-head"><span class="info-glyph fortune-g ${artImg('fortune', f.id) ? 'has-art' : ''}">${artImg('fortune', f.id) || g(f.glyph)}</span><div><b>${f.name}</b><small>Fortune · ${f.group}</small></div></div>
    <p>${f.desc}</p>
    ${f.playOnly ? '<p class="next-lv">Use while playing a round.</p>' : f.target ? '<p class="next-lv">Select tiles in your hand (or in a Fortune Pack), then use it.</p>' : ''}
  </div>`;
}

export function editionTag(e: Edition): string {
  return e === 'base' ? '' : `<span class="ed-tag ed-${e}">${EDITIONS[e].name}</span>`;
}

export function spiritInfoHtml(d: SpiritDef, level: number, edition: Edition, n = 0): string {
  return `<div class="info spirit-info">
    <div class="info-head"><div><b>${d.name}</b>${winSticker('spirits', d.id)}<small>${d.rarity} spirit · Lv ${level}</small></div></div>
    <div class="tags"><span class="tag">${d.trigger}</span><span class="tag imp">${d.impact}</span>${editionTag(edition)}</div>
    <p>${d.desc(level, n)}</p>
    ${edition !== 'base' ? `<p class="ed-line">${EDITIONS[edition].name}: ${EDITIONS[edition].tileDesc}</p>` : ''}
    <p class="face">Counts as: ${d.suit === 'omen' ? 'any tile (wild)' : `${d.rank} of ${SUIT_NAME[d.suit]}s`}${d.faces && d.suit !== 'omen' ? ' (and more, see ability)' : ''}</p>
    ${level < 3 ? `<p class="next-lv">Lv ${level + 1}: ${d.desc(level + 1, n)}</p>` : ''}
    <p class="flavor">“${d.flavor}”</p>
  </div>`;
}

/** Spirit tooltip for a specific tile (adds its seal, if stamped). */
export function spiritTileInfo(t: Tile): string {
  const html = spiritInfoHtml(SPIRIT_BY_ID[t.spirit!.id], t.spirit!.level, t.edition, t.spirit!.n);
  return t.seal ? html.replace(/<\/div>\s*$/, `${sealLine(t)}</div>`) : html;
}

export function trinketInfoHtml(t: { id: string; edition: Edition; n?: number; uid?: number; sticker?: Sticker; left?: number }, run: RunState | null): string {
  const d = TRINKET_BY_ID[t.id];
  const desc = d.liveDesc && run ? d.liveDesc({ uid: t.uid ?? 0, id: t.id, n: t.n ?? 0, edition: t.edition }, run) : d.desc;
  return `<div class="info">
    <div class="info-head"><div><b>${d.name}</b>${winSticker('trinkets', t.id)}<small>${d.rarity} trinket</small></div></div>
    ${t.edition !== 'base' ? `<div class="tags">${editionTag(t.edition)}</div>` : ''}
    <p>${desc}</p>
    ${t.edition !== 'base' ? `<p class="ed-line">${EDITIONS[t.edition].name}: ${EDITIONS[t.edition].trinketDesc}</p>` : ''}
    ${t.sticker ? `<p class="stk-line stk-${t.sticker}"><b>${stickerLine(t)}</b> ${STICKER_INFO[t.sticker].desc}</p>` : ''}
  </div>`;
}

export function plainTileInfo(t: Tile): string {
  const lines = [`<b>${t.suit === 'omen' ? 'Omen' : faceLabel(t)}</b>`];
  if (t.suit === 'omen') lines.push('<p>Wild: counts as whatever tile makes each line best. Gives 5 Chips.</p>');
  else lines.push(`<p>Scores ${t.rank} Chips each time its line scores.</p>`);
  if (t.enh !== 'none') lines.push(`<p><span class="tag">${ENH_INFO[t.enh].label}</span> ${ENH_INFO[t.enh].desc}</p>`);
  if (t.edition !== 'base') lines.push(`<p>${editionTag(t.edition)} ${EDITIONS[t.edition].tileDesc}</p>`);
  if (t.seal) lines.push(sealLine(t));
  return `<div class="info">${lines.join('')}</div>`;
}

/** Find a tile anywhere the player can see it. */
export function findTile(run: RunState | null, id: number): Tile | undefined {
  if (!run) return undefined;
  return (
    run.hand.find((t) => t.id === id) ??
    run.grid.find((t) => t?.id === id) ??
    run.bag.find((t) => t.id === id) ??
    run.shop.find((s) => s.tile?.id === id)?.tile ??
    run.pack?.dealt.find((t) => t.id === id) ??
    run.pack?.options.find((o) => o.tile?.id === id)?.tile ??
    undefined
  ) as Tile | undefined;
}

export function tipContent(key: string, run: RunState | null): string | null {
  const [kind, a, b, c] = key.split(':');
  if (kind === 'tile') {
    const real = findTile(run, Number(a));
    if (!real) return null;
    // The Bag view is open and complete: every tile there is described in full, whether or not it is also in the hand.
    if (b === 'bag') return real.spirit ? spiritTileInfo(real) : plainTileInfo(real);
    // The Masked Guest: a Spirit still in hand reads as the plain tile it pretends to be, down to its tooltip.
    const inHand = run?.phase === 'play' && run.hand.some((h) => h.id === real.id);
    let t = inHand ? handFace(run, real) : real;
    // Suits hidden: a Spirit is still named, but its edition and seal are no more told here than they are drawn.
    if (inHand && suitHidden(run, t)) t = veiled(t);
    if (t.impostor) return '<div class="info"><b>Impostor</b><p>One of the Masked Guest\'s blanks, unmasked. It scores nothing, and the lines through it cannot score.</p></div>';
    return t.spirit ? spiritTileInfo(t) : plainTileInfo(t);
  }
  if (kind === 'fortune') return FORTUNE_BY_ID[a] ? fortuneInfoHtml(FORTUNE_BY_ID[a]) : null;
  if (kind === 'seal') return SEALS[a as keyof typeof SEALS] ? `<div class="info"><b>${SEALS[a as keyof typeof SEALS].name}</b><p>${SEALS[a as keyof typeof SEALS].desc}</p></div>` : null;
  if (kind === 'spirit') return spiritInfoHtml(SPIRIT_BY_ID[a], Number(b) || 1, (c as Edition) || 'base');
  if (kind === 'trinket') {
    const inst = run?.trinkets.find((t) => t.uid === Number(a));
    return inst ? trinketInfoHtml(inst, run) : null;
  }
  if (kind === 'trinketdef') return trinketInfoHtml({ id: a, edition: (b as Edition) || 'base' }, run);
  if (kind === 'charter') return CHARTER_BY_ID[a] ? charterInfoHtml(CHARTER_BY_ID[a]) : null;
  if (kind === 'collector') { const b2 = BOSS_BY_ID[a]; return b2 ? `<div class="info"><div class="info-head"><span class="info-glyph boss-g">${collectorPic(b2.id, g(b2.glyph), 'md')}</span><div><b>${b2.name}</b><small>${b2.finale ? 'The final Collector' : "Tonight's Collector"}</small></div></div><p>${b2.desc}</p></div>` : null; }
  if (kind === 'tag') return TAG_BY_ID[a] ? tagInfoHtml(TAG_BY_ID[a]) : null;
  if (kind === 'wager') return wagerInfoHtml(a, Number(b) || 0, c ?? '', run);
  if (kind === 'challenge') { const ch = CHALLENGE_BY_ID[a]; return ch ? `<div class="info"><b>${artIcon('challenge', ch.id, g(ch.glyph))} ${ch.name}</b> <small>Challenge</small><ul class="small">${ch.rules.map((x) => `<li>${x}</li>`).join('')}</ul></div>` : null; }
  return null;
}

/** On the rack: an engine's live value (each character its own cell, for the split-flap; see rack-fx.ts) and, on a
 *  Rubbing Paper, a faint rubbing of what it copies. */
function rackExtras(t: TrinketInst): string {
  const run = S.run;
  if (!run) return '';
  const d = TRINKET_BY_ID[t.id];
  let out = '';
  const v = d.badge?.(t, run);
  if (v) out += `<span class="tval" data-uid="${t.uid}" data-v="${esc(v)}">${[...v].map((c) => `<i>${esc(c)}</i>`).join('')}</span>`;
  if (d.copies) {
    const src = copyTarget(run.trinkets, t.uid);
    if (src) out += `<span class="rub" data-uid="${t.uid}" data-src="${src.uid}">${artIcon('trinket', src.id, g(TRINKET_BY_ID[src.id].glyph))}</span>`;
  }
  return out;
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** What a held trinket is called aloud: name, rarity, edition, its deal (Pawned, Bound, Borrowed) and whether it is disabled. */
export function trinketLabel(t: TrinketInst, disabled = false): string {
  const d = TRINKET_BY_ID[t.id];
  const deal = t.sticker === 'borrowed' ? stickerLine(t).replace(' · ', ', ') : t.sticker ? STICKER_INFO[t.sticker].name : '';
  return [d.name, `${cap(d.rarity)} trinket`, t.edition !== 'base' ? EDITIONS[t.edition].name : '', deal, disabled ? 'Disabled' : ''].filter(Boolean).join(', ');
}

/** What a Spirit on the shelf is called aloud: name, rarity, level, edition and seal. */
export function spiritLabel(t: Tile): string {
  const d = SPIRIT_BY_ID[t.spirit!.id];
  return [d.name, `${cap(d.rarity)} Spirit`, `level ${t.spirit!.level}`, t.edition !== 'base' ? EDITIONS[t.edition].name : '', t.seal ? SEALS[t.seal].name : ''].filter(Boolean).join(', ');
}

export function trinketSlotHtml(t: TrinketInst, opts: { disabled?: boolean; open?: boolean; body: string }): string {
  const d = TRINKET_BY_ID[t.id];
  // Same details box as a Spirit's or a market ware's (.ware-pop: arrow notch, kept on screen by popfit.ts).
  // Closed, hovering shows the plain tooltip instead.
  return `<div class="trinket rarity-${d.rarity} ed-${t.edition} ${t.sticker ? `stk-${t.sticker}` : ''} ${opts.disabled ? 'disabled' : ''} ${opts.open ? 'open' : ''}" data-trinket="${t.uid}" data-act="trinket" data-uid="${t.uid}" role="button" tabindex="0" aria-expanded="${!!opts.open}" aria-label="${esc(trinketLabel(t, opts.disabled))}" ${opts.open ? '' : `data-tip="trinket:${t.uid}"`}>
    <i class="cord" aria-hidden="true"></i><span class="tg">${artIcon('trinket', d.id, g(d.glyph))}</span>${rackExtras(t)}${dealBadge(t.sticker, t.left, stickerLine(t))}
    ${opts.open ? `<div class="ware-pop tr-pop">${opts.body}</div>` : ''}
  </div>`;
}

export function charterInfoHtml(c: CharterDef): string {
  const next = c.tier === 1 ? Object.values(CHARTER_BY_ID).find((x) => x.requires === c.id) : undefined;
  return `<div class="info"><b>${artIcon('charter', c.id, g(c.glyph))} ${c.name}</b> <small>Charter · tier ${c.tier}</small><p>${c.desc}</p>${next ? `<p class="muted">Unlocks <b>${next.name}</b> in later markets.</p>` : ''}</div>`;
}

export function tagInfoHtml(t: TagDef): string {
  return `<div class="info"><b>${artIcon('tag', t.id, g(t.glyph))} ${t.name}</b> <small>Tag</small><p>${t.desc}</p></div>`;
}

/** Tags waiting to act (or acting in this market) as small chips. */
export function tagChips(ids: string[]): string {
  return ids.map((id) => `<span class="tag-chip" data-tip="tag:${id}">${artIcon('tag', id, g(TAG_BY_ID[id].glyph))}</span>`).join('');
}

/** Owned Charters as small chips (hover for details). */
export function charterChips(ids: string[]): string {
  return ids.map((id) => `<span class="charter-chip" data-tip="charter:${id}">${artIcon('charter', id, g(CHARTER_BY_ID[id].glyph))}</span>`).join('');
}
