"""Draw Fenwick, the Night Market's stranded inventor, and install her portraits in src/assets/art/merchant/<mood>.webp.

  python3 art/tools/merchant_art.py             # every mood
  python3 art/tools/merchant_art.py --only wry  # some moods
  python3 art/tools/merchant_art.py --refinish  # re-trim cached cut-outs in art/market/raw, no generation

Reuses the market item pipeline (Recraft V4, background removed, snapped to a 64px pixel grid, 24 colours, 1px outline).
"""
import argparse, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import market_art as M
from PIL import Image

WHO = ("a wild-haired eccentric amateur inventor in his fifties, warm tan skin, messy dark brown hair, big bushy brown mustache, "
       "round brass welding goggles pushed up on his forehead, a bright orange jumpsuit with mismatched colourful patches, "
       "a dented copper cooking pot worn as a helmet, a lit red paper lantern hanging from a pole beside him, "
       "bust portrait, head and shoulders, facing the viewer")
MOODS = {
    "open":  "cheerful lopsided grin, one hand raised in greeting, holding a brass wrench",
    "glad":  "ecstatic wide-eyed grin, hair standing on end, holding up a gold coin",
    "wry":   "scheming sideways grin, one eyebrow raised, tapping a finger against his temple",
    "sour":  "grumpy scowl, arms crossed, a little puff of smoke rising from the pot",
}

# Portraits need more detail than item icons: a 96px grid with 64 colours keeps faces readable.
_pix = M.pixelate
M.pixelate = lambda img, grid=M.GRID, colors=64, margin=0.10, scale=4: _pix(img, 96, colors, 0.08, 3)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--only", default=""); ap.add_argument("--refinish", action="store_true")
    a = ap.parse_args()
    ids = [m for m in MOODS if not a.only or m in a.only.split(",")]
    style = json.load(open(M.MAN))["style"].replace("game item icon", "game character portrait").replace("single object centred", "single character centred")
    def one(mood):
        it = {"kind": "merchant", "id": mood, "subject": f"{WHO}, {MOODS[mood]}"}
        cut = os.path.join(M.RAW, f"merchant.{mood}.cut.png")
        img = Image.open(cut).convert("RGBA") if a.refinish else M.generate(style, it, "recraftv4")
        M.finish(it, img)
        print("done", mood, flush=True)
    with ThreadPoolExecutor(4) as ex: list(ex.map(one, ids))

if __name__ == "__main__":
    main()
