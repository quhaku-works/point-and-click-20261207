# LAST BEAM build notes

The offline adventure ships in `game/`. The 13 JavaScript files cover the room art, navigation, inventory, puzzles, dilemmas, clue ledger, Mara’s memories, and the four endings. The game source, static shell, and shot definitions total about 84 KiB. The two copied kit files matched their supplied SHA-256 hashes.

## Play-test

- The live browser run used mouse and keyboard controls across all three rooms and reached Ship Saved & Truth Proven at 05:00 with 6/6 clues, 4/4 dilemmas, 6/6 memories, and 40% lamp. `R` restored the opening watch. The screenshot replays and live game produced zero uncaught page errors and no external page requests.
- The blackout test reached 0% by opening the locker after nine waits. The dialogue pointed to the cellar furnace. Burning the torn log on the next turn restored the lamp to 20% after that turn’s 10-point cost.

## Screenshot replays

- **Cover** — Inspect and oil the locker → power the lamp → keep the log → match the page → open the chart box → wait → talk to Mara twice → select the prism and hover over the lens. The watch reads 04:10, 60% lamp, and 4/6 clues. Silas holds five items, with the log, prism, and flare visible in the frame.
- **Explore** — Inspect and oil the locker → power the radio → spot the SOS → wait twice → talk to Mara → select the log and hover over the furnace. The watch reads 04:00 and 40% lamp. Mara recalls Powered Radio.
- **Dialogue** — Oil the locker → power the radio → keep the log → spot the SOS → match the page at the desk. The watch reads 03:50 and 50% lamp. The live clue pill shows both REEF-4 and Channel 412 kHz. The chart box is still closed.
- **Result** — Match the page → open the chart box → fit the prism → inspect and oil the locker → power the radio → keep the log → burn the letter → tune the radio → spot the SOS and fire the flare → wait. The live 05:00 verdict is Ship Saved & Truth Proven with 40% lamp and all six clues, including the locker latch.

## Screenshot checks

I inspected all four 1280×800 browser-rendered PNGs and the encoded JPEGs at 768×480. Both characters, all three hotspots, the dialogue, and the inventory remain readable in each frame. No text collided at either size. The dawn ledger displays the live ending and all six tally rows.

The coordinator recaptured the final JPEGs in headless Chromium at 1280×800 with JPEG quality 88.

| Screenshot | Dimensions | Bytes |
| --- | --- | ---: |
| `1-cover.jpg` | 1280×800 | 185,716 |
| `2-explore.jpg` | 1280×800 | 176,434 |
| `3-dialogue.jpg` | 1280×800 | 173,187 |
| `4-result.jpg` | 1280×800 | 195,930 |

The workspace denied localhost binds and blocked the specified Chrome executable during startup. I played from `file://` using Chromium Headless Shell 143. Its screenshot compositor timed out, so I exported the live pages through the browser’s print renderer at 1280×800. A local compatibility shim let the shell start without its unused broker’s usual socket shutdown. The game and dossier have no dependency on the shim or verification harness.

## Packaging

`node --check` passed for all 13 game scripts. Two runs of `MAKEFUN_OUTPUT_DIR=out node main.ts` on Node 24.22.1 produced byte-identical `out/game/`, `out/screenshots/`, and `out/dossier.json`. Both runs used the 993-entry and 48 MiB caps. Guard tests confirmed that protected paths, symlink aliases, source trees, and unexpected files in an output tree are refused before cleanup. A verified prior build was replaced successfully.

Dossier SHA-256 `9785e781f9c63c440159bcb3191dd0bc0e02693e5091fc3d9b03f8ac33e5b18f`.

## R2 — Cover focal contrast + pill text size

Single variable: **cover focal contrast + pill text size** (numeric/color edits in `game/src/scene-renderer.js` and `game/index.html` only; all logic, text, layouts, dawn sky, lens geometry/glow, and other files frozen).

### Final values

- **Fresnel beam contrast (`game/src/scene-renderer.js`, lantern night only)**
  - Unrepaired beam strength: `.68` (`night.fixedPrism ? 1 : .68`; repaired remains `1`).
  - Night sky gradient (`!dawn`): `['#0a1324', '#16283a', '#263e4d', '#546468']` (dawn array unchanged).
  - Night beam polygons (`!dawn`; dawn keeps R1 arrays):
    - outer: `['#faca618c', '#f8bf5c5e', '#ffc56414']`
    - middle: `['#fff2abb8', '#ffd67b7d', '#edba4f2e']`
    - core: `['#fff8d2eb', '#ffe0929c', '#ffdd6c42']`
- **Character silhouette separation (`game/src/scene-renderer.js`)**
  - Per-room rim colors: lantern-night `'#ffe49e'`, cellar `'#f0ad6e'`, dawn `'#f2c882'`, desk `'#c4f2e8'`.
  - Keeper coat stops: `0: '#5e6b64'`, `.40: '#16232a'`, `1: '#070c12'`; coat outline `'#060b10'` (`4.5`); collar highlights `'#3d4c4e'` / `'#687870'`; left rim `[-18,-155, -49,-144, -59,-124, -57,-82, -46,-45]` (`4`); hat brim seam `'#ffeaad'` (`3.5`).
  - Mara wool stops (tuned within +10% per-channel allowance from `#365d63`/`#5c8586`/`#1c3742` to pass G3 across resamplers): `0: '#426a70'`, `.36: '#6b9495'`, `1: '#25404b'`; hood stops `0: '#6e9b95'`, `.46: '#3a6a70'`, `1: '#1d343c'`; cloak outline `'#09131a'` (`4.5`); hood left rim (`3.5`) and cloak left rim `[-19,-145, -42,-131, -53,-107, -54,-62, -64,-22]` (`3.5`).
- **Pill text size (`game/index.html`, existing selectors only)**
  - `#cursor-pill, #clue-pill`: `font-size: 28px; line-height: 32px; padding: 8px 18px; border: 2px solid #e0c382;` (`#clue-pill` keeps `border-color: #d1ffee`).
  - `#speech`: `padding: 9px 33px 8px;` (`height: 105px`).
  - `#speech-meta`: `height: 40px;`.
  - `#memory-pill, .choice-recall`: `font-size: 28px; line-height: 1.05; padding: 4px 13px;`.

### Gate measurements (768×480 Rec.709 luminance)

- **G1 (beam contrast)**: ΔL = `+42.15` (right `98.55` − left `56.40`; target `+28` to `+60`); right mean R `97.31` > B `90.68` — **PASS**.
- **G2 (focal hierarchy)**: `L_lens = 178.48` (≤ 215), `L_core = 147.98`, `L_sky = 62.98`; `L_lens − L_core = 30.50` (≥ 15), `L_core − L_sky = 85.00` (≥ 55) — **PASS**.
- **G3 (silhouettes)**: `L_mara = 68.45`, `L_bg_right = 46.66`, `L_keeper = 42.06`; (a) `mara − bg_right = +21.79` (≥ +20), (b) `mara − keeper = +26.39` (≥ +25), (c) keeper left-edge 95th percentile = `232.21` (≥ 125) — **PASS**.
- **G4 (result non-contamination)**: 4-result dawn sky mean luminance `136.77` vs R1 `136.77` (`ΔL = +0.00`, target `|ΔL| ≤ 3`) — **PASS**.
- **G5–G6 (visual & pill checks)**: Inspected all four 1280×800 captures, 768×480 cover resize, and contact sheet; zero pill wrapping or collisions, clear beam and character silhouettes, all four required elements present in every shot — **PASS**.
- **G7 (build & play-test)**: `node --check` passed on all 13 `game/src/*.js` modules; two builds (`MAKEFUN_OUTPUT_DIR=/tmp/lb-out1` and `/tmp/lb-out2`) exited 0 with byte-identical `dossier.json` and output trees; headless Chrome play-test without `?shot=` walked all three rooms, used hotspots/items, reached and resolved the Valve Route dilemma, and logged 0 uncaught/console errors — **PASS**.

### R2 Screenshots (headless Chrome 1280×800, JPEG quality 88)

| Screenshot | Dimensions | Bytes |
| --- | --- | ---: |
| `1-cover.jpg` | 1280×800 | 191,270 |
| `2-explore.jpg` | 1280×800 | 181,531 |
| `3-dialogue.jpg` | 1280×800 | 176,002 |
| `4-result.jpg` | 1280×800 | 196,829 |

R2 Dossier SHA-256 `42b6a17712007e040e3e376290ff90e66a6b76a512c07942aa908eb857c54f44`.
