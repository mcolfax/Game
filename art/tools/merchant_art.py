"""Draw Auntie Lantern, the Night Market's stallkeeper, and install her portraits in src/assets/art/merchant/<mood>.webp.

  python3 art/tools/merchant_art.py             # every mood
  python3 art/tools/merchant_art.py --only wry  # some moods

Reuses the market item pipeline (Recraft V4, background removed, snapped to a 64px pixel grid, 24 colours, 1px outline).
"""
import argparse, io, json, os, sys
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import market_art as M
from PIL import Image

WHO = ("a stout, cheerful elderly night-market stallkeeper woman, round face, silver hair in a bun with a gold pin, "
       "round brass spectacles, deep plum silk jacket with gold trim, a lit red paper lantern hanging from a pole beside her, "
       "bust portrait, head and shoulders, facing the viewer")
MOODS = {
    "open":  "warm welcoming smile, one hand raised in greeting",
    "glad":  "delighted beaming grin, eyes closed with joy, holding up a gold coin",
    "wry":   "sly knowing smirk, one eyebrow raised over her spectacles, a finger tapping the side of her nose",
    "sour":  "pursed lips and a disapproving frown, arms crossed, spectacles low on her nose",
}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--only", default="")
    a = ap.parse_args()
    ids = [m for m in MOODS if not a.only or m in a.only.split(",")]
    style = json.load(open(M.MAN))["style"].replace("game item icon", "game character portrait").replace("single object centred", "single character centred")
    def one(mood):
        it = {"kind": "merchant", "id": mood, "subject": f"{WHO}, {MOODS[mood]}"}
        img = M.generate(style, it, "recraftv4")
        M.finish(it, img)
        print("done", mood, flush=True)
    with ThreadPoolExecutor(4) as ex: list(ex.map(one, ids))

if __name__ == "__main__":
    main()
