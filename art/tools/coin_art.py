"""Two faces of Glim's Toss coin, 40x40 pixel art: heads the Moon, tails Glim.

Run from the repository root: python3 art/tools/coin_art.py
Writes src/assets/art/coin/heads.png and tails.png (the game scales them up with crisp pixels)."""
from PIL import Image
import math
import os
N, C = 40, 19.5

def hexc(h):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) + (255,)

PAL = {
    'heads': dict(o='#06040e', rimL='#f6cd6e', rimD='#9a5c14', groove='#a86a18', base='#e8b04a', light='#f3c564', hi='#fff1c4',
                  sym='#ffdf96', symhi='#fff8e2', shadow='#9a5c14', ink='#6b3d0c'),
    'tails': dict(o='#06040e', rimL='#d6cff0', rimD='#4a4387', groove='#5f5790', base='#9d96c2', light='#b2abd6', hi='#ece8fa',
                  sym='#d4cdec', symhi='#f4f1ff', shadow='#4a4387', ink='#1e1838'),
}

def d(x, y, cx=C, cy=C):
    return math.hypot(x - cx, y - cy)

def symbol_heads(x, y):
    px, py = x + .5, y + .5
    moon = d(px, py, 19.5, 20) <= 9.6 and d(px, py, 23.6, 16.6) > 8.0
    return moon

def stars_heads():
    pts = set()
    for sx, sy in ((28, 12), (31, 20)):
        pts |= {(sx, sy), (sx - 1, sy), (sx + 1, sy), (sx, sy - 1), (sx, sy + 1)}
    pts |= {(24, 8), (30, 26)}
    return pts

STALKS = [(15, 15), (15, 14), (14, 13), (14, 12)]
STALKS += [(39 - x, y) for x, y in STALKS]


def symbol_tails(x, y):
    px, py = x + .5, y + .5
    head = d(px, py, 19.5, 23.5) <= 8.3
    tip = d(px, py, 13.0, 10.0) <= 2.1 or d(px, py, 26.0, 10.0) <= 2.1
    return head or tip or (x, y) in STALKS


def tails_ink():
    """Three big round eyes in a row, glints, and a small smile on the raised head."""
    ink, glint = set(), set()
    for left in (13, 18, 23):
        for dx in range(4):
            for dy in range(4):
                if (dx, dy) not in ((0, 0), (3, 0), (0, 3), (3, 3)):
                    ink.add((left + dx, 20 + dy))
        glint.add((left + 1, 21))
    for sx in range(18, 22):
        ink.add((sx, 28))
    ink |= {(17, 27), (22, 27)}
    craters = {(17, 17), (18, 17), (22, 16), (23, 18)}
    return ink, glint, craters


def draw(side):
    P = {k: hexc(v) for k, v in PAL[side].items()}
    im = Image.new('RGBA', (N, N), (0, 0, 0, 0))
    px = im.load()
    sym = (lambda x, y: symbol_heads(x, y)) if side == 'heads' else (lambda x, y: symbol_tails(x, y))
    S = {(x, y) for x in range(N) for y in range(N) if sym(x, y)}
    if side == 'heads':
        S |= stars_heads()
    for y in range(N):
        for x in range(N):
            r = d(x + .5, y + .5)
            if r > 19.6:
                continue
            if r > 18.5:
                px[x, y] = P['o']
            elif r > 16.4:
                # rim: lit from the top left
                px[x, y] = P['rimL'] if (x + y) < 38 else P['rimD']
            elif r > 15.3:
                px[x, y] = P['groove']
            else:
                px[x, y] = P['light'] if (x + y) < 30 else P['base']
                if (x + y) < 20 and r > 12.5:
                    px[x, y] = P['hi']
    # raised symbol: shadow down-right, face, highlight on the upper-left edge
    for (x, y) in S:
        if (x + 1, y + 1) not in S and d(x + 1.5, y + 1.5) <= 15.3:
            px[x + 1, y + 1] = P['shadow']
    for (x, y) in S:
        px[x, y] = P['sym']
        if (x - 1, y) not in S or (x, y - 1) not in S:
            px[x, y] = P['symhi']
    if side == 'tails':
        ink, glint, craters = tails_ink()
        for p in craters:
            px[p] = P['rimD']
        for p in ink:
            px[p] = P['ink']
        for p in glint:
            px[p] = P['hi']
    # outline the bottom-right edge one shade darker for weight
    return im

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'assets', 'art', 'coin')
for side in ('heads', 'tails'):
    draw(side).save(os.path.join(OUT, f'{side}.png'))
print('ok')
