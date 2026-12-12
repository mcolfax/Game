"""The On the Hook challenge's icon, drawn in code: a thick steel fishhook with one of the Moon's gold coins speared on
its point, hanging from Glim's line. Closed Book's companion (closed_book_art.py), on the same 64x64 grid with a 1px
dark outline and cel shading, scaled x4 with crisp pixels.

Recraft drew it too (art/market/manifest.json), but its hook was a hairline at the 36px the Challenges screen shows.

Run from the repository root: python3 art/tools/on_the_hook_art.py
Writes src/assets/art/challenge/on_the_hook.webp."""
import math
import os
from PIL import Image

N = 64


def hexc(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


P = {k: hexc(v) for k, v in dict(
    outline='#261a28', line='#d8cfb8',
    steel='#a7a2bf', steelL='#eceaf7', steelM='#c9c5dc', steelD='#625c7c',
    gold='#e8b04a', goldL='#ffdf96', goldM='#f3c564', goldD='#a86a18', ink='#7a4a10',
).items()}

img = Image.new('RGBA', (N, N), (0, 0, 0, 0))
px = img.load()


def put(x, y, c):
    if 0 <= x < N and 0 <= y < N:
        px[x, y] = P[c]


# Glim's line, coming down from above to the hook's eye.
for y in range(0, 9):
    put(38, y, 'line')

# The eye: a small steel ring.
for y in range(6, 16):
    for x in range(32, 45):
        d = math.hypot(x + .5 - 38.5, y + .5 - 11)
        if 2.2 <= d <= 4.6:
            put(x, y, 'steelL' if x < 37 and y < 11 else 'steelD' if x > 40 or y > 13 else 'steel')

# The shank, straight down, four pixels thick and lit from the left.
for y in range(15, 44):
    for x in range(36, 41):
        put(x, y, 'steelL' if x == 36 else 'steelM' if x == 37 else 'steelD' if x == 40 else 'steel')

# The bend: a thick half-ring under the shank, from the shank round to the point's side.
CX, CY = 27.5, 43.5
for y in range(40, 58):
    for x in range(12, 42):
        d = math.hypot(x + .5 - CX, y + .5 - CY)
        if 8.6 <= d <= 13.4 and y + .5 >= CY:
            t = math.atan2(y + .5 - CY, x + .5 - CX)  # 0 at the right, pi/2 at the bottom
            put(x, y, 'steelD' if d > 12.2 else 'steelL' if d < 9.8 else 'steelM' if t < 1.4 else 'steel')

# The point, rising up the left side, tapering, with a barb flaring outwards.
for y in range(24, 44):
    w = 4 if y >= 36 else 3 if y >= 30 else 2 if y >= 26 else 1
    for x in range(14, 14 + w):
        put(x, y, 'steelL' if x == 14 else 'steelD' if x == 14 + w - 1 and w > 2 else 'steel')
for i, (x, y) in enumerate(((18, 33), (19, 34), (19, 35), (20, 36), (20, 37), (21, 38))):
    put(x, y, 'steelD' if i > 2 else 'steel')

# A gold coin speared on the point: the point goes in behind and comes out the top.
CC = (15.5, 23.5)
R = 9.2
for y in range(12, 36):
    for x in range(4, 28):
        d = math.hypot(x + .5 - CC[0], y + .5 - CC[1])
        if d <= R:
            dx, dy = x + .5 - CC[0], y + .5 - CC[1]
            c = 'goldD' if d > R - 1.2 and dx + dy > 0 else 'goldL' if d > R - 1.2 else 'gold'
            if d < R - 2.4:
                c = 'goldM' if dx + dy < -3 else 'gold'
            if 3.6 <= d <= 4.6:
                c = 'goldD'  # a ring stamped in the face
            put(x, y, c)
# A glint, and the point coming out through the top of the coin.
for x, y in ((10, 19), (11, 18), (11, 19)):
    put(x, y, 'goldL')
for y in range(11, 16):
    put(15, y, 'steelL' if y < 13 else 'steel')
put(16, 15, 'steelD')

# A 1px dark outline round the whole silhouette.
a = [[px[x, y][3] > 0 for y in range(N)] for x in range(N)]
for y in range(N):
    for x in range(N):
        if not a[x][y] and any(0 <= x + dx < N and 0 <= y + dy < N and a[x + dx][y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            px[x, y] = P['outline']

root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
out = os.environ.get('OUT') or os.path.join(root, 'src/assets/art/challenge/on_the_hook.webp')
img.resize((N * 4, N * 4), Image.NEAREST).save(out, 'WEBP', lossless=True, method=6)
print(out)
