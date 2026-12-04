# Roadmap

Sorted by impact/effort (gap ids refer to docs/GAP_ANALYSIS.md). Tag `now` = no scoring, threshold or card-number change; `after playtest` = waits for the 5-8 student playtest (agreed plan). Every item must keep `?autotest` ending with COMPLETATO on desktop and at 360x740, and the save key `spezza-la-catena-v1` unchanged. "Verify" = check the code first; if already satisfied, close the item.

## Sprint 1 (top 5 `now` items)

| ID | Title | Owner | File area | Acceptance criterion | Gap | Tag |
|---|---|---|---|---|---|---|
| R-01 | Data integrity checker | qa-playtester | tests/ | `node tests/check-data.js` loads js/data.js in a vm context and exits non-zero if: a defense stops no technique; a technique has no stopper; a mission pool pair (technique, fallback) in one phase cannot be stopped by two different defenses; a key is duplicated; a card `d`/`e` text exceeds the documented max length; a TECH id does not match `T\d{4}(\.\d{3})?` | G2 | now (Sprint 1) |
| R-02 | Headless balance simulator | balance-sim | tests/ | `node tests/sim.js` runs N seeded games per mission with a random bot and a greedy bot (best points per credit), prints win rate per mission and per bot, plus leave-one-out win-rate delta per defense; output labelled SIMULATED; results are reproducible with a fixed seed; scoring logic is cross-checked against 3 hand-computed cases from js/game/ | G1, G16 | now (Sprint 1) |
| R-03 | Sync design docs with js/data.js | game-designer | docs/ | Every number in docs/design/03 (goals, reserves, known phases, boss rules, costs/points) equals js/data.js, or the doc states the code rule that rescales it; goal non-monotonicity (M1 vs M2, M6) is explained in one paragraph | G3, G4 | now (Sprint 1) |
| R-04 | Pre/post self-assessment and timing in export | gameplay-engineer | js/game/ | A 4-item questionnaire (one per LO) can be answered before M1 and after the quiz, same items both times, stored locally; `?playtest` export contains time per mission and both answer sets; skippable; autotest still ends COMPLETATO | G5 | now (Sprint 1) |
| R-05 | Score payoff animation | frontend-animator | js/ui.js | Each scored block rolls Copertura and Molt digits, then shows the product; a distinct visual when the threshold is crossed; transform/opacity only, no Layout events in a DevTools trace; under reduced motion it becomes a fade/colour flash | G8 | now (Sprint 1) |

## Backlog

| ID | Title | Owner | File area | Acceptance criterion | Gap | Tag |
|---|---|---|---|---|---|---|
| R-06 | Quiz never gates the ending | gameplay-engineer | js/game/ | Verify; a "Salta" action reaches the final summary/end state without answering; campaign completion flag does not depend on score | G6 | now |
| R-07 | Share result button | gameplay-engineer | js/game/ | One tap copies a text summary (mission, score, phase reached) to the clipboard, with a fallback when `navigator.clipboard` is unavailable on file:// | G9 | now |
| R-08 | Time to first play | gameplay-engineer | js/game/ | A measured run on a phone shows load to first card played under 60 s with cutscene and rules window skipped; skip is one tap and remembered | G7 | now |
| R-09 | Easing/duration token block | frontend-animator | css/ | All animation durations/easings used by cards, fx and cutscenes come from CSS custom properties in one block; values unchanged on first pass (tune after playtest) | G10 | now |
| R-10 | Reduced-motion listener for JS fx | frontend-animator | js/fx.js | Verify; toggling the OS setting while running cancels particles/shake without reload | G11 | now |
| R-11 | Tap-target audit at 360 px | qa-playtester | css/mobile.css | Every card, button and chip is at least 44x44 px in a 360x740 viewport, listed in a checklist run | G14 | now |
| R-12 | Joker text: one trigger, one effect | card-designer | js/data.js | Joker `e` strings reworded without changing the coded effect; each has one trigger and one effect; max length from R-01 respected | G15 | now |
| R-13 | Molt stacking and debt-joker audit | balance-sim | tests/ | Report (labelled SIMULATED) of the maximum stacked Molt and of net funds of Shadow IT / Sistema legacy after the drawback; no number is changed | G17, G18 | now |
| R-14 | Pick and use-rate logging | gameplay-engineer | js/game/ | `?playtest` export lists per defense and joker: in deck, placed, blocked; per run | G19 | now |
| R-15 | Instructor note per mission | narrative-designer | docs/ | One short note per mission: objective, discussion questions, real incident source; no results claimed | G21 | now |
| R-16 | Playtest protocol update | qa-playtester | docs/playtest/ | Protocol includes a novice with pre/post items, tagged feel form, per-mission time; future tense only | G5 | now |
| R-17 | Animation performance pass | frontend-animator | js/ui.js | Batch rect reads before writes; will-change only between play and `finish`; no task over 50 ms in a trace of one full attack; recorded on a mid-range Android | G12 | now |
| R-18 | Colourblind-safe states | frontend-animator | css/ | Copertura, threshold and block states also differ by icon/shape/text, checked with a colourblind simulation | G13 | now |
| R-19 | Briefing under 60 words | game-designer | js/data.js | Briefing `brief` text plus on-demand profile; word count of the visible briefing under 60; decided from playtest observations | G7 | after playtest |
| R-20 | Retune thresholds | balance-sim | js/data.js | Goals changed only with playtest data plus R-02 output; M2 not harder than M3; one number changed per commit with before/after win rate logged | G4 | after playtest |
| R-21 | p/c outlier review (DLP) | card-designer | js/data.js | Cards outside the median p/c band (set in docs) reviewed with leave-one-out delta from R-02 and playtest use rate | G16 | after playtest |
| R-22 | Hint with score penalty | gameplay-engineer | js/game/ | Optional hint costs points, each use logged in the export | G20 | after playtest |
| R-23 | Lighter mission 1 | game-designer | js/data.js | M1 winnable with one card per phase and no joker (simulated and observed); at most one new mechanic shown | G7 | after playtest |
| R-24 | Story/standard difficulty and replay screen | game-designer | js/game/ | Optional separate screen; campaign unchanged; no permanent power boosts | G20 | after playtest |
| R-25 | itch.io page, capsule, single CTA | game-designer | docs/ | Capsule readable at about 120x45 px; CTA shown once after mission 1; no login or payment | G22 | after playtest |
