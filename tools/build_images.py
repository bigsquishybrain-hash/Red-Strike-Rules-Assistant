#!/usr/bin/env python3
"""Cut the player aid charts and render page scans.
Usage: python3 tools/build_images.py PLAYER_AID.pdf RULES.pdf
Needs poppler-utils (pdftoppm) and Pillow. Crop boxes in tools/charts.json are at 100 dpi."""
import json, os, subprocess, sys, tempfile
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, "..", "app")
aid, rules = sys.argv[1], sys.argv[2]
tmp = tempfile.mkdtemp()
subprocess.run(["pdftoppm", "-r", "200", "-png", aid, os.path.join(tmp, "aid")], check=True)
subprocess.run(["pdftoppm", "-r", "130", "-png", rules, os.path.join(tmp, "rules")], check=True)
def page(prefix, n):
    for f in os.listdir(tmp):
        if f.startswith(prefix + "-") and int(f.split("-")[1].split(".")[0]) == n: return os.path.join(tmp, f)
os.makedirs(os.path.join(APP, "charts"), exist_ok=True); os.makedirs(os.path.join(APP, "pages"), exist_ok=True)
charts, out = json.load(open(os.path.join(HERE, "charts.json"))), []
for c in charts:
    im = Image.open(page("aid", c["p"])).convert("RGB").crop(tuple(v * 2 for v in c["b"]))
    im.save(os.path.join(APP, "charts", c["id"] + ".webp"), quality=82)
    out.append({"id": c["id"], "t": c["t"], "p": c["p"], "r": c["r"], "w": im.width, "h": im.height})
open(os.path.join(APP, "data", "charts.js"), "w").write("window.RS_CHARTS=" + json.dumps(out, separators=(",", ":")) + ";\n")
for f in os.listdir(tmp):
    pre, n = f.split("-")[0], int(f.split("-")[1].split(".")[0])
    im = Image.open(os.path.join(tmp, f)).convert("RGB")
    if pre == "aid": im = im.resize((1240, round(im.height * 1240 / im.width)), Image.LANCZOS)
    im.save(os.path.join(APP, "pages", "%s-%02d.webp" % (pre, n)), quality=72 if pre == "aid" else 70)
print(len(out), "charts and page scans written")
