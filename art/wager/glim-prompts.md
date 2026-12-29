# Glim's and Wilbur's portraits

The portraits in the game (2026-12-29) come from `docs/design/glim-wilbur-options/prompts.md`: each everyday face was drawn
with Recraft, and the other three moods are the same drawing with a new expression. The finished 1024px drawings are
`raw/glim.<mood>.source.webp` and `../market/merchant-src/wilbur.<mood>.source.webp`. To rebuild all eight portraits:
`python3 art/tools/glim_wilbur.py`.

To change a mood, edit its drawing and rebuild. Do not draw a mood from scratch: the character drifts.

## Before that: Glim's first portraits

(Recraft web app, 2026-12-10; replaced.) Each mood's prompt is STYLE, then WHO, then that mood's line. To keep him the same character in the same spot, make open
first and use it as the reference image for the other three. Install each with
`python3 art/tools/portrait_import.py glim <mood> <file>`.

**STYLE:** Chunky pixel art character portrait, big square pixels on a coarse grid, bold dark outline, soft cel shading, warm limited palette, head and shoulders with both hands showing, centred, facing the viewer, plain flat light cream background, no text, no frame.

**WHO:** Glim, a small jittery moon alien bookie hooked on gambling: big round moon-grey head speckled with craters, three big bloodshot eyes in a row with dark sleepless rings, a cracked green see-through gambler's visor with a pencil stub and a betting slip tucked in the band, two thin antennae, the left bent and tipped with a red slot machine lever knob, the right tipped with a tiny glowing moon, one gold tooth, a rumpled casino-red jacket with gold buttons, a high stiff silver collar stuffed with crumpled betting slips, long thin grey fingers, cartoon, not anime.

- **open:** Mood: eager and twitchy, a crooked too-wide grin, tiny pinprick pupils fixed on the viewer, offering a fan of betting slips, a bead of sweat on his temple.
- **glad:** Mood: jackpot, his three pupils turned into three gold crescent moons like a winning slot line, huge open-mouthed grin, antenna moon glowing, fists full of gold coins.
- **wry:** Mood: scheming, his three eyes rolling three different ways like spinning slot reels, a sly lopsided smirk showing the gold tooth, scratching a lottery ticket with a coin.
- **sour:** Mood: lost again, all three eyes half-closed and droopy, antennae sagging, a wobbly frown, tearing a losing ticket in half.
