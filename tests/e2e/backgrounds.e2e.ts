// What stands behind the rounds and the market. The lantern street (src/ui/street.ts) is a plain 2D canvas: it must show,
// change with the hour and the Night, and give way to the Collectors' paintings only after a win (src/ui/backdrop.ts).
// The Collectors' backdrops are drawn on the GPU where WebGL works
// (src/ui/loom-gl.ts) and in plain JS otherwise (src/ui/loom-scenes.ts). The two must give the same picture: every
// scene is drawn both ways and compared pixel by pixel, the game is checked to really use the GPU, and it falls back
// to JS, still drawing, when WebGL is missing or the GPU context is lost mid-game. The headless browser's WebGL runs in
// software (SwiftShader), which the game leaves alone unless told otherwise (GPU below): one test checks that too.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Page } from 'playwright';
import { marketPage, serve, type Served } from './helpers';

let srv: Served;
beforeAll(async () => { srv = await serve('dist-e2e-backgrounds'); });
afterAll(async () => { await srv?.close(); });

/** Lets the game use the headless browser's software WebGL, standing in for a real GPU. */
const GPU = 'window.__dttmSoftwareGl = true;';
/** Makes WebGL unavailable, as on a machine or WebView without it. */
const NO_WEBGL = `{
  const orig = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/i.test(type) ? null : orig.call(this, type, ...rest); };
}`;

/** A fresh run, on the play screen of its first round. */
async function playPage(opts: { init?: string } = {}): Promise<Page> {
  const ctx = await srv.browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  if (opts.init) await page.addInitScript(opts.init);
  await page.goto(`${srv.url}/?e2e`);
  await page.keyboard.press('Space');
  await page.waitForSelector('[data-act="settings"]', { timeout: 60_000 });
  if (await page.$('[data-act="skip-welcome"]')) await page.click('[data-act="skip-welcome"]');
  await page.click('[data-act="setup"]');
  await page.click('[data-act="start"]');
  await page.waitForSelector('.screen.play .handbar');
  return page;
}

const renderers = (page: Page, cls: string) => page.$$eval(`canvas.${cls}`, (cs) => cs.map((c) => (c as HTMLCanvasElement).dataset.renderer));

const HIDE_UI = '#app, #toast-root, #coach-root { visibility: hidden !important; }';

/** How many colours the screen shows with the game's UI hidden: a drawn scene has its palette and more, while a canvas
 *  left blank (or not shown) leaves one flat colour. */
async function backdropColours(page: Page): Promise<number> {
  await page.addStyleTag({ content: HIDE_UI });
  await page.waitForTimeout(1200); // past the scene's fade-in
  const png = (await page.screenshot()).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
    const d = new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer);
    return new Set(d).size;
  }, png);
}

/** The backdrop alone as it shows on screen, frozen (the reduced-motion still frame, which is always the same moment),
 *  three quarters of the way to dawn. */
async function stillBackdrop(page: Page): Promise<string> {
  await page.evaluate(() => {
    const d = (window as unknown as { __dttm: { S: { ui: { fx: string } } } }).__dttm;
    d.S.ui.fx = 'off';
    document.querySelector<HTMLElement>('.screen.play')!.dataset.scene = 'nobody'; // no painting: the plain scene, on either renderer
    document.querySelector<HTMLElement>('.screen.play')!.dataset.dawn = '0.75'; // most of the way to dawn
    dispatchEvent(new Event('resize')); // the backdrop draws its still frame again
  });
  await page.addStyleTag({ content: HIDE_UI });
  await page.waitForTimeout(1500); // past the scene's fade-in
  return (await page.screenshot()).toString('base64');
}

/** The line under Settings > Display that says what draws the backgrounds (the desktop app has no developer tools). */
async function settingsLine(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const d = (window as unknown as { __dttm: { S: { ui: { modal: string | null; settingsTab: string } }; render: () => void } }).__dttm;
    d.S.ui.modal = 'settings'; d.S.ui.settingsTab = 'display'; d.render();
    const text = document.querySelector('[data-gfx-diag]')?.textContent ?? '';
    d.S.ui.modal = null; d.render();
    return text;
  });
}

/** Puts the run on a Collector's round and waits for their background to settle. */
async function meet(page: Page, id: string): Promise<void> {
  await page.evaluate((boss) => {
    const d = (window as unknown as { __dttm: { S: { run: { hour: number; bossId: string; night: number }; profile: { wins: number }; ui: { modal: string | null } }; render: () => void } }).__dttm;
    Object.assign(d.S.run, { hour: 2, bossId: boss, night: 4 });
    d.S.profile.wins = 1; // the paintings open with the first win
    d.S.ui.modal = null; d.render();
  }, id);
  await page.waitForSelector(`.screen.play[data-scene="${id}"]`);
}
const painted = (page: Page) => page.evaluate(() => document.documentElement.classList.contains('painted'));

describe('pixel backdrops', () => {
  it("every Collector's painting compiles, fills the picture, moves, and never flashes", async () => {
    const page = await playPage({ init: GPU });
    const res = await page.evaluate(async () => {
      type Rect = [number, number, number, number];
      const { bg } = (window as unknown as { __dttm: { bg: { COLLECTOR_PAINTINGS: Record<string, string>;
        makeGlBackground: (c: HTMLCanvasElement, o: { allowSoftware: boolean }) => { prepare: (id: string) => string; paint: (id: string, W: number, H: number, t: number, l: Rect, dawn?: number) => void; read: () => Uint8Array } } } }).__dttm;
      const gl = bg.makeGlBackground(document.createElement('canvas'), { allowSoftware: true });
      const W = 240, H = 150, loom: Rect = [0, 0.27, 0.19, 0.155];
      const lum = (d: Uint8Array) => { const o = new Float32Array(W * H); for (let i = 0; i < o.length; i++) o[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; return o; };
      const out: { id: string; state: string; colours: number; moved: number; jump: number; dawn: number }[] = [];
      for (const id of Object.keys(bg.COLLECTOR_PAINTINGS)) {
        let state = gl.prepare(id);
        for (let i = 0; state === 'wait' && i < 500; i++) { await new Promise((r) => setTimeout(r, 10)); state = gl.prepare(id); }
        if (state !== 'ready') { out.push({ id, state, colours: 0, moved: 0, jump: 0, dawn: 0 }); continue; }
        const at = (t: number, dawn = 0) => { gl.paint(id, W, H, t, loom, dawn); return gl.read(); };
        const a = at(20), colours = new Set(new Uint32Array(a.buffer)).size;
        const la = lum(a), lb = lum(at(23)), ld = at(20, 1);
        let moved = 0, dawn = 0;
        for (let i = 0; i < la.length; i++) { if (Math.abs(la[i] - lb[i]) > 0.04) moved++; if (Math.abs(a[i * 4] - ld[i * 4]) > 4) dawn++; }
        // The share of the picture that gets much brighter or darker from one frame to the next, at its worst.
        let jump = 0, was = la;
        for (let f = 1; f <= 40; f++) {
          const now = lum(at(20 + f * 0.05)); let n = 0;
          for (let i = 0; i < now.length; i++) if (Math.abs(now[i] - was[i]) > 0.3) n++;
          jump = Math.max(jump, n / now.length); was = now;
        }
        out.push({ id, state, colours, moved: moved / la.length, jump, dawn: dawn / la.length });
      }
      return out;
    });
    expect(res.length).toBe(31);
    const bad = res.filter((r) => r.state !== 'ready' || r.colours < 25 || r.moved < 0.01 || r.jump > 0.1 || r.dawn < 0.3);
    expect(bad, JSON.stringify(bad)).toEqual([]);
  });

  it("a Collector's round shows their painting on the GPU, and the plain scene without one", async () => {
    const page = await playPage({ init: GPU });
    expect(await painted(page)).toBe(false); // an ordinary round
    // Before a win the Collector's round is the street too, and nothing is made ready.
    const round = (hour: number, wins: number) => page.evaluate(([h, w]) => {
      const d = (window as unknown as { __dttm: { S: { run: { hour: number }; profile: { wins: number } }; render: () => void } }).__dttm;
      d.S.run.hour = h; d.S.profile.wins = w; d.render();
      const e = document.querySelector<HTMLElement>('.screen.play')!;
      return [!!e.dataset.scene, !!e.dataset.next];
    }, [hour, wins]);
    expect(await round(2, 0)).toEqual([false, false]);
    expect(await round(1, 0)).toEqual([false, false]);
    expect(await round(1, 1)).toEqual([false, true]); // the Collector is named ahead
    await meet(page, 'sleeper');
    await page.waitForFunction(() => document.documentElement.classList.contains('painted'));
    expect(await backdropColours(page)).toBeGreaterThan(60);
    // The GPU goes away mid-round: that Collector's plain scene takes over.
    await page.evaluate(() => document.querySelector<HTMLCanvasElement>('canvas.loom-bg')!.getContext('webgl')!.getExtension('WEBGL_lose_context')!.loseContext());
    await page.waitForFunction(() => document.querySelector<HTMLCanvasElement>('canvas.loom-bg')?.dataset.renderer === 'js');
    await page.waitForFunction(() => !document.documentElement.classList.contains('painted'));
    expect(await backdropColours(page)).toBeGreaterThan(4);
    const plain = await playPage({ init: NO_WEBGL });
    await meet(plain, 'sleeper');
    expect(await backdropColours(plain)).toBeGreaterThan(4);
    expect(await painted(plain)).toBe(false);
  });

  it('every scene, at every size, moment and hour of dawn, looks the same drawn on the GPU as drawn in JS', async () => {
    const page = await playPage({ init: GPU });
    const res = await page.evaluate(() => {
      type Sc = object;
      const { bg } = (window as unknown as { __dttm: { bg: {
        sceneFor: (id: string | null, night: number) => Sc; COLLECTOR_SCENES: Record<string, Sc>;
        makeRenderer: (s: Sc, W: number, H: number) => { draw: (buf: Uint32Array, t: number) => void; setDawn: (k: number, snap?: boolean) => void };
        makeGlBackground: (c: HTMLCanvasElement, o: { allowSoftware: boolean }) => { draw: (s: Sc, W: number, H: number, t: number, dawn?: number) => void; read: () => Uint8Array } | null;
      } } }).__dttm;
      const gl = bg.makeGlBackground(document.createElement('canvas'), { allowSoftware: true });
      if (!gl) return null;
      const scenes: [string, Sc][] = [['night 1', bg.sceneFor(null, 1)], ['night 8', bg.sceneFor(null, 8)], ...Object.entries(bg.COLLECTOR_SCENES)];
      const out: { name: string; size: string; worst: number; avg: number }[] = [];
      for (const [name, sc] of scenes) {
        const W = 320;
        for (const H of [Math.round(W * 0.625), Math.round(W * 1.78)]) { // a wide window and a phone held upright
          let worst = 0, total = 0;
          // Each moment with its own dawn (the sky warming as the Tallies run out), and the cycling lights at all 4 steps.
          const times = [0, 1000.2, 1733.37, 2000.37, 2911.5, 1000.5], dawns = [0, 0.37, 1, 0.62, 0.15, 0.85];
          for (const [k, t] of times.entries()) {
            const buf = new Uint32Array(W * H), r = bg.makeRenderer(sc, W, H);
            r.setDawn(dawns[k], true);
            r.draw(buf, t);
            const js = new Uint8Array(buf.buffer);
            gl.draw(sc, W, H, t, dawns[k]);
            const gp = gl.read();
            let diff = 0;
            for (let i = 0; i < W * H * 4; i += 4) {
              if (Math.abs(js[i] - gp[i]) > 2 || Math.abs(js[i + 1] - gp[i + 1]) > 2 || Math.abs(js[i + 2] - gp[i + 2]) > 2) diff++;
            }
            worst = Math.max(worst, diff / (W * H)); total += diff / (W * H);
          }
          out.push({ name, size: `${W}x${H}`, worst: worst * 100, avg: (total / times.length) * 100 });
        }
      }
      return out;
    });
    expect(res, 'WebGL is available in the test browser').not.toBeNull();
    // 32-bit GPU maths and 64-bit JS maths can land a moving edge a pixel apart, now and then: a handful of pixels in a frame.
    const bad = res!.filter((r) => r.worst > 0.25 || r.avg > 0.06);
    expect(bad, JSON.stringify(bad)).toEqual([]);
    expect(res!.length).toBeGreaterThan(60);
  });

  it('the street stands behind the rounds and the market, and changes with the hour and the Night', async () => {
    const page = await playPage({ init: 'Math.random = () => 0.5;' });
    await page.evaluate(() => { (window as unknown as { __dttm: { S: { ui: { fx: string } } } }).__dttm.S.ui.fx = 'off'; }); // still frames
    const at = async (night: number, hour: number) => {
      await page.evaluate(([n, h]) => {
        const d = (window as unknown as { __dttm: { S: { run: { night: number; hour: number } }; render: () => void } }).__dttm;
        Object.assign(d.S.run, { night: n, hour: h }); d.render();
      }, [night, hour]);
      await page.waitForTimeout(350);
      return page.$eval('.street canvas', (c) => (c as HTMLCanvasElement).toDataURL());
    };
    const seen = new Set<string>();
    for (let n = 1; n <= 8; n++) for (let h = 0; h < 3; h++) seen.add(await at(n, h));
    expect(seen.size).toBe(24);
    expect(await page.$eval('canvas.loom-bg', (c) => getComputedStyle(c).display)).toBe('none');
    expect(await backdropColours(page)).toBeGreaterThan(60);
    const market = await marketPage(srv);
    await market.waitForFunction(() => getComputedStyle(document.querySelector('.street')!).display === 'block'); // (it wakes on its own timer, a moment after the market opens)
    expect(await market.$eval('.street', (c) => getComputedStyle(c).display)).toBe('block');
    expect(await backdropColours(market)).toBeGreaterThan(60);
  });

  it("the paintings are drawn on the GPU, and let go of it behind the street and the market", async () => {
    const page = await playPage({ init: GPU });
    await page.waitForTimeout(400);
    expect(await renderers(page, 'loom-bg')).toEqual(['gpu']);
    expect(await page.$eval('canvas.loom-bg', (c) => [(c as HTMLCanvasElement).width, (c as HTMLCanvasElement).height])).toEqual([1, 1]);
    expect(await settingsLine(page)).toMatch(/^Drawn on the graphics card \(.+\)\.$/);
    await meet(page, 'sleeper');
    await page.waitForFunction(() => document.querySelector<HTMLCanvasElement>('canvas.loom-bg')!.width === 1280);
    expect(await page.$eval('.street', (c) => getComputedStyle(c).display)).toBe('none');
  });

  it('the backdrop keeps moving while a Tally plays: the street, a painting and a plain scene', async () => {
    /** Counts the frames each backdrop draws while the score plays. */
    const COUNT = `{
      window.__frames = 0;
      const count = (proto, fn, mine) => {
        const orig = proto[fn];
        proto[fn] = function (...a) {
          if (document.documentElement.classList.contains('tallying') && mine(this.canvas)) window.__frames++;
          return orig.apply(this, a);
        };
      };
      const loom = (c) => c.classList?.contains('loom-bg');
      count(CanvasRenderingContext2D.prototype, 'putImageData', loom);
      count(WebGLRenderingContext.prototype, 'drawArrays', loom);
      count(CanvasRenderingContext2D.prototype, 'drawImage', (c) => !!c.closest?.('.street'));
    }`;
    for (const [scene, init] of [['', COUNT], ['sleeper', GPU + COUNT], ['sleeper', COUNT + NO_WEBGL]]) {
      const page = await playPage({ init });
      // Eight tiles: a full Loom would Tally by itself.
      for (let k = 0; k < 8; k++) { await page.click('[data-act="hand"]'); await page.click('[data-act="cell"]:not(.filled)'); }
      // The top row always scores: a dealt hand that weaves nothing ends its Tally in about 1.5 s, before the look below.
      await page.evaluate(() => {
        const r = (window as any).__dttm.S.run;
        for (let i = 0; i < 3; i++) r.grid[i] = { ...r.grid[i], suit: 'moon', rank: 9, spirit: undefined };
      });
      if (scene) await meet(page, scene); // (no entrance: the round has begun)
      if (init.startsWith(GPU)) await page.waitForFunction(() => document.documentElement.classList.contains('painted'));
      await page.waitForTimeout(500);
      await page.click('[data-act="tally"]');
      await page.waitForFunction(() => document.documentElement.classList.contains('tallying'));
      await page.waitForTimeout(1500);
      const [playing, frames] = await page.evaluate(() => [document.documentElement.classList.contains('tallying'), (window as unknown as { __frames: number }).__frames]);
      expect(playing).toBe(true);
      expect(frames, `${scene || 'street'} frames`).toBeGreaterThan(5);
      await page.context().close();
    }
  });

  it('without WebGL, or with only a software one, the plain scenes are drawn in JS', async () => {
    const page = await playPage({ init: NO_WEBGL });
    await meet(page, 'sleeper');
    expect(await renderers(page, 'loom-bg')).toEqual(['js']);
    expect(await settingsLine(page)).toBe('Drawn on the processor (no WebGL, or only a slow one).');
    expect(await backdropColours(page)).toBeGreaterThan(4);
    const soft = await playPage();
    const renderer = await soft.evaluate(() => {
      const g = document.createElement('canvas').getContext('webgl')!;
      const d = g.getExtension('WEBGL_debug_renderer_info');
      return String(g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER));
    });
    await meet(soft, 'sleeper');
    // Run headed on a real GPU, this would (rightly) draw on the GPU instead.
    const software = /swiftshader|llvmpipe|software/i.test(renderer);
    expect(await renderers(soft, 'loom-bg')).toEqual([software ? 'js' : 'gpu']);
    if (software) expect(await settingsLine(soft)).toBe('Drawn on the processor (software WebGL).');
    expect(await backdropColours(soft)).toBeGreaterThan(4);
  });

  it('after a win, Settings offers the backdrops, and Shuffle brings an owned painting to an ordinary round', async () => {
    const page = await playPage({ init: GPU });
    const open = (wins: number) => page.evaluate((w) => {
      const d = (window as unknown as { __dttm: { S: { profile: { wins: number; seen: { bosses: string[] } }; ui: { modal: string | null; settingsTab: string } }; render: () => void } }).__dttm;
      d.S.profile.wins = w; d.S.profile.seen.bosses = ['fog', 'juggler', 'spider'];
      d.S.ui.modal = 'settings'; d.S.ui.settingsTab = 'display'; d.render();
    }, wins);
    await open(0);
    expect(await page.$('[data-key="backdrop"]')).toBeNull();
    await open(1);
    await page.click('[data-key="backdrop"][data-val="shuffle"]');
    const scene = await page.$eval('.screen.play', (e) => (e as HTMLElement).dataset.scene);
    expect(['fog', 'juggler', 'spider']).toContain(scene);
    await page.waitForFunction(() => document.documentElement.classList.contains('painted'));
    await page.click('[data-key="backdrop"][data-val="weather"]');
    expect(await page.$eval('.screen.play', (e) => (e as HTMLElement).dataset.scene)).toBe('');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('.street')!).display === 'block');
  });

  it('on screen, the GPU backdrop is the same picture as the JS one, hard pixel edges and all', async () => {
    const gpu = await stillBackdrop(await playPage({ init: GPU }));
    const js = await stillBackdrop(await playPage({ init: NO_WEBGL }));
    const page = await playPage();
    const share = await page.evaluate(async ([a, b]) => {
      const pixels = async (b64: string) => {
        const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const x = c.getContext('2d')!; x.drawImage(img, 0, 0);
        return x.getImageData(0, 0, c.width, c.height).data;
      };
      const [p, q] = [await pixels(a), await pixels(b)];
      let diff = 0;
      for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) > 2 || Math.abs(p[i + 1] - q[i + 1]) > 2 || Math.abs(p[i + 2] - q[i + 2]) > 2) diff++;
      return diff / (p.length / 4);
    }, [gpu, js] as const);
    expect(share).toBeLessThan(0.003);
  });

  it('if the GPU is lost mid-game, the backdrop carries on in JS', async () => {
    const page = await playPage({ init: GPU });
    await meet(page, 'sleeper');
    await page.waitForFunction(() => document.documentElement.classList.contains('painted'));
    await page.evaluate(() => {
      const c = document.querySelector<HTMLCanvasElement>('canvas.loom-bg')!;
      c.getContext('webgl')!.getExtension('WEBGL_lose_context')!.loseContext();
    });
    await page.waitForFunction(() => document.querySelector<HTMLCanvasElement>('canvas.loom-bg')?.dataset.renderer === 'js');
    await page.waitForTimeout(400);
    expect(await renderers(page, 'loom-bg')).toEqual(['js']); // swapped for a plain canvas, not added beside it
    // Settings says so, with the reason.
    expect(await settingsLine(page)).toMatch(/^Drawn on the processor \(context lost\)\.$/);
    expect(await backdropColours(page)).toBeGreaterThan(4);
    // Losing the GPU must not throw, log an error or flicker. Speed records don't count here: this test forces WebGL in
    // software (which the game itself turns down for being slow), and on a slow machine, like CI's, compiling the
    // shaders that way blocks the start-up for a moment, before the GPU is lost.
    const faults = await page.evaluate(() => (JSON.parse(localStorage.getItem('dttm_diag_v1') ?? '[]') as { kind: string; msg: string }[])
      .filter((r) => !['longtask', 'stall', 'slow-frames'].includes(r.kind)));
    expect(faults).toEqual([]);
  });
});
