# Market item art: style guide

**Current style (v0.9.29):** detailed pixel art, crisp hand-placed pixels, a dark pixel outline, soft cel shading with a bright highlight, a warm limited palette. One object, centred and fully visible with a small margin. The generator is Recraft V4; the exact prompt is the `style` field of `art/market/manifest.json`, followed by `Subject: <name>: <visual idea>` per item. The full visual spec (grid, outline, light, colour, chrome) is in [docs/design-language.md](../docs/design-language.md).

History: an earlier glossy, painted pilot (`art/inspiration/market-target.webp`) was replaced by the chunky sticker look (`market-chosen.webp`) and then by the pixel style above. None of the painted-look rules (specular highlights, bloom, jewel colours) apply any more.

## Rules that still hold
- No human characters as items. Draw the object, animal, spirit creature or scene instead (Glim, Wilbur and the Moon are characters, not items, and are the exception).
- Must read at 120×92 px (market card) and 40–60 px (the Spirit window in the top bar). Big shapes, high contrast against the background, at most two focal details.
- No text, frame, card border or ground plane in the art.
- Setting: an East-Asian night market under the moon: lanterns, jade, lacquer, brass, paper, mahjong-like tiles. Original designs only; never copy another game's art.
- Per kind: Trinket (the object in its own colours), Spirit (a small full figure or bust with its key prop, shown in a round window, so one clear silhouette), Charter (brass and gold instruments), Pack (a lucky-bag packet), Fortune (a small talisman, charm or paper slip), Collector (a dramatic figure or mask, cooler and more menacing).

## Output
1024 px from the generator, trimmed, centred, resized to 256×256, webp q≈80 (about 15–30 KB each). Background removed for trinkets, charters, packs and Fortunes (transparent webp); Spirits keep their dark background because the game crops them into a circle. Tools: `art/tools/market_art.py`.
