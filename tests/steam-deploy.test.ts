import { describe, it, expect } from 'vitest';
// @ts-expect-error plain .mjs script, no types
import { buildVdfs, q } from '../scripts/steam-vdf.mjs';
// @ts-expect-error plain .mjs script, no types
import { steamTotp } from '../scripts/steam-totp.mjs';

const depots = [{ id: '1001', dir: '/c/windows' }, { id: '1002', dir: '/c/macos' }, { id: '1003', dir: '/c/linux' }];
const base = { appId: '480', depots, outputDir: '/w/output', desc: 'v1.0.0' };

describe('SteamPipe build scripts', () => {
  it('writes one app script and one depot script per platform', () => {
    const f = buildVdfs({ ...base, branch: 'beta' });
    expect(Object.keys(f).sort()).toEqual(['app_build.vdf', 'depot_build_1001.vdf', 'depot_build_1002.vdf', 'depot_build_1003.vdf']);
    expect(f['app_build.vdf']).toContain('"AppID" "480"');
    expect(f['app_build.vdf']).toContain('"SetLive" "beta"');
    expect(f['app_build.vdf']).toContain('"1002" "depot_build_1002.vdf"');
    expect(f['depot_build_1003.vdf']).toContain('"ContentRoot" "/c/linux"');
    expect(f['depot_build_1003.vdf']).toContain('"DepotID" "1003"');
  });

  it('does not set anything live without a branch', () => {
    expect(buildVdfs(base)['app_build.vdf']).not.toContain('SetLive');
  });

  it('refuses the default branch, bad ids and a shared depot', () => {
    expect(() => buildVdfs({ ...base, branch: 'default' })).toThrow(/default/);
    expect(() => buildVdfs({ ...base, appId: '' })).toThrow(/STEAM_APP_ID/);
    expect(() => buildVdfs({ ...base, appId: '48 0' })).toThrow();
    expect(() => buildVdfs({ ...base, depots: [{ id: 'x', dir: '/a' }] })).toThrow(/number/);
    expect(() => buildVdfs({ ...base, depots: [{ id: '5', dir: '/a' }, { id: '5', dir: '/b' }] })).toThrow(/twice/);
    expect(() => buildVdfs({ ...base, branch: 'be ta"' })).toThrow(/branch/);
  });

  it('quotes safely', () => {
    expect(q('a"b\\c')).toBe('"a\\"b\\\\c"');
    expect(buildVdfs({ ...base, desc: 'say "hi"' })['app_build.vdf']).toContain('"Desc" "say \\"hi\\""');
  });
});

describe('Steam Guard code', () => {
  const secret = Buffer.from('0123456789abcdef0123').toString('base64');
  it('is five characters from Steam\'s alphabet and stable within a 30-second window', () => {
    const t = Date.UTC(2026, 0, 1, 0, 0, 0);
    const c = steamTotp(secret, t);
    expect(c).toMatch(/^[23456789BCDFGHJKMNPQRTVWXY]{5}$/);
    expect(steamTotp(secret, t + 29_000)).toBe(c);
    const later = new Set([30, 60, 90, 120].map((s) => steamTotp(secret, t + s * 1000)));
    expect(later.size).toBeGreaterThan(1);
  });
  it('rejects an empty secret', () => { expect(() => steamTotp('')).toThrow(); });
});
