"""Two faces of Glim's Toss coin, 40x40 pixel art: heads the Moon, tails Glim (visor, lever antenna, staring eyes, grin).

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

# Glim on tilt: the left antenna bent like a slot machine's lever, with a big knob; the right one tipped with a moon.
STALKS = [(16, 15), (16, 14), (16, 13), (15, 13), (14, 13), (13, 13), (13, 12),
          (23, 15), (24, 14), (25, 13), (25, 12), (26, 11)]
# His gambler's visor: a band round the head and a bill that sticks out past it.
VISOR = {(x, 17) for x in range(13, 27)} | {(x, 18) for x in range(11, 29)} | {(x, 19) for x in range(10, 30)} | \
        {(x, 20) for x in range(9, 31)}


def symbol_tails(x, y):
    px, py = x + .5, y + .5
    head = d(px, py, 19.5, 24.0) <= 8.3
    tip = d(px, py, 12.6, 9.6) <= 2.4 or d(px, py, 27.0, 9.6) <= 1.9
    return head or tip or (x, y) in STALKS or (x, y) in VISOR


def tails_ink():
    """Three big dark eyes, each with a pinprick glint, sleepless rings under them, the visor's edge and shadow, and a toothy grin."""
    ink, glint, craters = set(), set(), set()
    for left in (13, 18, 23):
        ink |= {(left + dx, 22 + dy) for dx in range(4) for dy in range(4) if (dx in (0, 3)) + (dy in (0, 3)) < 2}
        glint.add((left + 1 + (left == 23), 23 + (left != 18)))    # a pinprick glint, not quite looking the same way
        craters |= {(left + 1, 26), (left + 2, 26)}                # the rings under his eyes
    ink |= {(14, 27), (25, 27)} | {(x, 28) for x in range(15, 25)} | {(x, 30) for x in range(17, 23)} | {(16, 29), (23, 29)}
    glint |= {(x, 29) for x in range(17, 23)}                       # teeth
    craters |= {(x, 17) for x in range(14, 26)} | {(x, 21) for x in range(12, 28)}   # the visor's band and the bill's shadow
    craters |= {(18, 31), (24, 31), (13, 29)}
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
