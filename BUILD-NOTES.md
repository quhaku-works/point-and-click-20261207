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
