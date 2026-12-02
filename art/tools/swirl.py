"""Pixel swirl for the market background: python3 art/tools/swirl.py -> src/assets/market-swirl.png
A vertical strip of FRAMES low-res frames (W x H) with a few flat colours; CSS steps through them and scales
them up with image-rendering: pixelated, so pixels stay square and the bands appear to turn. The phase is
periodic, so the last frame flows back into the first."""
import numpy as np
from PIL import Image
W, H, FRAMES = 160, 100, 32
rng = np.random.default_rng(7)
y, x = np.mgrid[0:H, 0:W].astype(float)
x = (x - W / 2) / (W / 2); y = (y - H / 2) / (W / 2)
r = np.hypot(x, y); th = np.arctan2(y, x)
g = rng.standard_normal((4, 4)).astype(np.float32)
warp = np.asarray(Image.fromarray(g).resize((W, H), Image.BICUBIC))
pal = np.array([[17, 13, 40], [40, 20, 70], [66, 32, 100], [18, 70, 82], [30, 104, 108]], np.uint8)  # ink, plum, violet, deep teal, teal
frames = []
for k in range(FRAMES):
    t = 2 * np.pi * k / FRAMES
    v = np.sin(3 * th + 13 * r ** 0.8 + 0.8 * warp - t)            # 3-armed swirl; -t turns it
    w = 0.25 * np.sin(2 * th - 5 * r + t)                          # slow cross current
    lvl = np.clip(((v + w) * 0.5 + 0.5) * len(pal), 0, len(pal) - 1).astype(int)
    lvl = np.where(r > 1.05, np.maximum(lvl - 1, 0), lvl)          # darker corners
    frames.append(pal[lvl])
strip = Image.fromarray(np.concatenate(frames, 0))
strip.save("src/assets/market-swirl.png", optimize=True)
print(strip.size)
