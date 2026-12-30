"""Turn the eight Glim and Wilbur drawings into the game's portraits: python3 art/tools/glim_wilbur.py

Sources (1024px, flat background): art/wager/raw/glim.<mood>.source.webp and art/market/merchant-src/wilbur.<mood>.source.webp.
Output: src/assets/art/glim/ and src/assets/art/merchant/, a 104-cell grid (100 plus room for the outline) saved at 4x,
so the game shows them at 104px or 208px and nothing in between.

It uses portrait_import.py's cut-out, sampling and outline, then redraws by hand, cell by cell, what the shrink loses:
the glare on Glim's lens, and Wilbur's laughing eyes, smirk and frown. Wilbur's nose is copied from his everyday face
onto the other three, so it never changes with his mood. How the drawings were made: art/wager/glim-prompts.md.
"""
import os
from collections import deque
import numpy as np
from PIL import Image
import portrait_import as P

P.INK, P.COLOURS = (22, 16, 38), 64
MOODS = ("open", "glad", "wry", "sour")
LINE, GLARE, SKIN = (34, 18, 44, 255), (236, 255, 232), (255, 164, 140, 255)
WHO = {  # the crop box (one for every mood, so nothing jumps), and the share of dark pixels that makes a line cell
    "glim": dict(box=(160, 30, 1000, 870), ink=0.38, out="src/assets/art/glim", src="art/wager/raw"),
    "wilbur": dict(box=(62, 128, 888, 954), ink=0.42, out="src/assets/art/merchant", src="art/market/merchant-src"),
}


def holes(cut, src, smallest=700):
    """Clear background the figure encloses (between an arm and the body), which the flood from the edges cannot reach."""
    a, rgb = np.array(cut), np.array(src).astype(int)
    corner = np.concatenate([rgb[:20, :20].reshape(-1, 3), rgb[:20, -300:-280].reshape(-1, 3), rgb[300:320, :12].reshape(-1, 3)])
    m = (np.abs(rgb - np.median(corner, axis=0)).max(2) < 16) & (a[..., 3] > 0)
    seen, (h, w) = np.zeros_like(m), m.shape
    for y0, x0 in zip(*np.nonzero(m[::8, ::8])):
        if seen[y0 * 8, x0 * 8]:
            continue
        todo, patch = deque([(y0 * 8, x0 * 8)]), []
        seen[y0 * 8, x0 * 8] = True
        while todo:
            y, x = todo.popleft(); patch.append((y, x))
            for v, u in ((y, x + 1), (y + 1, x), (y, x - 1), (y - 1, x)):
                if 0 <= v < h and 0 <= u < w and m[v, u] and not seen[v, u]:
                    seen[v, u] = True; todo.append((v, u))
        if len(patch) > smallest:
            a[tuple(np.array(patch).T)] = 0
    return Image.fromarray(a)


def quant(c, n=32):
    """Cut the colours to n by k-means, seeded so that small bright details keep a colour of their own."""
    al = c[..., 3] > 0; px = c[al][:, :3].astype(float)
    rng = np.random.default_rng(1); cen = px[[0]]
    for i in range(n - 1):
        d = ((px[:, None] - cen[None]) ** 2).sum(2).min(1)
        cen = np.vstack([cen, px[d.argmax()] if i % 2 else px[rng.choice(len(px), p=d / d.sum())]])
    for _ in range(15):
        i = ((px[:, None] - cen[None]) ** 2).sum(2).argmin(1)
        cen = np.array([px[i == k].mean(0) if (i == k).any() else cen[k] for k in range(n)])
    c = c.copy(); c[al, :3] = cen[i]
    return c


def dots(a, cells):
    for x, y in cells:
        a[y, x] = LINE


def touch_glim(a):
    for x, y, long, wide in ((43, 50, 12, 3), (47, 51, 11, 1), (76, 46, 11, 3), (79, 48, 9, 1)):
        for t in range(long):
            for j in range(wide):
                p = a[y + t, x - t + j]
                if p[1] > 140 and int(p[1]) > int(p[0]) + 8:  # only over the pale green of an eye
                    p[:3] = GLARE


def touch_wilbur(a, mood, everyday):
    if mood == "glad":
        for c in (51, 66):
            dots(a, [(c - 3, 45), (c - 3, 46), (c - 2, 44), (c - 1, 43), (c, 43), (c + 1, 43), (c + 2, 44), (c + 3, 45), (c + 3, 46)])
    if mood == "wry":
        for y in range(60, 78):  # background left between the moustache's burning tips
            for x in (*range(34, 46), *range(71, 84)):
                if a[y, x, 3] and int(a[y, x, 2]) > int(a[y, x, 0]) and a[y, x, :3].sum() > 200:
                    a[y, x] = LINE
        dots(a, [(53, 65), (54, 66), (55, 67), (56, 67), (57, 68), (58, 68), (59, 68), (60, 68), (61, 67), (62, 67), (63, 66),
                 (64, 65), (65, 64), (66, 63), (66, 62), (67, 64)])
    if mood == "sour":
        dots(a, [(51, 69), (51, 68), (52, 67), (53, 66), (54, 65), (55, 65), *((x, 64) for x in range(56, 63)), (63, 65),
                 (64, 65), (65, 66), (66, 67), (67, 68), (67, 69)])
    if everyday is None:
        return
    l, t, r, _ = WHO["wilbur"]["box"]; cell = (r - l) / 100
    yy, xx = np.mgrid[:a.shape[0], :a.shape[1]]
    sx, sy = (xx - 1.5) * cell + l, (yy - 1.5) * cell + t
    nose = ((sx - 510) / 50) ** 2 + ((sy - 528) / 60) ** 2 <= 1
    a[nose] = everyday[nose]
    if mood == "glad":  # his eyes are shut: no white or pupil comes over with the nose
        a[nose & (a[..., 0].astype(int) - a[..., 1] <= 70) & (sy < 505)] = SKIN


def main():
    for who, cfg in WHO.items():
        everyday = None
        for mood in MOODS:
            src = Image.open(os.path.join(P.ROOT, cfg["src"], f"{who}.{mood}.source.webp")).convert("RGB")
            cells = P.sample(holes(P.cut_out(src, 34), src), cfg["box"], cells=100, ink=cfg["ink"])
            a = np.array(P.finish(quant(cells), Image.Quantize.MEDIANCUT))[::P.SCALE, ::P.SCALE].copy()
            if who == "glim":
                touch_glim(a)
            else:
                touch_wilbur(a, mood, everyday)
                everyday = a.copy() if everyday is None else everyday
            size = a.shape[0] * P.SCALE
            out = os.path.join(P.ROOT, cfg["out"], f"{mood}.webp")
            Image.fromarray(a).resize((size, size), Image.NEAREST).save(out, "WEBP", lossless=True, method=6)
            print("saved", os.path.relpath(out, P.ROOT), size)


if __name__ == "__main__":
    main()
