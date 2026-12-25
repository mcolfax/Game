// Steam: connecting, achievements and the overlay. Without Steam running, the game plays on and unlocks go nowhere.

/** Spacewar (480) has its own achievements, so the game's first one stands in for one of them while testing. */
const TEST_NAMES = { ACH_FIRST_TALLY: 'ACH_WIN_ONE_GAME' };
const RETRY_MS = 2000;
const TRIES = 10; // Steam may still be fetching the player's stats when the game starts

/** @param {{ appId: number, load: () => any, log: (line: string) => void, reset?: boolean }} o */
function connect({ appId, load, log, reset = false }) {
  let lib = null, client = null, name = '', error = '';
  const nameOf = (id) => (appId === 480 ? TEST_NAMES[id] : id);
  try {
    lib = load();
    client = lib.init(appId);
    name = client.localplayer.getName();
    log(`Steam: connected (app ${appId})`);
  } catch (e) {
    client = null;
    error = e instanceof Error ? e.message : String(e);
    log(`Steam: not connected: ${error}`);
  }

  const done = new Set();
  function activate(ach, left) {
    let ok = false;
    try { ok = client.achievement.activate(ach); } catch (e) { log(`Steam: ${ach}: ${e}`); }
    if (ok) log(`Steam: unlocked ${ach}`);
    else if (left > 1) setTimeout(() => activate(ach, left - 1), RETRY_MS).unref?.();
    else { done.delete(ach); log(`Steam: could not unlock ${ach}`); }
  }

  // --reset-achievement: take the test achievement away again, so its pop-up can be seen more than once.
  if (client && reset) {
    for (const ach of Object.values(TEST_NAMES)) {
      let ok = false;
      try { ok = client.achievement.clear(ach); } catch { /* logged below */ }
      log(`Steam: ${ok ? 'reset' : 'could not reset'} ${ach}`);
    }
  }

  return {
    status: () => ({ connected: !!client, name, error }),
    /** Unlock these of the game's achievements (src/game/achievements.ts). Safe to repeat. */
    unlock(ids) {
      if (!client) return;
      for (const ach of ids.map(nameOf)) {
        if (!ach || done.has(ach)) continue;
        done.add(ach);
        activate(ach, TRIES);
      }
    },
    enableOverlay() {
      try { lib.electronEnableSteamOverlay(); log('Steam: overlay settings on'); } catch (e) { log(`Steam: overlay: ${e}`); }
    },
  };
}

module.exports = { connect };
