---
name: narrative-campaign
description: Use when writing or editing cutscene lines, briefings, clues, mission texts, joker lessons, the intro/ending or any story content about Calvera and Operazione Eclissi.
---

# Narrative campaign (Scudo)

Hard constraints: story text lives in js/data.js (`G.STORY`, `G.FOES[].cut/brief/hint/after/real`) as JS strings, no runtime JSON; UI text Italian; docs English; `?autotest=cut` and full `?autotest` must still end COMPLETATO (desktop and 360x740); save key fixed; no Claude attribution; real-incident facts must stay correct (read `cyber-accuracy`).

## Tone

- Sober, short, concrete: Italian present tense, 1-3 short lines per shot, no jargon dump. Stakes are people (water, hospital, fuel, bank, power, votes), not hackers.
- The player is the calm professional ("guidi Scudo"), never a hero hacker; no offensive instructions.
- Fiction is invented (Calvera); incidents and techniques are real. Never name real victims in fictional text; the `real` block is the only place for real names.

## Structure (as built)

- Premise `G.STORY.intro` (4 pages): small connected country, elections in six weeks, "the shadow that bites the moon", you lead Scudo, six cities will be hit, "they are not unrelated".
- Each mission: `cut` = 3 shots (where we are / what is at stake / who attacks); `brief` = adversary profile; `hint` (M2-M6) = rumour in the shop; `after` = one clue; `real` = incident `t`, `d`, lesson `l`.
- Act I (M1-M2, hacktivists, ransomware): learn the board; clue = black circle signature, then the same circle inside Ryvex malware.
- Act II (M3-M4): someone supplies and funds them; clue = same password seller paid up front, then Mano Terza hunting the list of State suppliers.
- Act III (M5-M6): state group, calendar with one date circled (election night), the name "Eclissi", final night; `win`/`lose` text in `G.STORY`.
- The clue chain: circle (M1) -> same malware (M2) -> funder (M3) -> targeting ministries (M4) -> date and name (M5) -> payoff (M6).

## Operazione Eclissi

Final adversary; "the earlier attacks were rehearsals"; it uses everything it learned about Calvera, hits Friday evening with a reduced SOC. Never explain it fully: the ending says "Eclissi is not defeated forever, but tonight the chain broke". Keep sequel hooks open.

## Embedding cyber concepts without lecturing

1. Show the concept through stakes in `cut`, name it in `brief` in one clause, explain it in `real.l` after the player has felt it.
2. One concept per cutscene (design/01 concept list: M1 patching/early disruption, M2 phishing and macros, M3 identity/MFA, M4 supply chain, M5 patient adversary/visibility, M6 resilience).
3. The clue (`after`) advances the plot only; the lesson goes in the debrief.
4. Hints are rumours ("A Lumera nessuno attacca la banca di fronte"), not instructions ("compra Verifica fornitori").
5. Jokers' `l` explains the real practice in one sentence.

## Checklist

1. Lines short enough for a phone cutscene (no scrolling); 3 shots per mission.
2. Mentions only a real incident in `real`; facts match the sources in `cyber-accuracy`.
3. Each clue continues the chain above and does not contradict an earlier one.
4. No result claims ("students learn ...") in any story text.
5. Italian proofread; consistent names (Collettivo Nottola, Banda Ryvex, Sindacato Vorago, Consorzio Mano Terza, Gru Cenerina, Operazione Eclissi).
6. `?autotest=cut` and full autotest pass.

## Examples

- Good clue (M1 `after`): "Nel codice qualcuno ha lasciato una firma: un piccolo cerchio nero." One object, one question, no explanation.
- Concept through stakes (M3 `cut`): "Usano accessi remoti aperti anni fa e mai piu ricontrollati." teaches forgotten remote access before MFA is named; the Colonial Pipeline `real.l` closes the loop.
- Lecturing to avoid: a brief that says "il principio del privilegio minimo prevede...". Replace by a rumour in `hint` and let the card's lesson appear in the debrief.
