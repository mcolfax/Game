"""Round 4: soft pixel-art item icons matching art/inspiration/market-chosen.webp.
Custom style fa9fb5d4-... was made from crops in art/market/style-refs/ (POST /v1/styles)."""
import base64, io, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), "../market/explore4")
API = "https://external.api.recraft.ai/v1/images/generations"
STYLE_ID = "fa9fb5d4-f203-4ba3-879c-638b3385eea2"
PIX = ("Detailed pixel art game item icon, crisp hand-placed pixels, dark pixel outline, soft cel shading with a bright "
       "highlight, warm limited palette, single object centred filling most of the frame, plain flat light cream background, no text.")
ITEMS = {"tide_jar": "a round glass jar with a cork stopper holding a small curling blue sea wave and a little crescent moon",
         "lantern_boy": "a cheerful little boy's head and shoulders holding up a glowing round paper lantern"}
DIRS = {"styleid": {"model": "recraftv3", "style_id": STYLE_ID, "pre": "Game item icon on a plain cream background."},
        "v3pixel": {"model": "recraftv3", "style": "digital_illustration", "substyle": "pixel_art", "pre": PIX},
        "v4pixel": {"model": "recraftv4", "pre": PIX}}
def one(d, i):
    c = dict(DIRS[d]); pre = c.pop("pre")
    body = {"prompt": f"{pre} Subject: {ITEMS[i]}.", "response_format": "b64_json",
            "size": "1024x1024" if c["model"] == "recraftv3" else "1:1", **c}
    req = urllib.request.Request(API, json.dumps(body).encode(), {"Content-Type": "application/json", "Authorization": "Bearer x"})
    try:
        with urllib.request.urlopen(req, timeout=300) as r: data = base64.b64decode(json.load(r)["data"][0]["b64_json"])
    except urllib.error.HTTPError as e: return d, i, e.read()[:200]
    Image.open(io.BytesIO(data)).convert("RGB").save(f"{OUT}/{d}.{i}.png"); return d, i, "ok"
only = sys.argv[1].split(",") if len(sys.argv) > 1 else list(DIRS)
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(lambda p: one(*p), [(d, i) for d in only for i in ITEMS]): print(*r, flush=True)
