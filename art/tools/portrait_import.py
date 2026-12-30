"""Install a hand-made character portrait (from Recraft's web app) as a game-ready pixel-art webp.

  python3 art/tools/portrait_import.py wilbur open ~/Downloads/wilbur-open.webp
  python3 art/tools/portrait_import.py glim sour ~/Downloads/glim-sour.webp [left,top,right,bottom]

Superseded for the shipped portraits by art/tools/glim_wilbur.py, which uses this file's cut-out, sampling and outline.
Running this one by hand replaces a portrait and overwrites its source drawing.

The portraits are drawn as chunky pixel art to match the Moon (96 cells, 24 colours). Each character has one square crop
box, used for every mood: Recraft keeps the figure in the same place, so every mood comes out the same size with the head
in the same spot and nothing jumps when the mood changes. The box takes in the head and shoulders, so the face still reads
at the 52px the market bubble shows a portrait at. A box can be given to override the character's own.

Each cell takes the median colour of the source pixels under it, opaque if most of them are, so edges stay crisp and soft
glows drop out. Both characters' boxes are simply split into CELLS cells: Glim's Recraft cartoon has thick dark lines but
no clean pixel grid, and Wilbur's grid is finer and irregular. For Glim (INK), a cell that is at least that share dark
line takes the line's colour and any other cell ignores the line, so his lines stay whole instead of breaking up into
speckle. A source drawn on a clean pixel grid can give CELL instead (only the grid's start is fitted). Colours are cut to
24 per image (octree, which keeps small saturated details such as Wilbur's gold coin and Glim's gold tooth). A 1px ink
outline goes round the silhouette and the result is saved at 4x, like the Moon's.

A transparent background is used as it is; a flat cream one is removed from the edges inwards (enclosed cream patches are
kept). The source image is kept next to the output's sources so it can be redone; the cut-out goes in the same folder but
is not committed.
"""
import os, shutil, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
COLOURS, SCALE, INK, CREAM = 24, 4, (38, 26, 40), (254, 245, 228)
WHO = {
    # CELL: source pixels a cell on a clean grid (only the grid's start is fitted). CELLS: cells across the box instead.
    # INK: share of dark line pixels that makes a cell a line cell. Glim's box takes in the bent antenna and the sparkles.
    "glim": dict(box=(124, 92, 1136, 1104), cells=100, ink=0.3, quant=Image.Quantize.FASTOCTREE,
                 out="src/assets/art/glim", src="art/wager/raw"),
    "wilbur": dict(box=(125, 15, 1145, 1035), cells=100, quant=Image.Quantize.FASTOCTREE,
                   out="src/assets/art/merchant", src="art/market/merchant-src"),
}


def cut_out(src, tol=30):
    """Flood the flat background away from the image's edges."""
    cut = src.convert("RGBA")
    for pt in [(2, 2), (cut.width - 3, 2), (2, cut.height - 3), (cut.width - 3, cut.height - 3), (cut.width // 2, 2),
               (2, cut.height // 2), (cut.width - 3, cut.height // 2)]:
        ImageDraw.floodfill(cut, pt, (0, 0, 0, 0), thresh=tol)
    return cut


def phase(lum, axis, period):
    """Where the drawn pixel grid starts along one axis (in source pixels), from where the colour steps fall."""
    steps = (np.abs(np.diff(lum, axis=axis)) > 12).sum(axis=0 if axis == 1 else 1).astype(float)
    x = np.arange(len(steps)) + 1
    z = (steps * np.exp(-2j * np.pi * x / period)).sum()
    return (-np.angle(z) * period / (2 * np.pi)) % period


def sample(cut, box, cell=None, cells=None, ink=None, dark=60):
    """One colour per cell: the median of its solid source pixels (the middle half, on a fitted grid); opaque if most are.
    With INK, only the dark line pixels count in a cell that is at least that share line, and only the others elsewhere."""
    a = np.array(cut).astype(float)
    l, t, r, b = box
    if cell:
        solid = a[..., 3:] > 127
        lum = (a[..., :3] * solid + np.array(CREAM) * ~solid).mean(2)  # over a flat background, so empty areas have no steps
        ox, oy = phase(lum, 1, cell), phase(lum, 0, cell)
        x0s = ox + (np.ceil((l - ox) / cell) + np.arange(round((r - l) / cell))) * cell
        y0s = oy + (np.ceil((t - oy) / cell) + np.arange(round((b - t) / cell))) * cell
        pw = ph = cell
        inner = 0.25
    else:
        pw, ph = (r - l) / cells, (b - t) / cells
        x0s, y0s = l + np.arange(cells) * pw, t + np.arange(cells) * ph
        inner = 0
    out = np.zeros((len(y0s), len(x0s), 4), np.uint8)
    for j, y0 in enumerate(y0s):
        for i, x0 in enumerate(x0s):
            whole = a[int(y0):int(y0 + ph), int(x0):int(x0 + pw)]
            if not whole.size or (whole[..., 3] > 127).mean() < 0.5:
                continue
            mid = a[int(y0 + ph * inner):int(y0 + ph * (1 - inner)) + 1, int(x0 + pw * inner):int(x0 + pw * (1 - inner)) + 1]
            px = mid[mid[..., 3] > 127] if (mid[..., 3] > 127).any() else whole[whole[..., 3] > 127]
            if ink:
                line = px[:, :3] @ (0.3, 0.55, 0.15) < dark
                px = px[line] if line.mean() >= ink else px[~line]
            out[j, i, :3] = np.median(px[:, :3], axis=0)
            out[j, i, 3] = 255
    return out


def finish(cells, quant):
    alpha = cells[..., 3] > 0
    fill = cells[..., :3].copy(); fill[~alpha] = np.median(cells[alpha][:, :3], axis=0)  # empty cells take no palette slot
    rgb = Image.fromarray(fill).quantize(COLOURS, method=quant, dither=Image.Dither.NONE).convert("RGB")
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
    who, mood, path = sys.argv[1], sys.argv[2], sys.argv[3]
    cfg = WHO[who]
    box = tuple(int(v) for v in sys.argv[4].split(",")) if len(sys.argv) > 4 else cfg["box"]
    out_dir, src_dir = os.path.join(ROOT, cfg["out"]), os.path.join(ROOT, cfg["src"])
    os.makedirs(out_dir, exist_ok=True); os.makedirs(src_dir, exist_ok=True)
    keep = os.path.join(src_dir, f"{who}.{mood}.source{os.path.splitext(path)[1]}")
    if os.path.abspath(path) != os.path.abspath(keep):
        shutil.copyfile(path, keep)
    src = Image.open(path)
    cut = src.convert("RGBA") if src.mode in ("RGBA", "LA") and src.getchannel("A").getextrema()[0] < 128 else cut_out(src)
    cut.save(os.path.join(src_dir, f"{who}.{mood}.full.png"))
    img = finish(sample(cut, box, cfg.get("cell"), cfg.get("cells"), cfg.get("ink")), cfg["quant"])
    out = os.path.join(out_dir, f"{mood}.webp")
    img.save(out, "WEBP", lossless=True, method=6)
    print("saved", os.path.relpath(out, ROOT), img.size, f"{img.width // SCALE} cells")


if __name__ == "__main__":
    main()
