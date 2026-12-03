# Proposed Collectors (art ready, rules not written)

Two finished Collector portraits from the visuals session, waiting for the gameplay session to give them rules.
To ship one: add the Collector to `src/game/bosses.ts` with the id below, then copy its image to
`src/assets/art/collector/<id>.webp` (the art shows up automatically). Prompts are in `art/market/manifest.json`.

| Id | Art | Suggested rule (just a starting point) |
|---|---|---|
| `funhouse` | `funhouse.webp`: a tall bent funhouse mirror with a stretched face | **The Funhouse.** The Loom is mirrored: each tile you place lands in the cell opposite (left to right). Asks for less. |
| `masked_guest` | `masked_guest.webp`: a grinning masked figure in a crooked top hat, holding a mirror | **The Masked Guest.** Spirit Tiles show as plain tiles until placed, and one random Spirit ability is copied onto the Guest's side (or: the first tile placed each Tally is face-down). |

The ids, names and rules are suggestions; rename freely (the image file name must match the final id).
