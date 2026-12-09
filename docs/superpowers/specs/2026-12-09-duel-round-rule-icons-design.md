# Duel: fairer round rule, technique icons for the defender, chain tiles on desktop

Status: short design, decided with Pietro on 2026-12-09. Extends `docs/design/10-duel.md`.

## Why

- The defender wins a round as soon as one phase is blocked with no reserve. Pietro finds this too easy for the defender, so the rule needs to be fairer.
- In the campaign the defender sees the technique icons of each phase while choosing the deck (opponent profile). In the duel there is only the clue text.
- On a PC the attacker's chain strip shows mini cards that are too small to read: the art is squashed, the names overlap and the dashed line runs through the cards.

## Approaches (round rule)

| | Rule | Trade-off |
|---|---|---|
| A | Defender wins with at least 3 of 7 phases blocked | Simple, but phase 7 counts like any other phase |
| **B (chosen, Pietro's variant)** | Defender wins if they block **phase 7 plus at least one other phase**, **or** if they block **at least 3 phases** | Close to the campaign ("stop phase 7"), with a minimum so that a lone phase 7 block is not enough |
| C | Attacker has 2 "lives": round ends at the second break | Keeps "break the chain", but is harder to read |

## Design

1. **Round rule.** The attack always plays all seven phases: blocking a phase no longer ends the round. A phase counts as blocked only if its result is `ok`; a phase with a reserve is `ok` only when the reserve is blocked too, as today. The defender wins if `blocked(7) && blockedOthers >= 1` or `blocked >= 3`, otherwise the attacker wins. The numbers live in `G.DUEL` (`winBlocks: 3`, `winWith7: 1`), labelled "to tune at the playtest". The pure rule is `G.duelRules.defenderWins(result)`, covered by `tests/check-duel.js`, and `js/game/end.js` uses it instead of `result.includes('ok')`.
2. **Text that follows the rule.** The brief, the clue box, the mission note and the round result say the new rule. The round result shows the count ("3 fasi bloccate", "fase 7 fermata"). *Claude's call:* a small counter on the table, "Bloccate 0/3 · Fase 7", so the defender can see how close they are.
3. **Technique icons.** Under each clue in the deck-choice recap, add the icons of **every technique that phase can hold in the duel** (all of `G.TECH[p]`, both acts, usually 3-6). This does not give the chain away: the defender has to work out from the clue which icon is the right one. The behaviour is the same as the campaign profile chips: tap opens the simulation, hover highlights the cards that stop it.
4. **Chain tiles on desktop.** The strip uses the icon tile (big icon on a light tile, red border) on every screen size, with the technique name under it on desktop. The reserve shows as a second smaller tile behind it. The dashed line runs behind the tiles.

## Left to the builder

The exact wording, the icon size, and where the counter sits on the table (it must not cover the menu, the clock or the turn title).
