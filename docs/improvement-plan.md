# Improvement plan (audit of v0.18.1, 2026-12-14)

Scope: play feel, UI clarity, overlapping mechanics, code. Every item below was checked against the code, a
real build in Chromium (1280×800, 1920×1080, 390×844), or a bot probe. Items that did not hold up are listed
at the end so nobody re-proposes them.

**Status (2026-12-15): all ten items are done and ship together in v0.19.0** ([mcolfax/Game#65](https://github.com/mcolfax/Game/pull/65)).
Owner decisions: item 4 took option (a), legendaries at $8/$9; item 5 kept Call Your Shot, Over the Line, Cold Hands,
Spirit's Due, Trade Up and the Toss; item 9 took Silvered, Umbral and "barred". Follow-ups made in review: top-bar buttons
don't hurry a Tally, the hint says Tap on touch screens, the eclipse mark has a gold ring, the Pawned badge is a pink
three-ball sign, and Lacquered keeps its red at the rim so the face reads.

**Item 12 is done** (branch `claude/plan-12-hosted-load`, commit `178b600`; not yet released): the hosted page shows its
loading screen at 0.7 s / 2.9 s (9 / 1.6 Mbps) and reaches the menu at 5.8 s / 22.8 s, from 10.8 s / 35.9 s; the single file is
4.08 MB (2.61 MB gzipped), from 6.11 MB. The owner listened and approved 64 kbps for the hosted file (2026-12-15); every other build (web, desktop app) keeps the 128 kbps track.

**Item 11 is done** (commit `95eb947`; not yet released): a phone with no saved setting starts upright, a saved choice wins,
and market names on phones stay at 9 px or more. Upright, the smallest text on any screen measures 9.0 px.

**Item 13 is done** (branch `claude/plan-13-toasts` plus follow-ups on `claude/jolly-dirac-krdpm3`; not yet released):
at most 2 toasts; on the play screen they sit in the right column, in the market under the buttons on the left, elsewhere
top right. A tip whose screen has gone is dropped, whether queued or on show. Where the column is short (compact stage,
Collector round) a tip is cut to two lines and a tap opens the rest.

Baseline: `tsc` clean, 471 unit tests pass, bundle 277.6/300 KB (script) and 44.0/45 KB (styles) gzipped.
Do items 1 to 6 in order; items 7 to 10 (modifiers and statuses) can run alongside them, 7 first. Each one is a separate PR. Run `npm test` and `npx tsc --noEmit` before each; `npm run test:e2e`
where the item touches the UI.

---

## 1. Rename items that share a name (Small, any model)

**Problem.** Six names are used by two or three different things, so "Star Chart" or "Night Owl" in a tooltip,
Wilbur line or review is ambiguous:

| Name | Where |
|---|---|
| Star Chart | Spirit (rare, `spirits.ts:265`), trinket (`trinkets.ts:334`), Charter (`charters.ts:60`) |
| Night Owl | trinket (×2 on last Tally) and Charter (+1 Tally every round): different effects |
| Kindling | Charter (+1 Burn/round) and Fortune (+2 Burns this round) |
| Prism | Charter (`charters.ts:69`) and the Prism pattern |
| Ferryman, Gatekeeper, The Juggler | Spirit Tile **and** a Collector with a different rule |

**Do.** Change only the display `name` (never the `id`; saves, art files and tests key on ids). Rename the
non-headline side: the Spirits that clash with Collectors, the Charters that clash with trinkets/Fortunes/patterns,
and the Spirit and trinket Star Charts apart from each other. Suggested: Charter Star Chart → "Star Almanac",
Charter Night Owl → "Long Night", Charter Kindling → "Tinderbox", Charter Prism → "Prismatic Glass", Spirits
Ferryman/Gatekeeper/The Juggler → "Ferry Hand"/"Gate Sweeper"/"Street Juggler", Spirit Star Chart → "Star Reader".
The owner may pick other words; the point is uniqueness.

**Then.** `grep -rn` each old name in `src/`, `tests/`, `README.md`, `DESIGN.md` and fix prose that means the renamed
thing (Wilbur lines in `merchant-lines*.ts`, `tutorial.ts`, e2e tests). Do not touch text that means the Collector or pattern.
**Done when.** A script (add it as a unit test, `tests/names.test.ts`) asserts no two entries across Spirits, trinkets,
Charters, Fortunes, Collectors, Tags and Satchels share a normalised name (lower-case, leading "the" dropped). Patterns
are allowed to collide only if excluded explicitly with a comment.

---

## 2. Stop printing the same facts twice on the play screen (Small, any model)

**Problem** (seen in screenshots at 1280×800 and 1920×1080). With both side panels visible:
- **The Tithe** is on the left (`Purse | Tithe $4`, `leftPanel`, `views-game.ts`) and again on the right
  (`Tonight` card, `.tn-tithe` "Tithe at dawn $4", `tonightCard`).
- **On a Collector round the Collector's rule text is printed twice**: in the left hour card (`hourCard` → `boss.desc`)
  and in the right card (`tn-boss-desc` in `tonightCard`).
- "Night 1/8" (left) and "Tonight · Night 1" (right); the Collector's name appears in the left header and the right row.

**Do.**
1. Remove the `.tn-tithe` row from `tonightCard`. Keep the left one: it sits beside Purse and turns red when you are short.
   The market screen has its own tithe line and is unchanged.
2. In `tonightCard`, render `.tn-boss-desc` only when the Collector round is **not** the active round (`!activeBoss(r)`).
   At Dusk and Midnight the preview of the coming rule is useful; during the Collector's round the left card already shows it.
3. Drop the `<small>Night N</small>` from the Tonight heading (the left card has "Night N/8").
4. Keep the Reckoning branch of `tonightCard` as it is.

**Careful.** The tithe marks for Glim's wagers and Toss (`wagerTitheMark`, `tossClass`, `tossNote`) are rendered in both places;
make sure the left cell still carries them. Check the compact stage (`stage-small`), which hides some of these via CSS, and
grep `style.css`, `tests/e2e/*` and `gamepad.ts` for `.tn-tithe` / `tn-boss-desc` before deleting.
**Done when.** Screenshots at 1280×800, 1920×1080 and 390×844 show the tithe once and, on a Collector round, the rule once;
`npm run test:e2e` passes.

---

## 3. Let the player fast-forward a Tally (Medium, mid-tier model)

**Problem.** A Tally cannot be skipped while it plays; the only control is the 1×/2×/4× setting, and the default is 1×.
Running the game's own pacing formula (`doTally`, `main.ts` ≈ 1346–1363, floors 170/420/360 ms, 6% quicker per beat) over the events
of 40 bot runs (1,327 Tallies, ~33 a run): median **about 15 s**, p90 20 s, max 29 s, rising from ~13 s on Night 1 to ~18 s on
Night 7, so **roughly 9 minutes of a run is the Tally animation at 1×**. (This is an estimate from the formula,
not a stopwatch; a plain full Loom measured 6.9 s in the browser, so verify the real numbers in step 1.) The payout wait
already skips on a click or key (`readPause`); the scoring itself does not.

**Do.**
1. Add a throwaway `console.log` of the real duration of `doTally` at 1× for a late-game bot state; record it in the PR.
2. Add a module flag `hurry` in `main.ts`, set by a click, Space, Enter or gamepad A during a Tally (`S.ui.animating`) and cleared at
   its end. While set, `speed()` (and the places that read `S.ui.speed` for beats: `beatSleep`, `sleep`, `traceLine`, `hopLine`,
   `rollText`, `countUp`) behave as 4×; do not skip events (the result is already computed by `scoreTally`, and the plates, the
   scale and the fire must still end in the right state).
3. Show a one-line hint ("click to speed up") the first time only, via `hint()`.
4. Space currently Tallies: make sure the Space that starts a Tally does not also trigger `hurry`.

**Done when.** A click mid-Tally finishes it in about a quarter of the time, the final score, gold and phase are identical to
an un-hurried Tally (add a test that runs both through the same seed if `doTally` can be driven; otherwise an e2e in `tests/e2e`),
and `flicker`/`steady` e2e tests pass.
**Owner decision (optional, do not let a lesser model decide).** Whether to also shorten the default pacing; say so in the PR if the
measured median is over ~10 s.

---

## 4. Legendary Spirit Tiles are almost never affordable (Medium; probe, then the owner picks a fix)

**Evidence.** In the balance report (1,520 bot runs) the 17 legendaries were offered 38–57 times each and bought 0–2 times
(about 4 purchases in 750 offers); rare Spirits are bought about 5% of the time. A fresh probe (60 Debt 1 bot runs, shop
logged against the bot's own tithe reserve): of Spirit offers the bot could afford while keeping its tithe reserve,
**common 68%, uncommon 44%, rare 21%, legendary 9%** (3 of 33); the median legendary was $6 short. They cost $10–12 against
round pay of $3/$4/$6, so the rarest, flashiest tier is mostly shop decoration. The bot is stricter about the tithe than
a good human, so treat this as a strong signal, not proof.

**Do.**
1. Add `scripts/legendary-probe.ts` (model it on `scripts/challenge-probe.ts`) that reports, per rarity, offers, affordable
   offers, buys, and win rate with and without a legendary. Keep it in the repo.
2. Try the smallest fixes in order and re-run the probe and `npm run balance -- --only plain --debts 1,3`: (a) legendary cost
   $10/$12 → $8/$9 (`spirits.ts`); (b) if still under ~20% affordable, a once-a-run "Night 3 Legendary" guaranteed
   shop slot instead of the 4/101 roll (`run.ts:805–821`).
3. Accept a change only if Debt 1 win rate stays within ±5 points of 36% and Debt 3 within ±4 of 11%; otherwise stop and report.
   Write the numbers into `docs/balance-report.md` via a full `npm run balance` and note it in `DESIGN.md`.

**Owner decision.** (a) vs (b), or leaving them as aspirational and saying so.

---

## 5. Glim's wagers overlap each other and the rest of the game (Large; owner decision first)

**Done (owner decision made).** Kept: Call Your Shot, Over the Line, Cold Hands, Spirit's Due, Trade Up and the Toss. Removed: Let It Ride,
Top That, One and Done and Second Wind (with `windPrice` / `winds`, the `at` / `bought` machinery only they used, their dialogue,
probes and tests). Old saves drop a removed wager quietly on load (`dropRemovedWagers`). The text below is the original analysis.

**Observation.** There are nine wagers plus the Toss, all offered in-round as slips. Four are the same shape, a score threshold
(`{need}+`): Call Your Shot, Let It Ride, Over the Line, Top That. Two are the same condition, "clear it on your first Tally":
One and Done and Trade Up (and the trinket Dawn Register rewards the same thing). Second Wind is another route to an
extra Tally (Charters, the Hourglass trinket and a Fortune already give them). Plus seven kit items, two Charters and two
challenges built on Glim. The balance bot plays with wagers **off**, so none of this is covered by the balance report.

**Do not hand this to a lesser model as is.** Step 1 is for the owner: look at `scripts/bet-probe.ts` output and the in-game
frequency (about 4.3 visits a run) and decide which wagers to keep. A reasonable cut is two threshold wagers and one
first-Tally wager, plus the stake wagers, with the removed ones' kit items and dialogue pools retired. Once decided, a plan
can be written per removed wager (types, `wagers.ts`, `wager.ts`, `glim-lines.ts`, kit, achievements, tests, DESIGN.md).
If the owner keeps them all, close this item.

---

## 6. One shuffle-bag helper instead of five copies (Small, any model, optional)

`merchant-talk.ts`, `collector-lines.ts`, `glim-talk.ts`, `moon-talk.ts` and `reckoning-talk.ts` each carry their own copy
of "load saved shuffle bags from localStorage, validate them against the pool, save them" (different `BAGS_KEY`s, same logic).
Extract one `src/ui/shuffle-bags.ts` (`loadBags(key, sizeOf)`, `saveBags`) and use it in all five. Behaviour and storage keys stay
identical, so existing saves keep working. **Done when** `tests/glim-talk.test.ts`, `moon-talk.test.ts`,
`merchant-talk.test.ts`, `reckoning.test.ts` and `collector-exit.test.ts` pass unchanged. This is hygiene, not a player-facing gain; skip it if time is short.

---

## Item modifiers and statuses (added after a second pass)

What a tile or trinket can carry: an **enhancement** (Gilded, Inked, Ember, Glass, Lucky, Iron, Rooted; one per tile), an
**Edition** (Gilt, Lacquered, Moonlit, Eclipse; tiles, Spirits and trinkets), a **Wax Seal** (Vermilion, Gold, Jade, Indigo;
one per tile), and on market trinkets from Debt 3 a **deal** (Bound, Borrowed, Pawned). The effects themselves stack
correctly: an Eclipse tile with a Vermilion Seal scores three times (`scoring.ts:234`), and an edition adds on top of an
enhancement. Nothing cancels anything else in the scoring. The problems are in how they **look** and what they are **called**,
plus one silent loss. Screenshots were taken with tiles and trinkets carrying each combination.

## 7. Eclipse tiles hide their own number and suit (Small, any model; do this first)

**Problem.** `.tile.ed-eclipse::after` (`style.css` ≈ line 891) paints a solid dark disc over the left ~40% of the tile at rest,
"a dark moon hanging half over the tile". It covers the rank in the top-left corner and most of the suit. On the Loom and in
the hand an Eclipse tile's number cannot be read, and the number is the one thing every pattern depends on.

**Do.** Keep the purple rim (`box-shadow`) and the Tally sweep (the effect in `tile-fx`/`juice` that carries the disc across
while scoring), but at rest draw the eclipse as something that leaves the face clear: for example a small eclipsed-moon mark
in the bottom-right corner (the top-right corner is where Wax Seals sit), or a thin crescent along the right edge. Check Spirit
Tiles too (`.tile.spirit.ed-eclipse`).
**Done when.** A screenshot at 1280×800 (deviceScaleFactor 2) of Eclipse tiles in all three suits and ranks 1, 6 and 9, with
and without a Wax Seal, shows every rank and suit readable, in hand and on the Loom, with Motion set to Full and to Off.

## 8. Trinket deals use the same colours as Editions (Small, any model)

**Problem.** In the rack a deal is a 3 px coloured outline (`style.css` ≈ 3524–3531) and an Edition is a coloured frame (`--ol`).
They share colours exactly: **Bound is `#e5533a`, the same red as Lacquered**, and **Pawned is `#e8b04a`, the same gold as Gilt**.
In a screenshot of the rack, a Gilt trinket and a Pawned one look the same, and a Lacquered trinket and a Bound one look the same.
A Pawned trinket also costs you $1 a round, so mistaking it for a Gilt one matters.

**Do.** Give deals their own shape, not just a colour, so they also read for colour-blind players: a small corner badge on the
rack slot and the market card (a padlock for Bound, a pawn ticket for Pawned; Borrowed already has its count badge, keep it and
give it the same corner), and change the outline colours to ones no Edition or rarity uses. Keep `STICKER_INFO` text as it is.
**Done when.** A rack screenshot with Gilt, Lacquered, Moonlit and Eclipse trinkets next to Bound, Borrowed and Pawned ones (and
one with both an Edition and a deal) shows every one distinguishable, also under Settings › colour-vision modes;
`tests/colorblind.test.ts` and `npm run test:e2e` pass.

## 9. Modifier names and colours that blur together (Small once named; the owner picks the words)

**Problem.**
- **Gilded** (enhancement: +$1), **Gilt** (Edition: +40 Chips) and the **Gold Seal** (+$2) are three gold-coloured modifiers,
  two with near-identical names and different effects; on one tile with all three you cannot tell which layers it has.
  The Gilded Frame trinket (which is about Editions) and the Gilded Lens Charter add to the pile.
- **Ember** (enhancement: +4 Mult) and **Lacquered** (Edition: +8 Mult) are both red and look alike on a tile.
- **Eclipse** is an Edition, a final Collector and a Satchel.
- **"Sealed"** means a cell the Collector has closed (the Tax Man, the Warden, the Eclipse) and also a tile with a Wax Seal
  ("Sealed tiles give +5 Mult" on the Wax Seal trinket).

**Owner decision first:** new words. Suggested: Gilt Edition → "Silvered" (and silver, not gold, on the tile), Eclipse Edition →
"Umbral", closed cells → "barred" in Collector text (`bosses.ts`, `views-game.ts` `bossNow`, `BOSS_TIPS`).
**Then (any model).** Change display names and descriptions only, never ids or CSS class names; recolour the renamed Edition;
extend `tests/names.test.ts` (from item 1) to cover Edition, enhancement and seal names too.
**Done when.** No two modifier names share a word stem in the gold family, each layer on a tile has a different colour, and the
names test passes.

## 10. Fortunes overwrite or waste themselves without saying so (Small, any model)

**Problem.** Enhancement Fortunes set `t.enh` on every chosen tile (`fortunes.ts:36`) and seal Fortunes set `t.seal`
(`fortunes.ts:48`), whatever was there. The Use button only ever says "Use" (`checkFortune`, `run.ts:1179`). So using Ink on a
Rooted or Lucky tile silently swaps it out, stamping a Gold Seal over a Vermilion one silently replaces it, and using a
Fortune on a tile that already has that exact enhancement, seal or suit (dyes, `fortunes.ts:42`) spends it for nothing.

**Do.** In `checkFortune`, for targeted Fortunes, look at the selected tiles: if every target already has the result, return
`{ ok: false, label: 'Already Inked' }` (or "Already a Moon", "Already sealed Gold"); if some target would lose a different
enhancement or seal, keep `ok: true` but label the button "Replace Glass" / "Replace seal". Add unit tests next to `tests/v05.test.ts`.
**Done when.** The tests cover a no-op target (blocked), a replacing target (labelled), and a fresh target ("Use").

## Checked and dropped in this pass

- **Effects cancelling each other:** none found. Layers add (an Eclipse edition and a Vermilion Seal both retrigger, for three
  scores), one enhancement per tile means Iron and Rooted never meet, and the tile tooltip lists the enhancement, Edition and
  seal separately with their names.
- **The Edition layer echoing the enhancements** (Gilt ≈ Inked, Lacquered ≈ Ember, Moonlit ≈ Glass without the risk): a
  deliberate rarer, stronger tier, as in Balatro. Once item 9 separates their names and colours this is fine.
- **Two meanings of "sticker" in the code** (deals and win stickers): players only see "Bound / Borrowed / Pawned" and
  "win stickers", so it is a code-naming quirk, not a player problem.

---

## Checked and dropped (not worth doing)

- **Runtime performance.** `render()` takes about 1 ms (median) on the play and market screens, the DOM is about 210 nodes, the heap
  6 MB, the backdrop runs at 12 fps, sleeps off-round and pauses while a Tally plays or the tab is hidden. The ~10% idle script
  time seen in headless Chromium is the software-GL backdrop and is not a real-device problem.
- **Bundle size / lazy-loading dialogue.** All dialogue banks are about 50 KB gzipped; the game ships as one offline file, so
  splitting gains nothing. Budgets are met (just).
- **Splitting `main.ts` (2,115 lines).** Real but risky and invisible to players; not worth a plan item now.
- **Glim's kit trinkets appearing when wagers are off.** Already handled (`kit.ts` excludes them).
- **Individual weak items** (Clay Pig, Fishmonger, Noodle Cook and so on, small negative bot "lift") and **satchel gaps**
  (Merchant's Purse −2.2 rounds): samples of 40 runs are inside the noise.
- **Tip toasts covering the Burn button on first run.** They are 8-second dismissible toasts; not worth a layout change.
- **A "too many systems" cut beyond item 5.** Charters, Tags, Fortunes, Constellations and Spirits each have a distinct job and
  show up with clear frames in the market; I found no overlap I could defend as a cut.
- **Playtest data.** The hosted build's database holds one player's heartbeat and no runs, so there is no real-player evidence
  to lean on yet; the balance claims above are bot-based.

---

# Second audit (v0.19.0, 2026-12-15)

Same scope and bar as the first: play feel, clarity, overlap, code, each item checked in a real build (desktop
1280×800, a phone held sideways at 844×390 and 740×360, a phone held upright at 390×844) or measured. Items 1–10 are not
re-proposed. Do 11 first; 12 and 13 can run alongside it. Each is a separate branch.

## 11. On a phone held sideways the text is too small to read (Medium; the owner confirms the default first)

**Evidence.** A phone held upright is asked to turn sideways ("plays best held landscape"). Sideways, the game draws its
compact 1024×640 stage and shrinks it to fit: 0.61× on an 844×390 iPhone, 0.56× on a 740×360 Android. Measured on screen
(font size × stage scale): the Collector's rule 7.2 px, "Hand 5/5 · pick a tile…" 8.1 px, the round's debt 7.3 px, cell
keys 6.7 px; in the market the card labels are 5.7–6.2 px and Wilbur's line 6.4 px (Android: down to 5.2 px). Apple's
floor for legible text is 11 pt. The upright layout already exists (Settings → Upright play, or "Play upright instead" on
the turn card) and measures 10–13 px on the same screens, with hand tiles about 60 px wide. On desktop nothing changes
(10–17 px).

**Owner decision.** Make upright the default on phones (recommended), or keep landscape as the default and accept the
small text. Turning the phone sideways keeps working either way: the stage is used whenever the window is wider than tall.

**Do (if upright is chosen).**
1. `src/ui/store.ts`: on a phone (`isPhone()` from `stage.ts`) with no saved `portrait` setting, start with `portrait: true`.
   A saved choice always wins, so nobody who picked landscape is switched.
2. `src/ui/stage.ts`: the Android first-tap fullscreen + landscape lock runs only when `portrait` is false (it already checks
   this; confirm). Reword the turn card for players who turned upright play off: "Held sideways, the game is scaled down to
   fit; upright is easier to read." Keep the "Play upright instead" button.
3. Screenshots at 390×844 and 360×780 (`isMobile`, `hasTouch`) of the main menu, setup, play, a Tally, the payout, the
   market, a pack, Glim's offer, a Collector round, the Reckoning and the game-over screen. Fix any screen that clips or
   scrolls where it must not; list any you could not reach.

**Done when.** A fresh phone profile opens upright with no turn card; every screen in step 3 is screenshotted and readable
(no text under 9 px measured as above); `tests/e2e/viewports.e2e.ts` and `touch.e2e.ts` pass; a saved landscape choice is
respected (unit test on the settings load).

## 12. The hosted page is blank for ~10 s on a phone, then waits on the music (Small–medium, any model)

**Evidence.** `npm run hosted` writes one self-contained HTML file (`scripts/single-file.mjs`). Measured on a phone profile
(844×390, 4× CPU slowdown):
- **No loading screen.** The single file writes its own `<body><div id="app">` and drops `index.html`'s `#boot` loading
  screen, so the page is an empty dark gradient until the whole file has arrived and the module script runs: ~10 s on fast
  4G (9 Mbps), ~36 s on slow 4G (1.6 Mbps).
- **The music is three quarters of the page.** The file is 6.1 MB (4.15 MB gzipped); without the music it is 2.0 MB
  (1.05 MB gzipped), which reaches the menu in 6.5 s / 14.8 s on the same links. The track is a 3:12 loop at 128 kbps
  stereo (3.08 MB); at 96 kbps it is 2.31 MB, at 64 kbps 1.54 MB. `boot.ts` also holds the menu until the music has
  decoded (up to 25 s).

**Do.**
1. `scripts/single-file.mjs`: carry `index.html`'s `#boot` block (its inline `<style>` and markup) into the single file's
   `<head>`/`<body>`, inlining the boot logo as a data URI if it is small, else showing the title as text. Until `boot.ts`
   takes the bar over, animate it as an indeterminate bar in CSS, so the page shows life during the download.
2. Music for the hosted build only: encode the track at 64 kbps (`ffmpeg -i smoky-shuffle.mp3 -b:a 64k`), commit it as
   `src/assets/audio/smoky-shuffle-64k.mp3`, and have `single-file.mjs` inline that copy instead of the full one. The desktop
   app keeps the 128 kbps file. **The owner listens to both** before this ships; if 64 kbps sounds wrong, try 96 kbps.
3. On the web (not inside the desktop app), let `boot.ts` show the menu without waiting for the music to decode; start the
   music when it is ready. The desktop app keeps waiting for it (it exists there to avoid an audio-engine stall).
4. Add `scripts/hosted-load-probe.mjs`: serve the built single file and report time to first paint and time to the menu
   under 9 Mbps and 1.6 Mbps with a 4× CPU slowdown (Chrome DevTools Protocol `Network.emulateNetworkConditions` and
   `Emulation.setCPUThrottlingRate`). Record before/after numbers in the commit message.

**Done (see the status note at the top).** `scripts/hosted-load-probe.mjs` is the probe; the web boot hold is 1.2 s (the app keeps 4 s).

**Done when.** The loading screen shows within ~1 s of the first bytes on the throttled profile; the single file is under
4.2 MB (64 kbps) and the probe's time to menu drops by at least a third on both links; the desktop build is unchanged.

## 13. Toasts stack over the controls you need (Small, any model)

**Evidence.** Tips (8 s), achievements and unlocks all appear bottom-left (`#toast-root` in `style.css`, up to three at once).
In a normal first run they cover Burn after the first Tally (an achievement and the "speed up" tip together). At the start
of a Night, an achievement, an unlock and a tip stack three high over Tallies, Burns, the Purse, the Tithe and the
Fortunes. They are on top (`z-index: 250`), so a tap on Burn underneath hits the toast. On the game-over screen they cover
the Statement of Account and "Run details", and a queued tip that no longer applies ("A Collector round: one rule is bent…")
shows there. Meanwhile the play screen's right column is empty below the Tonight card on every round.
(The first audit dropped "tips over Burn" as minor; the stacking and the stale tips are new evidence.)

**Do.**
1. Play screen: anchor `#toast-root` in the right column's empty space (below the Tonight card, above the hand bar). Other
   staged screens: top right, under the icon bar. Phones keep their current top placement.
2. At most two toasts at once on the staged layout (`maxToasts` in `main.ts`); the rest queue.
3. Give each hint the screen it belongs to (`play`, `shop`, `pack`…) when it is queued in `hint()`, and drop it from the
   queue if that screen has gone by the time its turn comes.

**Done when.** Screenshots at 1280×800 and 1920×1080 of the first Tally, the start of Night 2 (achievement + unlock + tip)
and the game-over screen show no toast over a control or the statement; a unit or e2e check covers the stale-hint drop;
`flicker`, `steady` and `viewports` e2e pass.

## Checked and dropped in the second audit

- **Performance on a slow device.** With a 4× CPU slowdown a full Tally runs at a median 16.7 ms a frame (60 fps) with one
  frame over 50 ms in 385; idle play holds 60 fps with three slow frames in 120.
- **Dead code.** No unused source files; the unused exports knip reports are test hooks and constants exported for tests.
- **Browser-test time (17–19 min in CI).** Each of the 17 test builds takes 2.7 s; the time is the tests playing real
  animations. It slows development, not players.
- **Balance curve.** Runs end mostly on Nights 6–8 (Debt 1: 0 deaths on Night 1, 1 on Night 2); the bot's 1% at Debt 6 and 0%
  at Debt 8 says more about the bot than the game. No change without real-player data.
- **"Begin Night 1" in the market after Dusk.** A false alarm from a shortcut in my script; through the real payout the
  button reads "Into Midnight" (`views-game.ts` `nextLabel`).
- **Small secondary labels on desktop** ("Trinket · common", 9.5–10 px at 1280×800). Secondary text under a large name and
  art; readable at desktop distance.
