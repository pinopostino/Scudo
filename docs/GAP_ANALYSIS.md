# Gap analysis

Scope: gaps between the shipped build (docs/REPO_MAP.md, js/data.js) and the best-practice rules in docs/kb/. Items already shipped (cutscenes, clues, debrief, final quiz, ?playtest export, simulations, M1-2 hints, phone layout, reduced motion, rules window, save/resume, ?autotest) are not listed. Rows marked "verify" are not observable from data.js and docs alone; the owner must check the code first and drop the row if it is already satisfied.

Impact: H/M/L. Effort: S (under half a day), M (1-3 days), L (more).

| # | Current state | Best practice (KB ref) | Gap | Impact | Effort |
|---|---|---|---|---|---|
| G1 | No headless balance simulator; thresholds came from a random-play script that is not in the repo | kb/03 rules 5-6, anti-pattern "balancing only against random play"; kb/02 rule 9 | Cannot reproduce thresholds, cannot test greedy bot, leave-one-out or stacked max Molt | H | M |
| G2 | Data consistency is not checked automatically | kb/03 rules 1, 3, 4, 9 | No check that every defense stops a technique, every technique has a stopper, every fallback pair needs 2 distinct defenses, card text length is capped | H | S |
| G3 | docs/design/03 states thresholds 250/400/550/700/850/1100 and boss "Silenzioso" SOC cost 2; js/data.js has goals 350/300/450/450/550/250 and SOC cost 1. docs also list Segmentazione cost 3 vs c:2 in data (verify whether code rescales goals) | kb/01 pitfall: "outcomes that don't match proposed objectives"; course needs documentation matching the build | Design docs and data disagree; examiner sees inconsistent numbers | H | S |
| G4 | Goals in data.js are not monotonic (M1 350 > M2 300; M6 250 is the lowest) | kb/02 rule 6 (monotonic ramp, M2 not harder than M3) | Difficulty ramp is not demonstrated; may be intended (final boss has 3 reserves) but is undocumented | M | S (measure) |
| G5 | Evaluation in CONCEPT is planned (observation, interview, MEEGA+, optional pre/post) but the game has no in-game self-assessment | kb/01 rules 2, 8, 9 | No stored pre/post items; verify whether the ?playtest export includes time per mission and hint use | H | M |
| G6 | 6-question quiz exists | kb/01 rule 4 (quiz optional, campaign completion independent) | Verify the quiz does not gate the ending; add skip if it does | M | S |
| G7 | Briefing shows an adversary profile text block plus rules window and cutscene before play | kb/05 rule 1 (first decision under 60 s), rule 3 (briefing under 60 words), anti-pattern "long text-first openings" | Time to first card play is unmeasured; cutscene/rules skip must be checked | H | M |
| G8 | Score is shown at resolution; no documented rolling counter or tiered "big hit" for Copertura x Molt | kb/05 rule 4; kb/06 patterns (slot counter, score-scaled shake, sequential pulse) | Weak payoff moment, nothing clippable | H | M |
| G9 | No "share result" action | kb/05 rule 5 | No viral loop; no way to paste a run summary | M | S |
| G10 | Easing/duration values are not a single token block (verify) | kb/06 rule 11 | Tuning animation needs edits in many places | M | S |
| G11 | JS animations may not react to a runtime change of prefers-reduced-motion (verify) | kb/06 rule 9 | CSS handled in finale.css; JS tweens/particles/audio-visual fx not confirmed | M | S |
| G12 | will-change lifecycle, no layout reads between writes, long-task limit and 60 fps on mid Android are untested | kb/06 rules 2-4, 10 | No performance evidence on a real phone | M | M |
| G13 | Colour carries Copertura/threshold states (red/blue/green); no colourblind check | kb/05 rule 10 (design judgment) | Not-colour-only cues unverified | M | M |
| G14 | Tap targets at 360 px not audited against 44 px | kb/05 rule 11 (design judgment) | Unknown failures on cards and buttons | M | S |
| G15 | Some joker texts carry several clauses (Stagista, Bug bounty, Esercitazione) | kb/02 rule 4 (one trigger, one effect); kb/03 complexity budget | Text complexity above the common tier | L | S |
| G16 | defenses p/c: median 20; DLP is 35 (1 credit, 35 points), next highest 25 (derived from data.js, not simulated) | kb/03 rule 2 (flag p/c outliers) | Possible dominant pick; unconfirmed until simulated | M | S (flag) / after playtest (change) |
| G17 | Debt jokers (Shadow IT, Sistema legacy) give 4 funds for a drawback; net value never measured | kb/03 rule 8 | Unknown whether debts are free money | M | M |
| G18 | Maximum stacked Molt not documented (Zero Trust, Foil/Holo editions, Purple team, Difesa in profondità x2) | kb/03 rule 7; Balatro multiplier audit | Possible runaway scoring | M | S (audit) |
| G19 | No joker/card pick and use-rate logging for playtests | kb/02 rule 9; kb/03 rules 11 | Cannot find dead or dominant items | M | S |
| G20 | No hint with score penalty | kb/01 rule 5 | Stuck novices only have M1-2 text hints | M | M (scoring: after playtest) |
| G21 | No instructor note per mission | kb/01 pattern (educator guide) | Weaker classroom/exam reuse | L | S |
| G22 | No store/itch.io page, capsule or wishlist-style call to action | kb/05 rules 7-9 | Casual-audience reach not started | L | M |
