"""Coin Eyes moon in different moods, edited from the chosen original so it stays the same character.
python3 art/tools/moon_moods.py [mood,...] [--out DIR]
Recraft inpaint on art/market/raw/moon.coin_eyes.png: only the face (brows, nose, mouth) is redrawn; the two coin
eyes and the rest of the moon are kept exactly. Colour moods (a red flush) are applied afterwards. Then the market
pixel pipeline. "smug" is the original, unedited."""
import argparse, base64, io, json, os, sys, urllib.request, uuid
sys.path.insert(0, os.path.dirname(__file__))
import market_art as M
from PIL import Image

SRC = "art/market/raw/moon.coin_eyes.png"
BASE = ("pixel art face on a pale-gold moon, crisp pixels, dark pixel outline, keep the two round gold coin eyes with square holes and the long pointed nose; ")
MOODS = {
 "greedy":    "greedy: eager raised eyebrows, a huge hungry grin showing teeth, tongue licking its upper lip, a drop of drool",
 "impatient": "impatient: flat annoyed eyebrows, a sour tight frown, a single bead of sweat on the forehead",
 "furious":   "furious: sharp angry eyebrows slanting down, deep frown lines, gritted teeth bared in a snarl",
 "stunned":   "stunned and defeated: eyebrows raised very high, mouth hanging wide open in shock, a single tear",
 "gloating":  "gloating: smug raised eyebrows, mouth wide open in a big cackling laugh showing teeth and tongue",
 # second round for gloating (the first came out with a lopsided, twisted mouth)
 "gloating_smirk": "gloating: smug half-lowered eyebrows, a self-satisfied closed-mouth smirk, symmetrical, one corner of the mouth raised",
 "gloating_grin":  "gloating: smug raised eyebrows, a wide symmetrical toothy grin with straight even teeth, mouth closed, cheeks puffed with pride",
 "gloating_laugh": "gloating: eyebrows arched high in triumph, a symmetrical open-mouth laugh, a neat open smile with a row of top teeth, no tongue",
 # nose-locked retakes
 "stunned2": "shocked and stunned: eyebrows raised very high in two round arches, the mouth a big round open O, jaw dropped, a single tear, no frown",
 "laugh2": "roaring with laughter: eyebrows arched high, a huge wide-open mouth below the nose laughing, top teeth and a tongue showing, mouth clearly open",
 "greedy2": "greedy: eager raised eyebrows, a huge hungry open-mouthed grin showing teeth, licking its upper lip with its tongue, no drips",
 # the laugh again with a tighter mask (brow strip + below the nose only) so the mouth cannot climb into the eyes
 "laugh_a": "big triumphant cackle: eyebrows arched high, a wide symmetrical open mouth laughing below the nose, a row of top teeth, a little tongue, no extra eyes",
 "laugh_b": "big triumphant cackle: eyebrows arched high, a wide symmetrical open mouth laughing below the nose, a row of top teeth, a little tongue, no extra eyes",
}
# mood: list of ellipses (x0, y0, x1, y1 as fractions) to redraw instead of the whole FACE (coins are always kept)
REGIONS = {"laugh2": [(0.20, 0.20, 0.80, 0.37), (0.22, 0.50, 0.78, 0.80)], "laugh_a": [(0.20, 0.20, 0.80, 0.37), (0.22, 0.50, 0.78, 0.80)],
           "laugh_b": [(0.20, 0.20, 0.80, 0.37), (0.22, 0.50, 0.78, 0.80)]}
TINT = {"furious": (220, 60, 40, 0.28)}   # mood: (r, g, b, amount) flush over the moon after the redraw
COINS = [(305, 435), (590, 432)]; COIN_R = 72; FACE = (0.18, 0.21, 0.82, 0.77)
# The original's nose (raw pixels), kept exactly in every mood so the Moon is always recognisable.
NOSE = [(402, 322), (462, 322), (462, 452), (446, 486), (508, 532), (508, 642), (342, 642), (342, 556), (366, 452), (402, 440)]

def face_mask(size, mood=None):
    from PIL import ImageDraw
    w, h = size; m = Image.new("L", size, 0); d = ImageDraw.Draw(m)
    for r in REGIONS.get(mood, [FACE]):
        d.ellipse((w * r[0], h * r[1], w * r[2], h * r[3]), fill=255)
    for cx, cy in COINS: d.ellipse((cx - COIN_R, cy - COIN_R, cx + COIN_R, cy + COIN_R), fill=0)
    d.polygon([(x * w / 1024, y * h / 1024) for x, y in NOSE], fill=0)
    return m

def inpaint(prompt, mood=None):
    src = Image.open(SRC); mb = io.BytesIO(); face_mask(src.size, mood).save(mb, "PNG")
    b = "----" + uuid.uuid4().hex
    parts = [f'--{b}\r\nContent-Disposition: form-data; name="image"; filename="moon.png"\r\nContent-Type: image/png\r\n\r\n'.encode()
             + open(SRC, "rb").read() + b"\r\n",
             f'--{b}\r\nContent-Disposition: form-data; name="mask"; filename="mask.png"\r\nContent-Type: image/png\r\n\r\n'.encode()
             + mb.getvalue() + b"\r\n"]
    for k, v in {"prompt": prompt, "style": "digital_illustration", "response_format": "b64_json"}.items():
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    parts.append(f"--{b}--\r\n".encode())
    req = urllib.request.Request(M.API + "/inpaint", b"".join(parts),
                                 {**M.HDR, "Content-Type": f"multipart/form-data; boundary={b}"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return Image.open(io.BytesIO(base64.b64decode(json.load(r)["data"][0]["b64_json"]))).convert("RGBA")

def cutout(img):
    buf = io.BytesIO(); img.save(buf, "PNG")
    return Image.open(io.BytesIO(M.post("/removeBackground", files={"file": ("in.png", buf.getvalue())}))).convert("RGBA")

def tint(img, mood):
    if mood not in TINT: return img
    r, g, b, k = TINT[mood]; over = Image.new("RGBA", img.size, (r, g, b, 255))
    out = Image.blend(img, over, k); out.putalpha(img.getchannel("A")); return out

def finish(cut, mood, out):
    px = M.pixelate(tint(cut, mood), grid=96, margin=0.04, scale=4); px = px.crop(px.getbbox())
    px.save(f"{out}/{mood}.png", optimize=True)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("moods", nargs="?", default=",".join(MOODS))
    ap.add_argument("--out", default="art/moon/coin_eyes")
    a = ap.parse_args(); os.makedirs(a.out, exist_ok=True)
    finish(Image.open("art/market/raw/moon.coin_eyes.cut.png").convert("RGBA"), "smug", a.out)  # the original
    for mood in a.moods.split(","):
        try:
            raw = inpaint(BASE + MOODS[mood], mood)
            raw.save(f"{a.out}/{mood}.raw.png")
            finish(cutout(raw), mood, a.out); print(mood, "ok"); continue
        except Exception as e:
            print(mood, "FAIL", str(getattr(e, "read", lambda: e)())[:200])
    json.dump({"base": BASE, "moods": MOODS, "regions": REGIONS, "tint": TINT, "nose": NOSE, "source": SRC, "coins": COINS}, open(f"{a.out}/prompts.json", "w"), indent=1)

if __name__ == "__main__":
    main()
