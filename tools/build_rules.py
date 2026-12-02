# Build data/rules.js from the Red Strike living rulebook PDF.
# usage: python3 tools/build_rules.py RULES.pdf
# Text is pulled column by column (pdftotext -x/-W) so the two-column layout reads in order.
import sys, re, json, subprocess, os
pdf = sys.argv[1]
TOP = {1:"Introduction",2:"General Concepts",3:"Sequence of Play Outline",4:"Setup Instructions",5:"The Game Turn",6:"Strategic Stage",
 7:"Administrative Stage",8:"Supply",9:"Action Stages",10:"Stacking",11:"Movement",12:"Reinforcements",13:"Detection",14:"Combat",15:"Ground War",
 16:"Air War",17:"Naval War",18:"NBC Warfare",19:"End Stage",20:"Victory Conditions",21:"Strategic Map",22:"Inter-Map Actions",23:"Neutral Countries",
 24:"Detection (Advanced)",25:"Norway - FEBA",26:"Air War (Advanced)",27:"Naval War (Advanced)",28:"Special Forces",29:"Supply of WP Ground Units",30:"Optional Rules",31:"Scenarios"}
def col(p, x):
    return subprocess.run(["pdftotext","-f",str(p),"-l",str(p),"-x",str(x),"-y","0","-W","298","-H","842",pdf,"-"],capture_output=True,text=True).stdout
npages = int(re.search(r"Pages:\s+(\d+)", subprocess.run(["pdfinfo",pdf],capture_output=True,text=True).stdout).group(1))
HEAD = re.compile(r"^(\d{1,2}(?:\.\d{1,2}){1,4})\.\s+(\S.{0,90})$")
TOPH = re.compile(r"^(\d{1,2})\s?\.\s+([A-Z][A-Z \-&/]+)$")
JUNK = re.compile(r"^(RED STRIKE|RULEBOOK|\d{1,2})$")
secs, cur, seen = [], None, set()
def start(n, t, p):
    global cur
    cur = {"n": n, "t": t.strip(), "p": p, "lines": []}; secs.append(cur); seen.add(n)
def ok_next(n):
    # accept a heading only if it moves forward in the rule order
    if n in seen: return False
    if not secs: return True
    a = [int(x) for x in secs[-1]["n"].split(".")]; b = [int(x) for x in n.split(".")]
    return b > a and b[0] - a[0] <= 1
for p in range(4, npages + 1):
    for x in (0, 298):
        for ln in col(p, x).splitlines():
            s = ln.strip().replace("­", "")
            if not s or JUNK.match(s): continue
            m = HEAD.match(s); mt = TOPH.match(s)
            if m and ok_next(m.group(1)) and not m.group(2).endswith((",", ";")): start(m.group(1), m.group(2), p); continue
            if mt and ok_next(mt.group(1)) and int(mt.group(1)) in TOP: start(mt.group(1), TOP[int(mt.group(1))], p); continue
            if cur is not None: cur["lines"].append(s)
out = []
for s in secs:
    paras, buf = [], ""
    for ln in s["lines"]:
        if buf.endswith("-") and not buf.endswith(" -"): buf = buf[:-1] + ln
        elif buf and (ln[:1] in "•" or buf.endswith((".", ":", "!", "?")) and ln[:1].isupper() and len(buf) > 40): paras.append(buf); buf = ln
        else: buf = (buf + " " + ln).strip()
    if buf: paras.append(buf)
    out.append({"n": s["n"], "t": s["t"], "p": s["p"], "x": paras})
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
open(os.path.join(ROOT, "data", "rules.js"), "w").write("window.RS_RULES=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
print(len(out), "sections;", sum(len(" ".join(o["x"])) for o in out) // 1024, "KB text")
