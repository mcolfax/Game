"""Style exploration round 3 (owner's chosen reference: art/inspiration/market-chosen.webp): less 'AI render', more hand-made. Writes art/market/explore2/<dir>.<item>.png"""
import base64, io, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import cairosvg
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), "../market/explore3")
API = "https://external.api.recraft.ai/v1/images/generations"
ITEMS = {
  "tide_jar": "a round glass jar with a cork stopper, holding a small curling sea wave and a crescent moon",
  "lantern_boy": "a cheerful little boy's head and shoulders holding up a glowing round paper lantern",
}
DIRS = {
  "v4": ("recraftv4", None, None, "2D mobile game item sprite in a polished cartoon style, like a sticker: thick smooth dark outline around the whole object, bright flat colours with simple cel shading and one crisp white highlight, chunky simplified proportions, slightly cute, very readable at small size, single object centred filling the frame, plain flat light cream background, no text, no scenery."),
  "v3plain": ("recraftv3", "digital_illustration", None, "2D mobile game item sprite in a polished cartoon style, like a sticker: thick smooth dark outline around the whole object, bright flat colours with simple cel shading and one crisp white highlight, chunky simplified proportions, slightly cute, very readable at small size, single object centred filling the frame, plain flat light cream background, no text, no scenery."),
  "comics": ("recraftv3", "digital_illustration", "hard_comics", "2D mobile game item sprite in a polished cartoon style, like a sticker: thick smooth dark outline around the whole object, bright flat colours with simple cel shading and one crisp white highlight, chunky simplified proportions, slightly cute, very readable at small size, single object centred filling the frame, plain flat light cream background, no text, no scenery."),
  "icon": ("recraftv3", "icon", "colored_outline", "2D mobile game item sprite in a polished cartoon style, like a sticker: thick smooth dark outline around the whole object, bright flat colours with simple cel shading and one crisp white highlight, chunky simplified proportions, slightly cute, very readable at small size, single object centred filling the frame, plain flat light cream background, no text, no scenery."),
}
def one(d, i):
    model, style, sub, pre = DIRS[d]
    body = {"prompt": f"{pre} Subject: {ITEMS[i]}.", "model": model, "response_format": "b64_json",
            "size": "1024x1024" if model == "recraftv3" else "1:1"}
    if style: body["style"] = style
    if sub: body["substyle"] = sub
    req = urllib.request.Request(API, json.dumps(body).encode(), {"Content-Type": "application/json", "Authorization": "Bearer x"})
    try:
        with urllib.request.urlopen(req, timeout=300) as r: data = base64.b64decode(json.load(r)["data"][0]["b64_json"])
    except urllib.error.HTTPError as e: return d, i, e.read()[:200]
    if data.lstrip()[:4] in (b"<svg", b"<?xm"): data = cairosvg.svg2png(bytestring=data, output_width=1024, output_height=1024)
    Image.open(io.BytesIO(data)).convert("RGB").save(f"{OUT}/{d}.{i}.png")
    return d, i, "ok"
only = sys.argv[1].split(",") if len(sys.argv) > 1 else list(DIRS)
with ThreadPoolExecutor(4) as ex:
    for r in ex.map(lambda p: one(*p), [(d, i) for d in only for i in ITEMS]): print(*r, flush=True)
