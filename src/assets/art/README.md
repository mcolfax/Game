# Item art

Images here replace an item's symbol in the game. One file per item, named by its id:

    art/trinket/<trinket id>.webp     e.g. trinket/abacus.webp
    art/spirit/<spirit id>.webp       e.g. spirit/lantern_boy.webp
    art/charter/<charter id>.webp     e.g. charter/star_chart.webp
    art/pack/<pack kind>.webp         fortune, tile, star, spirit
    art/fortune/<fortune id>.webp
    art/collector/<boss id>.webp
    art/star/<pattern id>.webp        pattern level-up art
    art/tag/<tag id>.webp             Skip Tags and a few market tags
    art/achievement/<ACH_ID>.webp
    art/challenge/<challenge id>.webp
    art/satchel/, art/moon/, art/logo/
    art/glim/<mood>.webp              Glim, the Moon's bookie: open, wry, sour, glad
    art/coin/heads.png, tails.png     Glim's Toss coin (drawn by art/tools/coin_art.py)
    art/challenge/closed_book.webp    drawn in code by art/tools/closed_book_art.py (Recraft was out of credits)
    art/challenge/on_the_hook.webp    drawn in code by art/tools/on_the_hook_art.py (bolder at card size than Recraft's)

Style (v0.9.29): pixel art, dark pixel outline, soft cel shading, warm limited palette. The generator prompt is the
`style` field in `art/market/manifest.json`. Booster packs are the one set that is still chunkier than the rest.

webp, png or jpg. Square, with the subject centred on a transparent or dark background,
about 256×256. Items without a file keep their symbol, so art can arrive a few at a time.
Ids are in src/game/*.ts. The single-file build inlines these, so keep them small.
