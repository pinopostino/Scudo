---
topic: cyber serious games
status: done
sources:
  - https://sol.sbc.org.br/index.php/wei/article/view/10219
  - https://arxiv.org/abs/2508.17414
  - https://usenix.org/conference/3gse14/summit-program/presentation/denning
  - https://www2.cs.utah.edu/~tdenning/files/papers/denning-3gse-cah-camera-ready-v1.pdf
  - https://www.csoonline.com/article/3509467/backdoors-and-breaches-incident-response-card-game-makes-tabletop-exercises-fun.html
  - https://www.blackhillsinfosec.com/projects/backdoorsandbreaches/
  - https://www.usenix.org/node/198088
  - https://is.muni.cz/publication/1351251/2016-USENIX-ASE-design-security-games-presentation.pdf
  - https://www.usenix.org/system/files/soups2026-das.pdf
  - https://eprints.soton.ac.uk/457783/1/Stephen_Hart_Thesis_May_2022.pdf
  - https://www.pbs.org/wgbh/nova/labs/about-cyber-lab
  - https://www.pbs.org/wgbh/nova/labs/about-cyber-lab/educator-guide
---

## Key findings

- CyberCIEGE evaluations are small case studies and engagement observations. A 2009 NPS study observed 8 students and two classes; weak UI and limited security context hindered engagement. [evidence: https://sol.sbc.org.br/index.php/wei/article/view/10219]
- A Brazilian university course evaluation (Krassmann et al. 2015) used a post-game diagnostic survey; the abstract reports positive results but no measured learning gains, sample size, or weaknesses. [evidence: https://sol.sbc.org.br/index.php/wei/article/view/10219]
- Brooklyn College (Kletenik et al. 2021) notes that novices overly challenged by cybersecurity games may learn poorly. [evidence: https://sol.sbc.org.br/index.php/wei/article/view/10219]
- Control-Alt-Hack (UW, Denning/Shostack/Kohno): educators surveyed, 22 educators representing 450+ students; 2 said they would not otherwise have covered the material. User studies with 11 people: 8 reported increased awareness or changed perception. All self-reported. [evidence: https://usenix.org/conference/3gse14/summit-program/presentation/denning]
- Backdoors & Breaches is a cooperative incident-response card game (52 unique core-deck cards, d20 resolution). Reviews found in search are favorable, but the review set is tiny and the publisher pages are promotional. [evidence: https://www.csoonline.com/article/3509467/backdoors-and-breaches-incident-response-card-game-makes-tabletop-exercises-fun.html] [evidence: https://www.blackhillsinfosec.com/projects/backdoorsandbreaches/]
- NOVA Cybersecurity Lab: players act as CTO of a fictional start-up under attack; includes a drag-and-drop coding maze; educator guide has discussion questions and says educators can assess learning. No formal evaluation found. [evidence: https://www.pbs.org/wgbh/nova/labs/about-cyber-lab] [evidence: https://www.pbs.org/wgbh/nova/labs/about-cyber-lab/educator-guide]
- Vykopal and Barták (2016) prototype was played by 260 participants. Design fixes: hints for penalty points (28% of cases used the hint system), self-assessment questionnaires before, after each level, and after the game, and log-based time analysis. Open question: whether surveys reliably evaluate hands-on training. [evidence: https://www.usenix.org/node/198088] [evidence: https://is.muni.cz/publication/1351251/2016-USENIX-ASE-design-security-games-presentation.pdf]
- 2025 SLR: 91 games in 68 papers (2010–2024). Reports positive learning outcomes, a gap between proposed and achieved outcomes, and rare control groups. Evaluation instruments are not detailed in the abstract. [evidence: https://arxiv.org/abs/2508.17414]
- Hart (Southampton PhD, 2022) argues many serious games are built without a transparent, formal design process. [evidence: https://eprints.soton.ac.uk/457783/1/Stephen_Hart_Thesis_May_2022.pdf]
- A 2026 SOUPS tabletop study: novices faced terminology and cognitive-load barriers, but high engagement and social interaction kept them playing. [evidence: https://www.usenix.org/system/files/soups2026-das.pdf]
- **Gaps:** No MEEGA results, no effect sizes, and no pre/post-test effect sizes were found for any of the reference games. Hacker Hotel Ops and Blue Team Rebel returned no evaluations and are omitted.

## Patterns worth stealing

| Pattern | Seen in | Why it works | How it maps to Scudo |
|---|---|---|---|
| Real incident as a debrief | Control-Alt-Hack, B&B (scenario-based) | Ties mechanics to a recognisable event, supporting transfer | Each mission ends with a debrief of the real incident (already present) |
| Cooperative or table-style play | Backdoors & Breaches | Discussion among players drives learning | Not applicable to single-player; keep mechanics explainable in-game |
| Penalised hints | Vykopal & Barták 2016 | Allows stuck players to progress without removing challenge | Offer a hint with score penalty, log its use |
| In-game self-assessment | Vykopal & Barták 2016 | Gives measurable pre/post data without a separate quiz | Short pre/post questionnaire, stored locally |
| Role-based fiction | NOVA Cybersecurity Lab | Gives a clear persona and stakes | Player is CSIRT lead; keep the role visible on each screen |
| Educator guide with discussion prompts | NOVA Cybersecurity Lab | Supports classroom use and assessment | Provide a short instructor note per mission (optional) |

## Anti-patterns / pitfalls

- Overchallenging novices, which leads to poor learning. [evidence: https://sol.sbc.org.br/index.php/wei/article/view/10219]
- Weak UI and unclear security context reduce engagement. [evidence: https://sol.sbc.org.br/index.php/wei/article/view/10219]
- Imbalance between learning content and game mechanics; frustration instead of engagement. [evidence: https://www.usenix.org/node/198088]
- Learning outcomes that don't match the proposed objectives, and evaluations without control groups. [evidence: https://arxiv.org/abs/2508.17414]
- Relying only on self-report surveys to judge learning. [evidence: https://is.muni.cz/publication/1351251/2016-USENIX-ASE-design-security-games-presentation.pdf]
- Ad-hoc design without a documented design process. [evidence: https://eprints.soton.ac.uk/457783/1/Stephen_Hart_Thesis_May_2022.pdf]
- Quiz-gating the reward at the end of the campaign (Scudo's 6-question quiz). Not directly evidenced in the sources above; treat as a design risk, not a finding.

## Actionable rules for Scudo

1. Log, for each mission, the placements, attacker fallbacks, score, and time, and export them as a JSON file from the end screen.
2. Show a short pre-game and post-game self-assessment (same items both times) and store both locally.
3. Show the real-incident debrief immediately after each mission, before any quiz.
4. Make the 6-question quiz optional; campaign completion must not depend on passing it.
5. Offer a hint that costs score points; log every hint use.
6. Mission 1 introduces at most one new mechanic and states one goal on screen.
7. Each attacker fallback to another technique is shown in the same turn it happens.
8. Log time per mission and flag any mission whose median time is an outlier in playtests (threshold set after playtests, not in advance).
9. Playtest with at least one novice (no cybersecurity background) before each release, and record their pre/post answers.
10. Do not report learning gains in the product until a control group exists; until then, label results as self-reported.
