// Options for erasing a tile at the Night Market: something unseen rubs back and forth over it until it is gone.
const KINDS = { plain: T('moon', 4), seal: T('knot', 7, 'none', 'vermilion'), gild: T('coin', 8, 'gilded') };
const lerp = (a, b, u) => a + (b - a) * u;
const rnd = (i) => ((Math.sin(i * 127.1) * 43758.5) % 1 + 1) % 1;

/** The same tile with nothing on it: every inner pixel takes the body's commonest colour. */
function blankOf(d) {
  const o = new Uint8ClampedArray(d), n = new Map(); let best = 0, col = 0;
  const inner = (fn) => { for (let y = 2; y < 24; y++) for (let x = 2; x < 26; x++) fn((y * TW + x) * 4); };
  inner((k) => { const c = (d[k] << 16) | (d[k + 1] << 8) | d[k + 2], m = (n.get(c) || 0) + 1; n.set(c, m); if (m > best) { best = m; col = c; } });
  inner((k) => { o[k] = col >> 16; o[k + 1] = (col >> 8) & 255; o[k + 2] = col & 255; });
  return o;
}

/** Crumbs rubbed off the tile: they fly the way the rub goes, drop, lie under the tile, and are blown away at the end. */
class Crumbs {
  constructor(k, el) { this.k = k; this.ps = []; this.el = el; this.cv = k.put('<canvas class="fx" width="340" height="230"></canvas>', 170, 115); this.g = this.cv.getContext('2d'); this.u = 2 * el._p.s; this.floor = el._p.y + 31 * el._p.s; this.n = 0; }
  add(x, y, c, dir) { const i = ++this.n, e = this.el._p; this.ps.push({ x: e.x + (x - 14) * this.u, y: e.y + (y - 15) * this.u, c, w: this.u * (1 + (i % 3)), h: this.u, vx: dir * (0.6 + rnd(i) * 2.2), vy: -0.6 - rnd(i + 9) * 1.4, f: this.floor + rnd(i + 5) * 7 }); }
  step() {
    const g = this.g; g.clearRect(0, 0, 340, 230);
    for (const p of this.ps) {
      if (this.blow) { p.vx += 0.5 + rnd(p.w * p.f) * 0.5; p.vy = -0.5; p.x += p.vx; p.y += p.vy; }
      else if (p.y < p.f) { p.vy += 0.3; p.x += p.vx; p.y = Math.min(p.f, p.y + p.vy); }
      g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.h);
    }
  }
  async away() { if (this.k.fast) return this.cv.remove(); for (let i = 0; i < 6; i++) { this.step(); await this.k.wait(33); } this.k.s('draw', 1); this.blow = 1; for (let i = 0; i < 16; i++) { this.step(); this.cv.style.opacity = 1 - i / 16; await this.k.wait(33); } this.cv.remove(); }
}

/**
 * Rub over a tile. `at(i, u)` is where the rub is on stroke i, u from 0 to 1, in the tile's art pixels; `r` is its half width.
 * What each pixel becomes depends on how often it was rubbed: `look(times, src, k, x, y)` gives [r, g, b, a].
 */
async function rub(k, el, cr, { n, ms, at, r = 4.5, look, rock = 1, crumbs = 0.2, start = 0 }) {
  const src = new Uint8ClampedArray(el._d), m = new Uint8Array(TW * TH), cx = el.querySelector('canvas').getContext('2d'), home = { ...el._p };
  for (let i = 0; i < n; i++) {
    const dir = at(i, 1)[0] > at(i, 0)[0] ? 1 : -1, hit = new Uint8Array(TW * TH), fr = Math.max(3, Math.round(ms / 33)); k.s('draw', (i + start) % 2 ? 4 : 0);
    for (let f = 1; f <= fr; f++) {
      for (let q = 0; q < 6; q++) {
        const u = (f - 1 + (q + 1) / 6) / fr, e = 0.5 - Math.cos(u * Math.PI) / 2, [px, py] = at(i, e);
        for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
          const j = y * TW + x; if (hit[j] || Math.hypot(x - px, (y - py) * 1.1) > r - dith(x, y) * 1.6) continue;
          hit[j] = 1; m[j]++;
          if (!k.fast && src[j * 4 + 3] && rnd(j * 3 + i * 7) < crumbs) { const g = 0.35, c = [0, 1, 2].map((z) => Math.round(lerp(src[j * 4 + z], 150, g))); cr.add(x, y, `rgb(${c})`, dir); }
        }
      }
      const o = new Uint8ClampedArray(src);
      for (let j = 0; j < m.length; j++) if (m[j] && src[j * 4 + 3]) o.set(look(m[j], src, j * 4, j % TW, (j / TW) | 0), j * 4);
      cx.putImageData(new ImageData(o, TW, TH), 0, 0); el._d = o;
      if (!k.fast) { const s = Math.sin((f / fr) * Math.PI) * dir * rock; el.style.transform = k.tf({ ...home, x: home.x + s * 3, r: s * 1.6 }); cr.step(); await k.wait(33); }
    }
  }
  k.lay(el);
}
const GONE = () => [0, 0, 0, 0];
/** Back and forth, working down from y0 to y1, each stroke a little slanted as a hand does it. */
const zig = (n, y0, y1, w = 18) => (i, u) => { const x = i % 2 ? 1 - u : u; return [14 + (x - 0.5) * 2 * w, lerp(y0, y1, (i + u) / n) - (x - 0.5) * 7]; };
/** Seals go with the first touch that reaches them. */
const strip = (el) => el.querySelectorAll('.seal,i').forEach((z) => z.remove());
const clear = (k, el) => { k.draw(el, new Uint8ClampedArray(TW * TH * 4)); el.style.opacity = 0; };

const RUB = {
  async A(k, el, cr) { strip(el); await rub(k, el, cr, { n: 7, ms: 150, at: zig(7, 1, 30), r: 5.6, look: GONE, crumbs: 0.045 }); clear(k, el); },
  async B(k, el, cr) {
    strip(el); const b = blankOf(el._d), sm = (t, s, j) => (t > 1 ? [b[j], b[j + 1], b[j + 2], 255] : [0, 1, 2].map((z) => lerp(b[j + z], s[j + z], 0.28)).concat(255));
    await rub(k, el, cr, { n: 7, ms: 120, at: zig(7, 1, 25, 13), r: 6.4, look: sm, crumbs: 0.025 }); k.draw(el, b); await k.wait(170);
    await rub(k, el, cr, { n: 5, ms: 110, at: zig(5, 2, 29), r: 7, look: GONE, crumbs: 0.035, start: 1 }); clear(k, el);
  },
  async C(k, el, cr) {
    strip(el); const d = new Uint8ClampedArray(el._d);
    for (const [p, a] of [0.55, 0.22, 0].entries()) { const look = (t, s, j) => [d[j], d[j + 1], d[j + 2], d[j + 3] * a]; await rub(k, el, cr, { n: 4, ms: 105, at: p % 2 ? zig(4, 29, 1) : zig(4, 1, 29), r: 8, look, crumbs: 0.016, rock: 1 - p * 0.3, start: p }); }
    clear(k, el);
  },
  async D(k, el, cr) { strip(el); const n = 13, at = (i, u) => { const g = Math.min(1, 0.22 + i / 9), x = i % 2 ? 1 - u : u, s = [0, -1, 1][i % 3] * g; return [14 + (x - 0.5) * 2 * 19 * g, 15 + s * 11 - (x - 0.5) * 8 * g]; }; await rub(k, el, cr, { n, ms: 88, at, r: 6.4, look: GONE, crumbs: 0.045, rock: 1.3 }); clear(k, el); },
};

/** The Erase window: the bag's tiles in rows, one pressed. */
function bagOpen(k) {
  k.sc.classList.add('pack'); const pick = KINDS[k.v] || KINDS.plain, at = 8;
  const bag = k.put('<div class="plate top">Bag <em>25</em></div>', 300, 20), sheet = k.put('<div class="sheet"><b>Erase a tile ($3)</b></div>', 170, 115);
  const all = [T('coin', 2), T('coin', 5), T('coin', 6), T('coin', 9), T('moon', 1), T('moon', 3), T('moon', 8), T('knot', 2), pick, T('knot', 4), T('knot', 6), T('coin', 3), T('moon', 7), T('knot', 9), T('coin', 1), T('moon', 2), T('knot', 5), T('coin', 4)];
  const X = (i) => 45 + (i % 6) * 50, Y = (i) => 62 + ((i / 6) | 0) * 56, t = all.map((q, i) => k.tile(q, X(i), Y(i), { s: 0.72 }));
  return { t, X, Y, at, bag, sheet, pick, press: async () => { await k.wait(600); k.s('select'); await k.to(t[at], { s: 0.64 }, 90); await k.to(t[at], { s: 0.72 }, 90); }, count: async () => { const e = bag.querySelector('em'); e.textContent = 24; e.style.color = '#ff8a6e'; await k.pop(bag, 1.3); } };
}
const line = (k, b, y) => k.tag(`${nm(b.pick)} erased <small>gone from your bag</small>`, 170, y);

async function forward(k, how) {
  const b = bagOpen(k), el = b.t[b.at]; await b.press();
  const sh = k.put('<div class="shade"></div>', 170, 115, { o: 0 }); sh.style.zIndex = 3; el.classList.add('top'); k.sc.append(el); k.s('place'); k.to(sh, { o: 0.78 }, 220).catch(() => {});
  await k.to(el, { x: 170, y: 92, s: 1.9 }, 280, POP); const cr = new Crumbs(k, el); await k.wait(90); await RUB[how](k, el, cr);
  line(k, b, 190); b.count().catch(() => {}); await cr.away(); await k.wait(700); if (!k.fast) k.to(sh, { o: 0.78 }, 1).catch(() => {});
}
async function inRow(k, how) {
  const b = bagOpen(k), el = b.t[b.at]; await b.press(); el.classList.add('top'); k.sc.append(el); await k.to(el, { s: 1 }, 160, POP);
  const cr = new Crumbs(k, el); await RUB[how](k, el, cr); b.count().catch(() => {}); line(k, b, 210); await cr.away();
  await Promise.all(b.t.map((e, i) => (i > b.at ? k.to(e, { x: b.X(i - 1), y: b.Y(i - 1) }, 240) : null)));
}

const V = [['plain', 'A plain tile'], ['seal', 'With a Seal'], ['gild', 'Gilded']];
const SECTIONS = [
  { id: 'rub', n: 'How it rubs out', w: 'All four rub back and forth with the eraser itself never shown. They differ in what the rubbing takes away.', v: V, o: [
    { k: 'A', n: 'Top to bottom', rec: 1, d: 'Seven slanted strokes work down the tile, and whatever they cross is gone. The tile rocks with each stroke and crumbs fall off the edge. Quick, and you can follow the eraser without seeing it.', run: (k) => forward(k, 'A') },
    { k: 'B', n: 'Picture first, then the tile', d: 'The number and symbol smudge and rub off, leaving a blank tile for a moment. Then the blank is rubbed away too. The most like a real eraser on paper, and a little longer.', run: (k) => forward(k, 'B') },
    { k: 'C', n: 'Fainter each pass', d: 'Three passes over the whole tile, down, up and down again. It gets paler each time, like pencil that will not quite come off, until nothing is left. The softest.', run: (k) => forward(k, 'C') },
    { k: 'D', n: 'Hard scrub from the middle', d: 'Short, fast strokes wear a hole in the middle, then widen until the edges go. The tile shakes the most. The roughest, and the most fun to watch.', run: (k) => forward(k, 'D') },
  ] },
  { id: 'where', n: 'Where it plays', w: 'Both use “Top to bottom” so you can compare the place alone. Any rub above works in either.', v: V, o: [
    { k: 'A', n: 'It steps forward', rec: 1, d: 'The window dims and the tile comes up large, as Fortunes now do in a booster pack. Big enough to see the strokes on a phone.', run: (k) => forward(k, 'A') },
    { k: 'B', n: 'In its place in the bag', d: 'The tile is rubbed out where it lies, and the rest close the gap. Shorter, and you see it leave the bag, but the strokes are small.', run: (k) => inRow(k, 'A') },
  ] },
];
