# Debt to the Moon

A night-market roguelike of tiles, lines and lunar debt. Place tiles on a 3×3 Loom, score every row, column
and diagonal as Chips × Mult, collect trinkets, and pay the Moon's tithe before dawn.

Inspired by Balatro, CloverPit and Dungeons & Degenerate Gamblers, with its own core mechanic: spatial
tile placement where one tile can count toward up to four scoring lines at once.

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
| `npm test` | Unit tests for patterns and scoring |
| `npm run sim` | Balance simulator (greedy bot vs. target curve) |

## Controls
- **Mouse:** click a hand tile, then an empty cell (or drag it there). Select several tiles and press **Burn** to redraw.
- **Keyboard:** `1`–`7` select a hand tile · `Q W E / A S D / Z X C` place it on the grid · `B` burn · `Space` tally.

## Project layout
```
src/game/   pure game logic (no DOM): rng, patterns, scoring, trinkets, bosses, run state machine
src/ui/     inline SVG icons and a tiny WebAudio synth
src/main.ts rendering, input and scoring animation
tests/      vitest unit tests
scripts/    balance simulator
```
The game logic is DOM-free and seeded, so runs can be reproduced from a seed. It can be unit-tested,
and you can swap the renderer (for example to PixiJS) later without touching the rules.

## Shipping to Steam later
The build is a static web app with relative asset paths. Wrap it with Tauri or Electron (with
`steamworks.js` for achievements and cloud saves). See the roadmap in DESIGN.md.
