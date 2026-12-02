# Market item art: style guide

**Superseded:** the owner chose `art/inspiration/market-chosen.webp` (chunky cartoon sticker icons). The current prompt is the `style` field in `art/market/manifest.json`, drawn with Recraft V4. The notes below describe the earlier glossy-painted pilot.

Old target: `art/inspiration/market-target.webp`.
card window and reads as a single shape at a glance.

## The look
- **Painted, glossy, richly lit.** Semi-realistic digital painting, not flat vector and not pixel art.
  Strong specular highlights, soft rim light from upper left, saturated jewel colours, gentle bloom on
  glowing parts (gems, flames, stars).
- **One object, centred, about 80% of the frame**, three-quarter view, slight tilt. No text, no
  frame, no card border, no ground plane; at most a soft glow or a few sparkles around it.
- **Background:** plain very dark navy/indigo (#12142a to #1c1838), so a cutout is clean and the art
  also sits well uncut on the game's night-sky UI.
- **Palette per kind** (matches the card frames):
  - Trinket: object's own colours; blue, teal and gold accents.
  - Spirit: a character or emblem painted as a medallion portrait, bust-up, warm lantern light;
    it shows inside a small round window, so one clear silhouette, big head and props, no fine detail.
  - Charter: brass and gold instruments (astrolabe, dial, compass, seal), engraved, warm glow.
  - Pack: a crimped foil booster pack seen straight on, holographic sheen, one glowing emblem in the
    middle (star pack: violet with a white star; spirit pack: blue with a radiant burst;
    fortune pack: emerald with a gold coin/charm; tile pack: amber with a stacked tile).
  - Fortune: a small talisman, charm or paper slip with a glowing glyph.
  - Collector (boss): a dramatic portrait mask or figure, cooler, more menacing light.
- **Setting:** an East-Asian night market under the moon: lanterns, jade, lacquer, brass, paper,
  mahjong-like tiles. Original designs only; never copy another game's art.

## Readability
- Must read at 120×92px (market card) and 40–60px (Spirit window). Big shapes, high contrast between
  the object and the dark background, at most two focal details.

## Prompt template
`STYLE` (below) + `Subject: <name> — <visual idea>` per item; see `art/market/manifest.json`.

> Glossy painted game item icon, semi-realistic digital painting, rich jewel colours, strong specular
> highlights, soft rim light, gentle magical glow, one object centred filling most of the frame,
> three-quarter view, isolated on a plain very dark navy background, no text, no border, no frame.

## Output
1024px from the generator → trimmed, centred, resized to 256×256, webp q≈80 (~15–30KB each).
Background is removed for trinkets, charters, packs and fortunes (transparent webp); Spirits keep their
dark background because the game crops them into a circle.
