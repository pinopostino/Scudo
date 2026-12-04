---
name: run-structure
description: Use when changing the campaign loop, mission order or difficulty curve, adding or retuning jokers, the shop, Resilience, boss rules or replayability features.
---

# Run structure (Scudo)

Hard constraints: no build, no deps, file://-safe (data in js/data.js as JS objects); `?autotest` ends COMPLETATO on desktop and 360x740, `?autotest=prep|play|debrief|shop|cut|sim|cont` stop at one screen; save key `spezza-la-catena-v1` fixed; no Claude attribution; scoring/threshold changes are "after playtest".

## Campaign loop (as built)

Cutscene -> Briefing + pick 10 defenses -> Attack in 3 turns (phases 1-3, 4-5, 6-7) -> Debrief -> Shop (not after M6). Linear 6 missions, 3 Resilience, final summary + 6-question quiz. No node map, no power meta-progression (rewards that add variety are wanted: see CLAUDE.md), no branching (kb/02 rules 1, 10). Each mission = one sitting (kb/02 rule 2). Losing costs 1 Resilience, never progress (kb/02 rule 8).

Carry-over consequences (design/03): unblocked Installazione -> next adversary +1 reserve; unblocked exfiltration -> next mission starts with no known phases; unblocked ransom/wipe -> recovery cost up to 3 funds.

## Mission/difficulty curve (from js/data.js)

| M | City / incident | goal | reserves | intel | hidden phases | boss rule |
|---|---|---|---|---|---|---|
| 1 | Valdoria / Equifax | 350 | 0 | 3 | none | - |
| 2 | San Brivio / HSE Ireland | 300 | 1 | 2 | [5] | - |
| 3 | Altamare / Colonial | 450 | 2 | 1 | [4] | - |
| 4 | Lumera / Target | 450 | 1 | 2 | [1,5] | - |
| 5 | Monteluce / Ukraine 2015 | 550 | 2 | 1 | [2,3,5] | Silenzioso: SOC analysis costs 1 credit |
| 6 | Rocca Ardenza / NotPetya | 250 | 3 | 1 | [0,2,3,4,5] | Venerdi sera: 1 card and 1 credit fewer |

(Hidden indexes are 0-based phases.) Four axes rise independently: threshold, adaptation (reserves), uncertainty (hidden/intel), resources (boss rules). docs/design/03 lists different goals and cost for Silenzioso: reconcile before editing (roadmap R-03). Monotonic ramp and "M1 winnable with one card per phase and no joker" are KB rules (kb/02 rules 5-6); the goals above are not monotonic, so any retune is "after playtest".

## Jokers (11) and the shop

- Each joker: one trigger, one effect, one real-practice lesson `l`. Keep `price` 4-6 funds (observed). Debt jokers (Shadow IT, Sistema legacy) pay 4 funds for a drawback and are repaid at 6.
- Archetypes now: information (Honeypot, Bug bounty, SOC 24/7), multiplier (Zero Trust, Purple team, Difesa in profondita), resources (Esercitazione, Stagista, Polizza cyber), debt.
- A new joker must not add a second multiplier source without the stacked-Molt audit (kb/03 rule 7).
- Shop: at least 3 distinct options and at least one that changes the next mission (kb/02 rule 7); `wants` lists the controls the next mission needs (M2 allow, M3 mfa+least, M4 vendor+domwatch, M5 segm).
- Teaser/hint of the next adversary stays; never hide the control that the next mission strictly needs.

## Replayability ideas (proposals; the playtest build stays frozen; progression gives variety/collection/status, never permanent power, see CLAUDE.md)

- Random draw of techniques from `pool` already varies each run: keep pools at 1-3 techniques per phase.
- Daily/seeded attack as an optional screen (same seed, shareable score).
- "Story vs standard" difficulty option (kb/05 rule 10).
- Mission remix: swap the adversary of a past mission with a different pool.
- Do not add ascension, endless mode or persistent power (kb/02 rule 10).

## Checklist

1. Does it add a node map, persistent power or reset progress? Reject.
2. Is the new mission/joker tied to a concept in design/01 and a real incident?
3. Does it change a number? Tag "after playtest".
4. Is the next shop able to supply the control the mission needs?
5. `?autotest` COMPLETATO, plus `?autotest=shop` if the shop changed.

## Examples

- Adding a 7th joker "Backup tester": one trigger (after a blocked ransom/wipe), one effect, lesson on restore tests; run the stacked-Molt audit if it touches Molt.
- Moving MFA to the starting collection would remove the M3 lesson ("one specific answer"): reject.
- A new mission 7 would break the 6-mission arc and the Eclissi reveal: do not add without a narrative reason.
