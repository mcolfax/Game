// The pixel backdrops (Loom scenes and the market swirl) drawn on the GPU. Same pictures as the plain-JS renderer in
// loom-scenes.ts, which stays as the fallback: there, every pixel's field is worked out on the main thread (~64,000 pixels,
// several sines each, 12 times a second), which on a handheld took longer than a whole display frame. Here a fragment
// shader does it, and the main thread only works out the particles.
//
// The picture is drawn at the same low resolution as before (W×H, into a texture), then scaled up to the canvas with
// nearest-neighbour sampling inside GL, so the pixels stay hard-edged on every browser engine (some ignore CSS
// `image-rendering: pixelated` on a WebGL canvas). Each field below mirrors its JS twin in loom-scenes.ts line for line;
// tests/e2e/backgrounds.e2e.ts checks that the two agree.
import { CRATERS, DAWN_BANDS, dawnPalette, drawParticles, lightStep, penaltyGap, skylineAt, type FieldKind, type Scene } from './loom-scenes';
import { COLLECTOR_PAINTINGS, PAINT_KIT, PAINT_MAIN, SPRITED } from './collector-paintings';
import { artUrl } from './art';

/** Where the Loom's panel is, in a painting's units (the picture's own pixels / 240): centre x, centre below the top edge,
 *  half width, half height. */
export type LoomRect = readonly [number, number, number, number];

/** Draws scenes onto one canvas. Throws if the GPU path fails at any point (the caller then falls back to plain JS). */
export interface GlBackground {
  /** Draw `scene` at time `time` (seconds, before the scene's speed) at W×H pixels, scaled up to fill the canvas, with
   *  the sky `dawn` (0..1) of the way to dawn. */
  draw(scene: Scene, W: number, H: number, time: number, dawn?: number): void;
  /** Get a Collector's painting (collector-paintings.ts) ready: 'wait' while its shader compiles and its portrait loads
   *  (call again soon), 'no' if there is none or this graphics card refused it. Compiling happens off the main thread
   *  where the browser can (KHR_parallel_shader_compile). */
  prepare(id: string): 'ready' | 'wait' | 'no';
  /** Draw a painting that is ready, `time` seconds in. */
  paint(id: string, W: number, H: number, time: number, loom: LoomRect, dawn?: number): void;
  /** The last frame's pixels at W×H (row 0 at the top, RGBA), for tests. */
  read(): Uint8Array;
  /** The graphics card drawing it, as the browser names it (Settings > Display, and the diagnostics). */
  readonly gpu: string;
}

/** A painting's whole shader: the kit, its scene and the finish, with #rrggbb turned into colours. */
export const paintingSource = (id: string): string => (PAINT_KIT + COLLECTOR_PAINTINGS[id] + PAINT_MAIN)
  .replace(/#([0-9a-f]{6})\b/gi, (_, h: string) => `vec3(${[0, 2, 4].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(4)).join(',')})`);

const PRELUDE = `
precision highp float;
uniform vec2 uSize;
uniform float uT;
uniform sampler2D uPal; // one row per dawn band: the 5 colours, then the 4 shades the lights cycle through (dawnPalette)
uniform float uStep, uLights; // the lights' step this frame (0..3); 0 for a scene without lights
uniform vec4 uO0, uO1, uO2;
uniform vec2 uBlob[6];
uniform sampler2D uTab; // a static lookup table worked out in JS (see tableFor)
uniform sampler2D uGap;
const float PI = 3.141592653589793;
float clamp01(float x) { return clamp(x, 0.0, 1.0); }
float smoothk(float a, float b, float x) { float k = clamp01((x - a) / (b - a)); return k * k * (3.0 - 2.0 * k); }
float fr(float x) { return x - floor(x); }
float at2(float y, float x) { return (x == 0.0 && y == 0.0) ? 0.0 : atan(y, x); }
`;

/** Each field's body: `float field(float u, float v, float r, float th, float t, float x, float y)`. */
const FIELD_GLSL: Record<FieldKind, string> = {
  loom: `
    float warp = 1.4 * sin(u * 2.6 + t * 0.21) + 1.1 * sin(v * 3.4 - t * 0.17 + u * 1.2);
    float thread = sin(v * 15.0 + warp * 1.7 + t * 0.33) * 0.5 + 0.5;
    float cross = sin(u * 8.0 - v * 5.0 + 1.3 * sin(v * 2.0 + t * 0.13) + t * 0.2) * 0.5 + 0.5;
    float s = 0.1 + 0.4 * thread * (0.5 + 0.5 * cross) + 0.03 * sin(u * 1.7 + t * 0.09);
    return (thread > 0.99 && cross > 0.5) ? 0.9 : s;`,
  fog: `
    float a = sin(u * 1.9 + t * 0.18 + 1.5 * sin(v * 3.0 - t * 0.12));
    float b = sin(v * 6.0 + u * 0.8 - t * 0.14);
    float c = sin(u * 5.0 - v * 2.0 + t * 0.3 + 2.0 * a);
    return clamp01(0.3 + 0.2 * a + 0.16 * b + 0.07 * c);`,
  // uO0.x amp
  tide: `
    float amp = uO0.x;
    float w = sin(v * 9.0 + amp * 0.9 * sin(u * 3.2 + t * 0.5) - t * 0.7) * 0.5 + 0.5;
    float swell = sin(v * 2.1 + u * 0.9 - t * 0.3) * 0.5 + 0.5;
    return clamp01(0.1 + 0.4 * w * (0.5 + 0.5 * swell) + (w > 0.9 ? 0.3 * amp : 0.0) + 0.08 * swell);`,
  // uO0 cx, cy, rad, glow; uO1.x dark
  moon: `
    float dx = u - uO0.x, dy = v - uO0.y, d = sqrt(dx * dx + dy * dy);
    float rad = uO0.z, glowK = uO0.w;
    float cloud = 0.5 + 0.5 * sin(u * 3.1 + t * 0.15 + 1.3 * sin(v * 3.6 - t * 0.11));
    float haze = 0.1 + 0.1 * cloud;
    if (uO1.x > 0.5) {
      float q = (d - rad) / 0.055;
      float ring = exp(-(q * q)) * (0.75 + 0.25 * sin(th * 9.0 + t * 0.9));
      float glow = exp(-max(0.0, d - rad) * glowK) * 0.45;
      return d < rad ? 0.02 : clamp01(haze * 0.4 + glow + ring * 0.9);
    }
    if (d < rad) return 0.9 + 0.1 * sin(dx * 26.0 + dy * 19.0 + 3.0 * sin(dy * 40.0));
    float glow = exp(-(d - rad) * glowK);
    return clamp01(haze + glow * 0.62 * (0.8 + 0.2 * sin(t * 0.4)) - cloud * 0.04 * glow);`,
  // uO0 cx, cy, rad (as set), glow; uO1 stage, rays, err, rad (this frame); uO2.x the scene time before the stutter.
  // uT is the stuttered time. uTab: the skyline per pixel (0 sky, 1 dark, 2 lit window); uGap: the Penalty's ring gaps.
  reckon: `
    float stage = uO1.x, err = uO1.z, rad = uO1.w, t0 = uO2.x;
    float dx = u - uO0.x, dy = v - uO0.y;
    float d = sqrt(dx * dx + dy * dy), a = at2(dy, dx);
    float code = floor(texture2D(uTab, vec2((x + 0.5) / uSize.x, (y + 0.5) / uSize.y)).r * 255.0 + 0.5);
    if (code > 0.5) return code > 1.5 ? 0.84 + 0.1 * sin(t * 2.0 + 10.0 + (u + 1.0) * 30.0) : 0.0;
    float haze = 0.08 + 0.07 * (0.5 + 0.5 * sin(u * 2.4 + t * 0.12 + 1.6 * sin(v * 3.0 - t * 0.09)));
    float rs = 0.5 + 0.5 * sin(a * uO1.y + t * (0.16 + 0.1 * err) + 2.0 * sin(d * 3.0 - t * 0.2));
    float rays = rs * rs * rs * exp(-d * 1.7) * 0.3;
    float spiral = abs(stage - 1.0) < 0.5 ? (0.5 + 0.5 * sin(2.0 * a - 4.5 * log(d + 0.12) + t * 0.5)) * 0.2 * exp(-d * 1.2) : 0.0;
    float crack = 0.0;
    if (abs(stage - 2.0) < 0.5) {
      float b = min(199.0, floor(d * 128.0));
      for (int j = 0; j < 6; j++) {
        float fj = float(j);
        float wd = fj * 1.0472 + (0.4 + 0.25 * err) * sin((b / 128.0) * 9.0 + fj * 1.7 + t0 * (0.25 + 0.5 * err));
        float da = a - wd;
        da -= floor(da / 6.2832 + 0.5) * 6.2832;
        if (abs(da) * d < 0.007) crack = max(crack, 0.95 * exp(-max(0.0, d - rad * 0.6) * 1.1) * (0.75 + 0.25 * sin(t * (1.3 + 3.0 * err) + fj)));
      }
    }
    if (d < rad) {
      float crater = 0.0;
      ${CRATERS.map(([cx, cy, cr]) => `if (length(vec2(dx / rad - (${f(cx)}), dy / rad - (${f(cy)}))) < ${f(cr)}) crater = 0.14;`).join('\n      ')}
      float q = d / rad;
      float disc = 0.95 - 0.16 * q * q * q * q - crater;
      return crack > 0.0 ? min(disc, 0.5) : clamp01(disc);
    }
    float ring = 0.0;
    float rings = abs(stage - 1.0) < 0.5 ? 4.0 : 3.0;
    for (int ki = 0; ki < 4; ki++) {
      float k = float(ki);
      if (k >= rings) break;
      float rk; float fade = 1.0;
      if (abs(stage - 1.0) < 0.5) { float f = fr(t * (0.06 + 0.05 * err) + k / rings); rk = rad * (1.15 + f * 1.7); fade = sin(f * PI); }
      else if (abs(stage - 2.0) < 0.5) { float f = fr(-t * (0.04 + 0.06 * err) + k / rings); rk = rad * (1.2 + f * 1.2); fade = 0.6 + 0.4 * sin(f * PI); }
      else rk = rad * (1.26 + 0.3 * k);
      float dist = abs(d - rk);
      if (dist > 0.012) continue;
      float nodes = 6.0 + 3.0 * k, turn = (mod(k, 2.0) > 0.5 ? -1.0 : 1.0) * (0.05 + 0.02 * k);
      float ph = fr(a / 6.2832 * nodes + t * turn * nodes * 0.3 * (1.0 + err));
      float gap = 1.0;
      if (abs(stage - 2.0) < 0.5) gap = texture2D(uGap, vec2((floor(a / 6.2832 * 18.0) + 10.5) / 20.0, (k + 0.5) / 4.0)).r > 0.5 ? 1.0 : 0.0;
      ring = max(ring, gap * fade * (ph < 0.14 ? 0.95 : dist < 0.0065 ? 0.5 : (dist < 0.011 ? 0.25 : 0.0)));
    }
    float glow = exp(-max(0.0, d - uO0.z) * uO0.w) * 0.55 * (0.85 + 0.15 * sin(t * 0.5));
    return clamp01(haze + rays + spiral + glow + ring + crack);`,
  // uO0.xy: each corner's sway this frame
  web: `
    float best = 0.0;
    for (int c = 0; c < 2; c++) {
      float sgn = c == 0 ? 1.0 : -1.0;
      float dx = (u - sgn * 0.98) * sgn, dy = (v + sgn * 0.52) * -sgn;
      float h = sqrt(dx * dx + dy * dy);
      if (h > 1.22) continue;
      float d = h + (c == 0 ? uO0.x : uO0.y);
      float a = at2(dy, dx);
      float spoke = abs(fr((a / (PI / 2.0)) * 6.0 + 0.012 * sin(t * 0.5 + d * 6.0)) - 0.5);
      float ringV = abs(fr(d * 6.5 + 0.03 * sin(a * 6.0 + t * 0.4)) - 0.5);
      float on = ((ringV < 0.045 && d < 1.15) || (spoke < 0.02 && d < 1.2)) ? 1.0 : 0.0;
      best = max(best, on * (0.78 - d * 0.5));
    }
    return clamp01(0.08 + best + 0.03 * sin(u * 3.0 + v * 2.0 + t * 0.2));`,
  // uO0 cos(ang), sin(ang), size, mirror; uO1.x wobble
  lattice: `
    float uu = uO0.w > 0.5 ? abs(u) : u;
    float ca = uO0.x, sa = uO0.y, size = uO0.z;
    float wob = uO1.x * 0.04 * sin(uu * 5.0 + t * 0.4);
    float X = (uu * ca - v * sa) * size + wob * size, Y = (uu * sa + v * ca) * size - t * 0.12 + wob * size;
    float lx = abs(fr(X) - 0.5), ly = abs(fr(Y) - 0.5);
    float line = max(lx, ly) > 0.44 ? 1.0 : 0.0;
    float node = (lx > 0.4 && ly > 0.4) ? 1.0 : 0.0;
    float pulse = 0.5 + 0.5 * sin(v * 3.2 - t * 0.5 + uu * 1.5);
    return clamp01(0.12 + 0.03 * sin(uu * 2.0 + t * 0.2) + line * (0.22 + 0.25 * pulse) + node * 0.25);`,
  // uO0 n, beam. Whether a column is on a bar (and which bar) and whether a row is on a crossbeam never change, and many
  // pixels sit exactly on those edges, where 32-bit and 64-bit maths disagree: uTab holds them as the JS worked them out
  // (row 0: 128 for a bar + the bar's index, per column; row 1: 255 on a crossbeam, per row).
  bars: `
    float tw = max(uSize.x, uSize.y);
    float col = floor(texture2D(uTab, vec2((x + 0.5) / tw, 0.25)).r * 255.0 + 0.5);
    float bar = col >= 128.0 ? 1.0 : 0.0, i = col - bar * 128.0;
    float slide = 0.5 + 0.5 * sin(v * 3.0 - t * 0.5 + i * 1.7);
    float s = 0.1 + bar * (0.2 + 0.4 * slide) + (bar > 0.5 ? 0.0 : 0.05 * slide);
    if (uO0.y > 0.5) s = max(s, texture2D(uTab, vec2((y + 0.5) / tw, 0.75)).r > 0.5 ? 0.5 + 0.3 * slide : 0.0);
    return clamp01(s);`,
  // uO0 arms, tight, hole
  vortex: `
    float s = sin(uO0.x * th + uO0.y * log(r + 0.06) + t * 0.5 + 0.8 * sin(r * 4.0 - t * 0.2)) * 0.5 + 0.5;
    float q = (r - uO0.z) / 0.05;
    return clamp01((s * 0.5 + 0.08) * smoothk(uO0.z * 0.5, uO0.z * 1.6, r) + exp(-(q * q)) * 0.6);`,
  // uO0 n, r, inv; uBlob: where each blob is this frame
  blobs: `
    float f = 0.0, rr = uO0.y * uO0.y;
    for (int i = 0; i < 6; i++) {
      if (float(i) >= uO0.x) break;
      float dx = u - uBlob[i].x, dy = (v - uBlob[i].y) * 1.3;
      f += rr / (dx * dx + dy * dy + 0.004);
    }
    if (uO0.z > 0.5) return clamp01(0.5 - f * 0.4 + 0.12 * sin(u * 2.6 - v * 1.4 + t * 0.2));
    return clamp01(f * 0.34 + 0.04 * sin(u * 3.0 - t * 0.2));`,
  // uO0 square, k
  rings: `
    float d = uO0.x > 0.5 ? max(abs(u), abs(v) * 1.6) : r;
    float w = sin(d * uO0.y - t * 0.9) * 0.5 + 0.5;
    return clamp01(0.08 + 0.5 * w * (1.0 - d * 0.5) + (w > 0.93 ? 0.25 : 0.0));`,
  // uO0: the swirl's drift this frame (a, b, c, k)
  swirl: `
    float warp = 0.9 * sin(4.3 * u + uO0.x) + 0.75 * sin(5.1 * v - uO0.y) + 0.55 * sin(3.3 * (u - v) + uO0.z)
      + 0.4 * sin(8.0 * r - 2.0 * th + uO0.x * 1.3);
    float s = sin(4.0 * th + uO0.w * pow(max(r, 1e-12), 0.8) + warp - t * 0.42) + 0.25 * sin(2.0 * th - 5.0 * r + t * 0.27);
    return s * 0.5 + 0.5;`,
};

/** A number as a GLSL float literal. */
function f(n: number): string { const s = String(n); return /[.e]/.test(s) ? s : `${s}.0`; }

function fragmentSource(kind: FieldKind): string {
  return `${PRELUDE}
float field(float u, float v, float r, float th, float t, float x, float y) {${FIELD_GLSL[kind]}
}
void main() {
  float W = uSize.x, H = uSize.y;
  float x = floor(gl_FragCoord.x), y = H - 1.0 - floor(gl_FragCoord.y); // row 0 at the top, as in the JS renderer
  float u = (x - W * 0.5) / (W * 0.5), v = (y - H * 0.5) / (W * 0.5);
  float r = sqrt(u * u + v * v), th = at2(v, u);
  float l = clamp(floor(field(u, v, r, th, uT, x, y) * 5.0), 0.0, 4.0);
  if (r > 1.05 && l > 0.0) l -= 1.0; // darker corners
  // The dawn band, floor(y / H * ${DAWN_BANDS}) as in JS: the half pixel keeps a rounding error from crossing a band edge.
  float band = min(${f(DAWN_BANDS - 1)}, floor((y * ${f(DAWN_BANDS)} + 0.5) / H));
  // The brightest colour cycles through 4 shades, along diagonal bands (phaseOf: ((x + (y >> 1)) >> 1) & 3).
  float col = l > 3.5 && uLights > 0.5 ? 5.0 + mod(floor((x + floor(y * 0.5)) * 0.5) - uStep + 4.0, 4.0) : l;
  gl_FragColor = vec4(texture2D(uPal, vec2((col + 0.5) / 9.0, (band + 0.5) / ${f(DAWN_BANDS)})).rgb, 1.0);
}`;
}

// A triangle that covers the whole viewport.
const FULLSCREEN_VS = `attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;
// Particles: one dot per whole pixel, blended over the field in drawing order, as the JS renderer does.
const POINT_VS = `attribute vec2 aPix; attribute vec4 aCol; uniform vec2 uSize; varying vec4 vCol;
void main() { gl_Position = vec4((aPix.x + 0.5) / uSize.x * 2.0 - 1.0, 1.0 - (aPix.y + 0.5) / uSize.y * 2.0, 0.0, 1.0); gl_PointSize = 1.0; vCol = aCol; }`;
const POINT_FS = `precision mediump float; varying vec4 vCol; void main() { gl_FragColor = vCol; }`;
// The upscale: nearest-neighbour from the W×H picture to the whole canvas.
const BLIT_FS = `precision highp float; uniform sampler2D uImg; uniform vec2 uOut;
void main() { gl_FragColor = texture2D(uImg, gl_FragCoord.xy / uOut); }`;

/** WebGL done on the CPU (no GPU, or one the browser won't use). The JS renderer is cheaper there: the browser would have
 *  to copy every full-window frame back from the "GPU" to show it. */
const SOFTWARE_GL = /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render/i;

/** Set up the GPU renderer on `cv`, or null when this browser can't (no WebGL, no full-precision shaders) or when its
 *  WebGL runs in software (unless `allowSoftware`, for tests in a headless browser); `refused` then hears why. */
export function makeGlBackground(cv: HTMLCanvasElement, opts: { allowSoftware?: boolean; refused?: (why: string, gpu?: string) => void } = {}): GlBackground | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = cv.getContext('webgl', {
      alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false,
      powerPreference: 'low-power', failIfMajorPerformanceCaveat: !opts.allowSoftware,
    });
  } catch { gl = null; }
  if (!gl) { opts.refused?.('no WebGL, or only a slow one'); return null; }
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
  const drop = (why: string) => { opts.refused?.(why, gpu); gl!.getExtension('WEBGL_lose_context')?.loseContext(); return null; }; // free it now, not at GC
  if (!opts.allowSoftware && SOFTWARE_GL.test(gpu)) return drop('software WebGL');
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!hp || hp.precision < 23) return drop('no full-precision shaders'); // the fields need full 32-bit floats
  const g = gl;

  const shader = (type: number, src: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, src);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(`shader: ${g.getShaderInfoLog(s)}`);
    return s;
  };
  const program = (vs: string, fs: string) => {
    const p = g.createProgram()!;
    g.attachShader(p, shader(g.VERTEX_SHADER, vs));
    g.attachShader(p, shader(g.FRAGMENT_SHADER, fs));
    g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(`program: ${g.getProgramInfoLog(p)}`);
    return p;
  };
  const texture = (w: number, h: number, format: number, data: ArrayBufferView | null) => {
    const t = g.createTexture()!;
    g.bindTexture(g.TEXTURE_2D, t);
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.texImage2D(g.TEXTURE_2D, 0, format, w, h, 0, format, g.UNSIGNED_BYTE, data);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    return t;
  };

  const tri = g.createBuffer()!;
  g.bindBuffer(g.ARRAY_BUFFER, tri);
  g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
  const points = g.createBuffer()!;
  const pointProg = program(POINT_VS, POINT_FS);
  const blitProg = program(FULLSCREEN_VS, BLIT_FS);
  const fields = new Map<FieldKind, WebGLProgram>();
  const fieldProg = (kind: FieldKind) => {
    let p = fields.get(kind);
    if (!p) { p = program(FULLSCREEN_VS, fragmentSource(kind)); fields.set(kind, p); }
    return p;
  };

  // The Penalty's ring gaps: 20 angular slices (-10..9) × 4 rings.
  const gaps = new Uint8Array(20 * 4);
  for (let k = 0; k < 4; k++) for (let i = 0; i < 20; i++) gaps[k * 20 + i] = penaltyGap(i - 10, k) ? 255 : 0;
  const gapTex = texture(20, 4, g.LUMINANCE, gaps);
  // Static lookup tables, worked out once per scene and size in JS with the very same expressions as loom-scenes.ts, for
  // things that never move and where 32-bit GPU maths would put an edge a pixel off: the Reckoning's skyline, the bars.
  let tab: { key: string; tex: WebGLTexture } | null = null;
  const tableFor = (scene: Scene, W: number, H: number): WebGLTexture => {
    const o = scene.opt ?? {};
    const key = scene.field === 'bars' ? `bars|${o.n}|${W}|${H}` : `${scene.field}|${W}|${H}`;
    if (tab && tab.key === key) return tab.tex;
    if (tab) g.deleteTexture(tab.tex);
    const xs = (x: number) => Math.fround((x - W / 2) / (W / 2)), ys = (y: number) => Math.fround((y - H / 2) / (W / 2));
    let tex: WebGLTexture;
    if (scene.field === 'bars') {
      const tw = Math.max(W, H), d = new Uint8Array(tw * 2);
      for (let x = 0; x < W; x++) {
        const X = (xs(x) * 0.5 + 0.5) * o.n, i = Math.floor(X), fx = X - Math.floor(X);
        d[x] = (fx > 0.4 && fx < 0.6 ? 128 : 0) + Math.max(0, Math.min(127, i));
      }
      for (let y = 0; y < H; y++) { const v = ys(y); d[tw + y] = Math.abs(v + 0.3) < 0.035 || Math.abs(v + 0.18) < 0.02 ? 255 : 0; }
      tex = texture(tw, 2, g.LUMINANCE, d);
    } else {
      const codes = new Uint8Array(W * H);
      for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
        const sk = skylineAt(xs(x), ys(y));
        codes[i] = sk < 0 ? 0 : sk >= 10 ? 2 : 1;
      }
      tex = texture(W, H, g.LUMINANCE, codes);
    }
    tab = { key, tex };
    return tex;
  };
  // The low-res picture, drawn into a texture, then scaled up.
  let target: { W: number; H: number; tex: WebGLTexture; fb: WebGLFramebuffer } | null = null;
  const targetFor = (W: number, H: number) => {
    if (target && target.W === W && target.H === H) return target;
    if (target) { g.deleteFramebuffer(target.fb); g.deleteTexture(target.tex); }
    const tex = texture(W, H, g.RGBA, null);
    const fb = g.createFramebuffer()!;
    g.bindFramebuffer(g.FRAMEBUFFER, fb);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0);
    if (g.checkFramebufferStatus(g.FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE) throw new Error('framebuffer incomplete');
    target = { W, H, tex, fb };
    return target;
  };

  // The colours: one row per dawn band (5 colours, then the lights' 4 shades), worked out by the JS renderer's own code.
  const palTex = texture(9, DAWN_BANDS, g.RGBA, null);
  let palOf: { scene: Scene; dawn: number } | null = null;
  const palette = (scene: Scene, dawn: number) => {
    g.bindTexture(g.TEXTURE_2D, palTex);
    if (palOf && palOf.scene === scene && palOf.dawn === dawn) return;
    const { pal, cyc } = dawnPalette(scene, dawn), d = new Uint8Array(9 * DAWN_BANDS * 4);
    for (let b = 0; b < DAWN_BANDS; b++) for (let i = 0; i < 9; i++) {
      const c = i < 5 ? pal[b * 5 + i] : cyc[b * 4 + i - 5], j = (b * 9 + i) * 4;
      d[j] = c & 255; d[j + 1] = (c >>> 8) & 255; d[j + 2] = (c >>> 16) & 255; d[j + 3] = 255;
    }
    g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 9, DAWN_BANDS, 0, g.RGBA, g.UNSIGNED_BYTE, d);
    palOf = { scene, dawn };
  };
  const fullscreen = (p: WebGLProgram) => {
    const loc = g.getAttribLocation(p, 'aPos');
    g.bindBuffer(g.ARRAY_BUFFER, tri);
    g.enableVertexAttribArray(loc);
    g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
    g.drawArrays(g.TRIANGLES, 0, 3);
    g.disableVertexAttribArray(loc);
  };
  let pts = new Float32Array(6 * 256);

  // The scaled-up picture on the canvas, hard-edged.
  const blit = (tex: WebGLTexture) => {
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    g.viewport(0, 0, cv.width, cv.height);
    g.useProgram(blitProg);
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, tex);
    g.uniform1i(g.getUniformLocation(blitProg, 'uImg'), 0);
    g.uniform2f(g.getUniformLocation(blitProg, 'uOut'), cv.width, cv.height);
    fullscreen(blitProg);
    if (g.isContextLost()) throw new Error('context lost');
  };

  // The Collectors' paintings, each compiled the first time it is asked for.
  interface Painting { p: WebGLProgram; state: 'compiling' | 'linked' | 'no'; tex: WebGLTexture | null; loading: boolean; u: Record<string, WebGLUniformLocation | null> }
  const paintings = new Map<string, Painting>();
  const parallel = g.getExtension('KHR_parallel_shader_compile') as { COMPLETION_STATUS_KHR: number } | null;
  const startPainting = (id: string): Painting => {
    const p = g.createProgram()!;
    for (const [type, src] of [[g.VERTEX_SHADER, FULLSCREEN_VS], [g.FRAGMENT_SHADER, paintingSource(id)]] as const) {
      const s = g.createShader(type)!;
      g.shaderSource(s, src); g.compileShader(s); g.attachShader(p, s);
    }
    g.linkProgram(p); // asking how it went would wait for it, so that is left to prepare()
    const it: Painting = { p, state: 'compiling', tex: null, loading: SPRITED.has(id), u: {} };
    if (it.loading) {
      const img = new Image(), url = artUrl('backdrop', id);
      img.onload = () => {
        it.loading = false;
        if (g.isContextLost()) return;
        g.activeTexture(g.TEXTURE0);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true);
        it.tex = texture(1, 1, g.RGBA, null);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, img);
        g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false);
      };
      img.onerror = () => { it.loading = false; it.state = 'no'; };
      if (url) img.src = url; else { it.loading = false; it.state = 'no'; }
    }
    return it;
  };

  return {
    gpu,
    draw(scene, W, H, time, dawn = 0) {
      if (g.isContextLost()) throw new Error('context lost');
      const t = time * (scene.speed ?? 1);
      const o = scene.opt ?? {};
      const tgt = targetFor(W, H);

      // 1. The field, at W×H.
      g.bindFramebuffer(g.FRAMEBUFFER, tgt.fb);
      g.viewport(0, 0, W, H);
      g.disable(g.BLEND);
      const p = fieldProg(scene.field);
      g.useProgram(p);
      const u = (name: string) => g.getUniformLocation(p, name);
      g.uniform2f(u('uSize'), W, H);
      g.activeTexture(g.TEXTURE2); palette(scene, dawn); g.uniform1i(u('uPal'), 2);
      g.activeTexture(g.TEXTURE0);
      g.uniform1f(u('uStep'), lightStep(time) & 3);
      g.uniform1f(u('uLights'), scene.lights === false ? 0 : 1);
      let T = t;
      const o0 = [0, 0, 0, 0], o1 = [0, 0, 0, 0], o2 = [0, 0, 0, 0];
      switch (scene.field) {
        case 'tide': o0[0] = o.amp ?? 1; break;
        case 'moon': o0.splice(0, 4, o.cx, o.cy, o.rad, o.glow); o1[0] = o.dark ? 1 : 0; break;
        case 'reckon': {
          // Later rounds stutter (time lurches) and the moon pulses, worked out once per frame like the JS version does.
          const err = o.err ?? 0;
          T = t + err * (0.6 * Math.sin(t * 2.3) + 0.4 * Math.sin(t * 5.1 + 1));
          const rad = err ? o.rad * (1 + 0.02 * err * Math.sin(t * 3.1)) : o.rad;
          o0.splice(0, 4, o.cx, o.cy, o.rad, o.glow); o1.splice(0, 4, o.stage, o.rays, err, rad); o2[0] = t;
          g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tableFor(scene, W, H)); g.uniform1i(u('uTab'), 0);
          g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, gapTex); g.uniform1i(u('uGap'), 1);
          g.activeTexture(g.TEXTURE0);
          break;
        }
        case 'web': o0[0] = 0.012 * Math.sin(t * 0.6 + 0); o0[1] = 0.012 * Math.sin(t * 0.6 + 1); break;
        case 'lattice': o0.splice(0, 4, Math.cos(o.ang), Math.sin(o.ang), o.size, o.mirror ? 1 : 0); o1[0] = o.wobble ?? 0; break;
        case 'bars':
          o0[0] = o.n; o0[1] = o.beam ? 1 : 0;
          g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tableFor(scene, W, H)); g.uniform1i(u('uTab'), 0);
          break;
        case 'vortex': o0.splice(0, 3, o.arms, o.tight, o.hole); break;
        case 'blobs': {
          o0.splice(0, 3, o.n, o.r, o.inv ? 1 : 0);
          const b = new Float32Array(12);
          for (let i = 0; i < Math.min(6, o.n); i++) { b[i * 2] = Math.sin(t * (0.11 + i * 0.037) + i * 2.1) * 0.85; b[i * 2 + 1] = Math.cos(t * (0.09 + i * 0.043) + i * 1.3) * 0.45; }
          g.uniform2fv(u('uBlob'), b);
          break;
        }
        case 'rings': o0[0] = o.square ? 1 : 0; o0[1] = o.k; break;
        case 'swirl': o0.splice(0, 4, t * 0.31, t * 0.1913, t * 0.0737, 19 + 3 * Math.sin(t * 0.0571)); break;
      }
      g.uniform1f(u('uT'), T);
      g.uniform4fv(u('uO0'), o0);
      g.uniform4fv(u('uO1'), o1);
      g.uniform4fv(u('uO2'), o2);
      fullscreen(p);

      // 2. The particles, from the same code as the JS renderer.
      let n = 0;
      drawParticles(scene, W, H, t, (ix, iy, c, a) => {
        if ((n + 1) * 6 > pts.length) { const bigger = new Float32Array(pts.length * 2); bigger.set(pts); pts = bigger; }
        pts.set([ix, iy, c[0] / 255, c[1] / 255, c[2] / 255, a], n * 6);
        n++;
      }, dawn);
      if (n) {
        g.useProgram(pointProg);
        g.uniform2f(g.getUniformLocation(pointProg, 'uSize'), W, H);
        g.enable(g.BLEND);
        g.blendFunc(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA);
        g.bindBuffer(g.ARRAY_BUFFER, points);
        g.bufferData(g.ARRAY_BUFFER, pts.subarray(0, n * 6), g.DYNAMIC_DRAW);
        const aPix = g.getAttribLocation(pointProg, 'aPix'), aCol = g.getAttribLocation(pointProg, 'aCol');
        g.enableVertexAttribArray(aPix); g.enableVertexAttribArray(aCol);
        g.vertexAttribPointer(aPix, 2, g.FLOAT, false, 24, 0);
        g.vertexAttribPointer(aCol, 4, g.FLOAT, false, 24, 8);
        g.drawArrays(g.POINTS, 0, n);
        g.disableVertexAttribArray(aPix); g.disableVertexAttribArray(aCol);
        g.disable(g.BLEND);
      }

      // 3. Scale it up to the canvas, hard-edged.
      blit(tgt.tex);
    },
    prepare(id) {
      if (!Object.prototype.hasOwnProperty.call(COLLECTOR_PAINTINGS, id) || g.isContextLost()) return 'no';
      let it = paintings.get(id);
      if (!it) { it = startPainting(id); paintings.set(id, it); if (parallel) return 'wait'; }
      if (it.state === 'compiling') {
        if (parallel && !g.getProgramParameter(it.p, parallel.COMPLETION_STATUS_KHR)) return 'wait';
        if (g.getProgramParameter(it.p, g.LINK_STATUS)) {
          it.state = 'linked';
          for (const n of ['S', 't', 'tx', 'uLoom', 'uDawn']) it.u[n] = g.getUniformLocation(it.p, n);
        } else it.state = 'no';
      }
      return it.state === 'no' ? 'no' : it.loading ? 'wait' : 'ready';
    },
    paint(id, W, H, time, loom, dawn = 0) {
      const it = paintings.get(id);
      if (g.isContextLost()) throw new Error('context lost');
      if (!it || it.state !== 'linked') throw new Error(`painting ${id} is not ready`);
      const tgt = targetFor(W, H);
      g.bindFramebuffer(g.FRAMEBUFFER, tgt.fb);
      g.viewport(0, 0, W, H);
      g.disable(g.BLEND);
      g.useProgram(it.p);
      g.uniform2f(it.u.S, W, H);
      g.uniform1f(it.u.t, time);
      g.uniform4f(it.u.uLoom, ...(loom as [number, number, number, number]));
      g.uniform1f(it.u.uDawn, dawn);
      if (it.tex) { g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, it.tex); g.uniform1i(it.u.tx, 0); }
      fullscreen(it.p);
      blit(tgt.tex);
    },
    read() {
      if (!target) return new Uint8Array(0);
      const { W, H, fb } = target;
      const out = new Uint8Array(W * H * 4), row = new Uint8Array(W * H * 4);
      g.bindFramebuffer(g.FRAMEBUFFER, fb);
      g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, row);
      g.bindFramebuffer(g.FRAMEBUFFER, null);
      for (let y = 0; y < H; y++) out.set(row.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); // GL's row 0 is the bottom
      return out;
    },
  };
}
