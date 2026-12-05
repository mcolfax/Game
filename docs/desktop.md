# Desktop app

The game ships as a desktop app through [Tauri](https://tauri.app): the same web build, inside a small native
window that uses the system's web view. The wrapper lives in `src-tauri/`.

GitHub builds the installers in the cloud, so nobody needs Rust or Xcode just to play. Installed copies
update themselves.

## Installing (players)

1. Open https://github.com/mcolfax/debt-to-the-moon-releases/releases/latest
2. Mac: download the `.dmg`, open it and drag **Debt to the Moon** into Applications.
   Windows: download the `-setup.exe` and run it.
3. **First launch on a Mac only:** macOS blocks apps from unregistered developers. Open the app once, close
   the warning, then go to **System Settings → Privacy & Security**, scroll down, click **Open Anyway** and
   confirm. On Windows, SmartScreen may show "Windows protected your PC": click **More info**, then **Run anyway**.

You only do this once. On every launch after that the game checks for a new version and, if there is one,
shows a banner at the top with the download's progress (the Linux AppImage is about 150 MB), then a
**Restart now** button. Choose Later and the new version starts the next time you open the game; close the
game mid-download and the next launch starts it again. A failed update says why, with **Try again**. The
main menu and pause menu also have **Check for updates**. Saves are kept across updates.
(Versions up to 0.9.5 updated silently with no progress shown.)

## Shipping an update

```bash
npm run release -- 0.9.1        # sets the version in every file
git commit -am "Release v0.9.1" && git push
```
A push that changes the version starts the **Desktop release** workflow (GitHub → Actions); a version that
is already released is skipped. Pushing a tag such as `v0.9.1` works too. In about 15 minutes the new Mac,
Windows and Linux builds are on the releases page, and installed games pick them up on their next launch.
The version number must go up each time, or installed copies won't see the release as newer.

The workflow publishes Windows and Linux without waiting for the Mac build, and fills any missing platform entries into `latest.json` before publishing, so the update list always names all three. The live release is **v0.9.29** (2026-12-05), with 16 files; a release counts as live only when it is published, not a draft.

## One-time setup for releases

1. **Create the downloads repo.** On GitHub, create a new **public** repository named
   `debt-to-the-moon-releases`. Tick "Add a README" so it isn't empty. It holds only the installers, never code.
   It has to be public, because installed games read the update list from it without signing in.
2. **Create a token** so the build can publish there: GitHub → Settings → Developer settings →
   Fine-grained tokens → Generate new token. Under Repository access choose "Only select repositories" →
   `debt-to-the-moon-releases`, and under Permissions set **Contents: Read and write**. Copy the token.
3. **Add two secrets** to *this* repo (Settings → Secrets and variables → Actions → New repository secret):
   - `RELEASES_TOKEN`: the token from step 2.
   - `TAURI_SIGNING_PRIVATE_KEY`: the full contents of the update signing key file (`dttm-updater.key`).
     Keep a copy in your password manager too. Every update must be signed with this key: if it is lost,
     installed copies can never update again, and players would have to download the game afresh.

The matching public key is already in `src-tauri/tauri.conf.json`, which is how installed games check that an
update really came from you.

### Optional: no "Open Anyway" step on Mac

To get rid of the first-launch warning, the Mac build has to be signed and notarized with an Apple Developer
account (99 USD a year). With an account, add its certificate and login as secrets (`APPLE_CERTIFICATE`,
`APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`) and
pass them to the tauri-action step in the workflow. Steam builds don't need any of this.

## Building it yourself (developers)

You build on the system you are building for: Windows builds on Windows, Mac builds on a Mac.

### 1. One-time setup

**Everyone**
1. Install **Node.js 20 or newer** (nodejs.org, the LTS installer).
2. Install **Rust** from rustup.rs:
   - Windows: download and run `rustup-init.exe`, accept the defaults.
   - macOS / Linux: `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
3. Clone the repo and install packages:
   ```bash
   git clone https://github.com/mcolfax/Game.git
   cd Game
   npm install
   ```

**Windows, also:**
- Install the **Microsoft C++ Build Tools** (visualstudio.microsoft.com/visual-cpp-build-tools) and tick
  **"Desktop development with C++"** in the installer.
- **WebView2** is already part of Windows 10 and 11. Nothing to do.

**macOS, also:**
- Install the Xcode command-line tools: `xcode-select --install`

**Linux (Debian/Ubuntu), also:**
```bash
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev
```

### 2. Run it

```bash
npm run desktop
```
The first run compiles the Rust side and takes a few minutes. Later runs start in seconds. The window opens
with hot reload: edits to the game show up straight away.

### 3. Build an installer

```bash
npm run desktop:build
```
The installers land in `src-tauri/target/release/bundle/`:

| System | What you get |
|---|---|
| Windows | `msi/…​.msi` and `nsis/…-setup.exe` |
| macOS | `macos/Debt to the Moon.app` and `dmg/….dmg` |
| Linux | `deb/…​.deb`, `rpm/…​.rpm` and `appimage/…​.AppImage` |

### 4. Opening an unsigned build

A build you made on your own computer opens without warnings. A downloaded one warns the first time, as
described in "Installing" above. Local builds don't check for updates unless the signing key was set
when they were built (`TAURI_SIGNING_PRIVATE_KEY`); without it, `npm run desktop:build` stops with a signing
error, so set `"createUpdaterArtifacts": false` in `src-tauri/tauri.conf.json` for a quick local build.

Signing (a Windows code-signing certificate, an Apple Developer ID and notarization) is only needed for a
public release, and Steam installs don't show these warnings.

### 5. What to check

- The title screen shows the version label (for example `v0.9.29 · 2026-12-05 · abc1234`).
- Music plays after your first click, and the market art and swirl show.
- Progress is saved between launches (it lives in the app's own storage, separate from the browser).
- A controller works: plug it in, press any button, and the highlight appears.
- Fullscreen: the app opens fullscreen. Esc (with nothing open) leaves it, so the window can be closed like any
  other; F11 or the main menu's Fullscreen toggle switches it back. The main menu also has Quit.
- Any window size or shape fits without scrolling (the game is scaled to fit; see `src/ui/stage.ts`).

## Later, for Steam

- A Steamworks binding (for example the `steamworks` Rust crate) for achievements, cloud saves and
  leaderboards. Achievement ids already use Steam's `ACH_` style.
- Upload the build from step 3 with SteamPipe once there is a Steam app id.
