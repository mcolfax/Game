import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function setup(saved: string | null, phone: boolean) {
  const m = new Map<string, string>();
  if (saved !== null) m.set('dttm.settings', saved);
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) });
  vi.stubGlobal('matchMedia', () => ({ matches: phone }));
  vi.stubGlobal('screen', { width: phone ? 390 : 1280, height: phone ? 844 : 800 });
}

async function load() {
  vi.resetModules();
  return (await import('../src/ui/store')).S.ui.portrait;
}

describe('upright play default', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());
  it('a phone with no saved setting starts upright', async () => {
    setup(null, true);
    expect(await load()).toBe(true);
  });
  it('a saved portrait:false on a phone is respected', async () => {
    setup(JSON.stringify({ portrait: false }), true);
    expect(await load()).toBe(false);
  });
  it('a saved portrait:true is respected', async () => {
    setup(JSON.stringify({ portrait: true }), true);
    expect(await load()).toBe(true);
  });
  it('a desktop with no saved setting stays off', async () => {
    setup(null, false);
    expect(await load()).toBe(false);
  });
});
