# Market inspiration (from the owner)

- `market-target.webp`: **the preferred look.** Glossy, painted item icons that fill each card
  (a jeweled ledger, a striped glass orb, a chisel, a beckoning cat, a glowing star), card
  frames in each item's colour, booster packs drawn as foil packs, a gold astrolabe Charter, and
  Spirit Tiles on a light slate table seen in perspective.
- `market-alt.webp`: an alternative with parchment-framed cards; the owner liked its packs and
  card borders too.

The game already has the frames, packs, Charter card and the table in CSS (see the market in
`src/ui/views-game.ts` and `src/style.css`). What is missing is the **item art**. Images dropped
into `src/assets/art/<kind>/<id>.webp` replace an item's symbol automatically; see
`src/assets/art/README.md`.
