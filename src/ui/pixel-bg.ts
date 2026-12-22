// One full-window pixel backdrop canvas (the Loom scene, the market swirl). It draws on the GPU (loom-gl.ts) where WebGL
// works, and otherwise in plain JS on a 2D canvas (loom-scenes.ts), the same picture either way. If the GPU path fails at
// any point (no WebGL, a driver that refuses a shader, a lost context), the canvas is swapped for a plain one and the JS
// renderer carries on from the next frame.
import { dawnEase, makeRenderer, type LoomRenderer, type Scene } from './loom-scenes';
import { makeGlBackground, type GlBackground, type LoomRect } from './loom-gl';
import { crumb } from './diag';

export interface PixelBg {
  /** The canvas on the page. It can be replaced (once, by a plain one), so read it each time rather than keeping it. */
  readonly el: HTMLCanvasElement;
  /** Draw `scene` at time `time` (s) at W×H pixels, scaled up to fill the window with hard pixel edges. */
  draw(scene: Scene, W: number, H: number, time: number): void;
  /** Get a Collector's painting ready (see loom-gl.ts): 'no' when there is none, or no GPU to draw it. */
  prepare(id: string): 'ready' | 'wait' | 'no';
  /** Draw a painting that is ready. False if the GPU failed: draw the plain scene from now on. */
  paint(id: string, W: number, H: number, time: number, loom: LoomRect): boolean;
  /** How near dawn the round is, 0..1: the sky creeps there over the next frames drawn, or jumps there with `snap`. */
  setDawn(k: number, snap?: boolean): void;
  /** While the backdrop is hidden: let go of the GPU canvas's full-window buffers (the next draw sizes it again). */
  sleep(): void;
}

/** What draws each backdrop and why, by its class name: shown in Settings > Display and sent with diagnostics, so a
 *  device can be checked without developer tools (the desktop app has none). */
export interface BackdropState { renderer: 'gpu' | 'js'; gpu?: string; why?: string }
const states = new Map<string, BackdropState>();

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** A graphics card's name as people know it, from what the browser reports: "AMD Custom GPU 0405" for
 *  "AMD Custom GPU 0405 (radeonsi, vangogh, LLVM …)", "NVIDIA GeForce RTX 3070" for "ANGLE (NVIDIA, NVIDIA GeForce
 *  RTX 3070 (0x00002484) Direct3D11 vs_5_0 ps_5_0, D3D11)", "Apple M1 Pro" for "ANGLE (Apple, ANGLE Metal Renderer:
 *  Apple M1 Pro, Unspecified Version)". */
export function gpuName(raw = ''): string {
  let t = raw.trim();
  const angle = /^ANGLE \((.*)\)$/.exec(t); // ANGLE (vendor, device, driver)
  if (angle) t = angle[1].split(', ')[1] ?? angle[1];
  t = t.replace(/^ANGLE \w+ Renderer: /, '');
  const api = /^(?:Vulkan|OpenGL(?: ES)?) [\d.]+ \((.*)\)$/.exec(t); // "Vulkan 1.3.246 (AMD Radeon RX 6800 (RADV NAVI21) (0x73BF))"
  if (api) t = api[1];
  for (let i = 0; i < 3; i++) t = t.replace(/\s*\([^()]*\)/g, ''); // ids and driver details, nested ones too
  t = t.replace(/\s+(Direct3D\d*|D3D\d*|OpenGL|Vulkan|Metal)\b.*$/i, '').trim();
  return clip(t || raw.trim() || 'unnamed', 40);
}

/** One line for Settings > Display: the round's backdrop, and the market's where it differs. Kept to one short line. */
export function backdropStatus(): string {
  const say = (s: BackdropState) => (s.renderer === 'gpu' ? `graphics card (${gpuName(s.gpu)})` : `processor (${clip(s.why || 'no WebGL', 40)})`);
  const loom = states.get('loom-bg'), market = states.get('market-swirl');
  if (!loom && !market) return 'Not started yet.';
  const main = `Drawn on the ${say((loom ?? market)!)}`;
  return loom && market && market.renderer !== loom.renderer ? `${main}; the market's on the ${say(market)}.` : `${main}.`;
}

/** The same in full, for diagnostics records: per backdrop, 'gpu: <card>' or 'js: <why> [<card>]'. */
export function backdropDiag(): Record<string, string> {
  const out: Record<string, string> = {};
  states.forEach((s, k) => { out[k] = s.renderer === 'gpu' ? `gpu: ${s.gpu ?? ''}` : `js: ${s.why ?? ''}${s.gpu ? ` [${s.gpu}]` : ''}`; });
  return out;
}

/** The GPU canvas matches the window's device pixels (so its own nearest-neighbour upscale is the one you see), up to this. */
const MAX_SIDE = 2560;
/** Browser tests run on a software GPU, which the game otherwise leaves alone (see loom-gl.ts): they set this to use it. */
const SOFTWARE_GL_OK = (globalThis as { __dttmSoftwareGl?: boolean }).__dttmSoftwareGl === true;

/** `makeJs` builds the JS renderer, when that is the one in use (the market swirl brings its own, see loom-scenes.ts). */
export function createPixelBg(className: string, makeJs: (scene: Scene, W: number, H: number) => LoomRenderer = makeRenderer): PixelBg {
  const make = () => {
    const c = document.createElement('canvas');
    c.className = className;
    c.setAttribute('aria-hidden', 'true');
    return c;
  };
  let el = make();
  document.body.prepend(el);

  let gl: GlBackground | null = null, refused = '';
  let refusedGpu: string | undefined;
  try { gl = makeGlBackground(el, { allowSoftware: SOFTWARE_GL_OK, refused: (why, gpu) => { refused = why; refusedGpu = gpu; } }); } catch (e) { gl = null; refused = e instanceof Error ? e.message : String(e); }
  el.dataset.renderer = gl ? 'gpu' : 'js';
  states.set(className, gl ? { renderer: 'gpu', gpu: gl.gpu } : { renderer: 'js', why: refused, gpu: refusedGpu });

  // The plain-JS renderer, set up on first use.
  let ctx: CanvasRenderingContext2D | null = null;
  let img: ImageData | null = null, buf: Uint32Array | null = null;
  let cpu: { scene: Scene; W: number; H: number; r: LoomRenderer; dawn: number } | null = null;
  const dawn = dawnEase(); // stepped once per frame drawn, whichever renderer draws it
  const useJs = (why: string) => {
    if (gl || !ctx) {
      // A canvas that has had a WebGL context can't give a 2D one: put a fresh canvas in its place, keeping its styling.
      const fresh = make();
      fresh.style.cssText = el.style.cssText;
      fresh.dataset.renderer = 'js';
      if (el.isConnected) el.replaceWith(fresh); else document.body.prepend(fresh);
      el = fresh;
      if (why) crumb(`${className}: drawing in JS (${why})`);
    }
    if (why) states.set(className, { renderer: 'js', why, gpu: gl?.gpu });
    gl = null;
    ctx = el.getContext('2d');
  };
  if (!gl) useJs('');
  const fitCanvas = () => {
    const k = Math.min(window.devicePixelRatio || 1, MAX_SIDE / Math.max(1, innerWidth, innerHeight));
    const bw = Math.max(1, Math.round(innerWidth * k)), bh = Math.max(1, Math.round(innerHeight * k));
    if (el.width !== bw || el.height !== bh) { el.width = bw; el.height = bh; }
  };

  return {
    get el() { return el; },
    draw(scene, W, H, time) {
      const d = dawn.step();
      if (gl) {
        try {
          fitCanvas();
          gl.draw(scene, W, H, time, d);
          return;
        } catch (e) {
          useJs(e instanceof Error ? e.message : String(e));
        }
      }
      if (!ctx) return;
      if (el.width !== W || el.height !== H || !img) {
        el.width = W; el.height = H;
        img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer);
      }
      if (!cpu || cpu.scene !== scene || cpu.W !== W || cpu.H !== H) cpu = { scene, W, H, r: makeJs(scene, W, H), dawn: 0 };
      if (cpu.dawn !== d) { cpu.dawn = d; cpu.r.setDawn(d, true); }
      cpu.r.draw(buf!, time);
      ctx.putImageData(img, 0, 0);
    },
    prepare(id) { return gl ? gl.prepare(id) : 'no'; },
    paint(id, W, H, time, loom) {
      if (!gl) return false;
      try {
        fitCanvas();
        gl.paint(id, W, H, time, loom, dawn.step());
        return true;
      } catch (e) {
        useJs(e instanceof Error ? e.message : String(e));
        return false;
      }
    },
    setDawn(k, snap) { dawn.set(k, snap); },
    sleep() {
      if (gl && (el.width > 1 || el.height > 1)) { el.width = 1; el.height = 1; }
    },
  };
}
