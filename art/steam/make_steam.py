"""Steam store art for Debt to the Moon, drawn in code so it stays on-brand and reproducible.

    python3 art/steam/make_steam.py          # writes art/steam/out/*.png

Pixel-art night market scene (low-res canvas, nearest-neighbour upscale, like the game) + the grinning
Moon + a Fraunces wordmark. Palette comes from src/style.css. Sizes follow Steamworks' graphical assets:
  header 460x215, small 231x87, main 616x353, vertical 374x448, page background 1438x810,
  library capsule 600x900 (cover), library hero 3840x1240, library logo 1280x720 (transparent).
"""
import os, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(HERE, "out")
FONT = os.path.join(HERE, "fonts/Fraunces.ttf")

INK, GOLD, LACQ = (239, 230, 210), (232, 176, 74), (163, 48, 31)
BG, NIGHT_TOP, GLOW = (14, 12, 29), (34, 26, 78), (92, 44, 96)
DEEP = (8, 7, 22)

MOON = Image.open(os.path.join(ROOT, "art/moon/coin_eyes/gloating_grin.png")).convert("RGBA")
SUITS = {k: Image.open(os.path.join(ROOT, f"art/suits/g40/{k}.png")).convert("RGBA") for k in ("coin", "moon", "knot", "omen")}


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sprite(img, w):
    return img.resize((w, max(1, round(img.height * w / img.width))), Image.NEAREST)


def font(px, wght=850):
    f = ImageFont.truetype(FONT, px)
    f.set_variation_by_axes([144, wght])
    return f


# ------------------------------------------------------------------ scene (low-res pixel art)
def sky(w, h, rnd, horizon=0.78):
    im = Image.new("RGBA", (w, h))
    px = im.load()
    for y in range(h):
        t = y / h
        c = lerp(NIGHT_TOP, BG, min(1, t * 1.25))
        if t > horizon - 0.25:
            c = lerp(c, GLOW, ((t - (horizon - 0.25)) / 0.25) ** 2 * 0.55)
        for x in range(w):
            px[x, y] = c + (255,)
    d = ImageDraw.Draw(im)
    for _ in range(int(w * h / 260)):
        x, y = rnd.randrange(w), rnd.randrange(max(1, int(h * 0.8)))
        c = rnd.choice([INK, (200, 190, 240), GOLD, (150, 140, 200)])
        d.point((x, y), c + (255,))
        if rnd.random() < 0.06:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                d.point((x + dx, y + dy), c + (120,))
    return im


def halo(im, cx, cy, r, col=(255, 214, 140), strength=0.5):
    """Stepped (banded) glow so it stays pixel-art instead of a smooth blur."""
    layer = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for k in (1.0, 0.8, 0.62, 0.46, 0.32):
        rr = r * k * 1.6
        d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=col + (int(255 * strength * 0.16),))
    im.alpha_composite(layer)


def lantern(im, x, y, s=1):
    d = ImageDraw.Draw(im)
    w, h = 7 * s, 9 * s
    halo(im, x, y + h // 2, 9 * s, (255, 150, 70), 0.35)
    d.rectangle((x - 2 * s, y - 2 * s, x + 2 * s - 1, y - 1), fill=GOLD)
    d.rectangle((x - w // 2, y, x + w // 2, y + h), fill=LACQ)
    d.rectangle((x - w // 2 + s, y + s, x - w // 2 + s, y + h - s), fill=(214, 84, 52))
    d.rectangle((x - 1, y + 2 * s, x, y + h - 2 * s), fill=(255, 196, 96))
    d.rectangle((x - 2 * s, y + h + 1, x + 2 * s - 1, y + h + s), fill=GOLD)
    d.line((x, y + h + s + 1, x, y + h + 3 * s), fill=GOLD)


def lantern_string(im, x0, x1, y0, sag, count, s):
    d = ImageDraw.Draw(im)
    pts = []
    for x in range(int(x0), int(x1) + 1):
        t = (x - x0) / (x1 - x0)
        pts.append((x, y0 + sag * 4 * t * (1 - t)))
    for p in pts:
        d.point((p[0], round(p[1])), (70, 56, 110, 255))
    for i in range(count):
        p = pts[int((i + 0.5) / count * (len(pts) - 1))]
        lantern(im, p[0], round(p[1]) + 1, s)


def skyline(im, rnd, base, s=1, tone=DEEP):
    """Night-market stall roofs and a few lit windows, as one dark silhouette."""
    d = ImageDraw.Draw(im)
    x = -rnd.randrange(10)
    while x < im.width:
        bw = rnd.randrange(14, 34) * s
        top = base - rnd.randrange(6, 20) * s
        d.rectangle((x, top, x + bw, im.height), fill=tone + (255,))
        for k in range(3 * s):
            d.line((x - 2 * s + k, top - k, x + bw + 2 * s - k, top - k), fill=tone + (255,))
        if rnd.random() < 0.55:
            wx, wy = x + rnd.randrange(3 * s, max(4 * s, bw - 4 * s)), top + 3 * s
            d.rectangle((wx, wy, wx + s * 2, wy + s * 2), fill=(255, 190, 90, 255))
        x += bw + rnd.randrange(0, 5) * s
    d.rectangle((0, min(base + 8 * s, im.height - 1), im.width, im.height), fill=tone + (255,))


def floaters(im, rnd, boxes, n, size):
    """Suit tiles (Coin, Moon, Knot, Omen) drifting through the sky; boxes = allowed (x0,y0,x1,y1)."""
    placed = []
    for _ in range(n * 8):
        if len(placed) >= n or not boxes:
            break
        x0, y0, x1, y1 = rnd.choice(boxes)
        x, y = rnd.randrange(x0, max(x0 + 1, x1)), rnd.randrange(y0, max(y0 + 1, y1))
        if any(abs(x - px) < size * 1.5 and abs(y - py) < size * 1.5 for px, py in placed):
            continue
        placed.append((x, y))
        sp = sprite(SUITS[rnd.choice(list(SUITS))], size)
        sp = Image.alpha_composite(sp, Image.composite(Image.new("RGBA", sp.size, BG + (80,)), Image.new("RGBA", sp.size, (0, 0, 0, 0)), sp.split()[3]))
        im.alpha_composite(sp, (x, y))


def scene(w, h, u, seed, moon=None, lanterns=True, tiles=True, avoid=None):
    """Draw at (w/u, h/u) then nearest-upscale. moon=(cx,cy,diameter) in low-res px or None."""
    rnd = random.Random(seed)
    lw, lh = max(1, w // u), max(1, h // u)
    im = sky(lw, lh, rnd)
    if moon:
        halo(im, moon[0], moon[1], moon[2] * 0.5, (255, 214, 150), 0.6)
    s = max(1, lh // 170)
    skyline(im, rnd, int(lh * 0.86), s)
    if lanterns:
        lantern_string(im, -6 * s, lw * 0.62, 2 * s, lh * 0.12, max(2, lw // (34 * s)), s)
        lantern_string(im, lw * 0.4, lw + 6 * s, 0, lh * 0.08, max(2, lw // (40 * s)), s)
    if tiles:
        floaters(im, rnd, avoid if avoid is not None else [(0, int(lh * 0.2), lw, int(lh * 0.7))], max(3, lw // 90), max(8, 16 * s))
    if moon:
        im.alpha_composite(sprite(MOON, moon[2]), (moon[0] - moon[2] // 2, moon[1] - moon[2] // 2))
    return im.resize((lw * u, lh * u), Image.NEAREST).resize((w, h), Image.NEAREST)


# ------------------------------------------------------------------ wordmark
def outlined(text, f, fill, outline, ow, shadow=None, track=0):
    """RGBA text with letter-spacing, dark outline, optional drop shadow; fill is a colour or (top, bottom)."""
    d0 = ImageDraw.Draw(Image.new("L", (1, 1)))
    widths = [d0.textlength(ch, font=f) + track for ch in text]
    pad = ow * 2 + 6
    tw, th = int(sum(widths)) + pad * 2, int(f.size * 1.4) + pad * 2
    mask = Image.new("L", (tw, th), 0)
    md = ImageDraw.Draw(mask)
    x = pad
    for ch, cw in zip(text, widths):
        md.text((x, pad), ch, font=f, fill=255)
        x += cw
    im = Image.new("RGBA", (tw, th), (0, 0, 0, 0))
    big = mask.filter(ImageFilter.MaxFilter(ow * 2 + 1))
    if shadow:
        im.paste(Image.new("RGBA", im.size, shadow), (0, 0), ImageChops.offset(big, ow, ow * 2))
    im.paste(Image.new("RGBA", im.size, outline + (255,)), (0, 0), big)
    top, bot = fill if isinstance(fill[0], tuple) else (fill, fill)
    grad = Image.new("RGBA", im.size)
    gp = grad.load()
    for yy in range(th):
        c = lerp(top, bot, min(1, max(0, (yy - pad) / (f.size * 1.0)))) + (255,)
        for xx in range(tw):
            gp[xx, yy] = c
    im.paste(grad, (0, 0), mask)
    return im.crop(im.getbbox())


def fit(im, maxw):
    return im if im.width <= maxw else im.resize((int(maxw), round(im.height * maxw / im.width)), Image.LANCZOS)


def wordmark(width):
    """'DEBT TO THE' over a big gilded 'MOON', about `width` px wide."""
    big, small = int(width * 0.32), int(width * 0.105)
    top = outlined("DEBT TO THE", font(small, 800), INK, DEEP, max(2, small // 14), None, small * 0.28)
    moon = outlined("MOON", font(big, 900), ((255, 226, 140), (214, 132, 44)), DEEP, max(3, big // 16), (24, 8, 36, 255), big * 0.02)
    moon = fit(moon, width)
    top = fit(top, moon.width * 0.92)
    W, ov = max(moon.width, top.width), int(small * 0.2)
    out = Image.new("RGBA", (W, top.height + moon.height - ov), (0, 0, 0, 0))
    out.alpha_composite(top, ((W - top.width) // 2, 0))
    out.alpha_composite(moon, ((W - moon.width) // 2, top.height - ov))
    return out


def put(base, im, cx, cy):
    """Centre `im` on (cx,cy) over a soft dark backing so the title always reads."""
    pos = (int(cx - im.width / 2), int(cy - im.height / 2))
    a = im.split()[3].filter(ImageFilter.GaussianBlur(max(3, im.width // 40)))
    back = Image.new("RGBA", im.size, DEEP + (0,))
    back.putalpha(a.point(lambda v: min(255, int(v * 0.9))))
    base.alpha_composite(back, pos)
    base.alpha_composite(im, pos)


def save(im, name):
    os.makedirs(OUT, exist_ok=True)
    im.save(os.path.join(OUT, name), optimize=True) if im.mode == "RGBA" else im.convert("RGB").save(os.path.join(OUT, name), optimize=True)
    print(f"{name:34s} {im.width}x{im.height}")


def wide(w, h, u, seed, name):
    """Header/main/small capsules: Moon on the left, title on the right."""
    md = int(h * 0.74)
    im = scene(w, h, u, seed, moon=(int(w * 0.235 / u), int(h * 0.5 / u), max(8, md // u)), lanterns=h > 120,
               tiles=False)
    wm = wordmark(int(w * 0.50))
    if wm.height > h * 0.78:
        wm = wm.resize((int(wm.width * h * 0.78 / wm.height), int(h * 0.78)), Image.LANCZOS)
    put(im, wm, w * 0.66, h * 0.52)
    save(im, name)


def main():
    wide(616, 353, 4, 11, "capsule_main_616x353.png")
    wide(460, 215, 3, 12, "capsule_header_460x215.png")
    wide(231, 87, 2, 13, "capsule_small_231x87.png")

    for w, h, u, name in ((374, 448, 4, "capsule_vertical_374x448.png"), (600, 900, 5, "library_capsule_600x900.png")):
        im = scene(w, h, u, 21, moon=(w // 2 // u, int(h * 0.30) // u, int(w * 0.62) // u), tiles=False)
        put(im, wordmark(int(w * 0.86)), w / 2, h * 0.74)
        save(im, name)

    save(scene(1438, 810, 6, 31, moon=(int(1438 * 0.80 / 6), int(810 * 0.40 / 6), int(810 * 0.36 / 6))), "page_background_1438x810.png")
    hw, hh, u = 3840, 1240, 8
    save(scene(hw, hh, u, 41, moon=(int(hw * 0.74 / u), int(hh * 0.44 / u), int(hh * 0.52 / u)),
               avoid=[(0, int(hh * 0.15 / u), int(hw * 0.5 / u), int(hh * 0.65 / u)), (int(hw * 0.88 / u), int(hh * 0.15 / u), hw // u, int(hh * 0.65 / u))]),
         "library_hero_3840x1240.png")

    lk = wordmark(760)
    ml = MOON.resize((340, 340), Image.NEAREST)
    row = Image.new("RGBA", (ml.width + 40 + lk.width, max(ml.height, lk.height)), (0, 0, 0, 0))
    row.alpha_composite(ml, (0, (row.height - ml.height) // 2))
    row.alpha_composite(lk, (ml.width + 40, (row.height - lk.height) // 2))
    row = fit(row, 1240)
    canvas = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
    canvas.alpha_composite(row, ((1280 - row.width) // 2, (720 - row.height) // 2))
    save(canvas, "library_logo_1280x720.png")


if __name__ == "__main__":
    main()
