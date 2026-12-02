"""Contact sheet of installed art for one kind: python3 art/tools/sheet.py trinket OUT.png"""
import json, os, sys
from PIL import Image, ImageDraw
kind, out = sys.argv[1], sys.argv[2]
items = [i for i in json.load(open("art/market/manifest.json"))["items"] if i["kind"] == kind]
C, P, LBL = 8, 150, 22
rows = (len(items) + C - 1) // C
sh = Image.new("RGB", (C * P, rows * (P + LBL)), (28, 24, 56)); d = ImageDraw.Draw(sh)
for n, it in enumerate(items):
    x, y = n % C * P, n // C * (P + LBL)
    d.rounded_rectangle((x + 6, y + 6, x + P - 6, y + P - 6), 10, fill=(243, 230, 200))
    f = f"src/assets/art/{kind}/{it['id']}.webp"
    if os.path.exists(f):
        a = Image.open(f).convert("RGBA"); a.thumbnail((P - 24, P - 24), Image.LANCZOS)
        sh.paste(a, (x + (P - a.width) // 2, y + (P - a.height) // 2), a)
    else:
        d.text((x + 40, y + 65), "missing", fill=(200, 60, 60))
    d.text((x + 8, y + P), it["name"][:24], fill=(235, 230, 245))
sh.save(out); print(out, len(items))
