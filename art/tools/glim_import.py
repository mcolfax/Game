"""Install a hand-made Glim portrait (from Recraft's web app) as art/wager/glim/<mood>.webp.

  python3 art/tools/glim_import.py open ~/Downloads/glim-open.webp 150,60,1105,1015

Glim is the wager master (docs/design/wager-ideas-2.html). The box is the square crop (left,top,right,bottom) in source
pixels: head, antennae and collar, so the three eyes still read at the 52px the market bubble shows a portrait at. The cream
background is removed the same way as Wilbur's (merchant_import.cut_out), and the crop is snapped to the same 128-cell grid
with 64 colours at 256x256, so Glim and Wilbur share one pixel size.

The portraits stay in art/wager/ until wagers are built: anything in src/assets/art/*/ is bundled with the game. To ship
them, move art/wager/glim/ to src/assets/art/glim/ and add 'glim' to ArtKind in src/ui/art.ts. The source image and the
cut-out are kept in art/wager/raw/.
"""
import os, shutil, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import market_art as M
from merchant_import import cut_out

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wager")


def main():
    mood, path, box = sys.argv[1], sys.argv[2], tuple(int(v) for v in sys.argv[3].split(","))
    raw, out_dir = os.path.join(ROOT, "raw"), os.path.join(ROOT, "glim")
    os.makedirs(raw, exist_ok=True); os.makedirs(out_dir, exist_ok=True)
    src_copy = os.path.join(raw, f"glim.{mood}.source{os.path.splitext(path)[1]}")
    if os.path.abspath(path) != os.path.abspath(src_copy):
        shutil.copyfile(path, src_copy)
    cut = cut_out(Image.open(path))
    cut.save(os.path.join(raw, f"glim.{mood}.full.png"))
    img = M.pixelate(cut.crop(box), grid=128, colors=64, margin=0.03, scale=2)
    out = os.path.join(out_dir, f"{mood}.webp")
    img.save(out, "WEBP", lossless=True, method=6)
    print("saved", os.path.normpath(out), img.size)


if __name__ == "__main__":
    main()
