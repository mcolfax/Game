# Daily Moon, leaderboard and shared seeds

## The Daily Moon's seed

- One Daily per **UTC day**, the same for every player in the world at the same moment. A new one rises at 00:00 UTC;
  the menu says when on the player's own clock ("new at 4 PM"), and redraws itself when it happens.
- The seed comes from the date alone (`DAILY-YYYY-MM-DD`, `src/game/daily.ts`), so it needs no server, works offline,
  and is the same on every device. Daily runs always use the Plain Satchel, Debt 1 and the starting collection, so a
  player's unlocks and settings never change what is dealt (`tests/daily.test.ts`).
- Where the leaderboard server can be reached, the game takes the day from the server's clock (`daily_clock`), so a
  device whose clock is wrong still plays the same Daily as everyone else.
- Typing today's or a future Daily seed into New Run is refused: the Daily is played from the Daily Moon only. A past
  Daily can be replayed from its share code (Records › Recent runs).

## The leaderboard

Code: `src/ui/leaderboard.ts`. Records › Leaderboards › Daily Moon (Today / Yesterday), and the end screen of a Daily. The
desktop app has had the server board since v0.15.1.

| Where the game runs | Board |
|---|---|
| Desktop app (Mac, Windows, Linux, Steam Deck), or a web build served outside claude.ai | The server board below, shared by all of them |
| The hosted claude.ai page | The page's own database (`daily/<viewer id>`, `src/ui/playtest.ts`), names from claude.ai. That page cannot reach any other host, so it keeps its own board |
| `npm run dev`, browser tests (`?e2e`) | None (tests use `?board=remote` with the server faked) |

**Server board:** Supabase project `debt-to-the-moon` (ref `nkcsamdyftkpkyatovbr`), the same project as the desktop
diagnostics. Schema and functions: [`docs/leaderboard.sql`](leaderboard.sql) (migration `daily_leaderboard`).

- `daily_players (player, name, hidden, ...)` and `daily_scores (day, player, won, night, hour, paid, best_tally, attempts, version, rounds, submitted_at)`.
- The shipped publishable key cannot read or write either table (RLS on, no policies). It can only call four functions:
  `daily_clock()`, `daily_submit(...)`, `daily_board(day, player, limit)` and `daily_rename(player, name)`. Supabase's
  advisor flags these as "SECURITY DEFINER callable by anon": that is intended, they are the only way in.
- `daily_submit` keeps each player's best result per day (rounds cleared, then debt paid, then best Tally, as in the
  game) and the highest try count. Only today's and yesterday's day (UTC) are accepted, so a run that crosses midnight
  still counts and nothing can be posted ahead.
- `daily_board` returns the top 10 and the asking player's own row, with places (ties share one), the number of players,
  and the server's clock. Player ids are never returned.
- **Players:** each install makes a random id (`localStorage` `dttm.player`) and a name such as "Gilded Moth". Players
  can change the name (24 characters) or stop posting (Records › Leaderboards). Two devices are two players.
- **Sending:** a result is sent when a Daily ends, won or lost, or is abandoned (it counts as a loss where it stopped). One that could not be sent (offline) is sent on the next launch or
  the next time the board is opened, while its day is still open. `localStorage` `dttm.dailySent` remembers what the
  server already has.

### Looking after it (Claude Code, Supabase `execute_sql`)

```sql
-- Today's board
select p.name, s.* from daily_scores s join daily_players p using (player)
where s.day = (now() at time zone 'utc')::date order by rounds desc, paid desc, best_tally desc;
-- Take a name off the board (its results stay, hidden)
update daily_players set hidden = true where name ilike '%offensive%';
-- Remove a player and all their results
delete from daily_players where player = '…';
```

### Limits

- Results are reported by the game, not replayed on the server, so a determined player could post a made-up score with
  the public key. The server checks ranges and days only. Replaying a submitted run's actions would be the full fix.
- Names are not filtered; hide one with the `update` above.

## Endless Week

One seed per **week** (`WEEKLY-<Monday>`, `src/game/weekly.ts`), Monday 00:00 UTC to the next Monday, the same run for
everyone (Plain Satchel, Debt 1, the starting collection, as the Daily). Ranked by the **best single Tally**, ties to the
further Night. Winning offers Endless (no Reckoning); a run's best Tally counts whenever it ends, and a won run that goes
on into Endless is one try. This week's seed cannot be typed into New Run.

- **Server:** table `weekly_scores (week, player, best_tally, night, attempts, version, submitted_at)` and functions
  `weekly_submit(player, name, week, best_tally, night, attempts, version)` and `weekly_board(week, player, limit)`
  ([`leaderboard-weekly.sql`](leaderboard-weekly.sql), migration `weekly_leaderboard`). Players are the Daily's
  (`daily_players`: one id, one name, one Stop posting switch for both boards). This week and last week take posts.
- **Hosted page:** each player's `daily/<id>` row keeps `weeks` next to `days` (the last 6 weeks), so the page's rules
  did not change.
- **Sending:** as the Daily: at run end, and anything waiting is sent at launch or when the board opens
  (`localStorage` `dttm.weeklySent`).

```sql
-- This week's board
select p.name, s.* from weekly_scores s join daily_players p using (player)
where s.week = date_trunc('week', (now() at time zone 'utc'))::date order by best_tally desc, night desc;
```

## Shared seeds

Code: `src/game/share.ts`, `src/ui/seed-share.ts`. A seed alone does not decide a run: the Satchel, the Debt, a
Challenge and which unlockable Spirit Tiles, trinkets and kit items can turn up all change what it deals (with a bare seed, a new
player's and a veteran's first market differ in about 6 seeds out of 7). A **share code** carries all of them:

```
K7P2QXM-AABAUN
└seed─┘ format, Satchel, Debt, Challenge, open unlocks (5 per letter), 2 check letters
```

- **Copy:** Run details on every end screen (Seed code · Copy), the pause menu (Copy seed code) and Records › Recent
  runs. Where copying is blocked, the code is shown to select by hand.
- **Paste** into New Run's seed box: the line under it says what will be played, and the Satchel and Debt follow the
  code. The run keeps out what the code kept out as well as what the player has not unlocked, and nothing locked is
  ever opened by a code. So a friend with at least the sharer's unlocks plays **exactly** the same run; one with fewer
  is told the market may differ; one missing the code's Satchel, Debt or Challenges is told so, and the seed plays with
  their own picks. Retry replays a run from its code, so it stays the same run after new unlocks.
- A bare seed still works as before (the Satchel and Debt picked on the screen, the player's own collection).
- The orders behind the letters are part of the format: add new Satchels, Challenges and unlocks at the end of
  their lists. An unlock newer than a code is read as locked. One bit stands for one unlock, so Glim's kit (one
  unlock, all its items) is one bit.
- A code does not carry the Settings: with Glim's offers turned off, the kit items stay out of the market, so a run
  shared by a player with them on can deal a different market (the same goes for the Daily Moon).

## Tests

`tests/share.test.ts`, `tests/daily.test.ts`, `tests/weekly.test.ts` (unit) and `tests/e2e/daily-share.e2e.ts` (the real build against a stand-in
server: posting, retrying after being offline, ranking, renaming, opting out, copying and pasting a code).
