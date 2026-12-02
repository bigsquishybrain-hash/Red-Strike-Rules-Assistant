# Red Strike Rules Assistant

An unofficial table-side helper for **Red Strike** (VUCA Simulations). One app for iPad, Android phones and Windows PCs: it is an installable web app (PWA) that works offline once installed.

## What's in it

- **Ask** - ask a rules question in plain English; answers cite the rules in play (Standard/Advanced and optional rules you ticked), the errata and the Scenario Book. Uses Claude inside the Claude app, or your own Anthropic API key on GitHub Pages.
- **Turn** - Game Turn tracker through all six stages (Strategic, Administrative, three Action Stages, End), with who-does-what, rule links, chart links and dice for naval moves and nuclear release.
- **Ground Combat** - full odds calculator: armor/other CS, combat formations (AC/HA/DA, HD/DD), supply, terrain (TEC), artillery, CAS, battle-hardened, chemical shifts, GCRT column and DRM, then the CRT with troop-density extra hits. Shows its working with links into the rules.
- **Air & Naval** - Air/Naval Combat Resolution Track with ECM for air-air, ground-air, air-ground, air-naval, naval and mines.
- **Missions** - Tactical Withdrawal, Repulse, Recon (and casualty checks), Special Forces raids, Airmobile/Paradrop landings.
- **Rules** - the June 2024 living rules as searchable text (336 sections) with every `[x.y]` cross-reference clickable, plus scans of every page.
- **Charts** - 53 charts snipped from the player aid plus the Feb 2024 terrain chart sheet. Charts open in a floating window you can drag, resize and zoom.
- **Scenarios** - the June 2024 Scenario Book: exercise, battle and campaign scenarios, rules examples and play-throughs, with page scans.
- **Rules in play** - Standard / Advanced checkboxes (Advanced = sections 21-29, 8.3.1, 12.5, 13.1; 13.2 is Standard only) and per-rule toggles for the section 30 optional rules. The March 2024 errata is shown on the rules it touches (it is already folded into the June 2024 living rules).
- **Dice** - 1d10, 2d10, 1d100 and the naval-move roll, with a log.

If the app and the book disagree, the book wins. Ratios between 1-1 and 2-1 use the 1.5-1 column from 1.25:1 up; that is an interpretation of 15.5.4 and is flagged in the app.

## Install

Open the site (GitHub Pages: `https://bigsquishybrain-hash.github.io/red-strike-rules-assistant/`), then:

- **iPad / iPhone**: Safari > Share > *Add to Home Screen*.
- **Android**: Chrome > menu > *Install app*.
- **Windows**: Edge or Chrome > install icon in the address bar (or menu > *Apps* > *Install*).

Open it once while online; after that it runs offline. The About tab has a button to pull every page scan down at once.

The site is served from the repo root (GitHub Pages: deploy from branch `main`, folder `/ (root)`). To run it locally: `python3 -m http.server` and open http://localhost:8000.

## Rebuilding from the PDFs

Needs Python 3, Pillow and poppler-utils.

```
python3 tools/build_rules.py RS_Rules_Living.pdf          # data/rules.js
python3 tools/build_images.py RS_Player_Aid.pdf RS_Rules_Living.pdf   # charts, pages, data/charts.js
python3 tools/build_extra.py RS_Scenario_Book.pdf RS_Errata.pdf RS_Terrain_Chart.jpg   # data/extra.js, scenario/errata scans, terrain chart
python3 tools/make_sw.py                                   # sw.js offline cache list (run after any change)
```

Chart crop boxes live in `tools/charts.json` (100 dpi page coordinates). The sequence of play is hand-written in `data/sop.js`.

## Legal

Red Strike, its rules and charts are (c) VUCA Simulations. This is a fan-made player aid with no affiliation; the rules text and charts are the publisher's freely downloadable living rules and player aid.
