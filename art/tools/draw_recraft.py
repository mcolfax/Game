"""Draw Praxinoscope manifest entries with Recraft instead of Codex, and file them with `prax.py take`.

Praxinoscope (https://github.com/DozenTwelve/Praxinoscope) builds each prompt from style.md + assets.json and
normally sends it to `codex exec`. This script asks prax for the exact same prompt (`take PROJECT ID`), strips the
Codex-only wrapper, sends it to Recraft, converts the WebP it returns to PNG, and files it with `take PROJECT ID PNG`,
so status / check / sheet / matrix / bake / serve treat it like any other picture.

Usage (from the repo root):
  uv run --with pillow python art/tools/draw_recraft.py art/explore            # every entry not drawn yet
  uv run --with pillow python art/tools/draw_recraft.py art/explore --only a,b --model recraftv4 --par 4

Needs:  PRAX=/path/to/praxinoscope/skill/praxinoscope/scripts/prax.py (or the default below), network access to
external.api.recraft.ai and RECRAFT_API_TOKEN (in the cloud session the proxy injects the real key).

Limits: Recraft's generation endpoint takes no reference pictures, so entries with "refs" are skipped (style
consistency comes from the style paragraph alone). Draw those with Codex, or give them a Recraft custom style.
"""
import argparse, base64, io, json, os, re, subprocess, sys, tempfile, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

PRAX = os.environ.get("PRAX", "/home/user/dozentwelve/praxinoscope/skill/praxinoscope/scripts/prax.py")
API = "https://external.api.recraft.ai/v1/images/generations"
# Recraft V3 takes fixed pixel sizes; V4 takes the aspect ratio itself ("3:4")
V3_SIZES = {"1:1": "1024x1024", "3:4": "1024x1365", "4:3": "1365x1024", "2:3": "1024x1536", "3:2": "1536x1024",
            "9:16": "1024x1820", "16:9": "1820x1024", "4:5": "1024x1280", "5:4": "1280x1024"}
GEN = re.compile(r"^Use your built-in image generation tool.*?current directory\.\s*")
TAIL = re.compile(r"\s*Reply with the saved file path and nothing else\.\s*$")


def prax(*args):
    return subprocess.run([sys.executable, PRAX, *args], capture_output=True, text=True)


def kind_ar(proj):
    """{kind: ar} from the spec lines in style.md."""
    out, kind = {}, None
    for line in open(os.path.join(proj, "style.md")):
        m = re.match(r"## kind:\s*(\S+)", line)
        if m:
            kind = m.group(1)
        elif kind and line.startswith("spec:"):
            out[kind] = json.loads(line[5:]).get("ar", "1:1")
    return out


def draw(proj, a, model, ars):
    aid = a["id"]
    if a.get("refs"):
        return aid, "SKIP", "has refs (Recraft takes none here)"
    p = prax("take", proj, aid)
    if p.returncode:
        return aid, "FAIL", p.stderr.strip()[-200:]
    text = TAIL.sub("", GEN.sub("", "\n".join(l for l in p.stdout.splitlines() if not re.match(r"ref\d+\.png = ", l))))
    body = {"prompt": text, "model": model, "size": (V3_SIZES.get(ars.get(a["kind"], "1:1"), "1024x1024") if model == "recraftv3"
                                          else ars.get(a["kind"], "1:1")),
            "response_format": "b64_json"}
    req = urllib.request.Request(API, json.dumps(body).encode(), {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + os.environ.get("RECRAFT_API_TOKEN", "proxy-injects-this")})
    t = time.time()
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            data = json.load(r)
    except urllib.error.HTTPError as e:
        return aid, "FAIL", f"{e.code} {e.read()[:200]!r}"
    img = Image.open(io.BytesIO(base64.b64decode(data["data"][0]["b64_json"])))
    with tempfile.TemporaryDirectory() as tmp:
        png = os.path.join(tmp, aid + ".png")
        img.save(png)
        p = prax("take", proj, aid, png)
    if p.returncode:
        return aid, "FAIL", p.stderr.strip()[-200:]
    meta = os.path.join(proj, "out", aid + ".json")
    j = json.load(open(meta))
    j.update(by="recraft", model=model, size=body["size"], seconds=round(time.time() - t),
             credits=data.get("credits"), recraft_image_id=data["data"][0].get("image_id"))
    json.dump(j, open(meta, "w"), ensure_ascii=False, indent=1)
    return aid, "ok", f"{img.size[0]}x{img.size[1]} {data.get('credits')} credits {round(time.time() - t)}s"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project")
    ap.add_argument("--only", default="")
    ap.add_argument("--model", default="recraftv4")
    ap.add_argument("--par", type=int, default=3)
    ap.add_argument("--redraw", action="store_true", help="also entries already in out/")
    args = ap.parse_args()
    assets = json.load(open(os.path.join(args.project, "assets.json")))
    only = set(filter(None, args.only.split(",")))
    todo = [a for a in assets if (not only or a["id"] in only) and
            (args.redraw or not os.path.exists(os.path.join(args.project, "out", a["id"] + ".png")))]
    ars = kind_ar(args.project)
    print(f"{len(todo)} to draw with {args.model}")
    with ThreadPoolExecutor(args.par) as ex:
        for aid, state, note in ex.map(lambda a: draw(args.project, a, args.model, ars), todo):
            print(f"{state:5} {aid}  {note}", flush=True)


if __name__ == "__main__":
    main()
