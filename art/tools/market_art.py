"""Draw market item art from art/market/manifest.json and install it in src/assets/art/<kind>/<id>.webp.

  python3 art/tools/market_art.py --pilot            # pilot entries only
  python3 art/tools/market_art.py --only abacus,star # some entries
  python3 art/tools/market_art.py --import DIR       # post-process DIR/<id>.png made elsewhere

Generation uses Recraft (external.api.recraft.ai, key injected by the session proxy). Raw 1024px
images are kept in art/market/raw/ (not shipped); installed files are 256px webp.
Spirits keep their dark background (the game crops them into a circle); other kinds get it removed.
"""
import argparse, base64, io, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MAN = os.path.join(ROOT, "art/market/manifest.json")
RAW = os.path.join(ROOT, "art/market/raw")
DST = os.path.join(ROOT, "src/assets/art")
API = "https://external.api.recraft.ai/v1/images"
HDR = {"Authorization": "Bearer " + os.environ.get("RECRAFT_API_TOKEN", "proxy-injects-this")}
KEEP_BG = set()
GRID = 64  # every icon is snapped to a 64px pixel grid, 24 colours, 1px dark outline, then scaled x4


def post(path, body=None, files=None):
    if files:  # multipart
        b = "----artboundary"
        parts = []
        for k, (name, data) in files.items():
            parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"; filename="{name}"\r\nContent-Type: image/png\r\n\r\n'.encode() + data + b"\r\n")
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="response_format"\r\n\r\nb64_json\r\n--{b}--\r\n'.encode())
        req = urllib.request.Request(API + path, b"".join(parts), {**HDR, "Content-Type": f"multipart/form-data; boundary={b}"})
    else:
        req = urllib.request.Request(API + path, json.dumps(body).encode(), {**HDR, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        d = json.load(r)
    return base64.b64decode((d.get("data") or [d.get("image")])[0]["b64_json"])


def generate(style, it, model):
    body = {"prompt": f"{style} Subject: {it['subject']}.", "model": model, "response_format": "b64_json"}
    body.update({"style": "digital_illustration", "size": "1024x1024"} if model == "recraftv3" else {"size": "1:1"})
    png = post("/generations", body)
    img = Image.open(io.BytesIO(png)).convert("RGBA")
    os.makedirs(RAW, exist_ok=True)
    img.save(os.path.join(RAW, f"{it['kind']}.{it['id']}.png"))
    if it["kind"] not in KEEP_BG:
        buf = io.BytesIO(); img.save(buf, "PNG")
        img = Image.open(io.BytesIO(post("/removeBackground", files={"file": ("in.png", buf.getvalue())}))).convert("RGBA")
        img.save(os.path.join(RAW, f"{it['kind']}.{it['id']}.cut.png"))
    return img


def pixelate(img, grid=GRID, colors=24, margin=0.10, scale=4):
    """Snap a cut-out onto a coarse pixel grid so every icon shares one pixel size and outline."""
    a = img.getchannel("A").point(lambda v: 255 if v > 64 else 0)
    img = img.crop(a.getbbox())
    inner = int(grid * (1 - 2 * margin))
    sc = inner / max(img.size)
    small = img.resize((max(1, round(img.width * sc)), max(1, round(img.height * sc))), Image.BOX)
    canvas = Image.new("RGBA", (grid, grid)); canvas.paste(small, ((grid - small.width) // 2, (grid - small.height) // 2))
    alpha = canvas.getchannel("A").point(lambda v: 255 if v > 110 else 0)
    rgb = canvas.convert("RGB").quantize(colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = Image.new("RGBA", (grid, grid)); out.paste(rgb, mask=alpha)
    # 1px outline: dark pixels around the silhouette
    px, ap = out.load(), alpha.load()
    ring = [(x, y) for y in range(grid) for x in range(grid) if not ap[x, y] and any(
        0 <= x + dx < grid and 0 <= y + dy < grid and ap[x + dx, y + dy] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    for x, y in ring: px[x, y] = (38, 26, 40, 255)
    return out.resize((grid * scale, grid * scale), Image.NEAREST)


def finish(it, img):
    if it["kind"] not in KEEP_BG and img.getbbox():
        img = pixelate(img, grid=96 if it["kind"] == "pack" else GRID, margin={"spirit": 0.14, "pack": 0.03}.get(it["kind"], 0.12))
        if it["kind"] == "pack":  # keep the pack's own portrait shape; it fills the whole card
            img = img.crop(img.getbbox())
    else:
        img = img.resize((256, 256), Image.LANCZOS)
    out = os.path.join(DST, it["kind"], it["id"] + ".webp")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.save(out, "WEBP", lossless=True, method=6)
    return os.path.getsize(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--pilot", action="store_true"); ap.add_argument("--only", default="")
    ap.add_argument("--import", dest="imp"); ap.add_argument("--model", default=None)
    ap.add_argument("--par", type=int, default=3); ap.add_argument("--redraw", action="store_true"); ap.add_argument("--refinish", action="store_true", help="re-trim cached cut-outs, no generation")
    a = ap.parse_args()
    m = json.load(open(MAN)); only = set(filter(None, a.only.split(",")))
    todo = [i for i in m["items"] if (not a.pilot or i.get("pilot")) and (not only or i["id"] in only)
            and (a.redraw or a.refinish or a.imp or not os.path.exists(os.path.join(DST, i["kind"], i["id"] + ".webp")))]

    def one(it):
        try:
            cut = os.path.join(RAW, f"{it['kind']}.{it['id']}.cut.png")
            if a.refinish and os.path.exists(cut):
                return it["id"], "ok", f"{finish(it, Image.open(cut).convert('RGBA'))//1024}KB (refinished)"
            if a.imp:
                p = os.path.join(a.imp, it["id"] + ".png")
                if not os.path.exists(p): return it["id"], "skip", "no file"
                img = Image.open(p).convert("RGBA")
            else:
                img = generate(m["style"], it, a.model or m.get("model", "recraftv4"))
            return it["id"], "ok", f"{finish(it, img)//1024}KB"
        except Exception as e:
            return it["id"], "FAIL", str(getattr(e, "read", lambda: e)())[:200]

    with ThreadPoolExecutor(a.par) as ex:
        for r in ex.map(one, todo): print(*r, flush=True)


if __name__ == "__main__":
    main()
