window.CLEAR_CFG = {"p-combat": {"rows": ["[data-rm]"]}, "p-air": {}, "p-missions": {"outs": ["[data-mout]"]}};
/* Clear all button for calculator tabs. Shared by every Rules Desk: keep this block the same everywhere, only CLEAR_CFG differs per desk.
   CLEAR_CFG = {"<panel id>": {
     redraw: selector of a control that redraws the form when clicked (wipes old results before clearing),
     rows:   selectors of row-remove buttons; each list is cut back to one row,
     outs:   selectors of roll results to empty,
     dash:   selectors of roll results that show a dash when empty,
     sel:    {"<select id or selector>": neutral value} for selects whose first option isn't the neutral one,
     fresh:  true if the selects' built-in default is the neutral value (forms that don't remember their selects)}} */
(function(){
  "use strict";
  var FIELDS = "input:not([type=button]):not([type=submit]), select, textarea";
  function all(el, s){ return Array.prototype.slice.call(el.querySelectorAll(s)); }
  function fire(n){ ["input", "change"].forEach(function(t){ if(n.isConnected) n.dispatchEvent(new Event(t, {bubbles: true})); }); }
  function neutral(s, cfg){
    for(var k in cfg.sel || {}) if(s.id === k || (/\W/.test(k) && s.matches(k))) return cfg.sel[k];
    var o = cfg.fresh && all(s, "option").filter(function(x){ return x.defaultSelected; })[0] || s.options[0];
    return o ? o.value : "";
  }
  /* blank one field; true if it held anything */
  function blank(n, cfg){
    if(n.type === "checkbox" || n.type === "radio"){ if(!n.checked) return false; n.checked = false; }
    else if(n.tagName === "SELECT"){ var v = neutral(n, cfg); if(n.value === v) return false; n.value = v; }
    else { if(n.value === "") return false; n.value = ""; }
    fire(n); return true;
  }
  function clear(p, cfg){
    var b = cfg.redraw && p.querySelector(cfg.redraw); if(b) b.click();
    (cfg.rows || []).forEach(function(s){ for(var i = 0; i < 50; i++){ var r = all(p, s); if(r.length < 2) break; r[r.length - 1].click(); } });
    (cfg.outs || []).forEach(function(s){ all(p, s).forEach(function(o){ o.innerHTML = ""; }); });
    (cfg.dash || []).forEach(function(s){ all(p, s).forEach(function(o){ o.textContent = "\u2013"; }); });
    /* a field can redraw the form when it changes, so go round again until nothing is left to blank */
    for(var pass = 0, hit = true; hit && pass < 6; pass++){ hit = false; all(p, FIELDS).forEach(function(n){ if(n.isConnected && blank(n, cfg)) hit = true; }); }
    var f = p.querySelector(FIELDS); if(f) fire(f);
  }
  Object.keys(window.CLEAR_CFG || {}).forEach(function(id){
    var p = document.getElementById(id), cfg = window.CLEAR_CFG[id]; if(!p) return;
    var bar = document.createElement("div"), btn = document.createElement("button");
    bar.className = "clearbar"; bar.style.cssText = "display:flex;justify-content:flex-end;margin:0 0 8px";
    btn.type = "button"; btn.className = "btn"; btn.textContent = "Clear all"; btn.title = "Blank every box, untick every checkbox and remove the last result on this tab";
    btn.addEventListener("click", function(){ clear(p, cfg); }); bar.appendChild(btn);
    /* forms redraw themselves, so put the button back whenever that wipes it, and hide it when there is nothing to fill in */
    function place(){
      if(p.firstElementChild !== bar) p.insertBefore(bar, p.firstChild);
      var d = p.querySelector(FIELDS) ? "flex" : "none"; if(bar.style.display !== d) bar.style.display = d;
    }
    new MutationObserver(place).observe(p, {childList: true, subtree: true}); place();
  });
})();
