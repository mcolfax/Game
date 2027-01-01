# Debt to the Moon — Game Design Document

> *A night-market roguelike of tiles, lines and lunar debt.*

**Status:** this document describes the live release, **v0.22.3** (2026-12-17). Counts below are checked against the code: 76 trinkets, 82 Spirit Tiles, 26 Fortunes, 26 Charters, 10 Skip Tags, 8 Challenges, 31 Collectors (25 regular, 3 finales and the Moon's 3 Reckoning rounds), 4 secret Loom patterns, 44 achievements. For how the game *looks*, see [docs/design-language.md](docs/design-language.md).

## Pitch

You owe the Moon. Every night you sit at the **Loom**, a 3×3 grid, and weave tiles drawn from your bag.
When the Loom fills, all **eight lines** (3 rows, 3 columns, 2 diagonals) are read like slot-machine
paylines. Each line scores a mahjong-flavoured **pattern**, and every scoring line pours its Chips and Mult
into one shared pool, so the score multiplies. Clear three rounds a night, pay the Moon's **tithe** at dawn,
and survive eight nights.

## What it takes from its inspirations (and what it does differently)

| Inspiration | What we borrow | Our twist |
|---|---|---|
| **Balatro** | Chips × Mult scoring, joker-style passive items, planet-style upgrades, blinds with boss modifiers | You don't *select* a hand. You *place* tiles in space, and one tile can sit in up to **4 lines** (the center), so placement is the puzzle |
| **CloverPit** | Paylines on a 3×3 grid, a looming debt deadline, the pull between saving and spending | The grid is filled by the player, not spun by the machine. Luck comes from your draws; skill is where you put them |
| **Dungeons & Degenerate Gamblers** | Building your deck (bag) of odd components, enemies that bend the rules | Collectors (bosses) change the *board itself*: barred cells, dead lines, hidden suits |
| **Mahjong** | Suits, numbered tiles, sets (triads) and runs (chains) | Three tiles per line, so patterns are quick to read; wild "Omen" tiles |

## Core loop

```
Night (×8)
 ├─ Dusk          → reach the target in 3 Tallies → earn gold → Night Market
 ├─ Midnight      → bigger target                → earn gold → Night Market
 └─ The Collector → boss rule + biggest target   → earn gold → PAY TITHE → Night Market
```

### One round
1. Draw up to **5 tiles** (hand size).
2. Place tiles one at a time into empty Loom cells. You draw back up after each placement.
3. **Burn** (2 per round): discard any selected hand tiles and redraw.
4. When the Loom is full it auto-**Tallies**. You may Tally early; partial lines just don't score.
5. Reach the round's **debt** (target score) within **3 Tallies** or the run ends.

### Scoring
For each of the 8 lines, in order (rows, columns, diagonals):
1. Classify the 3 tiles. Only the line's best pattern counts.
2. Add the pattern's **Chips** and **Mult** to the shared pool.
3. Each tile in the line adds its **number as Chips**, plus its enhancement effect.
4. Trinkets react (per tile, per line, at the end).

**Final = Chips × Mult.** Because lines pool together, filling more lines grows the score roughly with the
square of the number of lines. The center cell is in 4 lines and corners in 3, so position matters a lot.

Once a line is complete, the left panel shows what the Loom would score if you Tallied now, and hovering a cell
with a tile picked shows it for that placement. In the compact layout (most windows and full screen on a laptop) the
Chips and Mult plates take the whole row and that score is written on the scale as "+N", above what is owed, green
once it pays the round, or a grey "+0" while the complete lines make no pattern; a Tally rolls its total out there
before counting it in. Larger layouts write it under the
plates, and until something scores they hint there: "complete a line to see its score", or, once a line is complete
but none makes a pattern, "no complete line makes a pattern".

A Tally's total stays up for 2.5 seconds once it lands (2 at the faster speeds) so it can be read. If the Tally ends
the round, the payout sheet or the end of the run waits for it, and a click or a key skips the wait. If the round goes
on, you can play at once and the total stays on show for that time, until you place a tile.

What has to be read during a Tally is held for it (`READ` in `src/ui/motion.ts`), at Normal speed: a trinket's card for
1 second the first time it fires and about half a second when it fires again, the total for about a second over the
Loom, then nearly half a second on the debt scale after it lands there. Game speed and hurrying shorten all of them.

### Patterns (3 tiles)

| Pattern | Rule | Base | Per level |
|---|---|---|---|
| Echo | Three identical tiles | 60 × 7 | +30 / +3 |
| Triad | Same number | 40 × 5 | +25 / +2 |
| Chain | Consecutive numbers, one suit | 35 × 4 | +20 / +2 |
| Stair | Consecutive numbers, any suits | 20 × 3 | +15 / +1 |
| Thread | One suit | 15 × 2 | +10 / +1 |
| Pair | Two share a number | 10 × 2 | +10 / +1 |
| Prism | One of each suit | 5 × 1 | +5 / +1 |

The starting bag has 27 tiles: Coins, Moons and Knots numbered 1–9. Echo needs bought duplicates or Omens.

### Secret Loom patterns
Patterns read across the whole Loom once its lines have scored (`src/game/loom-patterns.ts`). Each adds its Chips and
Mult to the pool and then multiplies the Mult, after the lines and before held Spirits, Spirits on the Loom and trinkets
(so later ×Mult trinkets multiply it again). The Patterns sheet lists them as **???** with a hint until the player first
makes one (`profile.seen.loom`). When one is made, its eight lines trace in gold one after another, each tagged at its
end (15 on every line of a Lo Shu; the line's pattern on the others), then the whole Loom lights and the
name lands (picked from the animation board, option B). A toast names it the first time, and it stays named from then on. Making any of them earns the secret achievement **Hidden in the Weave**; a Pure Thread also earns its own, **Cut from One Cloth**.

| Pattern | Rule | Adds | Hint while secret |
|---|---|---|---|
| Pure Thread | 1 to 9 once each, all in one suit, in any order (an Omen or wild Spirit can stand in) | +60 Chips, +6 Mult, ×2 | One color, and nothing said twice |
| Tapestry | every row a Chain and every column a Triad (or Echo), or turned on its side | +80 Chips, +8 Mult, ×2 | Three runs, stacked so they agree |
| Lo Shu | 1 to 9 once each, every row, column and diagonal adding to 15 (any of the 8 turns and mirrors; an Omen or wild Spirit can stand in) | +40 Chips, +4 Mult, ×3 | The old turtle carried it on his shell |
| Full Echo | nine identical tiles: all eight lines Echoes | +200 Chips, +20 Mult, ×3 | One tile, nine times over |

A pattern needs every line it is made of to score, so a Collector that blanks rows, columns or diagonals rules it out,
and a barred cell rules out the Lo Shu and the Pure Thread. A Lo Shu all in one suit is both, and pays both. Muddy Water
does not help a Pure Thread: the suit must really be one. Nine 5s add to 15 on every line but are not a Lo Shu.

Sizing (no trinkets, level 1 patterns): a typical full Loom of Pairs and Stairs scores about 3,700. A Lo Shu in mixed
suits is mostly Prisms (6,900 without its bonus would have been 1.8×); with it, 10,350, about 2.8×. A Tapestry scores
44,000 against 15,000 for the same lines without it. A Pure Thread laid out in order (three Chains, five Threads) scores
20,160 against 6,600, and one that is also a Lo Shu 56,160 against 4,680. The Lo Shu is the one a player can aim for: it asks for numbers,
not suits, in any of eight orientations. The balance bot never aims for them (its look-ahead fills empty cells with wild
tiles, which made a Lo Shu look close on almost any Loom, so that look-ahead leaves secret patterns out), and in 150
runs it made none by accident; its win rate is unchanged at 29% on Debt 1, Plain Satchel.

### Tiles and enhancements
- **Gilded**: +$1 when it scores (once per Tally). Builds your economy.
- **Inked**: +20 Chips every time it scores.
- **Ember**: +4 Mult every time it scores.
- **Glass**: ×1.5 Mult every time it scores, but has a 1 in 4 chance to shatter after the Tally.
- **Lucky** (v0.16): each time it scores, 1 in 5 for +20 Mult and 1 in 15 for $8. The money roll is $8, not a bigger
  jackpot, because rounds only pay $3 to $6. A die rolls over the tile when either hits.
- **Iron** (v0.16): does nothing on the Loom. ×1.5 Mult for each Iron tile still in your hand when you Tally, applied
  before held Spirits, so it rewards keeping a tile back. The tile clangs and shudders when it fires; while a
  Collector hides the suits in your hand, the whole hand does ("Your hand ×1.5 Mult"), so the tile is not given away.
- **Rooted** (v0.16): stays on the Loom after a Tally instead of going to the discard pile, until the round ends. When
  it scores it adds +10 Chips, and +10 more for each Tally it has already stayed (+10, +20, +30...). It holds its cell,
  so the next Loom is planned around it, and a fully rooted Loom can be Tallied with nothing new placed. On the Loom it
  glows green with a badge of what it adds next, and the badge pops when it ticks up. The Ink Thief's plain round
  stops it staying. The count resets when a new round starts.
- **Omen** (special tile): wild. It counts as whatever makes each line best, and can count as a different tile in each line.

### Economy and the Tithe
- Round payouts: $3 / $4 / $6, plus $1 per unused Tally, plus interest of $1 per $5 held (max $5).
- **Tithe** due after each Collector: $4, 6, 8, 10, 11, 12, 14, 16 (lowered from Night 4 on in v0.13.8; Endless adds $5 a Night after that). If you can't pay, the run ends.
- This is the CloverPit tension: interest rewards saving, the tithe punishes broke builds, and the market
  tempts you to spend.

### Glim's wagers
Glim, the Moon's bookie, keeps the book on wagers (portraits in `src/assets/art/glim/`). In the game so far: three
side bets on a round, **Cold Hands** and **Over the Line** (offered before the deal) and **Call Your Shot** (offered during
the round); two stake wagers, **Spirit's Due** and **Trade Up**, that put up an item instead of money; and the **Toss**
before the Collector. (One and Done, Let It Ride, Top That and Second Wind were cut: each repeated one of these, a score
threshold on the next Tally, "clear it on your first Tally" or an extra Tally, and the owner kept the clearest of each.)
Settings › Game › Glim's wagers turns all of Glim's offers off, the Closed Book challenge keeps him away for a whole run, and the On the Hook challenge brings him every Night and makes every offer binding. The design is the "Wagers: how it all works" canvas (see `docs/artifacts.md`).

He is drawn as a gambler on tilt: he sets the Moon's odds and bets his wages back to her every night. A small round
moon of a head, three big eyes side by side behind one green lens (tinted, with the glare over them: always behind the
glass), a red knob on the left antenna and a gold moon on the right, one gold tooth, and a casino-red jacket with betting
slips stuffed in its collar. Each mood has a gag: holding his slips (open), pupils pointing three ways like spinning
reels over a coin and a ticket (wry), three gold moons for pupils and a heap of coins, a jackpot (glad), and heavy lids,
drooping antennae and a torn ticket (sour). How the art is made: `art/wager/glim-prompts.md`.

#### What Glim says
Lines in `src/ui/glim-lines.ts`, rules in `src/ui/glim-talk.ts`, progress in `profile.glim`. He talks like a gambler on
tilt: twitchy, superstitious, sure the next one is the one, and always talking himself into one more. His rules are
Wilbur's:
- **Shuffle bags.** Every line in a pool plays once before any repeats, a new bag never opens on the line played last,
  and the bags are saved (`dttm.glimtalk`), so relaunching does not bring the same lines back.
- **One line per moment**, kept while it lasts: an opener under the bet on each offer, a line on his card when the round
  pays (sour when you win, glad when you lose; half the time about that kind of wager, led by the line quoted with each
  wager below), and a line on each side of the Toss (the offer, then heads or tails; one short line, as the caption does
  not wrap).
- **Openers know the situation**: his first offer of a run (and whether the last run was won or lost), what you did with
  his last offer this run (passed, won, lost), the Collector next, a heavy or empty purse, a late Night, the kind of wager.
- **Pokes.** His portrait on the offer can be poked (click, tap, or Enter when focused). The rest of a story beat comes
  first (an arrow says there is more), then three plain chats a Night, then one line to say he is busy, then only a look.
- **His story** carries across runs: thirteen beats, paced by offers made (at least four between beats) and gated on
  what each is about: wagers taken, coins flipped, wagers you have won against him, runs won and the Reckoning. The
  introductions, his years as the Moon's actuary, his tab with her, his "system", the bet he lost on Wilbur's rocket, the
  coin he had minted, his list of everyone who has beaten him, quitting, the side bet he has with the Moon on you, his
  nerves, and, once the Reckoning is won, his tab wiped, his first week out of debt and the honest book he keeps now. The
  first line of a beat opens an offer and pokes bring the rest; whatever is left opens his next offers. The side bet and
  the nerves are passed over if the Moon has already been beaten.

**Balance check, all wagers at once** (`scripts/bet-probe.ts`, 200 runs a Debt, Plain Satchel). Before tuning, a bot
that took every wager won far more runs than one that took none: 30% → 57% on Debt 1, 11% → 24% on Debt 3, 1% → 3% on
Debt 6. On Debt 1 it took 9.9 a run and won 7.9 ($40 paid, $6 lost). Won, against where each breaks even (Short 50%,
Fair 33%, Long 25%), on Debts 1 / 3 / 6: Cold Hands 97 / 99 / 98% (the bot seldom Burns),
Call Your Shot 99 / 100 / 99%, Over the Line 63 / 67 / 37% (before the cuts, the bot also took One and Done, Let It Ride and Top That). Call
Your Shot was the worst: a full Loom scores a median 12× what five tiles show, so no multiple of the fifth tile's
projection is a real bet (5× is still won 87%); offered at the eighth tile, a 2× bar is beaten 31–39%.

Shipped from the "Wager items" board: Call Your Shot at the eighth tile with a 2× bar and
Over the Line's line at 3×. And wagers are made rare: Glim turns up on about
half the Nights (`GLIM_NIGHTS`) and never posts the same kind twice running. After, the bot that takes every wager wins
31% of runs on Debt 1 (30% taking none) and 11% on Debt 3 (11%). Glim posts 2.96 wagers a run on Debt 1 and 2.34 on
Debt 3, of which 2.31 and 1.83 reach their moment; the bot wins 1.39 and 1.00 of them ($6.32 paid and $2.80 lost a run
on Debt 1). Won, Debt 1 / 3: Cold Hands 94 / 99%, Call Your Shot 42 / 35%,
Over the Line 49 / 33%. On Debt 3, 41% of runs win none. Cold Hands stays
near-certain for a bot that seldom Burns; players Burn more.

**Glim's Nights: random, in chunks, with a memory.** Rolling half the Nights on their own left runs uneven (about
one in five got two posts or fewer), and a wager offered during the round whose moment never came was a visit the
player never saw. Now (`glimVisits`):
- **Chunks.** Nights 2-3, 4-5 and 6-8 each see Glim at least once: if no Night in a chunk rolls him, he comes on one of
  them picked from the seed (`glimChunk`). Endless carries on in chunks of three, so a longer run keeps seeing him.
- **Night 1, now and then.** Outside the chunks, Night 1 has its own 10% roll (`GLIM_NIGHT_ONE`), and only at
  Midnight, so the run's first round is never interrupted. Glim's Book still starts on Night 2.
- **Memory.** Each Night rolls his chance: 74% (`GLIM_NIGHTS`) less 15 points (`GLIM_SEEN`) for each time he was seen
  before, a visit or his Toss, halving for each Night since (`GLIM_FADE`), never under 10% (`glimChance`). Seen last
  Night: 59%. Seen two and four Nights back: about 65%. So he seldom comes straight back, but sometimes does.
- **Make-up visits.** A wager whose moment never came in a round that was played (not skipped) is owed, and Glim makes
  it up on the next Night he was not coming (`owe`).
- **What a run gets** (100,000 seeds, Nights 2-8): 4.3 visits on average; 3 in 19% of runs, 4 in 43%, 5 in 30%, 6 in 7%,
  and every Night in about 1 run in 200. Night 2 has him in 77% of runs, Nights 3-5 about 63%, Nights 6-8 about 54%.
- **Bet probe** (Plain Satchel): offers a run go from 2.56 (v0.15.0, half the Nights) to 3.65 on Debt 1, and from
  1.82 to 2.60 on Debt 3 (300 runs; runs lost early reach fewer Nights). Over 1,000 runs on Debt 1 the bot taking
  every wager wins 35% of runs against 31% with offers off (wagers pay it $7.05 and cost it $3.28 a run), and no wager in 11%
  of runs; on Debt 3 it is 7% either way. That edge is kept on purpose: with Glim a core part of a run, taking his
  wagers should pay a little.

#### The rules every wager keeps
Rules in `src/game/wagers.ts`, screen in `src/ui/wager.ts`. These hold for every wager of Glim's, and later ones will keep them:
- Wagers are an occasion, not a pop-up every round, but one every run can count on: Glim's Nights are random in
  chunks with a memory (above: every chunk of the run sees him, and each sighting makes him less likely soon after),
  and he posts one wager that Night, on its Dusk or its Midnight. A wager offered during the round whose moment never
  came is made up on the next Night he was not coming. None on the Collector's round, and none
  in tutorials, practice fights or the Reckoning. Whether Glim comes, which round and which kind all come from the seed,
  each on its own stream, so a wager never changes the bag, the shop or the Collector, and reloading never changes it.
  Glim's Book (a Charter of Glim's kit, below) brings Glim every Night, on the round the seed already names.
- Never the same kind twice running: Glim's next post is another kind than the last, whether that was taken, passed or
  never offered.
- A kind that cannot be lost in a round is not posted in it: Cold Hands needs a Burn to spend, Over the Line is not
  posted before Night 4, when its line is easy to reach, and Trade Up needs a trinket to stake and a round with a Tally to play.
- Glim picks among the kinds he can post at random, each as likely as the next, except Cold Hands, which he picks half
  as often (`COLD_WEIGHT`). Burning is optional, so it is nearly always won, and once four wagers were cut it came to a
  quarter of his posts; at half weight it is about one in six.
- A wager offered during the round waits for its moment, and is only offered if it comes. Skipping the round, or never
  reaching the moment, passes it by.
- The offer holds the round until it is answered, Take or Pass (Enter or Esc, a controller's A or B). There is no timer.
  (A taken Over the Line holds a paid round open, short of its line, while Glim asks: keep going or stop.)
  The opening hand waits face down under it, so a "before the deal" wager is made blind; nothing you have seen is hidden,
  and the bag stays open. Placing, Burning, Tallying, Fortunes and Skip all wait for the answer.
- Odds words are set by the payout: Short $3, Fair $6, Long $9. A lost wager's stake is $3 on tonight's tithe.
- Taking a wager gives up the round's Skip: its slip takes the Skip row.

On screen (the canvas picks):
- The offer (1C·B): a gold box rises over the Loom from the face-down hand, with the bet, what a win pays and what a loss
  costs (tonight's tithe before and after). It sinks back on an answer, and the hand turns over left to right, each tile
  lifting, turning edge-on and dropping (3A·B).
- The slip (4A·B): a taken wager prints into the Skip row as a paper slip (hover or hold it for the terms). A miss stamps
  it MISSED and greys it, and it stays for the round; tonight's tithe ticks up in red on the left and in Tonight. A win
  puts a green tick on its corner.
- Settling up (5B·C with A's face swap): when the round pays, Glim's card comes before the receipt. Glim waits, expectant,
  then sours (a win, with a shake: +$6) or brightens (a loss: tithe $6 → $9). "To the receipt" shrinks the card away and
  Glim's face stamps the wager's line on the receipt: +$6 counted in Earned, or a red "Tithe +$3" that is not.
- The odds word (7A·A) holds still.
- Each kind says when it is lost in its terms (hover the slip): "if your next Tally falls short", "the moment you Burn".
- Every moment is timed from its start, so a re-render carries on from where it was; Game speed quickens it; Reduced
  motion fades in place; Off shows each end state at once.

#### Call Your Shot
Glim's first wager offered during the round. When the eighth tile lands on the Loom, with one cell left, a tile in hand
to fill it, a Tally left, the round unpaid and a line scoring, Glim bets the last tile cannot double what the Loom shows
now: your next Tally must score at least 2 × the projection in the left panel, rounded up. (Offered earlier, it was no
bet: from the fifth tile, the tiles still to come carried a Tally past 1.5× the projection 99% of the time, and a full
Loom scores a median 12× what five tiles show. At the eighth tile, a 2× bar is beaten about a third of the time.) Win: +$6 (Fair odds) with the
round's pay. Lose: tonight's tithe goes up $3 the moment the next Tally falls short. It is judged on that Tally's own
score, not the round's. Offered at most once a round, and never on a full Loom (the ninth tile Tallies at once, so
nothing could be built past what it shows). Glim's lines: "You called it?! Who told you? Somebody told you." and "Big
talk, small Tally. My favourite kind."

On screen (2A with 2A·B): the box comes up over the Loom with the hand face up, and the left panel's score (the scale and
Chips × Mult) is spotlit under the dim. The Loom's score swells, the box unrolls, and the score flies into the bet as
"×2", turning into the number to beat on the way, which glows (about 1.3s from the swell). Take and Pass wait until the
box is open (0.9s), so an Enter meant for a Tally does not take the bet. Reduced motion fades the box in with no flight.
The slip reads "Call Your Shot · 9,000+"; the rest (slip, MISSED stamp, Glim's card, receipt line) is as for Cold Hands.

#### Cold Hands
Before the deal, Glim bets you cannot clear the round without Burning. Win: +$3 (Short odds) with the round's pay, however
many Tallies it takes. Lose: tonight's tithe goes up $3 the moment you Burn; the round plays on and later Burns cost
nothing more. It keeps every rule above and shows the same way (offer, slip, card, receipt line), with one addition:
while it rides, the Burn button's second line reads "loses wager" in red, and its hover says the tithe goes up $3. The
Burn that loses it stamps the slip MISSED and ticks the tithe up at once. Glim's lines:
"Not one Burn? Your hands are colder than my luck. Take it." and "A Burn! My antenna twitched. It always twitches
first."

#### Over the Line
Before the deal, from Night 4, Glim bets you cannot finish the round at three times its debt (the line: a debt
of 2,600 draws a line at 7,800). The line is set when it is posted and holds for the round. Taken, it changes how the
round ends: paying the debt no longer ends it while the line is short. After each Tally that leaves the round paid but
short of the line, with a Tally and tiles left, the round is held and Glim asks: **Keep going** (Enter) and play on, or
**Stop here** (Esc). Reach the line and it is won: +$6 (Fair odds) with the round's pay. Stop, or run out of Tallies (or
tiles) short of it, and it is lost: tonight's tithe goes up $3, and the round pays as usual. Every Tally played past the
debt is one fewer Unused Tally on the receipt, $1 each, so chasing the line costs something even when it lands. A Tally
that pays the debt and reaches the line at once wins without asking. A Burn changes nothing. Turning Glim's offers off
with the ask up leaves it up (the wager is already taken; passing would lose it). Glim's lines: "Over the line. I drew it
there so you would not reach it." and "Paid, but short of my line. That part is mine."

On screen: the offer is Cold Hands' (1C·B, made blind over the face-down hand), its bet naming the line and the debt.
Taken, the slip reads "Over the Line · 7,800+". Glim's ask is Call Your Shot's in-round box (2A·B: the left panel
spotlit, the box unrolling, no number flying in), labelled "Glim · the debt is paid", with how far there is to go and
how many Tallies are left, and the terms "Keep going: Reach 7,800: $6 Fair" and "Stop here: Tithe at dawn +$3 ($11 →
$14)". Both buttons wait for the box to open (0.9s). Once the debt is paid and play goes on, the scale's numbers read
against the line in Glim's gold ("Glim's line", 4,400 / 7,800), and the projection under Chips × Mult measures against
what is left ("reaches Glim's line ✓", or "38% of the 3,400 to Glim's line"). Settling up is as for Cold Hands: Glim's
card, then the receipt's line, +$6 or a red "Tithe +$3".

Balance: `npx tsx scripts/over-probe.ts [runs] [satchel] [debts] [scan,off,posted]`. The ideas page put the bot's rounds
at about 2× the debt on Night 1 and 1.1 to 1.4× on Night 8, but that is where a round stands on the Tally that pays it;
played to its last Tally, a round goes much further. The probe's scan plays each paid round again on a copy with every
Tally left (200 runs a Debt, Plain Satchel). The line at 1.5×, the ideas page's, was reached in 67% to 100% of rounds on
every Night, worth $2.60 to $5.70 a take: free money. At 2.5× it is a gamble, and Nights 2 and 3 are still the easy ones,
hence Night 4:

| Night | Debt 1 | Debt 3 | Debt 6 |
|---|---|---|---|
| 2 | 92% | 80% | 56% |
| 3 | 73% | 68% | 38% |
| 4 | 67% | 57% | 34% |
| 5 | 51% | 44% | 32% |
| 6 | 45% | 43% | 36% |
| 7 | 37% | 39% | 32% |
| 8 | 30% | 37% | 42% |

What a take is worth at 2.5×, chasing to the end ($6 a win, $3 a loss, $1 a Tally spent chasing): from +$2.10 (Night 4,
Debt 1) down to about −$1 (late Nights, high Debts), so it rewards taking it with a strong build and passing with a weak
one. Taken every time it is posted, blind (the bot keeps going every time), it is won 44% of the time at Debt 1, 45% at Debt 3 and 27% at Debt 6, at 0.9 Tallies spent chasing a take, and whole runs barely move: wins 32% → 29% at Debt 1, 9% → 12% at Debt 3, 1% → 1% at Debt 6, all within what 200 runs can tell apart.

Then raised to 3×, with every wager measured at once (the balance check above): from Night 4, a round reaches three times
its debt 44% of the time at Debt 1 and 39% at Debt 3 (2.5×: 57% and 52%), and taken every time it is won 49% and 33%.

#### Last Call
Glim's one rescue. When a round runs out of Tallies short of its debt, with tiles still in hand, Glim sometimes holds the
run's end and makes a last offer (`lastCallOffer` in `src/game/wagers.ts`, called from `loseRound`). It is not posted by
the seed like the other wagers; it comes only at the moment a run would end, with Glim's offers on (it can come in the
Daily and the Weekly, and never in the Reckoning, a tutorial, a practice fight or the Closed Book).
- **Offered:** at most once a run, never while another wager is in play that round (taken and riding, or already won or lost), and only on a roll of `LAST_CHANCE` (0.5) from the seed, on its own stream, so reloading
  changes nothing. It takes the place of the round's own wager.
- **Take it ("One more Tally"):** one extra Tally on the Loom as it stands, with the debt marked up to the score so far
  plus `LAST_X` (4) times what the round was short by. Pay it and the round is paid, with the usual pay, and the run goes
  on. The price is on the tithe: tonight's tithe at dawn is `LAST_TITHE` ($9) higher (tails on Glim's Toss doubles it. Heads
  waives it only if Last Call was won before the coin was flipped; won in the Collector's round, after a heads, the $9 is still owed).
- **Pass ("Let it end"), or fall short:** the run ends as it would have. A lost Last Call costs nothing more.
- Shown as the in-round box (label "Glim · last call"), a slip in the Skip row ("Last Call", "Tithe +$9", or +$18 once tails has doubled the tithe; the marked-up debt is on the scale just below), and
  on a win Glim's card and a red "Tithe +$9" line on the receipt. Odds word: Long.
- Balance: `npx tsx scripts/last-probe.ts [runs] [satchel] [debts] [markups]` plays the extra Tally on a copy at every
  offer, so one pass answers for any markup. Runs die about 15% of the debt short (median), and the bot wins it at
  1.5× 53–67%, 2× 43–55%, 3× 32–45%, **4× 26–31%** (Debt 1, 3, 6), 5× 20–26%. The target was 25–30%, "decently hard but
  worth it to save a run", so 4×: a near miss is a fair shot, a bad round nearly hopeless.

#### Glim's kit: items that care about wagers
Picked from the "Wager items" board and resized for the rarer wagers. They unlock together, once, the first time the
player wins one of Glim's wagers (Collection › Unlocks lists them as "Wager items · Glim's kit"; the Daily keeps them
locked, like every unlock). A run offers them only while Glim's offers are on: never with Glim's wagers off in
Settings (unless the run is On the Hook, which brings Glim whatever Settings say), in the Closed Book challenge, in a
tutorial or in a practice fight (`glimAway` in `src/game/kit.ts`). The rest
of the market is untouched. These nine are the only items that need Glim: every other item works the same without
him, including the ones with a gambler's look (Coin Toss, Dice Boy, Ghost Gambler, Gambler's Pouch), which roll the
run's own dice.

- **Notched Stick** (trinket, uncommon, $6): gains +6 Mult for good for every one of Glim's wagers you win. (The board's
  +2 was sized for a bettor winning eight wagers a run; with Glim on half the Nights it is one or two.)
- **Hand Warmer** (trinket, uncommon, $6): ×2 Mult on every Tally played while one of Glim's wagers rides. (The board's
  ×1.5 was sized for 11 to 14 riding Tallies a run; now there are a few.)
- **Peeking Glass** (trinket, common, $4): Glim's wagers before the deal are offered with the opening hand face up
  ("Your opening hand · through the Peeking Glass"), so Cold Hands and Over the Line are no longer made
  blind. Nothing turns over when the offer is answered.
- **Calling Card** (trinket, uncommon, $5): +15 points to Glim's chance each Night from Night 2 (`CARD_BONUS`), on the
  Night's same roll, so it only ever adds Nights: held from Night 2, he comes on 5.1 Nights a run, not 4.3. Glim's Book
  is the one that brings him every Night.
- **The Slip Runner** (Spirit Tile, uncommon, $6, a 3 of Coins): while one of Glim's wagers rides, ×1.5 Mult each time
  it scores (level 2: ×2; level 3: ×2.5). (The board's ×1.25 / 1.5 / 2, raised for the same reason.)
- **Marked Coin** (Fortune, Omen): used while a wager rides (taken, not yet decided), it pays double if won. The slip
  shows a gold "×2" beside the doubled pay. A post still waiting for its moment is not shown, so it cannot be marked;
  with nothing riding the button reads "No wager riding".
- **Bookie's Whistle** (Fortune, Omen): Glim owes an extra visit (`owe`, as for a wager whose moment never came), made
  on the next Night he was not already coming, so it never lands on a Night he was coming anyway and never gives away
  which Nights those are. Two owed at most; blocked with Glim's wagers off, unless the run is On the Hook.
- **Glim's Book, then Glim's Favour** (Charter pair, $10 then $12): the Book brings Glim every Night from Night 2, on
  the round the seed already names, so a player who wants wagers opts into them; the Favour doubles what a won wager
  pays. They replace the board's "+$2 a win" and "a lost bet costs $1": with rare wagers, the Book's job is to make them
  come.

A wager "rides" (`wagerRides`) while it is taken and not yet decided, or up on offer, so while Call Your Shot is offered
the Loom's score already counts the Hand Warmer and the Slip Runner, and its bar is set on that number: the kit cannot
make it a sure thing. Over the Line's bar is set on the debt, so the kit helps win it,
which is its point.

**Balance check, the kit** (`scripts/kit-probe.ts`, 150 runs a setup, Plain Satchel). The kit is locked so the market
never offers it; each setup is given its items on Night 1 and takes every wager. Runs won, Debt 1 / Debt 3: taking none
31 / 12%; taking every wager 31 / 10%; Notched Stick 45 / 12%; Hand Warmer 41 / 12%; The Slip Runner 35 / 7%; Glim's
Book 35 / 8%; the Book and the Favour 40 / 13%; the Book, the Stick and the Warmer 59 / 31%. An ordinary uncommon
trinket given the same way does as well or better: Night Owl 49 / 17%; the Book, Night Owl and Snowball 80 / 46%. So the
jumps are mostly free items on Night 1, not the kit, which sits a little under the market's usual trinkets, as items
that need wagers to work should. With the Book, Glim posts 5.8 wagers a run on Debt 1 (4.4 on Debt 3) and the bot wins
2.6 (2.1); the Favour takes their pay from $11 to $23 a run on Debt 1. The Hand Warmer lifts the share of wagers won from
55–62% to 78–79%: it helps the bets it rides on.

#### Stake wagers: Spirit's Due and Trade Up
Two wagers that stake an item instead of debt, posted only to a player who has something to put up. They join Glim's
pool (one post on about half the Nights, as before) rather than add offers. Both come before the deal, pay and cost no
money (no odds word, no tithe), and cannot be Marked ("This wager pays an item, not coin"). Glim names the item from the
seed as the post is made.
- **Spirit's Due**: a Spirit Tile below level 3. Win if it scores in a line before the round is paid (the paying Tally
  counts): it goes up a level, as a merge would. Lose if the round is paid without it.
- **Trade Up**: a common or uncommon trinket that is not one of Glim's kit. Win if the round's first Tally clears it:
  the rare Glim named takes its slot, with its Edition. Lose if the first Tally leaves it unpaid. (It shipped as "within
  two Tallies", which the bot won 86–87% of the time, close to a free rare; it was cut to one Tally.) The rare is one that fits the trinket (`TRADE_FITS` in `wagers.ts`: the Abacus becomes the Jade Abacus,
  the Silver Thread the Full Moon, and so on) unless that rare is held or locked; then another rare the run could be
  offered, picked by the seed.
- A lost item works on to the end of the round and counts on its receipt; Glim takes it when the round is paid (the
  Spirit leaves the bag, the trinket its slot).

On screen, as picked on the canvas "Stake wagers: Spirit's Due and Trade Up": the bet is the one above (1B); Glim names
the item (2A); Spirit's Due's offer shows both outcomes side by side, the next level's words with the numbers that change
picked out and what they are now, and the bag's size before and after (3B); Trade Up's shows the trinket, an arrow and
the rare it trades up to, with both descriptions (4C). Taken, the item lifts out of its slot in the top bar and drops
onto the slip (5A·A), whose picture is the item and whose sum reads "→ Lv 3" or the rare's picture; its slot is ringed
in dashed gold while it is staked. Won, Glim's card shows a ghost twin sliding in and merging, the tile coming back a
level up with a gold ring (6A·C, Spirit's Due), or the trinket sliding into Glim's portrait, a gulp, and the rare coming
out to you as its name replaces the old one (6A·B, Trade Up). Lost, the item arcs into Glim's portrait, Glim gulps and
looks pleased, and "Glim keeps the …" types in (7A·C); a trinket stays greyed in its old slot in the top bar until the
card closes. The receipt gives the stake a line under Glim's stamp in words, not a sum: "Fortune Teller → Lv 3",
"Abacus → Jade Abacus", or "Glim keeps the Fortune Teller". Reduced motion fades the end states in; Off shows them.

Sizing before the build (`scripts/stake-probe.ts`, 200 runs a Debt, Nights 3 to 8, Glim's offers off): the bot clears
a round within two Tallies 82% of the time on Debt 1 (95% on Night 3, 58% on Night 8) and 85% on Debt 3; with its first
Tally 41% and 43%. A Spirit it holds scores before the round is paid 58–60% of the time, though the bot does not aim for
it. After it (`scripts/bet-probe.ts`, 150 runs, taking every wager): Spirit's Due is posted 0.38 times a run on Debt 1
(0.25 on Debt 3) and won 58% (53%); Trade Up 0.35 (0.25) and won 87% (86%) at two Tallies, close to a sure rare. At one
Tally, as it is now: won 36% on Debt 1 and 49% on Debt 3, with Spirit's Due 61% and 53%.

#### Tried and dropped: Close Shave
A "before the deal" bet on restraint, for Nights 2 to 4: pay the round but finish under a mark just past its debt (first
at 1.6×, where the scale breaks). It cannot be made a real bet. The projection shows what a Loom will score before you
Tally, and a partial Loom can be Tallied, so a player who aims simply stops short. A rough aiming bot (place the tile that
lands the round inside the window and Tally, else keep building below the debt, else bank what is on the Loom) won it 97%
to 100% of the time on Nights 2 to 4 at Debts 1, 3 and 6, with the mark at 1.6×, 1.3×, 1.2×, 1.1× and even 1.05× the
debt; taken in every round there, it lifted Debt 1 run wins from 31% to 56-63%. A bot that does not aim wins it 6% to
31%. A bet whose answer the player can see before committing is free money for anyone paying attention.

#### The Toss
Rules in `src/game/toss.ts`, screen in `src/ui/toss.ts`. On about one Night in four, at most twice a run, and
never on Night 1 or the last Night (nor in tutorials, practice fights, Endless, the Reckoning or Closed Book), Glim waits in the Night
Market before the Collector with a two-sided coin: heads is the Moon, tails is Glim. One flip at even odds: heads waives
tonight's tithe, tails doubles it. "Not tonight" turns it down. The offer shows tonight's tithe both ways and the purse.
In the On the Hook challenge there is no "Not tonight" (a dashed "On the Hook" note sits in its place, and Esc does
nothing): the coin must be flipped, and the Toss comes even with Glim's wagers off in Settings.

- Whether Glim turns up and how the coin lands both come from the seed, each on its own stream: a Toss never changes the
  shop, the bag or the Collector, and reloading never changes the coin. The tithe changes in `titheFor()`, so every
  "Tithe at dawn" follows the call (in the result's colour, with the coin's face beside it in the market).
- The flip: the coin goes up turning over five times and lands with a bounce, Glim's face changes (sour on heads, glad on
  tails) and the tithe card stamps WAIVED or DOUBLED. A click, a tap, Enter or a controller's A skips it; Game speed
  quickens it; Reduced motion fades it in place; Off shows the result at once.
- Canvas picks: UX 6B, animation 6B·A.

### Night Market (shop)
Wilbur Fizzlebottom keeps the stall: a pompous gentleman inventor, impeccably dressed until his last explosion, whose every invention has failed, the grandest being a homemade rocket that reached the Moon and crashed. The Moon keeps the wreck as collateral and he sells it off as "ancient trinkets". He greets you on arrival, reacts to what you buy, sell, erase and reroll, grumbles when you cannot pay, and chats if you poke him (lines in `src/ui/merchant-talk.ts`, art in `src/assets/art/merchant/`). He is drawn just after one: singed hair still smouldering, a holed plum top hat, a torn coat, a big red nose, and a dented model of the rocket held up in one hand. Only his face changes with his mood; the nose, hat, coat and rocket are the same in all four. He goes quiet in the Reckoning, where the Moon speaks instead.

Nothing that talks or explains moves the market. Wilbur's bubble opens beside him inside his stall (`src/stall.css`), whose size it never changes: a long line is set up to a fifth smaller to stay clear of the goods (`fitBubble` in `src/ui/fit.ts`) (the Title screen's rule for talking elements). A description box (a ware's, trinket's, Spirit's or Fortune's) is lifted out of the page before the stage's text fit measures it, so a long one never makes the screen's text step down, and is placed against its item at rest (`src/ui/popfit.ts`). `tests/e2e/steady.e2e.ts` checks both at four window sizes.

His story unfolds across runs (thirteen beats in `src/ui/merchant-story.ts`, progress in `profile.wilbur`): the stall, the crash and the Moon's lease, his failed inventions, the cat Admiral Biscuit and his sister Philippa, the Mark Five he is secretly building, the Moon's offer, and, once the Reckoning is won, his decision to stay. Beats are paced by markets visited, gold spent at his stall and wins. The first line of a beat shows on arrival and poking him brings the rest (an arrow on the bubble says there is more). What he has told unlocks deeper chat, and his greetings warm from stranger to regular to friend. He also has a line for each Collector and Satchel, and reacts to a lost or won last run, the Daily Moon, rare wares, Charters, pack picks and shopping sprees. He knows Glim ("old sport": the two of them once bet on the Mark Four landing gently, and both lost): arriving after a round where you won or lost one of Glim's wagers, he has a word about it half the time, and when Glim's Toss closes he reacts to heads, tails or "Not tonight" (a face only, if he is partway through a story or gag).

Each run also gets three of his six **running gags** (`src/ui/merchant-gags.ts`, chosen from the run's seed), which escalate with the Night and pay off on Night 8: Gerald the leaky oxygen tank (it was soup all along), the fork-antenna radio (the signal is the Moon humming), the free samples (they form a committee), the flight recorder (played in installments up to the crash), the tab he owes the player, and the ever-more-absurd improvements to the stall. A gag speaks at most once a Night, in place of a greeting.

Between rounds you visit the Night Market, laid out like Balatro's shop (picked on the "Simpler Night Market" board, option A + iii):
- Wilbur's stall, with **2 mixed slots** standing on its counter under an awning (it stands empty in the Reckoning and the first lessons). Pick one up to read it and buy it on the counter front (a bottom sheet on narrow screens). Each slot rolls its own kind: a **Trinket** 50%, a **Spirit Tile** 20%, a **Tile** 20% or a **Constellation** 10%. The ribbon under each one says which. Trinkets are passive powers on your rack (5 slots, order matters, sell for half) and can come with an Edition. Legendary Spirits only appear from Night 3. Tiles are often enhanced, sometimes have an Edition, and are sometimes an Omen. A Constellation levels up a pattern. The slot weights live in `SLOT_WEIGHT` in `src/game/run.ts`; charters, satchels and challenges nudge them through the `marketSlots` and `*Weight` mods.
- 2 **Booster packs** (see *Fortunes, packs and seals*; three or more are listed as rows), and this Night's **Charter**. They stay put when you reroll.
- **Reroll** ($2, +$1 each time) redraws the slots only. **Erase** a plain tile from your bag ($3, once per visit) sits beside it.
- **Wilbur speaks on tap**: a gold "!" waits by his shoulder when he has a line you have not read; poking him opens it in a bubble beside him, and later pokes chat as before.
- The **Bag** has its own button beside Erase, with its tile count (it is also on the side of the play screen, and V opens it anywhere).
- **Measured after the change** (v0.20.0 balance, Plain satchel, Debt 1, 600 bot runs each): `scripts/curve-probe.ts` 35% wins and 44% of Nights 1 to 3 paid by the first Tally; `scripts/systems-probe.ts` config 0 36% wins (17.1 rounds, 9.7 packs opened, 1.3 Charters bought). Before the v0.20.0 curve the same market change read 41% against 32% on 300 runs. The target bands are 30 to 35% and 40 to 55%, so `TARGET_BASE` was left alone.
- Your Spirit Tiles sit in framed slots in the **top bar** beside the Trinket rack. Only unlocked slots are drawn. Tap one to Upgrade or Sell it. In a round they fold into a **Spirits** button (shown once you hold one), which opens a list of them and what they do.

### Collectors (bosses)
The Tax Man (one cell barred: the center for the first Tally, then a new cell after every Tally), The Fog (hand suits
hidden), The Ox (−1 Tally), The Weaver (no diagonals), The Glutton (−2 hand size), The Thief (before each Tally it marks
a random trinket, which does nothing that Tally), The Crooked Mirror (no rows),
The Ash Widow (no Burns), The Warden (one corner barred, a different one each Night).
While the suits in your hand are hidden (the Fog, the Eclipse), a tile there shows only its number: no enhancement, edition
or seal, a "?" for its score preview, and "Use unseen" on a Fortune that would otherwise say what the tile already is. The Bag view
stays open and complete: every tile there is described in full, in the hand or not.
v0.5 adds five Collectors that each counter a build rather than the board: The Hollow Monk (Spirit Tile
abilities do nothing), The Ink Thief (enhancements, Editions and Seals do nothing; it only comes for a bag that has
some), The Gatekeeper (no columns), The Sleeper (every pattern scores at level 1) and The Toll Keeper (a toll every
Tally: $2, then $1 more each Tally; a Tally you cannot pay for scores half). Tonight's Collector is shown from Dusk on, so you can plan for it.
Later versions add The Spider (only lines through the center), The Tide (hand washed after each Tally; since December 2026 also hand size −1; retired after v0.17.0 for The Carousel, below), The Ferryman ($2 per Burn; since December 2026 he takes your highest tile as a fare each Tally) and The Wanderer (−1 hand, −1 Burn).

**The Carousel** (v0.18.0; it replaces The Tide, which scared no one: the bot paid 96.7% of its
rounds even with a tile fewer in hand, and on its first rule it scored more under it than with no rule). When you
Tally, the eight outer tiles ride one step clockwise round the center before the Loom is read: top left to top middle,
top right down the right side, and so on; empty outer cells ride too and the center never moves. A gold ↻ in the Loom's
empty left column says so all round, and the line tags read the Loom after the turn, so what a line shows is what it
will score. The tiles stay where they rode to (it matters for Rooted tiles). On the page they lift, bob round like
carousel horses under a striped canopy shadow, with a little band organ, and land with a thump (`ui/carousel-fx.ts`;
picks C, 2, i and portrait a on `docs/design/carousel-options.html`). Debt ×0.95: the bot plans through the turn
perfectly (0.99× score, 96.1% paid at full debt over 40 runs), as with The Funhouse, and people will not always.
It stands where The Tide stood in the Collector list, so a seed that drew The Tide now draws The Carousel. The Tide is
kept as a retired Collector (`RETIRED` in `game/bosses.ts`) so a run saved during its round still plays it and old
records still name it; it is no longer drawn, counted in the Collection or offered in Practice.

**v0.9.x Collectors:** **The Funhouse** turns the Loom 180° for the first Tally and back over after every Tally (upside down, every pattern reads backwards, a row left to right scores right to left and the top row is at the bottom; tiles land where you click) and **The Masked Guest** dresses Spirit Tiles in hand as plain tiles with a false face, the wrong suit and the wrong number (its tooltip and the placement preview lie too), until you place them. That makes 25 regular Collectors and 3 finales.

**v0.9 Collectors** each bend a different habit:
- **The Parrot:** each time a pattern scores in the round, its bonus (the pattern's Chips and Mult) pays half what it paid
  the time before, counted across all the round's Tallies: a second Pair pays half, a third a quarter. The line markers
  show the share (½, ¼) and the Collector card counts what has scored. Rewards spreading the round over many patterns.
- **The Miser:** the debt grows 4% for every $5 you hold when the round starts. Spend down before it; the market's
  Leave button shows the debt as your purse changes.
- **The Hawker:** tiles fill the Loom in reading order, left to right and top to bottom: you choose the tile, not the
  cell. The next cell glows, and a tile played or dragged anywhere lands there. Debt ×0.95.
  *(Changed after v0.15.3: it began as "only a full Loom can be tallied, hand size +1". That never bit: the hand refills after every
  placement and a full Loom always scores most, so everyone filled it anyway, and the extra tile made a Hawker round
  score 1.08× a normal one, the only Collector that helped. Reading order scores 0.90×, the bite of the Juggler.)*
- **The Juggler:** +2 hand size, one fewer Tally. Debt ×0.9.
- **The Star Eater:** your highest-level pattern scores at level 1. Punishes a single-pattern Constellation build. Debt ×0.85.

Their debt multipliers are first guesses checked with `scripts/boss-probe.ts`.

**Final Collectors (v0.6).** Night 8 always brings one of three final Collectors instead, so a winning run ends on a climax:
- **The Moon Herself:** lines that scored in your last Tally rest for the next one, so each Tally has to find new lines (debt ×0.75).
- **The Eclipse:** the center cell is barred and the suits in your hand are hidden (debt ×0.33).
- **The Blood Moon:** every pattern scores at level 1, and before each Tally a random trinket is marked and does nothing that Tally (debt ×0.55).

Collectors that remove lines also ask for a smaller debt, so every Collector is about equally dangerous. The
reductions are measured by `scripts/boss-probe.ts`, which compares a typical round's score with and without
each rule:

| Collector | Score under its rule | Debt multiplier |
|---|---|---|
| The Tax Man | 33% (the bar moves after every Tally; the center-only bar scored 23–26%) | ×0.4 (was ×0.32) |
| The Warden | 38% | ×0.45 |
| The Crooked Mirror | 38% | ×0.5 |
| The Weaver | 63% | ×0.7 |
| The Ox | 70% | ×0.85 |
| The Glutton | 74% | ×0.85 |
| The Hawker | 90% (reading order) | ×0.95 |
| The Gatekeeper | same shape as the Crooked Mirror | ×0.5 |
| The Ink Thief | 59% of the rounds it can come to (a bag with special tiles) | ×0.7 |
| The Parrot | 51% (repeats pay half, then a quarter, across the round) | ×0.55 (×0.6 when repeats scored nothing; ×0.85 for halving within a Tally only) |
| The Masked Guest | 55% with two impostors and false faces | ×0.65 (×0.9 with false faces alone) |
| The Ferryman | 46% (his fare: the highest tile on the Loom each Tally) | ×0.6 |
| The Sleeper | build counter (tuned from bot deaths) | ×0.75 |

Each multiplier is set slightly above the measured score, so a Collector round is still a little harder than a normal one.

**Collector rules, December 2026 (after v0.15.3).** `scripts/collector-bite.ts` plays 200 bot runs and, at every
Collector door on Nights 1–7, replays that same round under each rule and with no rule (1,225 rounds; with no rule the
bot pays 97.7% of them at a plain Collector debt). Each changed Collector's debt is set so the bot pays about 95%, the
middle of the regular pack. Decided on the Collector rules board (`docs/design/collector-rules.html`):
- **The Tax Man** bars the center for the first Tally, then a new cell (never the same one twice running, from the
  seed) after every Tally: 0.33× score, ×0.4 debt, 95.8% paid. No extra tax was needed.
- **The Thief** marks a random trinket before each Tally (from the seed; the rack greys it and the Collector card names
  it); it does nothing that Tally. Passive bonuses (hand size, Tallies, Burns, interest) are not marked, so the hand
  never changes size mid-round. 0.86× score, full debt, 96.3% paid.
- **The Ink Thief** only comes for a bag with an enhanced, Edition or sealed tile (its `needs`).
- **The Toll Keeper's** toll rises: $2, then $1 more each Tally, paid from the purse before the Tally; a Tally you
  cannot pay for scores half (the projection shows it). It costs gold more than score (0.97×, 97.6% paid at full debt,
  about $4 a round in tolls), so it asks for 10% more: ×1.1, 96.2% paid.
- **The Parrot** pays half for each repeat of a pattern, then a quarter, counted across the whole round: 0.51× score, ×0.55,
  94.7% paid. (Counted within one Tally only, as first shipped, it was 0.71× at ×0.85.)
- **The Miser** makes the debt 4% bigger for every $5 held when the round starts (shown live in the market; the old
  no-interest, no-gold rule is gone): 96.6% paid for a bot that never spends down for it.
- **The Funhouse** turns the Loom over after every Tally (upside down for the first). The bot never misreads it, so it
  stays at ×0.95.
- **The Masked Guest's** Spirits show a false face in hand, a wrong suit and a wrong number, down to the tooltip and the
  placement preview: 0.80× score for a bot that trusts them, ×0.9, 95.4% paid.
- **The Tide** also takes a tile from your hand (hand size −1). The wash alone helped the bot (1.11× score, 98.0% paid:
  a fresh hand each Tally is a free Burn of everything); with one fewer tile it scores 0.91× and pays 96.7% at full debt.
  One fewer Burn instead barely mattered (1.08×, 98.0%).
- **The Ferryman** has a new rule: before each Tally he takes the highest-numbered tile on the Loom as his fare (the first
  in reading order on a tie). It scores nothing and its lines stay open; the Loom greys it under an anchor. 0.46× score,
  ×0.6, 95.4% paid. (The old rule, $2 a Burn, left the bot paying 97.8%, the same as no rule.)
- **The Masked Guest** also brings two impostors: tiles slipped into the round's draw pile at seeded places, wearing the
  face of a plain tile from your bag. In hand (tooltip and preview included) they pass for it; on the Loom they unmask
  as blanks that score nothing and break their lines. They never enter the bag. With the false faces: 0.55× score,
  ×0.65, 95.1% paid.
- **The Blood Moon** keeps level 1 patterns and marks a random trinket each Tally like the Thief: 0.49× score on Night 8, the same bite as the old leftmost trinket, and 68.5% paid at ×0.55, beside the Moon Herself (65.7%; 108 Night 8 rounds from 300 runs, 81.5% with no rule).

### Trinkets (62 in the prototype)
These are grouped into build archetypes so runs have identity:
- **Suit builds:** Jade Frog (Coins), Tide Jar (Moons, fills during a Night, empties at dawn), Knotted Rope (Knots), Spindle, Loaded Die
- **Geometry builds:** Paper Lantern (center scores twice), Cracked Mirror (diagonals), Tin Crown (corners), Full Moon (all 8 lines)
- **Pattern builds:** Three Fates (Triads), Rope Ladder (Stairs/Chains), Twin Koi (Pairs), Prism Moth
- **Low-number builds:** Iron Bell (1–3 score twice), Lucky Seven
- **Contrarian builds:** Empty Bowl (rewards *empty* cells), Moth Wing (rewards few lines), Lone Lamp (rewards empty trinket slots)
- **Economy:** Coin Purse, Pawn Ticket, Old Ledger, Gilded tiles
- **Rules:** Blank Domino (+hand), Spare Match (+burn), Hourglass (+tally)
- **Fortunes & seals (v0.5):** Fortune Cookie Jar (+1 Fortune slot), Paper Charm ($2 per Fortune used), Pack Mule (packs $2 cheaper), Lucky Red Envelope (a Fortune each dawn), Wax Seal (sealed tiles +5 Mult), Stamp Album (×1.25 per kind of seal on the Loom)

v0.6 adds 28 more:
- **Suits and numbers:** Brass Coin (Coins +8 Chips), Silver Thread (Moons +2 Mult), Red Thread (Knot and Moon in a line +3 Mult), Odd Sock (odd tiles +1 Mult), Even Scales (even tiles +6 Chips), Fox Mask (Omens +15 Chips +2 Mult)
- **Lines and the Loom:** Rice Bowl (+12 Chips per line), Middle Path (middle row and column +4 Mult), Weaver's Comb (rows add their pattern twice), Shuttle (columns add their pattern twice), Stone Stair (×1.5 per Stair), Old Compass (×2 if both diagonals score), Kaleidoscope (×1.25 per different pattern), Jade Abacus (×1.1 per line)
- **Tile modifiers:** Ember Pot (Ember +4 more Mult), Ink Stone (Inked +25 more Chips), Glass Eye (Glass ×1.25 more), Gilded Frame (Edition tiles +3 Mult)
- **Timing:** Moon Dial (+6 Mult on a round's first Tally), Collector's Ledger (×1.5 in Collector rounds), Snowball (+1 Mult for good per 6-line Tally), Star Chart (+1 Mult per pattern level gained)
- **Bag size:** Magpie (+4 Chips per tile above 27), Pruning Shears (+2 Mult per tile below 27)
- **Burns and gold:** Teacup ($1 per Burn), Tip Jar ($1 per unused Burn at round end), Clay Pig (interest cap +$2), Rabbit's Mortar (+3 Chips per tile Burned this Night)

v0.16 adds 8 that grow or act, from the "one more run" ideas board:
- **Engines that compound** (×1 Mult to start, growing from something the game already has): Shard Lamp (+×0.2 for good
  per Glass tile shattered), Pocket Watch (+×0.25 per trinket sold, back to ×1 when the tithe is paid), Dawn Register
  (+×0.25 for good per Collector paid with the first Tally), Ash Urn (+×0.15 for good per tile that leaves the bag:
  shattered, erased or destroyed). Growing trinkets show their value on the rack as a small split-flap board that turns
  over digit by digit, with a clack (`ui/rack-fx.ts`); Snowball, Tide Jar, Rabbit's Mortar and Notched Stick show theirs too.
- **Trinkets that act:** Rubbing Paper (copies the scoring of the trinket to its right, past other Papers; the copy
  scores on a throwaway copy of the counters, so a copied Snowball does not grow twice; a rubbing of what it copies is
  pinned to its corner, and peels over from its new neighbour when that changes), Hungry Ghost (each Dawn eats the
  trinket to its right for +Mult for good equal to twice its sell price; the eaten trinket reappears beside it, takes
  three bites and crumbles), Sealed Bond (does nothing on the Loom; sells for $3 more every Night), Mooncake (+120 Chips,
  15 fewer each Tally, gone after its eighth).

Bot check (120 runs each, Debt 1, Plain, the trinket handed over on Night 1; the bot never aims for any of them):
| Handed over | Won | Note |
|---|---|---|
| nothing | 23% | |
| Night Owl (control) | 38% | an ordinary uncommon |
| Shard Lamp | 32% | |
| Ash Urn | 32% | |
| Mooncake | 28% | |
| Pocket Watch | 23% | the bot never sells a trinket |
| Sealed Bond | 23% | the bot never sells it either |
| Dawn Register | 19% | the bot seldom pays a Collector with its first Tally |
| Rubbing Paper + Night Owl | 56% | copying a ×2 is strong; it is a rare at $8 |
| Hungry Ghost | 10% | the bot never moves it, so it eats the bot's best trinket every Dawn |

**Rule-benders** (v0.18.0; from the same board, its Bent Needle was skipped) change what counts as a pattern
rather than adding Chips or Mult. They work through `bend` on the trinket and `lineRules(run)` in `scoring.ts`, which
both the Tally and the live line preview read, so the pattern shown on a line is the one that scores.
- **Skipping Stone** (rare, $8): Stairs and Chains may skip one number, so 2-4-6 and 3-4-6 count; a step of three
  does not, and a repeated number never does.
- **Muddy Water** (rare, $7): Moons and Knots count as one suit for Threads, Chains and Echoes. A Prism still reads
  the printed suits, so the trinket never costs one.
- **Loose Weave** (uncommon, $5) was the third, retired after v0.18.0: a line with one or two tiles added their
  numbers as Chips. Nobody Tallies with a gap, so it almost never paid. An options board tried four other rules for it
  (dead lines score as Pairs, numbers wrap 9 to 1, near-Triads count, an empty cell is wild) and none was picked, so it
  went. It is kept in `RETIRED` in `trinkets.ts` so a run saved while holding it still loads; there it does nothing.

Bot check (same setup, 120 runs each, seeds RB-0 to RB-119): nothing 28%, Night Owl 42%, Skipping Stone 50%, Muddy
Water 38%.

Watch, Bond, Register and Ghost ask the player to play toward them (sell, pay early, keep a cheap trinket to its right),
which the bot does not do; the Ghost's number is the bot feeding it its build, not the Ghost's strength.
None of them need art to work; their art subjects are in `art/market/manifest.json`, to be drawn when Recraft has
credits again (they show their glyphs meanwhile).

## Spirit Tiles (the Joker layer)
Spirit Tiles are named tiles with abilities. They go into your bag and get drawn like any other tile, so
*where* and *whether* you play them is part of the puzzle. Every spirit still has its own suit and number,
so it also counts toward patterns.

**Owning them**
- **Buying:** from the market, priced $2–7 by rarity (common $2–3, uncommon $3–4, rare $5–6, legendary $6–7), plus the cost of any Edition.
- **Holding:** you can keep 5 at once (the Lantern Satchel allows 6). The Spirit Shelf and Grand Shelf Charters add one slot each, up to 7.
- **Merging:** buy a copy of a spirit you already own and the two merge into a higher level.
- **Upgrading:** pay to raise a spirit by one level at the shelf (cost = its price + 2 × its current level).
- **Levels:** each spirit has 3 levels, and every level makes its numbers stronger.
- **Selling:** sells for half its price, plus $2 for each level above 1.
- **Erasing:** spirits can't be erased from your bag. Selling is the only way to remove one.

**Triggers:** these say *when* an ability fires.

| Trigger | Meaning |
|---|---|
| When scored | Fires each time the spirit scores in a line, so it can fire up to 4 times from the center. |
| On the Loom | A passive effect while the spirit sits on the grid: an aura on nearby tiles, an effect per line, or one at the end of the Tally. |
| On place | Fires once, the moment you place the spirit. Example: dyeing or inking neighboring tiles permanently. |
| While held | Only works if the spirit stays **in your hand** when you Tally. You give up a cell to use it. |
| End of round | Pays out at the reward screen. |
| Passive | Changes what the tile counts as (wilds). |

**Impact types:** these say *what* an ability does. The types are Chips, Mult, ×Mult, Retrigger,
Economy, Transform, Wild, Scaling and Hand.

**Roster (the original 32; the game now has 80, see below):** 32 spirits in four rarities (10 common, 12 uncommon, 6 rare, 4 legendary).
- **Common:** simple flat bonuses, plus a first taste of each trigger. Includes Lantern Boy, Tea Auntie, Paper Crane (held) and Night Porter (on place).
- **Uncommon:** position play and bag-shaping.
  - Position play: Bell Ringer (its row scores again), Acrobat (center ×1.5), Gate Sweeper (corners), Fortune Teller (diagonals).
  - Bag-shaping: The Dyer and The Engraver, which permanently transform neighboring tiles.
  - Wild: Twin Sisters (a 2 that is both a Coin and a Moon).
  - Scaling: Ox-Cart Driver, which gains Mult every time it scores.
  - Economy: Moneylender and Pickpocket.
- **Rare:** effects that change how you build.
  - The Moon's Clerk: ×Mult for each *different* pattern scored.
  - Paper Tiger: neighboring tiles score again.
  - Weeping Willow: ×1.5 while held.
  - Star Reader: can level up patterns as you play.
  - Hollow Mask: a wild tile that also adds Chips.
- **Legendary:** game-warping effects.
  - The Old Moon: ×1.1 for every line.
  - Lady of Lanterns: every tile scores again.
  - The Debt Collector: ×Mult that scales with your gold, which works against spending.
  - Thunder Kirin: every Triad and Echo adds its pattern value 2 times.

**Scoring order:** each scoring line goes through these steps in order. The tutorial and the in-game Rules screen use the same order.
1. The pattern adds its Chips and Mult. Some effects make it count more than once.
2. Each tile scores once, plus one extra time for each retrigger that applies to it (Umbral, trinkets, spirits). Each time it scores, it adds:
   - its number in Chips
   - its enhancement
   - its Edition
   - its own ability
   - auras from nearby spirits
   - effects from trinkets
3. Line effects fire, first from spirits and then from trinkets.

After all lines have scored:
- Spirits still in your hand fire their held abilities.
- Spirits on the Loom fire their end-of-Tally abilities.
- Trinkets fire in rack order, left to right.
- Glass tiles may shatter.

### Evolutions (v0.16)
A level 3 Spirit Tile and the right trinket, both held at dawn (when the tithe is paid and the next Night starts), fuse
into one evolved Spirit. The trinket leaves the rack, freeing its slot, and the tile keeps its number, suit, Edition and
Seal. Evolved Spirits are never offered in the market or in packs. Recipes live in `src/game/evolutions.ts`, the six
evolved Spirits at the end of `src/game/spirits.ts` (`EVOLVED`).

| Spirit (level 3) | Trinket | Evolves into | What it does |
|---|---|---|---|
| Ox-Cart Driver | Snowball | Avalanche Cart | +3 Mult a score, gives its Mult; doubles when you pay a Collector (keeps the Driver's Mult) |
| Lady of Lanterns | Paper Lantern | Lantern Festival | Every tile scores two more times and +2 Mult; the centre three more times |
| Ghost Gambler | Stray Cat | Lucky Ghost | 1 in 2 for ×4 Mult, otherwise +$2 |
| Dice Boy | Loaded Die | High Roller | +12 to +24 Mult at random; ×1.5 more on a 24 |
| Moneylender | Coin Purse | Counting House | $5 every round, +$1 per $10 held (up to +$5) |
| Tea Auntie | Teacup | Tea House | +120 Chips a score; $1 each Burn |

Recipes are not listed. The Collection's Spirit Tiles tab ends with the six Evolutions: unknown, then a silhouette and a
clue once you have owned both halves (in any runs), then the full card once fused. Wilbur sometimes hints at the other
half when you hold one (30% of greetings that would otherwise be ordinary). At dawn the fusion plays "Slam and flash"
(the halves slide in, slam, white-out and shake, and the evolved Spirit lands on a turning sunburst under "Evolved!");
a tap or key skips to the end.

## Editions
Editions are rare cosmetic finishes that also add power. They appear on Tiles, Spirit Tiles and Trinkets.

| Edition | On a tile | On a trinket | Look |
|---|---|---|---|
| Silvered | +40 Chips when scored | +40 Chips every Tally | silver sheen |
| Lacquered | +8 Mult when scored | +8 Mult every Tally | red lacquer gloss |
| Moonlit | ×1.5 Mult when scored | ×1.5 Mult every Tally | iridescent pearl |
| Umbral | scores one extra time | +1 trinket slot | inverted colours |

## Fortunes, packs and seals (v0.5)
Three systems that give the Night Market more decisions and let you reshape your bag on purpose.

**Wax Seals** are a third tile modifier, alongside enhancements and Editions. A tile has at most one seal.

| Seal | Effect |
|---|---|
| Vermilion | The tile scores one extra time |
| Gold | +$2 the first time it scores each Tally |
| Jade | When you Burn it, gain a random Fortune (if you have room) |
| Indigo | When placed, +1 hand size until the next Tally |

**Fortunes** are one-shot consumables. You hold 2 (more with the Cookie Jar or the Nine-Tailed Fox) and can
use them during an round or in the market. Unused ones sell for $1. Most target tiles you select, and the
change is permanent because tiles in your hand are the same tiles as in your bag. There are 26:
- **Brushes** (enhancements): Ink Brush, Ember Coal, Glass Bead, Dice Brush (Lucky), Iron Filings (Iron), Root Water (Rooted), Gold Leaf.
- **Dyes** (suits): Moon, Coin and Knot Dye.
- **Stamps** (seals): one per seal.
- **Crafts:** Chisel (+1 number), Bronze Mirror (copy a tile), Moonlight (random Edition), Pinch of Ash (destroy tiles).
- **Omens** (no target): Star Shower (level 2 random patterns), Coin Toss (double gold, max +$15), Tea Leaves (2 Fortunes), Sand Glass (+1 Tally), Kindling (+2 Burns), Lantern Call (a random common spirit).

**Booster packs** sit in two market stalls. You pick one option, or two from a Big pack (Big Spirit packs still pick one).

| Pack | Price | Options | Contents |
|---|---|---|---|
| Fortune | $4 | 3 (Big: 5) | Fortunes. It also deals 5 tiles from your bag so tile Fortunes can be used straight away, or you can Keep one. |
| Tile | $4 | 4 (Big: 6) | Tiles, often enhanced and sometimes sealed. |
| Star | $4 | 3 (Big: 5) | Pattern level-ups. |
| Spirit | $5 | 2 (Big: 4) | Spirit Tiles. Duplicates merge, as in the stalls. |

Big packs cost $2 more.

**16 new Spirit Tiles** build on these systems (48 in total):

| Rarity | Spirits |
|---|---|
| Common | Herbalist (Mult per Fortune held), Seal Carver (stamps neighbors), Dumpling Seller (Mult next to seals), Street Sweeper (grows on Burns), Fortune Cricket (makes Fortunes while held) |
| Uncommon | Oracle (grows per Fortune used), Calligrapher (Inked tiles score more), Banker (+interest cap), Street Juggler (+hand size), Firework Maker (×Mult on 4+ lines), Tailor (enhances neighbors) |
| Rare | Mountain Monk (sealed tiles retrigger), Fox of Many Tails (Fortunes come back), Ghost Gambler (1 in 3 for big ×Mult) |
| Legendary | Jade Emperor (sealed tiles give ×Mult), Nine-Tailed Fox (×Mult grows with every Fortune used this run) |

**32 more Spirit Tiles** in v0.7 (80 in total). Many care about *position* (corners, rows, columns, the mirrored cell) or work from the hand, to reward planning the Loom rather than just stacking Mult:

| Rarity | Spirits |
|---|---|
| Common | Candle Maker (Mult in corners), Water Carrier (Chips to its column), Incense Burner (Mult to its row), Rickshaw Runner (+1 Burn when placed), Shadow Puppeteer / Sugar Painter / Rope Maker (scale with one suit on the Loom), Night Watchman (Chips from hand), Street Musician (Pairs give Mult and $1), Pot Mender (Chips per enhanced tile), Dice Boy (random Mult), Beckoning Cat ($ for clearing with a Tally to spare) |
| Uncommon | Puppet Master (mirrored cell scores 2×), Gold Beater (gilds neighbors), Mapmaker (lines through it count their pattern twice), Moth Collector (×Mult from hand), Smuggler (Mult in Collector rounds), Echo Girl (left neighbor scores twice), Old Tortoise and Cicada (grow for good), Silk Merchant (single-suit lines), Night Heron (lone Moon in a line) |
| Rare | Moon Rabbit (×2 on Stairs and Chains), Dragon Dancer (its row scores twice), Abbot of Ash (×Mult grows with Burns), Lucky Koi (levels patterns), Ghost Bride (×Mult when few lines score), Stone Lion (Mult to all 8 neighbors) |
| Legendary | Lady of the Moon (×Mult per Night cleared), Celestial Weaver (every line counts its pattern twice), Golden Toad (×Mult from gold held), Sleeping Dragon (×2 from hand) |

## Charters (v0.8)

Charters are the run-upgrade layer, like Balatro's vouchers. The Night Market has a **Charter Office** stall that offers one Charter per Night. The offer is rolled at the first market of each Night, survives rerolls, and is gone once signed until the next Night begins. A Charter costs $8 (tier 1) or $12 (tier 2), plus any Debt price increase, and lasts for the rest of the run. Five pairs whose effects few runs lean on (Tinderbox/Bonfire, Haggler/Silver Tongue, Lantern Row/Night Bazaar, Spirit Shelf/Grand Shelf, Peddler's Pass/Wholesaler) cost $6 and $9.

Each tier-1 Charter has a tier-2 follow-up, which can only be offered after the tier-1 is owned:

| Tier 1 | Tier 2 |
|---|---|
| Deep Pocket: +1 hand size | Bottomless Pocket: +1 more |
| Tinderbox: +1 Burn every round | Bonfire: +1 more |
| Long Night: +1 Tally every round | Insomniac: +1 more |
| Savings Jar: interest cap +$5 | Moneylender's Seal: +$5 more |
| Haggler: rerolls $1 cheaper (min $1) | Silver Tongue: first reroll in every market is free |
| Lantern Row: Spirit Tiles 2× as likely in the slots | Night Bazaar: +1 slot on the shelf |
| Spirit Shelf: +1 Spirit slot | Grand Shelf: +1 more Spirit slot |
| Star Almanac: Constellations 3× as likely in the slots | Observatory: Constellations and Star Pack picks give 2 levels |
| Peddler's Pass: packs $1 cheaper | Wholesaler: +1 pack stall |
| Gilded Lens: Editions 2× as likely | Prismatic Glass: 2× again |
| Fortune Tent: +1 Fortune slot | Crystal Ball: a free Fortune at the start of every Night |
| Clemency: tithe 25% lower | Pardon: tithe halved |

Why they matter: Charters give gold a long-term use. Saving $8 for a permanent +1 Tally competes directly with a Spirit Tile now, and the tier-2 follow-ups reward committing to a plan (a reroll build, a Constellation build, a Fortune build). Charters change `RunMods`, so every system that already reads mods picks them up for free.

## Skip Tags (v0.9)

Before doing anything in Dusk or Midnight, you can **skip** it. You give up that round's pay and the market after it, and take the round's **Tag** instead. The Tag on offer is shown on the round card and comes from the seed, so it never changes what gets drawn. Collector rounds can't be skipped. Once you place a tile, Burn or use a Fortune, the offer closes: its button stays in place, greyed out, for the rest of the round, so the left panel never shifts.

| Tag | Effect |
|---|---|
| Purse | +$8 now |
| Fortune | 2 random Fortunes (if there's room) |
| Star | level up 2 random patterns |
| Leaf Tag | 3 plain tiles in your bag become Gilded |
| Wax | 2 tiles in your bag gain a random Wax Seal |
| Ledger | your next round pays its interest twice |
| Coupon | next market: the first trinket and Spirit Tile are free |
| Lantern | next market: the first 3 rerolls are free |
| Seal of Office | next market: the Charter costs $5 less |
| Spirit | next market: a free Spirit Pack |

Skipping trades a sure $3–4 and a market visit for something bigger later. It's strongest early, when a round is easy to clear but the market has little you can afford.

## Challenges (v0.9)

Challenges are fixed-rule runs, like Balatro's challenge decks. Each one bends one system hard, is played at Debt 1 on a set satchel, and is unlocked by reaching Night 4 in any run. A challenge win is recorded in the profile and in Records, but doesn't unlock Debts or satchel stickers. The rules live in `src/game/challenges.ts` as data: `RunMods` changes, plus bans on charters, Tags, packs, Fortunes and items.

| Challenge | Rules | Satchel |
|---|---|---|
| Ashless | no Burns ever; +1 hand size; Burn Charters never offered | Plain |
| Spirits Only | no trinkets sold; three market slots, every one a Spirit Tile, and +2 Spirit slots; debts 25% lighter | Lantern |
| Paper Moon | every pattern scores at level 1; no Constellations, Star Packs or level-up items; debts 5% lighter | Plain |
| Penny Pincher | start with $0; no interest; rounds pay $1 more | Plain |
| Glass Loom | every starting tile, and every market tile, is Glass; Glass shatters 1 in 5 instead of 1 in 4; debts 30% heavier | Plain |
| Fortune's Fool | +2 Fortune slots, start with 2 Fortunes and gain one every Night; hand size −1; debts 25% heavier | Plain |
| Closed Book | Glim never turns up: no wagers and no Toss, whatever Settings say; none of Glim's kit is offered (its trinkets, Spirit Tile, Fortunes and the Glim's Book and Glim's Favour Charters) | Plain |
| On the Hook | start with the Glim's Book Charter, so Glim posts a wager every Night from Night 2; every wager he posts must be taken; every Toss must be flipped; Glim comes, and his kit is offered, whatever Settings say | Plain |

Closed Book takes away what Glim gives: the extra pay from won wagers, the chance of a waived tithe and the nine kit
items. It takes away what he costs too (lost stakes, a doubled tithe), so its debts are the plain run's. The run
carries it as `noGlim`, set when the run starts, so turning Glim's wagers back on in Settings mid-run changes nothing
(the Settings row says so in a Closed Book run). The Challenges screen shows its cards in four columns on the stage, so
all eight fit without scrolling (`viewports.e2e.ts` checks that no card runs past the bottom of the screen).

By the bot it is the easiest challenge: as hard as a plain run, and no harder. `challenge-probe.ts` (60 runs) gives
Closed Book 35% against the plain run's 30%, which is seed noise: on the same 120 seeds it plays exactly like a plain
Debt 1 run with Glim's wagers off (34% wins, 20.2 rounds cleared of 24, no wager offered even to a bot that would take
every one). On `hook-probe.ts`'s 400 seeds a bot that takes every wager Glim offers wins 28% against 34% with no Glim.
What Closed Book takes from a player is the wagers a good bettor picks and the kit, not difficulty the bot can measure.

On the Hook is Closed Book's opposite: Glim's offers stop being offers. The run starts with the Glim's Book Charter (so
Glim posts every Night from Night 2, and the Charter Office can offer Glim's Favour), carries `mustBet`, and while a
wager is up `mustTake()` refuses Pass: the wager window shows a dashed "On the Hook" note where Pass would be, and Esc
does nothing. The Toss loses "Not tonight" the same way. Two answers stay the player's: Over the Line's ask on a paid
round ("Keep going" or "Stop here"), since that wager was already taken, and every choice of tiles. The ones that
bite are Spirit's Due and Trade Up (an item is staked whether the player likes
the odds or not), and a Toss that doubles a tithe the purse cannot cover. Like Closed Book, Settings cannot undo it:
Glim comes, and his kit is offered, with Glim's wagers off. The Glim's Book it starts with is given, not offered, so a
profile that has not unlocked Glim's kit still gets it (Glim's Favour stays locked there).

By the bot (`scripts/hook-probe.ts`, the same 400 seeds at Debt 1, with v0.15.1's Glim Nights): no Glim wins 34% (20.4
rounds cleared of 24); taking every wager Glim offers, 28% (19.1 rounds, 4.4 wagers a run, 46% of them won); On the
Hook, 26% (18.5 rounds, 5.6 wagers a run, 47% won, about one Toss, 7% of runs lost to the tithe). On the first 120 of
those seeds On the Hook plays exactly like a bot holding Glim's Book that takes every wager and flips every Toss, so the
challenge forces nothing beyond that. It sits below a plain run and above the hardest challenges (Glass Loom 17%,
Ashless and Spirits Only 18%, Penny Pincher 23% by `challenge-probe.ts`), so its debts are the plain run's;
`challenge-probe.ts` (60 runs, its own seeds) gives it 30% against the plain run's 30%. These seeds and bet-probe's
(above) disagree on whether taking every wager helps the bot at all, by about as much as the effect, so read the 28%
against 34% as "taking everything is no free money", not as a measured cost.

`scripts/challenge-probe.ts` compares the bot's win rate on each challenge with a plain Debt 1 run. The aim is that each challenge is about as hard as a plain run or a little harder, while feeling different.

## The Tally card (v0.16)
"A number worth posting": the profile keeps the five biggest single Tallies across all runs (`topTallies`, with each
one's Loom, lines, seed, Debt and Satchel; practice and tutorial runs are not kept). Records' Overview lists them, each
with **Print card**, and the end-of-run screen's Best Tally has the same button. The card is a 1080 × 1350 PNG, sized
for a post: a torn ivory slip with the seed and Debt, the Loom with its scoring lines struck through in gold, the
patterns made, and the number in red (`src/ui/tally-card.ts`). It prints out of a slot in nine steps with a receipt
clack each, settles at a tilt with the register's ca-ching, and offers Save image, Copy (where the clipboard takes
images) and Share (where the system share sheet takes files).

## The run's print

A won run can be printed once it is over: **Print this run** on the win screen, and on the Reckoning's when the Moon is
beaten (`src/ui/run-print.ts`). It is never offered on the payout screen or after a loss. An ivory card carries a strip of
the run's own cloth down its left side (`cloth.ts`, with its gold hem), the Moon in three inks
(`src/assets/art/moon/press.png`: gold, red and ink plates side by side), the title, the run's facts and a PAID IN FULL
stamp. The facts are the nights paid, the total woven, the Satchel and Debt, and the seed; a Daily Moon or an Endless
Week gives its date in place of the seed, and a Challenge adds its name. Skipped rounds make a shorter cloth, and a save
from before the cloth existed prints without one, centred.

At Full motion each ink is laid behind a roller, then the words, then the stamp. The card is one canvas that is only
painted onto, so nothing shifts while it prints. A click on the card finishes it, and below Full motion it is there
whole. In a short window its words are set again beside it. The window with Save, Copy, Share and Close is shared with
the Tally card (`src/ui/share-card.ts`) and works with a controller.

In the desktop app Save image opens the system's save window with a name filled in, and the card then says where the
picture went, or why it could not be saved (`src-tauri/src/save_image.rs`). On a Steam Deck or in Big Picture, where a
system window cannot be worked with a controller, it goes straight to Downloads. The page only hands over the picture: it
cannot name a path, and has no dialog or file permission.

## Endless Week (v0.16)
The other half of "a number worth posting": one seed per week (Monday 00:00 UTC to the next Monday), the same run for
everyone, ranked by the **biggest single Tally**. It deals like the Daily Moon (Plain Satchel, Debt 1, the starting
collection), but a win offers Keep Weaving first and no Reckoning, because Endless is where the big Tallies are made.
Play it as often as you like; your best Tally of the week (and the Night it reached) is what posts. The title screen
has it under the Daily Moon; Records › Leaderboards switches between the two boards (this week and last week);
the end screen shows the week's best and opens the board. Code: `src/game/weekly.ts`, `src/ui/leaderboard.ts`;
server: [`docs/leaderboard-weekly.sql`](docs/leaderboard-weekly.sql); see [docs/leaderboard.md](docs/leaderboard.md).

## Pawned, Borrowed, Bound (v0.16)
From Debt 3 up, three in ten market trinkets come with a deal (`src/game/stickers.ts`). Each Debt adds one:

- **Bound** (Debt 3+): full price, and it can never be sold. A Hungry Ghost will not eat it.
- **Borrowed** (Debt 4+): half price. It works for five rounds, then crumbles at the end of the fifth. It sells for
  nothing.
- **Pawned** (Debt 5+): $1 now, then a $1 pawn fee on every round's pay receipt while you keep it. It sells for
  nothing.

Look: a coloured frame on the ware and on the rack slot (gold for Pawned, blue for Borrowed, red for Bound), the
deal in small caps under the name (`Bound · no sale`, `Borrowed · 3 left`, `Pawned · $1`), and a round counter on a
Borrowed trinket. The frames pulse once at the start of each Hour; a toast names any trinket that crumbles.
The satchel screen's Debt 3, 4 and 5 descriptions say which sticker each one adds.
Winning a run while holding a Pawned trinket marks it in the Collection: a dashed pawn-gold frame on its shelf,
"pawned" in its name for screen readers, and a **Pawned ☾ N** chip beside its win sticker (N is the highest Debt won that way;
`itemWins.pawned` in the profile).

## Achievements (v0.7)

44 achievements: 38 in five groups, plus four secret ones for beating the Moon, Hidden in the Weave (make a secret Loom pattern) and Cut from One Cloth (make a Pure Thread; see [Secret Loom patterns](#secret-loom-patterns)) (see [The Reckoning](#the-reckoning-v010)). The five groups: **Progress** (first Tally, surviving Nights, wins on Debt 3, 6 and 8, Endless, 5 satchels, 7 Daily Moons, all Training lessons, a Challenge win, every Challenge, skipping 3 rounds in a run), **Scoring** (10k / 100k / 1M Tallies, all 8 lines, Echoes, Overpaid, paying a Collector on the first or last Tally), **Building** (5 spirits, a legendary, level 3 spirits, full trinket rack, level 5 patterns, 10 Fortunes, all 4 seals, $50, 5 Charters, small and large bags, evolving a Spirit Tile), **Collectors** (meet every Collector, beat all three finales) and **Collection** (see every Spirit Tile). They are checked after every Tally and at run end, stored in the profile, and shown in the Collection's Achievements tab. Each maps one-to-one to a future Steam achievement.

## The Moon ledger (v0.7)

The run's 24 rounds are the debt owed to the Moon. On each reward screen a waxing Moon and a 24-dot track show how much has been repaid: coins fly from the round's score into the Moon, its lit phase grows, and the new dot pops. The Moon is full only after the last Collector, and a lost run shows how far the Moon got. (The top bar no longer carries a title mark with the phase: the ☰ menu button replaced it as the way out, and the round's place in the run is in the left panel.)

## The Reckoning (v0.10)

Every win pays the **principal**; it also quietly accrues **interest**. When enough has piled up, the Moon comes to collect it herself: a final duel that follows a Night 8 win.

### The ledger
- Each counted win adds **1 interest**, plus **1 more the first time that Satchel has won** (its "stamp").
- The Moon comes when **interest reaches 12 and at least 3 Satchels are stamped**. The fastest route is 9 wins (3 Satchels at +2 each, then 6 wins at +1).
- Daily Moons, Challenges, Endless and lost runs never add interest. Older profiles start with one interest per win plus one per Satchel already won with.
- The bars show in Records, a one-line summary shows on the victory screen, and the Records item on the title screen shows the interest. Interest is a placeholder name for the meter: Debt 2 is already called "Interest".

### The duel
After a Night 8 win with both bars full, the victory screen offers **"The Moon wants her interest"** (Endless is still available, and the Moon asks again after the next win). Taking it starts a **night 9 of three rounds**, with a Night Market before each. There is no tithe. The player's Night 8 win is recorded first, so losing costs nothing and the ledger stays full.

| Round | Rule | Debt (× Night 8 Collector base) |
|---|---|---|
| The Principal | Tiles fill the Loom in reading order: you choose the tile, not the cell. | 1.7× |
| The Vig | Every Tally that leaves the round unpaid raises its debt by 12%. | 2.0× |
| The Penalty | Lines that scored last Tally rest for the next. One fewer Burn. | 2.6× |

The Principal first had the Hawker's old rule (only a full Loom can Tally, hand size +1), which never bit: the bot
paid it in 95% of the Reckonings it reached, at a median 1.43× the debt. With reading order (both changed after v0.15.3)
it pays 81%, at 1.16×, still the easiest of the three, and the Moon is beaten in 34% of the Plain bot's winning runs
instead of 39% (`reckoning-probe.ts 400 1 plain`, Debt 1). The 1.7× debt stays.

Debts scale with the run's Debt level and Satchel like any other round. These three rounds are Collector definitions flagged `reckoning` and never drawn as an ordinary Collector. The Moon speaks in a bubble on the Loom, in the market and on the end screens (`src/ui/reckoning-talk.ts`): an opening, a line for each round, reactions to each Tally by how much of the debt it covered, and a closing line. Her lines come from saved shuffle bags like everyone else's. She remembers past Reckonings: after you have beaten her once she opens with a rematch line and, if you win, says you have done it again (the first win's lines are about tearing out Glim's page and freeing Wilbur's market), and if she has collected from you before she often says so when she opens ("I have closed this ledger on you twice").

Balance (bot-played, Debt 1, ~150 to 300 runs per satchel): the Moon is beaten in about 19 to 36% of the bot's winning runs (Lantern 19, Plain 26, Gambler 31, Ascetic 36). The bot is weaker than a typical player. Higher Debts could not be measured because the bot almost never wins there. Re-run with `npx tsx scripts/reckoning-probe.ts <runs> <debt> <satchel>`.

### Look
Each round has its own painted Loom background (`src/ui/collector-paintings.ts`), telling one story about the same debt. The Principal is the loan itself: one giant engraved gold coin standing round the Loom. The Vig is a coin turning in a dusk sky, throwing off rings of interest over growing stacks. The Penalty is the first coin again, cracking apart in a red storm. Nothing flashes. Without a graphics card to draw them, each round falls back to its plain scene (`reckon` field in `src/ui/loom-scenes.ts`): the Moon over the market's rooftops, growing each round. The Moon also wears two new faces: a cold one in the duel and a grudging one once she is paid.

### Rewards
- **The Usurer** (legendary Spirit Tile): on the Loom at Tally, ×Mult of 1 + 0.5 / 0.75 / 1 for each Tally already made this round. Unlocked by beating the Moon.
- Achievements (all secret): **Nothing Left Owed** (beat the Moon), **Vig-Free** (pay The Vig round in one Tally), **Square Account** (beat her on Debt 4 or higher), **Persistent Debtor** (beat her after she has collected 3 times).
- Once the Moon is paid, the ledger closes (a "PAID IN FULL" stamp on Records) and her title-screen chatter sometimes turns grudging.

## Run structure and meta-progression
- **A run** lasts 8 Nights, and each Night has 3 rounds: Dusk, Midnight, and a Collector boss.
  - The Moon's Tithe is due after each Collector.
  - Beating Night 8 wins the run. You can then keep going into **Endless** mode, where targets keep scaling, or, once the Moon's ledger is full, face her in **the Reckoning** (see above).
- **Satchels** are starting bags. Most are earned through the permanent unlocks below.
- **Debts** are difficulty levels. Each one includes the rules of every level below it.
  - Debt 1: every debt 10% lighter, and Collector rounds 20% lighter again (v0.9: most Debt 1 runs ended on a late Collector).
  - Debt 2: debts back to full, and Collector rounds need 15% more.
  - Debt 3: one fewer Burn.
  - Debt 4: the tithe is ×1.5.
  - Debt 5: interest is capped at $3.
  - Debt 6: all debts (score targets) ×1.2.
  - Debt 7: everything in the market costs $1 more.
  - Debt 8: Collector rounds need 30% more again.
  - Winning at your highest Debt unlocks the next one.
- **Saving:** the run auto-saves after every action. **Continue** on the main menu resumes it.
- **Records:** the Records screen tracks runs, wins, best Tally, furthest Night, highest Debt beaten, and the last 25 runs.
- **Collection:** a compendium of spirits, trinkets, Collectors, editions and satchels.
  - It is a cabinet: wooden shelves, with the picked item shown large beside them (above them on an upright phone).
  - Unlocks and Achievements are lists instead: every goal shows what it takes and your progress.
  - Spirits, trinkets and Collectors stand as indigo silhouettes until you've seen them in a run.
  - Spirits can be previewed at any level.
- **Seeds:** you can enter a seed to replay a run with the same draws. A run's **share code** (`K7P2QXM-AABAUN`)
  also carries its Satchel, Debt, Challenge and which unlockables could turn up, so a friend who pastes it plays the
  same run: exactly, if they have unlocked at least what the sharer had (a code never opens anything locked). Copy it
  from Run details, the pause menu or Records › Recent runs. See [docs/leaderboard.md](docs/leaderboard.md#shared-seeds).
- **Daily Moon (v0.6):** one seed per day, the same for every player. The day is the UTC day, so everyone in the world
  is on the same Daily at once and a new one rises at 00:00 UTC (the menu shows when, on the player's clock). It
  always uses the Plain Satchel, Debt 1 and the starting collection (no unlocks), so everyone faces the same run.
  Your best result each day is kept: furthest round first, then total debt paid, then best Tally. Records lists the
  last two weeks. Daily runs still count toward unlocks. Each player's best result per day also goes to a shared
  **leaderboard** (Records, Today and Yesterday, and a Daily Moon's end screen), ranked by the same three numbers: the
  desktop app's is on the developer's server, under a name the player picks; the hosted playtest page keeps its own
  (`daily/<their id>`, names from claude.ai). See [docs/leaderboard.md](docs/leaderboard.md).
- **Run recap:** the end screen charts each round's score against its debt, breaks the best Tally down by line,
  shows the final bag, and says in plain words why the run ended.

## Permanent unlocks
Like Balatro's decks and jokers, wins and milestones permanently unlock new content. Locked spirits and
trinkets never appear in the Night Market, so every unlock adds to the pool for all future runs. The
Collection has an **Unlocks** tab: every entry stands on a shelf, and picking one shows its condition and a progress
bar. New unlocks
appear as cards on the end screen, or as a toast the moment they happen mid-run.

**Satchels.** The first six are unlocked by milestones. After that, winning with a satchel unlocks the next one:

| Satchel | Unlock | Twist |
|---|---|---|
| Plain | always | the standard 27-tile bag |
| Lantern | reach Night 2 | starts with a common spirit; +1 spirit slot |
| Tide | reach Night 3 | no Knots; two of every Moon |
| Merchant's Purse | reach Night 4 | start with $14; tithe +$3 |
| Gambler's Pouch | reach Night 5 | +2 Omens and Stray Cat; hand −1 |
| Ascetic's Bowl | win once | only tiles 1–6 (a thin bag); +1 Burn; targets ×1.25 |
| Eclipse | win on Debt 2+ | starts with an Eclipse uncommon spirit; targets ×1.1 |
| Scribe's Case | win with Plain | every starting tile is Inked; targets ×1.45 |
| Festival | win with Lantern | Spirit Tiles 2× as likely in the slots; spirits $2 cheaper; +1 spirit slot |
| Pearl | win with Tide | Editions are 3× as common |
| Pawnbroker's Chest | win with Merchant's Purse | start with $2; interest capped at $10 instead of $5 |
| Fool's Cup | win with Gambler's Pouch | rerolls always cost $1; +1 Omen |
| Collector's Box | win on Debt 4+ | starts with a random Rare spirit; −1 Burn |

**Debt stickers.** Each satchel card shows a ☾ sticker with the highest Debt you have won with it, like
Balatro's stake stickers. The sticker changes colour as the Debt rises.

**Win stickers on every item.** Every trinket and Spirit Tile carries the same ☾ sticker: the highest Debt of a won run
that ended holding it (in the trinket rack, or in the bag for a Spirit Tile), like Balatro's joker stickers. Challenge
wins do not count (the same rule as Satchel stickers); the Daily Moon does. Kept in `profile.itemWins`, raised by
`recordItemWins` when a won run is recorded, never lowered. It shows beside the item's name in every description (the
Night Market, the rack, the Collection) and beside it on its Collection shelf ("☾ 3"). The run-won screen lists the
stickers the run raised: a strip of item icons with their new ☾, or, when the run also unlocked something, one card in
the Unlocked strip (the sheet never scrolls). Debts 7 and 8 have a gold sticker, Satchels' included.

**Spirit Tiles (13 locked at the start)**

| Spirit | How to unlock |
|---|---|
| Bell Ringer | finish every Training lesson |
| Weeping Willow | own 5 spirits at once |
| The Moon's Clerk | buy 15 spirits across all runs |
| Paper Tiger | score 50,000 in one Tally |
| Star Reader | raise a pattern to level 5 in one run |
| The Debt Collector | hold $40 at once |
| Hollow Mask | reach Night 6 |
| Thunder Kirin | win a run |
| The Usurer | beat the Moon in the Reckoning |
| The Old Moon | win on Debt 3+ |
| Lady of Lanterns | win with 3 different satchels |
| Fox of Many Tails | hold 4 Fortunes at once |
| The Jade Emperor | have 6 sealed tiles in your bag |
| Nine-Tailed Fox | use 30 Fortunes across all runs |

**Trinkets (6 locked at the start)**

| Trinket | How to unlock |
|---|---|
| Loaded Die | play 5 runs |
| Full Moon | score all 8 lines in one Tally |
| Lone Lamp | win with 2 or fewer trinkets |
| Hourglass | win with Ascetic's Bowl |
| Stamp Album | have all 4 kinds of Wax Seal in your bag |
| Lucky Red Envelope | use 8 Fortunes in one run |

**Glim's kit (locked at the start, all together)**

| Unlock | How to unlock |
|---|---|
| Glim's kit: Notched Stick, Hand Warmer, Peeking Glass, Calling Card, The Slip Runner, Marked Coin, Bookie's Whistle, Glim's Book and Glim's Favour | win one of Glim's wagers |

**Implementation.** All unlock rules live in a single registry in `src/game/unlocks.ts`. Each entry has a
condition that is checked against the profile and the current or finished run. Unlocks are stored as keys
in `profile.unlocks` and are never taken away. A new run takes a snapshot of what is still locked, so a seed
replays the same way until you unlock something new. Older profiles are given anything their existing
stats already earned the first time they load.

## Onboarding and Training
- **Welcome:** on first launch, a modal offers the first lesson or lets you skip straight to a run.
- **Training Grounds:** available from the main menu at any time. It has 8 hands-on lessons, each with a fixed setup and a coach:
  1. First Weave: placing tiles, reading lines, your first Tally.
  2. Patterns & Crossing Lines: Triads, Chains, and one tile scoring in several lines.
  3. Burning Bad Draws.
  4. Spirit Tiles: when-scored, position, on-place and held abilities.
  5. Trinkets & Order.
  6. The Night Market: buy, merge, upgrade, sell, editions, interest.
  7. Fortunes, Seals & Packs: using Fortunes on hand tiles, the Vermilion Seal.
  8. Collectors & the Tithe.
- **How lessons work:**
  - The coach highlights the relevant UI and waits for you to actually do the thing before moving on.
  - Lessons can be replayed and have no effect on your runs.
  - Completed lessons are ticked off.
- **Quick Reference:** a panel below the lessons on the Training screen covers scoring order, enhancements, editions and economy.
- **In-run tips:** one-time tips appear the first time you meet each new system (first spirit, first market, first boss, and so on).
  - They show one at a time and fade on their own.
- **Tooltips:** hovering any tile, spirit or trinket shows its full ability, its next level, and its Edition.

## Art direction: a pixel-art night market
The full spec is **[docs/design-language.md](docs/design-language.md)**; this is the summary of what shipped by v0.9.29.
- **Look:** pixel art lit by lanterns, hard edges, warm light on deep indigo. Not neon, not CRT, not glossy, not photoreal.
  (The earlier "ink & gold" painted look, the glossy painted item pilot in `art/market-style.md`, and the soft rounded UI were all replaced.)
- **Tiles:** ivory pixel sprites (28 × 30 art pixels, thick bottom edge). Suits are drawn on the same grid and read by silhouette: a **coin** ring, a **crescent moon** and a **knot** clover. Rank is a 5 × 7 numeral in the suit colour. Code: `src/ui/pixel-tiles.ts`.
- **Chrome ("Notched"):** flat fills, a 2 px outline with the corner pixel cut out, a light bevel top-left and dark bevel bottom-right, hard drop edges and square corners everywhere. Buttons have a lip that presses down 4 px. The Loom keeps its red lacquer frame and gold is for money and the one thing that matters on a screen.
- **Item art:** one 256 × 256 webp per trinket, spirit, charter, Collector, Fortune, Star, Tag, pack, achievement and challenge, in a pixel style with a dark outline and soft cel shading (the prompt is the `style` field in `art/market/manifest.json`, model Recraft V4). Drop-in rule: `src/assets/art/<kind>/<id>.webp` replaces a glyph automatically (see `src/assets/art/README.md`).
- **Market:** framed cards with a centred art window, a rarity frame, a gilded Charter and a slate table for Spirit Tiles. Spirit Tiles also sit in the top bar beside the Trinket rack.
- **Booster packs:** lucky-bag packets (paper pouches tied with cord and a wax seal), each kind with its own shape and colour (`art/proposed-packs/C_*`). Opening one plays a shake-and-flash whose strength scales with the best rarity in the pack; click skips it, and reduced motion and resuming a saved run skip it. Logic and timings: `src/ui/pack-reveal.ts`, `src/ui/pack-fx.ts`.
- **Type:** Fraunces (display and prose) and JetBrains Mono (numerals and labels), both bundled; a pixel one-line logo on the title screen.
- **Accessibility:** Motion levels, colour-vision palettes, High contrast, a Plain font, rarity marks and Tap-first inspecting (details in the design language page).
- **Audio:** soft pentatonic plucks that climb in pitch as a Tally chains, a wind-chime feel and not a casino jingle. Music: none for now. The first theme, "Smoky Shuffle" (v0.9), was removed and a new song is being written (see `src/assets/music/README.md`). The player for it stays: one recorded theme, looped with a crossfade. When a run is lost it goes through a low-pass filter with a slow wobble and slows slightly, so it sounds underwater, and recovers when you leave the end screen.
- **Tone:** wry folk tale. The Moon is a sleepy creditor, and the Collectors are odd night-market characters.
- **Character lines fit the situation:** a line may only assume what every player can have at the moment it plays. If it says
  "again", "last time", "your record", "your best", names a win or a loss, says the run came close (or did not), or leans on the
  Night, the hour or the Reckoning, tag it with a gate: `[[runs1]] Back for more? Wonderful.` (`src/ui/dialogue-gates.ts`;
  `!` negates, several tags are comma separated). The shuffle bag deals only eligible lines, every eligible line still plays
  once before any repeats, and a call that passes no context is treated as a player who has done nothing yet. A new pool must
  pass the gate tests (every line reachable, every tagged line held back where its gate fails, something to say to a newcomer).
  Add new lines at the end of a pool so saved bags stay valid. Do not claim anything about the player's clock (the Daily turns
  over at 00:00 UTC), and do not name a removed mechanic. A player with no finished run and no run in progress hears the Moon's
  `firstLaunch` pool on the menu; the first lost run gets `firstLoss`. The audit, with every pool and what it assumes, is in
  [docs/dialogue-audit.md](docs/dialogue-audit.md).
- **Known art gaps:** the booster packs are chunkier than the other item art; the Tally payout sheet and the mid-round scoring effects (line traces, popups, the PAID stamp) still use soft glows and eased motion.

## Balance notes
Balance is tested with a bot that plays complete runs: `npm run balance`, about 1,000 runs in roughly 4 minutes on
4 cores. The results are written to [docs/balance-report.md](docs/balance-report.md).

**The bot**
- **Placement:** places tiles greedily, using a lookahead that treats empty cells as wild tiles.
- **Burns:** burns weak hands, and keeps "while held" spirits in hand.
- **Shopping:** buys by rarity, with some randomness so every item gets tried, while saving for the tithe.
- **Skill level:** roughly a competent beginner. Good human players should beat its numbers.

**Targets the tuning aims for (bot at Debt 1)**
- About a 20–25% win rate, with deaths spread across Nights 4–8 and almost none on Nights 1–2.
- Each round's median score should be about 2× the target on Night 1, falling to about 1.1–1.4× on Night 8.
- Each Debt level should cost the bot roughly 1–2 rounds of survival.
- Every Collector should cause a similar share of deaths.

**Changes made in the first tuning pass**
- **Score targets:** reshaped the target curve (`TARGET_BASE`, `HOUR_MULT = 1 / 1.4 / 2`).
- **Collectors:**
  - Added a debt multiplier to each Collector.
  - Redesigned the Warden. It used to seal all four corners, which cut scoring to 7% of normal and caused half of all deaths.
- **Trinkets:**
  - Tide Jar now empties each Night and pays +1 Mult per 2 Moons. Before, its win rate was 50% vs 2%.
  - Buffed Tin Crown, Moth Wing, Lucky Seven and Three Fates.
  - Blank Domino is $1 cheaper.
- **Spirits:**
  - Buffed Twin Sisters and The Dyer.
  - Nerfed Star Reader.
  - Legendary spirits now cost $10 (from $12).
- **Satchels:** retuned Scribe's Case, Gambler's Pouch, Eclipse, Festival and Pawnbroker's Chest, and redesigned Ascetic's Bowl.
- **Debts:** softened Debts 2, 5 and 6 so each step is a similar size.

**v0.9 difficulty pass (bot, 50–60 runs each, Debt 1, Plain)**
- Most Debt 1 runs ended on a Collector round on Nights 5–8, so Debt 1 now makes Collector rounds 20% lighter on top of its 10% easing. The bot's win rate went from 10–12% to 20%, and rounds cleared from 17.5 to 19.5 of 24. Debt 2 and up are unchanged.
- Challenges at the same Debt: Spirits Only 18%, Penny Pincher 18%, Paper Moon 20%, Glass Loom 12% (very sensitive to the shatter rate: 6% at 1 in 4 and 74% at 1 in 8, so it uses 1 in 5 with heavier debts), Fortune's Fool 14%.

**Known limits**
- The tithe almost never ends a bot run, because the bot always saves for it. Human players who overspend will feel it more.
- The bot ignores The Fog (it can see hidden suits), so that Collector is harder for humans than the report shows.
- Legendary spirits appear rarely (Night 3 on, 4 in 101 Spirit offers), so there is little data on them yet.
- Legendary Spirit Tiles now cost $8 and $9 (were $10 and $12): the bot could afford only 9% of legendary offers while keeping its tithe reserve (none bought in 200 Debt 1 runs); at $8/$9 it is 21%, with Debt 1 and Debt 3 win rates unchanged at 36% and 11%. Probe: `scripts/legendary-probe.ts`.

## Difficulty curve, December 2026

**Problem (v0.19.1).** A fresh-eyes playthrough paid 5 of 6 rounds on Nights 1-2 with the first Tally. The bot agreed:
70% of Night 1-3 rounds paid on Tally 1 (Dusk 99% on Night 1), only 7 of 351 Debt 1 losses came before Night 4, and 209 piled up on Nights 7-8. Early play taught nothing about risk, then there was a wall.

**Change.** Only the base curve moved (`TARGET_BASE` in `src/game/run.ts`); `HOUR_MULT`, Collector multipliers, Debt mods and the Reckoning's multiples are untouched. Nights 1-3 are steeper, and Nights 4-8 are retuned after the Spirit and Charter price cut and the bot's better Charter shopping (see the pricing section), which made the bot far stronger: the first curve (3.8k to 92k) plus those changes gave a 59% Plain win rate.

| Night | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| v0.19.1 | 2,000 | 5,000 | 10,000 | 16,000 | 26,000 | 42,000 | 66,000 | 110,000 |
| Final | 3,900 | 6,900 | 12,500 | 22,000 | 42,000 | 68,000 | 96,000 | 135,000 |

The Reckoning scales from Night 8, so its rounds are 23% heavier than before (110k to 135k).

**Save compatibility.** A round's target is stored on the run (`run.target`) when the round starts, so a run saved mid-round keeps its old target. Later rounds use the new table.

**Measured on the new prices and bot** with `scripts/curve-probe.ts` (Plain Satchel, Debt 1, 600 runs; per-round Tally counts come from playRun's `rounds` option). The v0.19.1 column is the old curve on the old prices and bot (300 runs, so its loss counts are per 300; the final column's are per 600).

| | v0.19.1 | Final |
|---|---|---|
| Win rate, Plain, Debt 1 | 30% | 32% |
| Win rate, all satchels, Debt 1 (`npm run balance`) | 37% | 38% |
| Nights 1-3 paid by Tally 1 | 70% | 45% |
| Night 1 Dusk paid by Tally 1 | 99% | 56% |
| Avg Tallies per round, Nights 1-3 | 1.01 to 1.66 | 1.40 to 1.85 |
| Losses on Nights 7-8, share of all losses | 104 of 211 (49%) | 88 of 409 (22%) |
| Losses by Night 1..8 | 0 2 9 27 30 39 48 56 (of 300) | 1 7 31 57 124 101 48 40 (of 600) |

Debt 3 and Debt 6 win rates (all satchels, `npm run balance`): 14% and 1% before, 12% and 1% now. Debt 3 and 6 are still harsh early; whether to ease their Debt mods on Nights 1-2 is the owner's call and was left alone.

Losses are now centred on Nights 4-6 (the Collectors there with a still-small build) instead of Nights 7-8, and Night 2-3 losses exist but are few: the first two Nights teach tension through second Tallies (about 55% of rounds need one), not through failure. Night 1 Dusk is at 56%, slightly under the 60-70% aim.

## Spirit and Charter pricing, December 2026

`scripts/systems-probe.ts` (the fresh-eyes audit) found that the balance bot wins more with Spirit Tiles or Charters taken out of the market: 31% at baseline, 56% with no Spirit Tiles, 40% with no Charters (Plain Satchel, Debt 1). `scripts/pricing-probe.ts` (parallel; `--use` prints how each Spirit was used) measured why, 400 to 600 runs per row, 95% error about ±5 points.

**Diagnosis**
- **Spirits: the price, not the bot or the power.** Given away free, Spirit Tiles take the bot to 89% (it then buys 8.5 and merges them), so the abilities are strong. The bot plays them sensibly: a Spirit is in the bag for about 22 Tallies a run, sits on the Loom in about 35% of them and scores in the same share; "while held" Spirits are held in 60 to 65% of the Tallies they are in the bag for, and win about as often as the rest. It rarely upgrades (final level 1.2 on average), as the upgrade costs more than a duplicate. The loss is that about $22 of Spirits crowds out Fortune and other packs: with no Spirits the bot opens 7.2 packs instead of 3.4, and with no packs at all it wins 19%. Win rate is steeply price-sensitive (old bot): Spirits $1 cheaper 33%, $2 cheaper 49%, $3 cheaper 55%, $4 cheaper 71%, $2 dearer 40%.
- **Spirits against trinkets** (two random items of one rarity given free; the win-rate gain over the 31% baseline): common Spirit +9, trinket +14.5; uncommon Spirit +18, trinket +11; rare Spirit +22.5, trinket +30; legendary Spirit +23.5. Both cost about the same by rarity, so common and rare Spirits were the dearer buys.
- **Charters: the bot, then the effect, then the price.** The bot signed any Charter it could pay for before looking at the shelves, and 5 of the 13 tier-1 Charters were worth nothing to it (Tinderbox, Haggler, Lantern Row and Spirit Shelf measured -3 to -11 points when given free, Peddler's Pass -3). At $5 it signed 5 a run and won 19%. The tier-2 Charters are the prize: given free on top of their tier-1, Insomniac +37, Moneylender's Seal +41, Observatory +37, Crystal Ball +27, Prismatic Glass +16, Pardon +12, Bottomless Pocket +4. But a tier-2 is one card in about 13 on any Night, so a tier-1 is mostly a ticket for it. A $10 Charter is also most of a market ($12 held on average).
- **Bot change** (`scripts/bot.ts`): the Charter now competes with the shelf items on a worth the bot assigns (`CHARTER_WORTH`, from the free-Charter measurements; a Charter it cannot use is not bought), instead of being signed first. Alone, this takes the baseline from 31% to 41.5% and makes Charters neutral (41.5% with them, 39.8% without), so the "$10 Charters lose runs" reading was mostly the bot. `RunRecord.spiritUse` records how each Spirit was used.

**Change** (Plain Satchel, Debt 1, ablation deltas against the baseline of the same row)

| | before | after |
|---|---|---|
| Spirit Tiles | common $4–5, uncommon $5–7, rare $8–9, legendary $8–9 | common $2–3, uncommon $3–4, rare $5–6, legendary $6–7 |
| Spirit Pack | $6 | $5 |
| Charters, tier 1 / tier 2 | $10 / $12 | $8 / $12; cheap pairs $6 / $9 |

Upgrades (price + 2 × level) and sale prices follow the Spirit's price. No Spirit or Charter ability changed. Commons came down $2, uncommons $2 to $3, rares $3 (they were the weakest buy against rare trinkets) and legendaries $2.

| Debt 1, Plain, bot | win | no Spirit Tiles | no Charters |
|---|---|---|---|
| before (old bot, old prices), 300 to 400 runs | 31.0% | 54.8% (+23.8) | 39.8% (+8.8) |
| old prices, new bot | 41.5% | 64.8% (+23.3) | 39.8% (-1.7) |
| after (new prices), 600 runs | 61.8% | 67.2% (+5.4) | 61.5% (-0.3) |
| after, on top of the difficulty-curve branch (`claude/difficulty-curve-dec-2026`, c0b22a4), 600 runs | 62.3% | 65.7% (+3.4) | 62.8% (+0.5) |

The deltas hold on the new curve. The absolute Debt 1 win rate roughly doubles (31% to 62%), a third of that from the bot's Charter play and the rest from the Spirit prices, so the curve needs to be tuned after this lands, not before. The "no Spirit Tiles" gap is at the edge of the ±5 target (error ±2.8 on a gap). It is held up by Fortune packs, the bot's best buy, which a bot with no Spirits opens 8.9 of a run: if Fortune packs are ever trimmed, Spirits can cost a little more.

**Notes for the market redesign.** Prices are set against trinkets rarity by rarity, not against how often a Spirit is offered, so they hold if Spirits share slots with trinkets. Recommendation: offer the Charter from Night 3, not Night 1 (a first-run player with $9 sees an item they cannot afford, and a tier-1 is only a ticket); and offer a tier-2 with a higher chance once its tier-1 is signed, because one in 13 makes the tier-1 a poor lottery ticket. Wilbur's lines quote no prices; only `buyKey` treats a ware costing $10 or more as dear, and no Spirit now does.

## Roadmap to Steam
1. **Feel pass** (first version done in v0.4):
   - **Done:** glowing line traces, spirit name callouts with a bell, a count at the Loom (big Chips and Mult plates, the total landing in the debt box as the new score), hits sized by their share of the round's debt with only the paying one taking the whole screen, a PAID stamp with a coin burst, and generated music with different moods for the menu, the round and the market. Music, sound and screen shake can each be turned off, and screen shake also respects the system's reduced-motion setting.
   - **Done in v0.7:** touch drag-and-drop with a ghost tile and live preview, a Fortune cast animation, the Moon ledger, queued toasts.
   - **Next:** recorded music.
2. **Content:** ~~seals, Fortunes, booster packs~~ (done in v0.5, along with 16 spirits, 5 Collectors and 6 trinkets). ~~About 60 trinkets, a final Collector~~ (done in v0.6: 62 trinkets, 3 final Collectors). ~~More spirits~~ (done in v0.7: 80). ~~Charters~~ (done in v0.8: 22; 24 since v0.9.28 added the Spirit Shelf and Grand Shelf).
3. **Meta:** ~~run save/resume, unlockable satchels, Debts, run history~~ (done in v0.2). ~~Daily seeded run~~ (done in v0.6). ~~Achievements~~ (done in v0.7, 37 as of v0.9). ~~Shared daily leaderboard~~ (done in v0.9 on the hosted playtest page; and, since v0.15.1, for the desktop app on the developer's server; a Steam build would use Steam leaderboards).
4. **Art:** ~~tile, trinket, spirit, Collector and pack art~~ (done in the v0.9.x pixel pass, generated with Recraft and hand-checked). **Open:** redraw the booster packs to the same pixel size as the other item art, a pixel pass on the Tally payout sheet and the mid-round scoring effects, final art for the Moon ledger, and a commissioned art pass before a Steam launch.
5. **Ship:** wrap the web build with **Tauri** (small binaries) or **Electron + steamworks.js** (simplest
   Steam API path for achievements and cloud saves). The Vite build uses relative paths for this reason.
   ~~Bundle fonts locally~~ (done: Fraunces and JetBrains Mono, OFL). A Tauri wrapper lives in `src-tauri/` and builds on Linux; it still needs testing on Windows and macOS, a Steamworks binding (achievement ids already use Steam's `ACH_` style) and cloud saves.
6. Steam page, demo for Next Fest. ~~Controller support~~ (done: spatial navigation with face-button shortcuts; tested with a simulated pad, still needs a pass on real hardware and Steam Deck).

## Title screen

One quiet column on a flat ground (`src/title.css`): the logo, a small Moon with her line beside her, the menu, and Settings. A thread runs down the list with a gold knot at the row being pointed at, focused or padded onto. Each row's note is only a count or a date ("0/8", "6 days left"), and a row with nothing to report has none. When there is a run to continue, its row carries eight night-moons and "Night 2 · Dusk". v0.24.0 put the menu in a painted night scene with a large Moon; it was too busy to read, so this returned to the older menu, tightened (the "Main menu options" board, option B). The night scene lives on behind New Run (`src/ui/night-sky.ts`).

The Moon (its face never changes) opens the menu with a line and answers each row from `src/ui/moon-talk.ts`; her last line stays up. Lines come from a shuffled bag per row, so every line plays before any repeats and the same line never plays twice in a row; bags persist in localStorage. She has one line per row each time the menu opens: pointing at a row again repeats its line, so sweeping the menu does not run through her lines (the same rule as Wilbur's and Glim's).

On touch there is no hover, so pressing and holding a row (~0.4 s) makes the Moon speak without opening it; a quick tap opens it. Locked rows use `aria-disabled` (not `disabled`) so they can still be held and heard.

Rule: her line must never resize or move anything. It has a fixed-size place reserved at all times; long lines shrink their own font via `fitText`. Keep that true for any new talking element. What she is saying lives in module scope because the whole screen re-renders on every state change.

## New Run: the peddler's stall

Unlocked satchels glow in the lit niches of a cabinet and locked ones wait in the dark with how to unlock them. The one being looked at stands large on the counter with its rule, and its niche is empty; reading a locked one does not change the pick, and the counter says which satchel Begin will take. The Debt buttons, the rules they stack, the seed box and Begin are on the counter's front, which is as tall as the longest rules list open, so choosing a Debt moves nothing. The wood, roof and lanterns are drawn on the canvas around the boxes the page lays out (`stallScene` in `src/ui/night-sky.ts`), so the stall fits every window.

## Win screens

- **Collector cleared (nights 1–7)**: no Moon. The Collector's stamped SENT HOME portrait, a parting line and the rule lifted (`collector-lines.ts`), the eight-night track, then the payout lines tally one after another (`tally.ts`, CSS delays) and reveal the purse and what is left after the tithe. Finished or reduced-motion sheets show final figures instantly.
  The sheet never scrolls on the stage. Its widths follow the text size, so receipt lines do not wrap; on the compact
  stage (which can be as short as 640 px) the Collector and their line sit to the left of the receipt and its button
  rather than above them, and the sheet moves over so the cloth still weaves in at its right; and a receipt that is still too long steps the sheet's text down (`fitText` in `stage.ts`,
  each payout on its own, never below 85%, and never under the type floor). `tests/e2e/viewports.e2e.ts` opens every Collector's payout, with their
  longest line over an eight-line receipt, at each window size.
  Each Collector has eleven general parting lines (`collector-exit-more.ts`), plus two for being paid with the round's last Tally and two for being paid twice over or more; a Collector paid either way says one of those lines three times in five. Lines come from saved shuffle bags (`dttm.collectortalk`), so a Collector met again in a later run says something new. The line is chosen as the paying Tally lands and kept on the run (`run.collectorSays`), so the sheet, a reload and the final win screen all show the same one.
- **Dawn, Debt-Free (final win)**: the Moon with one fixed quip (`winQuip`, stored in `stats.quip`; pools for base, hard debts, Daily, and each finale Collector), a jade PAID IN FULL statement, and a SENT HOME panel for the finale Collector.

### Practice seeds
Typing `@NAME` as the seed (setup screen) jumps straight to one fight: any Collector by id (`@FOG`, `@TAX_MAN`, `@HOLLOW_MONK`…), the finale (`@MOON`, `@ECLIPSE`, `@BLOOD`) or a Reckoning round (`@RECKONING`, `@VIG`, `@PENALTY`). It works with any Satchel and Debt. A practice run records nothing (no wins, ledger, unlocks or achievements), and Retry replays the same fight. Plain seeds such as `tc7` (The Tax Man) still just fix the Night 1 Collector in a normal run.

## The cloth

Every run weaves a cloth: a keepsake with no effect on play, scoring or balance, and no draw from the run's random
numbers. Each settled round (won or lost; skipped rounds weave nothing) adds one band to `RunState.cloth`: night,
round, the best pattern scored, the suit most scoring tiles were, and the Collector. `src/ui/cloth.ts` draws it from
those bands alone: a motif per pattern, a thread colour per suit (colour-blind modes change the threads and count the
suit in dots on the left edge), diamonds edged in gold for Collectors, a gold hem for a win and a frayed end for a
loss. It hangs in the right panel's leftover height (never pushing it), weaves in beside the receipt, unrolls beside
the end statement on wide windows, and finished runs' cloths are kept in Records › Cloths (the newest 60, up to 96
bands each). Saves from before cloths simply have fewer bands.
