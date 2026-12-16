# Dialogue audit: does each line fit the player's situation?

Scope: every line a character says: the Moon (`moon-talk.ts`, `moon-lines-more.ts`, plus `reckoning-talk.ts`), Wilbur
(`merchant-talk.ts`, `merchant-lines*.ts`, `merchant-story.ts`, `merchant-gags.ts`, `merchant-collector-more.ts`),
Glim (`glim-talk.ts`, `glim-lines.ts`) and the Collectors (`collector-lines.ts`, `collector-exit-more.ts`).
About 2,300 strings in 278 pools (most of them the Collectors' exit pools, Wilbur's per-Collector and per-Satchel pools, and story beats).
Rationing how often they talk, portrait art and game rules were out of scope.

## How the gating works

A line that assumes something carries a tag prefix: `[[runs1]] Back for more? Wonderful.` (several tags are comma
separated, `!` negates). `splitTags` (`src/ui/dialogue-gates.ts`) strips the prefix when a pool is built, so the exported
pools stay plain strings, and keeps the tags beside each line. The shuffle bag (`shuffle-bags.ts`, `deal(..., ok)`) deals only
lines whose tags hold for the player right now. Every eligible line plays once before any repeats, a new bag still never opens
on the line played last, and a call that passes no context is treated as a player who has done nothing yet (the strict
default). If no line at all is eligible the pool is dealt whole rather than left silent (a test keeps that from happening).

Saved bags are lists of indices into a pool. Nothing was reordered or removed, new lines were only appended, so old saved
bags load unchanged; one that no longer fits (an index past the pool, a repeated index in a Moon bag) is dropped on load, as
before. A saved line that has since become ineligible is skipped when it comes up, never played.

| Gate | Holds when | Used for |
|---|---|---|
| `runs1` / `runs3` | 1 / 3 or more runs finished (the run just ended counts, on its own screens) | "again", "back for more", records, "your trophies" |
| `losses1` / `losses2` | at least 1 / 2 runs lost | "the history of your losses", "short again" |
| `wins1` | at least 1 win | "your wins are in here" |
| `trained` | at least one lesson done | "back to class" |
| `returning` | Wilbur has opened 2 or more markets | "Back again!" |
| `glimMet` | Glim has made 2 or more offers | "Welcome back" |
| `early` / `late` | Night 3 or earlier / Night 6 or later | "Brief, but brave", "already out of road" |
| `dusk` | the run is at Dusk (hour 0) | "Dusk again" |
| `reckoning` | the run in hand is the Reckoning | the Reckoning-only Continue lines; `!reckoning` keeps Night counts out of it |
| `near` / `far` / `bust` | the run had at least 0.6 / under 0.5 / at most 0.15 of what was asked | "so close", "did not even have to try", "you spent it all" |

## What each pool is, where it plays, what it assumes

State available to the picker: the profile (`runs`, `wins`, `furthestNight`, `lessonsDone`, `reckoningWon`, `reckoningLosses`,
`wilbur.visits/spent/told`, `glim.seen/taken/won/told`, `history[0]`), and the run (Night, hour, gold, Satchel, seed, the
Collector next).

### The Moon (`moon-talk.ts`, `moon-lines-more.ts`)

| Pool | Where it plays | What its lines assume | Problem lines | Fix |
|---|---|---|---|---|
| `continue` (31) | Main menu, pointing at Continue. | A saved run: its Night, hour, whether it is the Reckoning. | `Night {n}` lines (6) and "Dusk again" are wrong when the saved run is a Reckoning (its "night" is 8 and the hours are The Principal, The Vig, The Penalty); "Dusk again" is also wrong at Midnight or the Collector's hour. | Night lines `[[!reckoning]]`, Dusk `[[dusk,!reckoning]]`; 4 new `[[reckoning]]` lines. |
| `new` (29) | Menu, New Run. | Mostly nothing. Some assume you have played: "Back for more?", "Another run, another chance to disappoint me", "New satchel, same old interest rates", "Begin again", "Ready to owe me something new?", "Another satchel, another solemn promise", "New run. Same Moon. Same math." | 7 lines, wrong on a first launch. | `[[runs1]]`. A newcomer gets `firstLaunch` here anyway. |
| `daily` (25), `weekly` (22) | Menu. | Nothing about history. Clock claims: "expires at midnight", "Midnight resets everything", "The daily ledger opens at midnight". The Daily turns over at 00:00 UTC, not the player's midnight. | 3 lines. | Reworded to say "with the day", "with every new seed". |
| `challengesLocked` (22) / `challengesOpen` (22) | Menu, Challenges (locked until Night 4 is reached). | "Night 4" matches `CHALLENGE_UNLOCK_NIGHT`. | None. A test keeps the number in step with the constant. | none |
| `training` (27) | Menu, Training. | "Eight lessons" matches `LESSONS.length`. Nothing assumes a lesson done. | None. | 2 new `[[trained]]` lines for someone who has done a lesson. |
| `collection` (23) | Menu, Collection. | Something unlocked: "Pretty things you have earned", "Look how little you've unlocked", "A museum of your near-misses", "Your trophies", "Admire your hoard", "Every item you have unlocked", "Every Spirit here once cost somebody a night", "Everything you've found", "A fine collection", "A shelf of things you have earned", "Everything I let you keep". | 11 lines, wrong with nothing unlocked. `You have collected quite a lot` also assumes a lot. | `[[runs1]]`, and `[[runs3]]` for "quite a lot". |
| `records` (25) | Menu, Records. | Runs, losses, wins, a best run, an average. "Averages are cruel. Here is yours." played on the very first launch, with no average. | "Averages are cruel", "Your record is...", "Every night you survived", "Your best run is in here", "Look at those numbers", "Every number a small tombstone", "Here lies every run you ever started", "Your history, in tidy columns" (`runs1`); "history of your losses", "Every run you've lost" (`losses1`); "Your wins are in here" (`wins1`); "A long record", "You have done more than you remember", "Page after page of you" (`runs3`). | Tagged, 14 lines. |
| `rules` (25) | Menu, Rules. | Nothing, except "A quick refresher, for the forgetful". | 1 line. | `[[runs1]]`. |
| `paid` (18) | Menu, 40% in place of 7 other items, once the Reckoning is won. | The Reckoning is won (Glim's page torn out, Wilbur's wreck deeded). That is exactly when it is chosen. | None. | none |
| `firstLaunch` (12) **new** | Menu, for a player with no finished run and no run in progress: the first line of the launch, whatever is pointed at, and every line for New Run, Records and Collection. | Nothing. A test bans "again", "last time", "record", "win", names of other characters. | n/a | See "New lines". |
| `failCollector` (27) `failHour` (27) `failTithe` (25) `failBag` (24) `failEarly` (15) `failLate` (15) | Lost-run screen, one line per run (kept on `run.stats.quip`). Early at Night 2 or less (40%), Late at Night 7 or more (40%), else by cause. | The run fell short by how much, which Night, how many runs were lost before. | "So close", "I'd call that a rounding error", "You wove well. Just not well enough", "Close doesn't count", "You were so nearly sufficient", "A good attempt against {boss}", "You met {boss} halfway" claim the run came close. "{boss} did not even have to try", "a little out of your range", "So many lines you could have drawn" claim it did not. "Night {n}. Brave. Brief" and "already out of road" are wrong on Night 6 to 8. "Short again" assumes an earlier loss. "You spent it all", "A purse emptied on trinkets", "A full Loom and an empty purse" assume an empty purse after a tithe miss. | Tagged `near` (7), `far` (3), `early` (2), `losses2` (1), `bust` (3). The fail screen now passes the ratio of what the run had to what was asked, the Night, the hour and the profile. |
| `firstLoss` (8) **new** | Lost-run screen, for the first finished run when it was lost. | Nothing. | n/a | See "New lines". |
| `winBase` (23) `winHard` (15) `winDaily` (14) `winHerself` (12) `winEclipse` (11) `winBlood` (11) | Win screen, one line per run. | The debt was paid. "ledger" is now a real mechanic that only the Reckoning closes. The Daily pools talk about the clock. | "The ledger is closed. I may need a moment." and "The ledger shows a zero" (a lone win does not close the ledger). "Paid before the day is out", "Come back at midnight", "repaid by dusk", "Paid before midnight" (UTC midnight, and nothing says what time the player started). | Reworded 2 + 4. |
| Reckoning (`reckoning-talk.ts`, 161) | During the Reckoning (the Moon's three rounds). | Past Reckonings. | None: `reckKey` already picks `openAgain`, `openRematch`, `winAgain` from `reckoningLosses` and `reckoningWon`. "First, the principal. Again." means counting the money twice. | none |

### Wilbur (`merchant-*.ts`)

| Pool | Where it plays | What its lines assume | Problem lines | Fix |
|---|---|---|---|---|
| Story beats (13), `chat0` to `chat4` | Arrival, when `dueBeat` says one is due; pokes. The chat tiers open by beats told. | Each beat is paced by markets visited, gold spent, wins and the Reckoning (`due`). Tier 3 chat is only open after the offer beat, which needs a win; tier 4 only after the Reckoning is won. | None. | none |
| `greet` (stranger, under 8 markets) | Arrival, when no beat or gag is due. The very first market always tells the introduction beat. | A market seen before. | "Back again! The Moon says customers are a privilege." | `[[returning]]`. |
| `greetRegular` (8 to 44 markets) `greetFriend` (45 and over) | Arrival. | Many markets visited. Guaranteed by `relationship()`. | None. | none |
| `greetFirst` | First market of a run (Night 1, Dusk), after the first-ever one. | A run before this one ("Night one *again*", "Another run begins"). | 2 lines. | `[[runs1]]`. |
| `greetAfterLoss` / `greetAfterWin` | First market of a run, when the last run in `history` was lost / won. | The last run's result. Picked from `history[0]`. | None. | none |
| `greetDaily`, `sat:<id>` (Satchel pools), `greetWagerWon` / `greetWagerLost`, `greetBoss`, `boss:<id>`, `evo:<id>`, `greetRich` (25 gold or more), `greetBroke` (2 or less), `greetLate` (Night 6+) | Arrival, picked by the situation (daily run, Satchel, Glim's wager just settled, Collector next, purse, Night). | The situation named. | None. The rules each `boss:` line describes were checked against `bosses.ts`. | none |
| `buy*`, `reroll*`, `broke`, `full`, `sell`, `erase`, `packPick`, `packSkip`, `tossHeads` / `tossTails` / `tossPass`, `spentOut`, `soldOut`, `buyback`, `lostLegend`, `leaveEmpty`, `browse` | Market events: each ware bought, reroll, skipped pack, Glim's Toss closing. | The event itself. | `sell`: "I remember this one. I sold it to you for more" (items also come from packs and rewards). | Reworded: "I know this one. I would have sold it to you for more." |
| Running gags | Run-long, by Night, staged in order. | Earlier stages of the same run. Held by `pickGag`, which tells the stages in order. | None. | none |

### Glim (`glim-*.ts`)

| Pool | Where it plays | What its lines assume | Problem lines | Fix |
|---|---|---|---|---|
| Story beats (13) | On an offer, when `dueGlimBeat` says so. Paced by offers seen, wagers taken, beaten, flips, wins, Reckoning; two beats are skipped once the Moon is beaten. | Their own progress. | None. | none |
| `pitchFirst` | His first offer of a run (Night 2, Dusk), 60% of the time. | A run before: "Welcome back. I kept your spot." If it played on the first offer ever, he would greet a stranger as a regular (the introduction beat happens to take that slot, so it was luck, not design). | 1 line. | `[[glimMet]]` (he has made 2 or more offers). |
| `pitchRunLost` / `pitchRunWon` | First offer of a run, when the last run was lost / won. | The last run's result. | None. | none |
| `pitchAfterPass` / `pitchAfterWon` / `pitchAfterLost` | Offer, after his previous offer this run was passed / won / lost. | Same run, previous offer. | None. | none |
| `pitchBoss`, `pitchRich`, `pitchBroke`, `pitchLate`, `pitch`, `pitch:<kind>`, `won`, `lost`, `won:<kind>`, `lost:<kind>`, `tossOffer`, `tossHeads`, `tossTails`, `chat`, `chatDone` | By hour (Collector next), purse, Night, wager kind and result. | The situation named. The wager kinds are the five that exist (`WagerId`); no removed wager is named. | None. | none |

### The Collectors (`collector-lines.ts`, `collector-exit-more.ts`)

| Pool | Where it plays | What its lines assume | Problem lines | Fix |
|---|---|---|---|---|
| `<id>` (3 to 15 lines each, 28 Collectors), `<id>:close`, `<id>:crushed` | The "Collector paid" sheet after each Collector, and the final win. `close` when paid with the last Tally, `crushed` when paid twice over. | That this Collector was just sent home. Forward-looking "next time" and "I will be back" are fine. | A few assumed an earlier meeting: "You always did see too much" (Fog), "I shall row home empty. *Again.*" (Ferryman). | Reworded. A Collector met for the first time no longer hears an old acquaintance. |

## New lines (first launch, first loss)

- **`firstLaunch` (12 lines, the Moon, main menu).** The first thing a fresh profile hears, whatever is pointed at, and everything
  said about New Run, Records and Collection until a run is finished. A run in progress counts as played. Welcomes, sets up
  the debt (eight nights, a tithe each, a Collector at the end of each, three tiles make a line), mentions the free lessons, and
  assumes nothing. Examples:
  - "Ah. A new face. Sit. You owe me money, though we have not been formally introduced."
  - "Eight nights, a tithe each, and a Collector waiting at the end of every one. That is the whole arrangement. I find it charming."
  - "Take your time. The market never closes, and neither does my account of you."
- **`firstLoss` (8 lines, the Moon, lost-run screen).** Played when the run just lost was the first one ever finished. Example: "Do
  not look so stricken. Everyone loses the first time. Many lose the second time too. I am very fond of those."
- Wilbur and Glim need no pool of their own for a first meeting: both open the first market and the first offer with their
  introduction beat (`introductions`, `due` from the first visit / first offer), which already assumes a stranger.

## Not gated, and what I would do about it

- `failTithe` lines about "spending it all on trinkets" cannot tell a player who bought trinkets from one who never reached the
  Market. `bust` (gold at or under 15% of the tithe) catches the worst of it. Gold spent this run is not in the data the screen
  has; passing it would let the three remaining "you shopped" lines be tagged properly.
- Time of day. Nothing in the game knows the player's clock, so I removed the claims (midnight, dusk, "before the day is out")
  instead of gating them. Wilbur and Glim's "evening" / "good night" are in-world and left alone.
- A Collector met before. The game keeps no per-Collector meeting count (`seen.bosses` is for the Collection page), so the
  two lines that assumed one were reworded. If a count is ever added, "Again." and "You always did" lines can come back with a gate.
- Candidates to cut or rework later (not done): Glim's "Wilbur? A statistical outlier" chat line and the `chat` mention of the Thief assume Wilbur and the
  Thief have been met, which is true in nearly every run that gets that far but is not checked.

## Tests

`tests/dialogue-gates.test.ts`: tag parsing and the unknown-tag error; every gate holds where its `yes` sample is and fails where its
`no` sample is; every tagged line in every pool (all four voices) is held back when any one of its tags fails and plays when they all hold;
the specific lines found here sit behind the named gate; every line in every pool is reachable from some player state; every pool has
something to say to a newcomer; the bag deals only eligible lines, plays all of them once before repeating, never opens on the last
line, loads old saved bags, ignores ones that do not fit, skips a saved line that has become ineligible, and opens a line up again when
its gate opens; a fresh profile's first menu line (any item) comes from `firstLaunch`, and not once a run is finished or in progress;
`firstLaunch` assumes nothing; `firstLoss` plays on the first loss only; no pool names a removed mechanic; the Daily lines make no
clock claims; the Challenge unlock Night and the lesson count in the Moon's lines match the game.
