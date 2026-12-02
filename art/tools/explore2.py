"""Style exploration round 2: less 'AI render', more hand-made. Writes art/market/explore2/<dir>.<item>.png"""
import base64, io, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import cairosvg
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), "../market/explore2")
API = "https://external.api.recraft.ai/v1/images/generations"
ITEMS = {
  "tide_jar": "a round glass jar with a cork stopper, holding a small curling sea wave and a crescent moon",
  "lantern_boy": "a small boy holding up a paper lantern, head and shoulders, cheerful, simple round face",
}
DIRS = {
  # name: (style, substyle, prompt prefix)
  "gouache": ("digital_illustration", "hand_drawn",
    "Hand-painted gouache game icon with visible brush strokes and paper texture, limited palette of indigo, teal, warm gold and vermilion, simple shapes, single object centred, plain dark indigo background, no text."),
  "woodblock": ("vector_illustration", "linocut",
    "Japanese woodblock / linocut print style game icon, carved lines, flat inked colour areas, limited palette of indigo, teal, ochre gold and vermilion on a dark indigo background, single object centred, no text."),
  "flat": ("vector_illustration", "roundish_flat",
    "Clean flat game icon with bold simple shapes, two-tone shading, a thick dark outline, limited palette of indigo, teal, warm gold and vermilion, single object centred on a plain dark indigo background, no text."),
  "inkline": ("digital_illustration", "outline_details",
    "Ink line art game icon with confident brush outlines and flat watercolour washes, slightly imperfect hand-drawn lines, limited palette of indigo, teal, gold and vermilion, single object centred, plain dark indigo background, no text."),
  "folk": ("digital_illustration", "modern_folk",
    "Folk-art game icon, stylised decorative shapes, flat colour with simple pattern details, limited palette of indigo, teal, gold and vermilion, single object centred on a plain dark indigo background, no text."),
}
def one(d, i):
    style, sub, pre = DIRS[d]
    body = {"prompt": f"{pre} Subject: {ITEMS[i]}.", "model": "recraftv3", "style": style, "substyle": sub,
            "size": "1024x1024", "response_format": "b64_json"}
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
