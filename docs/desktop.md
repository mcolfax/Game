# Desktop build (Tauri)

The game ships as a desktop app through [Tauri](https://tauri.app): the same web build, inside a small native
window that uses the system's web view. The wrapper lives in `src-tauri/`. You build on the system you are
building for: Windows builds on Windows, Mac builds on a Mac.

## 1. One-time setup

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

## 2. Run it

```bash
npm run desktop
```
The first run compiles the Rust side and takes a few minutes. Later runs start in seconds. The window opens
with hot reload: edits to the game show up straight away.

## 3. Build an installer

```bash
npm run desktop:build
```
The installers land in `src-tauri/target/release/bundle/`:

| System | What you get |
|---|---|
| Windows | `msi/…​.msi` and `nsis/…-setup.exe` |
| macOS | `macos/Debt to the Moon.app` and `dmg/….dmg` |
| Linux | `deb/…​.deb`, `rpm/…​.rpm` and `appimage/…​.AppImage` |

## 4. Opening an unsigned build

The builds are not code-signed yet, so the system warns the first time:
- **Windows:** SmartScreen says "Windows protected your PC". Click **More info**, then **Run anyway**.
- **macOS:** right-click the app, choose **Open**, then **Open** again. (Double-clicking only shows a warning.)

Signing (a Windows code-signing certificate, an Apple Developer ID and notarization) is only needed for a
public release, and Steam installs don't show these warnings.

## 5. What to check

- The title screen shows the version label (for example `v0.9.0 · 2026-12-02 · abc1234`).
- Music plays after your first click, and the market art and swirl show.
- Progress is saved between launches (it lives in the app's own storage, separate from the browser).
- A controller works: plug it in, press any button, and the highlight appears.
- Fullscreen: the window is resizable. A fullscreen toggle is a small addition if wanted.

## Later, for Steam

- A Steamworks binding (for example the `steamworks` Rust crate) for achievements, cloud saves and
  leaderboards. Achievement ids already use Steam's `ACH_` style.
- Upload the build from step 3 with SteamPipe once there is a Steam app id.
