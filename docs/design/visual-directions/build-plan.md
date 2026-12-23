# Visual directions: build plan

The developer picked these on the Visual directions board (rounds one and two). They ship together in one release.
Base and integration branch: `claude/busy-brown-sww2lk`. Each item is built in its own chat, on its own branch, and
merged by the chat that owns the integration branch.

## Rules for every item
- Branch from `origin/claude/busy-brown-sww2lk`. Push only to your own branch. No pull request, no merge to `main`, no
  version bump, no artifacts: the integration chat does those.
- Stay in your own files and CSS selectors (below), so the branches merge cleanly. Put new CSS in a new file imported
  beside the others where that is possible. If you must touch another item's area, keep it to the fewest lines and say so.
- Keep the game's rules: pixel art with hard edges, motion in steps, `src/ui/motion.ts` and `a11y.ts` respected (Full,
  Reduced, Off), nothing under 13px, colour never the only signal, works on the 1440x900 stage, the Steam Deck stage
  (1280x800), a small sideways phone and an upright phone, and with the Plain font and High contrast.
- The approved look can be played on the board: `docs/design/visual-directions/` (round two) and
  `git show ff1126a:docs/design/visual-directions/demos.js` (round one).
- Before you finish: `npx tsc --noEmit`, `npm test`, the e2e files that cover what you changed
  (`npx vitest run --config vitest.e2e.config.ts tests/e2e/<file>`), and look at real screenshots at those sizes.
  Add tests for new logic. Fix bugs your own change causes. A bug that was there before, or in another item's area:
  report it, do not fix it.
- Finish by pushing, then reply with: branch and commit, what changed, what you checked and the results, anything
  not done, and any bug you found that is not yours.

## Items
| Item | Branch | What | Owns |
|---|---|---|---|
| backdrops | `claude/visual-backdrops` | The street, hour tints, eight weathers and the after-win paintings are on the base branch but have not been looked at in a browser. Check and finish them. Weather plays all night, the Collector's round included, until the first win. After it Settings > Display offers Weather, Collectors and Shuffle (owned paintings, i.e. every Collector met, shuffled through all rounds). Tell the player about it when they first win (the end screen's unlocks). The market has the street behind it with shoppers in straw hats, and no swirl: remove what is left of the swirl if nothing uses it. Update the backgrounds e2e for profiles without a win. | `backdrop.ts`, `street.ts`, `loom-bg.ts`, `loom-scenes.ts`, `loom-gl.ts`, `pixel-bg.ts`, the Display tab |
| scenes | `claude/visual-scenes` | (1) Scene changes are a cloth curtain that drops and lifts in strips, in place of the indigo dither. (2) The PAID moment's flat gold border becomes light that dithers inward and never covers the top buttons. (3) During a Tally the left panel's Chips x Mult pair is dimmed until the count is over, so the pair at the Loom is the one you read. | `scene-fx.ts`, `impact.ts`, `.wipe`, `.paid-frame`, `.cm` while `html.tallying` |
| topbar | `claude/visual-topbar` | Option B, "pegs for empty slots": a wooden rail where every empty trinket slot is a bare brass peg. Held trinkets keep their box, rarity ledge, editions and badges and hang from the peg, swinging when they fire. Spirits stand on a matching shelf with a notch for each empty place, which also ends the two kinds of empty slot. Any number of slots must fit. In the left panel, empty Fortune slots shrink to small pegs until one is held. | the top bar's racks, the Fortune tray |
| loom | `claude/visual-loom` | Option A, "bigger tiles, names on the lines": on the full stage the Loom's tiles go from 3 screen pixels per art pixel to 4, pattern names stay at the line ends and grow, and the inner boxes in the side panels go. The Patterns button stays; there is NO pattern list. The smaller stages keep their size unless there is room. Also draw the Collector's portrait on the round card about three times larger. | the Loom, its markers, `.panel.left` / `.panel.right` boxes, `.hour-card` |
| tiles | `claude/visual-tiles` | Special tiles catch the light: gold sweeps, glass throws a glint, embers breathe, lucky dew sparkles, iron takes a highlight, wet ink shines. They answer the pointer, and flash when their line scores. A still highlight below Full motion. It must cost next to nothing with a full Loom and hand on a Steam Deck. | `pixel-tiles.ts`, `tile-fx.ts` |
| print | `claude/visual-print` | One end-of-run print, after a win only: a "Print this run" button on the win screen opens an ivory card with the run's cloth down the left side, the game's own pixel Moon in gold, red and ink, "Dawn, Debt-Free", the run's facts and a PAID IN FULL stamp. The colours are laid down one at a time behind a roller and nothing ever shifts place. It can be saved or shared like the Tally card. Never on the payout screen. | a new `run-print.ts`, the win screen's buttons |
| satchels | `claude/visual-satchels` | The New Run satchel is drawn from 64x64 art scaled up until its pixels are much larger than everything round it. Give all 13 satchels a larger drawing (128x128 art pixels) that keeps each one's design and colours, and use it for the big satchel on the counter. The small ones in the cabinet keep today's art. | `night-sky.ts`, `src/assets/art/satchel*` |

## Release
When every item is merged and the whole suite passes: bump the minor version (`npm run release -- 0.25.0`), merge to
`main`, check the Desktop release workflow, republish the hosted build (CLAUDE.md, "Hosted build") and fill in the
board's `outcome` in `docs/artifacts.json`. A bug found on the way gets a chat of its own.
