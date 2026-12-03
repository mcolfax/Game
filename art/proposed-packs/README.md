# Proposed pack art (not wired in)

Four options for replacing `src/assets/art/pack/*.webp`. Order: fortune, tile, star, spirit.
- `A_*`: Recraft, flat foil (same pipeline as `art/tools/market_art.py`, pixelated to a 96px grid).
- `B_*`: procedural, one 40x64 template (script: `python3 art/tools/pack_proc.py`, writes to this folder).
- `C_*`: Recraft, lucky-envelope packet.
Nothing here ships; the game still uses the current packs until one is chosen.

## Chosen direction: C (lucky-envelope packet)
`C2_*.png` are the selected, size-normalised envelope packets (stricter Recraft prompt: one red envelope shape,
only the wax seal colour and emblem change; spirit seal emblem added by hand). They are the art for the
opening animations prototyped in `docs/design/pack-open-animations.html`. Still not wired into the game.

## Update
The shipped pack art is the original `C_*` set (the first-round lucky-bag shapes). The normalised `C2_*` set is kept here as an alternative.
