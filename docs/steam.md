# Steam

The Steam version of the game is the same web build in the same Tauri window, built with the `steam` switch on.
That switch adds three things, and nothing else changes:

- **Achievements.** Each of the game's 37 achievements (ids like `ACH_WIN`) is unlocked in Steam as it is earned.
  Ones earned before Steam was connected (an old save, a first Steam launch) are sent on launch.
- **Steam Cloud.** The player profile (unlocks, collection, bests, achievements, Daily Moon results, history)
  is mirrored to Steam Cloud, so a PC and a Steam Deck share progress. See "How saves sync" below.
- **No self-updating.** Steam delivers updates, so the in-game updater is switched off.

A copy started outside Steam relaunches itself through Steam (so ownership and the overlay work). Every other build
(the GitHub installers, the browser) is untouched: it has no Steam code and needs no Steam files.

## How it fits together

| Piece | Where |
|---|---|
| Talks to Steam (Rust, the `steamworks` crate) | `src-tauri/src/steam.rs`, commands in `src-tauri/src/lib.rs` |
| The page's side: achievements, cloud sync | `src/ui/steam.ts`, merge rules in `src/game/profile-merge.ts` |
| Build switches | Cargo feature `steam`, Vite variable `VITE_STEAM=1`, build variable `STEAM_APP_ID` |
| Build and upload (GitHub Actions) | `.github/workflows/steam-release.yml` |
| Helpers for it | `scripts/steam-stage.mjs`, `scripts/steam-vdf.mjs`, `scripts/steam-totp.mjs` |

## One-time setup

### 1. In Steamworks (partner.steamgames.com)

You need a Steamworks account and an app (this gives you the **App ID**).

1. **Depots.** SteamPipe → Depots. Create three depots, one per system, and set each one's operating system
   (Windows, macOS, Linux). Note their ids. Add all three to the app's package.
2. **Achievements.** Stats & Achievements → Achievements. Add one per row of the table that
   `npm run steam:achievements` prints (`-- --csv` for CSV). The **API Name** must match the id exactly;
   Display Name and Description are the game's own words, and the hidden ones are marked. Each needs an icon
   (Steamworks requires them; the game's glyphs are not images, so these have to be drawn). Publish the changes.
3. **Steam Cloud.** Application → Steam Cloud. Turn it on. Set *Byte quota per user* to at least 1 MB and
   *Number of files allowed per user* to at least 1. (The game writes one small file, `profile.json`, with the Steam
   Cloud API, so no Auto-Cloud paths are needed.) Publish.
4. **Launch options.** Installation → General → Launch Options. One per system, install folder as the working dir:

   | OS | Executable |
   |---|---|
   | Windows | `debt-to-the-moon.exe` |
   | macOS | `Debt to the Moon.app` |
   | Linux | `DebtToTheMoon.AppImage` |

   Also tick Steam Deck as the target in Steam Deck compatibility when you get there.
5. **A build account.** People → Manage Users: add a separate account for builds with only *Edit App Metadata* and
   *Publish App Changes To Steam*. Not your own account: its password lives in GitHub. Turn on Steam Guard
   with the **mobile authenticator** for it (steamcmd cannot read an email code) and keep its
   *shared secret* (the base64 string an authenticator exporter such as steamguard-cli or Steam Desktop
   Authenticator gives you).

### 2. In this repo (Settings → Secrets and variables → Actions)

Variables (not secret):

| Name | Value |
|---|---|
| `STEAM_APP_ID` | the app id |
| `STEAM_DEPOT_WINDOWS` | the Windows depot id |
| `STEAM_DEPOT_MACOS` | the macOS depot id |
| `STEAM_DEPOT_LINUX` | the Linux depot id |

Secrets:

| Name | Value |
|---|---|
| `STEAM_USERNAME` | the build account's login name |
| `STEAM_PASSWORD` | its password |
| `STEAM_SHARED_SECRET` | its authenticator shared secret |

## Releasing to Steam

1. Bump the version as usual: `npm run release -- 0.9.30`, commit and push.
2. GitHub → Actions → **Steam release** → Run workflow. Optionally change the branch (default `beta`) and add a
   description.
3. About 20 minutes later the build is on Steam, set live on that branch. Opt in to the beta on a test machine,
   check it (see below), then on Steamworks (Your app → SteamPipe → Builds) set the build live on **default**.
   A script can never set `default` live; that is deliberate.

The workflow stops straight away, naming what is missing, if a variable or secret is not set.
It builds Windows, Linux and Mac in parallel and uploads only if all three succeed.

## Testing on a real Steam

With Steam running and signed in, a build made with no `STEAM_APP_ID` uses Valve's test app 480 ("Spacewar"):
cloud saves work, achievements do not (Steam does not know the ids, so it skips them).

```bash
# Linux / macOS
VITE_STEAM=1 npx tauri build --features steam --no-bundle --config src-tauri/tauri.steam.conf.json
cp "$(node scripts/steam-stage.mjs redist linux)"/libsteam_api.so src-tauri/target/release/   # macOS: redist macos, libsteam_api.dylib
src-tauri/target/release/debt-to-the-moon
```
```powershell
# Windows (PowerShell)
$env:VITE_STEAM = "1"; npx tauri build --features steam --no-bundle --config src-tauri/tauri.steam.conf.json
Copy-Item (Join-Path (node scripts/steam-stage.mjs redist windows) steam_api64.dll) src-tauri\target\release\
src-tauri\target\release\debt-to-the-moon.exe
```

To test achievements for real you need your own app id with the achievements published: build with
`STEAM_APP_ID=<id>` set, and put the app id in a `steam_appid.txt` next to the game when running it outside Steam.
(With an id baked in, a copy not started by Steam relaunches through Steam, which is why the file is needed.)

Check on a real install: there is never an update banner; earning an achievement shows up in Steam (the overlay popup
needs the overlay, see "Known limits"); and progress follows you: install the game on a second computer (or reinstall
and clear its data) and the first launch brings your progress back from Steam Cloud.

## How saves sync

- On launch (waiting at most 3 seconds, so a slow Steam never holds up the game) the cloud copy is **merged** into the
  local one. Nothing is overwritten: a merge keeps everything either copy has (unlocks and achievements are united,
  bests and counters take the larger value, each Daily Moon day keeps the better result, history is combined). Play on
  a PC and a Deck without syncing in between and both sets of progress survive.
- After that, every profile save is uploaded once saving settles (8 seconds), and again when the game closes.
- **Not synced:** the run in progress (so you cannot start a run on the PC and continue it on the Deck) and
  settings. Both would be possible later; the run needs a rule for which copy is newer.
- With Steam Cloud off for the account or the game, the game plays and saves locally as normal.

## Known limits

- **Steam overlay.** The game draws in a system web view, in a separate process, which the Steam overlay cannot
  draw over. Achievements, cloud saves and the in-game Steam Deck behaviour do not depend on it, but expect no overlay
  (and so no overlay achievement popup) on some systems. The game shows its own achievement toast.
- **Linux is an AppImage.** The system's web view is not part of Steam's Linux runtime, so the Linux depot is the same
  AppImage the GitHub release ships, which bundles what it needs. The workflow checks that Steam's library is inside it.
- **Mac builds are ad-hoc signed, not notarized.** Steam installs are not quarantined, so they open without the
  "Open Anyway" step; a download from outside Steam would still need it.
- **Windows:** no code-signing certificate is applied. Steam installs do not show SmartScreen warnings.
