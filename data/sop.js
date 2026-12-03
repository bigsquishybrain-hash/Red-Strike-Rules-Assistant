/* Sequence of play for one Game Turn, from rules [3], [5]-[9], [19] and the player aid's Action Stage summary.
   Each step: t = what to do, r = rule refs, c = chart ids, who = "both" | "init" | "react" (who acts). */
window.RS_SOP = [
 {id:"strat", n:"1", name:"Strategic Stage", r:["6"], c:["strategic-stage"], steps:[
  {t:"World Opinion: award VPs for the WO marker's position (1 VP at position 3, 2 VP at position 6; max 2 per GT).", r:["6.1","20.4.4"], c:["victory-points"]},
  {t:"Initiative Determination: check the Battles Won marker. On 0 the Initiative stays; otherwise it goes to the side the marker favours. Flip the Initiative Player marker if it changes.", r:["6.2","15.5.6"]},
  {t:"Reset the Battles Won marker to 0.", r:["6.2"]},
  {t:"Cards (optional rule): each player draws two cards and plays each as an event or for supply.", r:["30.23"], opt:1},
  {t:"Assessing Reinforcements: place ground reinforcements in their entry/setup hexes, air reinforcements on a friendly air base (they count as having used 1 sortie), POMCUS arrivals per the scenario. Apply card effects, sunk convoys and interdicted WP supply lines.", r:["6.3","12"], c:["convoys","convoy-cargo"]}
 ]},
 {id:"admin", n:"2", name:"Administrative Stage", r:["7"], c:["administrative-stage"], steps:[
  {t:"Unit Assignment Phase: both players simultaneously assign modes. Ground units are Frontline or Reserve (Reserve limited by HQ capacity).", r:["7.1.1","15.2"], c:["hq-command-ranges"]},
  {t:"Naval units: At Sea or In Port.", r:["7.1.2","17.2"]},
  {t:"Air units: Interception or Offensive mode (not EWDA, CAP, EAB or FOB units). Place EWDA units in any controlled hex (no interception, no SP cost). Place CAP missions per [16.4.3.6].", r:["7.1.3","16.3","16.2.1","16.4.3.6"], c:["offensive-air-missions","interception-air-missions"]},
  {t:"Supply Phase: check the supply state of every ground unit and installation by tracing a Line of Supply. Mark OOS in 1 GT / OOS; remove markers from units found In Supply. Free of SP cost.", r:["8.1","8.2","8.3"]},
  {t:"Add Supply Points for the GT (NATO: map edges, ports and convoys In Port; WP: each unbroken Line of Communication). At 0 SP a side can launch no air missions, no hasty/deliberate formations, no repairs.", r:["8.5","8.6","21.2"], c:["supply-with-cards","supply-without-cards","supply-point-costs"]},
  {t:"Weather Phase (only if cards or the optional Weather rule call for it).", r:["7.2","30.14"], opt:1}
 ]},
 {id:"as1", n:"3", name:"First Action Stage", sub:"Initiative Frontline Offensive", r:["9.1"], c:["action-stage-1"], steps:[
  {t:"Each player rolls 1d10 and halves it: that many naval units may spend MPs this Action Stage.", r:["9.1.1"], dice:"half"},
  {t:"First Initiative Segment, Initiative Player: Frontline-mode LRMU may fire missiles; Frontline ground units move; Special Forces missions; Offensive-mode air units fly missions; CAP; air recce; naval units move & fight.", r:["9.1.1.1","11","16.4"], who:"init", c:["other-mp-costs","terrain-effects","ezoc"]},
  {t:"Reaction Player responds: Interception-mode air units intercept; CAP; naval units intercept and defend.", r:["9.1.1.1","16.4.3.5"], who:"react"},
  {t:"First Reaction Segment, Reaction Player: Reserve-mode LRMU may fire; Reserve-mode ground units move; Special Forces; Offensive air missions; CAP; air recce; naval move & combat.", r:["9.1.1.2"], who:"react"},
  {t:"Initiative Player responds: intercept with Interception-mode air; CAP; naval intercept and defend.", r:["9.1.1.2"], who:"init"},
  {t:"First Combat Phase: the Initiative Player declares one ground combat at a time. The Reaction Player flies CAS (and CAP), then the Initiative Player flies CAS (Intercept-mode units may intercept). Resolve, then declare the next.", r:["9.1.2","15.5","16.4.3.12"], who:"init", calc:"combat", c:["ground-combat-steps","crt","gcrt","cfet"]}
 ]},
 {id:"as2", n:"4", name:"Second Action Stage", sub:"Initiative Reserve Exploitation", r:["9.2"], c:["action-stage-2"], steps:[
  {t:"Each player rolls 1d10 and halves it for naval units able to move.", r:["9.2.1"], dice:"half"},
  {t:"Second Initiative Segment, Initiative Player: Reserve-mode LRMU may fire; Reserve-mode ground units move; Special Forces; Offensive air; CAP; air recce; naval move & combat.", r:["9.2.1.1"], who:"init"},
  {t:"Reaction Player responds: intercept, CAP, naval intercept and defend.", r:["9.2.1.1"], who:"react"},
  {t:"Second Reaction Segment, Reaction Player: Reserve-mode LRMU may fire; Reserve-mode ground units move; Special Forces; Offensive air; CAP; air recce; naval move & combat.", r:["9.2.1.2"], who:"react"},
  {t:"Initiative Player responds: intercept, CAP, naval intercept and defend.", r:["9.2.1.2"], who:"init"},
  {t:"Second Combat Phase: Initiative Player declares combats (units that attacked in the First Combat Phase may attack again if still adjacent). Reaction CAS first, then Initiative CAS.", r:["9.2.2","15.5"], who:"init", calc:"combat", c:["ground-combat-steps","crt"]}
 ]},
 {id:"as3", n:"5", name:"Third Action Stage", sub:"Reaction Player Counteroffensive", r:["9.3"], c:["action-stage-3"], steps:[
  {t:"Each player rolls 1d10 and halves it for naval units able to move.", r:["9.3.1"], dice:"half"},
  {t:"Third Reaction Segment, Reaction Player: any LRMU may fire; ground units not yet moved may move; Special Forces; Offensive air; CAP; air recce; naval move & combat.", r:["9.3.1.1"], who:"react"},
  {t:"Initiative Player responds: intercept, CAP, naval intercept and defend.", r:["9.3.1.1"], who:"init"},
  {t:"Third Initiative Segment, Initiative Player: Reserve-mode LRMU may fire; Reserve-mode ground units move; Special Forces; Offensive air; CAP; air recce; naval move & combat.", r:["9.3.1.2"], who:"init"},
  {t:"Reaction Player responds: intercept, CAP, naval intercept and defend.", r:["9.3.1.2"], who:"react"},
  {t:"Third Combat Phase: the Reaction Player declares combats (any of his units may). Initiative CAS first, then Reaction CAS.", r:["9.3.2","15.5"], who:"react", calc:"combat", c:["ground-combat-steps","crt"]}
 ]},
 {id:"end", n:"6", name:"End Stage", r:["19"], steps:[
  {t:"End of the game? Check automatic victory and the scenario length.", r:["19.1","20.1"]},
  {t:"Check Victory Conditions.", r:["20"], c:["victory-points"]},
  {t:"Repair: airports/air bases 2 SP per hit (max 1 per GT each), air units 1 SP per hit (max 1; repaired units sit out next GT), WP LOC 2 SP per hit.", r:["19.2"], c:["supply-point-costs"]},
  {t:"Clear 'moved' markings.", r:["19"]},
  {t:"Flip air units on FOB and EAB markers to their front side.", r:["19","16.1.1","16.1.3"]},
  {t:"Reset air units on air base displays to the highest sortie space (mind capacity and hits).", r:["19","16.1.2"]},
  {t:"Check for Fallout, then flip Nuclear Attack markers to Nuclear Contamination.", r:["18.2.4","18.2.3"]},
  {t:"Roll 2d10 for nuclear release and political authorization.", r:["18.2"], dice:"2d10"},
  {t:"Reset the Theatre Transport, Amphibious and Air/Para Combat Transport, Available Recce (GT) and Railroad Capacity markers.", r:["11.4.1","11.4.2","16.4.3.16","11.1.1"], c:["transport"]},
  {t:"Remove Interdiction markers (an HQ in an interdicted OpMap hex may pay 2 SP to remove it).", r:["11.1.3"]},
  {t:"Remove CAP markers; CAP air units return to base.", r:["16.4.3.6"]},
  {t:"Advanced game: FEBA hits, naval Undetected markers, submarine re-hiding, LOC repair, reset Available SF (GT).", r:["25","24","19.2","28.2"], opt:1},
  {t:"Optional rules: fallout/contamination, Refugees, SSBN hiding, LRMU replenishment (4 SP).", r:["30.4","30.8","30.12","30.19"], opt:1}
 ]}
];
