// Every option on the board. An option's run(k) plays it on a Stage (stage.js); k.v is the chosen variant.
const HAND = () => [T('moon', 4), T('knot', 3), T('coin', 5), T('coin', 7, 'gilded', 'vermilion'), T('moon', 8)];
const PLAIN = () => [T('moon', 4), T('knot', 3), T('coin', 5), T('moon', 8), T('knot', 6)];
const say = (k, a, b, x = 170, y = 122) => k.tag(`${nm(a)} is now ${nm(b)}`, x, y);

// ---- 1. a booster pack
const PACKS = {
  mirror: { item: 'mirror', name: 'Bronze Mirror', sel: [1, 3], n: 25 },
  ink: { item: 'ink_brush', name: 'Ink Brush', sel: [1, 2], n: 25 },
  ash: { item: 'ash', name: 'Pinch of Ash', sel: [1, 2], n: 23 },
};
const packOpen = (k) => { const d = PACKS[k.v], t = HAND(), p = k.pack(d.item, d.name, t, d.sel); return { d, t, p, act: k.v === 'mirror' ? [1] : d.sel }; };
/** The change itself, kept plain here: section 2 onwards is about how it looks. */
async function change(k, o, el, i) {
  const { x, y } = el._p;
  if (k.v === 'ash') { k.s('burn'); return k.crumble(el); }
  k.s(k.v === 'ink' ? 'draw' : 'spirit');
  await k.morph(el, k.v === 'mirror' ? o.t[3] : { ...o.t[i], enh: 'inked' }, { by: k.v === 'mirror' ? 'lr' : 'blot', edge: k.v === 'mirror' ? '#fff3c4' : '#4a4470' });
  k.ring(x, y); k.sparks(x, y);
}
const outcome = (k, o) => (k.v === 'mirror' ? `${nm(o.t[1])} is now ${nm(o.t[3])}` : k.v === 'ink' ? '2 tiles are now Inked <small>+20 Chips each</small>' : '2 tiles destroyed <small>for good</small>');
const PACK = [
  { k: 'N', n: 'Today', now: 1, d: 'For comparison: press Use and the window is gone.', run: async (k) => { const o = packOpen(k); await o.p.press(); await o.p.shut(0); k.tag(k.v === 'mirror' ? 'Reflected' : k.v === 'ink' ? '2 tiles became Inked' : '2 tiles turned to ash', 262, 200, 'dk'); } },
  { k: 'A', n: 'Hold, then close', d: 'The tile changes where it sits, with the result written over it. The window waits just under a second, then closes. Smallest change.', run: async (k) => {
    const o = packOpen(k); await o.p.press(); o.p.use._p.o = 0; k.lay(o.p.use);
    if (k.v === 'ash') await Promise.all(o.act.map((i) => change(k, o, o.p.t[i], i))); else for (const i of o.act) await change(k, o, o.p.t[i], i);
    k.tag(outcome(k, o), 240, 92); if (k.v === 'ash') await o.p.bag(23); await k.wait(950); if (k.fast) return; await o.p.shut();
  } },
  { k: 'B', n: 'Step forward', rec: 1, d: 'Everything else dims and the chosen tiles step up to the middle, large. They change there, hold for a beat, then drop into your bag as the window closes. You see what you made and where it went.', run: async (k) => {
    const o = packOpen(k); await o.p.press();
    const sh = k.put('<div class="shade"></div>', 170, 115, { o: 0 }); k.sc.insertBefore(sh, o.p.t[o.d.sel[0]]); sh.style.zIndex = 2;
    o.d.sel.forEach((i) => { const e = o.p.t[i]; e.classList.remove('sel'); k.sc.append(e); }); o.p.t.forEach((e, i) => { if (!o.d.sel.includes(i)) k.sc.insertBefore(e, sh); });
    k.s('place'); k.to(sh, { o: 0.72 }, 240).catch(() => {}); o.p.use.remove();
    await Promise.all(o.d.sel.map((i, j) => k.to(o.p.t[i], { x: 118 + j * 104, y: 108, s: 1.5 }, 300, POP)));
    if (k.v === 'ash') { const e = o.p.t; await Promise.all(o.act.map((i) => { k.to(e[i], { s: 1 }, 1).catch(() => {}); return change(k, o, e[i], i); })); } else for (const i of o.act) await change(k, o, o.p.t[i], i);
    k.tag(outcome(k, o), 170, 186); await k.wait(900); if (k.fast) return;
    if (k.v !== 'ash') await Promise.all(o.d.sel.map((i) => k.arc(o.p.t[i], { x: 300, y: 22, s: 0.3, o: 0.4 }, 380, 30).then(() => o.p.t[i].remove())));
    k.s('draw'); k.to(sh, { o: 0 }, 260).catch(() => {}); await Promise.all([o.p.bag(o.d.n), o.p.shut()]);
  } },
  { k: 'C', n: 'Before and after slip', d: 'The change plays in place, then a paper slip shows old and new side by side until you press OK. Nobody can miss it, but it is one more press every time.', run: async (k) => {
    const o = packOpen(k); await o.p.press(); for (const i of o.act) await change(k, o, o.p.t[i], i);
    const s = k.put(`<div class="slip">${o.d.name}<div style="height:${o.act.length > 1 ? 74 : 70}px"></div></div>`, 170, 260); k.s('print');
    await k.to(s, { y: 108 }, 260);
    o.act.forEach((i, j) => { const one = o.act.length === 1, x = one ? 120 : 102 + j * 98, a = k.tile(o.t[i], x, 112, { s: one ? 1 : 0.64 }); a.style.zIndex = 7; const b = k.tile(k.v === 'mirror' ? o.t[3] : { ...o.t[i], enh: 'inked' }, x + (one ? 100 : 46), 112, { s: one ? 1 : 0.64 }); b.style.zIndex = 7; if (k.v === 'ash') { k.draw(b, ashen(b._d)); b.style.filter = 'opacity(.45)'; } });
    if (o.act.length === 1) { const ar = k.put('<div style="color:#1a1530;font:800 24px Fraunces">→</div>', 170, 110); ar.style.zIndex = 7; }
    const ok = k.put('<div class="use">OK</div>', 170, 160); ok.style.zIndex = 8; await k.wait(1100);
  } },
];

// ---- 2. Bronze Mirror
const MH = (k) => { const t = HAND(), H = k.hand('mirror', t, [1, 3]); const a = k.tag('Changes', H.X(1), 134, 'dk', true), b = k.tag('Copied', H.X(3), 134, 'dk', true); H.clear = () => { a.remove(); b.remove(); }; H.src = t[3]; H.old = t[1]; return H; };
const MIRROR = [
  { k: 'A', n: 'The mirror passes over', rec: 1, d: 'The mirror lifts from its slot, catches the second tile’s reflection, then slides across the first and leaves that reflection behind. The cause, the source and the result all show.', run: async (k) => {
    const H = MH(k); await H.press(); H.clear(); k.s('spirit');
    await k.arc(H.it, { x: H.X(3), y: 118 }, 380, 20);
    const r = k.tile(H.src, H.X(3), 176, { s: 0.5, o: 0 }); r.classList.add('top'); k.pop(H.t[3], 1.14).catch(() => {}); await k.to(r, { y: 116, o: 0.9 }, 240);
    const l = H.X(1) - 40, e = H.X(1) + 30; k.to(r, { x: l, y: 158 }, 400, OUT).catch(() => {}); await k.to(H.it, { x: l, y: 160 }, 400, OUT);
    k.to(r, { x: e }, 460, 'linear').catch(() => {}); k.to(H.it, { x: e }, 460, 'linear').catch(() => {}); await k.morph(H.t[1], H.src, { by: 'lr', ms: 460, edge: '#fffdf0' });
    k.s('place'); k.ring(H.X(1), 176); k.sparks(H.X(1), 176); r.remove(); k.gone(H.it).catch(() => {}); say(k, H.old, H.src); await H.drop();
  } },
  { k: 'B', n: 'A reflection jumps across', d: 'A see-through double peels off the second tile, arcs over and lands on the first with a thump. Quickest to read, but the mirror itself does little.', run: async (k) => {
    const H = MH(k); await H.press(); H.clear(); k.gone(H.it).catch(() => {});
    const r = k.tile(H.src, H.X(3), 176, { o: 0.75 }); r.classList.add('top'); k.s('spirit'); await k.to(r, { y: 150, s: 1.15 }, 200);
    await k.arc(r, { x: H.X(1), y: 176, s: 1 }, 440, 60); r.remove(); k.face(H.t[1], H.src); k.s('place'); k.jolt(4); k.ring(H.X(1), 176); k.sparks(H.X(1), 176, undefined, 14); await k.pop(H.t[1], 1.25); say(k, H.old, H.src); await H.drop();
  } },
  { k: 'C', n: 'Turn it over', d: 'A dotted line of light runs from the second tile to the first, which turns over and comes back as its twin. The simplest to build, and the least like a mirror.', run: async (k) => {
    const H = MH(k); await H.press(); H.clear(); k.gone(H.it).catch(() => {}); k.s('line', 2);
    const ds = []; for (let i = 0; i < 9; i++) { const u = i / 8, d = k.put('<div class="sp" style="width:6px;height:6px;background:#ffd98a"></div>', H.X(3) + (H.X(1) - H.X(3)) * u, 140 - Math.sin(u * 3.14) * 16); ds.push(d); await k.wait(38); }
    await k.to(H.t[1], { sx: 0.02 }, 150, IN); k.face(H.t[1], H.src); k.s('flap', 2); await k.to(H.t[1], { sx: 1 }, 240, POP); ds.forEach((d) => d.remove()); k.sparks(H.X(1), 176); say(k, H.old, H.src); await H.drop();
  } },
];

// ---- 3. destroying
const ASH = (k) => {
  if (k.v === 'erase') { const H = k.hand(null, PLAIN(), [1], { where: 'Night Market: Erase a tile' }); H.use.textContent = 'Erase'; H.ids = [1]; H.end = 24; H.fill = []; return H; }
  const H = k.hand('ash', PLAIN(), [1, 2]); H.ids = [1, 2]; H.end = 23; H.fill = [T('coin', 2), T('moon', 1)]; return H;
};
const lost = (k, H) => k.tag(`${H.ids.length > 1 ? '2 tiles' : '1 tile'} destroyed <small>gone from your bag</small>`, 170, 112);
const DESTROY = [
  { k: 'A', n: 'Crumble and blow away', rec: 1, d: 'Each tile loosens into its own pixels, turns grey and drifts off on a draught. The bag count drops, the gap closes, new tiles are dealt. Clearly not a Burn, which is red and only until the round ends.', run: async (k) => {
    const H = ASH(k); await H.press(); if (H.it) { await k.arc(H.it, { x: H.X(1) - 30, y: 120 }, 320, 10); k.sparks(H.X(1), 140, ['#8d8798', '#c9c2d4'], 12, { down: 24 }); k.gone(H.it).catch(() => {}); }
    k.s('burn'); const ps = H.ids.map((i, j) => k.wait(j * 140).then(() => k.crumble(H.t[i]))); await k.wait(520); lost(k, H); H.bag(H.end).catch(() => {}); await Promise.all(ps); await H.refill(H.fill);
  } },
  { k: 'B', n: 'Ash settles, tile collapses', d: 'Ash pours over the tile from the top. The colour drains out, it holds for a breath, then falls into a small heap that fades. The most like the item’s own picture, and the slowest.', run: async (k) => {
    const H = ASH(k); await H.press();
    for (const i of H.ids) { const x = H.X(i); if (H.it) await k.arc(H.it, { x, y: 116, r: 12 }, 260, 10); k.sparks(x, 140, ['#8d8798', '#c9c2d4', '#5c5668'], 10, { r: 16, down: 34 }); k.s('draw'); await k.morph(H.t[i], ashen(H.t[i]._d), { by: 'down', ms: 360, edge: '#d9d3e4' }); }
    if (H.it) k.gone(H.it).catch(() => {}); await k.wait(160); k.s('burn'); await Promise.all(H.ids.map((i) => k.crumble(H.t[i], { wind: 0, fall: 0.11, ms: 620, by: 'dith' }))); lost(k, H); await H.bag(H.end); await H.refill(H.fill);
  } },
  { k: 'C', n: 'Crack in two', d: 'Each tile splits down the middle, the halves tip over and fall off the table, and GONE is stamped on the gap. The loudest. Close to how a Glass tile shatters, so the two could be confused.', run: async (k) => {
    const H = ASH(k); await H.press(); if (H.it) k.gone(H.it).catch(() => {});
    for (const i of H.ids) {
      const x = H.X(i), q = H.t[i]._t; H.t[i]._p.o = 0; k.lay(H.t[i]); if (k.fast) continue;
      const a = k.tile(q, x, 176), b = k.tile(q, x, 176); a.style.clipPath = 'polygon(0 0,55% 0,42% 30%,58% 55%,44% 78%,52% 100%,0 100%)'; b.style.clipPath = 'polygon(55% 0,100% 0,100% 100%,52% 100%,44% 78%,58% 55%,42% 30%)';
      k.s('shatter'); k.jolt(4); k.sparks(x, 176, ['#f6eedc', '#c9b68b'], 8); k.to(a, { x: x - 22, y: 270, r: -40 }, 520, IN).catch(() => {}); k.to(b, { x: x + 22, y: 270, r: 40 }, 520, IN).catch(() => {}); await k.wait(170);
    }
    const g = k.tag('GONE', H.ids.length > 1 ? (H.X(1) + H.X(2)) / 2 : H.X(1), 186, 'bad'); H.bag(H.end).catch(() => {}); await k.wait(650); if (!k.fast) { await k.gone(g); await H.refill(H.fill); }
  } },
];

// ---- 4. brushes
const BR = {
  inked: { it: 'ink_brush', n: 'Inked', b: '+20 Chips', e: '#4a4470', c: ['#1d1a2d', '#4a4470', '#8f88c4'] },
  ember: { it: 'ember_coal', n: 'Ember', b: '+4 Mult', e: '#ffb060', c: ['#ff7a2a', '#ffd98a', '#e5533a'] },
  glass: { it: 'glass_bead', n: 'Glass', b: '×1.5 Mult, may shatter', e: '#ffffff', c: ['#cfe6f7', '#ffffff', '#9bbbd6'], one: 1 },
  lucky: { it: 'dice_brush', n: 'Lucky', b: 'sometimes +20 Mult or $8', e: '#9fe0a8', c: ['#2f9e5e', '#9fe0a8', '#e3f2d4'] },
  iron: { it: 'iron_filings', n: 'Iron', b: '×1.5 Mult while in hand', e: '#eef1f6', c: ['#9aa1b0', '#5b6273', '#eef1f6'] },
  rooted: { it: 'root_water', n: 'Rooted', b: 'stays on the Loom', e: '#8fb56a', c: ['#5d7f3c', '#8fb56a', '#c8f0a0'] },
  gilded: { it: 'gold_leaf', n: 'Gilded', b: '+$1 when scored', e: '#fff3c4', c: ['#f1cf73', '#fff3c4', '#d9a53a'] },
};
const BH = (k) => { const d = BR[k.v], t = PLAIN(), sel = d.one ? [2] : [1, 2], H = k.hand(d.it, t, sel); H.d = d; H.go = sel.map((i) => ({ el: H.t[i], x: H.X(i), to: { ...t[i], enh: k.v } })); H.label = () => k.tag(`${d.one ? '' : '2 tiles are now '}${d.n} <small>${d.b}</small>`, d.one ? H.X(2) : (H.X(1) + H.X(2)) / 2, 112); return H; };
/** Each material in its own way: how it arrives, and how the tile takes it. */
const OWN = {
  inked: async (k, g, it) => { await k.to(it, { x: g.x + 14, y: 122, r: 30 }, 220); const dr = k.put('<div class="sp" style="width:10px;height:14px;background:#1d1a2d;outline:2px solid #8f88c4"></div>', g.x + 14, 140); await k.to(dr, { y: 188 }, 180, IN); dr.remove(); k.s('place'); k.sparks(g.x + 14, 188, BR.inked.c, 10, { r: 30 }); await k.morph(g.el, g.to, { by: 'blot', ms: 420, edge: '#4a4470' }); },
  ember: async (k, g, it) => { await k.to(it, { x: g.x, y: 196, s: 0.6, o: 0.95 }, 240); k.s('fire', 1); k.to(it, { o: 0 }, 300).catch(() => {}); for (let i = 0; i < 3; i++) k.sparks(g.x + i * 8 - 8, 190, BR.ember.c, 6, { r: 20, up: 60, ms: 760 }); await k.morph(g.el, g.to, { by: 'up', ms: 520, edge: '#ffb060' }); it._p.o = 1; },
  glass: async (k, g, it) => { await k.to(it, { x: g.x, y: 118 }, 260); await k.to(it, { y: 172, s: 0.3 }, 220, IN); it._p.o = 0; k.lay(it); k.s('chips', 9); k.ring(g.x, 176, '#cfe6f7'); await k.morph(g.el, g.to, { by: 'out', ms: 480, edge: '#ffffff' }); k.s('chips', 13); k.sparks(g.x, 168, BR.glass.c, 8, { r: 38 }); },
  lucky: async (k, g, it) => { k.s('dice'); await k.arc(it, { x: g.x, y: 128, r: it._p.r + 360 }, 420, 30); await k.to(it, { y: 138 }, 80, IN); k.ring(g.x, 176, '#9fe0a8'); await k.morph(g.el, g.to, { by: 'down', ms: 360, edge: '#9fe0a8' }); k.sparks(g.x, 176, BR.lucky.c, 8); },
  iron: async (k, g, it) => { await k.to(it, { x: g.x, y: 118 }, 220); k.gather(g.x, 176, BR.iron.c, 18); await k.wait(300); await k.morph(g.el, g.to, { by: 'dith', ms: 360, edge: '#eef1f6' }); k.s('clang'); k.ring(g.x, 176, '#c9ced8'); await k.shake(g.el, 4, 220); },
  rooted: async (k, g, it) => { await k.to(it, { x: g.x, y: 120, r: 25 }, 240); k.sparks(g.x, 142, ['#8fd0e8', '#cfeaf7'], 8, { r: 14, down: 40 }); k.s('root'); await k.wait(160); await k.morph(g.el, g.to, { by: 'up', ms: 620, edge: '#5d7f3c' }); k.sparks(g.x, 200, BR.rooted.c, 6, { r: 30 }); },
  gilded: async (k, g, it) => { await k.to(it, { x: g.x, y: 116 }, 220); k.gather(g.x, 172, BR.gilded.c, 14, 52); k.s('gold'); await k.wait(260); await k.morph(g.el, g.to, { by: 'diag', ms: 420, edge: '#ffffff' }); k.sparks(g.x, 172, BR.gilded.c, 8); },
};
const BRUSH = [
  { k: 'A', n: 'One stroke', d: 'The Fortune sweeps across each tile like a brush and the new material appears behind it. The same for all seven, told apart by colour. Fast and tidy.', run: async (k) => {
    const H = BH(k); await H.press(); await k.arc(H.it, { x: H.go[0].x - 36, y: 156 }, 340, 20);
    for (const g of H.go) { await k.to(H.it, { x: g.x - 32, y: 156, r: -14 }, 90); k.s('draw', 2); k.to(H.it, { x: g.x + 30, r: 14 }, 380, 'linear').catch(() => {}); await k.morph(g.el, g.to, { by: 'lr', ms: 380, edge: H.d.e }); k.sparks(g.x, 176, H.d.c, 8); }
    k.s('place'); k.gone(H.it).catch(() => {}); H.label(); await H.drop();
  } },
  { k: 'B', n: 'Each in its own way', rec: 1, d: 'Ink drips and blots, coal sets the tile alight from below, a bead melts in and freezes, the die tumbles over it, filings fly in and clang, water makes roots climb, leaf floats down. You learn the seven by sight.', run: async (k) => {
    const H = BH(k); await H.press(); for (const g of H.go) await OWN[k.v](k, g, H.it); if (H.it._p.o) k.gone(H.it).catch(() => {}); else H.it.remove(); H.label(); await H.drop();
  } },
  { k: 'C', n: 'Flash and turn', d: 'Close to what the game tries now, but in the right order: the symbol lands first, then the tile turns over to its new face. Least work, least character.', run: async (k) => {
    const H = BH(k); await H.press();
    for (const g of H.go) { await k.arc(H.it, { x: g.x, y: 168, s: 0.7 }, 300, 34); k.ring(g.x, 176, H.d.c[1]); k.s('flap', 2); await k.to(g.el, { sx: 0.02 }, 120, IN); k.face(g.el, g.to); await k.to(g.el, { sx: 1 }, 220, POP); k.sparks(g.x, 176, H.d.c, 8); }
    k.gone(H.it).catch(() => {}); H.label(); await H.drop();
  } },
];

// ---- 5. dyes
const DY = { moon: { it: 'moon_dye', e: '#86a8ee', c: ['#3b63c4', '#86a8ee'] }, coin: { it: 'coin_dye', e: '#f6d067', c: ['#d99a1e', '#f6d067'] }, knot: { it: 'knot_dye', e: '#f6806a', c: ['#d23a26', '#f6806a'] } };
const DH = (k) => { const d = DY[k.v], o = { moon: ['coin', 'knot', 'coin'], coin: ['moon', 'knot', 'moon'], knot: ['coin', 'moon', 'coin'] }[k.v], t = [T('moon', 9), T(o[0], 3), T(o[1], 4), T(o[2], 5), T('knot', 8)], H = k.hand(d.it, t, [1, 2, 3]); H.d = d; H.go = [1, 2, 3].map((i) => ({ el: H.t[i], x: H.X(i), to: { ...t[i], suit: k.v } })); H.label = () => k.tag(`3 tiles are now ${SUIT[k.v]}`, 170, 120); return H; };
const DYE = [
  { k: 'A', n: 'Poured along the row', rec: 1, d: 'The dye tips over the first tile and runs along the row, and the colour soaks down through each tile in turn. One gesture, three tiles, about a second.', run: async (k) => {
    const H = DH(k); await H.press(); await k.arc(H.it, { x: H.X(1) - 12, y: 112, r: 0 }, 320, 10); await k.to(H.it, { r: 40 }, 140); k.s('draw', 3);
    k.to(H.it, { x: H.X(3) + 6 }, 620, 'linear').catch(() => {});
    await Promise.all(H.go.map((g, i) => k.wait(i * 230).then(() => { k.sparks(g.x, 142, H.d.c, 8, { r: 14, down: 34 }); return k.morph(g.el, g.to, { by: 'down', ms: 460, edge: H.d.e }); }))); k.s('place');
    k.gone(H.it).catch(() => {}); H.label(); await H.drop();
  } },
  { k: 'B', n: 'Dipped', d: 'The tiles drop together into a bath of dye at the bottom of the screen and come up in the new suit, dripping. Playful. The tiles are out of sight at the moment they change.', run: async (k) => {
    const H = DH(k); await H.press(); k.gone(H.it).catch(() => {});
    const b = k.put(`<div style="width:960px;height:70px;background:${H.d.c[0]};border-top:4px solid ${H.d.c[1]}"></div>`, 170, 270); b.style.zIndex = 5; await k.to(b, { y: 200 }, 260);
    await Promise.all(H.go.map((g, i) => k.to(g.el, { y: 226 }, 240, IN, i * 60))); k.s('place'); H.go.forEach((g) => { k.face(g.el, g.to); k.sparks(g.x, 168, H.d.c, 6, { up: 20 }); }); await k.wait(160);
    k.to(b, { y: 280 }, 360).catch(() => {}); await Promise.all(H.go.map((g, i) => k.to(g.el, { y: 176 }, 320, POP, i * 60))); H.go.forEach((g) => k.sparks(g.x, 204, H.d.c, 5, { r: 12, down: 20 })); H.label(); await H.drop();
  } },
  { k: 'C', n: 'Only the suit changes', d: 'The tile stays still and a drop blooms from the middle, redrawing just the suit and number. The quietest and quickest. All three go at once.', run: async (k) => {
    const H = DH(k); await H.press(); k.gone(H.it).catch(() => {}); k.s('spirit'); await Promise.all(H.go.map((g) => { k.ring(g.x, 180, H.d.e, 1.3); return k.morph(g.el, g.to, { by: 'out', ms: 460, edge: H.d.e }); })); H.label(); await H.drop();
  } },
];

// ---- 6. stamps
const SE = { vermilion: { n: 'Vermilion Seal', b: 'scores one extra time', c: ['#d8432f', '#ff8a6e'] }, gold: { n: 'Gold Seal', b: '+$2 when it scores', c: ['#e8b04a', '#ffe39a'] }, jade: { n: 'Jade Seal', b: 'burn it for a Fortune', c: ['#3fae8c', '#8ff0cf'] }, indigo: { n: 'Indigo Seal', b: '+1 hand size when placed', c: ['#6a6ee0', '#b4b8ff'] } };
const SH = (k) => { const t = PLAIN(), H = k.hand(k.v + '_stamp', t, [2]); H.d = SE[k.v]; H.g = H.t[2]; H.cx = H.X(2) + 20; H.cy = 153; H.set = () => k.trim(H.g, { ...t[2], seal: k.v }); H.label = () => k.tag(`${H.d.n} <small>${H.d.b}</small>`, 170, 108); return H; };
const STAMP = [
  { k: 'A', n: 'Slam', rec: 1, d: 'The stamp rises, hangs, then comes down hard on the corner. The tile squashes, the table jolts, and the stamp lifts to show the wax. It matches the PAID stamp on the receipt.', run: async (k) => {
    const H = SH(k); await H.press(); await k.arc(H.it, { x: H.cx, y: 84, s: 1.2 }, 340, 20); await k.wait(110); await k.to(H.it, { y: H.cy - 20, s: 1 }, 120, IN);
    k.s('register'); H.set(); k.jolt(7); k.sparks(H.cx, H.cy, H.d.c, 12, { r: 40 }); k.to(H.g, { y: 182, s: 0.92 }, 60).catch(() => {}); await k.wait(190); k.to(H.g, { y: 176, s: 1 }, 240, POP).catch(() => {}); await k.to(H.it, { y: 60, o: 0 }, 260); H.it.remove(); H.label(); await H.drop();
  } },
  { k: 'B', n: 'Wax, then press', d: 'A drop of wax falls and spreads on the corner, then the stamp presses a symbol into it. A small ceremony, and the longest of the three.', run: async (k) => {
    const H = SH(k); await H.press(); k.to(H.it, { x: H.cx + 52, y: 96 }, 280).catch(() => {});
    const w = k.put(`<div style="width:14px;height:18px;background:${H.d.c[0]};border:2px solid #06040e;border-radius:50%"></div>`, H.cx, 70); w.classList.add('top'); await k.to(w, { y: H.cy }, 320, IN); k.s('place'); await k.to(w, { s: 1.35 }, 180, POP);
    await k.to(H.it, { x: H.cx, y: H.cy - 20, s: 0.8 }, 260, IN); k.s('register'); w.remove(); H.set(); k.jolt(3); await k.wait(200); await k.to(H.it, { y: 70, o: 0 }, 260); H.it.remove(); k.ring(H.cx, H.cy, H.d.c[1], 1); H.label(); await H.drop();
  } },
  { k: 'C', n: 'The seal flies on', d: 'The seal appears large over the tile, spins once and shrinks onto its corner. You get a good look at the symbol. The stamp itself is barely used.', run: async (k) => {
    const H = SH(k); await H.press(); k.gone(H.it).catch(() => {}); const s = k.put(`<div style="width:18px;height:18px">${DTTM.sealSvg(k.v)}</div>`, 170, 96, { s: 1, o: 0 }); s.classList.add('top'); k.s('spirit'); await k.to(s, { s: 4, o: 1 }, 260, POP); await k.wait(260); await k.to(s, { x: H.X(2) + 22, y: 158, s: 1, r: 360 }, 340, IN); s.remove(); H.set(); k.s('place'); k.sparks(H.cx, H.cy, H.d.c, 10); await k.pop(H.g, 1.15); H.label(); await H.drop();
  } },
];

// ---- 7. Chisel
const CH = (k) => { const t = PLAIN(), H = k.hand('chisel', t, [1, 2]); H.go = [1, 2].map((i) => ({ el: H.t[i], x: H.X(i), a: t[i], to: { ...t[i], rank: t[i].rank + 1 } })); return H; };
const up = (k, g) => k.tag(`${g.a.rank} → ${g.to.rank}`, g.x, 130);
const CHIP = ['#f6eedc', '#c9b68b', '#87734a'];
const CHISEL = [
  { k: 'A', n: 'Two taps', rec: 1, d: 'Tap, tap, and chips fly. On the second tap the number jumps up by one and the old and new numbers show above the tile.', run: async (k) => {
    const H = CH(k); await H.press();
    for (const g of H.go) { await k.arc(H.it, { x: g.x - 26, y: 138, r: -25 }, 260, 14); for (let j = 0; j < 2; j++) { await k.to(H.it, { x: g.x - 16, y: 150, r: 8 }, 80, IN); k.s('place'); k.sparks(g.x - 18, 158, CHIP, 7, { r: 34, down: 10 }); k.shake(g.el, 2, 120).catch(() => {}); if (j) { k.face(g.el, g.to); k.pop(g.el, 1.16).catch(() => {}); up(k, g); } else await k.to(H.it, { x: g.x - 26, y: 138, r: -25 }, 120); } await k.wait(120); }
    k.gone(H.it).catch(() => {}); await H.drop();
  } },
  { k: 'B', n: 'The number rolls over', d: 'A large counter appears over each tile and rolls from the old number to the new, then the tile takes it. The easiest to read, with the least chiselling.', run: async (k) => {
    const H = CH(k); await H.press(); k.gone(H.it).catch(() => {});
    await Promise.all(H.go.map(async (g, i) => { await k.wait(i * 160); const p = k.put(`<div style="width:34px;height:40px;overflow:hidden;background:#14102a;border:2px solid #e8b04a;font:800 28px/36px JetBrains Mono,monospace;color:#ffd98a;text-align:center"><div>${g.a.rank}<br>${g.to.rank}</div></div>`, g.x, 118); k.s('flap', 3); await k.wait(200); const r = p.firstChild; r.style.transform = 'translateY(-36px)'; await k.run(r, [{ transform: 'none' }, { transform: 'translateY(-36px)' }], 300, 'steps(6)'); k.face(g.el, g.to); k.sparks(g.x, 176); await k.pop(g.el, 1.14); })); await H.drop();
  } },
  { k: 'C', n: 'Carved line by line', d: 'The chisel scrapes down the face and the new number appears row by row under it, with dust falling.', run: async (k) => {
    const H = CH(k); await H.press();
    for (const g of H.go) { await k.arc(H.it, { x: g.x + 4, y: 124 }, 240, 14); k.to(H.it, { y: 180 }, 420, 'linear').catch(() => {}); k.s('draw'); k.sparks(g.x - 10, 160, CHIP, 9, { r: 26, down: 40, ms: 800 }); await k.morph(g.el, g.to, { by: 'rows', ms: 420, edge: '#ffffff' }); up(k, g); }
    k.gone(H.it).catch(() => {}); await H.drop();
  } },
];

// ---- 8. Moonlight
const ED = { gilt: ['Silvered', '+40 Chips', '#eef3fa'], lacquer: ['Lacquered', '+8 Mult', '#e5533a'], moonlit: ['Moonlit', '×1.5 Mult', '#b9a2ff'], eclipse: ['Umbral', 'scores one extra time', '#b38cff'] };
const LH = (k) => { const t = PLAIN(), H = k.hand('moonlight', t, [2]); H.g = H.t[2]; H.set = (e) => k.trim(H.g, { ...t[2], ed: e }); H.label = () => k.tag(`${ED[k.v][0]} <small>${ED[k.v][1]}</small>`, 170, 112); return H; };
const MOON = [
  { k: 'A', n: 'A moonbeam', d: 'The Loom dims and a beam comes down on the tile, which lifts in it, glows white and comes back with its sheen. Calm and pretty. The result arrives without suspense.', run: async (k) => {
    const H = LH(k); await H.press(); const sh = k.put('<div class="shade"></div>', 170, 115, { o: 0 }); k.to(sh, { o: 0.55 }, 260).catch(() => {}); await k.arc(H.it, { x: 170, y: 30 }, 360, 10); const b = k.put('<div class="beam"></div>', 170, 115, { o: 0 }); k.sc.append(H.g); k.s('spirit');
    await k.to(b, { o: 1 }, 240); await k.to(H.g, { y: 160 }, 260); H.g.style.filter = 'brightness(3)'; await k.wait(200); H.set(k.v); H.g.style.filter = ''; k.ring(170, 160, ED[k.v][2]); k.sparks(170, 160, ['#fff', ED[k.v][2]], 12); k.to(b, { o: 0 }, 300).catch(() => {}); k.to(sh, { o: 0 }, 300).catch(() => {}); k.gone(H.it).catch(() => {}); H.label(); H.g._p.y = 176; k.lay(H.g); await H.drop();
  } },
  { k: 'B', n: 'The sheens take turns', rec: 1, d: 'Under the moon the tile runs through all four Editions, quick then slow, and stops on yours. Moonlight is a draw of the cards, and this is the only option that shows what you might have had.', run: async (k) => {
    const H = LH(k); await H.press(); await k.arc(H.it, { x: 170, y: 72 }, 340, 10); const ks = ['gilt', 'lacquer', 'moonlit', 'eclipse'], st = ks.indexOf(k.v) + 1;
    if (!k.fast) for (let i = 0; i < 9; i++) { const e = ks[(st + i + 3) % 4]; H.set(e); k.s('chips', i); if (i === 8) break; await k.wait(70 + i * i * 4.4); }
    H.set(k.v); k.s('unlock'); k.ring(170, 176, ED[k.v][2]); k.sparks(170, 176, ['#fff', ED[k.v][2]], 14); k.gone(H.it).catch(() => {}); H.label(); await k.pop(H.g, 1.22); await H.drop();
  } },
  { k: 'C', n: 'Clouds part', d: 'The tile goes dark, a beat passes, then light crosses it from the left and uncovers the sheen. A short held breath, without showing the other results.', run: async (k) => {
    const H = LH(k); await H.press(); k.gone(H.it).catch(() => {}); const d = H.g._d, t = H.g._t; await k.morph(H.g, ashen(ashen(d)), { by: 'dith', ms: 260, edge: '#1a1530' }); await k.wait(260); k.s('spirit'); await k.morph(H.g, t, { by: 'lr', ms: 480, edge: '#ffffff' }); H.set(k.v); k.sparks(170, 176, ['#fff', ED[k.v][2]], 12); H.label(); await H.drop();
  } },
];

// ---- 9. Star Shower
const PAT = [['echo', 'Echo', 1], ['triad', 'Triad', 2], ['chain', 'Chain', 1], ['stair', 'Stair', 1], ['thread', 'Thread', 3], ['pair', 'Pair', 2], ['prism', 'Prism', 1]];
const star = (k, x, y, ms = 420, dl = 0) => { const s = k.put('<div style="width:20px;height:20px;background:#ffd98a;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)"></div>', x + 90, -20, { o: dl ? 0 : 1, s: 1.3 }); s.classList.add('top'); return k.wait(dl).then(() => { s._p.o = 1; return k.to(s, { x, y, r: 180 }, ms, IN); }).then(() => s.remove()); };
const patCard = (k, i, x, y, o) => k.put(`<div class="card"><img alt="" src="art/star_${PAT[i][0]}.webp">${PAT[i][1]}<small>Lv ${PAT[i][2]}</small></div>`, x, y, o);
const STARS = [
  { k: 'A', n: 'Two cards, two stars', rec: 1, d: 'The two patterns appear over the Loom as cards. A star falls into each, the level ticks up and the new Chips and Mult show. They then shrink into the Patterns button, so you learn where levels live.', run: async (k) => {
    k.sc.classList.add('wide'); const it = k.item('star_shower', 42, 38), pb = k.put('<div class="plate">Patterns</div>', 292, 20); await k.wait(600); k.gone(it).catch(() => {}); k.s('spirit');
    const cs = [[1, 'Triad', '+25 Chips · +2 Mult'], [5, 'Pair', '+10 Chips · +1 Mult']].map(([i, , b], j) => ({ c: patCard(k, i, 104 + j * 132, 112, { s: k.fast ? 1 : 0.4 }), i, b, x: 104 + j * 132 })); await Promise.all(cs.map((c) => k.to(c.c, { s: 1 }, 260, POP)));
    for (const c of cs) { await star(k, c.x, 90, 340); k.s('mult', 8); k.ring(c.x, 92); k.sparks(c.x, 92, undefined, 12); c.c.querySelector('small').textContent = `Lv ${PAT[c.i][2]} → ${PAT[c.i][2] + 1}`; c.c.style.borderColor = '#ffd98a'; k.pop(c.c, 1.12).catch(() => {}); k.tag(`<small>${c.b}</small>`, c.x, 190); await k.wait(200); }
    await k.wait(800); if (k.fast) return; k.sc.querySelectorAll('.tag').forEach((t) => t.remove()); await Promise.all(cs.map((c) => k.arc(c.c, { x: 292, y: 20, s: 0.15, o: 0.3 }, 380, 10).then(() => c.c.remove()))); await k.pop(pb, 1.25);
  } },
  { k: 'B', n: 'Stars fall on the list', d: 'The Patterns list slides open and two stars land on their rows. You see every level at once, at the cost of a panel opening over the game.', run: async (k) => {
    k.sc.classList.add('wide'); const it = k.item('star_shower', 42, 38); await k.wait(500); k.gone(it).catch(() => {}); const rows = PAT.map((p, i) => k.put(`<div class="row"><span>${p[1]}</span><em>Lv ${p[2]}</em></div>`, k.fast ? 220 : 460, 26 + i * 29)); k.s('draw'); await Promise.all(rows.map((r, i) => k.to(r, { x: 220 }, 240, OUT, i * 25))); await k.wait(120);
    for (const i of [1, 5]) { const y = 26 + i * 29; await star(k, 220, y, 380); k.s('mult', 8); k.sparks(220, y, undefined, 12); rows[i].classList.add('on'); rows[i].querySelector('em').textContent = `Lv ${PAT[i][2]} → ${PAT[i][2] + 1}`; await k.pop(rows[i], 1.08); } await k.wait(700);
  } },
  { k: 'C', n: 'The light hops and stops', d: 'All seven patterns line up, a light hops along them, and stops on two. It shows that the two were random. More suspense, and the longest.', run: async (k) => {
    k.sc.classList.add('wide'); const ic = PAT.map((p, i) => k.item('star_' + p[0], 50 + (i % 4) * 80 + (i > 3 ? 40 : 0), i > 3 ? 158 : 62, { o: 0.4 })); await k.wait(400);
    let at = 0; for (const [stop, n] of [[1, 8], [5, 11]]) { if (!k.fast) for (let j = 0; j < n; j++) { at = (at + 1) % 7; ic.forEach((e, q) => { e.style.opacity = q === at || e.dataset.on ? 1 : 0.4; }); k.s('chips', j); await k.wait(50 + j * 12); } at = stop; ic.forEach((e, q) => { e.style.opacity = q === at || e.dataset.on ? 1 : 0.4; }); ic[stop].dataset.on = 1; ic[stop]._p.o = 1; const { x, y } = ic[stop]._p; k.s('mult', 8); k.ring(x, y); k.sparks(x, y); await k.pop(ic[stop], 1.3); k.tag(`${PAT[stop][1]} <small>Lv ${PAT[stop][2]} → ${PAT[stop][2] + 1}</small>`, x, y + 46); } await k.wait(400);
  } },
];

// ---- 10. Coin Toss
const purse = (k, x, y, big) => { const e = k.put(`<div class="plate" style="font-size:${big ? 26 : 18}px;color:#ffd98a">$12</div>`, x, y); e.count = async (ms = 420) => { for (let v = 13; v <= 24; v++) { e.textContent = '$' + v; if (!k.fast) { k.s('coin', v - 12); await k.wait(ms / 12); } } await k.pop(e, 1.25); }; return e; };
const COIN = [
  { k: 'A', n: 'Every coin splits in two', rec: 1, d: 'Your coins tip out of the purse in a stack, a second stack peels off the first, and both pour back in as the total counts up. It shows doubling rather than just “+$12”.', run: async (k) => {
    k.sc.classList.add('wide'); const it = k.item('coin_toss', 42, 38), p = purse(k, 292, 30); await k.wait(550); k.gone(it).catch(() => {});
    const a = []; for (let i = 0; i < 8; i++) { const c = k.put('<div class="coin"></div>', 292, 30, { s: 1.5 }); a.push(c); k.s('coin', i); k.arc(c, { x: 170, y: 186 - i * 14 }, 260, 20).catch(() => {}); await k.wait(36); } await k.wait(280);
    const b = a.map((c) => k.put('<div class="coin"></div>', 170, c._p.y, { s: 1.5 })); k.s('spirit'); await Promise.all([...a.map((c) => k.to(c, { x: 122 }, 260, POP)), ...b.map((c) => k.to(c, { x: 218 }, 260, POP))]); const d = k.tag('Doubled: +$12', 170, 210); await k.wait(520); if (k.fast) { p.textContent = '$24'; return; }
    d.remove(); k.tag('+$12', 292, 64); [...a, ...b].forEach((c, i) => k.wait(i * 18).then(() => k.arc(c, { x: 292, y: 30, s: 0.7 }, 300, 24)).then(() => c.remove()).catch(() => {})); await k.wait(200); await p.count();
  } },
  { k: 'B', n: 'Toss the coin', d: 'A large coin spins up, lands, and bursts into coins that fly to the purse. It suits the name, but nothing here is left to chance, and Glim’s Tithe Toss already uses a coin flip that can go wrong.', run: async (k) => {
    k.sc.classList.add('wide'); const it = k.item('coin_toss', 42, 38), p = purse(k, 292, 30); await k.wait(500); k.gone(it).catch(() => {}); const c = k.put('<img alt="" src="art/coin_heads.png" style="width:80px;height:80px">', 170, 260); k.s('toss'); await k.to(c, { y: 70 }, 380); if (!k.fast) for (let i = 0; i < 6; i++) { await k.to(c, { sx: 0.05, y: 76 + i * 8 }, 55, 'linear'); await k.to(c, { sx: 1 }, 55, 'linear'); }
    await k.to(c, { y: 150 }, 90, IN); k.s('tossLand'); k.jolt(4); k.sparks(170, 150, undefined, 14); for (let i = 0; i < 12 && !k.fast; i++) { const q = k.put('<div class="coin"></div>', 170, 150); k.arc(q, { x: 292, y: 30 }, 380 + i * 24, 40).then(() => q.remove()).catch(() => {}); } await k.wait(240); k.tag('+$12', 292, 64); await p.count();
  } },
  { k: 'C', n: 'The purse counts up', d: 'The purse grows, counts from $12 to $24 with a run of coin sounds, and settles. Under a second, and enough if you want this one quiet.', run: async (k) => {
    k.sc.classList.add('wide'); const it = k.item('coin_toss', 42, 38), p = purse(k, 292, 30); await k.wait(500); await k.arc(it, { x: 292, y: 30, s: 0.5 }, 320, 20); it.remove(); k.sparks(292, 30); await k.to(p, { s: 1.5, x: 276, y: 44 }, 160); k.tag('+$12', 276, 92); await p.count(520); await k.to(p, { s: 1, x: 292, y: 30 }, 180);
  } },
];

// ---- 11. Tea Leaves
const NEWF = [['moonlight', 'Moonlight'], ['gold_leaf', 'Gold Leaf']];
const slots = (k) => [0, 1].map((i) => k.put('<div class="slot"></div>', 42 + i * 72, 190));
const LEAF = ['#5d7f3c', '#8fb56a', '#3f5a28'];
const TEA = [
  { k: 'A', n: 'Leaves become Fortunes', d: 'The cup tips, leaves swirl down into your two empty slots, and each little pile turns into a Fortune. Close to the theme. You read the names at slot size.', run: async (k) => {
    k.sc.classList.add('hand'); slots(k); const it = k.item('tea_leaves', 42, 190); await k.wait(550); await k.arc(it, { x: 170, y: 70 }, 320, 10); await k.to(it, { r: -50 }, 180); k.s('draw', 2);
    for (let i = 0; i < 2; i++) { const x = 42 + i * 72; if (!k.fast) for (let j = 0; j < 9; j++) { const l = k.put('<div class="sp" style="width:6px"></div>', 150, 84); l.style.background = LEAF[j % 3]; k.arc(l, { x: x + (j % 3) * 10 - 10, y: 190 + (j % 2) * 8, r: 200 }, 380 + j * 24, 30).then(() => l.remove()).catch(() => {}); } await k.wait(480); const n = k.item(NEWF[i][0], x, 190, { s: k.fast ? 1 : 0.3 }); k.s('packLand', i); k.sparks(x, 190, LEAF, 8); await k.to(n, { s: 1 }, 220, POP); k.tag(NEWF[i][1], x + (i ? 12 : 0), 146 - i * 26); } k.gone(it).catch(() => {});
  } },
  { k: 'B', n: 'Two cards turned over', rec: 1, d: 'Two face-down cards slide out of the cup, turn over in the middle where you can read them, then drop into your slots. Same feel as opening a pack. With one free slot, one card.', run: async (k) => {
    k.sc.classList.add('hand'); slots(k); const it = k.item('tea_leaves', 42, 190); await k.wait(550); await k.arc(it, { x: 170, y: 80 }, 300, 10); k.sparks(170, 80, LEAF, 12);
    const cs = [0, 1].map(() => k.put('<div class="card back"></div>', 170, 84, { s: 0.5 })); k.gone(it).catch(() => {}); await Promise.all(cs.map((c, i) => k.to(c, { x: 118 + i * 104, s: 1 }, 260, POP)));
    for (let i = 0; i < 2; i++) { const c = cs[i]; k.s('packLand', i); await k.to(c, { sx: 0.02 }, 120, IN); c.className = 'card'; c.innerHTML = `<img alt="" src="art/${NEWF[i][0]}.webp">${NEWF[i][1]}`; await k.to(c, { sx: 1 }, 200, POP); } await k.wait(620); if (k.fast) return;
    await Promise.all(cs.map((c, i) => k.arc(c, { x: 42 + i * 72, y: 190, s: 0.6, o: 0 }, 340, 20))); cs.forEach((c, i) => { k.item(NEWF[i][0], 42 + i * 72, 190); k.sparks(42 + i * 72, 190); }); k.s('place'); await k.wait(200);
  } },
];

// ---- 12. Tallies and Burns
const CT = { tally: { it: 'sand_glass', w: 'Tallies', n: 3, add: 1, c: '', col: ['#4cc7a0', '#b0f0d8'] }, burn: { it: 'kindling', w: 'Burns', n: 2, add: 2, c: 'b', col: ['#e5533a', '#ffd98a'] } };
const counter = (k, y = 176) => { const d = CT[k.v], p = k.put(`<div class="plate" style="display:flex;gap:8px;align-items:center;font-size:16px">${d.w}<span class="pips ${d.c}">${'<s></s>'.repeat(d.n)}</span><em>${d.n}</em></div>`, 120, y); return { p, d, x: () => p._p.x + p.offsetWidth / 2 - 34, add: async () => { p.querySelector('.pips').append(h('<s></s>')); p.querySelector('em').textContent = p.querySelectorAll('s').length; const s = p.querySelector('s:last-child'); k.s(k.v === 'tally' ? 'chips' : 'fire', 1); await k.run(s, [{ transform: 'translateY(-22px) scale(1.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220, IN); k.sparks(p._p.x + p.offsetWidth / 2 - 32, y, d.col, 8); } }; };
const lab = (k, c) => `+${c.d.add} ${c.d.add > 1 ? 'Burns' : 'Tally'} this round`;
const COUNT = [
  { k: 'A', n: 'The item does its job, then pays in', rec: 1, d: 'The sand glass turns over in the middle of the screen, or the kindling catches fire. The new stick or flame then flies from it into the counter, which ticks up.', run: async (k) => {
    k.sc.classList.add('wide'); const c = counter(k), it = k.item(c.d.it, 42, 38); await k.wait(550); await k.arc(it, { x: 220, y: 80, s: 1.5 }, 340, 10);
    if (k.v === 'tally') { k.s('flap', 3); await k.to(it, { r: 180 }, 380, 'steps(6)'); k.sparks(220, 80, ['#ffd98a', '#e8b04a'], 10, { r: 20, down: 30 }); } else { k.s('fire', 1); k.shake(it, 2, 300).catch(() => {}); k.sparks(220, 70, c.d.col, 14, { r: 20, up: 50, ms: 700 }); await k.wait(300); }
    for (let i = 0; i < c.d.add; i++) { if (!k.fast) { const s = k.put(`<div class="pips ${c.d.c}"><s></s></div>`, 220, 84, { s: 1.6 }); s.classList.add('top'); await k.arc(s, { x: c.x(), y: 176, s: 1 }, 320, 30); s.remove(); } await c.add(); } k.pop(c.p, 1.12).catch(() => {}); k.tag(lab(k, c), 150, 134); k.gone(it).catch(() => {});
  } },
  { k: 'B', n: 'Straight to the counter', d: 'The Fortune shrinks and flies into the counter, and the new mark drops in with a gold edge. Short enough to use mid-thought.', run: async (k) => {
    k.sc.classList.add('wide'); const c = counter(k), it = k.item(c.d.it, 42, 38); await k.wait(550); await k.arc(it, { x: c.x(), y: 176, s: 0.4 }, 400, 20); it.remove(); k.ring(c.x(), 176, c.d.col[1]); for (let i = 0; i < c.d.add; i++) await c.add(); k.tag(lab(k, c), 150, 134);
  } },
  { k: 'C', n: 'The counter steps forward', d: 'The screen dims, the counter comes to the middle at double size, gains its marks there and goes home. The clearest, though heavy for a small gain.', run: async (k) => {
    k.sc.classList.add('wide'); const c = counter(k), it = k.item(c.d.it, 42, 38); await k.wait(500); const sh = k.put('<div class="shade"></div>', 170, 115, { o: 0 }); k.to(sh, { o: 0.6 }, 220).catch(() => {}); k.gone(it).catch(() => {}); await k.to(c.p, { x: 160, y: 104, s: 1.6 }, 280, POP); for (let i = 0; i < c.d.add; i++) { c.p.querySelector('.pips').append(h('<s></s>')); c.p.querySelector('em').textContent = c.p.querySelectorAll('s').length; k.s(k.v === 'tally' ? 'chips' : 'fire', 1); k.sparks(210, 104, c.d.col, 12); await k.pop(c.p, 1.12); } k.tag(lab(k, c), 170, 144); await k.wait(480); if (k.fast) return; k.to(sh, { o: 0 }, 240).catch(() => {}); await k.to(c.p, { x: 120, y: 176, s: 1 }, 260);
  } },
];

// ---- 13. Lantern Call
const BOY = { ...T('coin', 3), sp: 'lantern_boy' };
const LANTERN = [
  { k: 'A', n: 'Out of the light', rec: 1, d: 'The lantern rises and brightens, and the Spirit steps out of its light with its name and what it does. It waits for a tap, then goes to your bag. You are gaining a random Spirit, so you need time to read it.', run: async (k) => {
    k.sc.classList.add('wide'); const bag = k.put('<div class="plate">Bag <em>25</em></div>', 296, 22), it = k.item('lantern_call', 42, 38); await k.wait(550); const sh = k.put('<div class="shade"></div>', 170, 115, { o: 0 }); k.to(sh, { o: 0.6 }, 260).catch(() => {}); await k.arc(it, { x: 170, y: 70, s: 1.5 }, 420, 10); k.s('spirit'); const gl = k.put('<div style="width:170px;height:170px;border-radius:50%;background:radial-gradient(#ffe9a8cc,#ffb06044 45%,transparent 68%)"></div>', 170, 80, { o: 0, s: 0.4 }); await k.to(gl, { o: 1, s: 1 }, 320);
    const t = k.tile(BOY, 170, 84, { s: 0.3, o: 0 }); k.gone(it).catch(() => {}); await k.to(t, { s: 1.5, o: 1 }, 300, POP); k.s('unlock'); k.sparks(170, 84, undefined, 14); k.tag('Lantern Boy answers <small>a common Spirit Tile</small>', 170, 164); const c = k.put('<div class="use" style="background:#282247">Tap to go on</div>', 170, 208); await k.wait(1300); if (k.fast) return; c.remove(); k.sc.querySelectorAll('.tag').forEach((e) => e.remove()); k.to(gl, { o: 0 }, 260).catch(() => {}); k.to(sh, { o: 0 }, 300).catch(() => {}); await k.arc(t, { x: 296, y: 22, s: 0.3, o: 0.3 }, 400, 20); t.remove(); bag.querySelector('em').textContent = 26; await k.pop(bag, 1.3);
  } },
  { k: 'B', n: 'Three shadows, one comes', d: 'Three shapes wait in the dark behind paper. The light moves between them and one steps forward. More of a draw, but the two that stay behind would only be for show.', run: async (k) => {
    k.sc.classList.add('wide'); const it = k.item('lantern_call', 42, 38); await k.wait(450); k.gone(it).catch(() => {}); const ids = ['street_cat', 'lantern_boy', 'paper_crane'], p = ids.map((id, i) => { const e = k.put(`<div style="width:84px;height:104px;background:#3a2a1a;border:3px solid #06040e;display:grid;place-items:center"><img class="it" alt="" src="art/sp_${id}.webp" style="filter:brightness(0)"></div>`, 70 + i * 100, 90); return e; });
    if (!k.fast) for (const j of [0, 1, 2, 0, 1]) { p.forEach((e, i) => { e.style.background = i === j ? '#f0c878' : '#3a2a1a'; }); k.s('chips', j * 2); await k.wait(190); } p[1].style.background = '#f0c878'; await k.wait(200); p[1].querySelector('img').style.filter = ''; k.s('unlock'); k.to(p[0], { o: 0.25 }, 260).catch(() => {}); k.to(p[2], { o: 0.25 }, 260).catch(() => {}); k.sparks(170, 90, undefined, 14); await k.pop(p[1], 1.15); k.tag('Lantern Boy answers <small>a common Spirit Tile</small>', 170, 182);
  } },
];

// ---- 14. Glim's kit
const GLIMK = [
  { k: 'A', n: 'Glim reacts', rec: 1, d: 'The coin slides onto his wager slip and the payout doubles. The whistle sends notes off the edge of the screen, and Glim leans in to answer. He is the one who pays, so he should show up.', run: async (k) => {
    k.sc.classList.add('wide');
    if (k.v === 'coin') { const s = k.put('<div class="slip">Cold Hands: no Burns<br><span style="font:700 20px JetBrains Mono,monospace">pays <span class="v">$6</span></span></div>', 190, 130), it = k.item('marked_coin', 42, 38); it.style.zIndex = 7; await k.wait(600); await k.arc(it, { x: 290, y: 132 }, 400, 40); k.s('tossLand'); k.jolt(3); k.sparks(290, 132); await k.to(it, { s: 0.75, r: -14 }, 120); const v = s.querySelector('.v'); for (let i = 7; i <= 12; i++) { v.textContent = '$' + i; k.s('coin', i); await k.wait(45); } v.style.color = '#a8430f'; k.pop(s, 1.08).catch(() => {}); k.tag('Win it and it pays double', 170, 190); } else {
      const it = k.item('bookies_whistle', 60, 110); await k.wait(600); k.s('toss'); k.shake(it, 4, 400).catch(() => {}); for (let i = 0; i < 4 && !k.fast; i++) { const n = k.put(`<div style="font:800 26px serif;color:#ffd98a">${i % 2 ? '♫' : '♪'}</div>`, 84, 100); k.arc(n, { x: 360, y: 70 + i * 12 }, 620, 30 + i * 8).then(() => n.remove()).catch(() => {}); await k.wait(120); } await k.wait(300); const g = k.put('<img alt="Glim" src="art/glim_glad.webp" style="width:104px;height:104px">', 400, 120); await k.to(g, { x: 284, r: -6 }, 320, POP); k.tag('“I heard that.”', 200, 74); k.tag('Glim will make an extra visit', 170, 196, 'dk'); }
  } },
  { k: 'B', n: 'Stamped on paper', d: 'The wager slip is stamped ×2. The whistle writes “Glim: extra visit” on a small note that goes to the Night counter. No portrait, so it is shorter and plainer.', run: async (k) => {
    k.sc.classList.add('wide'); const coin = k.v === 'coin', s = k.put(`<div class="slip">${coin ? 'Cold Hands: no Burns<br><span style="font:700 20px JetBrains Mono,monospace">pays $6</span>' : 'Coming Nights<br><span style="font:700 18px JetBrains Mono,monospace">2 · 3 · 4 · 5</span>'}</div>`, 190, 120), it = k.item(coin ? 'marked_coin' : 'bookies_whistle', 42, 38); it.style.zIndex = 7; await k.wait(600); await k.arc(it, { x: 250, y: 90, s: 1.3 }, 360, 20); await k.to(it, { y: 118, s: 0.9 }, 110, IN); k.s('register'); k.jolt(6); const m = k.put(`<div style="font:800 24px JetBrains Mono,monospace;color:#b4321f;border:4px solid;padding:0 6px;white-space:nowrap">${coin ? '×2' : '+ GLIM'}</div>`, coin ? 282 : 262, 134, { r: -12 }); m.style.zIndex = 7; await k.wait(140); k.gone(it).catch(() => {}); k.tag(coin ? 'Win it and it pays double' : 'One extra visit from Glim', 170, 180);
  } },
];

// ---- 15. a Fortune arrives
const GAIN = [
  { k: 'A', n: 'It flies out of its source', rec: 1, d: 'A green leaf leaves the burning tile, or the Fox’s slot, and flies to the Fortune slot, where it opens into the card with its name. You see who gave it to you. A full tray would show “No room” over the source.', run: async (k) => {
    k.sc.classList.add('hand'); k.put('<div class="slot"></div>', 42, 46); let sx, sy, src;
    if (k.v === 'jade') { const t = [T('moon', 4), T('knot', 3, 'none', 'jade'), T('coin', 5), T('moon', 8)].map((q, i) => k.tile(q, 74 + i * 64, 190)); src = t[1]; sx = 138; sy = 190; await k.wait(500); k.s('burn'); k.sparks(sx, sy, ['#ff7a2a', '#ffd98a'], 12, { up: 40, r: 24 }); await k.morph(src, null, { by: 'up', ms: 460, edge: '#ff7a2a' }); } else { src = k.tile({ ...T('knot', 9), sp: 'fox_spirit' }, 250, 60); sx = 250; sy = 60; await k.wait(600); await k.pop(src, 1.25); k.sparks(sx, sy, LEAF, 8); }
    k.s('root'); const l = k.put('<div style="width:22px;height:22px;background:#3fae8c;border:3px solid #8ff0cf;border-radius:0 100% 0 100%"></div>', sx, sy); l.classList.add('top'); await k.arc(l, { x: 42, y: 46, r: 360 }, 560, 40); l.remove(); const n = k.item('gold_leaf', 42, 46, { s: k.fast ? 1 : 0.3 }); k.s('packLand', 2); k.sparks(42, 46, ['#8ff0cf', '#ffd98a'], 12); await k.to(n, { s: 1 }, 240, POP); k.tag(`Gold Leaf <small>from ${k.v === 'jade' ? 'the Jade Seal' : 'the Fox'}</small>`, 120, 104);
  } },
  { k: 'B', n: 'The slot lights up', d: 'The source gives a quick pulse, the slot flashes and the card drops in with its name. Nothing crosses the screen, so it never competes with a Tally. The link between the two is weaker.', run: async (k) => {
    k.sc.classList.add('hand'); const sl = k.put('<div class="slot"></div>', 42, 46); let src;
    if (k.v === 'jade') { const t = [T('moon', 4), T('knot', 3, 'none', 'jade'), T('coin', 5), T('moon', 8)].map((q, i) => k.tile(q, 74 + i * 64, 190)); src = t[1]; await k.wait(500); k.s('burn'); k.ring(138, 190, '#8ff0cf'); await k.morph(src, null, { by: 'up', ms: 460, edge: '#ff7a2a' }); } else { src = k.tile({ ...T('knot', 9), sp: 'fox_spirit' }, 250, 60); await k.wait(600); k.ring(250, 60, '#8ff0cf'); await k.pop(src, 1.2); }
    sl.style.borderColor = '#ffd98a'; const n = k.item('gold_leaf', 42, k.fast ? 46 : -30); k.s('packLand', 2); await k.to(n, { y: 46 }, 260, IN); k.ring(42, 46); k.tag(`Gold Leaf <small>from ${k.v === 'jade' ? 'the Jade Seal' : 'the Fox'}</small>`, 120, 104);
  } },
];

// ---- 16. changes inside the bag
const BG = {
  leaf: { it: 'tag_gild', t: [T('coin', 3), T('moon', 7), T('knot', 5)], f: (q) => ({ ...q, enh: 'gilded' }), l: '3 tiles in your bag are now Gilded', c: BR.gilded.c },
  wax: { it: 'tag_seal', t: [T('coin', 4), T('knot', 8)], f: (q, i) => ({ ...q, seal: i ? 'indigo' : 'gold' }), l: '2 tiles in your bag gained a seal', c: SE.gold.c },
  add: { it: null, t: [T('moon', 6, 'ember')], f: (q) => q, l: '6 of Moons is in your bag', c: ['#ffd98a', '#fff3c4'] },
};
const bagPlate = (k, x, y, n) => k.put(`<div class="plate" style="font-size:18px;padding:10px 14px">Bag <em>${n}</em></div>`, x, y);
const BAG = [
  { k: 'A', n: 'Out of the bag and back', rec: 1, d: 'The tiles hop out of the Bag button, change in front of you and drop back in. A tile you buy or pick from a pack takes the second half: it flies into the bag and the count goes up.', run: async (k) => {
    k.sc.classList.add('wide'); const d = BG[k.v], b = bagPlate(k, 170, 196, 25), it = d.it ? k.item(d.it, 42, 38) : null; await k.wait(550); if (it) { await k.arc(it, { x: 170, y: 190, s: 0.5 }, 320, 30); it.remove(); } k.pop(b, 1.15).catch(() => {});
    const m = d.t.length, X = (i) => 170 + (i - (m - 1) / 2) * 76, es = d.t.map((q, i) => k.tile(q, it ? 170 : X(i), it ? 190 : 84, { s: it ? 0.3 : 1 })); if (it) { k.s('draw', 1); await Promise.all(es.map((e, i) => k.arc(e, { x: X(i), y: 92, s: 1 }, 360, 20))); for (let i = 0; i < m; i++) { const q = d.f(d.t[i], i); k.s('gold'); if (k.v === 'leaf') await k.morph(es[i], q, { by: 'diag', ms: 300, edge: '#ffffff' }); else { k.face(es[i], q); await k.pop(es[i], 1.2); } k.sparks(X(i), 92, d.c, 8); } }
    k.tag(d.l, 170, 146); await k.wait(800); if (k.fast) return; await Promise.all(es.map((e, i) => k.wait(i * 70).then(() => k.arc(e, { x: 170, y: 192, s: 0.3, o: 0.3 }, 340, 30)))); k.s('place'); es.forEach((e) => e.remove()); if (k.v === 'add') b.querySelector('em').textContent = 26; await k.pop(b, 1.2);
  } },
  { k: 'B', n: 'A message with the tiles in it', d: 'The usual message in the corner, with the changed tiles drawn in it, old then new. No interruption at all. Easy to overlook, which is the complaint we started from.', run: async (k) => {
    k.sc.classList.add('wide'); const d = BG[k.v]; bagPlate(k, 70, 196, k.v === 'add' ? 26 : 25); await k.wait(500); const s = k.put(`<div class="plate" style="width:250px;height:112px;white-space:normal;border-color:#4cc7a0;font:700 14px Fraunces,serif">${d.l}</div>`, k.fast ? 205 : 480, 74), m = d.t.length, es = d.t.map((q, i) => k.tile(q, (k.fast ? 205 : 480) + (i - (m - 1) / 2) * 66, 92)); k.s('info'); await Promise.all([k.to(s, { x: 205 }, 260), ...es.map((e, i) => k.to(e, { x: 205 + (i - (m - 1) / 2) * 66 }, 260))]); await k.wait(350); await Promise.all(es.map((e, i) => (k.v === 'add' ? 0 : k.morph(e, d.f(d.t[i], i), { by: 'lr', ms: 300 }))));
  } },
];

// ---- 17. tiles it cannot change
const SK = { nine: { it: 'chisel', t: [T('moon', 4), T('knot', 3), T('coin', 9), T('moon', 8), T('knot', 6)], why: 'Already 9', can: (q) => q.rank < 9, go: (q) => ({ ...q, rank: q.rank + 1 }) }, omen: { it: 'moon_dye', t: [T('moon', 4), T('knot', 3), T('omen', 0), T('coin', 8), T('knot', 6)], why: 'An Omen cannot change', can: (q) => q.suit !== 'omen', go: (q) => ({ ...q, suit: 'moon' }) } };
const SKIP = [
  { k: 'A', n: 'Shake and say why', d: 'You can still pick the tile. When the Fortune reaches it, the tile shakes its head and says why. Honest, but by then part of your Fortune is spent.', run: async (k) => {
    const d = SK[k.v], H = k.hand(d.it, d.t, [1, 2]); await H.press(); await k.arc(H.it, { x: H.X(1), y: 120 }, 300, 10); await k.morph(H.t[1], d.go(d.t[1]), { by: 'down', ms: 340 }); k.s('place'); k.sparks(H.X(1), 176); await k.to(H.it, { x: H.X(2) }, 220); k.s('error'); k.shake(H.t[2], 7, 380).catch(() => {}); k.gone(H.it).catch(() => {}); k.tag(d.why, H.X(2), 128, 'bad'); await k.wait(300); await H.drop();
  } },
  { k: 'B', n: 'Cannot be picked', rec: 1, d: 'While the Fortune is open, tiles it cannot change are dimmed, and tapping one shakes it with the reason. You never waste half a Fortune. A suit a Collector hides is not dimmed, since that would give it away.', run: async (k) => {
    const d = SK[k.v], H = k.hand(d.it, d.t, []); H.t.forEach((e, i) => { if (!d.can(d.t[i]) || (k.v === 'omen' && d.t[i].suit === 'moon')) e.classList.add('dim'); }); H.use.textContent = 'Select 1–2'; H.use._p.x = 54; k.lay(H.use); if (k.v === 'omen') H.use.textContent = 'Select 1–3'; await k.wait(800); k.s('error'); await k.shake(H.t[2], 7, 380); const g = k.tag(d.why, H.X(2), 132, 'bad'); await k.wait(700); if (!k.fast) g.remove(); k.s('select'); H.t[1].classList.add('sel'); await k.to(H.t[1], { y: 176 }, 140); H.use.textContent = 'Use';
  } },
  { k: 'C', n: 'The button counts', d: 'Tiles stay as they are, and the button says “Use on 1 of 2” before you press. The smallest change, and easy to read past.', run: async (k) => {
    const d = SK[k.v], H = k.hand(d.it, d.t, [1]); await k.wait(700); k.s('select'); H.t[2].classList.add('sel'); await k.to(H.t[2], { y: 176 }, 140); H.use.textContent = 'Use on 1 of 2'; H.use._p.x = 62; k.lay(H.use); await k.pop(H.use, 1.15);
  } },
];

const names = (o) => Object.entries(o).map(([k, v]) => [k, v]);
const SECTIONS = [
  { id: 'pack', n: 'In a booster pack', w: 'The biggest gap, and the one to settle first: the window has to stay open long enough to show the result. In your hand the tiles are still there afterwards, so there they change where they stand.', o: PACK, v: names({ mirror: 'Bronze Mirror', ink: 'Ink Brush', ash: 'Pinch of Ash' }) },
  { id: 'copy', n: 'Copying a tile', w: 'Bronze Mirror. People also mix up which tile becomes which, so every option labels the two before you press Use.', o: MIRROR },
  { id: 'destroy', n: 'Destroying tiles', w: 'Pinch of Ash, and Erase a tile in the market, which has no effect today either. It must look different from a Burn, since a burned tile comes back and these never do.', o: DESTROY, v: names({ ash: 'Pinch of Ash', erase: 'Erase a tile' }) },
  { id: 'brush', n: 'Painting a tile', w: 'The seven Brushes. Each label says what the tile now does, so you need not look it up.', o: BRUSH, v: names({ inked: 'Ink Brush', ember: 'Ember Coal', glass: 'Glass Bead', lucky: 'Dice Brush', iron: 'Iron Filings', rooted: 'Root Water', gilded: 'Gold Leaf' }) },
  { id: 'dye', n: 'Dyeing tiles', w: 'The three Dyes, on up to three tiles at once.', o: DYE, v: names({ moon: 'Moon Dye', coin: 'Coin Dye', knot: 'Knot Dye' }) },
  { id: 'stamp', n: 'Stamping a seal', w: 'The four Stamps. A seal is small on the tile, so the effect has to draw your eye to the corner.', o: STAMP, v: names({ vermilion: 'Vermilion', gold: 'Gold', jade: 'Jade', indigo: 'Indigo' }) },
  { id: 'chisel', n: 'Raising a number', w: 'Chisel. Only one small digit changes, which makes it the easiest to miss of them all.', o: CHISEL },
  { id: 'moonlight', n: 'A random Edition', w: 'Moonlight gives one of four Editions at random, so the result needs naming.', o: MOON, v: names({ gilt: 'Silvered', lacquer: 'Lacquered', moonlit: 'Moonlit', eclipse: 'Umbral' }) },
  { id: 'stars', n: 'Levelling patterns', w: 'Star Shower. Pattern levels are not on screen during a round, so today nothing visible changes. The Star Tag would use the same effect.', o: STARS },
  { id: 'gold', n: 'Doubling your gold', w: 'Coin Toss, up to +$15.', o: COIN },
  { id: 'tea', n: 'Creating Fortunes', w: 'Tea Leaves makes two at random. The Fortune Tag could share it.', o: TEA },
  { id: 'count', n: 'More Tallies or Burns', w: 'Sand Glass and Kindling.', o: COUNT, v: names({ tally: 'Sand Glass', burn: 'Kindling' }) },
  { id: 'spirit', n: 'A Spirit joins you', w: 'Lantern Call puts a random common Spirit Tile in your bag.', o: LANTERN },
  { id: 'glim', n: 'Glim’s two Fortunes', w: 'Marked Coin and Bookie’s Whistle act on something that may be off screen.', o: GLIMK, v: names({ coin: 'Marked Coin', whistle: 'Bookie’s Whistle' }) },
  { id: 'gain', n: 'Being given a Fortune', w: 'Not a Fortune you use, but the same problem: a burned Jade Seal, the Fox, the Fortune Cricket and the Crystal Ball all fill a slot with only a small message.', o: GAIN, v: names({ jade: 'Jade Seal', fox: 'Fox of Many Tails' }) },
  { id: 'bag', n: 'Changes inside your bag', w: 'The Leaf Tag and Wax Tag change tiles you cannot see, and a tile you buy or pick goes straight to the bag.', o: BAG, v: names({ leaf: 'Leaf Tag', wax: 'Wax Tag', add: 'New tile' }) },
  { id: 'skip', n: 'Tiles it cannot change', w: 'Use Chisel on a 3 and a 9, or a Dye on a tile and an Omen, and the second tile is skipped without a word.', o: SKIP, v: names({ nine: 'Chisel on a 9', omen: 'Moon Dye on an Omen' }) },
];
