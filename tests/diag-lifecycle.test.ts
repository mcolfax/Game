// The session lifecycle in src/ui/diag.ts: a session that ended without saying goodbye is reported on the next launch,
// unless the desktop app noted a clean quit after it (lastCleanExit), or the game was closing itself for an update.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initDiag, localDiag, markClosing, _resetDiagForTests, type DiagOptions } from '../src/ui/diag';

const KEY_SESSION = 'dttm_diag_session_v1';

function memoryStorage(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}

/** The mark a session leaves behind; `hb` is its last heartbeat. */
const mark = (hb: number, clean = false) => JSON.stringify({ id: 'prev', at: hb - 60_000, hb, version: 'v0', clean, hidden: false, ctx: { screen: 'menu' }, crumbs: [] });

const flush = () => new Promise((r) => setTimeout(r, 0));

function start(storage: ReturnType<typeof memoryStorage>, extra: Partial<DiagOptions> = {}) {
  initDiag({ version: 'v1', context: () => ({ screen: 'menu' }), storage, ...extra });
}

beforeEach(() => {
  _resetDiagForTests();
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
  vi.setSystemTime(1_765_000_000_000);
  // Just enough of a browser for the collector to start.
  vi.stubGlobal('window', { addEventListener() {} });
  vi.stubGlobal('document', { addEventListener() {}, hidden: false });
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('innerWidth', 1280);
  vi.stubGlobal('innerHeight', 800);
  vi.stubGlobal('devicePixelRatio', 1);
  vi.stubGlobal('screen', { width: 1280, height: 800 });
});
afterEach(() => {
  _resetDiagForTests();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const kinds = () => localDiag().map((r) => r.kind);

describe('unclean exits', () => {
  it('are reported on the next launch (the web build, which hears every close)', () => {
    start(memoryStorage({ [KEY_SESSION]: mark(Date.now() - 120_000) }));
    expect(kinds()).toEqual(['unclean-exit']);
  });

  it('are not reported when the previous session closed cleanly', () => {
    start(memoryStorage({ [KEY_SESSION]: mark(Date.now() - 120_000, true) }));
    expect(kinds()).toEqual([]);
  });

  it('are not reported when the desktop app quit cleanly after the last heartbeat', async () => {
    const hb = Date.now() - 120_000;
    start(memoryStorage({ [KEY_SESSION]: mark(hb) }), { lastCleanExit: async () => hb + 800 });
    await flush();
    expect(kinds()).toEqual([]);
  });

  it('are reported when the last clean quit was before that session (it crashed or was killed)', async () => {
    const hb = Date.now() - 120_000;
    start(memoryStorage({ [KEY_SESSION]: mark(hb) }), { lastCleanExit: async () => hb - 3_600_000 });
    await flush();
    expect(kinds()).toEqual(['unclean-exit']);
  });

  it('are reported when the app has never noted a clean quit, or cannot say', async () => {
    const hb = Date.now() - 120_000;
    start(memoryStorage({ [KEY_SESSION]: mark(hb) }), { lastCleanExit: async () => null });
    await flush();
    expect(kinds()).toEqual(['unclean-exit']);
    _resetDiagForTests();
    start(memoryStorage({ [KEY_SESSION]: mark(hb) }), { lastCleanExit: () => Promise.reject(new Error('no such command')) });
    await flush();
    expect(kinds()).toEqual(['unclean-exit']);
  });
});

describe('closing for an update', () => {
  it('counts as a clean end for 30 seconds, then the heartbeat takes it back', () => {
    const storage = memoryStorage();
    start(storage);
    const clean = () => JSON.parse(storage.getItem(KEY_SESSION)!).clean as boolean;
    expect(clean()).toBe(false);
    markClosing();
    expect(clean()).toBe(true);
    vi.advanceTimersByTime(20_000); // the heartbeat keeps writing, still clean
    expect(clean()).toBe(true);
    vi.advanceTimersByTime(15_000); // still running 35 s later: the restart didn't happen
    expect(clean()).toBe(false);
  });
});
