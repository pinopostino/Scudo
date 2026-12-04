---
topic: roguelike deckbuilder mechanics
status: done
sources: [https://gamedeveloper.com/design/design-postmortem-story-driven-roguelike-sproggiwood, https://mcvuk.com/business-news/when-we-made-wildfrost/, https://gmtk.substack.com/p/balatros-cursed-design-problem, https://saschb2b.github.io/game-mechanics/games/slay-the-spire/design-tensions]
---
## Key findings
- Run length: Wildfrost runs last roughly 30 minutes to an hour, kept short so that a loss after a small mistake does not feel like a major setback. [evidence: https://mcvuk.com/business-news/when-we-made-wildfrost/]
- Session target: Sproggiwood's original concept targeted "short, 15-minute play sessions", kept as "short and punchy" in the final game; final average run length not stated. [evidence: https://gamedeveloper.com/design/design-postmortem-story-driven-roguelike-sproggiwood]
- Difficulty curve: Wildfrost's developers say they would now build a smoother early curve that is more forgiving of mistakes, then ramp up; steep early difficulty was the main launch complaint. [evidence: https://mcvuk.com/business-news/when-we-made-wildfrost/]
- Meta-progression: Sproggiwood's first design put power purchases in town, locked once a dungeon started; playtesters felt too little immediate reward. The fix was in-run leveling with power choice. Its persistent town upgrades were judged to lack purpose. [evidence: https://gamedeveloper.com/design/design-postmortem-story-driven-roguelike-sproggiwood]
- Variety over power: Slay the Spire's developers reportedly argue that run-to-run power increases "hollow out the run", so meta-progression should unlock variety. This is a secondary paraphrase of a 2019 GDC talk. [evidence: https://saschb2b.github.io/game-mechanics/games/slay-the-spire/design-tensions]
- Balance by data: Slay the Spire's team reportedly tracks win and pick rates across millions of runs and prunes most of thousands of card ideas. [evidence: https://saschb2b.github.io/game-mechanics/games/slay-the-spire/design-tensions]
- Core tension: risk vs reward is described as the core design, repeated across map, elites, shop, rest sites and draft. [evidence: https://saschb2b.github.io/game-mechanics/games/slay-the-spire/design-tensions]
- Hidden information: Balatro hides the score preview on purpose; its designer wants the suspense of "set up your Rube Goldberg machine and watch it go". Critics note hidden-but-calculable scores push players to spreadsheets, creating busywork. [evidence: https://gmtk.substack.com/p/balatros-cursed-design-problem]
- Scoring: Balatro turns hand value into Chips, multiplied by Mult; jokers alter these rules. [evidence: https://gmtk.substack.com/p/balatros-cursed-design-problem]
- Retention: Wildfrost credits short runs and card variety as retention tools. [evidence: https://mcvuk.com/business-news/when-we-made-wildfrost/]
- Not verified (omitted): Ascension level count and modifiers for Slay the Spire (sources conflict, no primary list found); Monster Train clan and Covenant details (only a GDC Vault listing was found, no content).

## Patterns worth stealing
| Pattern | Seen in | Why it works | How it maps to Scudo |
|---|---|---|---|
| Risk/reward decision at every choice point | Slay the Spire | One readable trade-off repeated at each scale is easy to learn | Briefing pick of 10 cards and placement cost vs. coverage per phase |
| Set up, then watch the chain resolve | Balatro | Player feels authorship of the outcome | Attack resolves phase by phase, showing Copertura and Molt contributions |
| Build grows inside the run via level-up choices | Sproggiwood | Gives immediate reward and a strategic ordering choice | Defense loadout grows across the 3 turns or between missions; choice of order matters |
| Short runs so losses do not sting | Wildfrost | Low cost of failure encourages another try | Keep each mission to one sitting; a failed mission costs Resilience, not the whole campaign |
| Spatial placement of units/cards | Wildfrost (from Monster Train) | Position adds a decision layer | Placing controls on specific Kill Chain phases where they work |
| Data-driven pruning | Slay the Spire | Weak items are found by numbers, not opinion | Log pick and use rates for the 11 jokers and cards in playtests |

## Anti-patterns / pitfalls
- Steep early difficulty: lost players at launch in Wildfrost; mission 1 must teach with a gentle curve.
- Persistent upgrades with no felt purpose: Sproggiwood's town mode; any shop between missions must offer real choices.
- Hidden information with easy workarounds: players optimise around opaque systems; for a learning game, unexplained outcomes teach the wrong lesson.
- Power-based meta-progression: undermines variety and, per the indie designer quoted in search (not fetched), blurs permadeath; Scudo has none, so avoid adding it.
- Rewards only after the run: Sproggiwood's first design felt flat mid-run.

## Actionable rules for Scudo
1. Do not add a node map: a linear 6-mission story has no branching choices to justify it; use the briefing as the only strategic choice screen per mission.
2. Keep every mission completable in one sitting; record median playtime in pilot runs and cut any mission exceeding the agreed cap.
3. Make the debrief show a per-phase breakdown of Copertura and Molt, so every outcome is explainable.
4. Give each of the 11 jokers exactly one stated trigger condition and one effect, shown in its tooltip.
5. Ensure mission 1 is winnable by a player who follows the briefing and places one card per phase, without any joker.
6. Make the difficulty ramp monotonic across missions 1 to 6; playtest that mission 2 is not harder than mission 3.
7. Each shop must offer at least 3 distinct options and at least one choice that changes the next mission's outcome.
8. Failed attacks lower Resilience only; never reset campaign progress.
9. Log pick and use rates per joker and card across playtests; flag any item used in fewer than a set share of runs for review.
10. Do not add meta-progression, ascension or endless modes to the campaign; any replay mode must be a separate, optional screen.
