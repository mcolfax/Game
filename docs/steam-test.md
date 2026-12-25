# Steam test build

A trial of shipping on Steam with Electron instead of Tauri. It is the same game in a different wrapper (`electron/`),
with one Steam achievement and the Steam overlay. The released desktop app ([desktop.md](desktop.md)) is unchanged.

It installs beside the released game as **Debt to the Moon (Steam test)**. It has its own saves, starting empty, and
never updates itself. Results in the Daily Moon and Endless Week still go to the real leaderboards.

It uses app id **480**, Valve's public test app (Spacewar), so Steam shows you playing Spacewar, and the first
Tally unlocks Spacewar's "win one game" achievement on your account. The id is `APP_ID` in `electron/main.cjs`.

## Getting it

GitHub → Actions → **Steam test build** → the newest run → Artifacts. Unzip the download first.

- **Steam Deck / Linux:** in Desktop Mode, right-click the `.AppImage` → Properties → Permissions → allow it to run as a
  program. In Steam: Games → Add a Non-Steam Game → Browse → pick it. Then go back to Game Mode and start it there.
- **Windows:** unzip the inner zip, then add `Debt to the Moon Steam Test.exe` to Steam the same way.
- **Mac:** `arm64` is for Apple silicon, `x64` for Intel. Unzip, open the app once, and allow it under System Settings →
  Privacy & Security → Open Anyway. Then add it to Steam.

Steam must be running and signed in. Start the game **from Steam**, or the overlay can't appear.

## What to check, on each system

1. The title screen says **Steam connected** beside the version.
2. Shift+Tab (the Steam button on a Deck) opens the overlay over the game, and closing it returns to the game.
3. In a new run, the first Tally shows a Steam achievement pop-up as well as the game's own.
4. Play a few rounds: smoothness, sound, controller, and on the Deck battery and heat, next to the released version.
5. Quit from the menu: Steam stops showing the game as running.
6. On the Deck, also try the Windows build through Proton (Properties → Compatibility), to compare.

Launch options, for the game's Properties in Steam:

| Option | What it does |
|---|---|
| `--reset-achievement` | Takes the test achievement away at launch, so the pop-up can be seen again |
| `--no-overlay` | Leaves out the overlay's graphics settings, to see whether they cost smoothness or cause a fault |
| `--windowed` | Opens in a window |

If something goes wrong, `steam-test.log` says what Steam answered. It is in `~/.config/debt-to-the-moon-steam-test/`
(Linux), `%APPDATA%\debt-to-the-moon-steam-test\` (Windows) or
`~/Library/Application Support/debt-to-the-moon-steam-test/` (Mac).

## Working on it

```bash
npm ci && cd electron && npm ci
npm start        # build the game and open it
npm run smoke    # open it, play a Tally, restart, quit (uses the last build of the game)
npm run dist     # package for this system, into electron/out/
```

## If it is adopted

Still to do: our own Steam app id, the rest of the achievements, saves as files with Steam Cloud, bringing over saves from
the Tauri app, Steam leaderboards, and the Mac signing Steam asks for.
