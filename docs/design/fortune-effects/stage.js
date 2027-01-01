// The little stage every demo plays on: 340 x 230, with the game's own tile sprites (game.js) and item art (art/).
const CFG = { slow: 1, sound: false };
const h = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const POP = 'cubic-bezier(.3,1.6,.5,1)', OUT = 'cubic-bezier(.2,.8,.2,1)', IN = 'cubic-bezier(.6,0,.9,.4)';
const TW = 28, TH = 30;
const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const dith = (x, y) => B4[y % 4][x % 4] / 16;
/** When each art pixel of a tile changes, 0 first to 1 last. */
const ORDER = {
  lr: (x, y) => (x / TW) * 0.85 + dith(x, y) * 0.15,
  down: (x, y) => (y / TH) * 0.72 + dith(x, y) * 0.28,
  up: (x, y) => (1 - y / TH) * 0.72 + dith(x, y) * 0.28,
  rows: (x, y) => y / TH,
  out: (x, y) => Math.min(1, Math.hypot(x - 14, y - 14) / 20) * 0.85 + dith(x, y) * 0.15,
  blot: (x, y) => Math.min(1, Math.hypot(x - 21, y - 23) / 30) * 0.8 + dith(x, y) * 0.2,
  diag: (x, y) => ((x + y) / (TW + TH)) * 0.9 + dith(x, y) * 0.1,
  dith: (x, y) => dith(x, y) * 0.8 + ((x * 7 + y * 13) % 16) / 80,
};
const T = (suit, rank, enh = 'none', seal = '', ed = '') => ({ suit, rank, enh, seal, ed });
const bufs = new Map();
function face(t) {
  const key = [t.suit, t.rank, t.enh, t.sp || ''].join();
  if (!bufs.has(key)) bufs.set(key, DTTM.buildTile({ suit: t.suit, rank: t.rank, enh: t.enh, spirit: !!t.sp }).d);
  return bufs.get(key);
}
/** The same face gone to ash: greys, darker. */
const ashen = (d) => { const o = new Uint8ClampedArray(d); for (let i = 0; i < o.length; i += 4) { const g = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) * 0.62 + 30; o[i] = o[i + 1] = g; o[i + 2] = g + 8; } return o; };
const rgb = (c) => { const n = parseInt(c.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const SUIT = { coin: 'Coins', moon: 'Moons', knot: 'Knots' };
const nm = (t) => `${t.rank} of ${SUIT[t.suit]}`;

class Stage {
  /** fast: jump to the end state (the still shown before a demo plays). */
  constructor(root, v, fast, alive) { this.v = v; this.fast = fast; this.alive = alive; this.sc = h('<div class="sc"></div>'); root.replaceChildren(this.sc); }
  async wait(ms) { if (!this.fast) await new Promise((r) => setTimeout(r, ms * CFG.slow)); if (!this.alive()) throw 0; }
  s(name, arg) { if (!this.fast && CFG.sound) try { DTTM.sfx[name](arg); } catch { /* no audio here */ } }
  put(el, x, y, o = {}) { if (typeof el === 'string') el = h(el); this.sc.appendChild(el); el._p = { x, y, s: 1, sx: 1, r: 0, o: 1, ...o }; this.lay(el); return el; }
  tf(p) { return `translate(${p.x}px,${p.y}px) translate(-50%,-50%) rotate(${p.r}deg) scale(${p.s * p.sx},${p.s})`; }
  lay(el) { el.style.transform = this.tf(el._p); el.style.opacity = el._p.o; }
  async run(el, frames, ms, easing, delay = 0) {
    if (this.fast) return;
    const a = el.animate(frames, { duration: ms * CFG.slow, easing, delay: delay * CFG.slow, fill: 'backwards' });
    try { await a.finished; } catch { throw 0; }
    if (!this.alive()) throw 0;
  }
  /** Move, scale, turn or fade an element from where it is. */
  to(el, p, ms = 300, easing = OUT, delay = 0) {
    const a = { ...el._p }; Object.assign(el._p, p); this.lay(el);
    return this.run(el, [{ transform: this.tf(a), opacity: a.o }, { transform: this.tf(el._p), opacity: el._p.o }], ms, easing, delay);
  }
  arc(el, p, ms = 420, up = 50) {
    const a = { ...el._p }, f = []; Object.assign(el._p, p); this.lay(el); const b = el._p;
    for (let i = 0; i <= 10; i++) { const k = i / 10, m = (u, v) => u + (v - u) * k; f.push({ transform: this.tf({ x: m(a.x, b.x), y: m(a.y, b.y) - Math.sin(k * Math.PI) * up, s: m(a.s, b.s), sx: m(a.sx, b.sx), r: m(a.r, b.r) }), opacity: m(a.o, b.o) }); }
    return this.run(el, f, ms, 'cubic-bezier(.4,0,.5,1)');
  }
  pop(el, big = 1.25, ms = 260) { const p = el._p; return this.run(el, [{ transform: this.tf(p) }, { transform: this.tf({ ...p, s: p.s * big }), offset: 0.35 }, { transform: this.tf(p) }], ms, 'ease-out'); }
  shake(el, d = 4, ms = 280) { const p = el._p; return this.run(el, [0, -1, 1, -1, 1, -0.5, 0].map((k) => ({ transform: this.tf({ ...p, x: p.x + k * d }) })), ms, 'linear'); }
  jolt(d = 4) { if (!this.fast) this.sc.animate([0, 1, -1, 0.6, -0.3, 0].map((k) => ({ transform: `translate(${k * d * 0.5}px,${k * d}px)` })), { duration: 200 * CFG.slow }); }
  tile(t, x, y, o = {}) {
    const el = h('<div class="tl"><canvas width="28" height="30"></canvas></div>');
    this.put(el, x, y, o); this.face(el, t); return el;
  }
  face(el, t) { this.draw(el, face(t)); this.trim(el, t); }
  draw(el, d) { el._d = d; el.querySelector('canvas').getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d), TW, TH), 0, 0); }
  /** Seal, edition and Spirit art over the face. */
  trim(el, t) {
    el._t = t; el.querySelectorAll('.seal,i,.spi').forEach((n) => n.remove());
    for (const c of [...el.classList]) if (c.startsWith('ed-')) el.classList.remove(c);
    if (t.ed) { el.classList.add('ed-' + t.ed); el.append(h('<i></i>')); }
    if (t.sp) el.append(h(`<img class="spi" alt="" src="art/sp_${t.sp}.webp">`));
    if (t.seal) el.append(h(`<span class="seal">${DTTM.sealSvg(t.seal)}</span>`));
  }
  /** Turn one face into another, art pixel by art pixel. `to` is a tile, a pixel buffer, or null for nothing. */
  async morph(el, to, { by = 'lr', ms = 420, edge = '#ffd98a' } = {}) {
    if (!to) el.querySelectorAll('.seal,i,.spi').forEach((z) => z.remove());
    const a = el._d, tile = to && to.suit ? to : null, b = tile ? face(tile) : to || new Uint8ClampedArray(a.length), ord = ORDER[by], e = rgb(edge);
    const n = Math.max(2, Math.round(ms / 45)), cx = el.querySelector('canvas').getContext('2d');
    if (!this.fast) for (let i = 1; i < n; i++) {
      const p = (i / n) * 1.14, o = new Uint8ClampedArray(a.length);
      for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
        const k = (y * TW + x) * 4, d = p - ord(x, y), src = d > 0.13 ? b : a;
        o[k] = src[k]; o[k + 1] = src[k + 1]; o[k + 2] = src[k + 2]; o[k + 3] = src[k + 3];
        if (d > 0 && d <= 0.13 && a[k + 3]) { o[k] = e[0]; o[k + 1] = e[1]; o[k + 2] = e[2]; o[k + 3] = 255; }
      }
      cx.putImageData(new ImageData(o, TW, TH), 0, 0);
      await this.wait(ms / n);
    }
    if (tile) this.face(el, tile); else this.draw(el, b);
  }
  /** A tile's own pixels come loose and blow away (wind) or drop (fall). */
  async crumble(el, { wind = 2.4, fall = 0.05, ms = 900, by = 'down' } = {}) {
    const d = el._d, { x: X, y: Y } = el._p; el.querySelectorAll('.seal').forEach((z) => z.remove()); el._p.o = 0; this.lay(el);
    if (this.fast) return;
    const cv = this.put('<canvas class="fx" width="170" height="115"></canvas>', 170, 115), g = cv.getContext('2d'), ps = [];
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const k = (y * TW + x) * 4; if (d[k + 3]) ps.push({ x: X / 2 - 14 + x, y: Y / 2 - 15 + y, c: `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`, t: ORDER[by](x, y) * 0.55, vx: 0, vy: 0, w: 0.5 + ((Math.sin(x * 127.1 + y * 311.7) * 43758.5) % 1 + 1) % 1 * 1.1 }); }
    const n = Math.round(ms / 33);
    for (let i = 0; i <= n; i++) {
      const t = i / n; g.clearRect(0, 0, 170, 115);
      for (const p of ps) {
        if (t > p.t) { p.vx += wind * 0.09 * p.w; p.vy += fall * p.w * 2 - (wind ? 0.05 * p.w : 0); p.x += p.vx; p.y += p.vy; if (t > p.t + 0.42) continue; }
        g.fillStyle = t > p.t + 0.12 ? '#8d8798' : p.c; g.fillRect(p.x | 0, p.y | 0, 1, 1);
      }
      await this.wait(33);
    }
    cv.remove();
  }
  sparks(x, y, cols = ['#ffd98a', '#fff3c4'], n = 10, { r = 46, up = 0, down = 0, ms = 520, size = 4, from = 6 } = {}) {
    if (this.fast) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 + (i % 3) * 0.3, v = r * (0.55 + ((i * 37) % 10) / 20);
      const el = this.put('<div class="sp"></div>', x + Math.cos(a) * from, y + Math.sin(a) * from); el.style.background = cols[i % cols.length]; el.style.width = el.style.height = size + 'px';
      this.to(el, { x: x + Math.cos(a) * v, y: y + Math.sin(a) * v - up + down, o: 0 }, ms * (0.7 + (i % 4) / 8), 'cubic-bezier(.1,.7,.5,1)').then(() => el.remove(), () => {});
    }
  }
  /** Specks that fly in to a point (iron filings, gold leaf). */
  gather(x, y, cols, n = 16, r = 70, ms = 420) {
    if (this.fast) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283, el = this.put('<div class="sp"></div>', x + Math.cos(a) * r, y + Math.sin(a) * r, { o: 0 }); el.style.background = cols[i % cols.length];
      el._p.o = 1; this.to(el, { x: x + Math.cos(a) * 18, y: y + Math.sin(a) * 18 }, ms, IN, (i % 5) * 30).then(() => el.remove(), () => {});
    }
  }
  ring(x, y, col = '#ffd98a', to = 1.9) { if (this.fast) return; const r = this.put('<div class="ring"></div>', x, y, { s: 0.4 }); r.style.borderColor = col; this.to(r, { s: to, o: 0 }, 460, 'ease-out').then(() => r.remove(), () => {}); }
  /** A label, kept inside the stage. */
  tag(html, x, y, cls = '', quiet = false) {
    const el = this.put(`<div class="tag ${cls}">${html}</div>`, x, y), w = el.offsetWidth / 2 + 4;
    el._p.x = Math.max(w, Math.min(340 - w, x)); this.lay(el);
    if (!quiet) this.run(el, [{ transform: this.tf({ ...el._p, s: 0.5 }), opacity: 0 }, { transform: this.tf(el._p), opacity: 1 }], 220, POP).catch(() => {});
    return el;
  }
  item(id, x, y, o) { return this.put(`<img class="it" alt="" src="art/${id}.webp">`, x, y, o); }
  async gone(el, ms = 180) { await this.to(el, { o: 0 }, ms); el.remove(); }

  /** Your hand under the Loom: the Fortune in its slot, five tiles, the bag count. */
  hand(item, tiles, sel, { bag = 25, bagged = true, where = '' } = {}) {
    this.sc.classList.add('hand');
    const n = tiles.length, X = (i) => 170 + (i - (n - 1) / 2) * 64;
    this.put('<div class="slot"></div>', 42, 38);
    const use = this.put('<div class="use">Use</div>', 42, 84);
    const it = item ? this.item(item, 42, 38) : null; if (it) it.classList.add('top');
    const bagEl = bagged ? this.put(`<div class="plate">Bag <em>${bag}</em></div>`, 296, 22) : null;
    if (where) this.tag(where, 170, 20, 'dk', true);
    const t = tiles.map((q, i) => { const el = this.tile(q, X(i), sel.includes(i) ? 176 : 190); if (sel.includes(i)) el.classList.add('sel'); return el; });
    const H = { t, X, it, use, bagEl, sel,
      press: async () => { await this.wait(650); this.s('select'); await this.to(use, { s: 0.88 }, 90); await this.to(use, { s: 1 }, 90); this.to(use, { o: 0 }, 150).catch(() => {}); },
      bag: async (v, col = '#ff8a6e') => { const e = bagEl.querySelector('em'); e.textContent = v; e.style.color = col; await this.pop(bagEl, 1.3); },
      drop: async () => { await this.wait(100); await Promise.all(sel.map((i) => { t[i].classList.remove('sel'); return this.to(t[i], { y: 190 }, 160); })); },
      refill: async (fresh) => {
        const keep = t.filter((_, i) => !sel.includes(i));
        await Promise.all(keep.map((el, i) => this.to(el, { x: X(i) }, 240)));
        for (let i = 0; i < fresh.length; i++) { const el = this.tile(fresh[i], 360, 190, { o: 0 }); this.s('draw', i); await this.to(el, { x: X(keep.length + i), o: 1 }, 200); }
      } };
    return H;
  }
  /** Inside an opened Fortune Pack, with the market behind it. */
  pack(item, name, tiles, sel) {
    this.sc.classList.add('pack');
    this.put('<div class="plate" style="font-family:Fraunces,serif;font-size:16px">The Night Market</div>', 170, 70).style.zIndex = 0;
    const bagEl = this.put('<div class="plate top">Bag <em>25</em></div>', 300, 20);
    const sheet = this.put('<div class="sheet"><b>Fortune Pack</b></div>', 170, 115);
    const card = this.put(`<div class="card"><img alt="" src="art/${item}.webp">${name}</div>`, 70, 90), use = this.put('<div class="use">Use</div>', 180, 92);
    const t = tiles.map((q, i) => { const el = this.tile(q, 170 + (i - 2) * 62, sel.includes(i) ? 176 : 188); if (sel.includes(i)) el.classList.add('sel'); return el; });
    const parts = [sheet, card, use, ...t];
    return { t, card, use, bagEl, sheet,
      press: async () => { await this.wait(800); this.s('select'); await this.to(use, { s: 0.88 }, 90); await this.to(use, { s: 1 }, 90); },
      shut: async (ms = 260) => { this.s('buy'); await Promise.all(parts.filter((p) => p.isConnected).map((p) => this.to(p, { y: p._p.y + (ms ? 40 : 0), o: 0 }, ms, IN))); },
      bag: async (v) => { bagEl.querySelector('em').textContent = v; await this.pop(bagEl, 1.3); } };
  }
}
