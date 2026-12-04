---
topic: rewards and retention
status: done
sources: [https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0206767, https://link.springer.com/article/10.1038/s41562-018-0360-1, https://www.massey.ac.nz/about/news/videogame-loot-boxes-similar-to-gambling/, https://games.gg/balatro/guides/how-to-unlock-everything-balatro/, https://dotesports.com/indies/news/balatro-deck-list-how-to-unlock, https://casualgameguides.com/walkthroughs/balatro/unlock-guide-decks-jokers-stakes, https://sts2.untapped.gg/guides/ascensions-list-best-strategies, https://www.destructoid.com/all-ascension-levels-in-slay-the-spire-2-and-how-they-work/, https://saschb2b.github.io/game-mechanics/games/slay-the-spire/, https://www.gamedeveloper.com/business/deconstructing-clash-royale, https://medium.com/flaregames-blog/balancing-an-evolving-game-case-clash-royale-739c18d16ef7, https://supercell.com/en/games/clashroyale/blog/news/chest-key-changes, https://shacknews.com/article/99219/gdc-2017-epic-games-ben-lewis-evans-on-player-psychology-and-rewards, https://gdconf.com/news/gdc-2017-blizzard-shares-tips-designing-great-game-rewards, https://pressbooks.cuny.edu/inspire/part/the-wordle-effect-how-five-letters-changed-the-internet/, https://us.support.blizzard.com/en/article/187466]
---
## Key findings

- Balatro unlocks are earned through play milestones, never purchases: base decks by winning runs with them, color decks after base-deck wins, and each completed Stake adds unlocks. Locked jokers show their exact unlock condition in the collection. [evidence: https://games.gg/balatro/guides/how-to-unlock-everything-balatro/] [evidence: https://dotesports.com/indies/news/balatro-deck-list-how-to-unlock]
- Balatro Stakes are cumulative difficulty levels: each applies all previous ones, and clearing one feeds new unlocks. [evidence: https://dotesports.com/indies/news/balatro-deck-list-how-to-unlock]
- Slay the Spire Ascension is tracked per character. A level unlocks by completing a run at your current highest level, and losing never removes access. [evidence: https://sts2.untapped.gg/guides/ascensions-list-best-strategies]
- Sources conflict on Ascension counts (10 in Slay the Spire 2, 20 in the original) and on the original's first-unlock condition. Do not quote those numbers without checking the official wiki. [evidence: https://www.destructoid.com/all-ascension-levels-in-slay-the-spire-2-and-how-they-work/]
- Slay the Spire meta-progression is framed as variety, not power: unlocks expand the option space and never raise base stats. [evidence: https://saschb2b.github.io/game-mechanics/games/slay-the-spire/]
- Clash Royale's chest system paces sessions with a timed free chest, a crown-earned chest, one open chest at a time and four slots. Flaregames calls the chest lottery the main income source, which is the core of the criticism. [evidence: https://www.gamedeveloper.com/business/deconstructing-clash-royale] [evidence: https://medium.com/flaregames-blog/balancing-an-evolving-game-case-clash-royale-739c18d16ef7]
- Supercell removed chest keys in December 2024 and simplified progression in December 2025. This is snippet-level evidence only. [evidence: https://supercell.com/en/games/clashroyale/blog/news/chest-key-changes]
- Zendle & Cairns (2018): 7,422 self-selected gamers recruited on Reddit. Loot box spending was associated with problem gambling severity, more strongly than other microtransactions (eta² 0.054 vs 0.004). The study is correlational and cannot show direction. [evidence: https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0206767]
- Drummond & Sauer (2018): 22 games rated for ages 17 and under, and 45% met all five gambling-like criteria. The authors call this a possible breeding ground for problem gambling among children, but the evidence is correlational. [evidence: https://link.springer.com/article/10.1038/s41562-018-0360-1] [evidence: https://www.massey.ac.nz/about/news/videogame-loot-boxes-similar-to-gambling/]
- Belgium's Gaming Commission classed loot boxes as gambling. Blizzard disabled real-money loot box purchases for Belgian players, and its support page lists Hearthstone among unavailable titles (date not verified). [evidence: https://us.support.blizzard.com/en/article/187466]
- GDC 2017: Ben Lewis-Evans argued that players who do not know why they got a reward cannot repeat the behavior. Travis Day (Blizzard) covered how reward systems shape player experience. [evidence: https://shacknews.com/article/99219/gdc-2017-epic-games-ben-lewis-evans-on-player-psychology-and-rewards] [evidence: https://gdconf.com/news/gdc-2017-blizzard-shares-tips-designing-great-game-rewards]
- Wordle's emoji grid spread through player sharing. It shows the pattern of guesses without the words, which makes it a spoiler-free social signal. [evidence: https://pressbooks.cuny.edu/inspire/part/the-wordle-effect-how-five-letters-changed-the-internet/]
- Gaps: no source found for a Hearthstone pity timer or for a GDC talk on roguelike meta-progression from 2018 on. The Balatro wiki and Clash chest pages were not fetched (404/429), so those points rest on search snippets. No sourced XP-curve numbers were found, so none are given here.

## Patterns worth stealing

| Pattern | Seen in | Why it works | How it maps to Scudo |
|---|---|---|---|
| Locked items show their exact unlock condition | Balatro collection | Clear goal, no hidden odds, clear reason to return | Codex: each locked card shows its condition (e.g. "Completa la missione 2 senza perdere il server") |
| Sidegrade unlocks: new options, no stat boost | Slay the Spire meta-progression | Power stays flat while variety grows | Mazzi iniziali sbloccabili con trade-off diversi e potenza media invariata |
| Cumulative threat levels, monotonic unlock | Ascension, Balatro Stakes | Replay with a stated challenge; losing keeps progress | Livelli Minaccia: ogni livello aggiunge una regola; vincere sblocca il successivo, perdere non toglie nulla |
| Fixed-schedule chest timer | Clash Royale | Paces sessions without a paywall | Scrigno "server sequestrato" che si decritta a intervalli fissi di missioni |
| Spoiler-free result grid | Wordle | Social signal without giving the answer | Griglia emoji della missione (difese e attacchi neutralizzati) senza nomi di tecniche |
| Reward reason stated | Lewis-Evans, GDC 2017 | Players repeat behavior they understand | Ogni ricompensa mostra "Perche": controllo o tecnica ATT&CK collegati |

## Anti-patterns / pitfalls

- Randomized chests with keys, currency or purchases. The loot box literature links these to gambling-like harm, and Belgium regulated them. Scudo has no currency and no purchase path.
- Unlocks that add flat power (score, hand size, Copertura base). This breaks the score-vs-threshold balance and is the "permanent power" the brief rules out.
- Daily streak penalties or guilt mechanics, especially for students.
- Hidden reward logic. If the player cannot see why they got something, they cannot learn from it.
- Sidegrades that are strictly better than the default in practice.
- Share grids that reveal the answer. Wordle's grid works because it shows only the pattern.

## Actionable rules for Scudo

1. Every unlock has one condition, shown as text in the codex before it is earned. Test: no locked item has an empty condition string, and each condition maps to an event in game state.
2. Unlocks never change baseline scoring, hand size or deck limits. Test: with every unlock active, the baseline scoring test suite passes unchanged.
3. Scrigno contents come from a fixed pool with weights shown in the UI. Test: weights in code equal the weights displayed.
4. No currency, no purchase path, no pity counter. Test: localStorage contains no money or currency keys.
5. The reveal animation is cosmetic: the outcome is fixed before it starts. Test: skipping the animation yields the identical reward.
6. A single tap or key press skips the reveal to the result. Test: input during the reveal shows the result in one frame.
7. Threat levels unlock only after a win at the previous level. Losing never removes unlocks. Test: a loss followed by reload keeps every unlocked level.
8. Rank thresholds live in one table. Proposal, to tune in playtest: rank 1 is reached in the first mission win. Test: a scripted win of mission 1 yields rank 1.
9. The daily challenge uses a seed derived from the date. Test: two sessions on the same date produce the same first draw.
10. The share text contains only emoji and counts. It never includes technique names or answers. Test: the generated string matches a regex of emoji, digits and separators.
11. Every reward has a non-empty "Perche" field citing a control or ATT&CK technique. Test: all reward objects have a non-empty reason.
12. Reset clears all progress to baseline. Test: after reset, localStorage matches the initial state.
