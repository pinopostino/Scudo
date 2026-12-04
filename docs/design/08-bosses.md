# 08 - Boss signature mechanics (Scudo 3.0)

Status: implemented, **to tune after playtest**. All win rates below are SIMULATED (`node tests/sim.js --n 300`, greedy bot, seed 20260101), not player data. Code: `js/game/bosses.js`, `css/bosses.css`; hooks in `attack.js` (`startTurn`) and `cards.js` (`dropOn`). Off in `?playtest`; respects reduced motion. Each boss keeps its old rule and gets one extra mechanic, shown in an intro card (with a one-line real-world rationale), in the in-play bar under the foe name, and in the briefing and debrief.

| Boss | Mission | Mechanic | Real-world rationale (ATT&CK) |
|---|---|---|---|
| Operazione Eclissi | Act I M6 | Each turn one phase 1-6 with no defense placed is "switched off": no new defenses on it until next turn (never phase 7). Eclipse disc slides over the column. | T1562 Impair Defenses |
| Gru Cenerina | Act I M5 | From turn 2, one revealed card of an unresolved phase flips face down again. | T1070 Indicator Removal, living off the land |
| I Sussurri | Act II M4 | Each turn one non-free defense in hand is "tired": +1 credit this turn (red +1 badge). | T1621 MFA Request Generation, Uber 2022 |

## Simulation (SIMULATED, greedy bot, 300 games)

Modelled in `tests/sim.js` (`--no-bosses` reproduces the baseline). The bot only places on the current turn's phases, so Eclissi hits it harder than a human who pre-places defenses; Sussurri is mild for the bot (it plays cheap cards).

| Measure | Before | After |
|---|---|---|
| Act I campaign completion | 41.0% | 36.7% |
| Act I M5 Gru, in campaign | 39.5% | 37.7% |
| Act I M6 Eclissi, in campaign | 51.2% | 46.4% |
| Act I M5 isolated | 27.0% | 26.3% |
| Act I M6 isolated | 46.0% | 43.7% |
| Act II campaign completion | 36.3% | 37.0% |
| Act II M4 Sussurri, in campaign | 37.6% | 38.3% |
| Matrix, Standard threat 0 no HQ (campaign) | 43.7% | 40.7% |

No mission dropped by more than 10 points, so no softening. Sussurri is within noise for the bot: consider +2 cost on a second card after playtest if students find it trivial. Random-bot numbers stay near 0-8% either way.

## Open points
- A saved attack resumed from storage restarts the boss effect on the next turn (state is not in the save).
- Tuning knobs: Eclissi eligible phases, Gru number of flips, Sussurri number of tired cards.
