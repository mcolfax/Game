"""Pixel-art suit symbols for the tiles: python3 art/tools/suit_art.py [grid ...]
Draws each suit once with Recraft (cut-outs cached in art/market/raw/suit.<id>.cut.png), then snaps it to small pixel
grids so it stays crisp at tile size (~40px). Writes art/suits/<id>.g<grid>.png."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import market_art as M
from PIL import Image

STYLE = ("Pixel art game icon, bold chunky pixels, thick dark outline, simple flat shading with one highlight, a single bold symbol "
         "centred and filling the frame, extremely simple and readable at very small size, plain flat white background, no text, no frame.")
SUITS = {
 "coin": "a perfectly round flat gold coin seen straight on, with an empty square hole cut through its centre showing the white background, thick rim, amber gold",
 "moon": "a thick crescent moon opening to the right with two tiny dots beside it, muted navy indigo blue",
 "knot": "a very simple four-petal clover-shaped knot of one thick vermilion red cord, four big round loops meeting in the centre, no overlaps, flat",
 "omen": "a mystical open eye with short rays around it, bright gold on transparent",
}

def main():
    grids = [int(g) for g in sys.argv[1:]] or [24, 32]
    os.makedirs("art/suits", exist_ok=True)
    for sid, subj in SUITS.items():
        cut = f"{M.RAW}/suit.{sid}.cut.png"
        if os.path.exists(cut):
            img = Image.open(cut).convert("RGBA")
        else:
            img = M.generate(STYLE, {"kind": "suit", "id": sid, "subject": subj}, "recraftv4")
            img.save(cut)
        for g in grids:
            px = M.pixelate(img, grid=g, colors=12, margin=0.04, scale=8)
            px.save(f"art/suits/{sid}.g{g}.png"); print(sid, g, "ok")

if __name__ == "__main__":
    main()
