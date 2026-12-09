"""Install a hand-made Glim portrait (from Recraft's web app) as art/wager/glim/<mood>.webp.

  python3 art/tools/glim_import.py open ~/Downloads/glim-open.webp 150,60,1105,1015

Glim is the wager master (docs/design/wager-ideas-2.html). Its portraits are drawn as chunky pixel art to match the Moon,
so instead of resampling, this finds the pixel grid the image was drawn on (CELL below), reads one colour
per cell, and keeps the Moon's limit of 24 colours. The box is the square crop (left,top,right,bottom) in source pixels:
head, antennae and collar, so the three eyes still read at the 52px the market bubble shows a portrait at. Use the same
box for every mood (Recraft keeps the figure in the same place) and each mood comes out the same size with the head in
the same spot, so it does not jump when the mood changes. A transparent background is used as it is; a flat cream one is
removed from the edges the way Wilbur's is (merchant_import.cut_out), but enclosed cream patches are kept: Glim's collar
highlights are the same cream as the background, and Glim has no gaps between arm and body to clear. Soft glows (cells less than half solid) are dropped. Output
is 4x, like the Moon's.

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
COLOURS, SCALE, INK, CREAM = 24, 4, (38, 26, 40), (254, 245, 228)
# Recraft draws Glim on a grid of about 9.7 source pixels a cell. The open mood's grid is clean, the others drift a little,
# so the spacing is fixed and only where the grid starts is fitted: every mood then has the same number of cells.
CELL = 9.7


def grid_of(lum, axis, period=CELL):
    """The phase (in source pixels) of the pixel-art grid along one axis, from where the colour steps fall."""
    steps = (np.abs(np.diff(lum, axis=axis)) > 12).sum(axis=0 if axis == 1 else 1).astype(float)
    x = np.arange(len(steps)) + 1
    z = (steps * np.exp(-2j * np.pi * x / period)).sum()
    return period, (-np.angle(z) * period / (2 * np.pi)) % period


def snap(cut, box):
    """One cell per drawn pixel: the median colour of each cell's middle, opaque if most of the cell is."""
    a = np.array(cut).astype(float)
    k = (a[..., 3:] > 127)
    lum = (a[..., :3] * k + np.array(CREAM) * ~k).mean(2)  # over a flat background, so empty areas have no steps
    (px, ox), (py, oy) = grid_of(lum, 1), grid_of(lum, 0)
    l, t, r, b = box
    i0, j0 = int(np.ceil((l - ox) / px)), int(np.ceil((t - oy) / py))
    nx, ny = round((r - l) / px), round((b - t) / py)
    out = np.zeros((ny, nx, 4), np.uint8)
    for j in range(ny):
        for i in range(nx):
            x0, y0 = ox + (i0 + i) * px, oy + (j0 + j) * py
            cell = a[int(y0):int(y0 + py), int(x0):int(x0 + px)]
            mid = a[int(y0 + py * .25):int(y0 + py * .75) + 1, int(x0 + px * .25):int(x0 + px * .75) + 1]
            if cell.size and (cell[..., 3] > 127).mean() >= 0.5:
                solid = mid[mid[..., 3] > 127] if (mid[..., 3] > 127).any() else cell[cell[..., 3] > 127]
                out[j, i, :3] = np.median(solid[:, :3], axis=0)
                out[j, i, 3] = 255
    return out, (px + py) / 2


def finish(cells):
    alpha = cells[..., 3] > 0
    fill = cells[..., :3].copy(); fill[~alpha] = np.median(cells[alpha][:, :3], axis=0)  # empty cells take no palette slot
    rgb = Image.fromarray(fill).quantize(COLOURS, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert("RGB")
    out = np.zeros_like(cells); out[..., :3] = np.array(rgb); out[..., 3] = alpha * 255
    n = max(out.shape[:2]) + 4  # square, with room for the outline; not trimmed, so every mood sits the same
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
    src = Image.open(path)
    if src.mode in ("RGBA", "LA") and src.getchannel("A").getextrema()[0] < 128:
        cut = src.convert("RGBA")
    else:
        cut = cut_out(src, min_pocket=10 ** 9)
    cut.save(os.path.join(raw, f"glim.{mood}.full.png"))
    cells, cell = snap(cut, box)
    img = finish(cells)
    out = os.path.join(out_dir, f"{mood}.webp")
    img.save(out, "WEBP", lossless=True, method=6)
    print("saved", os.path.normpath(out), img.size, f"{img.width // SCALE} cells, {cell:.2f} source px a cell")


if __name__ == "__main__":
    main()
