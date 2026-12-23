"""The finer satchels of the New Run counter: src/assets/art/satchel-fine/<id>.webp, 128x128 art pixels.

  python3 art/tools/satchel_fine.py               # snap the kept redraws to the grid and install them
  python3 art/tools/satchel_fine.py --board F.png # and draw each beside today's art
  python3 art/tools/satchel_fine.py --redraw bags # draw one sheet again (Recraft, 40 credits)

Each satchel is redrawn by Recraft from its own 64x64 art (src/assets/art/satchel), smoothed and enlarged, at a low
strength, so it keeps its pose. Four go on one 1024px sheet. (Recraft's pixel art style draws on a 64px grid whatever
it is given, so it is asked for a painted look and the pixels are made here.) The redraws are kept in
art/satchel-fine/ (not shipped). Snapping one keeps today's silhouette and only uses today's colours: the redraw's
colours are moved to match the old art's, each pixel takes the nearest colour of the old palette, and strays go.
"""
import argparse, base64, io, json, os, sys, urllib.request
from collections import Counter
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import market_art as M

OLD = os.path.join(M.ROOT, "src/assets/art/satchel")
DST = os.path.join(M.ROOT, "src/assets/art/satchel-fine")
RAW = os.path.join(M.ROOT, "art/satchel-fine")
GRID = 128
BACK = (150, 176, 160)  # a green-grey no satchel uses
LINE = (38, 26, 40)     # the outline of all the market art

# sheet: (Recraft strength, satchels in reading order)
SHEETS = {
    "tide": (0.15, ["tide"]),
    "bags": (0.18, ["plain", "lantern", "pearl", "eclipse"]),
    "pouches": (0.18, ["merchant", "gambler", "festival", "ascetic"]),
    "cases": (0.18, ["pawn", "collector", "fool", "scribe"]),
    "second": (0.10, ["collector", "ascetic", "plain", "fool"]),
}
# which sheet each satchel is taken from
FROM = {"tide": "tide", "plain": "second", "lantern": "bags", "pearl": "bags", "eclipse": "bags", "merchant": "pouches",
        "gambler": "pouches", "festival": "pouches", "ascetic": "second", "pawn": "cases", "collector": "second",
        "fool": "cases", "scribe": "cases"}
LOOK = {
    "tide": "a blue canvas satchel bag, on its flap a solid cream crescent moon, one solid cream wave line below it and one solid orange wave line below that, an orange leather handle, two short orange leather straps on the front, a pleated blue side, cream light along the left edge",
    "plain": "a plain tan-brown cloth shoulder satchel with a long looped strap, soft folds and a cream highlight at the top right",
    "lantern": "an orange leather satchel with a round flap and one buckled strap, a long thin brown cord looping from its top down the right side to a small glowing round cream paper lantern",
    "pearl": "a cream and peach leather satchel with a small top handle and a large round shining pearl clasp in a ring on its flap",
    "eclipse": "a very dark plum-grey leather handbag with a curved handle, its flap marked with a solid black disc inside a glowing orange ring",
    "merchant": "a plump red cloth merchant's purse tied at the neck with dark red cords, three gold coins resting on its lower left front",
    "gambler": "a black velvet drawstring pouch with a frayed brown rim, open and full of ivory white dice with dark pips",
    "festival": "a round bright red festival satchel tied at the top, a flap with a dark clasp, two red and gold firecrackers sticking out at the upper left and upper right, two brown and red tassels hanging at the lower left and lower right",
    "ascetic": "a simple tan-brown wooden alms bowl with a big cream highlight on the left, a row of small thick rounded ivory mahjong tiles lying inside just above the rim",
    "pawn": "a gold and brown pawnbroker chest with a rounded lid, iron bands, rivets and a dark padlock on the front, wooden planks on its right side",
    "collector": "an ornate red-brown lacquered wooden display box with concave sides and a carved orange scroll crest on top, holding a glowing golden square tile in a thick square studded dark brass picture frame, plain smooth wood around the frame",
    "fool": "a tall gold goblet with a thin stem and round foot, little gold jester bells hanging from its rim on both sides",
    "scribe": "a long narrow black lacquered writing case, tilted, open along its length, with brown bamboo calligraphy brushes lying inside",
}


def old(sid):
    """Today's art as its real 64x64 pixels."""
    return np.array(Image.open(f"{OLD}/{sid}.webp").convert("RGBA"))[2::4, 2::4]


def scale2x(a):
    """Twice the size with the stair-steps of diagonals and curves filled in (Scale2x)."""
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), "edge")
    up, down, left, right = p[:-2, 1:-1], p[2:, 1:-1], p[1:-1, :-2], p[1:-1, 2:]
    same = lambda x, y: (x == y).all(-1, keepdims=True)
    o = np.repeat(np.repeat(a, 2, 0), 2, 1)
    for dy, dx, v, h, v2, h2 in ((0, 0, up, left, down, right), (0, 1, up, right, down, left),
                                 (1, 0, down, left, up, right), (1, 1, down, right, up, left)):
        o[dy::2, dx::2] = np.where(same(v, h) & ~same(v, h2) & ~same(h, v2), v, a)
    return o


# ---------- the redraw ----------

def reference(sid, size):
    a = old(sid)
    for _ in range(4): a = scale2x(a)
    im = Image.new("RGBA", (a.shape[1], a.shape[0]), BACK + (255,)); im.alpha_composite(Image.fromarray(a))
    return im.convert("RGB").resize((size, size), Image.LANCZOS).filter(ImageFilter.GaussianBlur(size / 300))


def redraw(name):
    strength, ids = SHEETS[name]
    n = 1 if len(ids) == 1 else 2
    side = 1024 // n
    sheet = Image.new("RGB", (1024, 1024))
    for i, sid in enumerate(ids): sheet.paste(reference(sid, side), (i % n * side, i // n * side))
    where = ["Top left: ", "Top right: ", "Bottom left: ", "Bottom right: "] if n > 1 else [""]
    prompt = ("Four separate game item icons on one plain flat green-grey background. " if n > 1 else "") \
        + " ".join(f"{w}{LOOK[s]}." for w, s in zip(where, ids)) \
        + " Detailed painted icons, crisp thin dark outline, sharp edges, soft shading, fine material texture and stitching. Plain flat green-grey background, no shadow, no text."
    buf = io.BytesIO(); sheet.save(buf, "PNG")
    b, body = "----artboundary", b""
    body += f'--{b}\r\nContent-Disposition: form-data; name="image"; filename="in.png"\r\nContent-Type: image/png\r\n\r\n'.encode() + buf.getvalue() + b"\r\n"
    for k, v in {"model": "recraftv4", "strength": strength, "prompt": prompt, "response_format": "b64_json"}.items():
        body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    req = urllib.request.Request(M.API + "/imageToImage", body + f"--{b}--\r\n".encode(),
                                 {**M.HDR, "Content-Type": f"multipart/form-data; boundary={b}"})
    with urllib.request.urlopen(req, timeout=300) as r: png = base64.b64decode(json.load(r)["data"][0]["b64_json"])
    os.makedirs(RAW, exist_ok=True)
    Image.open(io.BytesIO(png)).convert("RGB").save(f"{RAW}/{name}.webp", "WEBP", quality=92, method=6)


# ---------- the grid ----------

A = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
B = np.array([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099], [.0259040371, .7827717662, -.808675766]])


def oklab(c):
    c = np.asarray(c, float) / 255
    return np.cbrt(np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92) @ A.T) @ B.T


def shape(o):
    """The old silhouette with its stair-steps rounded off."""
    a = np.repeat(o[..., 3:], 3, 2)
    for _ in range(3): a = scale2x(a)
    im = Image.fromarray(a[..., 0]).filter(ImageFilter.GaussianBlur(4)).resize((GRID, GRID), Image.BOX)
    return np.asarray(im) > 118


def snap(sid):
    name = FROM[sid]; ids = SHEETS[name][1]
    sheet = Image.open(f"{RAW}/{name}.webp").convert("RGB")
    side = 1024 // (1 if len(ids) == 1 else 2); i = ids.index(sid)
    big = sheet.crop((i % 2 * side, i // 2 * side, i % 2 * side + side, i // 2 * side + side))
    o = old(sid); e = scale2x(o); mask = shape(o)

    # The plain background reached from the frame. Where it shows inside the silhouette, the outline is drawn instead.
    a = oklab(np.asarray(big.filter(ImageFilter.MedianFilter(3)), float)); back = np.median(a[:8].reshape(-1, 3), 0)
    flat = ((a - back) ** 2).sum(-1) < 0.05 ** 2
    k = side // GRID
    empty = flat.reshape(GRID, k, GRID, k).mean((1, 3)) > 0.3
    out = np.zeros_like(mask); out[~mask] = True
    grow = out
    while True:  # only what joins up with the outside
        p = np.pad(grow, 1)
        nxt = grow | (empty & (p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]))
        if (nxt == grow).all(): break
        grow = nxt
    bare = grow & mask

    # Move the redraw's colours to the old art's: the same spread of light, red-green and yellow-blue.
    small = oklab(np.asarray(big.resize((GRID, GRID), Image.BOX)))
    art = mask & ~bare; was = oklab(e[..., :3])
    q = np.linspace(0, 1, 12)
    for c in range(3):
        have = np.maximum.accumulate(np.quantile(small[art][:, c], q) + np.arange(len(q)) * 1e-9)
        small[..., c] = np.interp(small[..., c], have, np.quantile(was[e[..., 3] > 0][:, c], q))
    pal = np.unique(o[o[..., 3] > 0][:, :3], axis=0)
    if not (pal == LINE).all(1).any(): pal = np.vstack([pal, LINE])
    line = int(np.nonzero((pal == LINE).all(1))[0][0]); P = oklab(pal)
    idx = (((small[:, :, None] - P) * (1, 1.6, 1.6)) ** 2).sum(-1).argmin(-1)
    p = np.pad(mask, 1)
    rim = mask & ~(p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:])
    fixed = rim | bare
    idx[fixed] = line; idx[~mask] = -1
    tidy(idx, P, fixed)
    # Pale specks caught in the outline: small bits lighter than it, with nothing but outline between them and the outside.
    deep = mask
    for _ in range(3): d = np.pad(deep, 1); deep = deep & d[:-2, 1:-1] & d[2:, 1:-1] & d[1:-1, :-2] & d[1:-1, 2:]
    for patch in list(patches(np.where(mask & (P[idx][..., 0] > P[line][0] + 0.06), 0, -1))):
        if len(patch) <= 8 and not any(deep[p] for p in patch):
            for p in patch: idx[p] = line
    res = np.zeros((GRID, GRID, 4), np.uint8); res[mask, :3] = pal[idx[mask]]; res[mask, 3] = 255
    return Image.fromarray(res)


def patches(idx):
    """Runs of one colour, touching by a side or a corner."""
    seen = np.zeros(idx.shape, bool)
    for y0, x0 in zip(*np.nonzero(idx >= 0)):
        if seen[y0, x0]: continue
        seen[y0, x0] = True; todo = [(y0, x0)]
        for y, x in todo:
            for y1 in range(max(0, y - 1), min(GRID, y + 2)):
                for x1 in range(max(0, x - 1), min(GRID, x + 2)):
                    if not seen[y1, x1] and idx[y1, x1] == idx[y, x]: seen[y1, x1] = True; todo.append((y1, x1))
        yield todo


def tidy(idx, P, fixed):
    """Speckle goes: a patch of up to 6 pixels joins its surroundings when it is nearly their colour, and a lone pixel
    unless it stands out strongly (a die's pip, a rivet, a stitch)."""
    for _ in range(6):
        changed = False
        for patch in list(patches(idx)):
            if len(patch) > 6 or any(fixed[p] for p in patch): continue
            own = idx[patch[0]]
            round_ = Counter(int(idx[y + dy, x + dx]) for y, x in patch for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0))
                             if 0 <= y + dy < GRID and 0 <= x + dx < GRID and idx[y + dy, x + dx] not in (own, -1))
            if not round_: continue
            to = max(round_, key=lambda c: (round_[c], -((P[c] - P[own]) ** 2).sum()))
            near = min(np.sqrt(((P[c] - P[own]) ** 2).sum()) for c in round_)
            if near < (0.12 if len(patch) == 1 else 0.05):
                if len(patch) > 1: to = min(round_, key=lambda c: ((P[c] - P[own]) ** 2).sum())
                for p in patch: idx[p] = to
                changed = True
        if not changed: break


def board(path, ids):
    cell = 400; W = Image.new("RGB", (cell * 2 * 3, cell * -(-len(ids) // 3)), (90, 52, 34))
    for i, sid in enumerate(ids):
        for j, im in enumerate((Image.fromarray(old(sid)), Image.open(f"{DST}/{sid}.webp"))):
            im = im.convert("RGBA").resize((384, 384), Image.NEAREST)
            W.paste(im, (i % 3 * 2 * cell + j * cell + 8, i // 3 * cell + 8), im)
    W.save(path)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--redraw", choices=list(SHEETS)); ap.add_argument("--board")
    a = ap.parse_args()
    if a.redraw: redraw(a.redraw)
    os.makedirs(DST, exist_ok=True)
    for sid in FROM:
        im = snap(sid); im.save(f"{DST}/{sid}.webp", "WEBP", lossless=True, method=6)
        n = np.array(im); print(f"{sid:10} {len(np.unique(n[n[..., 3] > 0], axis=0)):3} colours {os.path.getsize(f'{DST}/{sid}.webp'):5} bytes")
        x0, y0, x1, y1 = im.getbbox()
        assert min(x0, y0) >= 14 and max(x1, y1) <= 114, f"{sid} is drawn outside the middle 100 (SATCHEL_FIT in night-sky.ts)"
    if a.board: board(a.board, list(FROM))
