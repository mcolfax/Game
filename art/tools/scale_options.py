"""Debt scale options: new balance-scale designs drawn with Recraft, each cut into the four parts the game animates
(post, beam, pan, debt weight), snapped to one pixel grid.

  python3 art/tools/scale_options.py                  # every design
  python3 art/tools/scale_options.py crane,jade_pagoda # some designs
  python3 art/tools/scale_options.py --only crane.pan  # one part again (keeps the design's other parts)

Writes art/scale-options/<design>/<part>.png (pixel size, crisp, transparent) and art/scale-options/<design>/rig.json
(the pivot and hang points the rig needs). Raw 1024px images go to art/market/raw (not shipped).
The parts are drawn at twice the pixel density of the live sprites (src/assets/art/scale), so they match the item art."""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
import market_art as M
from PIL import Image

OUT = os.path.join(M.ROOT, "art/scale-options")
STYLE = ("Detailed pixel art game sprite part, crisp hand-placed pixels, dark pixel outline, soft cel shading with a bright highlight, "
         "warm limited palette, a single object seen straight from the front, centred and fully visible with a small margin, "
         "plain flat light cream background, no text, no frame, no shadow on the ground.")

# Size of each part on its grid, ("h", n) by height or ("w", n) by width, so every design fits the same rig whatever shape
# Recraft draws (the live sprites: post 34 tall, beam 40 wide, pan 19 tall, weight 18 wide: these are about twice that).
SIZE = {"post": ("h", 72), "beam": ("w", 84), "pan": ("h", 40), "weight": ("w", 28)}

PARTS = {
    "post": "the stand of a balance scale ON ITS OWN, with no crossbeam and no pans: {post}. Tall and narrow, perfectly upright and symmetric, ending at the top in a small pivot cap",
    "beam": "the crossbeam of a balance scale ON ITS OWN, with no stand and no pans: {beam}. Long, thin, perfectly horizontal and symmetric, a round pivot hub in the exact centre and a small hanging ring at each tip",
    "pan": "ONE hanging pan of a balance scale on its own, seen from the side: {pan}. A shallow dish at the bottom, its cords or chains rising to meet at one small ring at the top centre. The dish is empty",
    "weight": "ONE heavy counterweight on its own, seen from the side: {weight}. Squat and wide with a flat bottom",
}

DESIGNS = {
    "brass_dragon": {
        "name": "Pawnbroker's brass",
        "idea": "The live scale made richer: polished brass, a stepped base and dragon heads on the beam.",
        "post": "a polished brass column on a heavy stepped brass base with a ring of tiny cloud carvings, a round brass finial on top",
        "beam": "a polished brass crossbeam whose two tips are small dragon heads, a round brass hub with a red bead in the middle",
        "pan": "a polished brass dish hanging from three thin brass chains",
        "weight": "a dark iron weight shaped like a squat bell with a ring on top, stamped with a coin mark",
    },
    "jade_pagoda": {
        "name": "Jade pagoda",
        "idea": "A night-market temple balance: a jade pagoda for the post, gold beam, red silk cords.",
        "post": "a small green jade pagoda tower of three tiers with curled gold roof corners, standing on a dark wooden plinth, a gold spire on top",
        "beam": "a slim gold crossbeam with small jade beads at each tip, a round jade hub in the middle",
        "pan": "a pale green jade dish hanging from three red silk cords",
        "weight": "a dark iron ingot weight shaped like a boat-shaped sycee ingot, with a red cord tied round it",
    },
    "red_lantern": {
        "name": "Lantern stall",
        "idea": "A street vendor's scale in red lacquer and gold, a paper lantern glowing on top of the post.",
        "post": "a red lacquered wooden pole with gold bands on a square black lacquer base, a small glowing red paper lantern on top",
        "beam": "a red lacquered wooden crossbeam with gold caps on both tips and a gold hub in the middle",
        "pan": "a woven bamboo basket tray hanging from three red cords",
        "weight": "a black iron block weight with a red silk tassel hanging from its handle",
    },
    "crane": {
        "name": "Bronze crane",
        "idea": "The post is a bronze crane on one leg, holding the beam in its beak.",
        "post": "a bronze statue of a crane bird seen from the side, standing on one long thin leg on a round bronze base, plump body with folded wings, a red crown on its head, its long neck stretched straight up with the beak pointing at the sky",
        "beam": "a dark bronze crossbeam with curled cloud-shaped tips and a round bronze hub in the middle",
        "pan": "a dark bronze bowl hanging from three bronze chains",
        "weight": "a squat dark bronze temple-bell weight",
    },
    "moon_silver": {
        "name": "The Moon's own",
        "idea": "The creditor's scale: a silver crescent moon on an indigo plinth, iron beam with star tips.",
        "post": "a silver crescent moon standing upright on a small indigo stone plinth sprinkled with gold stars, the crescent's upper horn holding a pivot pin",
        "beam": "a blackened iron crossbeam with a small silver five-pointed star on each tip and a silver hub in the middle",
        "pan": "a shining silver dish hanging from three fine silver chains",
        "weight": "a dark iron weight shaped like a round full moon with a stern face, flat bottom",
    },
}


def prompt(design, part):
    d = DESIGNS[design]
    return PARTS[part].format(**{k: d[k] for k in ("post", "beam", "pan", "weight")})


def cut(design, part):
    it = {"kind": "scale", "id": f"{design}.{part}", "subject": prompt(design, part)}
    return M.generate(STYLE, it, "recraftv4")


def largest_piece(alpha):
    """Only the biggest connected piece of a mask: a post must not keep a loose cap that floats once the beam has gone."""
    W, H = alpha.size; a = alpha.load(); seen = set(); best = []
    for y0 in range(H):
        for x0 in range(W):
            if a[x0, y0] and (x0, y0) not in seen:
                piece, stack = [], [(x0, y0)]; seen.add((x0, y0))
                while stack:
                    x, y = stack.pop(); piece.append((x, y))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            n = (x + dx, y + dy)
                            if 0 <= n[0] < W and 0 <= n[1] < H and a[n] and n not in seen: seen.add(n); stack.append(n)
                if len(piece) > len(best): best = piece
    out = Image.new("L", alpha.size); o = out.load()
    for p in best: o[p] = 255
    return out


def snap(img, size, colors=20, one_piece=False):
    """Crop to the object, scale it to its grid size, quantise it to a few colours and add a 1px dark outline."""
    a = img.getchannel("A").point(lambda v: 255 if v > 64 else 0)
    img = img.crop(a.getbbox())
    by, n = size
    width = n if by == "w" else max(1, round(img.width * n / img.height))
    h = n if by == "h" else max(1, round(img.height * n / img.width))
    small = img.resize((width, h), Image.BOX)
    pad = 1
    canvas = Image.new("RGBA", (width + 2 * pad, h + 2 * pad)); canvas.paste(small, (pad, pad))
    alpha = canvas.getchannel("A").point(lambda v: 255 if v > 110 else 0)
    if one_piece: alpha = largest_piece(alpha)
    rgb = canvas.convert("RGB").quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = Image.new("RGBA", canvas.size); out.paste(rgb, mask=alpha)
    px, ap = out.load(), alpha.load()
    W, H = out.size
    for y in range(H):
        for x in range(W):
            if not ap[x, y] and any(0 <= x + dx < W and 0 <= y + dy < H and ap[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                px[x, y] = (30, 20, 34, 255)
    return out.crop(out.getbbox())


def rig(parts):
    """Where things join, in grid pixels: the post's pivot (top centre), the beam's hub (centre) and tips, the pan's ring (top centre)."""
    post, beam, pan, weight = (parts[k] for k in ("post", "beam", "pan", "weight"))
    def hub_y(im):  # the hub's middle: the mean of the solid rows down the beam's centre column
        a = im.getchannel("A"); cx = im.width // 2
        ys = [y for y in range(im.height) if a.getpixel((cx, y))]
        return round(sum(ys) / len(ys), 1)
    def dish_top(im):  # the first row that is mostly solid (cords and chains are thin, so they never count): the dish's rim
        a = im.getchannel("A")
        for y in range(im.height):
            if sum(1 for x in range(im.width) if a.getpixel((x, y))) > im.width * 0.55: return y
        return im.height // 2
    def tip(im):  # where a pan hangs: the lowest solid pixel near the left tip (a ring under the tip, or the tip itself)
        a = im.getchannel("A"); xs = range(0, max(2, round(im.width * 0.18)))
        y = max(y for y in range(im.height) for x in xs if a.getpixel((x, y)))
        row = [x for x in xs if a.getpixel((x, y))]
        return [sum(row) / len(row), y]
    def top(im):  # the post's pivot: the middle of its top row
        a = im.getchannel("A"); xs = [x for x in range(im.width) if a.getpixel((x, 0))]
        return [(xs[0] + xs[-1] + 1) / 2, 0]
    return {
        "post": {"w": post.width, "h": post.height, "pivot": top(post)},
        "beam": {"w": beam.width, "h": beam.height, "hub": [beam.width / 2, hub_y(beam)], "tip": tip(beam)},
        "pan": {"w": pan.width, "h": pan.height, "ring": [pan.width / 2, 1], "dish": dish_top(pan)},
        "weight": {"w": weight.width, "h": weight.height},
    }


def build(design, only=None):
    d = os.path.join(OUT, design); os.makedirs(d, exist_ok=True)
    raws = {}
    for part in SIZE:
        rawp = os.path.join(M.RAW, f"scale.{design}.{part}.cut.png")
        if (only and part not in only) and os.path.exists(rawp):
            raws[part] = Image.open(rawp).convert("RGBA")
    todo = [p for p in SIZE if p not in raws]
    with ThreadPoolExecutor(len(todo) or 1) as ex:
        for part, img in zip(todo, ex.map(lambda p: cut(design, p), todo)):
            raws[part] = img
    # Each part gets its own few colours: a palette shared across the parts starved the thin beams of theirs.
    parts = {p: snap(raws[p], SIZE[p], one_piece=p == "post") for p in SIZE if p != "weight"}
    # The weight sits in the dish, so it is sized to the pan rather than on its own.
    parts["weight"] = snap(raws["weight"], ("w", round(parts["pan"].width * 0.6)))
    for p, im in parts.items():
        im.save(os.path.join(d, f"{p}.png"), optimize=True)
    json.dump(rig(parts), open(os.path.join(d, "rig.json"), "w"), indent=1)
    print(design, "ok", {p: im.size for p, im in parts.items()})


def main():
    args = sys.argv[1:]
    if args and args[0] == "--only":
        design, part = args[1].split(".")
        build(design, only={part}); return
    designs = args[0].split(",") if args else list(DESIGNS)
    with ThreadPoolExecutor(len(designs)) as ex:
        for f in [ex.submit(build, d) for d in designs]:
            try: f.result()
            except Exception as e: print("FAIL", str(getattr(e, "read", lambda: e)())[:300])
    json.dump({"style": STYLE, "parts": PARTS, "size": SIZE, "designs": DESIGNS}, open(os.path.join(OUT, "prompts.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
