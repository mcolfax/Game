# Item art

Images here replace an item's symbol in the game. One file per item, named by its id:

    art/trinket/<trinket id>.webp     e.g. trinket/abacus.webp
    art/spirit/<spirit id>.webp       e.g. spirit/lantern_boy.webp
    art/charter/<charter id>.webp     e.g. charter/star_chart.webp
    art/pack/<pack kind>.webp         fortune, tile, star, spirit
    art/fortune/<fortune id>.webp
    art/collector/<boss id>.webp

webp, png or jpg. Square, with the subject centred on a transparent or dark background,
about 256×256. Items without a file keep their symbol, so art can arrive a few at a time.
Ids are in src/game/*.ts. The single-file build inlines these, so keep them small.
