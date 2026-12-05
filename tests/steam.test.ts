import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { defaultProfile, type Profile } from '../src/game/profile';
import { mergeProfiles, sameProfile } from '../src/game/profile-merge';
import { ACHIEVEMENTS } from '../src/game/achievements';

const prof = (patch: Partial<Profile> = {}): Profile => ({ ...defaultProfile(), ...patch });

describe('mergeProfiles (a PC and a Steam Deck that each played)', () => {
  it('keeps everything either copy earned, and never goes backwards', () => {
    const pc = prof({ runs: 10, wins: 2, bestTally: 900, furthestNight: 5, maxDebtWon: 2, maxDebt: 3, achievements: ['ACH_WIN'], unlocks: ['satchel:tide'], onboarded: true, satchelWins: { plain: 2, tide: 1 } });
    const deck = prof({ runs: 7, wins: 3, bestTally: 400, furthestNight: 8, maxDebtWon: 1, maxDebt: 2, achievements: ['ACH_NIGHT_5'], unlocks: ['spirit:kirin'], satchelWins: { plain: 1, moon: 4 } });
    const m = mergeProfiles(pc, deck);
    expect(m).toMatchObject({ runs: 10, wins: 3, bestTally: 900, furthestNight: 8, maxDebtWon: 2, maxDebt: 3, onboarded: true });
    expect(m.achievements.sort()).toEqual(['ACH_NIGHT_5', 'ACH_WIN']);
    expect(m.unlocks.sort()).toEqual(['satchel:tide', 'spirit:kirin']);
    expect(m.satchelWins).toEqual({ plain: 2, tide: 1, moon: 4 });
  });

  it('is symmetric, idempotent and leaves its inputs alone', () => {
    const a = prof({ runs: 3, achievements: ['ACH_WIN'], seen: { ...defaultProfile().seen, spirits: ['kirin'] } });
    const b = prof({ runs: 5, achievements: ['ACH_DEBT_3'], seen: { ...defaultProfile().seen, spirits: ['tanuki'], trinkets: ['t1'] } });
    const snapshot = JSON.stringify([a, b]);
    expect(sameProfile(mergeProfiles(a, b), mergeProfiles(b, a))).toBe(true);
    expect(sameProfile(mergeProfiles(mergeProfiles(a, b), b), mergeProfiles(a, b))).toBe(true);
    expect(JSON.stringify([a, b])).toBe(snapshot);
    expect(mergeProfiles(a, b).seen.spirits.sort()).toEqual(['kirin', 'tanuki']);
  });

  it('keeps the better result for each Daily Moon day, and every attempt count', () => {
    const lost = { won: false, night: 2, hour: 1, paid: 50, bestTally: 10, attempts: 4 };
    const won = { won: true, night: 8, hour: 3, paid: 999, bestTally: 99, attempts: 1 };
    const m = mergeProfiles(prof({ daily: { '2026-01-01': lost, '2026-01-02': lost } }), prof({ daily: { '2026-01-01': won } }));
    expect(m.daily['2026-01-01']).toEqual({ ...won, attempts: 4 });
    expect(m.daily['2026-01-02']).toEqual(lost);
  });

  it('merges run history without duplicates, newest first, capped at 25', () => {
    const run = (date: number) => ({ date, seed: `s${date}`, satchelId: 'plain', debt: 1, won: false, night: 1, hour: 1, bestTally: 0, endless: false });
    const a = prof({ history: Array.from({ length: 20 }, (_, i) => run(i * 2)) });
    const b = prof({ history: Array.from({ length: 20 }, (_, i) => run(i * 3)) });
    const m = mergeProfiles(a, b);
    expect(m.history).toHaveLength(25);
    expect(m.history.map((r) => r.date)).toEqual([...m.history.map((r) => r.date)].sort((x, y) => y - x));
    expect(new Set(m.history.map((r) => `${r.date}|${r.seed}`)).size).toBe(25);
  });

  it('copes with a cloud profile from an older game (missing fields)', () => {
    const old = { version: 1, runs: 4 } as unknown as Profile;
    const m = mergeProfiles(prof({ achievements: ['ACH_WIN'] }), old);
    expect(m.runs).toBe(4);
    expect(m.achievements).toEqual(['ACH_WIN']);
    expect(m.maxDebt).toBe(1);
  });
});

describe('Steam achievement ids', () => {
  it('are all plain names Steam and the Rust side accept', () => {
    for (const a of ACHIEVEMENTS) expect(a.id).toMatch(/^ACH_[A-Z0-9_]+$/);
  });
});

// The page's side of the Steam bridge, against a fake desktop app.
describe('the Steam bridge', () => {
  type Handler = (args: Record<string, unknown>) => unknown;
  let calls: { cmd: string; args: Record<string, unknown> }[];
  let backend: Record<string, Handler>;

  async function load(opts: { steamBuild?: boolean } = {}) {
    vi.resetModules();
    vi.stubEnv('VITE_STEAM', opts.steamBuild === false ? '' : '1');
    vi.doMock('../src/ui/native', () => ({ inApp: true }));
    vi.doMock('@tauri-apps/api/core', () => ({
      invoke: async (cmd: string, args: Record<string, unknown> = {}) => {
        calls.push({ cmd, args });
        const h = backend[cmd];
        if (!h) throw new Error(`no handler for ${cmd}`);
        return h(args);
      },
    }));
    const steam = await import('../src/ui/steam');
    const profile = await import('../src/game/profile');
    return { steam, profile };
  }
  const named = (cmd: string) => calls.filter((c) => c.cmd === cmd);
  const cloudFile = (p: Profile) => JSON.stringify({ v: 1, savedAt: 1, profile: p });

  beforeEach(() => {
    calls = [];
    backend = { steam_status: () => ({ available: true, cloud: true }), steam_unlock: () => 1, steam_cloud_read: () => null, steam_cloud_write: () => undefined };
    vi.useFakeTimers();
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.doUnmock('../src/ui/native'); vi.doUnmock('@tauri-apps/api/core'); });

  it('does nothing at all outside the Steam build', async () => {
    const { steam } = await load({ steamBuild: false });
    await steam.initSteam(prof());
    await steam.steamUnlock(['ACH_WIN']);
    expect(calls).toEqual([]);
    expect(steam.isSteamBuild).toBe(false);
  });

  it('does nothing more when Steam is not running', async () => {
    backend.steam_status = () => ({ available: false, cloud: false });
    const { steam } = await load();
    await steam.initSteam(prof({ achievements: ['ACH_WIN'] }));
    await steam.steamUnlock(['ACH_WIN']);
    expect(calls.map((c) => c.cmd)).toEqual(['steam_status']);
  });

  it('merges the cloud save into the live profile and sends earned achievements to Steam', async () => {
    const cloud = prof({ runs: 9, achievements: ['ACH_NIGHT_2'] });
    backend.steam_cloud_read = () => cloudFile(cloud);
    const { steam } = await load();
    const mine = prof({ runs: 2, achievements: ['ACH_WIN'] });
    const same = mine;
    await steam.initSteam(mine);
    expect(mine).toBe(same); // merged in place
    expect(mine.runs).toBe(9);
    expect(mine.achievements.sort()).toEqual(['ACH_NIGHT_2', 'ACH_WIN']);
    expect((named('steam_unlock')[0].args.ids as string[]).sort()).toEqual(['ACH_NIGHT_2', 'ACH_WIN']);
    // The merge gave the cloud something new (ACH_WIN), so it is uploaded right away.
    expect(named('steam_cloud_write')).toHaveLength(1);
    const sent = JSON.parse(named('steam_cloud_write')[0].args.text as string);
    expect(sent.profile.achievements.sort()).toEqual(['ACH_NIGHT_2', 'ACH_WIN']);
  });

  it('does not upload when the cloud already matches', async () => {
    const same = prof({ runs: 3, achievements: ['ACH_WIN'] });
    backend.steam_cloud_read = () => cloudFile(same);
    const { steam } = await load();
    await steam.initSteam(prof({ runs: 3, achievements: ['ACH_WIN'] }));
    expect(named('steam_cloud_write')).toHaveLength(0);
  });

  it('uploads a first save when the cloud is empty', async () => {
    const { steam } = await load();
    await steam.initSteam(prof({ runs: 1 }));
    expect(named('steam_cloud_write')).toHaveLength(1);
  });

  it('ignores a cloud file it cannot read, and still carries on', async () => {
    backend.steam_cloud_read = () => '{not json';
    const { steam } = await load();
    const mine = prof({ runs: 5 });
    await steam.initSteam(mine);
    expect(mine.runs).toBe(5);
    expect(named('steam_cloud_write')).toHaveLength(1); // replaced with the good local copy
  });

  it('mirrors later saves to the cloud once they settle (one upload for a burst)', async () => {
    const { steam, profile } = await load();
    const mine = prof();
    await steam.initSteam(mine);
    calls.length = 0;
    mine.runs = 1; profile.saveProfile(mine);
    mine.runs = 2; profile.saveProfile(mine);
    mine.runs = 3; profile.saveProfile(mine);
    expect(named('steam_cloud_write')).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(9000);
    expect(named('steam_cloud_write')).toHaveLength(1);
    expect(JSON.parse(named('steam_cloud_write')[0].args.text as string).profile.runs).toBe(3);
  });

  it('flushes a pending upload when the game closes', async () => {
    const { steam, profile } = await load();
    const mine = prof();
    await steam.initSteam(mine);
    calls.length = 0;
    mine.runs = 4; profile.saveProfile(mine);
    steam.flushSteam();
    await vi.advanceTimersByTimeAsync(0);
    expect(named('steam_cloud_write')).toHaveLength(1);
  });

  it('does not overwrite the cloud with local saves before the cloud copy was merged in', async () => {
    let release!: (v: string | null) => void;
    backend.steam_cloud_read = () => new Promise((r) => { release = r as (v: string | null) => void; });
    const { steam, profile } = await load();
    const mine = prof();
    const init = steam.initSteam(mine);
    await vi.advanceTimersByTimeAsync(0);
    mine.runs = 1; profile.saveProfile(mine); // a save while the cloud read is still out
    await vi.advanceTimersByTimeAsync(20000);
    expect(named('steam_cloud_write')).toHaveLength(0);
    release(null);
    await init;
  });

  it('sends each achievement once, and retries after a failure', async () => {
    const { steam } = await load();
    await steam.initSteam(prof());
    calls.length = 0;
    await steam.steamUnlock(['ACH_WIN']);
    await steam.steamUnlock(['ACH_WIN']);
    expect(named('steam_unlock')).toHaveLength(1);
    backend.steam_unlock = () => { throw new Error('steam busy'); };
    await steam.steamUnlock(['ACH_DEBT_3']);
    backend.steam_unlock = () => 1;
    await steam.steamUnlock(['ACH_DEBT_3']);
    expect(named('steam_unlock').map((c) => c.args.ids)).toEqual([['ACH_WIN'], ['ACH_DEBT_3'], ['ACH_DEBT_3']]);
  });

  it('skips the cloud entirely when the player has Steam Cloud turned off', async () => {
    backend.steam_status = () => ({ available: true, cloud: false });
    const { steam, profile } = await load();
    const mine = prof({ achievements: ['ACH_WIN'] });
    await steam.initSteam(mine);
    profile.saveProfile(mine);
    await vi.advanceTimersByTimeAsync(20000);
    expect(calls.map((c) => c.cmd).sort()).toEqual(['steam_status', 'steam_unlock']);
  });
});

