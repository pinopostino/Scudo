---
name: balancing
description: Use when changing or evaluating any number that affects score or difficulty (card cost/points, Molt, mission goals/reserves/intel, joker effects, credits per turn) or when building/running the headless balance simulator.
---

# Balancing (Scudo)

Hard constraints: runs from file://; simulator is a Node script under tests/ that loads js/data.js in a `vm` context (data stays JS objects, no deps, no runtime JSON); `?autotest` must end COMPLETATO desktop and 360x740; save key `spezza-la-catena-v1` unchanged; no Claude attribution; docs speak of evaluation in future tense.

## The "after playtest" rule

Mission thresholds came from a random-play script that is not in the repo (random wins at or below 14% from mission 2). Agreed plan: a playtest with 5-8 students comes BEFORE any change to scoring, thresholds or card numbers. Therefore:

- Analysis, simulators, reports, flags: allowed now.
- Changing any number in G.DEFS (c, p), G.FOES (goal, reserves, intel, hide), joker effects or credits: tag "after playtest" in ROADMAP and do not merge before.
- Never report simulated numbers as player results; label every figure SIMULATED.

## Power-budget formula (proposal, not verified)

For a defense: `efficiency = p / c`; `breadth = len(x)`; flag a card if efficiency is outside the median band (observed median 20, band proposal 15-25, derived from data.js arithmetic) or if a narrow card (breadth 1) is at the top of the band. Scoring skeleton: Difesa = Copertura x Molt; blocks add Copertura and Molt (+2 Molt in phases 1-3, +1 in 4-7 per design/01; verify in js/game/). One-number tuning: change one value per commit (kb/03 rule 10).

## Simulation procedure (kb/03 rules 5-8, kb/02 rule 9)

1. Load js/data.js in a vm context (`window = {}`), reimplement or load the scoring from js/game/; cross-check against 3 hand-computed cases.
2. Bots: random (as the original thresholds) and greedy (best points per credit that stops a revealed or likely technique). Seeded RNG.
3. At least 1000 games per mission per bot; report win rate, mean score vs goal, phases blocked.
4. Leave-one-out per defense: win-rate delta with/without; flag cards beyond 2 standard deviations (kb/03 rule 6).
5. Audit maximum stacked Molt (Zero Trust, Purple team +3, Difesa in profondita x2, Holo edition, early blocks); cap or reject changes above it.
6. Debt jokers (Shadow IT, Sistema legacy: +4 funds): net value after the drawback.
7. Output a table labelled SIMULATED; store it under docs/ with the commit hash.

## Red flags

- Win rate of random bot above 14% in mission 2+ (original target, from KB) or greedy bot near 100% on any mission.
- Non-monotonic goals: data.js has M1 350, M2 300, M3 450, M4 450, M5 550, M6 250; the doc says 250-1100. Explain or fix after playtest (kb/02 rule 6).
- One defense with delta above 2 SD, or p/c outlier (DLP 35 vs median 20).
- Stacked Molt that lets a weak deck pass the final mission.
- A joker bought in more than ~80% of runs or in less than a small share (set after playtest).
- Changing a buffed low-pick card without checking combos (Dual Wield lesson, kb/03).

## Playtest data to collect (future tense; nothing is measured yet)

Per mission: score, phases blocked, fallbacks, time, hint use; per item: in deck, placed, blocked; tagged feel comment. Sample: 5-8 students plus at least one novice (kb/01 rule 9).

## Checklist

1. Is it a number change? If yes: tag "after playtest".
2. Simulation run (random + greedy) before and after, same seed.
3. One number per commit; before/after win rate in the design doc.
4. Mission 1 winnable by one card per phase and no joker (kb/02 rule 5).
5. M2 not harder than M3; ramp documented.
6. `?autotest` COMPLETATO.

## Examples

- Mission 3 Altamare (goal 450, reserves 2, intel 1, hide [4]): `valid` (T1078) is stopped only by MFA, which is shop-only. Balance check: is MFA offered (`wants: ['mfa','least']`) before M3? Yes. A sim with MFA removed should show a clear win-rate drop; if not, the mission does not teach the lesson.
- DLP: delta from leave-one-out is simulated first; a nerf (p 35 -> 25) waits for playtest data.
- Sistema legacy: gain 4 funds, cost 1 credit per turn (3 vs 4): sim the net funds vs lost win rate.
