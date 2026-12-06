"""Draw Wilbur Fizzlebottom, the Night Market's failed inventor, and install her portraits in src/assets/art/merchant/<mood>.webp.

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

WHO = ("a dapper, eccentric Victorian-style gentleman inventor in his fifties, warm tan skin, wild swept-back brown hair with a streak of grey, "
       "a magnificent waxed handlebar mustache, a battered tall top hat with a crooked pair of brass goggles resting on its band, "
       "a plum velvet waistcoat with gold buttons, a loosely knotted cravat, a scorched sooty coat, a lit red paper lantern hanging from a pole beside him, "
       "bust portrait, head and shoulders, facing the viewer, both eyes clearly visible")
MOODS = {
    "open":  "grand theatrical smile, one hand raised in a flourish, a little soot on his cheek",
    "glad":  "delighted wide-eyed grin, hat tipped back, holding up a gold coin",
    "wry":   "scheming sideways smirk, one eyebrow raised, twirling the end of his mustache",
    "sour":  "affronted scowl, nose in the air, arms crossed, a puff of smoke rising from his top hat",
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
