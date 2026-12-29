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

You only do this once. After that the game looks for a new version on every launch and, if it finds one, installs it on the
loading screen and restarts into it. If the network is slow to wake up it keeps trying for about 10 seconds without holding
the game back. While the game is open it checks again after 30 seconds and then every 20 minutes: a new version downloads
while you play (the Linux AppImage is about 100 MB), then a banner offers **Restart now** or **Later**. Close the game
mid-download and the next launch starts it again. The main menu and the pause menu have **Check for updates**, which says
what it found. An update that can't be downloaded or installed says why, with **Try again**, and every failure is recorded in
the [diagnostics](diagnostics.md) as `update-failed`. Saves are kept across updates.

On Linux the AppImage is replaced in place and keeps its file name, so a file called `…_0.12.0_amd64.AppImage` may hold a newer
version: the title screen shows the real one. A game that isn't opened doesn't update.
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

The workflow publishes Windows and Linux without waiting for the Mac build, and fills any missing platform entries into `latest.json` before publishing, so the update list always names all three. The live release is **v0.22.3** (2026-12-17), with Mac, Windows and Linux builds; a release counts as live only when it is published, not a draft.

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
account (99 USD a year). The workflow is ready for it: add the six secrets below and the next release's Mac build
is signed and notarized (it takes a few minutes longer). Until then it stays as it is. Steam builds don't need any
of this.

1. Join the Apple Developer Program (developer.apple.com/programs) and wait for the membership to be confirmed.
2. On a Mac, create the certificate: Xcode → Settings → Accounts → your account → Manage Certificates → **+** →
   **Developer ID Application**. Then in Keychain Access, under My Certificates, right-click
   "Developer ID Application: …" → Export, save it as `developer-id.p12` and choose a password.
3. Add these secrets to *this* repo, the same way as `RELEASES_TOKEN` above:
   - `APPLE_CERTIFICATE`: the certificate as text. Run `base64 -i developer-id.p12 | pbcopy` in Terminal and paste.
   - `APPLE_CERTIFICATE_PASSWORD`: the password chosen when exporting it.
   - `APPLE_SIGNING_IDENTITY`: the certificate's full name, such as `Developer ID Application: Your Name (AB12CD34EF)`.
     `security find-identity -v -p codesigning` lists it.
   - `APPLE_ID`: the email address of the Apple account.
   - `APPLE_PASSWORD`: an app-specific password, not the account password. Make one at account.apple.com →
     Sign-In and Security → App-Specific Passwords.
   - `APPLE_TEAM_ID`: the 10-character Team ID, shown under Membership details at developer.apple.com/account.
4. Delete `developer-id.p12` from the Mac, or keep it only in your password manager.

If `APPLE_CERTIFICATE` is set but one of the others is missing, the Mac build stops and names the missing secret.
The Developer ID certificate lasts five years; when it runs out, export a new one and replace the first two secrets.
After the first signed release, the Open Anyway step in "Installing" above can go.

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
- Sound effects play (and music, once the game has a track again), and the market art and the street behind it show.
- Progress is saved between launches (it lives in the app's own storage, separate from the browser).
- A controller works: plug it in, press any button, and the highlight appears.
- Fullscreen: the app opens fullscreen. Esc (with nothing open) leaves it, so the window can be closed like any
  other; F11 or the main menu's Fullscreen toggle switches it back. The main menu also has Quit.
- Save image on a printed card (Records → Print card, or Print this run after a win) opens a save window, and the card
  then names the file and folder. Cancel says "Not saved." Copy pastes into another app. Share shows only where the
  system can share pictures.
- Any window size or shape fits without scrolling (the game is scaled to fit; see `src/ui/stage.ts`).

## Later, for Steam

- A Steamworks binding (for example the `steamworks` Rust crate) for achievements, cloud saves and
  leaderboards. Achievement ids already use Steam's `ACH_` style.
- Upload the build from step 3 with SteamPipe once there is a Steam app id.
