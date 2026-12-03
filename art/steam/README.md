# Steam store art

`python3 art/steam/make_steam.py` regenerates everything in `out/` (needs Pillow; font is Fraunces, from `src/assets/fonts`).

| Steamworks slot | File |
|---|---|
| Header capsule 460x215 | `capsule_header_460x215.png` |
| Small capsule 231x87 | `capsule_small_231x87.png` |
| Main capsule 616x353 | `capsule_main_616x353.png` |
| Vertical capsule 374x448 | `capsule_vertical_374x448.png` |
| Page background 1438x810 | `page_background_1438x810.png` |
| Library capsule (cover) 600x900 | `library_capsule_600x900.png` |
| Library hero 3840x1240 | `library_hero_3840x1240.png` |
| Library logo 1280x720 (transparent) | `library_logo_1280x720.png` |

Same grinning Moon as the app icon, "ink & gold night market" palette, lantern strings, rooftops and the four suit tiles.

## Automatic use

- **GitHub release:** every release gets `steam-store-art-vX.Y.Z.zip` (the eight PNGs above) attached by the
  `store-art` job in `.github/workflows/desktop-release.yml`.
- **Windows installer / macOS DMG:** `python3 art/steam/make_steam.py --installer` writes `src-tauri/installer/`
  (setup header + sidebar BMPs, DMG background), which `src-tauri/tauri.conf.json` uses for the build.
- **Steam itself** still needs the PNGs uploaded by hand in Steamworks; there is no way to feed it from a build.
- After changing the art, rerun `make_steam.py` (and `--installer`) and commit the output; CI only packages the committed files.
