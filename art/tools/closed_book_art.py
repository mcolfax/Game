"""The Closed Book challenge's icon, drawn in code: Glim's betting ledger, tied shut with red string and padlocked.

Drawn on the market art's 64x64 pixel grid (1px dark outline, cel shading, warm palette; see market_art.py) and
scaled x4 with crisp pixels, so it sits with the other challenge icons. (Recraft was out of credits when this one was
needed; a generated one can replace it through art/market/manifest.json and market_art.py --only closed_book --redraw.)

Run from the repository root: python3 art/tools/closed_book_art.py
Writes src/assets/art/challenge/closed_book.webp."""
import math
import os
from PIL import Image

N = 64


def hexc(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


P = {k: hexc(v) for k, v in dict(
    outline='#261a28',
    leather='#8a5530', leatherL='#a86d40', leatherM='#774626', leatherD='#5e3519', edge='#3a2014',
    spine='#6b3d20', spineL='#80502c',
    page='#f1e3c0', pageD='#cdb88c', back='#4a2a16',
    gold='#e8b04a', goldL='#ffdf96', goldD='#a86a18',
    red='#c0392b', redL='#e05a48', redD='#8a2219',
    steel='#9d96b8', steelL='#d6d0ea', steelD='#5f5878',
    brass='#d9a03a', brassL='#f3c564', brassD='#9a5c14', hole='#2a1a10',
).items()}

img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
px = img.load()


def put(x, y, c):
    if 0 <= x < N and 0 <= y < N:
        px[x, y] = P[c]


def rect(x0, y0, x1, y1, c):
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            put(x, y, c)


# The back cover and the page block behind the front cover, showing the book's thickness to the right and below.
rect(13, 10, 55, 57, 'back')
rect(13, 10, 54, 56, 'page')
for x in range(52, 55):  # page edges on the right: fine vertical lines
    for y in range(10, 57):
        if x == 53: put(x, y, 'pageD')
for y in range(54, 57):  # and along the bottom
    for x in range(13, 55):
        if y == 55: put(x, y, 'pageD')

# The front cover: leather with a lit top and left, a dark bevel right and bottom, and a spine with gold bands.
rect(9, 7, 51, 53, 'leather')
for x in range(15, 52): put(x, 8, 'leatherL')
for y in range(8, 53): put(15, y, 'leatherL')
for y in range(7, 54): put(50, y, 'leatherD'); put(51, y, 'edge')
for x in range(9, 52): put(x, 52, 'leatherD'); put(x, 53, 'edge')
# Cel shading: the cover's lower right falls into shade, and a blind-tooled frame runs round it.
for y in range(9, 52):
    for x in range(16, 50):
        if (x - 16) + (y - 9) > 50: put(x, y, 'leatherM')
for x in range(18, 48): put(x, 11, 'leatherD'); put(x, 49, 'leatherD')
for y in range(11, 50): put(18, y, 'leatherD'); put(47, y, 'leatherD')
for x in range(19, 48): put(x, 12, 'leatherL')
rect(9, 7, 14, 53, 'spine')
for y in range(7, 54): put(10, y, 'spineL')
for y0 in (12, 47):
    for x in range(9, 15):
        put(x, y0, 'gold'); put(x, y0 + 1, 'goldD')
    put(10, y0, 'goldL')

# Gold corner caps on the cover's right corners.
for x in range(45, 52):
    for y in range(7, 14):
        if (x - 45) >= (y - 7): put(x, y, 'goldL' if y == 7 or x == 45 + (y - 7) else 'gold')
    for y in range(47, 54):
        if (x - 45) >= (53 - y): put(x, y, 'goldD' if y == 53 or x == 51 else 'gold')

# An embossed crescent Moon on the cover (it is the Moon's book that Glim keeps).
# (Top left of the cover, clear of the string.)
for y in range(13, 28):
    for x in range(18, 30):
        cx, cy = x + .5, y + .5
        if math.hypot(cx - 24, cy - 20.5) <= 4.8 and math.hypot(cx - 26.4, cy - 18.6) > 3.7:
            put(x, y, 'goldL' if cx < 22.5 and cy < 20.5 else 'goldD' if cy > 23.5 else 'gold')

# The red string, tied round the book both ways like a parcel.
for x in range(9, 56):
    put(x, 30, 'redL'); put(x, 31, 'red'); put(x, 32, 'redD')
for y in range(7, 58):
    put(30, y, 'redL'); put(31, y, 'red'); put(32, y, 'redD')

# A padlock where the strings cross: a steel shackle and a brass body with a keyhole.
for y in range(27, 37):
    for x in range(24, 39):
        d = math.hypot(x + .5 - 31.5, y + .5 - 34)
        if 3.2 <= d <= 5.6 and y <= 34:
            put(x, y, 'steelL' if x < 30 else 'steelD' if x > 33 else 'steel')
rect(25, 35, 38, 45, 'brass')
for x in range(25, 39): put(x, 35, 'brassL')
for y in range(35, 46): put(25, y, 'brassL')
for x in range(25, 39): put(x, 45, 'brassD')
for y in range(35, 46): put(38, y, 'brassD')
for x, y in ((31, 38), (32, 38), (31, 39), (32, 39), (31, 40), (32, 40), (31, 41), (32, 41), (31, 42), (32, 42)):
    put(x, y, 'hole')
put(30, 39, 'hole'); put(33, 39, 'hole')

# A 1px dark outline round the whole silhouette.
a = [[px[x, y][3] > 0 for y in range(N)] for x in range(N)]
for y in range(N):
    for x in range(N):
        if not a[x][y] and any(0 <= x + dx < N and 0 <= y + dy < N and a[x + dx][y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            px[x, y] = P['outline']

root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = os.path.join(root, 'src/assets/art/challenge/closed_book.webp')
img.resize((N * 4, N * 4), Image.NEAREST).save(out, 'WEBP', lossless=True, method=6)
print(out, os.path.getsize(out) // 1024, 'KB')
