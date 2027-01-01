// Generated from src/ui/pixel-tiles.ts, src/ui/audio.ts and the seals in src/ui/components.ts (esbuild). Do not edit.
const __glob=()=>({});
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/ui/pixel-tiles.ts
  var TW = 28;
  var TH = 30;
  var INK = "#1a1530";
  var Px = class {
    constructor(w, h) {
      __publicField(this, "w", w);
      __publicField(this, "h", h);
      __publicField(this, "d");
      this.d = new Uint8ClampedArray(new ArrayBuffer(w * h * 4));
    }
    set(x, y, hex) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = (y * this.w + x) * 4, n = parseInt(hex.slice(1), 16);
      this.d[i] = n >> 16 & 255;
      this.d[i + 1] = n >> 8 & 255;
      this.d[i + 2] = n & 255;
      this.d[i + 3] = 255;
    }
    get(x, y) {
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
      const i = (y * this.w + x) * 4;
      if (!this.d[i + 3]) return null;
      return "#" + [this.d[i], this.d[i + 1], this.d[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join("");
    }
    opaque(x, y) {
      return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0;
    }
  };
  function inSil(x, y) {
    if (x < 0 || y < 0 || x >= TW || y >= TH) return false;
    if (x + y < 2) return false;
    if (TW - 1 - x + y < 2) return false;
    if (x + (TH - 1 - y) < 2) return false;
    if (TW - 1 - x + (TH - 1 - y) < 2) return false;
    return true;
  }
  function onEdge(x, y) {
    return inSil(x, y) && !(inSil(x - 1, y) && inSil(x + 1, y) && inSil(x, y - 1) && inSil(x, y + 1));
  }
  var FONT = {
    "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    "3": [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
    "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
    "?": [".###.", "#...#", "....#", "..##.", "..#..", ".....", "..#.."]
  };
  function glyphChar(p, ch, X, Y, col) {
    const rows = FONT[ch];
    if (!rows) return;
    rows.forEach((row, r) => [...row].forEach((c, i) => {
      if (c === "#") p.set(X + i, Y + r, col);
    }));
  }
  var N = 14;
  var disc = (x, y, cx, cy, r) => Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r;
  function shape(suit) {
    const m = [];
    for (let y = 0; y < N; y++) {
      m.push([]);
      for (let x = 0; x < N; x++) {
        let v = 0;
        if (suit === "coin") v = disc(x, y, 7, 7, 6.9) && !(x >= 5 && x <= 8 && y >= 5 && y <= 8) ? 1 : 0;
        else if (suit === "moon") v = disc(x, y, 7, 7, 6.9) && !disc(x, y, 10.4, 4.6, 5.7) ? 1 : 0;
        else if (suit === "knot") {
          const inn = [[3.7, 7], [10.3, 7], [7, 3.7], [7, 10.3]].some((c) => disc(x, y, c[0], c[1], 3.6));
          v = inn && !(x >= 6 && x <= 7 && y >= 6 && y <= 7) ? 1 : 0;
        } else {
          const t = (x + 0.5 - 7) / 7, hh = 4.6 * Math.pow(Math.max(0, 1 - t * t), 0.75);
          if (Math.abs(y + 0.5 - 7) <= hh) v = 1;
          if (disc(x, y, 7, 7, 3.1)) v = 2;
          if (disc(x, y, 7, 7, 1.25)) v = 3;
        }
        m[y].push(v);
      }
    }
    if (suit === "omen") [[6, 0], [7, 0], [6, 1], [7, 1], [2, 1], [11, 1], [6, 12], [7, 12], [6, 13], [7, 13], [2, 12], [11, 12]].forEach(([x, y]) => {
      if (!m[y][x]) m[y][x] = 4;
    });
    return m;
  }
  var SHAPES = { coin: shape("coin"), moon: shape("moon"), knot: shape("knot"), omen: shape("omen") };
  var solid = (m, x, y) => x >= 0 && y >= 0 && x < N && y < N && m[y][x] > 0;
  function paintSuit(p, suit, pal, X, Y) {
    const m = SHAPES[suit];
    if (pal.out) {
      for (let y = -1; y <= N; y++) for (let x = -1; x <= N; x++) {
        if (!solid(m, x, y) && (solid(m, x - 1, y) || solid(m, x + 1, y) || solid(m, x, y - 1) || solid(m, x, y + 1))) p.set(X + x, Y + y, pal.out);
      }
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = m[y][x];
      if (!v) continue;
      const hi = !solid(m, x - 1, y) || !solid(m, x, y - 1) || !solid(m, x - 1, y - 1);
      const lo = !solid(m, x + 1, y) || !solid(m, x, y + 1);
      let col = pal.base;
      if (hi && !lo) col = pal.hi;
      else if (lo && !hi) col = pal.lo;
      if (v === 2) col = pal.iris || pal.lo;
      if (v === 3) col = pal.pupil || pal.hi;
      if (v === 4) col = pal.ray || pal.base;
      p.set(X + x, Y + y, col);
    }
  }
  var IVORY = { base: "#f6eedc", hi: "#fffaf0", lo: "#eadfc4", edgeA: "#c9b68b", edgeB: "#87734a", out: INK };
  var OMEN = { base: "#2c2147", hi: "#4a3570", lo: "#1f1736", edgeA: "#120c20", edgeB: "#000000", out: "#e8b04a" };
  var ENH_FACE = {
    gilded: { base: "#f1cf73", hi: "#fff3c4", lo: "#d9a53a", edgeA: "#b88a2a", edgeB: "#7a5810" },
    glass: { base: "#cfe6f7", hi: "#f2faff", lo: "#9bbbd6", edgeA: "#9bbbd6", edgeB: "#5f7f9a" },
    lucky: { base: "#e3f2d4", hi: "#f6fdee", lo: "#c4deab", edgeA: "#8fb873", edgeB: "#4f7a3a" },
    rooted: { base: "#eee6cf", hi: "#fbf6e6", lo: "#d9ccaa", edgeA: "#8aa36a", edgeB: "#4d6a33" },
    iron: { base: "#c9ced8", hi: "#eef1f6", lo: "#9aa1b0", edgeA: "#7b8294", edgeB: "#474c5a" }
  };
  var HIDDEN_RANK = "#4a4258";
  var RANK_COL = { coin: "#9a6410", moon: "#2d4c9c", knot: "#b4321f" };
  var GLYPH = {
    coin: { base: "#d99a1e", hi: "#f6d067", lo: "#9a6410", out: "#3a2306" },
    moon: { base: "#3b63c4", hi: "#86a8ee", lo: "#243f86", out: "#101a46" },
    knot: { base: "#d23a26", hi: "#f6806a", lo: "#8e1f12", out: "#3d0c06" }
  };
  var OMEN_EYE = { base: "#f0c24a", hi: "#fff0b0", lo: "#b8860b", iris: "#2a2147", pupil: "#ffe9a8", ray: "#f0c24a" };
  function body(p, f, hidden) {
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      if (!inSil(x, y)) continue;
      let col;
      if (onEdge(x, y)) col = f.out;
      else if (y >= 26) col = y < 28 ? f.edgeA : f.edgeB;
      else {
        col = f.base;
        if (y === 1 || x === 1) col = f.hi;
        if (y === 25 || x === 26) col = f.lo;
        if (hidden && (x + y) % 4 === 0) col = f.lo;
      }
      p.set(x, y, col);
    }
  }
  var MINI = {
    coin: [".###.", "##.##", "#...#", "##.##", ".###."],
    moon: [".###.", "##...", "##...", "##...", ".###."],
    knot: [".#.#.", "#####", ".#.#.", "#####", ".#.#."],
    omen: [".###.", "#.#.#", "#####", "#.#.#", ".###."]
  };
  function buildFace(s) {
    const p = new Px(TW, TH);
    const omen = s.suit === "omen", enh = enhOf(s);
    const face = omen ? OMEN : { ...IVORY, ...enh ? ENH_FACE[enh] : {} };
    body(p, face, !!s.hidden);
    if (enh === "ember") {
      for (let y = 1; y < 26; y++) for (let x = 1; x < 27; x++) {
        if (!inSil(x, y) || onEdge(x, y)) continue;
        const dd = Math.min(x, 27 - x, y, 25 - y);
        if (dd === 1) p.set(x, y, "#ffb060");
        else if (dd === 2) p.set(x, y, "#ff7a3a");
        else if (dd === 3 && (x + y) % 2 === 0) p.set(x, y, "#ffa070");
      }
      for (let y = 0; y < 26; y++) for (let x = 0; x < TW; x++) if (onEdge(x, y)) p.set(x, y, "#ff7a2a");
    }
    return p;
  }
  var enhOf = (s) => !s.hidden && s.suit !== "omen" && s.enh && s.enh !== "none" ? s.enh : null;
  function buildTile(s) {
    const p = buildFace(s);
    const omen = s.suit === "omen", enh = enhOf(s);
    if (s.spirit) {
      if (s.hidden && !omen) glyphChar(p, String(s.rank), 3, 3, HIDDEN_RANK);
      if (!s.hidden && !omen) {
        glyphChar(p, String(s.rank), 3, 3, RANK_COL[s.suit]);
        MINI[s.suit].forEach((row, r) => [...row].forEach((c, i) => {
          if (c === "#") p.set(20 + i, 3 + r, RANK_COL[s.suit]);
        }));
      }
      return p;
    }
    if (s.hidden) {
      glyphChar(p, "?", 11, 11, "#8b8299");
      glyphChar(p, String(s.rank), 3, 3, HIDDEN_RANK);
      return p;
    }
    if (omen) {
      paintSuit(p, "omen", OMEN_EYE, 7, 7);
      return p;
    }
    paintSuit(p, s.suit, GLYPH[s.suit], 8, 8);
    glyphChar(p, String(s.rank), 3, 3, enh === "glass" ? "#33516a" : enh === "gilded" ? "#5a4410" : RANK_COL[s.suit]);
    if (enh) paintMark(p, enh);
    return p;
  }
  function paintMark(p, enh) {
    if (enh === "gilded") {
      [[22, 14], [21, 15], [22, 15], [23, 15], [22, 16]].forEach(([x, y]) => p.set(x, y, "#ffffff"));
      [[5, 21], [4, 22], [5, 22], [6, 22], [5, 23]].forEach(([x, y]) => p.set(x, y, "#fff3c4"));
    }
    if (enh === "glass") {
      for (let k = 0; k < 14; k++) {
        p.set(4 + k, 22 - k, "#ffffff");
        if (k % 3 !== 1) p.set(8 + k, 22 - k, "#e8f6ff");
      }
    }
    if (enh === "lucky") {
      const clover = [".##.##.", "#######", ".#####.", "#######", ".##.##.", "...#...", "..#...."];
      clover.forEach((row, yy) => [...row].forEach((c, xx) => {
        if (c === "#") p.set(18 + xx, 17 + yy, (xx + yy) % 3 ? "#2f9e5e" : "#1f7a44");
      }));
      p.set(19, 18, "#9fe0a8");
      p.set(22, 18, "#9fe0a8");
    }
    if (enh === "iron") {
      [[3, 22], [24, 3], [24, 22]].forEach(([x, y]) => {
        p.set(x, y, "#5b6273");
        p.set(x + 1, y, "#5b6273");
        p.set(x, y + 1, "#3a3f4c");
        p.set(x + 1, y + 1, "#3a3f4c");
        p.set(x, y, "#f4f6fa");
      });
      for (let k = 0; k < 8; k++) p.set(16 + k, 24 - k, "#f4f6fa");
    }
    if (enh === "rooted") {
      const root = (x, steps) => {
        let cx = x, cy = 25;
        for (const [dx, dy] of steps) {
          cx += dx;
          cy += dy;
          p.set(cx, cy, "#5d7f3c");
        }
      };
      root(6, [[0, 0], [0, -1], [1, -1], [1, -1], [0, -1], [1, -1]]);
      root(21, [[0, 0], [0, -1], [-1, -1], [0, -1], [-1, -1], [-1, -1], [0, -1]]);
      root(13, [[0, 0], [1, -1], [0, -1], [-1, -1]]);
      [[7, 22], [20, 21]].forEach(([x, y]) => p.set(x, y, "#8fb56a"));
    }
    if (enh === "inked") {
      const blot = ["..........###", ".........#####", ".......#######", "......########", ".....#########"];
      blot.forEach((row, yy) => [...row].forEach((c, xx) => {
        if (c === "#" && 14 + xx <= 26 && 21 + yy <= 25) p.set(14 + xx, 21 + yy, "#1d1a2d");
      }));
      [[16, 20], [13, 24], [15, 25]].forEach(([x, y]) => p.set(x, y, "#1d1a2d"));
    }
  }

  // src/ui/audio.ts
  var themeUrl = Object.values(__glob("../assets/music/theme.mp3", { eager: true, query: "?url", import: "default" }))[0] ?? "";
  var ac = null;
  var muted = false;
  var lastError = "";
  var sfxBus = null;
  var musicBus = null;
  var musicFilter = null;
  var lfo = null;
  var lfoCutoff = null;
  var lfoPitch = null;
  var OPEN_HZ = 2e4;
  function ctx() {
    if (muted) return null;
    if (!ac) {
      try {
        ac = new AudioContext({ latencyHint: "playback" });
        sfxBus = ac.createGain();
        sfxBus.gain.value = 1;
        sfxBus.connect(ac.destination);
        musicFilter = ac.createBiquadFilter();
        musicFilter.type = "lowpass";
        musicFilter.frequency.value = OPEN_HZ;
        musicFilter.Q.value = 0.7;
        musicBus = ac.createGain();
        musicBus.gain.value = 0;
        musicBus.connect(musicFilter).connect(ac.destination);
        lfo = ac.createOscillator();
        lfo.frequency.value = 0.28;
        lfoCutoff = ac.createGain();
        lfoCutoff.gain.value = 0;
        lfoPitch = ac.createGain();
        lfoPitch.gain.value = 0;
        lfo.start();
      } catch (e) {
        lastError = `no audio engine: ${e instanceof Error ? e.message : String(e)}`;
        ac = null;
        return null;
      }
    }
    if (ac.state === "suspended") void ac.resume();
    return ac;
  }
  function tone(freq, dur, type = "triangle", vol = 0.07, delay = 0, slide = 0, bus = sfxBus, attack = 0.01) {
    const a = ctx();
    if (!a || !bus) return;
    const t0 = a.currentTime + delay;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + Math.max(dur, attack + 0.02));
    o.connect(g).connect(bus);
    o.start(t0);
    o.stop(t0 + Math.max(dur, attack + 0.02) + 0.02);
  }
  var noiseBuf = null;
  function noise(dur, vol, filter, freq, delay = 0, sweepTo = 0, q = 1, attack = 0.02) {
    const a = ctx();
    if (!a || !sfxBus) return;
    if (!noiseBuf) {
      noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = a.currentTime + delay;
    const src = a.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = a.createBiquadFilter();
    f.type = filter;
    f.Q.value = q;
    f.frequency.setValueAtTime(freq, t0);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const g = a.createGain();
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + Math.max(dur, attack + 0.01));
    src.connect(f).connect(g).connect(sfxBus);
    src.start(t0, Math.random() * 0.5);
    src.stop(t0 + dur + 0.05);
  }
  function clicks(n, span, vol, freq, delay = 0) {
    for (let i = 0; i < n; i++) noise(0.014, vol * (0.6 + Math.random() * 0.4), "bandpass", freq * (0.75 + Math.random() * 0.5), delay + Math.random() * span, 0, 5, 2e-3);
  }
  function bell(freq, dur, vol, delay = 0, ratios = [1, 2.76, 5.4, 8.93], decay = [1, 0.6, 0.4, 0.25]) {
    ratios.forEach((r, i) => tone(freq * r, dur * (decay[i] ?? 0.3), "sine", vol / (i + 1), delay, 0, sfxBus, 4e-3));
  }
  var PENTA = [0, 2, 4, 7, 9];
  function note(step, base = 392) {
    const oct = Math.floor(step / 5);
    const semi = PENTA[(step % 5 + 5) % 5] + 12 * oct;
    return base * Math.pow(2, semi / 12);
  }
  var sfx = {
    select: () => tone(880, 0.05, "sine", 0.04),
    /** A split-flap number turning over: a few dry clacks. */
    flap: (n = 3) => clicks(Math.max(2, Math.min(n, 8)), 0.045 * n, 0.05, 2200),
    /** A die rattling to a stop. */
    root: () => {
      tone(392, 0.14, "triangle", 0.05);
      tone(523, 0.18, "triangle", 0.05, 0.08);
    },
    /** Two items fuse at dawn: a heavy slam, a crash, then a rising major arpeggio. */
    evolve: () => {
      tone(70, 0.35, "sine", 0.16, 0, -30);
      noise(0.3, 0.12, "lowpass", 1400, 0, 300);
      noise(0.4, 0.05, "highpass", 5e3, 0.02);
      [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(note(s, 262), 0.18, "square", 0.03, 0.18 + i * 0.06, 0, sfxBus, 3e-3));
    },
    dice: () => {
      clicks(5, 0.16, 0.06, 2600);
      tone(1568, 0.12, "triangle", 0.04, 0.17);
    },
    /** Iron struck: a short metallic bell. */
    clang: () => {
      bell(880, 0.6, 0.05, 0, [1, 2.4, 3.9, 5.4], [1, 0.6, 0.35, 0.2]);
      noise(0.03, 0.08, "highpass", 4e3, 0, 0, 1, 2e-3);
    },
    /** A bite: a short wet crunch. */
    chomp: () => {
      noise(0.07, 0.12, "bandpass", 700, 0, 300, 1.5, 3e-3);
      clicks(3, 0.06, 0.04, 1800, 0.03);
    },
    /** A tile lands: ceramic on wood, a hard clack and a tiny bounce. */
    place: () => {
      noise(0.02, 0.12, "highpass", 2500, 0, 0, 1, 2e-3);
      tone(1100, 0.05, "triangle", 0.05);
      tone(2400, 0.03, "sine", 0.02, 5e-3);
      noise(0.015, 0.05, "highpass", 3500, 0.04, 0, 1, 2e-3);
    },
    /** Paper catching: a soft roar, lots of small crackles, a low settle. */
    burn: () => {
      noise(0.35, 0.08, "bandpass", 900, 0, 300, 0.7);
      clicks(14, 0.5, 0.06, 3e3, 0.02);
      tone(110, 0.3, "sine", 0.05, 0, -40);
    },
    line: (i) => {
      tone(note(i, 330), 0.18, "triangle", 0.06);
      tone(note(i + 2, 330), 0.18, "sine", 0.03, 0.03);
    },
    chips: (i) => tone(note(Math.min(i, 14), 523), 0.07, "sine", 0.035),
    /** A hollow wood-block knock, rising, so +Mult reads apart from the Chips ladder. */
    mult: (i) => {
      tone(note(Math.min(i, 14), 262) * 2, 0.06, "triangle", 0.06, 0, 0, sfxBus, 3e-3);
      noise(0.02, 0.04, "bandpass", 1200, 0, 0, 2, 2e-3);
    },
    xmult: (big = false) => {
      tone(196, 0.26, "sawtooth", 0.05, 0, 200);
      tone(392, 0.26, "square", 0.03, 0.05, 200);
      tone(98, 0.3, "sine", big ? 0.12 : 0.07);
      if (big) noise(0.25, 0.05, "lowpass", 600);
    },
    gold: () => {
      tone(1320, 0.08, "sine", 0.05);
      tone(1760, 0.12, "sine", 0.04, 0.06);
    },
    /** A small temple bell when a Spirit Tile's ability fires. */
    spirit: () => {
      tone(1568, 0.5, "sine", 0.035);
      tone(2349, 0.35, "sine", 0.018, 0.01);
      tone(784, 0.4, "triangle", 0.02);
    },
    /** The Tally already pays the hour: a rising whoosh. */
    fire: (tier = 1) => {
      const i = Math.max(0, Math.min(3, tier));
      noise(0.4 + 0.15 * i, 0.04 + 0.02 * i, "bandpass", 300, 0, 1200 + i * 800);
      tone(131 * Math.pow(2, i * 4 / 12), 0.4 + 0.1 * i, "sawtooth", 0.012 + 6e-3 * i, 0.05, 130);
    },
    /** The hit-stop: a sharp crack as time freezes, a thump when it starts again (90 ms later). */
    hitstop: () => {
      noise(0.04, 0.12, "highpass", 2e3, 0, 0, 1, 2e-3);
      tone(1200, 0.06, "square", 0.03);
      tone(60, 0.25, "sine", 0.18, 0.1, 0, sfxBus, 4e-3);
    },
    /** Chips and Mult meet: a clack that opens into a short major chord. */
    collide: () => {
      noise(0.02, 0.1, "highpass", 2500, 0, 0, 1, 2e-3);
      [0, 4, 7].forEach((s, i) => tone(262 * Math.pow(2, (s + 12) / 12), 0.5, "triangle", 0.035, 0.03 + i * 0.02));
    },
    /** A coin of the Tally's gold lands in the purse; the coins climb as the purse fills. */
    coin: (i) => {
      const f = note(Math.min(i, 14), 1046);
      tone(f, 0.09, "sine", 0.04, 0, 0, sfxBus, 2e-3);
      tone(f * 2.01, 0.05, "sine", 0.012);
    },
    /** The stalls reroll: a run of split-flap clicks. */
    reroll: () => clicks(12, 0.32, 0.07, 1500),
    /** A tile pulled from the Bag: a short cloth rustle and a soft tick, rising a little with each draw. */
    draw: (i = 0) => {
      noise(0.09, 0.05, "bandpass", 1800 + Math.min(i, 6) * 150, 0, 1400, 1.2, 0.01);
      tone(note(Math.min(i, 6), 784), 0.04, "triangle", 0.02, 0.05, 0, sfxBus, 2e-3);
    },
    /** A Tally used, dawn a little nearer: a distant bell, a step higher each time. */
    dawn: (i) => bell(196 * Math.pow(2, Math.max(0, Math.min(i, 6)) * 2 / 12), 1.6, 0.045, 0, [1, 2.76, 5.4], [1, 0.4, 0.2]),
    /** A Collector's round opens: a chiptune boss alarm, a square wave rising twice, then a hit. */
    collector: () => {
      [0, 0.3].forEach((d) => [0, 4, 7, 12].forEach((s, k) => tone(330 * Math.pow(2, s / 12), 0.07, "square", 0.035, d + k * 0.06, 0, sfxBus, 2e-3)));
      tone(110, 0.4, "square", 0.05, 0.62, -50, sfxBus, 3e-3);
      noise(0.2, 0.08, "lowpass", 1200, 0.62, 0, 1, 3e-3);
    },
    /** The Carousel turns: a ratchet as it starts, then a little band organ (square and triangle, a waltz figure). */
    carousel: () => {
      clicks(6, 0.12, 0.05, 1400);
      [0, 7, 12, 7, 4, 7, 12, 16].forEach((st, i) => {
        const f = 392 * Math.pow(2, st / 12);
        tone(f, 0.11, "square", 0.018, 0.1 + i * 0.085, 0, sfxBus, 4e-3);
        tone(f / 2, 0.11, "triangle", 0.025, 0.1 + i * 0.085, 0, sfxBus, 4e-3);
      });
    },
    /** Controller or keyboard focus moved: a tiny bead. */
    menu: () => tone(1320, 0.03, "triangle", 0.02, 0, 0, sfxBus, 2e-3),
    /** Debt paid: a stamp thunk and a shower of coins. */
    paid: () => {
      tone(90, 0.18, "sine", 0.14);
      noise(0.08, 0.08, "lowpass", 900);
      [0, 2, 4, 5, 7, 9, 10].forEach((s, i) => tone(note(s + 10, 262), 0.12, "sine", 0.04, 0.12 + i * 0.045));
    },
    /** The receipt prints a line: a typewriter clack (a dry click on the strike, a small carriage tick after it). */
    print: (i = 0) => {
      noise(0.03, 0.09, "highpass", 2600 + i % 3 * 300);
      tone(150 + i % 2 * 20, 0.04, "square", 0.03);
      noise(0.02, 0.04, "bandpass", 5200, 0.05);
    },
    /** The receipt is stamped: Ca-Ching. A dull mechanical "ca" (the key and the drawer catch), then the "ching": a hissy
     *  burst that blooms into a bright bell ringing out for about a second (docs/design/register-sounds.html, option A). */
    register: () => {
      noise(0.05, 0.13, "bandpass", 1100, 0, 700, 1.5, 2e-3);
      tone(150, 0.07, "square", 0.035, 0, -40, sfxBus, 2e-3);
      noise(0.03, 0.08, "lowpass", 400, 0.01, 0, 1, 2e-3);
      noise(0.06, 0.09, "highpass", 6500, 0.11, 0, 1, 2e-3);
      noise(0.12, 0.04, "bandpass", 9e3, 0.12, 0, 2, 4e-3);
      bell(2093, 1.2, 0.08, 0.11, [1, 1.5, 2.76, 4.07, 5.4], [1, 0.8, 0.6, 0.45, 0.3]);
      bell(2093 * 1.006, 0.96, 0.036, 0.11, [1, 2.76], [1, 0.6]);
      noise(0.6, 0.018, "highpass", 8e3, 0.13, 0, 1, 0.01);
    },
    shatter: () => {
      noise(0.35, 0.08, "highpass", 3e3);
      tone(2637, 0.12, "square", 0.02, 0.02);
    },
    /** The total lands: a soft gong under a rising chord. */
    total: () => {
      bell(131, 1.4, 0.07, 0, [1, 1.48, 2.03], [1, 0.7, 0.4]);
      [0, 4, 7, 12].forEach((s, i) => tone(262 * Math.pow(2, s / 12), 0.5, "triangle", 0.035, 0.05 + i * 0.05));
    },
    /** Round won: chimes running up two octaves. */
    win: () => {
      [0, 1, 2, 3, 4, 5, 6, 7].forEach((s, i) => tone(note(s + 5, 262), 0.6, "sine", 0.04, i * 0.06, 0, sfxBus, 4e-3));
    },
    lose: () => {
      [4, 3, 1, 0].forEach((s, i) => tone(note(s, 196), 0.45, "sawtooth", 0.035, i * 0.18));
    },
    /** Booster pack opening, a lucky bag: rattles like coins in a bag (harder each time), a paper tear, a chime per card landing. */
    packShake: (i) => {
      noise(0.07, 0.05 + i * 0.02, "highpass", 4e3, 0, 0, 1, 3e-3);
      clicks(4 + i * 2, 0.08, 0.04, 3e3);
    },
    packBurst: () => {
      noise(0.25, 0.08, "bandpass", 2e3, 0, 5e3, 1, 4e-3);
      bell(1318, 0.8, 0.05, 0.05);
    },
    packLand: (i) => tone(note(Math.min(i, 6) * 2 + 9, 523), 0.5, "sine", 0.04, 0, 0, sfxBus, 3e-3),
    buy: () => {
      tone(988, 0.07, "sine", 0.05);
      tone(1480, 0.1, "sine", 0.05, 0.07);
    },
    /** Glim's coin leaves the thumb: a bright ping, then the whirr of it turning over in the air. */
    toss: (k = 1) => {
      tone(1760, 0.12, "sine", 0.04, 0, 0, sfxBus, 2e-3);
      tone(2637, 0.08, "sine", 0.015, 0.01);
      clicks(9, 0.9 * k, 0.025, 2600, 0.05);
    },
    /** Tails: Glim wins. Two low notes, down. */
    tossTails: () => {
      tone(392, 0.16, "triangle", 0.05);
      tone(294, 0.3, "triangle", 0.05, 0.13);
    },
    /** ...and lands on the table: a clink and a small bounce. */
    tossLand: () => {
      tone(2093, 0.1, "triangle", 0.04, 0, 0, sfxBus, 2e-3);
      tone(3136, 0.06, "sine", 0.015);
      tone(2093, 0.06, "triangle", 0.018, 0.1, 0, sfxBus, 2e-3);
    },
    unlock: () => {
      [0, 4, 7, 12].forEach((s, i) => {
        tone(523 * Math.pow(2, s / 12), 0.6, "sine", 0.04, i * 0.09);
      });
    },
    /** Not allowed: a dull, muted wooden tock. */
    error: () => {
      tone(180, 0.08, "triangle", 0.06, 0, 0, sfxBus, 3e-3);
      noise(0.03, 0.04, "bandpass", 600, 0, 0, 2, 2e-3);
    },
    info: () => tone(660, 0.05, "sine", 0.025)
  };

  // entry
  var WAX = ["..oooo...", ".oooooooo", "ooooooooo", "ooooooooo", "ooooooooo", "ooooooooo", "oooooooo.", ".ooooooo.", "...ooo..."];
  var SEAL_GLYPH = {
    vermilion: [".XXX.", "X...X", "X.X.X", "X...X", ".XXX."],
    gold: ["X...X", "XXXXX", "XXXXX", ".XXX.", "....."],
    jade: ["..XXX", ".XXXX", "XXXX.", "XXX..", "X...."],
    indigo: ["..X..", "..X..", "XXXXX", "..X..", "..X.."]
  };
  var SEAL_SHADES = {
    vermilion: ["#d8432f", "#ff8a6e", "#7a1d12"],
    gold: ["#e8b04a", "#ffe39a", "#8a5a10"],
    jade: ["#3fae8c", "#8ff0cf", "#135a45"],
    indigo: ["#6a6ee0", "#b4b8ff", "#2a2e8a"]
  };
  var sealSvgCache = /* @__PURE__ */ new Map();
  function sealSvg(seal) {
    const hit = sealSvgCache.get(seal);
    if (hit) return hit;
    const [main, lit, dark] = SEAL_SHADES[seal];
    const wax = /* @__PURE__ */ new Set();
    WAX.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === "o") wax.add(`${x},${y}`);
    }));
    const px = /* @__PURE__ */ new Map();
    for (const k of wax) {
      const [x, y] = k.split(",").map(Number);
      const top = !wax.has(`${x},${y - 1}`) || !wax.has(`${x - 1},${y}`);
      const bot = !wax.has(`${x},${y + 1}`) || !wax.has(`${x + 1},${y}`);
      px.set(k, top && !bot ? lit : bot ? dark : main);
    }
    const sym = /* @__PURE__ */ new Set();
    SEAL_GLYPH[seal].forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === "X") sym.add(`${x + 2},${y + 2}`);
    }));
    for (const k of sym) px.set(k, dark);
    for (const k of sym) {
      const [x, y] = k.split(",").map(Number);
      const n = `${x + 1},${y + 1}`;
      if (!sym.has(n) && px.get(n) === main) px.set(n, lit);
    }
    const rects = [...px].map(([k, c]) => {
      const [x, y] = k.split(",");
      return `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`;
    }).join("");
    const svg = `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
    sealSvgCache.set(seal, svg);
    return svg;
  }
  window.DTTM = { buildTile, sfx, sealSvg };
})();
