"""Draw Wilbur Fizzlebottom, the Night Market's failed inventor, and install her portraits in src/assets/art/merchant/<mood>.webp.

  python3 art/tools/merchant_art.py             # every mood
  python3 art/tools/merchant_art.py --only wry  # some moods
  python3 art/tools/merchant_art.py --refinish  # re-trim cached cut-outs in art/market/raw, no generation

Reuses the market item pipeline (Recraft V4, background removed, snapped to a 64px pixel grid, 24 colours, 1px outline).

Superseded: the shipped portraits are now hand-made chunky pixel art from Recraft's web app, installed with
art/tools/portrait_import.py (sources in art/market/merchant-src/). Running this script replaces them with the older,
finer painted style.
"""
import argparse, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import market_art as M
from PIL import Image

WHO = ("a frazzled, eccentric middle-aged gentleman inventor, weathered lined face, heavy brow, large nose, bags under small slightly bloodshot eyes, stubbly jaw, "
       "wild frizzy brown hair with grey streaks sticking out in all directions and singed at the tips, a scraggly drooping handlebar mustache, "
       "a crooked battered tall top hat with a scorched hole and a pair of brass goggles resting on its band, a sooty smudged face, "
       "a plum velvet waistcoat with mismatched buttons, a crooked loosely knotted cravat, a scorched patched coat, wisps of smoke, "
       "bust portrait, head and shoulders, facing the viewer, both eyes clearly visible, gritty caricature, realistic proportions, not anime")
MOODS = {
    "open":  "a nervous, over-eager lopsided grin, one eyebrow higher than the other",
    "glad":  "a gap-toothed manic delighted grin, hat knocked askew, holding up a gold coin",
    "wry":   "a shifty sideways glance, a sly crooked smirk, one hand tugging nervously at his mustache",
    "sour":  "an affronted scowl, jaw clenched, a thin plume of smoke rising from the hat, arms crossed",
}

# Portraits need more detail than item icons: a 128px grid with 64 colours keeps faces readable.
_pix = M.pixelate
M.pixelate = lambda img, grid=M.GRID, colors=64, margin=0.10, scale=4: _pix(img, 128, colors, 0.05, 2)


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
