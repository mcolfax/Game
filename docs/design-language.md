# Debt to the Moon: Design Language (one page)

Status: v2, last brought in line with **v0.9.29** (2026-12-05). The live release is v0.22.3, and the releases since then reworked the Tally's effects and the payout sheet, so the gaps in section 8 need a fresh look.
The art section of DESIGN.md summarises this page, and `art/market-style.md` now points here (its old glossy-painted pilot did not ship).

## 1. Principle
**A pixel-art night market, lit by lanterns, told as a wry folk tale.** Everything the player looks at is
hand-made-feeling and slightly worn: pixel art, hard edges, warm light on deep indigo. Nothing is glossy,
neon, CRT or photoreal. When two choices conflict, the one closer to the Moon mascot wins.

## 2. Pixel grid and rendering
- **One grid.** Item art is generated as pixel art on roughly a 64-pixel grid and delivered as 256×256 webp (so one art pixel is about 4 px); the Moon has its own finer grid, and so do Glim and Wilbur (104 cells, saved at 4×), whose faces a 64 grid cannot hold.
  They are shown at 104 or 208 px only, always whole, never cropped to the face (`tests/e2e/portraits.e2e.ts`). Scale only by
  whole numbers and render with `image-rendering: pixelated`. Never smooth-scale pixel art.
- **Outline:** 1 pixel, dark indigo-black (not pure black), on every sprite. Interior shading in 3 to 4 steps.
- **Light:** warm from upper left, so highlights are cream or gold and shadows are indigo or plum.
- **Silhouette first:** each item must read at 40 px. One focal object, centred, about 80% of the frame.
- **Sets must match.** Trinkets, spirits, Collectors, charters, Fortunes, Stars, Tags and achievements match. The booster packs (252×276, about 6 px per art pixel) are still chunkier and need redrawing to this spec.

## 3. Type system (DECIDED: keep current fonts for now)
Fraunces (display, prose) and JetBrains Mono (numerals, labels) stay. Two rounds of mocks are in `docs/design/type-options*.html` if this is revisited.
Roles, regardless of which faces win:
| Role | Used for | Rule |
|---|---|---|
| Display | game title, screen titles, menu rows, buttons, item names | one face, set in whole-pixel sizes |
| Prose | rules, tooltips, Moon speech, flavour text | highly readable; never below 15 px |
| Numerals | scores, money, counts, prices | one face everywhere so a number always looks like a number |
| Micro label | rarity, key hints | uppercase, wide tracking, small |
Any new face must be bundled locally (OFL), like Fraunces and JetBrains Mono today.

## 4. Colour
Keep the existing tokens in `src/style.css`; assign them meaning and stop adding new hues.
| Token | Meaning |
|---|---|
| `--bg / --panel / --panel2` | night sky, surfaces, raised surfaces |
| `--gold / --gold2` | money, the Moon, primary highlight. Never decoration |
| `--lacquer` | primary action, the Loom frame, danger-adjacent warmth |
| `--chips` jade, `--mult` violet | the score. Always these two, always together |
| `--danger` | debt owed, Burn, Collectors |
| Rarity: grey, teal, gold, pink | common, uncommon, rare, legendary. Used for rarity only |
Rule: at most **one gold element and one red element per screen region** pulls the eye.

## 5. Shape, depth and motion
- **Panels:** 2 px hard border, small corner radius (4 px, not pill or soft), flat fill. No blur shadows;
  use a 2 px hard offset shadow instead. Gold border only for the one thing that matters on the screen.
- **Tiles** are the hero object: ivory with thick bottom edge. Suits must be drawn on the same pixel grid
  as the item art (suit style still to be chosen from `art/suits`).
- **Motion:** stepped (not eased) for sprites; eased for panels. Reduced motion is always respected.
- **Motion setting** (Settings > Accessibility): Full / Reduced / Off, on `<html data-motion>`. Reduced stops looping motion and any flash, shake or sparks and keeps soft fades; Off makes every CSS animation instant. Scripted effects (tally count-up, juice, loom and market backgrounds) read the same value through `reducedMotion()` in `src/ui/a11y.ts`. It defaults to Off when the OS asks for reduced motion.
- **Pack reveal:** shake, flash, fan out. Intensity scales with the best rarity in the pack (+1 for a Big pack): more sparks, a brighter flash, and a rare or legendary ring colour. Flash safety: one flash per pack, peak capped at 70% (`MAX_PEAK`), at least 334 ms long, brightness only ever builds (tests in `tests/a11y.test.ts`).
- **Fortunes are seen to happen** (`src/ui/fortune-fx.ts` on the layer in `src/ui/fx-stage.ts`; picks from the Fortune effects board). The run is changed and saved first; only the picture waits. A tile keeps its old face until the effect reaches it, and the result is written in plain words (`src/ui/fortune-result.ts`). One press jumps to the result, the next closes it; Game speed shortens it. Reduced: fades only. Off: the result is a toast. In a pack, and for Bronze Mirror anywhere, the chosen tiles **step forward** at a whole-number size and change there; in the hand they change where they lie. Ash crumbles and blows away, a brush paints in one stroke, a dye changes only the suit, a stamp slams, the chisel taps once per tile, Moonlight runs through the sheens; stars and new Fortunes show as two cards, gold counts up, the Tallies or Burns counter steps forward, a Spirit comes out of the light.
- **Erasing a tile** (`src/ui/erase-fx.ts`, `rub` in `src/ui/fx-stage.ts`): the tile steps forward out of the bag and is rubbed out in seven slanted strokes, top to bottom, with a few crumbs. The eraser is never drawn. Kept apart from Ash, which crumbles and blows away.
- **Things given out of sight** (`src/ui/gain-fx.ts`, `src/ui/bag-fx.ts`): a Fortune from a Seal, Spirit or trinket flies from it to the slot and never holds the game up; tiles a Tag changes hop out of the Bag, turn, and drop back in.
- **Tiles a Fortune cannot change** (`cannotChange` in `src/game/fortunes.ts`) are dimmed while it is open, and a press says why. A suit or Spirit the Collector hides is never dimmed, and while suits are hidden every chosen tile plays the same neutral effect.
- **Colour-blind modes:** Settings > Accessibility > Colour vision: Standard / Red–green / Blue–yellow. Modes swap the score and rarity tokens (palettes checked by simulation, see `tests/colorblind.test.ts`) and give seals distinct shapes. Never add a meaning that only colour carries.
- **Other accessibility options:** High contrast (7:1 secondary text, 3:1 borders, checked in tests), Plain font (Atkinson Hyperlegible, bundled; it also sets the description chips upright, which otherwise slant), Rarity marks (◆ to ◆◆◆◆ pips on every rarity-coloured card, added by `markRarity`), "Tap first" inspecting (first tap reads a tile, second uses it), and Hover labels (off by default: short labels on buttons and numbers under a resting mouse). Write a label as a `title`; `src/ui/hover-labels.ts` keeps the browser from drawing it, and the game's tip box shows it when the setting is on.
- **Sound:** pentatonic plucks, wind-chime feel (unchanged).

## 6. Voice
Wry folk tale. The Moon is a sleepy creditor; Collectors are odd market characters. Short sentences,
concrete nouns, one joke per line at most. Rules text is plain and exact: it never uses the joke voice.
Player text says what a thing does, costs and pays, never how the game schedules it: no "at most twice a run", "never on
Night 1", "from Night 2" or base chances for when Glim, the Toss or a Collector turns up. An item that changes how often
something comes says so loosely ("Glim turns up on more Nights"); the exact rules live in DESIGN.md. An item's own odds
("1 in 4 chance for ×2 Mult") are what it does, and stay.

## 7. Per-screen checklist (before a screen is called done)
1. Uses only roles from section 3 and tokens from section 4.
2. Every image is pixel-snapped and integer-scaled.
3. Panels follow section 5; no leftover soft shadows or pill buttons.
4. Has a real empty state (no blank half-screens, no bare `???` walls).
5. Text uses one of the five sizes (section "Tiles and chrome", Type), at the default size and at "Text size: large".
6. Reads on a 1280×800 Steam Deck screen and with the controller.

## 8. Known gaps
**Closed since v1:** tile and suit art (pixel tiles), soft-UI panels (Notched chrome, all corners square), the serif-vs-pixel logo mismatch (the pixel one-line logo), the settings sprawl (one Settings window), stale art docs.
**Open (as of v0.9.29):**
- **Tally payout sheet** (`.sheet.reward`, `.tally`, `.rw-*`): the panel is Notched but its contents are not. It still has dotted leaders, 1 px hairlines, a bouncy stamp, a faded Collector picture with a thin tinted border, and vector SVG moons.
- **Mid-round scoring on the Loom page** (`src/ui/juice.ts`, `playEvent` in `src/main.ts`): the line trace is a glowing stroke, popups are coloured pills with eased rise. Neither follows section 5 yet.
- **Booster pack art** is chunkier than the rest of the item art.
- **Rules text wall and empty Records / Collection states** were listed in v1 and have not been re-audited.

## 9. Settings
One Settings window (main menu and pause menu) holds every option in three tabs: Sound & play, Display, Accessibility. Each row has a plain name, a one-line hint and a segmented control with the current choice lit. A row is one stop for the controller and the keyboard: each press steps to the next choice; clicking a choice picks it. New options go there, never as loose buttons on the menus.
The window is a fixed-size sheet (500 px, capped at 92% of the stage height) so it fits the scaled stage with no scrolling and does not jump between tabs. Keep each tab to about five rows; add a tab rather than a scrollbar. `tests`: sizes 1920×1080 down to 800×600 were checked in a browser.

## Tiles and chrome (pixel pass)

- **Tiles are pixel sprites** (`src/ui/pixel-tiles.ts`): 28 × 30 art pixels, 1px ink outline, three-step shading, light from the upper left. Suits are 14 × 14 and read by silhouette (coin ring, crescent, knot clover), rank is a 5 × 7 numeral in the suit colour. Enhancements are palette swaps plus a mark (gilded sparkles, glass glint, ink blot, ember rim); the Omen is a dark tile with a gold eye. Sprites are generated at runtime and cached as CSS classes.
- **Special tiles catch the light** (`src/ui/tile-light-art.ts` draws it, `tile-light.ts` moves it): gold sweeps, glass glints, embers breathe, dew sparkles, iron takes a highlight, wet ink shines. It follows the pointer and flashes as a line scores. It never covers the number, a suit's outline or the enhancement's mark, stays on the tile's 28 × 30 grid, stops drawing while the light rests, and is a still highlight below Full motion and outside the Loom and hand.
- **Whole-number scale only.** `--u` is one art pixel in CSS px, `round(nearest, --ts / 28, 1px)`; a place's `--ts` is the width it wants, snapped to a multiple of 28. Selection and hover rings are `drop-shadow` chains, so they follow the sprite's notched corners.
- **Seals** keep one shape each (circle, diamond, square, triangle), so colour is never the only cue; the Spirit rarity ring is a mask coloured by `--rc`, so colour-blind palettes still apply.
- **Chrome is Notched**: flat fills, a 2px outline with the corner pixel cut out, a light bevel top-left and a dark one bottom-right, a hard drop edge, buttons with a 4–6px lip that presses down 4px. All corners are square. Outlines are box-shadows and sit outside the layout box, so scrolling containers keep a few px of padding.
- **Sharp pixels setting** (Display, default on): the stage scale is rounded down to half steps (`snapScale` in `src/ui/stage.ts`), and the layout gets the extra room, so lines stay crisp. Off fills the window exactly.
- **Type** (every screen; `--t13` to `--t36` in `src/style.css`): five sizes, at 1440x900 13 px for labels, 15 for reading, 18 for names, 24 for numbers, 36 for titles. 13, 15 and 18 have a floor in layout px (13, 15, 17) that rises up to a tenth on a scaled-down stage (`--spx`, `stage.ts`); a sideways phone still draws them under 13 screen px (about 9), because the stage is scaled to 0.6. Exempt: the logo, glyphs used as pictures, digits drawn on tiles and racks, and the large moments (count plates and total, entrance names, the wager and toss figures). `tests/type-scale.test.ts` lists them and fails on any other size. Text that does not fit wraps or the layout makes room. Long left-panel numbers step down through the same five (`fit-numbers.ts`).
- **The count** (`src/ui/count-fx.ts`) happens at the Loom while everything but the left panel dims, the backdrop included (it keeps moving). The total then shrinks into the score's own place in the debt box and becomes the new score; the scale tips after it. **Impact** (`src/ui/impact.ts`): a hit is sized by its share of the round's debt: nudge under 4% (the number hops), knock to 25% (sparks), blow over 25% (more sparks, the Loom jolts). Only paying the debt takes the whole screen, with one gold frame that never strobes.
- **Tallies and Burns** (left panel, and the phone strip) are pixel sprites: a jade tally stick (5 × 9 art pixels) per Tally and a red flame (7 × 9) per Burn, drawn as inline SVG with crisp edges and coloured from `--chips` and `--danger`, so the colour-blind palettes apply. Spent ones stay as hollow sockets (sticks) or grey ash (flames), so the round's starting count stays visible. One art pixel is 2 CSS px (1 px on short windows, and in the left panel when a round starts with more than three). The digit stays beside the sprites, and "none left" is text. Using one hops its sprite once in three steps with a gold outline (`S.ui.justSpent`, skipped when motion is Off). Past 8 it shows one sprite and ×n. The round's maximum is `run.talliesMax` / `run.burnsMax`, set in `startHour` and raised by Sand Glass, Kindling and the Rickshaw Runner; older saves without them show only what is left. Chosen from `Left panel Tallies and Burns counters: options` (option 1).
