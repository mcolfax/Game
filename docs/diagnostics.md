# Automatic diagnostics

The game records its own problems (errors, crashes, stutters, flickers) so they can be read back and fixed
without a player having to describe them. Code: `src/ui/diag.ts` (collector), `src/ui/playtest.ts` (`sendDiag`).

## What is recorded

| kind | meaning |
|---|---|
| `error`, `rejection` | uncaught exception / unhandled promise rejection, with stack |
| `console` | a `console.error` call |
| `resource` | a picture, sound or stylesheet that failed to load (`detail.src`) |
| `stall` | one frame took 400 ms or more (`detail.ms`) |
| `freeze` | the picture stopped for 5 s or more while the game's own code ran on (`detail.ms`): the web view's display hung. Sent while it is stuck, and again if the picture comes back (`detail.ms` is then the whole freeze, `detail.input` what was pressed meanwhile: `keys`, `taps`, `pad`). If the game was closed while stuck, the next launch's `unclean-exit` carries `detail.stuck`. `detail.focused: false` means another window (such as the Steam menu) was in front, which may be why no frames came. A blocked game or a device asleep is not a `freeze` |
| `slow-frames` | a ~1.5 s stretch under 30 fps, or 20% of frames over 50 ms (`detail.fps`, `worstFrameMs`) |
| `longtask` | main thread blocked 250 ms or more |
| `flicker` | layout visibly jumped (`detail.shift`, `detail.nodes` = the elements that moved) |
| `render-storm` | the whole screen was rebuilt more than 30 times in a second (the usual cause of flicker here) |
| `unclean-exit` | the previous session never closed: probable crash. `detail.wasHidden` true means it vanished in the background (phones do this), so it is probably not a crash. `detail.prevCrumbs` / `prevCtx` say what was happening. In the desktop app the page never hears that it is closing, so the app notes each clean quit itself (`last-clean-exit` in its data folder, written at Tauri's exit event, Cmd-Q included) and the game checks it before reporting; an update restart marks the session as closing. Records from v0.13.6 and earlier include every quit and update restart, so most of those are not crashes |
| `update-failed` | desktop app: an update step failed. `detail.stage` is `launch-check`, `check` (both usually just no network: see `detail.online`), `launch-install` or `install` (an update was found, `detail.to`, but did not download or install: worth investigating). The message carries the updater's own error |

Every record carries: `ctx` (screen, window, run seed/night/round/phase/boss, fx setting, and `bg`: what draws each
pixel backdrop, `gpu: <graphics card>` or `js: <why the GPU path was not used>`), `crumbs` (the last 30 clicks
and screen changes, newest last), `env` (user agent, viewport, DPR, cores, fps, JS heap MB, `app: desktop|web`),
`version` (`v0.10.0 · date · commit`), `session`, `t` (ms into the session), `fp` (fingerprint: same bug, same `fp`) and
`n` (occurrence count this session; only the 1st, 2nd, 10th, 100th ... are written, and at most 60 per session).

No names, no typed text: only ids, screens and timings.

## Who can read it

- **Hosted playtest page:** records go to the page's private database at `playtest/<uid>/diag/<session>-<fp>-<n>`.
  Players can write only their own `playtest/<uid>` subtree; only the owner and editors can read (rules already on the page,
  nothing to redeclare). The owner also sees a one-line summary in **Records → Playtest inbox**.
- **Desktop app (Mac, Windows, Steam Deck):** records go to the developer's Supabase project `debt-to-the-moon`
  (ref `nkcsamdyftkpkyatovbr`), table `public.diagnostics` (`kind, fp, version, app, session, n, at_ms, rec jsonb, received_at`).
  The shipped publishable key (`src/ui/supabase.ts`) can only INSERT here (row-level security, no read, no update); only the developer's login reads. The same key also calls the Daily Moon leaderboard's functions ([leaderboard.md](leaderboard.md)), and nothing else.
  Players can turn it off in Settings → Sound & play → *Send crash reports* (on by default). Code: `src/ui/diag-remote.ts`;
  the app's CSP allows only that host (`src-tauri/tauri.conf.json`). Needs a new desktop release to take effect.
  Size: the table refuses a `rec` over 24,000 bytes as stored (checked before compression) and caps each text column, so the
  public key can't fill it with big rows. Records are made under 16 KB of JSON (`fitRecord` in `diag.ts` keeps the newest
  crumbs and clips detail, context and environment, marking the record `clipped`); real ones are under 2 KB. If the table
  still refuses one, the sender retries once with only what identifies it.
- **Everywhere:** the last 100 records are kept on the device (`localStorage` key `dttm_diag_v1`). In dev, or any build opened
  with `?e2e`, `__dttm.diagReport()` returns them as JSON. Without the setting on, or offline, desktop records stay on the machine (offline ones are retried).

## Reading it with Claude Code

The artifact slug is `3d7d61b2-a9db-4855-8a89-f58ee9d4d2ed` (the hosted "Debt to the Moon" page).

**Desktop (Supabase):** `execute_sql` on project `nkcsamdyftkpkyatovbr`, e.g.
`select fp, kind, count(*), max(received_at), max(version) from diagnostics group by fp, kind order by max(received_at) desc;`
then `select rec from diagnostics where fp = '…' order by received_at desc limit 5;` for the full record.

**Hosted page:**
1. `db_list` collection `playtest` → each document id is a player uid.
2. `db_list` (or `db_query` with `orderBy: "-at"`, `where: {kind: "error"}`) collection `playtest/<uid>/diag`.
3. Group by `fp`, sort by `n` and recency, then reproduce from `ctx.run.seed` + `crumbs`, and fix. Search the code with the
   `stack` (it is from the built bundle, so match on function names and messages) and the `version` commit.

Ask: "read the playtest diagnostics and fix what you find".

## Adding a new check

Call `record(kind, msg, { stack, detail })` from `diag.ts`, or `crumb('text')` to leave a breadcrumb. Put thresholds in the
pure helpers (`FrameWatch`, `FreezeWatch`, `RateWatch`, `Limiter`) so `tests/diag.test.ts` can cover them.

## Not covered

- Native (Rust) panics and a crashed webview that never relaunches the page: only the next launch's `unclean-exit` shows them.
- A page that is republished only reaches playtesters after they reload; old versions send nothing.

## Daily triage

A scheduled Claude Code task reads the diagnostics once a day and keeps `docs/diagnostics-ledger.json` up to date:
new fingerprints are investigated and fixed, repeats of known ones are counted, and a `fixed` issue that shows up again on a
newer build is reopened as a regression. Fixes land on a branch (never merged or published automatically).
