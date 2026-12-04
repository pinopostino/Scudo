# Sprint 1 report

Sprint 1 ran on branch `ai/kb-and-team-setup` and covered roadmap items R-01 to R-05. No scoring rule, threshold or card number was changed.

## What changed

| Item | Change | Files |
|---|---|---|
| R-01 | `node tests/check-data.js` checks the content in `js/data.js` and exits non-zero on failure:<br>• every defense stops a real technique, and every technique has a stopper;<br>• every technique/fallback pair in a mission can be stopped by two different defenses;<br>• no key is duplicated;<br>• ATT&CK id format;<br>• text length. The length limits are provisional. | `tests/check-data.js` |
| R-02 | `node tests/sim.js` is a headless simulator.<br>• It plays seeded games with a random bot and a greedy bot, for isolated missions and for full campaigns with shop and jokers.<br>• It also prints a leave-one-out table per defense.<br>• It asserts 4 hand-computed scoring cases at startup. | `tests/sim.js`, `tests/README.md` |
| R-03 | Design docs now match the game:<br>• mission thresholds;<br>• win rule (phase 7 must be blocked);<br>• SOC cost and the Silenzioso boss rule;<br>• costs and points of Segmentazione, DLP and Filtro email;<br>• which techniques Threat intelligence, EDR and Allowlisting stop;<br>• fallback scoring;<br>• the ten rules;<br>• debt jokers in the shop;<br>• title screen. | `docs/design/*`, `docs/CONCEPT.md` |
| R-04 (reduced) + R-14 | The `?playtest` export adds:<br>• time per mission and campaign time;<br>• deck, placed and blocking defenses;<br>• jokers;<br>• SOC analyses;<br>• per-defense use counts.<br>No in-game questionnaire was added, because the protocol already runs the pre/post test on paper. Old saves still load. | `js/game/{core,boot,prep,cards,attack,end}.js`, `docs/playtest/README.md` |
| R-05 | The rolling Copertura/Molt/Difesa counters already existed. What is new is a one-time ring and sound when Difesa first reaches the threshold, using only transform and opacity, with a fade under reduced motion. A `--dur-count` token was added. | `js/game/attack.js`, `css/base.css`, `css/finale.css` |

## Checks

- `index.html?autotest` reached `COMPLETATO` at 1280×800 and at 360×740 (touch), with no console errors.
- A save with the new fields removed, loaded on a phone viewport, resumed the attack with no errors.
- The threshold ring renders correctly at 360 px.
- `node tests/check-data.js` gives OK on all checks.

The agent first wrote check 3 as "no single defense may stop both techniques". That contradicted the game, which deliberately teaches that one control covering both is a single point of failure ("Ripiego passato", `js/game/attack.js`). Check 3 was rewritten to require two different defenses.

## Metrics (SIMULATED, not player results)

`node tests/sim.js`, 1000 games per mission and bot, seed 20260101. The win rates are for isolated missions.

| Mission | Goal | Random bot | Greedy bot |
|---|---|---|---|
| M1 Valdoria | 350 | 38.9% | 100.0% |
| M2 San Brivio | 300 | 23.6% | 54.2% |
| M3 Altamare | 450 | 16.4% | 82.6% |
| M4 Lumera | 450 | 8.6% | 54.4% |
| M5 Monteluce | 550 | 3.3% | 30.4% |
| M6 Rocca Ardenza | 250 | 5.8% | 44.5% |

In full campaigns, the greedy bot completed the campaign in 41.9% of runs and the random bot in 0.1%.

Limits of the simulator:
- The random bot only makes legal placements, so it is stronger than the script that originally set the thresholds. The numbers are not comparable with the README's "about 14%".
- The greedy bot is a heuristic, not an optimal player.
- Debt jokers, selling and shop refresh are not modelled.

Red flags the simulator reports, to review **after the playtest** under R-20 and R-21:
- The greedy bot wins every isolated M1.
- The random bot wins more than 14% of M2 and M3.
- M2 is harder than M3 for the greedy bot, although its goal is lower.
- Backup and DLP stand out in the leave-one-out table.

## Next 5 items

1. **R-06:** check that the quiz never blocks the ending, and add a skip if it does.
2. **R-08:** time to first play under 60 s on a phone: skip for the cutscene and rules window, remembered.
3. **R-11:** audit tap targets at 360 px.
4. **R-12:** reword joker texts to one trigger and one effect, without changing the coded effects.
5. **R-16:** update the playtest protocol with the new export fields and the per-mission timing.
