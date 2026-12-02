"""Procedural swirl texture for the market background: python3 art/tools/swirl.py -> src/assets/market-swirl.webp
Ink-in-water bands of night indigo, plum and deep teal. Low contrast so cards stay readable; CSS spins it slowly."""
import numpy as np
from PIL import Image, ImageFilter
N = 900
rng = np.random.default_rng(7)
y, x = np.mgrid[-1:1:N * 1j, -1:1:N * 1j]
r = np.hypot(x, y); th = np.arctan2(y, x)
def noise(scale, oct=4):
    acc = np.zeros((N, N)); amp = 1
    for o in range(oct):
        g = rng.standard_normal((scale * 2 ** o + 1,) * 2)
        acc += amp * np.asarray(Image.fromarray(g.astype(np.float32)).resize((N, N), Image.BICUBIC)); amp *= 0.5
    return acc
warp = noise(2, 2)
v = np.sin(3 * th + 10 * r ** 0.8 + 0.7 * warp)          # main swirl bands
w = np.sin(5 * th - 6 * r + 0.8 * noise(2, 2))                             # cross current
t = np.clip(0.5 + 0.4 * v + 0.12 * w, 0, 1)
pal = np.array([[18, 14, 42], [44, 22, 78], [62, 34, 96], [16, 64, 76], [22, 92, 98]], float)  # indigo, plum, violet, deep teal, teal
idx = t * (len(pal) - 1); i0 = np.floor(idx).astype(int).clip(0, len(pal) - 2); f = (idx - i0)[..., None]
rgb = pal[i0] * (1 - f) + pal[i0 + 1] * f
rgb *= (1 - 0.35 * np.clip(r - 0.55, 0, 1))[..., None]                 # darker toward the corners
img = Image.fromarray(rgb.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
img.save("src/assets/market-swirl.webp", quality=72, method=6)
print(img.size)
