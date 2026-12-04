# Design pillars

Scudo is a single-player card game where you lead the national incident response team of the fictional Republic of Calvera and break the attacker's Cyber Kill Chain before it reaches its objective. This file fixes what the game is for, so that every backlog item can be checked against it.

## Target audience

| Priority | Audience | What they need |
|---|---|---|
| 1 (course first) | Students of "Serious Games for Cyber-Security" (UniBa, Prof. Rossano) and the exam committee | A documented design (objectives -> mechanics -> evidence), traceable learning objectives LO1-LO5, a defensible evaluation plan, correct security facts |
| 2 (casual second) | General players on web / itch.io, maybe Steam later | A first decision in under a minute, readable score math, short sessions, a moment worth sharing |

Assumed player: general computer literacy, no security training, reads Italian, can follow a sum and a multiplication (design/01 section 1.1).

## Core fantasy

"I am the calm voice in the operations room. I read the adversary, spend a small budget well, and the chain breaks where I decided it would."

## Pillars

1. **The rules are the lesson.** Every mechanic is a security concept (columns = Kill Chain, a card only blocks what the real control stops, reserves = adaptive attacker, 10 cards = limited budget). A feature that has no learning objective behind it needs a strong reason.
2. **Every outcome is explainable.** The player can always see why a score is what it is (per-phase debrief, Copertura x Molt, which control would have worked). No hidden rule that teaches the wrong lesson (kb/02 anti-patterns, kb/05).
3. **Real facts, fictional world.** ATT&CK IDs, control-to-technique matches and incident details are correct; Calvera and Operazione Eclissi are invented. A wrong security fact is a P0 bug.
4. **Short decisions under pressure.** Briefing pick of 10 cards, 3 turns, one sitting per mission. Failure costs Resilience, never the campaign. Variety, not power, brings players back.
5. **Zero friction.** Opens from a link or from `file://`, no install, no dependencies, works on a 360 px phone, respects reduced motion. First playable decision fast.

## What Scudo is NOT

- Not a technical simulator, CTF or pen-test trainer: no offensive how-to, no real exploit steps.
- Not a lecture with a game on top: no wall of text before play, and the quiz must never gate the campaign (kb/01 rule 4).
- Not a power-grind roguelike: no permanent power boosts (kb/02 rule 10). Progression gives variety, collection and status instead: rewards after a win, career ranks, unlockable sidegrade decks and jokers, threat levels for replay, cosmetics (team decision, 2026-12-04).
- Not multiplayer or cooperative, and not a node map: the linear 6-mission story is the structure.
- Not a proof of learning: until a pilot and a control group exist, no learning-gain claims; results are future-tense and, when self-reported, labelled so (kb/01 rule 10).
- Not a place for invented balance numbers: thresholds change only after the playtest.
