// The Steam test build's own code (electron/): unlocking achievements, and saving a card's picture.
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const require = createRequire(import.meta.url);
const { connect } = require('../electron/steam.cjs');
const { saveImage, safeName } = require('../electron/save-image.cjs');

const fakeSteam = (activate: (a: string) => boolean) => ({
  init: () => ({ localplayer: { getName: () => 'Player' }, achievement: { activate: vi.fn(activate), clear: vi.fn(() => true) } }),
});

describe('Steam achievements', () => {
  afterEach(() => { vi.useRealTimers(); });
  const setup = (activate: (a: string) => boolean, appId = 480, reset = false) => {
    const lib = fakeSteam(activate);
    const client = lib.init();
    return { client, steam: connect({ appId, load: () => ({ init: () => client }), log: () => undefined, reset }) };
  };

  it('plays on without Steam', () => {
    const steam = connect({ appId: 480, load: () => { throw new Error('no Steam'); }, log: () => undefined });
    expect(steam.status()).toEqual({ connected: false, name: '', error: 'no Steam' });
    expect(() => steam.unlock(['ACH_FIRST_TALLY'])).not.toThrow();
  });

  it('stands one of the test app’s achievements in for the first Tally, once, and leaves out the rest', () => {
    const { client, steam } = setup(() => true);
    steam.unlock(['ACH_FIRST_TALLY', 'ACH_CLUTCH']);
    steam.unlock(['ACH_FIRST_TALLY']);
    expect(client.achievement.activate.mock.calls).toEqual([['ACH_WIN_ONE_GAME']]);
  });

  it('uses the game’s own ids on its own app', () => {
    const { client, steam } = setup(() => true, 1234567);
    steam.unlock(['ACH_FIRST_TALLY', 'ACH_CLUTCH']);
    expect(client.achievement.activate.mock.calls).toEqual([['ACH_FIRST_TALLY'], ['ACH_CLUTCH']]);
  });

  it('tries again while Steam is still fetching the player’s stats', () => {
    vi.useFakeTimers();
    let n = 0;
    const { client, steam } = setup(() => ++n >= 3);
    steam.unlock(['ACH_FIRST_TALLY']);
    vi.advanceTimersByTime(60_000);
    expect(client.achievement.activate).toHaveBeenCalledTimes(3);
  });

  it('can take the test achievement away again', () => {
    const { client } = setup(() => true, 480, true);
    expect(client.achievement.clear.mock.calls).toEqual([['ACH_WIN_ONE_GAME']]);
  });
});

describe('Save image in the Steam build', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  const dir = mkdtempSync(join(tmpdir(), 'dttm-save-'));
  afterEach(() => { for (const f of readdirSync(dir)) rmSync(join(dir, f)); });

  it('keeps names plain', () => {
    expect(safeName('../../evil.png')).toBe('evil.png');
    expect(safeName('')).toBe('debt-to-the-moon.png');
  });
  it('goes straight to Downloads on a Steam Deck, never over another picture', async () => {
    const o = { bytes: png, name: 'card.png', downloads: dir, env: { SteamDeck: '1' }, ask: () => { throw new Error('asked'); } };
    expect((await saveImage(o)).file).toBe('card.png');
    expect((await saveImage(o)).file).toBe('card (1).png');
  });
  it('asks elsewhere, and takes no for an answer', async () => {
    expect(await saveImage({ bytes: png, name: 'card', downloads: dir, env: {}, ask: async () => ({ canceled: true }) })).toBeNull();
    expect((await saveImage({ bytes: png, name: 'card', downloads: dir, env: {}, ask: async () => ({ canceled: false, filePath: join(dir, 'mine.png') }) })).file).toBe('mine.png');
  });
  it('writes nothing but a PNG', async () => {
    expect(await saveImage({ bytes: new Uint8Array([1, 2]), name: 'x', downloads: dir, env: {}, ask: async () => ({}) })).toEqual({ error: 'there was no picture to save' });
  });
});
