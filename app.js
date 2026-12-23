/* Red Strike Rules Assistant. Plain JS, no build step. Data: data/rules.js (RS_RULES), data/charts.js (RS_CHARTS), data/sop.js (RS_SOP). */
(function(){
"use strict";
var VERSION = "2.3.1";
var D = document, R = window.RS_RULES || [], CH = window.RS_CHARTS || [], SOP = window.RS_SOP || [];
var BYN = {}; R.forEach(function(s, i){ s.i = i; BYN[s.n] = s; });
var SC = window.RS_SCEN || [], ER = window.RS_ERR || [];
CH.push({id: "terrain-sheet-2024", t: "Terrain Chart (21 Feb 2024 sheet)", p: 0, r: ["11.1", "15.5.3.2"], w: 1934, h: 2898});
var CHB = {}; CH.forEach(function(c){ CHB[c.id] = c; });
var SCB = {}; SC.forEach(function(s){ SCB[s.id.toUpperCase()] = s; });
var ERB = {}; ER.forEach(function(e){ (ERB[e.n] = ERB[e.n] || []).push(e); });
function $(id){ return D.getElementById(id); }
function esc(s){ return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]; }); }
var store = {
  get: function(k, d){ try{ var v = localStorage.getItem("rsra:" + k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } },
  set: function(k, v){ try{ localStorage.setItem("rsra:" + k, JSON.stringify(v)); }catch(e){} }
};
function d10(){ var a = new Uint32Array(1); try{ crypto.getRandomValues(a); }catch(e){ a[0] = Math.floor(Math.random() * 4294967296); } return a[0] % 10 + 1; }
function num(v, d){ var n = parseFloat(v); return isFinite(n) ? n : (d || 0); }
function sgn(n){ return n > 0 ? "+" + n : String(n); }
$("ver").textContent = "v" + VERSION;

/* ---------- Standard / Advanced / Optional rules in play ---------- */
var MODE = store.get("mode", {std: true, adv: false}), OPT = store.get("opt", {});
var ADVROOTS = ["8.3.1", "12.5", "13.1", "21", "22", "23", "24", "25", "26", "27", "28", "29"], STDONLY = ["13.2"];
function under(n, roots){ return roots.some(function(r){ return n === r || n.indexOf(r + ".") === 0; }); }
function optKey(n){ var m = /^30\.(\d+)/.exec(n); return m ? "30." + m[1] : null; }
function kindOf(n){ return under(n, ADVROOTS) ? "adv" : under(n, STDONLY) ? "std" : optKey(n) ? "opt" : "core"; }
function inPlay(n){ var k = kindOf(n); if(k === "adv") return !!MODE.adv; if(k === "std") return !!MODE.std; if(k === "opt") return !!OPT[optKey(n)]; return true; }
function whyNot(n){ var k = kindOf(n); return k === "adv" ? "Advanced Game rule (tick Advanced)" : k === "std" ? "Standard Game only (tick Standard)" : k === "opt" ? "optional rule " + optKey(n) + " is switched off" : ""; }
function tagHtml(n){ var k = kindOf(n); return k === "adv" ? "<span class='tag adv'>Advanced</span>" : k === "std" ? "<span class='tag std'>Standard</span>" : k === "opt" ? "<span class='tag opt'>Optional</span>" : ""; }
function optCount(){ return Object.keys(OPT).filter(function(k){ return OPT[k]; }).length; }
function modeText(){ return (MODE.std && MODE.adv) ? "Standard + Advanced" : MODE.adv ? "Advanced" : MODE.std ? "Standard" : "Core only"; }
var MODEW = [];
function modeChanged(){ store.set("mode", MODE); store.set("opt", OPT); $("mOpt").textContent = optCount() + " special rule" + (optCount() === 1 ? "" : "s"); MODEW.forEach(function(f){ try{ f(); }catch(e){} }); }
$("mStd").checked = !!MODE.std; $("mAdv").checked = !!MODE.adv;
$("mStd").onchange = function(){ MODE.std = this.checked; modeChanged(); };
$("mAdv").onchange = function(){ MODE.adv = this.checked; modeChanged(); };
function drawOpt(){ $("optG").innerHTML = "<div class='oh'>Special rules (section 30). Ticked rules count as in play for search, the rule viewer and Ask.</div>" + R.filter(function(s){ return /^30\.\d+$/.test(s.n); }).map(function(s){ return "<label><input type='checkbox' data-opt='" + s.n + "'" + (OPT[s.n] ? " checked" : "") + "> <span>" + s.n + " " + esc(s.t) + "</span></label>"; }).join(""); }
$("optG").addEventListener("change", function(e){ var k = e.target.dataset.opt; if(k){ OPT[k] = e.target.checked; modeChanged(); } });
D.addEventListener("click", function(e){ if(!e.target.closest("#optDD")) $("optDD").open = false; });
$("optDD").addEventListener("toggle", function(){ if(this.open){ var p = $("optG"); p.classList.remove("r"); if(this.getBoundingClientRect().left + Math.min(340, innerWidth * .86) > innerWidth - 8) p.classList.add("r"); } });
function pickScen(id){ store.set("scen", id); $("scSel").value = id; $("scGo").hidden = !id; $("scGo").dataset.id = id; }
$("scSel").onchange = function(){ pickScen(this.value); };
$("scGo").onclick = function(e){ e.preventDefault(); show("scen"); openScen(this.dataset.id); };
drawOpt(); $("mOpt").textContent = optCount() + " special rule" + (optCount() === 1 ? "" : "s"); (function(){ var sid = store.get("scen", ""); if(sid && $("scSel").querySelector("option[value='" + sid + "']")) pickScen(sid); })();

/* ---------- rule refs ---------- */
function refA(n, label){ var ok = !!BYN[n]; return "<a class='ref" + (ok ? "" : " dead") + "' data-r='" + esc(n) + "'>" + esc(label || n) + "</a>"; }
function chartA(id, label){ var c = CHB[id]; if(!c) return ""; return "<a class='cref' data-c='" + esc(id) + "'>&#9638; " + esc(label || c.t) + "</a>"; }
function refs(list){ return (list || []).map(function(n){ return refA(n); }).join(" "); }
function linkText(t){
  var h = esc(t);
  h = h.replace(/\[(\d{1,2}(?:\.\d{1,2}){0,4})\.?\s?\}?\]?/g, function(m, n){ n = n.replace(/\.$/, ""); return BYN[n] ? refA(n) : m; });
  h = h.replace(/\[(TEC|CFET)\]/g, function(m, k){ return chartA(k === "TEC" ? "terrain-effects" : "cfet", k); });
  return h;
}
D.addEventListener("click", function(e){
  var a = e.target.closest("a.ref"); if(a && a.dataset.r){ e.preventDefault(); openRule(a.dataset.r); return; }
  var c = e.target.closest("a.cref,[data-c]"); if(c && c.dataset.c){ e.preventDefault(); openChart(c.dataset.c); return; }
  var pg = e.target.closest("[data-page]"); if(pg){ e.preventDefault(); openPage(pg.dataset.page); return; }
});

/* ---------- tabs ---------- */
var TABS = {}, built = {};
function show(tab){
  if(!$("p-" + tab)) tab = "turn";
  Array.prototype.forEach.call(D.querySelectorAll("#tabs button"), function(b){ b.setAttribute("aria-selected", b.dataset.tab === tab ? "true" : "false"); });
  Array.prototype.forEach.call(D.querySelectorAll(".panel"), function(p){ p.hidden = p.id !== "p-" + tab; });
  if(!built[tab] && TABS[tab]){ built[tab] = 1; TABS[tab]($("p-" + tab)); }
  store.set("tab", tab); window.scrollTo(0, 0);
}
$("tabs").addEventListener("click", function(e){ var b = e.target.closest("button"); if(b) show(b.dataset.tab); });

/* ---------- header die + dice log ---------- */
var LOG = [];
function logRoll(what, val){ LOG.unshift({t: new Date().toLocaleTimeString([], {hour: "2-digit", minute: "2-digit", second: "2-digit"}), w: what, v: val}); LOG = LOG.slice(0, 60); var l = $("diceLog"); if(l) l.innerHTML = logHtml(); }
function logHtml(){ return LOG.length ? LOG.map(function(x){ return "<div><span class='muted'>" + x.t + "</span> &nbsp;" + esc(x.w) + ": <b>" + esc(x.v) + "</b></div>"; }).join("") : "<span class='muted'>No rolls yet.</span>"; }
function spin(el, v){ el.textContent = v; el.classList.remove("roll"); void el.offsetWidth; el.classList.add("roll"); }
$("hdrDie").addEventListener("click", function(){ var v = d10(); spin($("hdrDieVal"), v); logRoll("1d10", v); });

/* ---------- drawer: rule text ---------- */
var HIST = [];
function kids(n){ var out = [], s = BYN[n]; if(!s) return out; for(var i = s.i + 1; i < R.length; i++){ var k = R[i]; if(k.n.indexOf(n + ".") !== 0) break; out.push(k); } return out; }
function paraHtml(p){ var cls = /^(Example|EXAMPLE|Designer'?s note|Note:|NOTE)/.test(p) ? " class='ex'" : ""; return "<p" + cls + ">" + linkText(p) + "</p>"; }
function sectionHtml(s, deep){
  var h = "<div class='rt'>" + s.x.map(paraHtml).join("");
  var ks = kids(s.n);
  if(ks.length){
    if(deep) ks.forEach(function(k){ h += "<div class='sub'><h4>" + refA(k.n) + " " + esc(k.t) + "</h4>" + k.x.map(paraHtml).join("") + "</div>"; });
    else h += "<h4>Sections</h4><ul>" + ks.filter(function(k){ return k.n.split(".").length === s.n.split(".").length + 1; }).map(function(k){ return "<li>" + refA(k.n) + " " + esc(k.t) + "</li>"; }).join("") + "</ul>";
  }
  return h + "</div>";
}
function openRule(n, noHist){
  var s = BYN[n]; if(!s) return;
  var cur = $("drawer").dataset.n; if(!noHist && cur && cur !== n && !$("drawer").hidden) HIST.push(cur);
  $("drawer").dataset.n = n; $("drTitle").textContent = s.n + " " + s.t;
  var parent = s.n.indexOf(".") > 0 ? s.n.replace(/\.\d+$/, "") : null, deep = kids(n).length <= 14;
  var charts = CH.filter(function(c){ return c.r.some(function(r){ return r === n || n.indexOf(r + ".") === 0; }); });
  $("drBody").innerHTML = "<div class='row small' style='margin-bottom:6px'>" + (parent ? "Up: " + refA(parent, parent + " " + (BYN[parent] ? BYN[parent].t : "")) : "") +
    " <a class='cref' data-page='rules-" + s.p + "'>Rulebook page " + s.p + "</a>" + charts.map(function(c){ return chartA(c.id); }).join("") + tagHtml(n) + "</div>" +
    (inPlay(n) ? "" : "<div class='banner'>Not in play: " + esc(whyNot(n)) + ".</div>") +
    (ERB[n] || []).map(function(e){ return "<div class='errbox'><b>March 2024 errata</b> <span class='small muted'>(already folded into these June 2024 living rules) <a class='cref' data-page='err-" + e.p + "'>sheet p." + e.p + "</a></span>" + e.x.map(function(p){ return "<div>" + linkText(p) + "</div>"; }).join("") + "</div>"; }).join("") + sectionHtml(s, deep);
  $("drBack").hidden = !HIST.length; $("drawer").hidden = false; $("drBody").scrollTop = 0;
}
$("drClose").addEventListener("click", function(){ $("drawer").hidden = true; HIST = []; });
$("drBack").addEventListener("click", function(){ var n = HIST.pop(); if(n) openRule(n, true); });

/* ---------- image viewer (charts and page scans), with pan and pinch zoom ---------- */
var V = {s: 1, list: null, idx: 0, fit: true, nat: null, built: null};
/* images are laid out at their zoomed size inside a scrolling box, so they scroll vertically (wheel, scrollbar, touch).
   Page scans are one continuous column, like a PDF reader. */
var PGMAX = {rules: 60, aid: 12, sb: 48, err: 5}, PGNAME = {rules: "Rulebook page ", aid: "Player aid page ", sb: "Scenario book page ", err: "Errata sheet page "};
var PGSZ = {rules: [1075, 1521], aid: [1240, 1753], sb: [910, 1287], err: [1105, 1430]};
function pad2(n){ return n < 10 ? "0" + n : "" + n; }
function vImgs(){ return V.list ? Array.prototype.slice.call($("vPages").children) : [$("vImg")]; }
function vNat(){ if(V.list) return PGSZ[V.list]; var im = $("vImg"); return im.naturalWidth ? [im.naturalWidth, im.naturalHeight] : null; }
function vApply(){ var n = vNat(); if(!n) return; var w = Math.round(n[0] * V.s);
  vImgs().forEach(function(im){ im.style.width = w + "px"; if(V.list) im.style.height = Math.round(w * PGSZ[V.list][1] / PGSZ[V.list][0]) + "px"; else im.style.height = "auto"; }); }
function vFitZ(){ var b = $("vBody"), n = vNat(); return Math.min(V.list ? 2 : 1.25, (b.clientWidth - (V.list ? 12 : 4)) / n[0]); }
function vFit(){ if(!vNat()) return; var b = $("vBody"), top = V.list ? curPageFrac() : null; V.s = vFitZ(); V.fit = true; vApply(); if(top) b.scrollTop = pageTop(top[0]) + top[1] * pageH(); }
function vZoom(f, cx, cy){ var b = $("vBody"); if(!vNat()) return; V.fit = false;
  var px = cx == null ? b.clientWidth / 2 : cx, py = cy == null ? b.clientHeight / 2 : cy;
  var ux = (b.scrollLeft + px) / V.s, uy = (b.scrollTop + py) / V.s, ns = Math.max(.1, Math.min(8, V.s * f));
  V.s = ns; vApply(); b.scrollLeft = ux * ns - px; b.scrollTop = uy * ns - py; }
function vPlace(){ var w = $("viewer"); if(w.dataset.placed) return; var ww = Math.min(860, innerWidth - 16), hh = Math.min(Math.round(innerHeight * .74), innerHeight - 16);
  w.style.width = ww + "px"; w.style.height = hh + "px"; w.style.left = Math.max(8, (innerWidth - ww) / 2) + "px"; w.style.top = Math.max(8, (innerHeight - hh) / 4) + "px"; w.dataset.placed = 1; }
function vMode(pages){ $("vImg").hidden = pages; $("vPages").hidden = !pages; $("vBody").classList.toggle("pages", pages); $("vPrev").hidden = $("vNext").hidden = !pages; }
function vOpen(src, title, foot){ vPlace(); V.fit = true; V.list = null; vMode(false); var im = $("vImg"); im.onload = function(){ vFit(); $("vBody").scrollTop = 0; $("vBody").scrollLeft = 0; }; im.src = src; $("vTitle").textContent = title; $("vFoot").innerHTML = foot || ""; $("viewer").hidden = false; if(im.complete && im.naturalWidth) vFit(); }
function openChart(id){ var c = CHB[id]; if(!c) return;
  vOpen("charts/" + id + ".webp", c.t, (c.r.length ? "Rules: " + refs(c.r) : "") + (c.p ? " <a class='cref' data-page='aid-" + c.p + "'>Whole player aid page " + c.p + "</a>" : " <span class='muted'>Separate terrain chart sheet, 21 Feb 2024</span>")); }
function pageH(){ return Math.round(PGSZ[V.list][0] * V.s * PGSZ[V.list][1] / PGSZ[V.list][0]) + 8; }
function pageTop(i){ var k = $("vPages").children[i - 1]; return k ? k.offsetTop : 0; }
function curPageFrac(){ var b = $("vBody"), h = pageH(), t = b.scrollTop + 1, i = Math.min(PGMAX[V.list], Math.floor(t / h) + 1); return [i, (t - pageTop(i)) / h]; }
function pageTitle(){ $("vTitle").textContent = PGNAME[V.list] + V.idx + " of " + PGMAX[V.list]; }
function openPage(key){ var m = /^(rules|aid|sb|err)-(\d+)$/.exec(key); if(!m) return;
  vPlace(); var list = m[1], max = PGMAX[list], pg = Math.max(1, Math.min(max, +m[2]));
  if(V.built !== list){ var h = ""; for(var i = 1; i <= max; i++) h += "<img loading='lazy' decoding='async' alt='" + PGNAME[list] + i + "' data-pg='" + i + "' src='pages/" + list + "-" + pad2(i) + ".webp'>"; $("vPages").innerHTML = h; V.built = list; }
  V.list = list; V.idx = pg; vMode(true); $("vFoot").innerHTML = "<span class='muted'>Scroll for the next page. Ctrl+wheel or pinch to zoom.</span>"; $("viewer").hidden = false;
  V.s = vFitZ(); V.fit = true; vApply(); pageTitle(); $("vBody").scrollLeft = 0; $("vBody").scrollTop = pageTop(pg); }
function gotoPage(d){ if(!V.list) return; V.idx = Math.max(1, Math.min(PGMAX[V.list], curPageFrac()[0] + d)); $("vBody").scrollTop = pageTop(V.idx); pageTitle(); }
$("vPrev").onclick = function(){ gotoPage(-1); }; $("vNext").onclick = function(){ gotoPage(1); };
$("vBody").addEventListener("scroll", function(){ if(!V.list) return; var i = curPageFrac()[0]; if(i !== V.idx){ V.idx = i; pageTitle(); } }, {passive: true});
$("vClose").onclick = function(){ $("viewer").hidden = true; $("vImg").removeAttribute("src"); };
$("vFit").onclick = vFit; $("vIn").onclick = function(){ vZoom(1.4); }; $("vOut").onclick = function(){ vZoom(1 / 1.4); };
$("vFoot").addEventListener("click", function(e){ if(e.target.closest("a.ref")) $("viewer").hidden = true; });
(function(){
  var b = $("vBody"), pts = {}, pan = null, pinch = null;
  b.addEventListener("wheel", function(e){ if(!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); var r = b.getBoundingClientRect(); vZoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, {passive: false});
  b.addEventListener("pointerdown", function(e){ pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(p.length === 2){ pinch = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY); pan = null; return; }
    if(e.pointerType === "mouse"){ pan = {x: e.clientX, y: e.clientY, l: b.scrollLeft, t: b.scrollTop}; try{ b.setPointerCapture(e.pointerId); }catch(er){} b.style.cursor = "grabbing"; } });
  b.addEventListener("pointermove", function(e){ if(pts[e.pointerId]) pts[e.pointerId] = e; var p = Object.keys(pts).map(function(k){ return pts[k]; });
    if(pinch && p.length === 2){ var d = Math.hypot(p[0].clientX - p[1].clientX, p[0].clientY - p[1].clientY), r = b.getBoundingClientRect(); if(d > 0){ vZoom(d / pinch, (p[0].clientX + p[1].clientX) / 2 - r.left, (p[0].clientY + p[1].clientY) / 2 - r.top); pinch = d; } return; }
    if(pan){ b.scrollLeft = pan.l - (e.clientX - pan.x); b.scrollTop = pan.t - (e.clientY - pan.y); } });
  function up(e){ delete pts[e.pointerId]; if(Object.keys(pts).length < 2) pinch = null; pan = null; b.style.cursor = ""; }
  b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
  b.addEventListener("dblclick", function(e){ var r = b.getBoundingClientRect(); vZoom(2, e.clientX - r.left, e.clientY - r.top); });
  window.addEventListener("resize", function(){ if(!$("viewer").hidden && V.fit) vFit(); });
  if(window.ResizeObserver) new ResizeObserver(function(){ if(!$("viewer").hidden && V.fit) vFit(); }).observe(b);
  /* floating window: drag by the title bar, resize from the corner grip (CSS resize also works on desktop) */
  var w = $("viewer"), hd = w.querySelector(".vh"), dr = null, rs = null;
  hd.addEventListener("pointerdown", function(e){ if(e.target.closest("button,a")) return; dr = {x: e.clientX, y: e.clientY, l: w.offsetLeft, t: w.offsetTop}; try{ hd.setPointerCapture(e.pointerId); }catch(er){} });
  hd.addEventListener("pointermove", function(e){ if(!dr) return; w.style.left = Math.min(innerWidth - 80, Math.max(80 - w.offsetWidth, dr.l + e.clientX - dr.x)) + "px"; w.style.top = Math.min(innerHeight - 40, Math.max(0, dr.t + e.clientY - dr.y)) + "px"; });
  hd.addEventListener("pointerup", function(){ dr = null; }); hd.addEventListener("pointercancel", function(){ dr = null; });
  var g = $("vGrip");
  g.addEventListener("pointerdown", function(e){ e.stopPropagation(); rs = {x: e.clientX, y: e.clientY, w: w.offsetWidth, h: w.offsetHeight}; try{ g.setPointerCapture(e.pointerId); }catch(er){} });
  g.addEventListener("pointermove", function(e){ if(!rs) return; w.style.width = Math.max(240, rs.w + e.clientX - rs.x) + "px"; w.style.height = Math.max(170, rs.h + e.clientY - rs.y) + "px"; });
  g.addEventListener("pointerup", function(){ rs = null; }); g.addEventListener("pointercancel", function(){ rs = null; });
  D.addEventListener("keydown", function(e){ if(e.key === "Escape"){ if(!$("viewer").hidden) $("vClose").click(); else if(!$("drawer").hidden) $("drClose").click(); } });
})();

/* =================== TURN TRACKER =================== */
TABS.turn = function(el){
  var st = store.get("turn", {gt: 1, init: "WP", stage: 0, done: {}, opt: false});
  function save(){ store.set("turn", st); }
  function side(who){ if(who === "init") return st.init; if(who === "react") return st.init === "WP" ? "NATO" : "WP"; return null; }
  function render(){
    var S = SOP[st.stage], done = st.done[S.id] || [];
    var h = "<div class='card'><div class='turnbar'><span class='big'>Game Turn " + st.gt + "</span>" +
      "<button class='btn sm' id='gtMinus'>&minus;</button><button class='btn sm' id='gtPlus'>+</button>" +
      "<span class='spacer'></span><span class='small muted'>Initiative</span> <button class='btn sm' id='initBtn'><span class='pill " + st.init.toLowerCase() + "'>" + st.init + "</span> &#8644;</button>" +
      "<label class='chk small'><input type='checkbox' id='optBtn'" + (st.opt ? " checked" : "") + "> Show optional/advanced steps</label></div>" +
      "<div class='rail'>" + SOP.map(function(s, i){ return "<button data-st='" + i + "' class='" + (i === st.stage ? "on" : i < st.stage ? "done" : "") + "'><b>" + s.n + "</b><span>" + esc(s.name.replace(/ Stage$/, "").replace("Action", "AS")) + "</span></button>"; }).join("") + "</div></div>";
    h += "<div class='card'><h2>" + esc(S.name) + (S.sub ? " <span class='muted' style='font-weight:400'>: " + esc(S.sub) + "</span>" : "") + " " + refs(S.r) + "</h2>" +
      (S.c ? "<div>" + S.c.map(function(c){ return chartA(c); }).join("") + "</div>" : "") + "<ul class='steps'>";
    S.steps.forEach(function(x, i){
      if(x.opt && !st.opt) return;
      var who = side(x.who), ck = done.indexOf(i) >= 0;
      h += "<li class='" + (ck ? "chk " : "") + (x.opt ? "opt" : "") + "'><input type='checkbox' data-i='" + i + "'" + (ck ? " checked" : "") + " aria-label='done'><div><div class='st'>" +
        (who ? "<span class='pill " + who.toLowerCase() + " who'>" + who + "</span>" : "") + (x.opt ? "<span class='pill opt who'>optional</span>" : "") + linkText(x.t) + "</div><div class='tools'>" + refs(x.r) +
        (x.c || []).map(function(c){ return chartA(c); }).join("") +
        (x.calc === "combat" ? " <button class='btn sm' data-go='combat'>Ground combat calculator</button>" : "") +
        (x.dice === "half" ? " <button class='btn sm' data-dice='half'>Roll naval moves</button> <span class='small' data-out='half'></span>" : "") +
        (x.dice === "2d10" ? " <button class='btn sm' data-dice='2d10'>Roll 2d10</button> <span class='small' data-out='2d10'></span>" : "") + "</div></div></li>";
    });
    h += "</ul><div class='row' style='margin-top:12px'><button class='btn' id='stPrev'" + (st.stage === 0 && st.gt === 1 ? " disabled" : "") + ">&larr; Back</button><span class='spacer'></span>" +
      "<button class='btn primary' id='stNext'>" + (st.stage === SOP.length - 1 ? "Start Game Turn " + (st.gt + 1) + " &rarr;" : "Next: " + esc(SOP[st.stage + 1].name) + " &rarr;") + "</button></div></div>";
    h += "<div class='card small muted'>Tick steps as you go; the tracker remembers where you are on this device. The full Sequence of Play and Action Stage summaries are on the player aid: " +
      chartA("sequence-of-play") + chartA("strategic-stage") + chartA("administrative-stage") + chartA("action-stage-1") + chartA("action-stage-2") + chartA("action-stage-3") + " <button class='btn sm' id='turnReset'>Reset tracker</button></div>";
    el.innerHTML = h;
  }
  el.addEventListener("click", function(e){
    var t = e.target.closest("button,input"); if(!t) return;
    if(t.dataset.st != null){ st.stage = +t.dataset.st; save(); render(); return; }
    if(t.id === "gtMinus"){ st.gt = Math.max(1, st.gt - 1); save(); render(); return; }
    if(t.id === "gtPlus"){ st.gt++; save(); render(); return; }
    if(t.id === "initBtn"){ st.init = st.init === "WP" ? "NATO" : "WP"; save(); render(); return; }
    if(t.id === "optBtn"){ st.opt = t.checked; save(); render(); return; }
    if(t.id === "stNext"){ if(st.stage < SOP.length - 1) st.stage++; else { st.stage = 0; st.gt++; st.done = {}; } save(); render(); window.scrollTo(0, 0); return; }
    if(t.id === "stPrev"){ if(st.stage > 0) st.stage--; else if(st.gt > 1){ st.gt--; st.stage = SOP.length - 1; } save(); render(); return; }
    if(t.id === "turnReset"){ if(confirmBox("Reset the turn tracker to Game Turn 1?")){ st = {gt: 1, init: st.init, stage: 0, done: {}, opt: st.opt}; save(); render(); } return; }
    if(t.dataset.go){ show(t.dataset.go); return; }
    if(t.dataset.dice === "half"){ var a = d10(), b = d10(); var o = el.querySelector("[data-out='half']"); o.innerHTML = "WP rolled " + a + " &rarr; <b>" + Math.floor(a / 2) + "</b> naval units; NATO rolled " + b + " &rarr; <b>" + Math.floor(b / 2) + "</b>"; logRoll("Naval moves WP / NATO", a + " / " + b); return; }
    if(t.dataset.dice === "2d10"){ var x = d10(), y = d10(); el.querySelector("[data-out='2d10']").innerHTML = x + " + " + y + " = <b>" + (x + y) + "</b>"; logRoll("2d10 nuclear release", x + "+" + y + "=" + (x + y)); return; }
    if(t.dataset.i != null && t.type === "checkbox"){ var S = SOP[st.stage], d = st.done[S.id] = st.done[S.id] || [], i = +t.dataset.i, k = d.indexOf(i); if(t.checked && k < 0) d.push(i); if(!t.checked && k >= 0) d.splice(k, 1); save(); t.closest("li").classList.toggle("chk", t.checked); }
  });
  render();
};
function confirmBox(msg){ try{ return window.confirm(msg); }catch(e){ return true; } }

/* =================== GROUND COMBAT =================== */
/* GCRT [15.5.4]: column -> DRM. Columns past 10-1 exist only while shifting, then clamp. */
var GCOL = ["1-4","1-3","1-2","1-1.5","1-1","1.5-1","2-1","3-1","4-1","5-1","6-1","7-1","8-1","9-1","10-1"];
var GDRM = [-6,-5,-4,-3,-2,-1,0,2,3,4,5,6,7,8,9];
/* CRT [15.5]: modified 1d10 1..20 -> [attHits, attR, att+>=5RE, att+>=9RE, defHits, defR, def+>=5RE] */
var CRT = [null,[2,1,1,1,0,0,0],[2,1,1,1,0,0,0],[2,1,0,1,0,0,0],[2,0,0,1,1,0,0],[1,0,0,0,1,0,0],[1,0,1,1,1,0,1],[1,0,1,0,1,0,1],[1,0,1,1,2,0,0],[1,0,1,0,2,0,1],[1,0,0,0,2,0,1],
  [1,0,0,0,2,1,0],[1,0,0,0,3,0,0],[1,0,0,1,3,0,0],[0,0,0,0,3,0,1],[0,0,0,1,4,0,0],[0,0,0,0,4,0,0],[0,0,0,0,4,1,0],[0,0,0,0,4,1,0],[0,0,0,0,5,1,0],[0,0,0,0,5,1,0]];
/* TEC [11.1/15.5.3.2]: aA/aO = attacker armor/other CS mult, dA/dO = defender armor/other CS mult, mtn = mountain units x2, sh = column shifts (negative = left). */
var TER = [
  {k:"clear", t:"Clear / Town / Road", aA:1, aO:1, dA:1, dO:1, sh:0},
  {k:"city", t:"City (full or partial hex)", aA:.5, aO:1, dA:1, dO:2, sh:-1},
  {k:"woods", t:"Woods", aA:1, aO:1, dA:1, dO:2, sh:-1},
  {k:"rough", t:"Rough", aA:1, aO:1, dA:1, dO:2, sh:-1},
  {k:"swamp", t:"Swamp", aA:1, aO:1, dA:1, dO:1.5, sh:-1},
  {k:"wrough", t:"Wooded Rough", aA:1, aO:1, dA:1, dO:2, sh:-1},
  {k:"mtn", t:"Mountain", aA:1, aO:1, dA:1, dO:2, mtn:1, sh:-1},
  {k:"wmtn", t:"Wooded Mountain", aA:1, aO:1, dA:1, dO:2, mtn:1, sh:-1},
  {k:"alpine", t:"Alpine Mountains", aA:.5, aO:1, dA:1, dO:1, mtn:1, sh:-2},
  {k:"igb", t:"IGB, attacking West to East", aA:1, aO:1, dA:1, dO:2, sh:0},
  {k:"rivs", t:"Small river hexside (all attacks across)", aA:1, aO:1, dA:1.5, dO:1.5, sh:0},
  {k:"rivm", t:"Canal / Major river hexside (all attacks across)", aA:1, aO:1, dA:2, dO:2, sh:0, pont:1.5},
  {k:"lake", t:"Lake, not full hex (all attacks across)", aA:1, aO:1, dA:2, dO:2, sh:0, pont:1.5}
];
var TERB = {}; TER.forEach(function(t){ TERB[t.k] = t; });
TABS.combat = function(el){
  var st = store.get("combat", null) || {att: [{a: 10, o: 0, f: "HA", oos: false, mtn: false}], def: {a: 0, o: 6, f: "HD", oos: false, mtn: false},
    ter: "clear", pont: false, attArt: true, defArt: false, attCAS: false, defCAS: false, attBH: false, defBH: false, chem: 0, xsh: 0, xdrm: 0, attRE: 3, defRE: 2, roll: null};
  function save(){ store.set("combat", st); }
  function fsel(v, opts){ return opts.map(function(o){ return "<option value='" + o[0] + "'" + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>"; }).join(""); }
  var AF = [["AC","Advance to Contact (x1)"],["HA","Hasty Assault (x2, 2 SP/unit)"],["DA","Deliberate Assault (x3, 4 SP/unit)"]];
  var DF = [["AC","Advance to Contact"],["HD","Hasty Defense (1 left, 2 SP/unit)"],["DD","Deliberate Defense (2 left, 4 SP/unit)"]];
  function form(){
    var h = "<div class='grid'><div class='card'><div class='side-h'><h3>Attacker</h3><span class='spacer'></span><button class='btn sm' id='addStack'>+ stack</button></div>";
    st.att.forEach(function(s, i){
      h += "<div class='stack'><div class='line'><b class='small'>Stack " + (i + 1) + "</b><span class='spacer'></span>" + (st.att.length > 1 ? "<button class='btn sm' data-rm='" + i + "'>Remove</button>" : "") + "</div><div class='line'>" +
        "<label class='f'>Armor CS<input type='number' min='0' step='0.5' data-a='" + i + "' data-k='a' value='" + s.a + "'></label>" +
        "<label class='f'>Other CS<input type='number' min='0' step='0.5' data-a='" + i + "' data-k='o' value='" + s.o + "'></label>" +
        "<label class='f'>Combat formation<select data-a='" + i + "' data-k='f'>" + fsel(s.f, AF) + "</select></label></div><div class='line'>" +
        "<label class='chk'><input type='checkbox' data-a='" + i + "' data-k='oos'" + (s.oos ? " checked" : "") + "> Out of supply</label>" +
        "<label class='chk'><input type='checkbox' data-a='" + i + "' data-k='mtn'" + (s.mtn ? " checked" : "") + "> Other CS is mountain units</label><span class='out' data-sout='" + i + "'></span></div></div>";
    });
    h += "<div class='line row'><label class='f'>Total REs attacking<input type='number' min='0' step='0.5' id='attRE' value='" + st.attRE + "'></label>" +
      "<label class='chk'><input type='checkbox' id='attArt'" + (st.attArt ? " checked" : "") + "> Artillery support " + refA("15.5.3.3") + "</label>" +
      "<label class='chk'><input type='checkbox' id='attCAS'" + (st.attCAS ? " checked" : "") + "> Successful CAS on defender (+3 DRM)</label>" +
      "<label class='chk'><input type='checkbox' id='attBH'" + (st.attBH ? " checked" : "") + "> Battle-hardened unit</label></div></div>";
    var d = st.def;
    h += "<div class='card'><div class='side-h'><h3>Defender</h3></div><div class='stack'><div class='line'>" +
      "<label class='f'>Armor CS<input type='number' min='0' step='0.5' data-d='a' value='" + d.a + "'></label>" +
      "<label class='f'>Other CS<input type='number' min='0' step='0.5' data-d='o' value='" + d.o + "'></label>" +
      "<label class='f'>Combat formation<select data-d='f'>" + fsel(d.f, DF) + "</select></label></div><div class='line'>" +
      "<label class='chk'><input type='checkbox' data-d='oos'" + (d.oos ? " checked" : "") + "> Out of supply</label>" +
      "<label class='chk'><input type='checkbox' data-d='mtn'" + (d.mtn ? " checked" : "") + "> Other CS is mountain units</label></div></div>" +
      "<div class='line row'><label class='f'>Total REs defending<input type='number' min='0' step='0.5' id='defRE' value='" + st.defRE + "'></label>" +
      "<label class='chk'><input type='checkbox' id='defArt'" + (st.defArt ? " checked" : "") + "> Artillery support</label>" +
      "<label class='chk'><input type='checkbox' id='defCAS'" + (st.defCAS ? " checked" : "") + "> Successful CAS on an attacker hex (1 left)</label>" +
      "<label class='chk'><input type='checkbox' id='defBH'" + (st.defBH ? " checked" : "") + "> Battle-hardened unit</label></div>" +
      "<h3>Terrain " + chartA("terrain-effects", "TEC") + "</h3><div class='row'><select id='ter'>" + TER.map(function(t){ return "<option value='" + t.k + "'" + (t.k === st.ter ? " selected" : "") + ">" + esc(t.t) + "</option>"; }).join("") + "</select>" +
      "<label class='chk'><input type='checkbox' id='pont'" + (st.pont ? " checked" : "") + "> Attacker has pontoon/amphibious unit</label></div>" +
      "<p class='small muted'>Hex terrain or hexside: the defender picks one, not both " + refA("15.5.3.2") + ".</p>" +
      "<h3>Other modifiers</h3><div class='row'><label class='f'>Chemical shift (+ right)<input type='number' step='1' id='chem' value='" + st.chem + "'></label>" +
      "<label class='f'>Other column shifts<input type='number' step='1' id='xsh' value='" + st.xsh + "'></label>" +
      "<label class='f'>Other DRM<input type='number' step='1' id='xdrm' value='" + st.xdrm + "'></label>" + chartA("chemical-warfare") + "</div></div></div>";
    h += "<div class='card'><div class='row'><button class='btn primary' id='rollC'>Roll 1d10 and resolve</button><label class='f'>or enter the die<input type='number' min='1' max='10' id='manual' value='" + (st.roll || "") + "'></label>" +
      "<span class='spacer'></span>" + chartA("ground-combat-steps") + chartA("gcrt") + chartA("crt") + chartA("cfet") + chartA("combat-modifiers") + "</div><div id='cOut'></div></div>";
    el.innerHTML = h; calc();
  }
  function calc(){
    var T = TERB[st.ter] || TER[0], why = [], aTot = 0;
    var tdA = T.dA, tdO = T.dO; if(st.pont && T.pont){ tdA = Math.min(tdA, T.pont); tdO = Math.min(tdO, T.pont); }
    st.att.forEach(function(s, i){
      var f = s.oos ? "AC" : s.f, fm = f === "DA" ? 3 : f === "HA" ? 2 : 1, cs = num(s.a) * T.aA + num(s.o) * (T.mtn && s.mtn ? 2 : T.aO);
      cs *= fm; if(s.oos) cs *= .5; aTot += cs; var o = el.querySelector("[data-sout='" + i + "']"); if(o) o.textContent = "= " + (+cs.toFixed(2)) + " CS" + (s.oos && s.f !== "AC" ? " (OOS: AC only)" : "");
    });
    var d = st.def, df = d.oos ? "AC" : d.f, dTot = num(d.a) * tdA + num(d.o) * (T.mtn && d.mtn ? Math.max(2, tdO) : tdO); if(d.oos) dTot *= .5;
    why.push("Attacker CS " + (+aTot.toFixed(2)) + " vs defender CS " + (+dTot.toFixed(2)) + " (after formation, supply and terrain multipliers).");
    if(T.aA !== 1) why.push(T.t + ": attacking armor x" + T.aA + ".");
    if(tdA !== 1 || tdO !== 1) why.push(T.t + ": defender armor x" + tdA + ", other x" + tdO + (st.pont && T.pont ? " (pontoon)" : "") + ".");
    if(T.mtn) why.push("Mountain terrain: mountain units x2.");
    var out = $("cOut"); if(!out) return;
    if(!(aTot > 0) || !(dTot > 0)){ out.innerHTML = "<p class='muted'>Enter combat strengths for both sides.</p>"; return; }
    var q = aTot / dTot, col, lab;
    if(q >= 1){ var r = q < 1.25 ? 1 : q < 1.75 ? 1.5 : Math.round(q); col = r === 1 ? 4 : r === 1.5 ? 5 : 4 + r; lab = r + "-1"; }
    else { var r2 = 1 / q; r2 = r2 < 1.25 ? 1 : r2 < 1.75 ? 1.5 : Math.round(r2); col = r2 === 1 ? 4 : r2 === 1.5 ? 3 : 4 - r2; lab = "1-" + r2; }
    why.push("Initial ratio " + (+q.toFixed(2)) + " : 1, rounded to " + lab + " " + refA("1.8") + ".");
    if(col < 0){ out.innerHTML = "<div class='result fail'><div class='code'>Attack cancelled</div><p>Initial odds below 1-4 (" + lab + "): attacks at less than 1-4 are cancelled.</p></div><ul class='why'>" + why.map(function(w){ return "<li>" + w + "</li>"; }).join("") + "</ul>"; return; }
    var sh = 0;
    if(T.sh){ sh += T.sh; why.push(T.t + ": " + Math.abs(T.sh) + " column" + (Math.abs(T.sh) > 1 ? "s" : "") + " left."); }
    if(df === "HD"){ sh -= 1; why.push("Hasty Defense: 1 left."); } else if(df === "DD"){ sh -= 2; why.push("Deliberate Defense: 2 left."); }
    if(d.oos && d.f !== "AC") why.push("Defender out of supply: no hasty/deliberate formation, CS halved " + refA("15.5.3.1") + ".");
    if(st.defArt && (df === "HD" || df === "DD")){ sh -= 1; why.push("Defender artillery support with " + df + ": 1 left " + refA("15.5.3.3") + "."); }
    else if(st.defArt) why.push("Defender artillery only shifts for units in Hasty or Deliberate Defense.");
    if(st.defCAS){ sh -= 1; why.push("Defender CAS success: 1 left " + refA("15.5.3.4") + "."); }
    if(st.attBH !== st.defBH){ sh += st.attBH ? 1 : -1; why.push("Battle-hardened " + (st.attBH ? "attacker: 1 right" : "defender: 1 left") + " " + refA("15.5.3.5") + "."); }
    if(num(st.chem)){ sh += num(st.chem); why.push("Chemical warfare: " + sgn(num(st.chem)) + " columns " + refA("18.3") + "."); }
    if(num(st.xsh)){ sh += num(st.xsh); why.push("Other shifts: " + sgn(num(st.xsh)) + "."); }
    var fc = Math.max(0, Math.min(14, col + sh)), drm = GDRM[fc];
    why.push("Final column " + GCOL[fc] + (col + sh > 14 ? " (capped at 10-1)" : col + sh < 0 ? " (floored at 1-4)" : "") + ": GCRT DRM " + sgn(drm) + ".");
    var forms = st.att.map(function(s){ return s.oos ? "AC" : s.f; }), art = 0;
    if(st.attArt){ art = forms.every(function(f){ return f === "DA"; }) ? 3 : forms.every(function(f){ return f !== "AC"; }) ? 2 : 1; drm += art; why.push("Attacker artillery support: " + sgn(art) + " DRM " + refA("15.5.3.3") + "."); }
    if(st.attCAS){ drm += 3; why.push("Attacker CAS success: +3 DRM " + refA("15.5.3.4") + "."); }
    if(num(st.xdrm)){ drm += num(st.xdrm); why.push("Other DRM: " + sgn(num(st.xdrm)) + "."); }
    var h = "<div class='row' style='margin-top:10px'><span class='big'>" + GCOL[fc] + "</span><span>column, total DRM <b>" + sgn(drm) + "</b></span></div>";
    h += "<div class='tw' style='margin-top:8px'><table><tr><th>Odds</th>" + GCOL.map(function(c, i){ return "<th class='" + (i === fc ? "colhit" : "") + "'>" + c + "</th>"; }).join("") + "</tr><tr><td>DRM</td>" + GDRM.map(function(v, i){ return "<td class='" + (i === fc ? "colhit" : "") + "'>" + sgn(v) + "</td>"; }).join("") + "</tr></table></div>";
    if(st.roll){
      var m = Math.max(1, Math.min(20, st.roll + drm)), row = CRT[m], aRE = num(st.attRE), dRE = num(st.defRE);
      var ah = row[0] + (aRE >= 5 ? row[2] : 0) + (aRE >= 9 ? row[3] : 0), dh = row[4] + (dRE >= 5 ? row[6] : 0);
      var dd = df === "DD" && row[5];
      var res = "Attacker " + ah + " hit" + (ah === 1 ? "" : "s") + (row[1] ? " + R" : "") + " / Defender " + (dh + (dd ? 1 : 0)) + " hit" + (dh + (dd ? 1 : 0) === 1 ? "" : "s") + (row[5] && !dd ? " + R" : "");
      var won = ah > dh + (dd ? 1 : 0) ? "Defender wins the battle" : ah < dh + (dd ? 1 : 0) ? "Attacker wins the battle" : "Draw (Battles Won marker not moved)";
      h += "<div class='result " + (dh > ah ? "pass" : dh < ah ? "fail" : "mid") + "'><div class='small muted'>Die " + st.roll + " " + sgn(drm) + " = " + (st.roll + drm) + (m !== st.roll + drm ? " (treated as " + m + ")" : "") + "</div><div class='code'>" + res + "</div>" +
        "<div class='small'>" + won + " " + refA("15.5.6") + ". Hits converted to retreats still count.</div></div>";
      var notes = [];
      if(aRE >= 5 && (row[2] || row[3] && aRE >= 9)) notes.push("Attacker troop density (" + aRE + " REs) adds extra hits.");
      if(dRE >= 5 && row[6]) notes.push("Defender troop density (" + dRE + " REs) adds an extra hit.");
      if(dd) notes.push("Deliberate Defense cannot retreat: the R becomes 1 extra hit " + refA("15.6.1") + ".");
      if(row[5] && !dd || row[1]) notes.push("R = retreat 1 hex; the owner may take 1 hit per unit instead. Defenders may also retreat up to 2 hexes to cancel hits " + refA("15.6.1") + ".");
      notes.push("Winner gets Battle-hardened markers; clean up formation, CAS and declared combat markers " + refA("15.5.7") + ".");
      h += "<ul class='why'>" + notes.map(function(w){ return "<li>" + w + "</li>"; }).join("") + "</ul>";
      h += "<div class='tw' style='margin-top:8px'><table><tr><th>1d10</th><th>ATT</th><th>R</th><th>+&ge;5 RE</th><th>+&ge;9 RE</th><th>DEF</th><th>R</th><th>+&ge;5 RE</th></tr>" +
        CRT.slice(1).map(function(r, i){ var dash = function(v, s){ return v ? s : "&ndash;"; }; return "<tr class='" + (i + 1 === m ? "rowhit" : "") + "'><td>" + (i + 1) + "</td><td>" + r[0] + "</td><td>" + dash(r[1], "R") + "</td><td>" + dash(r[2], "+1") + "</td><td>" + dash(r[3], "+1") + "</td><td>" + r[4] + "</td><td>" + dash(r[5], "R") + "</td><td>" + dash(r[6], "+1") + "</td></tr>"; }).join("") + "</table></div>";
    }
    h += "<h3>How it was worked out</h3><ul class='why'>" + why.map(function(w){ return "<li>" + w + "</li>"; }).join("") + "</ul>" +
      "<p class='note'>Ratios between 1-1 and 2-1 use the 1.5-1 column from 1.25 up (and 1-1.5 likewise); whole ratios round per " + refA("1.8") + ". Check this against your reading of " + refA("15.5.4") + ".</p>";
    out.innerHTML = h;
  }
  el.addEventListener("input", function(e){
    var t = e.target, v = t.type === "checkbox" ? t.checked : t.tagName === "SELECT" ? t.value : t.value;
    if(t.dataset.a != null){ var s = st.att[+t.dataset.a]; s[t.dataset.k] = t.type === "number" ? (v === "" ? "" : num(v)) : v; }
    else if(t.dataset.d){ st.def[t.dataset.d] = t.type === "number" ? (v === "" ? "" : num(v)) : v; }
    else if(t.id === "manual"){ var n = Math.round(num(v)); st.roll = n >= 1 && n <= 10 ? n : null; }
    else if(t.id){ st[t.id] = t.type === "number" ? (v === "" ? "" : num(v)) : v; }
    save(); calc();
  });
  el.addEventListener("click", function(e){
    var t = e.target.closest("button"); if(!t) return;
    if(t.id === "addStack"){ st.att.push({a: 0, o: 6, f: "HA", oos: false, mtn: false}); save(); form(); }
    else if(t.dataset.rm != null){ st.att.splice(+t.dataset.rm, 1); save(); form(); }
    else if(t.id === "rollC"){ st.roll = d10(); $("manual").value = st.roll; spin($("hdrDieVal"), st.roll); logRoll("Ground combat", st.roll); save(); calc(); }
  });
  form();
};

/* =================== AIR & NAVAL =================== */
/* Air/Naval Combat Resolution Track: box (rating minus die, after ECM) -> hits [air/naval, ground] */
var TRACK = [[1,1],[1,1],[1,1],[2,1],[2,2],[2,2],[3,2],[3,2],[3,2],[4,2],[4,3]];
function trackHits(box, ground){ if(box < 0) return 0; return TRACK[Math.min(10, box)][ground ? 1 : 0]; }
TABS.air = function(el){
  var st = store.get("air", {kind: "aa", rat: 5, drm: 0, ecm: 0, r1: null, r2: null});
  var KIND = {aa: ["Air-air (Anti-Air rating)", "16.5", 0], ga: ["Ground-air (Anti-Air rating)", "15.7.3", 0], ag: ["Air-ground bombing (B rating)", "16.6", 1], an: ["Air-naval (AS or SS rating)", "16.7", 0], nn: ["Naval-naval (AS/SS/B)", "17.3", 0], ng: ["Naval-ground bombardment (B)", "17.5", 1], mine: ["Mines (mine level, no ECM)", "17.7.2", 0]};
  function render(){
    var K = KIND[st.kind];
    var h = "<div class='grid'><div class='card'><h2>Air/Naval Combat Resolution " + chartA("air-naval-resolution", "Track") + "</h2>" +
      "<div class='row'><label class='f'>Combat type<select id='kind'>" + Object.keys(KIND).map(function(k){ return "<option value='" + k + "'" + (k === st.kind ? " selected" : "") + ">" + KIND[k][0] + "</option>"; }).join("") + "</select></label>" + refA(K[1]) + "</div>" +
      "<div class='row' style='margin-top:8px'><label class='f'>Firing rating<input type='number' min='0' max='12' id='rat' value='" + st.rat + "'></label>" +
      "<label class='f'>DRM on firing die<input type='number' id='drm' value='" + st.drm + "'></label>" +
      (st.kind === "mine" ? "" : "<label class='f'>Target's best ECM<input type='number' min='0' max='12' id='ecm' value='" + st.ecm + "'></label>") + "</div>" +
      "<div class='row' style='margin-top:10px'><button class='btn primary' id='fire'>Roll both dice</button><label class='f'>Firing die<input type='number' min='1' max='10' id='r1' value='" + (st.r1 || "") + "'></label>" +
      (st.kind === "mine" ? "" : "<label class='f'>ECM die<input type='number' min='1' max='10' id='r2' value='" + (st.r2 || "") + "'></label>") + "</div><div id='aOut'></div>" +
      "<p class='small muted'>Hit if the modified die is equal to or less than the rating; the Target marker goes in the box for the difference. The target then rolls: below its ECM rating moves the marker toward zero by the difference. Anti-air against low-maneuver/low-speed aircraft: &minus;1 DRM.</p></div>";
    h += "<div class='card'><h2>Track</h2><div class='tw'><table><tr><th>Difference</th><th>Air/Naval</th><th>Ground</th></tr>" +
      ["&lt;0", "0 (equal)", "1 less", "2 less", "3 less", "4 less", "5 less", "6 less", "7 less", "8 less", "9 less", "&ge;10 less"].map(function(l, i){ var b = i - 1; return "<tr data-box='" + b + "'><td>" + l + "</td><td>" + trackHits(b, 0) + "</td><td>" + trackHits(b, 1) + "</td></tr>"; }).join("") + "</table></div>" +
      "<h3>Other air charts</h3>" + ["offensive-air-missions","interception-air-missions","air-mission-procedure","multirole-flowchart","bombardment-modifiers","close-air-defense","missile-ground","missile-air-naval","nato-aircraft","wp-aircraft","nato-helicopters","wp-helicopters","nato-vtol","detection-nato","detection-wp","ranged-nato","ranged-wp"].map(function(c){ return chartA(c); }).join("") + "</div></div>";
    el.innerHTML = h; calc();
  }
  function calc(){
    var o = $("aOut"); if(!o) return; Array.prototype.forEach.call(el.querySelectorAll("tr[data-box]"), function(r){ r.classList.remove("rowhit"); });
    if(!st.r1){ o.innerHTML = ""; return; }
    var K = KIND[st.kind], md = st.r1 + num(st.drm), rat = num(st.rat), lines = [];
    lines.push("Firing die " + st.r1 + (num(st.drm) ? " " + sgn(num(st.drm)) + " = " + md : "") + " vs rating " + rat + ".");
    if(md > rat){ o.innerHTML = "<div class='result fail'><div class='code'>Miss</div><ul class='why'><li>" + lines.join("</li><li>") + "</li></ul></div>"; return; }
    var box = rat - md; lines.push("Target marker in box " + box + ".");
    if(st.kind !== "mine" && st.r2 && st.r2 < num(st.ecm)){ var mv = num(st.ecm) - st.r2; lines.push("ECM die " + st.r2 + " is below ECM " + num(st.ecm) + ": marker moves " + mv + " toward zero."); box -= mv; }
    else if(st.kind !== "mine" && st.r2) lines.push("ECM die " + st.r2 + " is not below ECM " + num(st.ecm) + ": no effect.");
    var hits = trackHits(box, K[2]); var tr = el.querySelector("tr[data-box='" + Math.max(-1, Math.min(10, box)) + "']"); if(tr) tr.classList.add("rowhit");
    o.innerHTML = "<div class='result " + (hits ? "pass" : "fail") + "'><div class='code'>" + hits + " hit" + (hits === 1 ? "" : "s") + "</div><div class='small'>" + (K[2] ? "Ground row" : "Air/naval row") + ", box " + (box < 0 ? "&lt;0" : box) + "</div><ul class='why'><li>" + lines.join("</li><li>") + "</li></ul></div>";
  }
  el.addEventListener("input", function(e){ var t = e.target; if(t.id === "kind"){ st.kind = t.value; store.set("air", st); render(); return; }
    if(t.id === "r1" || t.id === "r2"){ var n = Math.round(num(t.value)); st[t.id] = n >= 1 && n <= 10 ? n : null; } else st[t.id] = t.value === "" ? "" : num(t.value); store.set("air", st); calc(); });
  el.addEventListener("click", function(e){ if(e.target.id === "fire"){ st.r1 = d10(); st.r2 = st.kind === "mine" ? null : d10(); logRoll("Air/naval fire / ECM", st.r1 + (st.r2 ? " / " + st.r2 : "")); spin($("hdrDieVal"), st.r1); store.set("air", st); render(); } });
  render();
};

/* =================== MISSIONS =================== */
TABS.missions = function(el){
  var st = store.get("missions", {tw: {att: "armor", def: "infantry"}, rep: {a: 12, d: 2}, rc: {tgt: 0, ter: 0, side: "WP", adn: 0, aa: 0}, raid: {tgt: "ab", stk: false, recon: false}, am: {heli: false, ter: "none", ezoc: false}});
  function save(){ store.set("missions", st); }
  var out = {};
  function card(id, title, chart, ref, body){ return "<div class='card' id='m-" + id + "'><h2>" + title + " " + (ref ? refA(ref) : "") + " " + (chart ? chartA(chart, "chart") : "") + "</h2>" + body + "<div class='row' style='margin-top:8px'><button class='btn primary' data-roll='" + id + "'>Roll 1d10</button><span data-mout='" + id + "'></span></div></div>"; }
  function sel(id, v, opts){ return "<select data-m='" + id + "'>" + opts.map(function(o){ return "<option value='" + o[0] + "'" + (String(o[0]) === String(v) ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>"; }
  function render(){
    var h = "<div class='grid'>";
    h += card("tw", "Tactical Withdrawal", "tactical-withdrawal", "15.5.2.1",
      "<div class='row'><label class='f'>Attacker<span>" + sel("tw.att", st.tw.att, [["armor","Armor (any armor in stack)"],["infantry","Infantry"]]) + "</span></label><label class='f'>Defender<span>" + sel("tw.def", st.tw.def, [["armor","Armor (or screening armor: 1 hit)"],["infantry","Infantry"]]) + "</span></label></div><p class='small muted' data-info='tw'></p>");
    h += card("rep", "Repulse", "repulse", "11.1.2",
      "<div class='row'><label class='f'>Moving CS<input type='number' min='0' data-m='rep.a' value='" + st.rep.a + "'></label><label class='f'>Repulsed CS<input type='number' min='0' data-m='rep.d' value='" + st.rep.d + "'></label></div><p class='small muted' data-info='rep'></p>");
    h += card("rc", "Recon mission (air or Special Forces)", "recon-success", "16.4.3.16",
      "<div class='row'><label class='f'>Target<span>" + sel("rc.tgt", st.rc.tgt, [[0,"LRMU, submarine"],[1,"HQ, assault, ADN inst., naval surface, EAB"],[2,"POMCUS, air base, airport, other inst., interdiction"]]) + "</span></label>" +
      "<label class='f'>Terrain<span>" + sel("rc.ter", st.rc.ter, [[0,"Clear, rough, swamp, mountains, coastal water, town"],[1,"Woods, wooded rough, wooded mtn, open water, city"]]) + "</span></label>" +
      "<label class='f'>Spotter<span>" + sel("rc.side", st.rc.side, [["WP","WP"],["NATO","NATO"]]) + "</span></label></div>" +
      "<h3>Air recce casualty check " + chartA("air-recon-casualties", "chart") + "</h3><div class='row'><label class='f'>Target in ADN range<span>" + sel("rc.adn", st.rc.adn, [[0,"No"],[1,"Limited ADN (+1)"],[2,"Fully operational ADN (+2)"]]) + "</span></label>" +
      "<label class='f'>Target Ground-Air (AA) rating<input type='number' min='0' data-m='rc.aa' value='" + st.rc.aa + "'></label><button class='btn sm' data-roll='rcas'>Roll air casualty</button><button class='btn sm' data-roll='sfcas'>Roll SF casualty</button></div><p data-mout='rcas'></p><p class='small muted' data-info='rc'></p>");
    h += card("raid", "Special Forces raid", "sf-raid", "28.2",
      "<div class='row'><label class='f'>Target<span>" + sel("raid.tgt", st.raid.tgt, [["lrmu","LRMU (2)"],["hq","HQ (3; can't be destroyed)"],["adn","ADN installation (5)"],["ab","Air base & other installation (7)"]]) + "</span></label>" +
      "<label class='chk'><input type='checkbox' data-m='raid.stk'" + (st.raid.stk ? " checked" : "") + "> HQ stacked with a ground assault unit</label><label class='chk'><input type='checkbox' data-m='raid.recon'" + (st.raid.recon ? " checked" : "") + "> Target reconnoitred</label></div>" +
      "<div class='row' style='margin-top:6px'><button class='btn sm' data-roll='raidcas'>Roll raid casualty</button></div><p data-mout='raidcas'></p>");
    h += card("am", "Airmobile / Paradrop landing", "airmobile-paradrop", "16.4.3.4",
      "<div class='row'><label class='chk'><input type='checkbox' data-m='am.heli'" + (st.am.heli ? " checked" : "") + "> Transported by helicopters (&minus;1)</label>" +
      "<label class='f'>Landing hex<span>" + sel("am.ter", st.am.ter, [["none","Other terrain"],["rough","Rough (+2)"],["clear","Clear (&minus;1)"]]) + "</span></label>" +
      "<label class='chk'><input type='checkbox' data-m='am.ezoc'" + (st.am.ezoc ? " checked" : "") + "> Destination in EZOC (+1)</label></div>");
    h += "<div class='card'><h2>More tables</h2>" + ["sf-recon-casualties","hit-table","supply-point-costs","transport","hq-command-ranges","re-conversion","other-mp-costs","ezoc","convoys","convoy-process","victory-points","markers","counter-legend"].map(function(c){ return chartA(c); }).join("") + "</div>";
    el.innerHTML = h + "</div>"; info();
  }
  var RC = [[[3,4],[4,5],[9,9]],[[2,3],[3,4],[7,8]]], RAID = {lrmu: 2, hq: 3, adn: 5, ab: 7};
  function twTarget(){ var a = st.tw.att, d = st.tw.def; return d === "armor" ? (a === "armor" ? 5 : 9) : (a === "armor" ? 1 : 5); }
  function repInfo(){ var a = num(st.rep.a), d = num(st.rep.d); if(!(d > 0)) return {t: "Enter both strengths.", n: -1}; var q = a / d; return q >= 10 ? {t: "Odds " + (+q.toFixed(2)) + ":1, 10:1 or more: repulse succeeds automatically.", n: 10} : q >= 6 ? {t: "Odds " + (+q.toFixed(2)) + ":1: succeeds on 1-5.", n: 5} : {t: "Odds " + (+q.toFixed(2)) + ":1, under 6:1: repulse not possible.", n: 0}; }
  function info(){
    var i = el.querySelector("[data-info='tw']"); if(i) i.textContent = "Success on 1-" + twTarget() + ".";
    i = el.querySelector("[data-info='rep']"); if(i) i.textContent = repInfo().t;
    i = el.querySelector("[data-info='rc']"); if(i){ var n = RC[st.rc.ter][st.rc.tgt][st.rc.side === "WP" ? 0 : 1]; i.innerHTML = "Success on " + n + " or less: place a Reconnoitred marker. Air casualty on 10+ after DRMs (+ADN, +&frac12; target AA); SF casualty on 7+. Each casualty permanently lowers the available missions by 1."; }
  }
  function show(id, ok, txt){ var o = el.querySelector("[data-mout='" + id + "']"); if(o) o.innerHTML = " <span class='pill' style='font-size:.85rem;" + (ok === true ? "background:var(--good);color:#fff;border-color:var(--good)" : ok === false ? "background:var(--bad);color:#fff;border-color:var(--bad)" : "background:var(--warn);color:#fff;border-color:var(--warn)") + "'>" + txt + "</span>"; }
  el.addEventListener("input", function(e){ var t = e.target, k = t.dataset.m; if(!k) return; var p = k.split("."), v = t.type === "checkbox" ? t.checked : t.type === "number" ? (t.value === "" ? "" : num(t.value)) : (/^\d+$/.test(t.value) ? +t.value : t.value); st[p[0]][p[1]] = v; save(); info(); });
  el.addEventListener("click", function(e){
    var b = e.target.closest("[data-roll]"); if(!b) return; var id = b.dataset.roll, r = d10(); spin($("hdrDieVal"), r);
    if(id === "tw"){ var n = twTarget(); show(id, r <= n, "Rolled " + r + ": " + (r <= n ? "withdrawal succeeds (move up to 2 hexes)" : "fails, combat goes ahead")); logRoll("Tactical withdrawal", r); }
    else if(id === "rep"){ var ri = repInfo(); show(id, ri.n === 10 || ri.n === 5 && r <= 5 ? true : false, ri.n === 10 ? "Automatic success" : ri.n === 5 ? "Rolled " + r + ": " + (r <= 5 ? "repulse succeeds" : "repulse fails") : "Not possible"); logRoll("Repulse", r); }
    else if(id === "rc"){ var n2 = RC[st.rc.ter][st.rc.tgt][st.rc.side === "WP" ? 0 : 1]; show(id, r <= n2, "Rolled " + r + " vs " + n2 + ": " + (r <= n2 ? "success, target reconnoitred" : "no luck")); logRoll("Recon", r); }
    else if(id === "rcas"){ var m = r + num(st.rc.adn) + num(st.rc.aa) / 2; show(id, m < 10, "Rolled " + r + " → " + (+m.toFixed(1)) + ": " + (m >= 10 ? "1 casualty (Available Recce (Game) −1)" : "no casualty")); logRoll("Air recce casualty", r); }
    else if(id === "sfcas"){ show("rcas", r < 7, "SF rolled " + r + ": " + (r >= 7 ? "1 casualty (Available SF (Game) −1)" : "no casualty")); logRoll("SF recon casualty", r); }
    else if(id === "raid"){ var tn = RAID[st.raid.tgt], mr = r + (st.raid.tgt === "hq" && st.raid.stk ? 1 : 0); var ok = mr <= tn; show(id, ok, "Rolled " + r + (mr !== r ? " +1 = " + mr : "") + " vs " + tn + ": " + (ok ? (st.raid.recon ? "2 hits" : "1 hit") + (st.raid.tgt === "hq" ? " (HQ may not be destroyed)" : "") : "raid fails")); logRoll("SF raid", r); }
    else if(id === "raidcas"){ var mc = r + (st.raid.tgt === "hq" && st.raid.stk ? 1 : 0); show(id, mc < 4, "Rolled " + r + (mc !== r ? " +1 = " + mc : "") + ": " + (mc >= 4 ? "1 casualty (Available SF (Game) −1)" : "no casualty")); logRoll("SF raid casualty", r); }
    else if(id === "am"){ var dm = (st.am.heli ? -1 : 0) + (st.am.ter === "rough" ? 2 : st.am.ter === "clear" ? -1 : 0) + (st.am.ezoc ? 1 : 0), mm = r + dm; show(id, mm <= 5 ? true : mm <= 8 ? null : false, "Rolled " + r + (dm ? " " + sgn(dm) + " = " + mm : "") + ": " + (mm <= 5 ? "success, place the unit" : mm <= 8 ? "success, but the unit takes 1 hit" : "unit eliminated")); logRoll("Airmobile/paradrop", r); }
  });
  render();
};

/* =================== RULES =================== */
TABS.rules = function(el){
  el.innerHTML = "<div class='card'><input type='search' id='rq' placeholder='Search the living rules (June 2024), e.g. repulse, CAP, 16.4.3.6' autocomplete='off'>" +
    "<label class='chk small' style='margin-top:6px'><input type='checkbox' id='rAll'> Include rules not in play</label><div id='rres' style='margin-top:8px'></div></div>" +
    "<div class='card' id='rtree'></div>" +
    "<details class='card'><summary><b>Errata &amp; Clarifications, March 2024</b> <span class='small muted'>(" + ER.length + " entries, already folded into the June 2024 living rules)</span></summary><div id='errL'></div></details>";
  function drawTree(){
    var tops = R.filter(function(s){ return s.n.indexOf(".") < 0; });
    $("rtree").innerHTML = "<h2>Rulebook contents <a class='cref' data-page='rules-1'>Page scans</a> <span class='small muted'>" + esc(modeText()) + " game</span></h2>" + tops.map(function(t){
      return "<details class='ch'><summary class='" + (inPlay(t.n) ? "" : "off") + "'>" + esc(t.n + ". " + t.t) + tagHtml(t.n) + "</summary><ul>" + [t].concat(kids(t.n)).map(function(k){ var d = k.n.split(".").length - 1; return "<li data-r='" + k.n + "' class='" + (inPlay(k.n) ? "" : "off") + "' style='padding-left:" + (d * 14) + "px'><b>" + k.n + "</b> " + esc(k.t) + (kindOf(k.n) !== kindOf(t.n) ? tagHtml(k.n) : "") + "</li>"; }).join("") + "</ul></details>";
    }).join("");
  }
  $("errL").innerHTML = ER.map(function(x){ return "<div class='errbox'><b>" + refA(x.n) + " " + esc(x.t) + "</b> <a class='cref' data-page='err-" + x.p + "'>sheet p." + x.p + "</a>" + x.x.map(function(p){ return "<div>" + linkText(p) + "</div>"; }).join("") + "</div>"; }).join("");
  $("rtree").addEventListener("click", function(e){ var li = e.target.closest("li[data-r]"); if(li) openRule(li.dataset.r); });
  var IDX = R.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; });
  var tm = null;
  $("rq").addEventListener("input", function(){ clearTimeout(tm); tm = setTimeout(search, 120); });
  $("rAll").addEventListener("change", search);
  $("rres").addEventListener("click", function(e){ var r = e.target.closest(".res"); if(r) openRule(r.dataset.n); });
  function search(){
    var q = $("rq").value.trim().toLowerCase(), o = $("rres"), all = $("rAll").checked; store.set("rq", q);
    if(q.length < 2){ o.innerHTML = ""; return; }
    if(/^\d{1,2}(\.\d{1,2})*\.?$/.test(q) && BYN[q.replace(/\.$/, "")]){ openRule(q.replace(/\.$/, "")); }
    var hits = rankRules(q, all ? null : inPlay, IDX), words = q.split(/\s+/).filter(Boolean);
    o.innerHTML = hits.length ? "<div class='small muted'>" + hits.length + " section" + (hits.length === 1 ? "" : "s") + (all ? "" : " in play") + "</div>" + hits.slice(0, 40).map(function(hh){
      var s = hh.e.s, txt = s.x.join(" "), lo = txt.toLowerCase(), i = lo.indexOf(words[0]), sn = i < 0 ? txt.slice(0, 160) : (i > 60 ? "&hellip;" : "") + txt.slice(Math.max(0, i - 60), i + 140);
      sn = esc(sn.replace(/&hellip;/, "…")); words.forEach(function(w){ sn = sn.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig"), "<mark>$1</mark>"); });
      return "<div class='res" + (inPlay(s.n) ? "" : " off") + "' data-n='" + s.n + "'><div class='t'>" + s.n + " " + esc(s.t) + tagHtml(s.n) + " <span class='small muted'>p." + s.p + "</span></div><div class='small'>" + sn + "&hellip;</div></div>";
    }).join("") : "<p class='muted'>Nothing found" + (all ? "" : " in play") + ". Try fewer words" + (all ? "" : ", or tick Include rules not in play") + ".</p>";
  }
  drawTree(); MODEW.push(drawTree); MODEW.push(search);
  var last = store.get("rq", ""); if(last){ $("rq").value = last; search(); }
};
var RIDX = null;
function rankRules(q, filt, idx){
  idx = idx || RIDX || (RIDX = R.map(function(s){ return {s: s, t: (s.n + " " + s.t).toLowerCase(), x: s.x.join(" ").toLowerCase()}; }));
  q = q.toLowerCase(); var words = q.split(/\s+/).filter(function(w){ return w.length > 1 || /\d/.test(w); }), hits = [];
  if(!words.length) return hits;
  idx.forEach(function(e){
    if(filt && !filt(e.s.n)) return;
    var sc = 0, miss = 0; words.forEach(function(w){ var inT = e.t.indexOf(w) >= 0, c = e.x.split(w).length - 1; if(inT) sc += 10; sc += Math.min(c, 8); if(c === 0 && !inT) miss++; });
    if(miss > Math.floor(words.length / 3)) return; sc -= miss * 6;
    if(e.t.indexOf(q) >= 0) sc += 25; if(e.s.n === q) sc += 100; if(sc > 0) hits.push({e: e, sc: sc});
  });
  hits.sort(function(a, b){ return b.sc - a.sc || a.e.s.i - b.e.s.i; });
  return hits;
}

/* =================== SCENARIOS =================== */
TABS.scen = function(el){
  var kinds = ["Exercise", "Battle", "Campaign", "Example", "Play-through", "Notes"], lab = {Exercise: "Exercise scenarios", Battle: "Battle scenarios", Campaign: "Campaign scenarios", Example: "Rules examples", "Play-through": "B1 Fulda Gap play-throughs", Notes: "Designer's notes, OOB, resources"};
  el.innerHTML = "<div class='grid'><div class='card'><h2>Scenario Book (June 2024) <a class='cref' data-page='sb-3'>Page scans</a></h2><input type='search' id='sq' placeholder='Filter, e.g. Fulda, Baltops, missile'><div id='sl'></div></div><div class='card' id='sv'><p class='muted'>Pick a scenario or example. Text is extracted from the PDF and the setup tables are easier to read on the page scan.</p></div></div>";
  function list(){ var q = $("sq").value.trim().toLowerCase();
    $("sl").innerHTML = kinds.map(function(k){ var it = SC.filter(function(s){ return s.k === k && (!q || (s.t + " " + s.x.join(" ")).toLowerCase().indexOf(q) >= 0); });
      return it.length ? "<h3>" + lab[k] + "</h3><ul class='sc-list'>" + it.map(function(s){ return "<li data-s='" + s.id + "'>" + esc(s.t.replace(/^Scenario Book /, "")) + "</li>"; }).join("") + "</ul>" : ""; }).join("") || "<p class='muted'>Nothing matches.</p>"; }
  $("sq").addEventListener("input", list); list();
  $("sl").addEventListener("click", function(e){ var li = e.target.closest("[data-s]"); if(li) openScen(li.dataset.s); });
};
function openScen(id){
  var s = SCB[String(id).toUpperCase()]; if(!s) return; if(!$("sv")){ show("scen"); }
  $("sv").innerHTML = "<h2>" + esc(s.t) + "</h2><div class='row small'>" + s.p.map(function(p){ return "<a class='cref' data-page='sb-" + p + "'>Scenario book page " + p + "</a>"; }).join("") + "</div><div class='rt'>" + s.x.map(function(p){ return "<p>" + linkText(p) + "</p>"; }).join("") + "</div>";
  $("sv").scrollIntoView({block: "start"});
}

/* =================== ASK =================== */
var CHAT = [], SAMPLE = null, ABUSY = false;
function apiKey(){ try{ return ["rsra", "nwra", "trlra", "gcacwra", "gtsra", "ocsra", "bcsra", "aslra"].map(function(p){ return localStorage.getItem(p + ":apikey"); }).filter(Boolean)[0] || ""; }catch(e){ return ""; } }
function mdHtml(t){
  var lines = String(t).split(/\n/), out = [], inL = false;
  function fmt(s){ return s.replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<i>$2</i>"); }
  lines.forEach(function(l){ var m = l.match(/^\s*[-*•]\s+(.*)$/);
    if(m){ if(!inL){ out.push("<ul>"); inL = true; } out.push("<li>" + fmt(m[1]) + "</li>"); return; }
    if(inL){ out.push("</ul>"); inL = false; } if(l.trim()) out.push("<p>" + fmt(l.replace(/^#+\s*/, "")) + "</p>"); });
  if(inL) out.push("</ul>"); return out.join("");
}
function citeChip(c){
  c = String(c).trim(); var m;
  if(BYN[c]) return refA(c);
  if((m = /^errata\s+(\d+(?:\.\d+)*)$/i.exec(c)) && ERB[m[1]]) return "<a class='cref' data-page='err-" + ERB[m[1]][0].p + "'>Errata " + esc(m[1]) + "</a>";
  if((m = /^(?:scenario\s+|sb\s*)?([BC]\d|S\d{1,2}|SB\d{1,2})$/i.exec(c)) && SCB[m[1].toUpperCase()]) return "<a class='cref' data-scen='" + esc(m[1].toUpperCase()) + "'>" + esc(c) + "</a>";
  if((m = /^chart\s+(.+)$/i.exec(c))){ var ch = findChart(m[1]); if(ch) return chartA(ch.id, ch.t); }
  return null;
}
function answerHtml(text){
  var keep = [];
  var t = esc(String(text)).replace(/\[([^\]\n]{1,80})\]/g, function(m, inner){
    var parts = inner.replace(/&amp;/g, "&").split(/\s*[;,]\s*/), any = false;
    var out = parts.map(function(p){ var h = citeChip(p); if(h){ any = true; return h; } return esc(p); });
    if(!any) return m; keep.push(out.join(" ")); return "\u0001" + (keep.length - 1) + "\u0001";
  });
  return mdHtml(t).replace(/\u0001(\d+)\u0001/g, function(m, i){ return keep[+i]; });
}
function findChart(q){ q = String(q).toLowerCase(); return CH.filter(function(c){ return c.id === q || c.t.toLowerCase() === q; })[0] || CH.filter(function(c){ return (c.t + " " + c.id).toLowerCase().indexOf(q) >= 0; })[0]; }
function ruleObj(cite, n){
  cite = String(cite || "").trim().replace(/^\[|\]$/g, ""); var m;
  if((m = /^errata\s+(\d+(?:\.\d+)*)$/i.exec(cite))){ var es = ERB[m[1]]; if(!es) return {cite: cite, note: "No errata entry for that rule."};
    return {cite: "Errata " + m[1], source: "Errata & Clarifications, March 2024 (already folded into the June 2024 living rules)", text: es.map(function(e){ return e.x.join("\n"); }).join("\n\n").slice(0, n)}; }
  var sid = cite.replace(/^(scenario|sb)\s+/i, "").toUpperCase();
  if(SCB[sid]){ var s = SCB[sid]; return {cite: s.id, title: s.t, source: "Scenario Book June 2024, page " + s.p.join("/"), kind: s.k, text: s.x.join("\n").slice(0, n)}; }
  var r = BYN[cite.replace(/\.$/, "")];
  if(!r) return {cite: cite, note: "No such rule. Use search_rules."};
  var ks = kids(r.n), body = r.x.join("\n");
  if(ks.length && ks.length <= 12) body += "\n\n" + ks.map(function(k){ return k.n + " " + k.t + ": " + k.x.join("\n"); }).join("\n\n");
  var o = {cite: r.n, title: r.t, page: r.p, text: body.slice(0, n), subsections: ks.length ? ks.slice(0, 40).map(function(k){ return k.n + " " + k.t + (inPlay(k.n) ? "" : " (not in play)"); }) : undefined,
    charts: CH.filter(function(c){ return c.r.some(function(x){ return x === r.n || r.n.indexOf(x + ".") === 0; }); }).map(function(c){ return c.t; }) };
  if(!inPlay(r.n)) o.note = "NOT IN PLAY: " + whyNot(r.n) + ".";
  if(ERB[r.n]) o.errata = "March 2024 errata exists for this rule (already folded in): cite [Errata " + r.n + "]";
  return o;
}
function searchAll(q, n){
  var hits = rankRules(q, inPlay).slice(0, n).map(function(h){ return ruleObj(h.e.s.n, 1400); });
  var words = q.toLowerCase().split(/\s+/).filter(function(w){ return w.length > 2; });
  var sb = SC.map(function(s){ var hay = (s.t + " " + s.x.join(" ")).toLowerCase(), sc = 0; words.forEach(function(w){ sc += Math.min(4, hay.split(w).length - 1); if(s.t.toLowerCase().indexOf(w) >= 0) sc += 8; }); return {s: s, sc: sc}; })
    .filter(function(x){ return x.sc >= Math.max(2, words.length); }).sort(function(a, b){ return b.sc - a.sc; }).slice(0, 3)
    .map(function(x){ return {cite: x.s.id, title: x.s.t, kind: x.s.k, snippet: x.s.x.join(" ").slice(0, 500)}; });
  var notInPlay = rankRules(q, function(k){ return !inPlay(k); }).slice(0, 3).map(function(h){ return {cite: h.e.s.n, title: h.e.s.t, why: whyNot(h.e.s.n)}; });
  return {rules: hits, scenario_book: sb, not_in_play_matches: notInPlay};
}
function directSample(msgs, opts){
  var key = apiKey(); if(!key) return Promise.reject({code: "no_key", message: "Add your Anthropic API key below first."});
  var model = ($("apiModel") && $("apiModel").value) || "claude-sonnet-5-5";
  var tools = opts.tools.map(function(t){ return {name: t.name, description: t.description, input_schema: t.inputSchema}; });
  var convo = msgs.map(function(m){ return {role: m.role, content: m.content}; }), text = "", rounds = 0;
  function call(){
    return fetch("https://api.anthropic.com/v1/messages", {method: "POST",
      headers: {"content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true"},
      body: JSON.stringify({model: model, max_tokens: 2000, tools: tools, messages: convo})})
    .then(function(r){ return r.json().then(function(j){ if(!r.ok) throw {code: r.status === 429 ? "rate_limited" : "api", message: (j.error && j.error.message) || ("HTTP " + r.status)}; return j; }); })
    .then(function(j){
      var parts = j.content || [], uses = parts.filter(function(c){ return c.type === "tool_use"; });
      text = parts.filter(function(c){ return c.type === "text"; }).map(function(c){ return c.text; }).join("\n").trim() || text;
      if(j.stop_reason !== "tool_use" || !uses.length || ++rounds > 8) return {text: text};
      if(text && opts.onText) opts.onText({text: text});
      convo.push({role: "assistant", content: parts});
      convo.push({role: "user", content: uses.map(function(u){ var t = opts.tools.filter(function(x){ return x.name === u.name; })[0], out;
        try{ out = t ? t.execute(u.input || {}) : {error: "unknown tool"}; }catch(e){ out = {error: String(e && e.message || e)}; }
        return {type: "tool_result", tool_use_id: u.id, content: JSON.stringify(out)}; })});
      return call();
    });
  }
  return call();
}
TABS.ask = function(el){
  el.innerHTML = "<div class='card'><h2>Ask the rules</h2><p class='small muted' id='askInfo'></p><div class='thread' id='askThread'></div>" +
    "<form id='askF'><textarea class='ask' id='askQ' placeholder='Ask a rules question… (Ctrl/Cmd+Enter to send)' aria-label='Your question'></textarea>" +
    "<div class='row' style='margin-top:8px'><button class='btn primary' id='askB'>Ask</button><button type='button' class='btn sm' id='askClr'>New conversation</button>" +
    "<label class='chk'><input type='checkbox' id='askGrump'> Grumpy grognard voice</label></div></form><div class='row' id='askEx' style='margin-top:10px'></div>" +
    "<p class='small muted' id='askNote'></p>" +
    "<details id='apiBox' style='margin-top:8px'><summary class='small' style='cursor:pointer'>Claude API key (needed outside the Claude app)</summary>" +
    "<div class='row' style='margin-top:8px'><label class='f' style='flex:1 1 260px'>Anthropic API key<input type='password' id='apiKey' autocomplete='off' placeholder='sk-ant-...'></label>" +
    "<label class='f'>Model<select id='apiModel'><option value='claude-sonnet-5-5'>Sonnet 5.5 (fast, cheap)</option><option value='claude-opus-5-5'>Opus 5.5 (smartest)</option><option value='claude-haiku-5-5'>Haiku 5.5 (cheapest)</option></select></label>" +
    "<button type='button' class='btn sm' id='apiSave' style='margin-top:14px'>Save</button></div>" +
    "<p class='small muted' id='apiMsg'>Kept only in this browser on this device and sent only to api.anthropic.com. Each question bills your Anthropic account a few cents. A key saved in any of the other rules assistants on this site is reused.</p></details></div>";
  function info(){
    $("askInfo").innerHTML = "Answers come only from the June 2024 living rules in play (" + esc(modeText()) + " game, " + optCount() + " optional rules on), the March 2024 errata and the June 2024 Scenario Book. Change what is in play with the checkboxes at the top.";
    var ex = MODE.adv ? ["How do WP Lines of Communication get interdicted?", "How does Advanced Game detection work?", "What can Special Forces raids hit?"] : ["How do I work out ground combat odds and column shifts?", "When can a unit Repulse?", "How does CAP intercept a raid?"];
    ex.push("What are the victory conditions for C1 99 Red Balloons?");
    $("askEx").innerHTML = ex.map(function(q){ return "<button class='pillbtn' type='button' data-q='" + esc(q) + "'>" + esc(q) + "</button>"; }).join(" ");
  }
  info(); MODEW.push(info);
  function draw(){
    $("askThread").innerHTML = CHAT.map(function(m){
      if(m.role === "user") return "<div class='qq'>" + esc(m.content) + "</div>";
      return "<div class='aa rt" + (m.err ? " err" : "") + "'>" + (m.content ? answerHtml(m.content) : "<p class='muted'>Checking the rules…</p>") +
        (m.used && m.used.length ? "<p class='small muted'>Looked up: " + m.used.slice(0, 16).map(function(r){ return citeChip(r) || esc(r); }).join(" ") + "</p>" : "") + "</div>";
    }).join("");
  }
  function ask(){
    var q = $("askQ").value.trim(); if(!q || ABUSY) return;
    if(!SAMPLE && !apiKey()){ $("askNote").textContent = "Add your Anthropic API key below to use Ask here. Everything else works without it."; $("apiBox").open = true; return; }
    var run = SAMPLE || directSample; ABUSY = true; $("askB").disabled = true; $("askQ").value = "";
    CHAT.push({role: "user", content: q}); var ans = {role: "assistant", content: "", used: []}; CHAT.push(ans); draw();
    var opts = R.filter(function(s){ return /^30\.\d+$/.test(s.n) && OPT[s.n]; }).map(function(s){ return s.n + " " + s.t; });
    var tr = store.get("turn", null);
    var brief = "You are the rules referee for Red Strike (VUCA Simulations, design Yves Rettel): air, land and naval combat in Central Europe 1989.\n" +
      "Sources: the June 2024 Living Rules (cite bare numbers like [15.5.4]), the March 2024 Errata & Clarifications sheet (already folded into the living rules; cite [Errata 15.5.3.3]) and the June 2024 Scenario Book (cite scenario ids like [C1], [B3], [S5] or example pages like [SB23]).\n" +
      "Game mode: " + modeText() + " game. " + (MODE.adv ? "Advanced Game rules (sections 21-29, 8.3.1, 12.5, 13.1) are in play." : "Advanced Game rules (sections 21-29, 8.3.1, 12.5, 13.1) are NOT in play.") + (MODE.std ? " Standard Game detection 13.2 is in play." : " Standard-only rule 13.2 is NOT in play.") + "\n" +
      "Optional rules in play: " + (opts.length ? opts.join("; ") : "none") + ".\n" +
      (tr ? "Turn tracker: Game Turn " + tr.gt + ", initiative " + tr.init + ".\n" : "") +
      "Dice: d10, 0 counts as 10; missile hits use 1d100.\n" +
      "Charts are images on the Charts tab; you cannot read them. When an answer needs a value from a table, name the chart, e.g. [chart Ground Combat Results Table]. Rule results list related charts.\n" +
      "Precedence: scenario special rules beat the rulebook for that scenario; the living rules already include the errata.\n" +
      "Answer ONLY from what your tools return. Search first; search again with other words or rule numbers if needed; use get_rule for full text and subsections.\n" +
      "Rules marked NOT IN PLAY don't apply; if the answer needs one, say what to switch on (tick Advanced, or the optional rule).\n" +
      "Cite each rule in square brackets with its exact cite. If the rules in play don't settle it, say so; never invent a ruling.\n" +
      "Text was extracted from the PDFs and may have small glitches (letter-spaced headings); numbers and wording are the book's.\n" +
      "Format: the ruling in one or two sentences, then short bullets with reasoning and citations. No preamble." +
      ($("askGrump").checked ? "\nVoice: a cantankerous, profane, snarky old grognard, but the ruling and citations stay exact." : "");
    var msgs = CHAT.slice(0, -1).filter(function(x){ return x.content; }).map(function(x, i, arr){ return {role: x.role, content: x.role === "user" && i === arr.length - 1 ? brief + "\n\nQuestion: " + x.content : x.content}; });
    function note(r){ if(r && ans.used.indexOf(r) < 0) ans.used.push(r); }
    var tools = [
      {name: "search_rules", description: "Search Red Strike rules in play by words or rule number. Returns up to 8 rules (cite, title, text, subsections, charts, notes), matching Scenario Book chunks, and rules that matched but are not in play.",
        inputSchema: {type: "object", properties: {query: {type: "string"}}, required: ["query"]},
        execute: function(x){ var r = searchAll(String(x.query || ""), 8); r.rules.forEach(function(y){ note(y.cite); }); return r; }},
      {name: "get_rule", description: "Full text of one rule by cite (e.g. 15.5.4, 16.4.3.6), an errata entry (Errata 15.5.3.3), a scenario (C1, B3, S5) or a scenario-book example page (SB23). Says if a rule is not in play.",
        inputSchema: {type: "object", properties: {cite: {type: "string"}}, required: ["cite"]},
        execute: function(x){ var r = ruleObj(x.cite, 6000); if(!/^No /.test(r.note || "")) note(r.cite); return r; }},
      {name: "list_charts", description: "List the chart images (title, related rules) so you can point the player at the right one.",
        inputSchema: {type: "object", properties: {}},
        execute: function(){ return CH.map(function(c){ return {title: c.t, rules: c.r}; }); }}
    ];
    run(msgs, {tools: tools, cache: false, modelTier: "default", onText: function(x){ ans.content = x.text; draw(); }})
      .then(function(r){ ans.content = (r && r.text) || ans.content || "No answer came back."; })
      .catch(function(err){ ans.err = true; ans.content = err && err.code === "rate_limited" ? "Too many questions too fast. Give it a minute." : err && err.code === "not_granted" ? "Ask needs your OK to use Claude in this page." : err && err.code === "no_key" ? err.message : "That failed: " + ((err && err.message) || "unknown error"); })
      .then(function(){ ABUSY = false; $("askB").disabled = false; draw(); });
  }
  $("askF").addEventListener("submit", function(e){ e.preventDefault(); ask(); });
  $("askQ").addEventListener("keydown", function(e){ if(e.key === "Enter" && (e.metaKey || e.ctrlKey)) ask(); });
  $("askClr").onclick = function(){ CHAT = []; draw(); };
  $("askGrump").checked = store.get("grump", true); $("askGrump").onchange = function(){ store.set("grump", this.checked); };
  $("askEx").addEventListener("click", function(e){ var b = e.target.closest("[data-q]"); if(b){ $("askQ").value = b.getAttribute("data-q"); $("askQ").focus(); } });
  $("askThread").addEventListener("click", function(e){ var s = e.target.closest("[data-scen]"); if(s){ e.preventDefault(); show("scen"); openScen(s.dataset.scen); } });
  $("apiKey").value = apiKey();
  try{ $("apiModel").value = localStorage.getItem("rsra:apimodel") || "claude-sonnet-5-5"; }catch(e){}
  $("apiSave").onclick = function(){ try{ localStorage.setItem("rsra:apikey", $("apiKey").value.trim()); localStorage.setItem("rsra:apimodel", $("apiModel").value); }catch(e){} $("apiMsg").textContent = $("apiKey").value.trim() ? "Saved on this device." : "Key removed."; $("askNote").textContent = ""; };
  $("askNote").textContent = SAMPLE ? "" : apiKey() ? "Using your saved API key." : "Outside the Claude app, Ask needs your Anthropic API key (below). Everything else works without it.";
  draw();
};
(function hook(tries){
  if(window.claude && typeof window.claude.use === "function"){ window.claude.use("sample").then(function(s){ SAMPLE = s || null; if(s && $("askNote")) $("askNote").textContent = ""; }).catch(function(){}); }
  else if(tries < 40) setTimeout(function(){ hook(tries + 1); }, 250);
})(0);

/* =================== CHARTS =================== */
TABS.charts = function(el){
  el.innerHTML = "<div class='card row'><input type='search' id='cq' placeholder='Filter charts, e.g. CRT, missile, detection' style='flex:1;min-width:200px'><span class='small muted'>Player aid pages: " +
    Array.apply(null, Array(12)).map(function(_, i){ return "<a class='cref' data-page='aid-" + (i + 1) + "'>" + (i + 1) + "</a>"; }).join("") + "</span></div><div class='cgrid' id='cgrid'></div>";
  function draw(){ var q = $("cq").value.trim().toLowerCase();
    $("cgrid").innerHTML = CH.filter(function(c){ return !q || (c.t + " " + c.id + " " + c.r.join(" ")).toLowerCase().indexOf(q) >= 0; }).map(function(c){
      return "<div class='ccard' data-c='" + c.id + "'><img loading='lazy' src='charts/" + c.id + ".webp' alt='" + esc(c.t) + "'><div>" + esc(c.t) + "<small>" + (c.p ? "Player aid p." + c.p : "Terrain sheet 2024") + (c.r.length ? " · [" + c.r.join("] [") + "]" : "") + "</small></div></div>"; }).join(""); }
  $("cq").addEventListener("input", draw); draw();
};

/* =================== DICE =================== */
TABS.dice = function(el){
  el.innerHTML = "<div class='grid'><div class='card'><h2>Dice " + refA("1.3") + "</h2><p class='small muted'>Red Strike uses ten-sided dice; a 0 counts as 10. Missile hits on ground targets use 1d100 from two d10s.</p>" +
    "<div class='row'><button class='btn primary' data-d='1'>1d10</button><button class='btn' data-d='2'>2d10</button><button class='btn' data-d='100'>1d100</button><button class='btn' data-d='h'>Naval moves (1d10 &divide; 2)</button></div>" +
    "<div class='dice-big' id='dShow' style='margin-top:14px'></div></div><div class='card'><h2>Roll log</h2><div class='log' id='diceLog'>" + logHtml() + "</div></div></div>";
  el.addEventListener("click", function(e){ var b = e.target.closest("[data-d]"); if(!b) return; var k = b.dataset.d, o = $("dShow");
    if(k === "1"){ var a = d10(); o.innerHTML = "<span class='die'>" + a + "</span>"; logRoll("1d10", a); }
    else if(k === "2"){ var x = d10(), y = d10(); o.innerHTML = "<span class='die'>" + x + "</span><span class='die'>" + y + "</span><span class='big'>= " + (x + y) + "</span>"; logRoll("2d10", x + "+" + y + "=" + (x + y)); }
    else if(k === "100"){ var t = d10() % 10, u = d10() % 10, v = t === 0 && u === 0 ? 100 : t * 10 + u; o.innerHTML = "<span class='die'>" + t + "</span><span class='die'>" + u + "</span><span class='big'>= " + v + "</span>"; logRoll("1d100", v); }
    else { var h = d10(); o.innerHTML = "<span class='die'>" + h + "</span><span class='big'>&rarr; " + Math.floor(h / 2) + " naval units</span>"; logRoll("Naval moves", h + " → " + Math.floor(h / 2)); }
    Array.prototype.forEach.call(o.querySelectorAll(".die"), function(d){ d.classList.add("roll"); });
  });
};

/* =================== ABOUT =================== */
TABS.about = function(el){
  el.innerHTML = "<div class='card'><h2>About</h2><p>A table-side helper for <b>Red Strike</b>: a turn tracker, calculators for ground combat, air/naval combat and Special Forces/recon missions, the full living rulebook (June 2024) as searchable text with page scans, and the player aid (June 2021) cut into individual charts.</p>" +
    "<p>Every number in the calculators comes from the player aid and rules; the reasoning is shown under each result with links to the rule. If the app and the book disagree, the book wins.</p>" +
    "<h3>Install it</h3><ul><li><b>iPad / iPhone:</b> open in Safari, tap Share, then <i>Add to Home Screen</i>.</li><li><b>Android:</b> open in Chrome, menu, <i>Install app</i> (or <i>Add to Home screen</i>).</li><li><b>Windows:</b> open in Edge or Chrome and click the install icon in the address bar.</li></ul>" +
    "<p>Once installed it works offline. <button class='btn sm' id='offline'>Download everything for offline now</button> <span id='offMsg' class='small muted'></span></p>" +
    "<h3>Theme</h3><div class='row'><button class='btn sm' data-theme='auto'>Match device</button><button class='btn sm' data-theme='light'>Light</button><button class='btn sm' data-theme='dark'>Dark</button></div>" +
    "<p class='small muted' style='margin-top:14px'>Rules text and charts are from the Red Strike living rules and player aid; Red Strike is published by VUCA Simulations. This is an unofficial player tool. Version " + VERSION + ".</p></div>";
  el.addEventListener("click", function(e){
    var t = e.target.closest("[data-theme]"); if(t){ var v = t.dataset.theme; if(v === "auto") D.documentElement.removeAttribute("data-theme"); else D.documentElement.setAttribute("data-theme", v); store.set("theme", v); }
    if(e.target.id === "offline"){ var files = CH.map(function(c){ return "charts/" + c.id + ".webp"; }), i;
      for(i = 1; i <= 60; i++) files.push("pages/rules-" + (i < 10 ? "0" : "") + i + ".webp"); for(i = 1; i <= 12; i++) files.push("pages/aid-" + (i < 10 ? "0" : "") + i + ".webp"); for(i = 1; i <= 48; i++) files.push("pages/sb-" + (i < 10 ? "0" : "") + i + ".webp"); for(i = 1; i <= 5; i++) files.push("pages/err-0" + i + ".webp");
      var n = 0; $("offMsg").textContent = "Fetching " + files.length + " files…";
      Promise.all(files.map(function(f){ return fetch(f).then(function(){ n++; $("offMsg").textContent = n + " of " + files.length; }, function(){}); })).then(function(){ $("offMsg").textContent = "Done: " + n + " of " + files.length + " files saved for offline use."; }); }
  });
};

/* ---------- boot ---------- */
(function(){ var t = store.get("theme", "auto"); if(t === "light" || t === "dark") D.documentElement.setAttribute("data-theme", t); })();
show(store.get("tab", "turn"));
if("serviceWorker" in navigator && location.protocol !== "file:"){ window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").catch(function(){}); });
  var hadSW = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener("controllerchange", function(){ if(hadSW && !reloaded){ reloaded = true; location.reload(); } }); }
window.RSApp = {openRule: openRule, openChart: openChart, show: show};
})();
