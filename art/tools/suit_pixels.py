"""Hand-placed pixel suit symbols (no generator): python3 art/tools/suit_pixels.py -> src/assets/art/suit/<id>.png
Each suit is drawn on a 20x20 grid from simple geometry, with a 1px dark outline, a highlight and a shadow tone,
in the game's suit colours. Scaled x8 with hard edges so it stays crisp on a tile."""
import math, os
from PIL import Image

N = int(os.environ.get("SUIT_GRID", 40))   # cells across; shapes are defined on a 20-unit square and scaled
U = 20 / N
OUT = "src/assets/art/suit"
INK = (38, 26, 40, 255)

def shade(base, k):
    return tuple(max(0, min(255, int(c * k))) for c in base[:3]) + (255,)

def render(inside, base, light_dir=(-1, -1)):
    """inside(x, y) -> bool on cell centres; outlines and shades it."""
    img = Image.new("RGBA", (N, N)); px = img.load()
    cells = {(x, y) for y in range(N) for x in range(N) if inside((x + 0.5) * U, (y + 0.5) * U)}
    for (x, y) in cells:
        edge_light = (x - light_dir[0], y - light_dir[1]) not in cells
        edge_dark = (x + light_dir[0], y + light_dir[1]) not in cells
        px[x, y] = shade(base, 1.28) if edge_light and not edge_dark else shade(base, 0.72) if edge_dark and not edge_light else base
    for y in range(N):
        for x in range(N):
            if (x, y) not in cells and any((x + dx, y + dy) in cells for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = INK
    return img

def coin(x, y):
    r = math.hypot(x - 10, y - 10)
    return r <= 8.6 and not (7.4 <= x <= 12.6 and 7.4 <= y <= 12.6)

def moon(x, y):
    return math.hypot(x - 9.4, y - 10) <= 8.4 and math.hypot(x - 13.2, y - 8.4) > 6.9

def moon_stars(img):
    px = img.load()
    k = N // 20
    for (x, y) in ((16, 8), (17, 11)):
        for dx in range(k):
            for dy in range(k):
                px[x * k + dx, y * k + dy] = (45, 76, 156, 255)
    return img

def knot(x, y):
    # four round loops on the axes, joined by a ring of cord in the middle
    for cx, cy in ((10, 4.6), (10, 15.4), (4.6, 10), (15.4, 10)):
        d = math.hypot(x - cx, y - cy)
        if 2.3 <= d <= 4.0:
            return True
    # thin cords crossing through the middle, tying the loops together
    return (abs(x - 10) <= 0.9 and abs(y - 10) <= 3.2) or (abs(y - 10) <= 0.9 and abs(x - 10) <= 3.2)

def omen(x, y):
    # an almond eye with a round iris, inside a short ring of rays
    ex, ey = (x - 10) / 8.4, (y - 10) / 4.6
    eye = ex * ex + ey * ey <= 1
    iris = math.hypot(x - 10, y - 10) <= 2.7
    pupil = math.hypot(x - 10, y - 10) <= 1.2
    return (eye and not (iris and not pupil)) or (iris and pupil)

def main():
    os.makedirs(OUT, exist_ok=True)
    gold, navy, red, sun = (180, 122, 18, 255), (45, 76, 156, 255), (180, 50, 31, 255), (232, 176, 74, 255)
    out = {
        "coin": render(coin, gold),
        "moon": moon_stars(render(moon, navy)),
        "knot": render(knot, red),
        "omen": render(omen, sun),
    }
    # omen rays
    px = out["omen"].load()
    k = N // 20
    for (x, y) in ((10, 1), (10, 2), (3, 3), (16, 3), (1, 10), (18, 10), (3, 16), (16, 16), (10, 17), (10, 18)):
        for dx in range(k):
            for dy in range(k):
                if px[x * k + dx, y * k + dy][3] == 0: px[x * k + dx, y * k + dy] = sun
    for k, im in out.items():
        im.resize((160, 160), Image.NEAREST).save(f"{OUT}/{k}.png", optimize=True)
        print(k, os.path.getsize(f"{OUT}/{k}.png"), "bytes")

if __name__ == "__main__":
    main()
