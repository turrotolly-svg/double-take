# Self-check results — Double Take

All checks below were run locally against the shipped files
(Node v24.22.1; game code itself only needs a desktop browser, and
`main.ts` targets Node 22+).

## 1. Syntax

Extracted both inline `<script>` blocks from `game/index.html` and ran
`node --check` on each: **OK, no syntax errors.**

## 2. No network

Scanned `game/index.html` for `http://`, `https://`, `fetch(`,
`XMLHttpRequest`, `WebSocket`, `<link`, `<img`, `localStorage`,
`@import`, external `url(...)`: **zero matches.** The game is a single
self-contained file (52.5 KiB: HTML + CSS + JS, procedural SVG scenes,
WebAudio-synthesized sound) and plays fully offline.

## 3. Headless logic tests (65/65 passed)

Loaded the pure data/logic script in a Node `vm` and tested the exposed
helpers (`window.__DOUBLETAKE__`):

- **5 levels**, 5/6/6/7/7 = **31 differences**, all inside the scene
  bounds, all with English + Chinese labels, pairwise spacing
  > 1.6× the click radius (no ambiguous clicks).
- **Scene identity:** for every level, base vs changed markup differs,
  drawing is deterministic, and flipping **each single difference**
  alone changes the scene — i.e. every difference is real, and because
  both panels come from one drawing function, nothing else can differ.
- **Perfect playthrough of all 5 levels wins** (found count, score =
  click points + time bonus, 3 stars for a clean run).
- Click tolerance: a click at 0.8× radius from a difference still hits;
  re-clicking an already-found spot is penalised, not double-counted.
- Wrong click: −50 pts, −5 s, combo reset. Combo scoring escalates
  100 → 110 → …; hints are limited per level (3/3/3/2/2), cost 30 pts
  and always target an unfound difference.
- Timer expiry = lost; a wrong click at low time also loses; clicks
  after game over are ignored. Stars degrade (1 wrong click → 2 stars).
- Difficulty progression verified: radius 48→44→42→38→34 px and clock
  150→140→135→130→125 s across the five levels.

## 4. Real-browser playthrough (headless Chromium via Playwright)

An automated player at 1280×720 opened the title, started level 1 and
played with real mouse clicks:

- Correct click on the changed panel: found 1/5, +100 pts, green rings
  appeared on **both** panels.
- Wrong click: score 100 → 50, combo reset, "✘ Not there! −50 pts, −5s".
- Hint button: golden rings on both panels, hint count 3 → 2.
- Clicked the remaining differences → **Level Clear card** (score 1195
  incl. +715 time bonus, best combo ×4, 1 wrong click), Next → level 2
  "Harbor at Dusk" 0/6.
- Pause/resume works; 中文 toggle switches level name and HUD
  （黄昏港口 / 💡 提示）.
- **Zero page errors** across the whole session; `scrollWidth/Height`
  equal the 1280×720 viewport (no scrolling) in every pose.
- Levels 2, 3 and 5 were also rendered and visually inspected: every
  difference is clearly visible (teal lighthouse stripe, coral sail,
  missing flag/crate, full moon, green scarf, dark window, pine star,
  vanished smoke, blue sled, golden lantern, sun sign, blue awning,
  ginger cat, dark bulb, teal drum, firework).

## 5. Screenshots

Real renders of the shipped game (headless Chromium, 1280×720) from
deterministic `?shot=title|play|garden|win` poses, palette-quantized:

| File | Size | Dimensions |
|---|---|---|
| `01-title.png` | 101 KiB | 1280×720 |
| `02-meadow.png` | 76 KiB | 1280×720 |
| `03-garden-hint.png` | 84 KiB | 1280×720 |
| `04-victory.png` | 101 KiB | 1280×720 |

All within this bounty's caps (≤ 256 KiB, long edge ≤ 1280).

## 6. `node main.ts`

Verifies layout, screenshot count (4), per-screenshot caps
(256 KiB / 1280 px long edge, read from the PNG IHDR), no external
references, no web storage, content counts (5 levels, 31 differences,
52.5 KiB single file), copies `game/` + `screenshots/` to `out/` with
0644/0755 modes, and writes `out/dossier.json` via the verbatim
official kit `vendor/makefun-game.ts` (`buildDossier`, sha256
`dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`,
verified after copy): **all checks passed, exit code 0.**

Re-verified after the final file rewrite for resubmission:
`node main.ts` still passes every check with exit code 0.
