# Debt to the Moon

A night-market roguelike of tiles, lines and lunar debt. Place tiles on a 3×3 Loom, score every row, column
and diagonal as Chips × Mult, collect trinkets, and pay the Moon's tithe before dawn.

Inspired by Balatro, CloverPit and Dungeons & Degenerate Gamblers, with its own core mechanic: spatial
tile placement where one tile can count toward up to four scoring lines at once.

**v0.2 adds:**
- **Spirit Tiles:** 32 named tiles with abilities, in 4 rarities, with 6 trigger types and 9 impact types. You can buy, merge, upgrade and sell them.
- **Editions** (Silvered, Lacquered, Moonlit, Umbral) on tiles, spirits and trinkets.
- **Run options:** 7 unlockable Satchels and 6 Debt levels.
- **Persistence:** run save/continue, Endless mode, Records and a Collection.
- **Training Grounds:** 8 guided lessons, available from the main menu at any time.

**v0.3 adds permanent unlocks**, like Balatro's deck and joker unlocks:
- Winning with a satchel unlocks the next one. There are 13 satchels in total, 6 of them new.
- Milestones unlock 10 locked Spirit Tiles and 4 locked trinkets. Until then, they never appear in the market.
- Each satchel shows a ☾ sticker for the highest Debt you have won with it.
- An Unlocks tab in the Collection lists every condition with a progress bar.

**v0.5 adds deeper layers:**
- **Fortunes:** 21 one-shot consumables. Use them on tiles in your hand to enhance them, dye them, stamp seals or copy them, or use them to level patterns, gain gold, or get an extra Tally.
- **Booster packs:** two pack stalls in the Night Market. There are Fortune, Tile, Star and Spirit packs, and Big versions with more choice.
- **Wax Seals:** Vermilion, Gold, Jade and Indigo, a third tile modifier alongside enhancements and Editions.
- **New content:** 16 new Spirit Tiles (48 in total), 5 new Collectors that counter specific builds, and 6 new trinkets.
- **Unlocks:** 5 new unlock conditions.
- **Training:** an 8th Training lesson.
- **Live projection:** the left panel shows what the Loom would score if you tallied now. Hover an empty cell with a tile picked to preview that placement: the tile leaves your hand, so an Iron tile or a held Spirit stops counting. What you will draw in its place is not told.
- **Phone layout:** on portrait phones, a compact status strip sits above a full-width Loom, with the hand pinned to the bottom.
- **Run recap:** the end screen charts your score against each round's debt. It also breaks your best Tally down line by line, shows your final bag, and says exactly why the run ended (for example, which tiles the Ink Thief silenced).

**v0.6 adds:**
- **Daily Moon:** one seed per day, the same run for everyone, with your best result for each day.
- **Final Collectors:** Night 8 brings the Moon Herself, the Eclipse or the Blood Moon.
- **28 new trinkets** (62 in total), including trinkets that react to Burns and bag size.
- **A fuller right panel:** tonight's three rounds with their debts, the Collector, the dawn tithe, and your satchel, debt and seed.
- **Wording:** each Night now has three *rounds* (Dusk, Midnight, the Collector). These were called hours before.
- **Fixes:** Reset progress now asks for confirmation inside the game, so it works on the shared link. The Tax Man is a little easier.

**v0.7 adds:**
- **32 new Spirit Tiles** (80 in total), including spirits that care about which cell, row or column they sit in, spirits that work from your hand, and four new legendaries.
- **Achievements:** 32 of them in five groups (progress, scoring, building, Collectors, collection), with a toast when you earn one and an Achievements tab in the collection.
- **The Moon ledger:** each cleared round lights one of 24 dots, coins fly from your score to the Moon, and the Moon waxes from new to full over a winning run. The title mark shows the current phase too.
- **Touch drag-and-drop:** drag tiles from your hand onto the Loom on a phone, with a ghost tile, a highlighted target cell and a live score preview.
- **Fortune animation:** a used Fortune flies to its target tile, which flips to show the change.
- **Quieter toasts:** a burst of unlocks and achievements now queues (at most 3 at once, or 1 on a phone, shown at the top).

**v0.8 adds:**
- **Charters:** one-time upgrades that last the whole run, like Balatro's vouchers. The Night Market's Charter Office offers one Charter each Night, and it stays through rerolls. There are 12 pairs (24 Charters): hand size, Burns, Tallies, interest, cheaper or free rerolls, extra stalls, Spirit slots, double Constellations, cheaper packs, Editions, Fortunes and a lower tithe. A tier-2 Charter appears only after you own its tier-1.
- **A new achievement,** By Royal Charter (33 in total).
- **Fix:** the Night Market no longer runs off the side of phone screens.

**v0.9 adds:**
- **Challenges:** six fixed-rule runs, unlocked by reaching Night 4: Ashless (no Burns), Spirits Only (no trinkets), Paper Moon (patterns never level), Penny Pincher (no interest, start broke), Glass Loom (every tile is Glass) and Fortune's Fool (more Fortunes, smaller hand). Wins are kept in Records.
- **Skip Tags:** skip Dusk or Midnight before doing anything in it, giving up that round's pay and market for a Tag (10 kinds: gold, Fortunes, pattern levels, Gilded tiles, seals, double interest, free market items, free rerolls, a cheaper Charter, a free Spirit Pack).
- **5 new Collectors** (23 regular, 3 finales): the Parrot (a repeated pattern pays half, then a quarter), the Miser (the debt grows with the gold you carry in), the Hawker (tiles fill the Loom in reading order: you choose the tile, not the cell), the Juggler (bigger hand, one fewer Tally) and the Star Eater (your best pattern drops to level 1).
- **A gentler Debt 1:** Collector rounds on Debt 1 are 20% lighter. Debt 2 and up are unchanged.
- **Night Market redesign:** select a card to see what it does, then buy. Trinkets and Spirits are framed by rarity, booster packs look like foil packs, the Charter is gilded, and your Spirit Tiles sit on a slate table.
- **Pack opening:** choose a card, then use or keep it, with Fortune targets dealt underneath.
- **Paced scoring:** each Tally starts slow and speeds up, with a pause before trinkets fire and the trinket's name shown as it triggers.
- **Music:** a recorded theme, "Smoky Shuffle" (removed in v0.28.0), on a seamless loop. It went muffled and woozy when a run is lost.
- **Daily Moon leaderboard** on the shared playtest page, on Records and on a Daily Moon's end screen.
- **3 new achievements** (37 in total): win a Challenge, win all six, skip 3 rounds in one run.
- **Automatic diagnostics:** errors, stutters, flickers and crashes are logged with context and sent to the developer's private playtest store (see `docs/diagnostics.md`).
- **Version label** on the title screen (also attached to playtest feedback), e.g. `v0.9.0 · 2026-12-02 · abc1234`.
- **Desktop and controller groundwork:** a Tauri wrapper (`npm run desktop`), bundled fonts, and full gamepad support.

**v0.9.x (up to v0.9.29, 2026-12-05):** since v0.9.0 the game has been shipping as a desktop app and has had a full look pass:
- **Pixel look:** tiles are pixel sprites with pixel suits, the UI chrome is "Notched" (flat fills, a 2 px outline with cut corners, hard drop edges, buttons with a lip that presses down), item art is pixel art, and the stage scales in whole steps (the **Sharp pixels** setting, on by default). The pixel one-line logo heads the title screen. See [docs/design-language.md](docs/design-language.md).
- **Settings window:** one sheet with three tabs (Sound & play, Display, Accessibility), reachable from the main menu and the pause menu.
- **Accessibility:** Motion (Full / Reduced / Off), colour-vision modes (red–green, blue–yellow), High contrast, a Plain font (Atkinson Hyperlegible), rarity marks on every rarity-coloured card, "Tap first" inspecting, and Hover labels (short labels on buttons under a resting mouse, off by default).
- **Booster packs** are lucky-bag packets with a shake-and-flash opening whose strength scales with the best rarity inside.
- **Spirit Shelf and Grand Shelf Charters** (+1 Spirit slot each; 24 Charters in all). Spirit Tiles now sit in the **top bar** beside the Trinket rack on every screen.
- **Two more Collectors:** the Funhouse (the Loom turns over after every Tally) and the Masked Guest (Spirit Tiles wear false faces in hand until placed): 25 regular Collectors and 3 finales, 28 in all.
- **Steam Deck and controller:** X and Y swap on controllers with a non-standard layout, the D-pad walks settings rows, the Night Market uses the extra room on a 1280×800 screen, and item descriptions show only while an item is held (touch) or selected with A.
- **Touch and phones:** forgiving taps on tiles, tap or click a special tile to read it (it stays open until you click elsewhere), and a viewport test suite (`npm run test:e2e`) that drives the game at phone, tablet, desktop and Steam Deck sizes.
- **Desktop app:** installers for Mac, Windows and Linux on the releases page; installed copies check for an update on launch and show download progress. See [docs/desktop.md](docs/desktop.md).

**v0.10 to v0.13 add:**
- **The Reckoning (v0.10):** every win adds interest to the Moon's ledger, plus a stamp the first time a Satchel wins. Once the ledger is full, a Night 8 win can lead to a three-round duel with the Moon herself (The Principal, The Vig and The Penalty), each round with its own animated Loom and the Moon talking throughout. Beating her unlocks **The Usurer**, a legendary Spirit Tile (81 in all), four secret achievements (41 in all) and a PAID IN FULL stamp on Records.
- **Practice seeds:** type `@FOG`, `@MOON`, `@RECKONING` and so on as the seed to jump straight to a fight. Nothing is recorded.
- **The debt box (v0.11):** a pixel scale behind the score levels as you pay the round, and breaks if you overpay by far. Chips and Mult sit on two plates, and Spirit Tiles show their level on a plate.
- **Wilbur Fizzlebottom (v0.12)** keeps the Night Market's stall: a failed inventor whose homemade rocket crashed on the Moon. He reacts to what you buy, sell and reroll, chats when you poke his portrait, and tells his story across runs. 200 new Moon and Wilbur lines, and exit lines for every Collector.
- **The Funhouse** now turns the Loom 180°: every pattern reads backwards, and tiles land where you click.
- **Tally effects and sound (v0.13):** tiles drop onto the Loom with weight; a scoring line's tiles hop as the thread crosses them; ×Mult hits flash with a hit-stop; the Chips and Mult plates collide and the total rolls out on digit reels; a pixel fire burns in the plates in four tiers; gold arcs into the purse. The payout prints as a market receipt stamped PAID with a register's ca-ching. Burned tiles burn away and new ones come out of the Bag, rerolls flip like a departures board, dawn creeps in as Tallies run out, and dither wipes join the market and the Loom. Collector rounds open with an alarm, and a run's end plays out on the Loom. A full set of sound effects goes with all of it.
- **Compact layout** (most windows, Mac full screen, phones held sideways): nothing scrolls, and text steps down per screen until everything fits. What the Loom would score is written on the scale as "+N" (a grey "+0" when the complete lines make no pattern), a Tally's total stays up long enough to read, and opening a description moves nothing. A ☰ button opens the pause menu.
- **Lower tithes for Nights 4 to 8:** $10, 11, 12, 14 and 16, down from $11, 14, 17, 21 and 25.
- **Settings:** Swap X / Y buttons for controllers, and a Keyboard hints setting, offered when a keyboard is in use.
- **Under the hood:** backdrops draw on the GPU, redraws patch the page in place, and the desktop app reports diagnostics to a private store (with an opt-out) without counting quits and update restarts as crashes.

**v0.14 adds:**
- **Glim's wagers:** Glim, the Moon's bookie, takes bets. On about one Night in four his **Toss** in the Night Market before the Collector flips for tonight's tithe: heads waives it, tails doubles it. Two side bets ride on a round: **Cold Hands** (clear it without Burning) is offered before the deal, and **Call Your Shot** (your next Tally scores 1.5× what the Loom shows) during it. A won bet pays $3 to $9 with the round; a lost one adds $3 to tonight's tithe. Settings › Game › Glim's wagers turns them all off.
- **Glim, redrawn** as a gambler on tilt in four moods, with 146 new quips, a portrait you can poke and a 13-beat story across runs. Wilbur's portraits are redrawn as chunky pixel art to match the Moon and Glim.
- **More lines for everyone:** 158 more for Wilbur (with a word about Glim's wagers and the Toss), 177 more for the Moon (she remembers past Reckonings), and 196 more parting lines for the Collectors (who notice when they were paid on the last Tally or twice over). Lines cycle through saved shuffle bags, so every line in a pool plays before any repeats.

**v0.15 adds** (up to v0.15.3, 2026-12-12):
- **More of Glim's wagers:** **Over the Line** (from Night 4, finish the round at three times its debt).
- **The Tithe counter's note (v0.29.2):** hovering over it now says what Glim's wagers really add tonight: doubled after tails on his Toss, and after heads only what is still owed.
- **Fixes (v0.29.1):** on phones the Purse and Tithe stay clear of the Fortunes with extra Tallies or Burns: past a few, a counter shows one mark and its number. The words on Glim's wager card and slip stay inside their boxes. A Collector's pop-up no longer opens when the card already shows the whole rule.
- **Last Call is always paid for (v0.29.1):** won after Glim's Toss has waived the tithe, its $9 is still owed at dawn. After tails, which doubles it, the offer, the slip and the receipt now say +$18.
- **See what a Fortune does (v0.29.0):** every Fortune now plays its own effect on the tiles, patterns or gold it changes, and says the result in plain words. In a booster pack the chosen tiles step forward and change in front of you. Fortunes given by a Seal, Spirit or trinket fly to their slot, Tags show the tiles they changed, and tiles a Fortune cannot change are dimmed and say why. A press skips any of it.
- **Erase a tile, rubbed out (v0.29.0):** the tile steps forward and is rubbed away from top to bottom.
- **Fixed (v0.29.0):** after reloading with a Fortune Pack open, a Fortune used on its tiles was spent without changing the bag.
- **Night Market fixes (v0.28.2):** Wilbur stands right down to his counter at every window size instead of being cut off part-way, with the goods clear of his face. The Booster Packs' soft shadow, which looked to be making their shelf's border flicker, is gone.
- **Glim and Wilbur, redrawn (v0.28.0):** new pixel-art portraits in four moods each, always at a crisp size. Glim watches from behind his green lens and is shown whole on his wagers and the Toss; Wilbur is fresh from an explosion, dented rocket in hand.
- **Frozen pictures get reported (v0.28.0):** if the game's picture stops moving for 5 seconds while the game is still running, it says so in the diagnostics, to help find a freeze seen on a Steam Deck.
- **A new song is coming (v0.28.0):** the old theme, "Smoky Shuffle", is gone, and the game plays only its sound effects until the new song is ready. The Music button and setting stay, but do nothing for now.
- **Pure Thread (v0.27.0):** a fourth secret Loom pattern, 1 to 9 once each in a single suit, in any order: +60 Chips, +6 Mult, then ×2. Making one earns its own secret achievement, Cut from One Cloth.
- **Win screens, room for every word (v0.26.2):** on small screens the Moon's speech bubble is as wide as the board under it, so her longest lines take one row. The Endless Week and Daily Moon win screens can no longer run past the bottom, and a crowded win screen in a small window keeps its text full size.
- **Hover labels (v0.26.1):** the short labels on buttons, such as "Hear Wilbur", no longer pop up under a resting mouse or stay up over an open booster pack. Settings > Accessibility > Hover labels brings them back, in the game's own box.
- **Spirits, tidied (v0.26.0):** in the market your Spirit Tiles are back in framed slots, without the shelf. In a round they fold into a Spirits button that lists each one and what it does, so on phones the trinkets keep their size and the Loom sits higher. The market's Bag has its own button in place of the Pockets drawer.
- **The smallest phones (v0.25.2):** on upright phones under 640px tall, such as 320x568, the whole Loom shows above the hand too, with the trinkets and Spirits on one row that opens with a tap. During a Tally the backdrop dims with the panels, and the total lands in the score's place. In the desktop app, the update check at launch keeps trying for 10 seconds, a failed update says why and offers Try again, and Check for updates is in the main and pause menus.
- **Fits every phone (v0.25.1):** on upright phones the whole Loom shows above the hand, large hands overlap instead of running off the screen, and a crowded rack opens at finger size with a tap. The score preview is what the tile really scores there, and says when placing it loses points. Tiles a Collector hides stay hidden in the preview, the Fortunes and the count. Saving a picture in the desktop app opens a save window. Erasing a tile works from the keyboard, and Glim's Toss fits small phones.
- **The night market (v0.25.0):** rounds and the market stand in a pixel-art street under lantern light. The street gets later from Dusk to the Collector, and each Night has its own weather. After your first win, Settings > Display offers Backdrops: weather, the Collectors' paintings, or a shuffle of the paintings you own. The Loom's tiles are bigger, trinkets hang on pegs, Spirits stand on a shelf, special tiles catch the light, a cloth curtain covers scene changes, and New Run's satchels are redrawn. After a win you can print the run as a picture. Trinkets, Spirits, market goods and packs all work from the keyboard, and a held key no longer buys, upgrades or sells twice.
- **A round that fits (v0.24.3):** on an upright phone the pattern names above the Loom show whole, clear of the frame. On small screens the run's cloth stays in view under every Collector's rule, however long.
- **A quieter main menu (v0.24.2):** the title screen is one plain column again: the logo, a small Moon with a line to say, and the menu with short notes. The saved run shows as eight small moons on Continue.
- **The polish pass (v0.24.0):** a new title screen (the market at night under a large Moon), New Run as a cabinet of lit niches, and the Collection as a cabinet with full lists for Unlocks and Achievements. Wilbur has a proper stall, with goods on his counter. Collectors make an entrance that shows their whole rule. The count happens at the Loom, its total lands on the scale, and a hit shakes the screen by its share of the debt. Every run weaves its own cloth, kept in Records. Text comes in five sizes on every screen.
- **Collector backgrounds (v0.23.0):** every Collector, and each of the three Reckoning rounds, has its own painted, moving scene behind the Loom. A device that can't draw them shows the older, plainer scene instead.
- **Score previews are off by default (v0.22.2):** the scale no longer shows a "+N", and the plates stay at 0 × 0 until you Tally; the owed number climbs as the Tally plays. Settings > Accessibility > Score previews brings back the tile "+N" and the live Chips × Mult.
- **Last Call (v0.22.0):** when a round runs out of Tallies short of its debt, Glim now and then (once a run, never while another wager is in play) offers one more Tally against a debt marked up to four times the shortfall. Pay it and the run goes on with tonight's tithe $9 higher; pass or miss and the run ends.
- **Stake wagers:** **Spirit's Due** puts up a Spirit Tile, and a win levels it up as if a twin had merged in. **Trade Up** puts up a trinket on clearing the round with your first Tally, and a win swaps it for a better one. Lose either and Glim pockets the item.
- **Glim's kit:** seven wager items unlock the first time you win a wager: Notched Stick, Hand Warmer, Peeking Glass, The Slip Runner, Marked Coin, and the Charters Glim's Book and Glim's Favour.
- **Glim is rarer:** he turns up on about half the Nights and never posts the same kind twice running. Call Your Shot now asks for 2× what the Loom shows.
- **v0.15.1, when Glim comes:** random within chunks of the run (Nights 2–3, 4–5 and 6–8 each see him at least once), with a memory: each sighting, his Toss included, makes him a little less likely soon after. About 4.3 visits a run, every Night in about 1 run in 200, a rare Midnight visit on Night 1, and a wager whose moment never came is made up on a later Night. Two new kit items: the **Calling Card** (Glim is more likely to turn up each Night) and the **Bookie's Whistle** (he makes an extra visit). All of Glim's kit now has art.
- **v0.15.1, the Daily Moon for everyone:** the Daily follows the UTC day (and the server's clock where it can reach it), so every player on every device gets the same seed at the same moment, and the menu says when the next one rises. The desktop app now has a shared **Daily Moon leaderboard** on Records and the Daily's end screen: ranks, Today and Yesterday, a random name you can change, and a switch to stop posting. A result made offline is sent later.
- **v0.15.1, share codes:** a run's code (`K7P2QXM-AABAUN`) carries its seed with its Satchel, Debt, Challenge and unlocks, so a friend who pastes it into New Run plays the same run. Copy one from Run details, the pause menu or Records › Recent runs.
- **v0.15.2, the payout fits the window:** in a windowed Mac app the payout sheet no longer scrolls: receipt lines stay on one row, and on the compact stage the Collector's sheet sits beside its receipt. The Toss offer drops its line of rules, and Glim's Book, the Calling Card and the Bookie's Whistle say what they do without the rules for when Glim comes.
- **v0.15.3, two challenges about Glim:** **Closed Book** (Glim never turns up: no wagers, no Toss and none of his kit) and **On the Hook** (start with Glim's Book; every wager he posts must be taken and every Toss flipped, with no Pass and no "Not tonight"). The Challenges screen fits all eight without scrolling, and On the Hook, Spirits Only and Closed Book have new icons.

**v0.21 adds** (2026-12-16), a simpler Night Market:

- **Fewer things at once, laid out like Balatro's shop:** two mixed slots (each rolls a trinket, Spirit Tile, tile or Constellation, with a ribbon saying which), two booster packs and this Night's Charter. Reroll redraws the two slots only.
- **Constellations join the slots**, so a pattern upgrade can turn up on a reroll as well as in packs.
- **Wilbur speaks when you tap him** (a gold ring says he has something new), and the Bag moves into a Pockets drawer.
- **Includes v0.20.1 and v0.20.2:** the Tally counts up at twice the pace at Normal speed, and Game speed tops out at 3×.
- **v0.21.1 and v0.21.2** (2026-12-17): a lost run's last Tally shows as spent as soon as the round ends, and the Tallies and Burns rows drop their "none left" label (the empty sockets say it).

**v0.20 adds** (2026-12-16), a tenser start, fairer prices and characters who know you:

- **A new difficulty curve:** Nights 1 to 3 ask for more (Night 1 Dusk 3,900, was 2,000), so the first Tally pays a round about half the time instead of nearly always, and the later Nights are re-measured to match. Runs now tend to end on Nights 4 to 6 instead of piling up on Nights 7 and 8. The Reckoning scales from Night 8 and is heavier too.
- **Cheaper Spirit Tiles:** commons $2–3, uncommons $3–4, rares $5–6, legendaries $6–7 (upgrades and sell prices follow), and the Spirit Pack is $5. They were priced so high that buying one usually cost a run more than it gave.
- **Cheaper Charters:** tier 1 is $8 (was $10); five little-used pairs are $6 and $9. Tier 2 stays $12.
- **Lines that fit the moment:** the Moon, Wilbur and Glim only say what makes sense for you. A new player hears a welcome instead of remarks about past runs, and a first loss gets its own lines. 20 new lines.

**v0.19 adds** (2026-12-15), clearer modifiers, faster Tallies and a trimmed Glim:

- **Speed up a Tally:** click, tap, Space, Enter or the pad's A while a Tally plays and it runs at 4×, to the same result.
- **Modifiers you can tell apart:** the Gilt Edition is now **Silvered** (and silver), the Eclipse Edition is now **Umbral** and shows a small eclipse mark instead of inverting the tile, Ember is amber, and Lacquered keeps its red at the rim so the tile still reads. Cells a Collector closes are **barred**; "sealed" now only means a Wax Seal. The Gilt Tag is the Leaf Tag.
- **Trinket deals** have their own colours and corner badges: Bound (cream padlock), Borrowed (lime, rounds left) and Pawned (pink pawn sign).
- **Fortunes** say when they would change nothing ("Already Inked") or replace something ("Replace Glass").
- **Legendary Spirit Tiles** cost $8 and $9 (were $10 and $12).
- **Glim** offers five wagers plus the Toss: Let It Ride, Top That, One and Done and Second Wind are gone (a run saved with one riding still loads), and Cold Hands, nearly always won, comes up half as often as the rest.
- **Fewer repeats:** the Tonight card no longer repeats the tithe or the Collector's rule, and eight items that shared a name with another were renamed.
- **v0.19.1** (2026-12-16): clicking a card while a pack is opening skips the animation and selects that card, instead of leaving the first card selected.

**v0.18 adds** (2026-12-14), rule-benders and The Carousel:

- **Rule-benders**, three trinkets that change what counts as a pattern: **Skipping Stone** (Stairs and Chains may skip one number, so 2-4-6 counts), **Muddy Water** (Moons and Knots count as one suit; a Prism still needs all three) and **Loose Weave** (a line with one or two tiles adds their numbers as Chips). The line tags on the Loom read the bent rules, so what a line shows is what it scores.
- **The Carousel**, a new Collector in place of The Tide: when you Tally, the eight outer tiles ride one step clockwise round the center before the Loom is read. A gold ↻ marks the round, the line tags read the Loom after the turn, and the tiles ride round like carousel horses to a little band organ. A run saved during a Tide round still plays it.
- **Fixes:** a trinket's name tag no longer runs off the screen when the trinket sits in the first rack slot.
- **v0.18.3:** Loose Weave is gone: it almost never paid, because you seldom Tally with a gap (a run saved while holding it still loads; the trinket does nothing). On the claude.ai page, Save image on the printed Tally card now saves the card instead of doing nothing.

**v0.17 adds** (2026-12-13), the Collector rules update: eleven Collectors play differently, each with its debt re-measured so the bot pays about 95% of their rounds.

- **New rules:** the Ferryman takes the highest tile on the Loom as his fare each Tally; the Masked Guest slips two impostors into your draw (blanks on the Loom) and gives Spirits in hand a false face; the Tax Man's seal moves after every Tally; the Thief and the Blood Moon mark a random trinket each Tally; the Toll Keeper's toll rises ($2, $3, $4) and an unpaid Tally scores half; the Parrot pays half for each repeat of a pattern across the round; the Miser's debt grows 4% for every $5 you hold; the Funhouse turns the Loom over every Tally; the Tide also takes a tile from your hand; the Ink Thief only comes for a bag with special tiles.
- **On screen:** the Collector card says what the rule is doing right now (the seal, the marked trinket, the fare, the toll, impostors unmasked), the fare tile sits under an anchor, and the Parrot's markers show the share a repeat pays.

**v0.16 adds** (up to v0.16.1, 2026-12-13), the "one more run" update:

- **Evolutions:** hold a level 3 Spirit Tile and the right trinket at dawn and they fuse into one of six evolved Spirits (Avalanche Cart, Lantern Festival, Lucky Ghost, High Roller, Counting House, Tea House), with a slam-and-flash reveal. Wilbur drops hints, and the Collection shows a silhouette once you have owned both halves.
- **Engines that compound and trinkets that act:** eight new trinkets. Shard Lamp, Pocket Watch, Dawn Register and Ash Urn grow their ×Mult as the run goes (a split-flap badge on the rack counts up); Rubbing Paper copies its neighbour, Hungry Ghost eats it at dawn, Sealed Bond gains sell value, and Mooncake shrinks each Tally until it is gone.
- **New tiles:** **Lucky** (a chance at +20 Mult or $8 each time it scores, with dice) and **Iron** (×1.5 Mult while it stays in your hand, with a clang), from the Dice Brush and Iron Filings Fortunes; and **Rooted** tiles (Root Water) stay on the Loom after each Tally until the round ends, scoring +10 more Chips for every Tally they stay.
- **Secret Loom patterns:** Tapestry, Lo Shu and Full Echo, revealed line by line, and a secret achievement for finding one.
- **Pawned, Borrowed, Bound:** from Debt 3 up, some market trinkets come with a deal: Bound (can't be sold), Borrowed (half price, crumbles after five rounds) and Pawned ($1, then $1 off every round's pay). Each has a coloured frame. Trinkets you win with while Pawned are marked in the Collection.
- **Win stickers** on every trinket and Spirit Tile: the highest Debt you have won holding it.
- **A number worth posting:** Records keeps your five biggest Tallies, and any of them prints as a **Tally card** (an image sized for a post: the Loom, its lines and the number) to save, copy or share. **Endless Week** joins the Daily Moon: one seed all week for everyone, ranked by the biggest single Tally, with its own leaderboard under Records › Leaderboards.
- **Achievements:** Fused at Dawn (evolve a Spirit Tile) and Hidden in the Weave (make a secret pattern), 43 in all. Every achievement has art, and the unlock toast shows it.
- **Art:** 19 items that were glyphs now have art, and no item shows a person (Lantern Festival, High Roller, Puppet Master, Shadow Puppeteer, Masked Guest and the Juggler redrawn).
- **Fits every screen:** the market's labels no longer cut off on an upright phone (each stall sizes to its cards, packs two to a row), and the new windows (Evolution, Tally card, Records) fit from a 390-wide phone to a 2560 monitor.
- **v0.16.1, a new debt scale, rarity in the rack and tidier end screens:** the debt scale is a pawnbroker's brass scale (a stepped post, a dragon-headed beam and a bell weight) whose pan fills with up to 21 gold bars, and it breaks a different way each time, never twice running: Snap, Split, Buckle or Burst. Each trinket in the rack shows its rarity as a coloured ledge along the bottom of its slot (the colour-blind modes recolour it). The sound-effects button is a pixel speaker that dims when sound is off, like the music button. On the win screen the Moon is no longer hidden behind her speech bubble, the action buttons stay on one row (Run details moves to the foot of the statement on every end screen) and the win-stickers badge fits inside its chip.

The full design doc is in **[DESIGN.md](DESIGN.md)**.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and build static files to `dist/` |
| `npm test` | Unit tests for patterns, scoring, unlocks, Fortunes, packs, seals, accessibility and colour-blind palettes |
| `npm run test:e2e` | Browser tests: build the game and drive it in Chromium at phone, tablet, desktop and Steam Deck sizes, with touch, a controller, flicker and in-place redraw checks, backgrounds, diagnostics and the score preview |
| `npm run sim` | Quick placement-only simulator (greedy bot vs. target curve) |
| `npx tsx scripts/challenge-probe.ts` | Bot win rate for each challenge against a plain Debt 1 run |
| `npx tsx scripts/boss-probe.ts [ids]` | How much each Collector's rule cuts a typical round's score |
| `npm run build:single` | Build one self-contained HTML file (fonts, music and art inlined) |
| `npm run hosted` | Build the hosted claude.ai page from the commit that released the current version (see CLAUDE.md, "Hosted build") |
| `npm run desktop` | Run the Tauri desktop wrapper (needs Rust) |
| `npm run balance` | Full-run bot across every satchel and Debt; writes `docs/balance-report.md` (`-- --only plain --debts 1,6` for quick experiments) |
| `npm run artifacts` | Rebuild the index of every claude.ai artifact made for the game ([docs/artifacts.md](docs/artifacts.md)) from `docs/artifacts.json` |

## Controls
- **Mouse:** click a hand tile, then an empty cell (or drag it there). Select several tiles and press **Burn** to redraw.
- **Keyboard:** `1`–`9` select a hand tile · `Q W E / A S D / Z X C` place it on the grid · `B` burn (or deselect picked tiles) · `Space` tally · `P` patterns · `V` bag (tiles left to draw).
- **Gamepad** (Xbox, PlayStation, Switch Pro, Steam Deck): D-pad or left stick moves a highlight between everything on screen, `A` presses (hold it on a tile to read what it does), `B` backs out, `Y` Burns, `X` Tallies, `LB`/`RB` step through your hand, `Start` opens the rules. In Settings the highlight takes a whole row: `A` steps through its choices, and left / right pick the one on that side.

## Project layout
```
src/game/   pure game logic (no DOM): rng, patterns, scoring, spirits, editions, seals, fortunes, satchels/debts, unlocks,
            trinkets, bosses, profile (meta save), run state machine
src/ui/     views (menu, game, market, collection), tutorial engine, components, icons, audio, gamepad, art hook
src/assets/ bundled fonts, item art (file naming: src/assets/art/README.md) and music (none for now: src/assets/music/README.md)
src-tauri/  desktop wrapper
src/main.ts controller: render loop, input, tooltips, toasts and the scoring animation
tests/      vitest unit tests
scripts/    balance tools: bot.ts (full-run bot), balance.ts (report), boss-probe.ts, sim.ts
```
The game logic is DOM-free and seeded, so runs can be reproduced from a seed. It can be unit-tested,
and you can swap the renderer (for example to PixiJS) later without touching the rules.

## Shipping to Steam later
The build is a static web app with relative asset paths and bundled fonts, so it runs offline. `src-tauri/`
wraps it as a desktop app (`npm run desktop`, `npm run desktop:build`). Steam achievements and cloud saves
still need a Steamworks binding. See the roadmap in DESIGN.md, and [docs/desktop.md](docs/desktop.md) for
step-by-step setup on Windows, macOS and Linux.

## Licence

All rights reserved. The code is visible to read, but not licensed for reuse; see [LICENSE](LICENSE).
