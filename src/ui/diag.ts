// Automatic diagnostics: records errors, crashes, stutters and flickers as they happen, with enough context
// (what screen, which run, the last things the player did) for the developer, or Claude Code, to reproduce and fix them.
//
//   - Collected here (this file has no game imports, so it is cheap to test and can't itself depend on a broken module).
//   - Always kept on the device in a small ring (localStorage), and sent to the developer's private store when one
//     exists (the hosted playtest page's database, see playtest.ts: players can write, only the owner can read).
//   - Never contains names, e-mail or anything typed by the player: only versions, screen names, run ids and timings.
//
// What it notices:
//   error / rejection   uncaught exceptions and unhandled promise rejections (with stack)
//   console              console.error calls
//   resource             a picture, sound or font that failed to load
//   stall                one frame took far too long (the game froze for a moment)
//   freeze               no frame has been drawn for seconds while the game's own code still runs: the picture is stuck
//   slow-frames          a stretch of play running well under 30 fps (stutter)
//   longtask             the main thread was blocked for a long time
//   flicker              the layout visibly jumped (layout-shift), or the screen was rebuilt in a storm
//   unclean-exit         the previous session ended without saying goodbye (probable crash or kill). The desktop app
//                        quits without the page hearing of it, so there the app itself notes a clean quit (lastCleanExit)
//   update-failed        the desktop app could not check for, download or install an update (updater.ts)
//
// Docs for reading the records: docs/diagnostics.md.

export type DiagKind = 'error' | 'rejection' | 'console' | 'resource' | 'stall' | 'freeze' | 'slow-frames' | 'longtask' | 'flicker' | 'render-storm' | 'unclean-exit' | 'update-failed';

export interface DiagRecord {
  kind: DiagKind;
  /** Short human-readable summary. */
  msg: string;
  /** Stack trace, where there is one. */
  stack?: string;
  /** Kind-specific numbers and names (durations, fps, element selectors, ...). */
  detail?: Record<string, unknown>;
  /** Same problem, same fingerprint: lets the reader group repeats. */
  fp: string;
  /** How many times this fingerprint has happened this session when the record was written. */
  n: number;
  /** Milliseconds since the session began. */
  t: number;
  /** Wall-clock time. */
  at: number;
  session: string;
  version: string;
  /** Where the player was: screen, window, run state, settings that change rendering. */
  ctx: Record<string, unknown>;
  /** The last things that happened before this (newest last). */
  crumbs: string[];
  env: Record<string, unknown>;
  /** Set when the record was too big to send whole and was shrunk to fit (see fitRecord). */
  clipped?: boolean;
}

export interface DiagOptions {
  version: string;
  /** Current game state, in plain data. Called whenever a record is made, so keep it cheap and never let it throw. */
  context: () => Record<string, unknown>;
  /** Where records go besides the local ring. May be called before the store exists: it should say whether it took the record. */
  send?: (rec: DiagRecord) => boolean | Promise<boolean>;
  /**
   * When the app last quit cleanly (ms since 1970), for a shell that closes without the page hearing of it: the
   * desktop app quits (Cmd-Q, closing the window, the in-game Quit) without the page's `pagehide`, so every quit
   * would look like a crash. A session that ended before that time is not reported.
   */
  lastCleanExit?: () => Promise<number | null | undefined>;
  /** Tests inject a clock / storage; the game uses the real ones. */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}

// ---------------------------------------------------------------- pure helpers (unit-tested)

const clip = (s: unknown, n: number): string => { const t = String(s ?? ''); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

/** Strip the bits that differ between two occurrences of the same problem (numbers, hashes, urls, query strings). */
export function fingerprint(kind: string, msg: string, stack = ''): string {
  const norm = (s: string) => s.replace(/https?:\/\/[^\s)]+/g, 'URL').replace(/data:[^\s)'"]+/g, 'DATA').replace(/[0-9a-f]{8,}/gi, 'H').replace(/\d+/g, 'N');
  const top = stack.split('\n').slice(0, 3).map((l) => norm(l.trim())).join('|');
  const s = `${kind}|${norm(msg)}|${top}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return `${kind}-${(h >>> 0).toString(36)}`;
}

/**
 * The biggest record, as JSON bytes, that gets sent. The desktop store refuses a record over 24,000 bytes (a check on
 * the `diagnostics` table), and a refused record is dropped, not retried; jsonb takes a little more room than the text.
 * Real records are under 2 KB.
 */
export const RECORD_MAX_BYTES = 16_000;

const jsonBytes = (x: unknown): number => new TextEncoder().encode(JSON.stringify(x) ?? '').length;
/** The value as is if its JSON is short enough, else that JSON clipped to `n` characters. */
const squeeze = (x: Record<string, unknown>, n: number): Record<string, unknown> => {
  const j = JSON.stringify(x) ?? '';
  return j.length > n ? { clipped: clip(j, n) } : x;
};

/**
 * Shrinks a record too big to send, so that it arrives rather than being refused and lost: the newest crumbs only,
 * then the detail, context and environment clipped, and as a last resort only what identifies the problem.
 */
export function fitRecord(rec: DiagRecord, max = RECORD_MAX_BYTES): DiagRecord {
  if (jsonBytes(rec) <= max) return rec;
  const app = rec.env?.app;
  const r: DiagRecord = {
    ...rec, clipped: true, crumbs: rec.crumbs.slice(-10),
    ...(rec.detail ? { detail: squeeze(rec.detail, 3000) } : {}),
    ctx: squeeze(rec.ctx, 3000), env: { ...squeeze(rec.env, 1500), app },
  };
  if (jsonBytes(r) <= max) return r;
  const { kind, msg, stack, fp, n, t, at, session, version } = rec;
  return { kind, msg, ...(stack ? { stack } : {}), fp, n, t, at, session, version, ctx: {}, crumbs: [], env: { app }, clipped: true };
}

/** Keeps the last `max` entries. */
export class Ring<T> {
  private items: T[] = [];
  constructor(private max: number) {}
  push(x: T): void { this.items.push(x); if (this.items.length > this.max) this.items.splice(0, this.items.length - this.max); }
  all(): T[] { return this.items.slice(); }
  set(xs: T[]): void { this.items = xs.slice(-this.max); }
}

/**
 * Decides which occurrences get written: the 1st, 2nd, 10th, 100th ... of each fingerprint (so a loop that throws
 * sixty times a second costs a handful of writes, but the count still shows how bad it was), within a session cap
 * and a short-term burst cap.
 */
export class Limiter {
  private counts = new Map<string, number>();
  private total = 0;
  private recent: number[] = [];
  constructor(private cap = 60, private burst = 8, private burstMs = 10_000) {}
  /** Returns the occurrence number if this one should be written, else 0. */
  admit(fp: string, now: number): number {
    const n = (this.counts.get(fp) ?? 0) + 1;
    this.counts.set(fp, n);
    if (!(n <= 2 || n === 10 || n === 100 || n === 1000)) return 0;
    if (this.total >= this.cap) return 0;
    this.recent = this.recent.filter((t) => now - t < this.burstMs);
    if (this.recent.length >= this.burst) return 0;
    this.recent.push(now);
    this.total++;
    return n;
  }
}

/** Watches frame times. Feed it each frame's duration; it says when something is worth reporting. */
export class FrameWatch {
  private win: number[] = [];
  private lastSlow = -Infinity;
  constructor(private stallMs = 400, private windowFrames = 90) {}
  /** `dt` is the time since the previous frame; `now` a monotonic clock. */
  frame(dt: number, now: number): { kind: 'stall'; ms: number } | { kind: 'slow-frames'; fps: number; worst: number; slowShare: number } | null {
    if (dt >= this.stallMs) { this.win = []; return { kind: 'stall', ms: Math.round(dt) }; }
    this.win.push(dt);
    if (this.win.length < this.windowFrames) return null;
    const w = this.win; this.win = [];
    const total = w.reduce((a, b) => a + b, 0);
    const slow = w.filter((d) => d > 50).length;
    const fps = Math.round((w.length / total) * 1000);
    // Stutter: a lot of frames over 50ms, or the average well under 30fps. At most one report a minute.
    if ((slow / w.length >= 0.2 || fps < 30) && now - this.lastSlow > 60_000) {
      this.lastSlow = now;
      return { kind: 'slow-frames', fps, worst: Math.round(Math.max(...w)), slowShare: Math.round((slow / w.length) * 100) / 100 };
    }
    return null;
  }
}

/**
 * Notices a picture that has stopped. A stall is only seen once the next frame comes; if none ever does (the web view's
 * display has hung, as reported on a Steam Deck), nothing is. So a timer, which does not need the display, asks this.
 * When the timer itself was late, the whole game was held up (blocked, or the device slept): that is not a stuck picture,
 * and the wait starts again.
 */
export class FreezeWatch {
  private lastTick = -1;
  private since = -1; // no frame seen from here on
  private told = false;
  constructor(private afterMs = 5000, private lateMs = 3000) {}
  /** A frame was drawn. Returns how long the picture was stuck, if that had been reported, else 0. */
  frame(now: number): number {
    const was = this.told ? Math.round(now - this.since) : 0;
    this.since = now; this.told = false;
    return was;
  }
  /** Ask from a timer, about once a second. Returns how long the picture has been stuck, once per freeze, else 0. */
  tick(now: number, visible: boolean): number {
    const late = this.lastTick < 0 || now - this.lastTick > this.lateMs;
    this.lastTick = now;
    if (!visible) { this.since = -1; this.told = false; return 0; } // no frames are drawn in the background
    if (this.told) return 0;
    if (late || this.since < 0) { this.since = now; return 0; }
    if (now - this.since < this.afterMs) return 0;
    this.told = true;
    return Math.round(now - this.since);
  }
  /** How long the picture has been stuck so far, once that has been reported; else 0. */
  stuckMs(now: number): number { return this.told ? Math.round(now - this.since) : 0; }
}

/** Counts events per sliding window (used for "the screen was rebuilt 40 times in a second"). */
export class RateWatch {
  private times: number[] = [];
  constructor(private limit: number, private windowMs: number, private quietMs = 5000) {}
  private lastHit = -Infinity;
  /** True when this event pushes the rate over the limit (then stays quiet for a while). */
  hit(now: number): boolean {
    this.times.push(now);
    while (this.times.length && now - this.times[0] > this.windowMs) this.times.shift();
    if (this.times.length > this.limit && now - this.lastHit > this.quietMs) { this.lastHit = now; return true; }
    return false;
  }
  get count(): number { return this.times.length; }
}

/** Describe an element briefly: tag#id.class (no text, which could be anything). */
export function describeEl(el: unknown): string {
  const e = el as { tagName?: string; id?: string; className?: unknown } | null;
  if (!e?.tagName) return '?';
  const cls = typeof e.className === 'string' ? e.className.trim().split(/\s+/).slice(0, 3).join('.') : '';
  return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${cls ? '.' + cls : ''}`;
}

// ---------------------------------------------------------------- the collector

const KEY_RING = 'dttm_diag_v1';
const KEY_SESSION = 'dttm_diag_session_v1';
const RING_MAX = 100;

let opts: DiagOptions | null = null;
let store: DiagOptions['storage'] = null;
let started = 0;
let session = '';
let envInfo: Record<string, unknown> = {};
const crumbs = new Ring<string>(30);
const ring = new Ring<DiagRecord>(RING_MAX);
let limiter = new Limiter();
const pending: DiagRecord[] = [];   // not yet accepted by the remote store
let renderRate = new RateWatch(30, 1000);
let lastFps = 0;
let reentry = false;
let visible = true;
let lastHeartbeat = 0;
let closingUntil = 0; // see markClosing
let freeze = new FreezeWatch();
/** What the player pressed while the picture was stuck: says whether their input still reached the game. */
let stuckInput = { keys: 0, taps: 0, pad: 0 };

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/** Note something that happened (a click, a screen change). Kept in memory; attached to the next record. */
export function crumb(text: string): void {
  crumbs.push(`${Math.round((now() - started) / 100) / 10}s ${clip(text, 80)}`);
}

/** Called after every full redraw of the screen. A burst of them is a flicker. */
export function noteRender(): void {
  if (!opts) return;
  if (renderRate.hit(now())) record('render-storm', `${renderRate.count} redraws in one second`, { detail: { redraws: renderRate.count } });
}

/** Make a record (or ignore it, if it is a repeat that has already been written enough). */
export function record(kind: DiagKind, msg: string, extra: { stack?: string; detail?: Record<string, unknown> } = {}): void {
  if (!opts || reentry) return;
  reentry = true;
  try {
    const stack = extra.stack ? clip(extra.stack, 1800) : undefined;
    const fp = fingerprint(kind, msg, stack);
    const n = limiter.admit(fp, now());
    if (!n) return;
    let ctx: Record<string, unknown> = {};
    try { ctx = opts.context(); } catch { ctx = { contextFailed: true }; }
    const rec = fitRecord({
      kind, msg: clip(msg, 300), ...(stack ? { stack } : {}), ...(extra.detail ? { detail: extra.detail } : {}),
      fp, n, t: Math.round(now() - started), at: Date.now(), session, version: opts.version,
      ctx, crumbs: crumbs.all(), env: { ...envInfo, fps: lastFps || undefined, mem: memoryMb() },
    });
    ring.push(rec);
    persistRing();
    deliver(rec);
  } finally {
    reentry = false;
  }
}

function memoryMb(): number | undefined {
  const m = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
  return m ? Math.round(m.usedJSHeapSize / 1048576) : undefined;
}

function deliver(rec: DiagRecord): void {
  if (!opts?.send) return;
  pending.push(rec);
  void flush();
}

let flushing = false;
async function flush(): Promise<void> {
  if (flushing || !opts?.send) return;
  flushing = true;
  try {
    while (pending.length) {
      let ok = false;
      try { ok = await opts.send(pending[0]); } catch { ok = false; }
      if (!ok) break;   // the store isn't there (yet): keep the rest and try again on the next flush
      pending.shift();
    }
    if (pending.length > 50) pending.splice(0, pending.length - 50);
  } finally {
    flushing = false;
  }
}

/** Retry sending anything that was waiting (call when the remote store becomes available). */
export function flushDiag(): void { void flush(); }

/** What is kept on this device: newest last. */
export function localDiag(): DiagRecord[] { return ring.all(); }

/** The records as one text block (for the developer's "copy" button). */
export function diagReport(): string {
  return JSON.stringify({ exportedAt: new Date().toISOString(), version: opts?.version, records: ring.all() }, null, 1);
}

export function clearDiag(): void {
  ring.set([]);
  try { store?.removeItem(KEY_RING); } catch { /* ignore */ }
}

function persistRing(): void {
  try { store?.setItem(KEY_RING, JSON.stringify(ring.all())); } catch { /* storage full or blocked: memory still has them */ }
}

// ---------------------------------------------------------------- install

/** Start recording. Safe to call once, as early as possible; does nothing without a window. */
export function initDiag(o: DiagOptions): void {
  if (opts || typeof window === 'undefined') return;
  opts = o;
  store = o.storage === undefined ? safeStorage() : o.storage;
  started = now();
  session = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  envInfo = {
    ua: clip(navigator.userAgent, 200),
    vp: `${innerWidth}x${innerHeight}`, dpr: devicePixelRatio, screen: `${screen.width}x${screen.height}`,
    cores: navigator.hardwareConcurrency, ram: (navigator as unknown as { deviceMemory?: number }).deviceMemory,
    app: '__TAURI_INTERNALS__' in window ? 'desktop' : 'web',
  };
  try { const old = store?.getItem(KEY_RING); if (old) ring.set(JSON.parse(old)); } catch { /* corrupt ring: start fresh */ }

  checkPreviousSession();
  watchErrors();
  watchFrames();
  watchFreeze();
  watchBrowserEntries();
  watchLifecycle();
}

function safeStorage(): DiagOptions['storage'] {
  try { return window.localStorage; } catch { return null; }
}

// ---- errors

function watchErrors(): void {
  window.addEventListener('error', (e) => {
    const t = e.target as HTMLElement | null;
    // A failed picture / sound / stylesheet: errors on elements don't bubble, but do reach a capturing listener.
    if (t && t !== (window as unknown as HTMLElement) && t.tagName) {
      const src = (t as HTMLImageElement).currentSrc || (t as HTMLImageElement).src || (t as HTMLLinkElement).href || '';
      record('resource', `failed to load ${t.tagName.toLowerCase()}`, { detail: { src: clip(src.startsWith('data:') ? 'data:…' : src, 160) } });
      return;
    }
    const err = e.error as Error | undefined;
    record('error', err?.message || e.message || 'Unknown error', { stack: err?.stack, detail: { file: clip(e.filename, 120), line: e.lineno, col: e.colno } });
  }, true);
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as Error | string | undefined;
    record('rejection', typeof r === 'string' ? r : r?.message || 'Unhandled promise rejection', { stack: typeof r === 'object' ? r?.stack : undefined });
  });
  const orig = console.error.bind(console);
  console.error = (...args: unknown[]) => {
    orig(...args);
    try {
      const first = args.find((a) => a instanceof Error) as Error | undefined;
      record('console', clip(args.map((a) => (a instanceof Error ? a.message : typeof a === 'string' ? a : safeJson(a))).join(' '), 300), { stack: first?.stack });
    } catch { /* never let logging break the game */ }
  };
}

function safeJson(x: unknown): string { try { return JSON.stringify(x) ?? String(x); } catch { return String(x); } }

// ---- frames

function watchFrames(): void {
  const watch = new FrameWatch();
  let last = 0;
  let fpsFrames = 0, fpsStart = 0;
  const loop = (t: number) => {
    const stuck = freeze.frame(now());
    if (stuck) {
      record('freeze', 'the picture came back', { detail: { ms: stuck, input: { ...stuckInput } } });
      last = 0; // already told: not a stall as well
    }
    if (visible && last) {
      const hit = watch.frame(t - last, t);
      if (hit) {
        if (hit.kind === 'stall') record('stall', `a frame took ${hit.ms} ms`, { detail: { ms: hit.ms } });
        else record('slow-frames', `running at ${hit.fps} fps`, { detail: { fps: hit.fps, worstFrameMs: hit.worst, slowShare: hit.slowShare } });
      }
    }
    last = visible ? t : 0;
    fpsFrames++;
    if (t - fpsStart >= 2000) { lastFps = Math.round((fpsFrames * 1000) / (t - fpsStart)); fpsFrames = 0; fpsStart = t; }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; last = 0; fpsFrames = 0; fpsStart = 0; });
}

/** The picture stuck while the game's own code runs on: seen from a timer, as no frame comes to see it from. */
function watchFreeze(): void {
  let padDown = false;
  // Noted in the session mark at once: the player is likely to close the game next.
  const pressed = (what: keyof typeof stuckInput) => { if (freeze.stuckMs(now())) { stuckInput[what]++; writeMark(false); } };
  const padPressed = () => { try { return [...(navigator.getGamepads?.() ?? [])].some((p) => p?.buttons.some((b) => b.pressed)); } catch { return false; } };
  setInterval(() => {
    const t = now(), ms = freeze.tick(t, !document.hidden);
    if (ms) {
      stuckInput = { keys: 0, taps: 0, pad: 0 };
      record('freeze', 'no new picture, though the game is still running', { detail: { ms, focused: document.hasFocus() } });
      writeMark(false);
    }
    const down = freeze.stuckMs(t) > 0 && padPressed();
    if (down && !padDown) pressed('pad');
    padDown = down;
  }, 1000);
  window.addEventListener('keydown', () => pressed('keys'), true);
  window.addEventListener('pointerdown', () => pressed('taps'), true);
}

// ---- long tasks and layout shifts

function watchBrowserEntries(): void {
  if (typeof PerformanceObserver === 'undefined') return;
  const observe = (type: string, cb: (list: PerformanceEntryList) => void) => {
    try { new PerformanceObserver((l) => cb(l.getEntries())).observe({ type, buffered: false }); } catch { /* not supported here */ }
  };
  observe('longtask', (es) => {
    for (const e of es) if (e.duration >= 250 && visible) record('longtask', `main thread blocked for ${Math.round(e.duration)} ms`, { detail: { ms: Math.round(e.duration) } });
  });
  // Layout shifts: add up the ones that were not caused by a click or key within a second.
  let sum = 0, windowStart = 0;
  let nodes: string[] = [];
  observe('layout-shift', (es) => {
    for (const e of es as unknown as { value: number; hadRecentInput: boolean; startTime: number; sources?: { node?: Node }[] }[]) {
      if (e.hadRecentInput) continue;
      if (e.startTime - windowStart > 1000) { sum = 0; nodes = []; windowStart = e.startTime; }
      sum += e.value;
      for (const s of e.sources ?? []) if (s.node && nodes.length < 5) nodes.push(describeEl(s.node));
      if (sum >= 0.1) {
        record('flicker', `layout jumped (shift ${sum.toFixed(2)})`, { detail: { shift: Math.round(sum * 1000) / 1000, nodes: [...new Set(nodes)] } });
        sum = 0; nodes = [];
      }
    }
  });
}

// ---- session lifecycle: did the last run end cleanly?

interface SessionMark { id: string; at: number; hb: number; version: string; clean: boolean; hidden: boolean; ctx: Record<string, unknown>; crumbs: string[]; stuck?: { ms: number; input: typeof stuckInput } }

function checkPreviousSession(): void {
  try {
    const raw = store?.getItem(KEY_SESSION);
    if (raw) {
      const prev = JSON.parse(raw) as SessionMark;
      if (!prev.clean) {
        // If the page was in the background when it vanished, that's most likely the system reclaiming it (phones do this), not a crash.
        const report = () => record('unclean-exit', prev.stuck ? 'previous session ended with its picture stuck' : prev.hidden ? 'previous session vanished while in the background' : 'previous session ended without closing', {
          detail: { prevSession: prev.id, prevVersion: prev.version, lastBeatAgoS: Math.round((Date.now() - prev.hb) / 1000), ranS: Math.round((prev.hb - prev.at) / 1000), wasHidden: prev.hidden, prevCtx: prev.ctx, prevCrumbs: prev.crumbs.slice(-12), ...(prev.stuck ? { stuck: prev.stuck } : {}) },
        });
        // The app quit cleanly after that session's last heartbeat: it was closed, not lost. (Closed because its picture was
        // stuck is still worth telling.)
        const asked = opts?.lastCleanExit?.();
        if (asked) asked.then((t) => { if (prev.stuck || !(typeof t === 'number' && t >= prev.hb)) report(); }, report);
        else report();
      }
    }
  } catch { /* unreadable mark: ignore */ }
  writeMark(false);
}

function writeMark(clean: boolean): void {
  if (!opts) return;
  try {
    let ctx: Record<string, unknown> = {};
    try { ctx = opts.context(); } catch { /* ignore */ }
    const stuck = freeze.stuckMs(now());
    const m: SessionMark = { id: session, at: Date.now() - Math.round(now() - started), hb: Date.now(), version: opts.version, clean: clean || Date.now() < closingUntil, hidden: !visible, ctx, crumbs: crumbs.all().slice(-15), ...(stuck ? { stuck: { ms: stuck, input: stuckInput } } : {}) };
    store?.setItem(KEY_SESSION, JSON.stringify(m));
    lastHeartbeat = Date.now();
  } catch { /* ignore */ }
}

/**
 * The game is about to close itself (an update restarting it, or the Windows installer closing it), so the session
 * counts as ended cleanly if it stops in the next 30 s. If it is still running after that, the heartbeat takes it back.
 */
export function markClosing(): void {
  closingUntil = Date.now() + 30_000;
  writeMark(true);
}

function watchLifecycle(): void {
  setInterval(() => { if (Date.now() - lastHeartbeat >= 4500) writeMark(false); if (pending.length) flushDiag(); }, 5000);
  window.addEventListener('online', flushDiag);
  // Leaving on purpose (closing the window, navigating away) is a clean exit. A page that goes to the background
  // is not: on a phone it may never come back, so only `pagehide` after a real unload counts.
  window.addEventListener('pagehide', (e) => { if (!(e as PageTransitionEvent).persisted) writeMark(true); });
  document.addEventListener('visibilitychange', () => { writeMark(false); if (!document.hidden) flushDiag(); });
}

// ---------------------------------------------------------------- test hooks

/** Forget everything (tests only). */
export function _resetDiagForTests(): void {
  opts = null; store = null; ring.set([]); crumbs.set([]); pending.length = 0; renderRate = new RateWatch(30, 1000); closingUntil = 0; limiter = new Limiter(); freeze = new FreezeWatch();
}
