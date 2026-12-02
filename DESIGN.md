# Debt to the Moon — Game Design Document

> *A night-market roguelike of tiles, lines and lunar debt.*

## Pitch

You owe the Moon. Every night you sit at the **Loom**, a 3×3 grid, and weave tiles drawn from your bag.
When the Loom fills, all **eight lines** (3 rows, 3 columns, 2 diagonals) are read like slot-machine
paylines. Each line scores a mahjong-flavoured **pattern**, and every scoring line pours its Chips and Mult
into one shared pool, so the score multiplies. Clear three hours a night, pay the Moon's **tithe** at dawn,
and survive eight nights.

## What it takes from its inspirations (and what it does differently)

| Inspiration | What we borrow | Our twist |
|---|---|---|
| **Balatro** | Chips × Mult scoring, joker-style passive items, planet-style upgrades, blinds with boss modifiers | You don't *select* a hand. You *place* tiles in space, and one tile can sit in up to **4 lines** (the center), so placement is the puzzle |
| **CloverPit** | Paylines on a 3×3 grid, a looming debt deadline, the pull between saving and spending | The grid is filled by the player, not spun by the machine. Luck comes from your draws; skill is where you put them |
| **Dungeons & Degenerate Gamblers** | Building your deck (bag) of odd components, enemies that bend the rules | Collectors (bosses) change the *board itself*: sealed cells, dead lines, hidden suits |
| **Mahjong** | Suits, numbered tiles, sets (triads) and runs (chains) | Three tiles per line, so patterns are quick to read; wild "Omen" tiles |

## Core loop

```
Night (×8)
 ├─ Dusk          → reach the target in 3 Tallies → earn gold → Night Market
 ├─ Midnight      → bigger target                → earn gold → Night Market
 └─ The Collector → boss rule + biggest target   → earn gold → PAY TITHE → Night Market
```

### One hour (round)
1. Draw up to **5 tiles** (hand size).
2. Place tiles one at a time into empty Loom cells. You draw back up after each placement.
3. **Burn** (2 per hour): discard any selected hand tiles and redraw.
4. When the Loom is full it auto-**Tallies**. You may Tally early; partial lines just don't score.
5. Reach the hour's **debt** (target score) within **3 Tallies** or the run ends.

### Scoring
For each of the 8 lines, in order (rows, columns, diagonals):
1. Classify the 3 tiles. Only the line's best pattern counts.
2. Add the pattern's **Chips** and **Mult** to the shared pool.
3. Each tile in the line adds its **number as Chips**, plus its enhancement effect.
4. Trinkets react (per tile, per line, at the end).

**Final = Chips × Mult.** Because lines pool together, filling more lines grows the score roughly with the
square of the number of lines. The center cell is in 4 lines and corners in 3, so position matters a lot.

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

### Tiles and enhancements
- **Gilded**: +$1 when it scores (once per Tally). Builds your economy.
- **Inked**: +20 Chips every time it scores.
- **Ember**: +4 Mult every time it scores.
- **Glass**: ×1.5 Mult every time it scores, but has a 1 in 4 chance to shatter after the Tally.
- **Omen** (special tile): wild. It counts as whatever makes each line best, and can count as a different tile in each line.

### Economy and the Tithe
- Hour payouts: $3 / $4 / $6, plus $1 per unused Tally, plus interest of $1 per $5 held (max $5).
- **Tithe** due after each Collector: $4, 6, 8, 11, 14, 17, 21, 25. If you can't pay, the run ends.
- This is the CloverPit tension: interest rewards saving, the tithe punishes broke builds, and the market
  tempts you to spend.

### Night Market (shop)
- 2 **Trinkets** (passive powers, max 5 slots, order matters, sell for half)
- 2 **Tiles** (often enhanced, sometimes an Omen)
- 2 **Constellations** (level up a pattern)
- **Reroll** ($2, +$1 each time) and **Erase** a tile from your bag ($3, once per visit)

### Collectors (bosses)
The Tax Man (center sealed), The Fog (hand suits hidden), The Ox (−1 Tally), The Weaver (no diagonals),
The Glutton (−2 hand size), The Thief (leftmost trinket disabled), The Crooked Mirror (no rows),
The Ash Widow (no Burns), The Warden (corners sealed). Tonight's Collector is shown from Dusk on, so you can plan for it.

### Trinkets (28 in the prototype)
These are grouped into build archetypes so runs have identity:
- **Suit builds:** Jade Frog (Coins), Tide Jar (Moons, grows over the run), Knotted Rope (Knots), Spindle, Loaded Die
- **Geometry builds:** Paper Lantern (center scores twice), Cracked Mirror (diagonals), Tin Crown (corners), Full Moon (all 8 lines)
- **Pattern builds:** Three Fates (Triads), Rope Ladder (Stairs/Chains), Twin Koi (Pairs), Prism Moth
- **Low-number builds:** Iron Bell (1–3 score twice), Lucky Seven
- **Contrarian builds:** Empty Bowl (rewards *empty* cells), Moth Wing (rewards few lines), Lone Lamp (rewards empty trinket slots)
- **Economy:** Coin Purse, Pawn Ticket, Old Ledger, Gilded tiles
- **Rules:** Blank Domino (+hand), Spare Match (+burn), Hourglass (+tally)

## Art direction: "Ink & Gold Night Market"
- Deep indigo night sky with a warm moon glow and sparse stars. Not neon, not CRT.
- Tiles are carved bone/ivory with thick bottoms like mahjong tiles. Suits are drawn as simple ink glyphs:
  a square-holed **coin** (ochre), a **crescent moon** (indigo), a looping **knot** (vermilion).
- Red-lacquer frame around the Loom with gold-leaf trim. Gold is used for money and important highlights.
- Fonts: Fraunces (display serif, a storybook feel) and JetBrains Mono (numbers).
- Audio: soft pentatonic plucks that climb in pitch as a Tally chains. The goal is a wind-chime feel, not a casino jingle.
- Tone: wry folk tale. The Moon is a sleepy creditor, and the Collectors are odd night-market characters.

## Balance notes
`npm run sim` runs a greedy bot with no trinkets. Currently it scores about 3,000 per Tally
(random placement scores about 800). Targets start at 1,200 and reach about 200k on night 8, so the late game
needs trinket synergies and upgraded patterns. This is a first pass and needs playtesting.

## Roadmap to Steam
1. **Feel pass:** drag-and-drop polish, screen shake, line-trace animation, a real music loop, juicier number popups.
2. **Content:** about 60 trinkets, 15 Collectors, tile "stamps" (seals), consumable "Fortunes" (one-shot spells), booster-style tile packs.
3. **Meta:** run save/resume, unlockable starting bags (e.g. "Moon-heavy", "No Knots"), ascending difficulty "Debts", run history.
4. **Art:** commission or paint final tile and trinket art, Collector portraits, an animated Moon on the HUD.
5. **Ship:** wrap the web build with **Tauri** (small binaries) or **Electron + steamworks.js** (simplest
   Steam API path for achievements and cloud saves). The Vite build uses relative paths for this reason.
   Fonts should be bundled locally before shipping (currently loaded from Google Fonts).
6. Steam page, demo for Next Fest, controller support (the keyboard grid mapping already maps to a gamepad).
