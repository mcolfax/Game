"""Moon character options (the creditor): pixel-art discs, same pipeline as the market icons.
python3 art/tools/moon_options.py  -> art/moon/<id>.png (+ raw cut-outs in art/market/raw)"""
import io, json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
import market_art as M
from PIL import Image

STYLE = ("Detailed pixel art game character, crisp hand-placed pixels, dark pixel outline, soft cel shading with a bright highlight, "
         "warm limited palette, a single perfectly round full moon disc that fills the frame, the face drawn on the moon's surface with craters, "
         "centred and fully visible with a small margin, plain flat light cream background, no text, no frame, no stars around it.")
OPTIONS = {
 "sleepy": "a sleepy, content pale-gold full moon with closed crescent eyes, rosy cheeks and a tiny smile, a soft nightcap hanging over one side",
 "banker": "a stern pale-gold full moon creditor wearing a small gold monocle over one eye, raised eyebrow, thin satisfied smile, a tiny coin glinting",
 "coin_eyes": "a sly grinning pale-gold full moon whose eyes are two gold coins with square holes, smug grin showing teeth",
 "rabbit": "a pale silver-gold full moon whose craters form a white rabbit pounding a mortar, the moon has gentle half-closed eyes and a calm mouth",
 "jade_mask": "a regal full moon wearing an ornate jade and gold opera mask over its eyes, serene closed mouth, small red forehead mark",
}

def main():
    os.makedirs("art/moon", exist_ok=True)
    only = sys.argv[1].split(",") if len(sys.argv) > 1 else list(OPTIONS)
    for oid in only:
        it = {"kind": "moon", "id": oid, "subject": OPTIONS[oid]}
        try:
            img = M.generate(STYLE, it, "recraftv4")
        except Exception as e:
            print(oid, "FAIL", str(getattr(e, "read", lambda: e)())[:200]); continue
        px = M.pixelate(img, grid=96, margin=0.04, scale=4)
        px = px.crop(px.getbbox())
        px.save(f"art/moon/{oid}.png", optimize=True)
        print(oid, "ok", px.size)
    json.dump({"style": STYLE, "options": OPTIONS}, open("art/moon/prompts.json", "w"), indent=1)

if __name__ == "__main__":
    main()
