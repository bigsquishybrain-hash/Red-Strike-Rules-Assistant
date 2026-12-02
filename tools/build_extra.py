#!/usr/bin/env python3
"""Build data/extra.js (scenario book + errata sheet text) and their page scans.
Usage: python3 tools/build_extra.py SCENARIO_BOOK.pdf ERRATA.pdf [TERRAIN_CHART.jpg]
Needs poppler-utils (pdftotext, pdftoppm) and Pillow."""
import json, os, re, subprocess, sys, tempfile
from PIL import Image
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
sb, er = sys.argv[1], sys.argv[2]
terrain = sys.argv[3] if len(sys.argv) > 3 else None

def pages(pdf):
    n = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout).group(1))
    return [subprocess.run(["pdftotext", "-f", str(i), "-l", str(i), pdf, "-"], capture_output=True, text=True).stdout for i in range(1, n + 1)]

def paras(txt):
    out, buf = [], ""
    for ln in txt.split("\n"):
        s = re.sub(r"\s+", " ", re.sub(r"[\x00-\x08\x0b-\x1f]", " ", ln)).strip()
        if not s or s == "RED STRIKE - SCENARIO BOOK":
            if buf: out.append(buf); buf = ""
            continue
        if buf and (s[:1] in "•" or (buf.endswith((".", ":", "!", "?")) and len(buf) > 60)): out.append(buf); buf = s
        else: buf = (buf + " " + s).strip() if buf else s
    if buf: out.append(buf)
    return [p for p in out if len(p) > 1]

def title_fix(t):
    # "B2 . BERL IN B LOC K A D E" -> best effort: drop odd spacing in all-caps titles
    t = re.sub(r"\s+", " ", t).strip()
    return t

# ---------- scenario book ----------
P = pages(sb)
SCEN = []
EX = re.compile(r"^\s*(\d{1,2})\.\s+([A-Z][A-Z0-9 ’'()&.-]{3,})$")
BC = re.compile(r"^\s*([BC])\s?(\d)\s?\.\s+(.{3,})$")
cur = None
for pi in range(3, 18):  # pages 4-18: exercise, battle, campaign scenarios
    for ln in P[pi].split("\n"):
        m, k = EX.match(ln), BC.match(ln)
        if m and int(m.group(1)) <= 10 and pi < 8:
            cur = {"id": "S" + m.group(1), "t": m.group(1) + ". " + title_fix(m.group(2)).title(), "k": "Exercise", "p": [pi + 1], "raw": []}; SCEN.append(cur); continue
        if k and pi >= 8 and len(k.group(3)) < 120:
            nm = re.split(r"\s{2,}|U\s?N\s?I\s?T", k.group(3))[0]
            nm = re.sub(r"(?<=\b[A-Z]) (?=[A-Z]\b)", "", nm)
            cur = {"id": k.group(1) + k.group(2), "t": k.group(1) + k.group(2) + ". " + title_fix(nm), "k": "Battle" if k.group(1) == "B" else "Campaign", "p": [pi + 1], "raw": []}; SCEN.append(cur); continue
        if cur is not None:
            if pi + 1 not in cur["p"]: cur["p"].append(pi + 1)
            cur["raw"].append(ln)
# fix spaced-out titles by hand where the PDF letter-spaces them
NAMES = {"B1": "Fulda Gap", "B2": "Berlin Blockade", "B3": "North German Plains", "B4": "Bavarian Option", "B5": "Miami 1989", "B6": "Valkyrie's Embrace",
         "C1": "99 Red Balloons", "C2": "We Didn't Start the Fire", "C3": "Land of Confusion", "C4": "Two Tribes"}
for s in SCEN:
    if s["id"] in NAMES: s["t"] = s["id"] + ". " + NAMES[s["id"]]
    s["x"] = paras("\n".join(s.pop("raw")))
# B1 begins on the "BATTLE SCENARIOS" intro page, which has no B1 heading line
if not any(s["id"] == "B1" for s in SCEN):
    SCEN.append({"id": "B1", "t": "B1. Fulda Gap", "k": "Battle", "p": [9], "x": paras(P[8])})
SCEN.sort(key=lambda s: ({"Exercise": 0, "Battle": 1, "Campaign": 2}[s["k"]], int(re.sub(r"\D", "", s["id"]))))
# rules examples, play-throughs, notes, OOB: one chunk per page
for pi in range(18, 46):
    ps = paras(P[pi])
    if not ps: continue
    head = ps[0][:90]
    kind = "Example" if pi < 34 else "Play-through" if pi < 41 else "Notes"
    SCEN.append({"id": "SB%d" % (pi + 1), "t": "Scenario Book p.%d: %s" % (pi + 1, head), "k": kind, "p": [pi + 1], "x": ps})

# ---------- errata sheet ----------
E = pages(er)
ERR = []
HEAD = re.compile(r"^\s*(?:DELETE RULE\s*)?\[(\d{1,2}(?:\.\d{1,2}){0,4})\]\s*(.*)$")
cur = None
for pi, txt in enumerate(E):
    for ln in txt.split("\n"):
        m = HEAD.match(ln)
        if m:
            cur = {"n": m.group(1), "t": (m.group(2) or "").strip().title()[:80], "p": pi + 1, "raw": [ln.strip()]}; ERR.append(cur); continue
        if cur is not None: cur["raw"].append(ln)
for i, e in enumerate(ERR):
    e["x"] = paras("\n".join(e.pop("raw"))); e["id"] = "E%d" % (i + 1)

data = "window.RS_SCEN=" + json.dumps(SCEN, ensure_ascii=False, separators=(",", ":")) + ";\nwindow.RS_ERR=" + json.dumps(ERR, ensure_ascii=False, separators=(",", ":")) + ";\n"
open(os.path.join(ROOT, "data", "extra.js"), "w").write(data)
print(len(SCEN), "scenario-book chunks,", len(ERR), "errata entries")

# ---------- page scans ----------
tmp = tempfile.mkdtemp()
subprocess.run(["pdftoppm", "-r", "110", "-png", sb, os.path.join(tmp, "sb")], check=True)
subprocess.run(["pdftoppm", "-r", "130", "-png", er, os.path.join(tmp, "err")], check=True)
for f in os.listdir(tmp):
    pre, n = f.split("-")[0], int(f.split("-")[1].split(".")[0])
    Image.open(os.path.join(tmp, f)).convert("RGB").save(os.path.join(ROOT, "pages", "%s-%02d.webp" % (pre, n)), quality=66)
if terrain:
    im = Image.open(terrain).convert("RGB")
    if im.width > 2400: im = im.resize((2400, round(im.height * 2400 / im.width)), Image.LANCZOS)
    im.save(os.path.join(ROOT, "charts", "terrain-sheet-2024.webp"), quality=82)
    print("terrain chart", im.size)
print("scans written")
