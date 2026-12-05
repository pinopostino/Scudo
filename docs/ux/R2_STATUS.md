# Round 2 status (paused 2026-12-05)

Branch `ux/clarity-round2` (from `ux/clarity` at 22d88eb, the state of PR #10). The agent was stopped by the owner; this file records where it stopped so the work can resume.

## Done (committed, not yet in PR #10)

| Item | Commit | What |
|---|---|---|
| R1 | 243f8a0, b0ea069 | The Menu button has its own top band; 44 px on the phone; no longer covers the attack header |
| R2 | da796f7 | "Possibili:" lists the plain names (`pl`); the fallback too |
| R3 | 0e7a5ce | The briefing states the goal once ("... e ferma la fase 7: se passa, perdi comunque.") |
| R7 | 0bcef77 | The phone briefing's sticky bar no longer covers the last lines |
| R4 | db70e32 | Attack info panel: only the next action visible, the rest behind "Dettagli" |
| R5 | db70e32 | Joker slot hint only after the first shop |
| R6 | a231eaf, b0ea069 | Hand cards show the phases they fit ("fasi 3·5") |
| R8 (sim part) | 8e7d580 | `tests/sim.js` mirrors the real first shop (no upgrade in shop 1) |

SIMULATED (`node tests/sim.js`, greedy bot, Act I standard) after the sim change: campaign completed 39.9% -> 40.5%; M3 81.7 -> 83.6%, M4 57.5 -> 57.9%, M5 38.4 -> 38.0%, M6 48.1 -> 48.4%. Not playtest data.

## BLOCKER found by the lead before merging

With these commits, `index.html?autotest` no longer finishes:
- 1280x800: it stops after mission 1 (last log line: "missione 1 Valdoria: 110 x 4 = 440 su 350 ...") with no TIMEOUT line;
- 360x740 touch: no autotest log at all, and the page stops answering `page.evaluate` (main thread looks frozen).

Without them (PR #10 at 22d88eb) the full matrix passes (desktop and phone, IT and EN, Act I and Act II). So the cause is in these 8 commits. Suspects, to bisect first:
1. a231eaf / b0ea069 `js/game/cards.js` + `js/ui.js`: `makeBlue` sets `s._phtag` and calls `U.paintBlue(s)` again; `paintBlue` reads `s._ph`, which may not be set yet for hand cards.
2. db70e32 `js/game/core.js`: the info text is now wrapped in `<details>`; the joker slot is empty in mission 1; `js/autotest.js` may wait for one of these.
3. 243f8a0 / 0bcef77 CSS bands (less likely to freeze the page).

## Not started

- R8 game part: the HQ bonus "first refresh free" is wasted, because shop 1 has no refresh. Make it apply to the first shop that offers "Nuove offerte" (`js/game/shop.js`).
- `docs/ux/VERIFY_S1.md`: re-check of the 16 S1 findings of both audits.
- "Round 2" section in `docs/ux/FIX_PLAN.md`.

## How to resume

1. `git bisect` over 22d88eb..HEAD with `index.html?autotest` (desktop, then 360x740 touch) to find the commit that freezes it; fix it.
2. Full matrix: `?autotest` and `?autotest=act2`, 1280x800 and 360x740, IT and `&lang=en`; stops `tutorial`, `daily`, `codex`, `shop`, `event`, `boss&b=eclissi`; `node tests/check-data.js`, `node tests/check-i18n.js`.
3. R8 game part, VERIFY_S1.md, FIX_PLAN "Round 2" section.
4. Merge into `ux/clarity` and push to PR #10.
