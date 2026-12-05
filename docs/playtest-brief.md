# Playtest brief: Debt 2–3, the tithe and the Night 7–8 wall

The bot has been pushed as far as it usefully goes (see [DESIGN.md](../DESIGN.md), "Balance notes"). These
are the questions only people can answer. Each one lists what the bot saw, so you can tell whether you feel the same.

## What changed in this balance pass
- **Debt 2** no longer adds 15% to Collector rounds (that moved to Debt 3). Bot: 5% to 8% wins, 15.3 to 16.7 rounds.
- **Collectors** retuned so each costs about the same share of its rounds (median ~5%): Spider, Parrot, Ox and
  Hollow Monk easier; Hawker, Tide harder; The Eclipse easier (0.33 to 0.24 after the Fog fix).
- **Lady of the Moon** trimmed (+0.15 / 0.25 / 0.4 Mult per Night cleared); **Merchant's Purse** tithe +$2.

## Questions
1. **Debt 2 on a first win.** After winning Debt 1, is Debt 2 a fair step up or a wall? Bot: Debt 1 wins 24%, Debt 2 about 8%. If you lose, note the Night and Collector.
2. **Debt 3.** Does losing a Burn *and* 15% more on Collector rounds feel like one bump or two? (The bot clears 14.5 rounds here against 16.7 on Debt 2.)
3. **The tithe.** Do you ever get caught short? The bot almost never does (2 of 428 runs) because it always saves; a bot that ignores the tithe dies to it in 95% of runs by about Night 4. Note any run where the tithe ended it, what you bought the round before, and whether the warning was clear enough.
4. **Nights 7 and 8.** About 3 in 10 bot runs end here. Does it feel like a climax or a stall? Note whether you died with unspent gold.
5. **Collector feel.** Any Collector that felt unfair or free? Especially Spider, Parrot, Ox, Hawker, Tide and The Eclipse. The bot plays the Fog and the Eclipse blind but averaged over suits, so people may find them harder; people can dodge Parrot's repeats, so it may be easier.
6. **Lady of the Moon and Merchant's Purse.** Does either feel like an auto-pick or a trap?

## Reporting
Use the in-game feedback box: it attaches the version label (`v0.9.x · date · hash`). Add the Night, the Collector and the satchel and Debt yourself; for a Daily Moon, the date is enough.

## Reproducing numbers
```bash
npm run balance                              # full report (Debts 1, 2, 3, 6, 8), docs/balance-report.md
npx tsx scripts/collector-probe.ts 100 spider   # one Collector forced every night
npx tsx scripts/finale-probe.ts eclipse 300     # a finale, among runs that reach Night 8
npx tsx scripts/legend-probe.ts lady_moon 150   # a Legendary Spirit given at the start (use `none` for the control)
```
