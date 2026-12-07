"""Install a hand-made Wilbur portrait (e.g. from Recraft's web app) as src/assets/art/merchant/<mood>.webp.

  python3 art/tools/merchant_import.py wry ~/Downloads/wry.png 180,80,1200,1100

The box is the square crop (left,top,right,bottom) in source pixels. The flat cream background is removed (from the edges,
then any enclosed pockets such as the gap between a raised hand and the head), the crop is snapped to a pixel grid whose cell
size matches the other moods (about 6.9 source pixels per cell), and the result is saved as lossless webp.
The cut-out is also kept in art/market/raw/ (not shipped) so `merchant_art.py --refinish` can redo it.
"""
import os, sys
from collections import deque
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import market_art as M

CELL = 6.9  # source pixels per cell, the same for every mood so the pixels match


def cut_out(src, tol=22, min_pocket=1500):
    cut = src.convert("RGBA")
    bg = cut.getpixel((3, 3))[:3]
    for pt in [(2, 2), (cut.width - 3, 2), (2, cut.height - 3), (cut.width - 3, cut.height - 3), (cut.width // 2, 2), (2, cut.height // 2), (cut.width - 3, cut.height // 2)]:
        ImageDraw.floodfill(cut, pt, (0, 0, 0, 0), thresh=30)
    a = np.array(cut).astype(int); H, W = a.shape[:2]
    near = (np.abs(a[..., :3] - np.array(bg)).max(axis=2) <= tol) & (a[..., 3] > 0)
    seen = np.zeros((H, W), bool)
    for y0 in range(0, H, 3):
        for x0 in range(0, W, 3):
            if near[y0, x0] and not seen[y0, x0]:
                q = deque([(y0, x0)]); seen[y0, x0] = True; pts = []
                while q:
                    y, x = q.popleft(); pts.append((y, x))
                    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                        ny, nx = y + dy, x + dx
                        if 0 <= ny < H and 0 <= nx < W and near[ny, nx] and not seen[ny, nx]:
                            seen[ny, nx] = True; q.append((ny, nx))
                if len(pts) > min_pocket:
                    for y, x in pts: a[y, x] = [0, 0, 0, 0]
    return Image.fromarray(a.astype("uint8"), "RGBA")


def main():
    mood, path, box = sys.argv[1], sys.argv[2], tuple(int(v) for v in sys.argv[3].split(","))
    cut = cut_out(Image.open(path))
    os.makedirs(M.RAW, exist_ok=True)
    cut.save(os.path.join(M.RAW, f"merchant.{mood}.full.png"))
    grid = round((box[2] - box[0]) / CELL)
    img = M.pixelate(cut.crop(box), grid=grid, colors=64, margin=0.03, scale=2)
    out = os.path.join(M.DST, "merchant", f"{mood}.webp")
    img.save(out, "WEBP", lossless=True, method=6)
    print("saved", out, img.size)


if __name__ == "__main__":
    main()
