---
topic: card design and balancing
status: done
sources:
  - https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder
  - https://magic.wizards.com/en/news/making-magic/new-world-order-2011-12-05
  - https://80.lv/articles/hearthstone-10-rules-of-great-design
  - https://arxiv.org/pdf/1907.01623.pdf
  - https://faculty.cc.gatech.edu/~riedl/pubs/zook-fdg15.pdf
  - https://rogueliker.com/balatro-interview/
  - https://saschb2b.github.io/game-mechanics/games/balatro/ (fan analysis, low weight)
---

## Key findings

- Slay the Spire tracks per-card pick rate, appearance in winning decks, and what the card was picked over; the team reports dashboards grew from three graphs to "at least 90". [evidence: https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder]
- Slay the Spire's outlier fixes were pattern-driven, not statistical: Dual Wield got a buff for low pick rate, data then showed infinite combos, and it was restricted to Skill cards. [evidence: https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder]
- Slay the Spire's stated limits: data shows what happens, not how it feels; a card change ripples through its archetype; data needs a specific question to be useful. [evidence: https://gamedeveloper.com/design/how-i-slay-the-spire-i-s-devs-use-data-to-balance-their-roguelike-deck-builder]
- Magic's New World Order (2011) did not remove complexity; it moved it. Commons had to justify any complexity ("If a common card is complex, it has to have a reason"), while uncommons could carry more. Complexity was split into comprehension, board, and strategic types, and strategic complexity was largely exempt because newer players can't perceive it. [evidence: https://magic.wizards.com/en/news/making-magic/new-world-order-2011-12-05]
- The NWO column gives no numeric cap on how many cards a common may affect; it judges each common individually and reserves part of the complexity budget for themes. [evidence: https://magic.wizards.com/en/news/making-magic/new-world-order-2011-12-05]
- Hearthstone's published rules include "Simplify" (remove anything that adds complication or exhaustion) and "Keep It Deep" (cut complexity but keep reasons to master the game). [evidence: https://80.lv/articles/hearthstone-10-rules-of-great-design]
- Hearthstone research ranks cards by how often a deck wins when it has them, then measures win-rate change from nerfing each card, and uses an evolutionary search toward 50% win rates. The paper warns one misbalanced card can disrupt the whole meta. [evidence: https://arxiv.org/pdf/1907.01623.pdf]
- MCTS agents of different skill levels can stand in for players to test a card game (Cardonomicon). [evidence: https://faculty.cc.gatech.edu/~riedl/pubs/zook-fdg15.pdf]
- LocalThunk describes balancing Balatro as an ongoing process, where most changes are one number (cost, rarity, or mult bonus). [evidence: https://rogueliker.com/balatro-interview/]
- Balatro's ceiling is set by how many multiplicative Jokers a run can chain, and some Jokers were nerfed after launch. This is a fan analysis, not a developer statement. [evidence: https://saschb2b.github.io/game-mechanics/games/balatro/]

## Patterns worth stealing

| Pattern | Seen in | Why it works | How it maps to Scudo |
|---|---|---|---|
| Complexity budget by tier | MTG NWO | Beginners need simple common-level text; complexity belongs where it is earned | Keep plain defense cards (the common tier) to a short rule; reserve multi-clause text for jokers |
| One-number tuning | Balatro | Small, reversible changes are easy to test and revert | Keep cost, points, and Molt bonus as single numbers in js/data.js; change one at a time and log it |
| Per-card usage dashboard | Slay the Spire | Pick rate and winning-deck share show dead and dominant cards | Log per-defense use rate and win rate when the card is in the deck, in sim and playtest |
| Leave-one-out sensitivity | Hearthstone paper | Isolates each card's real contribution | For each defense, run games with and without it and report the win-rate delta |
| Keep depth, cut complexity | Hearthstone rules | Easy start, reasons to master it | Cap the keyword glossary; each keyword must be used by at least one card |
| Multiplier-source audit | Balatro (fan analysis) | Runaway usually comes from a few multiplier sources stacking | List every Molt source; test the maximum stacked Molt the game allows |

## Anti-patterns / pitfalls

- Low pick rate read as "weak" without checking the card's win rate when chosen: buffs can create combos (Dual Wield).
- Changing one outlier card without checking its archetype: knock-on effects are documented.
- Balancing only against random play. Random bots understate human skill, so thresholds set this way (currently random wins at or below 14% from mission 2) may not transfer.
- Treating the dashboard as the whole truth: data cannot show feel. Pair it with a short tagged feedback form in playtests.
- Adding keywords or joker drawbacks faster than they can be tested.
- Citing fan analysis as developer intent. Only the Rogueliker and Slay the Spire pages are primary here.

## Actionable rules for Scudo

1. Fix a maximum character count for each card's text and add a check in js/autotest.js that fails when any card exceeds it.
2. Compute points per credit (p/c) for each defense; flag any card outside the median band you set, and record the band in the repo docs.
3. Require every defense to list at least one technique it stops, and every technique to be stopped by at least one defense. Make this an automated check.
4. Require every fallback pair (technique A, fallback B) to need two different defenses; fail the check otherwise.
5. Before any real playtest, re-run thresholds against a greedy bot (picks the best-scoring defense each turn) as well as the random bot. Do not change thresholds from random play alone.
6. For each defense, run at least 1000 simulated games with and without it and log the win-rate delta; flag cards with a delta outside 2 standard deviations of the mean.
7. Cap the maximum Molt a run can reach; test the stacked maximum and reject balance changes that exceed it.
8. Each debt joker must show net positive value in simulation only after its drawback is counted; test money gained minus drawback.
9. Each keyword must appear on at least one card; reject a keyword that appears on none.
10. Change one number per commit and log the before/after win rate in the design doc.
11. In real playtests, record per-card use rate, win rate when included, and a tagged comment on feel; review any card flagged in rule 6 before tuning.
