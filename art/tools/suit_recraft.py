"""Recraft-drawn suit symbol options (smooth, not pixelated): python3 art/tools/suit_recraft.py [style,...]
Writes art/suits/<style>/<suit>.png (160px, transparent). Prompts are kept here so any one can be redrawn."""
import os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(__file__))
import market_art as M
from PIL import Image

SUITS = {
 "coin": "a round coin seen straight on with a square hole through its centre, warm gold",
 "moon": "a crescent moon opening to the right with two small dots beside it, deep indigo blue",
 "knot": "a four-loop clover knot made of one cord, four round loops meeting in the centre, vermilion red",
 "omen": "an open eye with a round iris and short rays around it, bright gold",
}
STYLES = {
 "enamel": "Cloisonné enamel pin icon: glossy coloured enamel inside thin raised polished gold metal outlines, small specular highlight, crisp and simple, single symbol centred, plain white background, no text.",
 "brush": "Hand-painted ink brush icon in East Asian calligraphy style: confident brush strokes with dry-brush texture at the edges, single colour ink, single symbol centred, plain white background, no text.",
 "gilded": "Embossed gold-leaf icon: the symbol raised and gilded, soft bevel lighting, warm metallic sheen with the symbol's colour as an enamel inlay, single symbol centred, plain white background, no text.",
 "sticker": "Clean flat game icon: bold simple shape, thick dark outline, two-tone flat shading with one small highlight, cute and very readable at small size, single symbol centred, plain white background, no text.",
}

def one(style, suit):
    out = f"art/suits/{style}/{suit}.png"
    if os.path.exists(out): return style, suit, "cached"
    try:
        img = M.generate(STYLES[style], {"kind": f"suit_{style}", "id": suit, "subject": SUITS[suit]}, "recraftv4")
    except Exception as e:
        return style, suit, "FAIL " + str(getattr(e, "read", lambda: e)())[:160]
    a = img.getchannel("A").point(lambda v: 255 if v > 64 else 0)
    img = img.crop(a.getbbox()); side = int(max(img.size) * 1.04)
    sq = Image.new("RGBA", (side, side)); sq.paste(img, ((side - img.width) // 2, (side - img.height) // 2))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sq.resize((160, 160), Image.LANCZOS).save(out, optimize=True)
    return style, suit, "ok"

if __name__ == "__main__":
    styles = sys.argv[1].split(",") if len(sys.argv) > 1 else list(STYLES)
    with ThreadPoolExecutor(2) as ex:
        for r in ex.map(lambda p: one(*p), [(s, u) for s in styles for u in SUITS]): print(*r, flush=True)
