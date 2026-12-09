"""Install a hand-made Glim portrait (from Recraft's web app) as art/wager/glim/<mood>.webp.

  python3 art/tools/glim_import.py open ~/Downloads/glim-open.webp 150,60,1105,1015

Glim is the wager master (docs/design/wager-ideas-2.html). Its portraits are drawn as chunky pixel art to match the Moon,
so instead of resampling, this finds the pixel grid the image was drawn on (about 9.7 source pixels a cell), reads one colour
per cell, and keeps the Moon's limit of 24 colours. The box is the square crop (left,top,right,bottom) in source pixels:
head, antennae and collar, so the three eyes still read at the 52px the market bubble shows a portrait at. The cream
background is removed the same way as Wilbur's (merchant_import.cut_out). Output is 4x, like the Moon's.

The portraits stay in art/wager/ until wagers are built: anything in src/assets/art/*/ is bundled with the game. To ship
them, move art/wager/glim/ to src/assets/art/glim/ and add 'glim' to ArtKind in src/ui/art.ts. The source image and the
cut-out are kept in art/wager/raw/.
"""
import os, shutil, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from merchant_import import cut_out

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "wager")
COLOURS, SCALE, INK = 24, 4, (38, 26, 40)


def grid_of(lum, axis):
    """The period and phase (in source pixels) of the pixel-art grid along one axis, from where the colour steps fall."""
    steps = (np.abs(np.diff(lum, axis=axis)) > 12).sum(axis=0 if axis == 1 else 1).astype(float)
    x = np.arange(len(steps)) + 1
    period = max(np.arange(6.0, 16.0, 0.01), key=lambda p: abs((steps * np.exp(-2j * np.pi * x / p)).sum()))
    z = (steps * np.exp(-2j * np.pi * x / period)).sum()
    return period, (-np.angle(z) * period / (2 * np.pi)) % period


def snap(cut, box):
    """One cell per drawn pixel: the median colour of each cell's middle, opaque if most of the cell is."""
    a = np.array(cut).astype(float)
    lum = a[..., :3].mean(2)
    (px, ox), (py, oy) = grid_of(lum, 1), grid_of(lum, 0)
    l, t, r, b = box
    i0, j0 = int(np.ceil((l - ox) / px)), int(np.ceil((t - oy) / py))
    nx, ny = int((r - ox) / px) - i0, int((b - oy) / py) - j0
    out = np.zeros((ny, nx, 4), np.uint8)
    for j in range(ny):
        for i in range(nx):
            x0, y0 = ox + (i0 + i) * px, oy + (j0 + j) * py
            cell = a[int(y0):int(y0 + py), int(x0):int(x0 + px)]
            mid = a[int(y0 + py * .25):int(y0 + py * .75) + 1, int(x0 + px * .25):int(x0 + px * .75) + 1]
            if (cell[..., 3] > 127).mean() >= 0.5:
                out[j, i, :3] = np.median(mid[..., :3].reshape(-1, 3), axis=0)
                out[j, i, 3] = 255
    return out, (px + py) / 2


def finish(cells):
    alpha = cells[..., 3] > 0
    rgb = Image.fromarray(cells[..., :3]).quantize(COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = np.zeros_like(cells); out[..., :3] = np.array(rgb); out[..., 3] = alpha * 255
    ys, xs = np.nonzero(alpha)
    out = out[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    n = max(out.shape[:2]) + 4  # square, with room for the outline
    sq = np.zeros((n, n, 4), np.uint8)
    y0, x0 = (n - out.shape[0]) // 2, (n - out.shape[1]) // 2
    sq[y0:y0 + out.shape[0], x0:x0 + out.shape[1]] = out
    al = sq[..., 3] > 0
    ring = np.zeros_like(al)
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        ring |= np.roll(al, (dy, dx), (0, 1))
    sq[ring & ~al] = (*INK, 255)
    return Image.fromarray(sq, "RGBA").resize((n * SCALE, n * SCALE), Image.NEAREST)


def main():
    mood, path, box = sys.argv[1], sys.argv[2], tuple(int(v) for v in sys.argv[3].split(","))
    raw, out_dir = os.path.join(ROOT, "raw"), os.path.join(ROOT, "glim")
    os.makedirs(raw, exist_ok=True); os.makedirs(out_dir, exist_ok=True)
    src_copy = os.path.join(raw, f"glim.{mood}.source{os.path.splitext(path)[1]}")
    if os.path.abspath(path) != os.path.abspath(src_copy):
        shutil.copyfile(path, src_copy)
    cut = cut_out(Image.open(path))
    cut.save(os.path.join(raw, f"glim.{mood}.full.png"))
    cells, cell = snap(cut, box)
    img = finish(cells)
    out = os.path.join(out_dir, f"{mood}.webp")
    img.save(out, "WEBP", lossless=True, method=6)
    print("saved", os.path.normpath(out), img.size, f"{img.width // SCALE} cells, {cell:.2f} source px a cell")


if __name__ == "__main__":
    main()
