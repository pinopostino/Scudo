# Playtest protocol

This folder describes how the first playtest of *Scudo* will be run: what we want to learn, how a session works, what we measure and how the data are collected. It is a plan: results will be reported separately.

## 1. Questions the playtest must answer

| # | Question | Where the answer comes from |
|---|---|---|
| Q1 | Do players learn the kill chain phases and which control stops which technique? | Pre-test and post-test, in-game quiz |
| Q2 | Is each mission winnable, and is the difficulty curve smooth? | Exported data: win rate and blocked phases per mission |
| Q3 | Do players reason about the threat, or only about the score? | Think-aloud notes, final interview, placements per phase |
| Q4 | Where do players get stuck or confused? | Observation sheet |
| Q5 | How long does a mission take? | Exported data: seconds per mission |

## 2. Participants

- 5 to 8 students who have not seen the game, preferably with no security background.
- No personal data is collected: each participant gets a code (P1, P2, …) written on the paper sheets and used as the name of the exported file.

## 3. Session (about 35 minutes)

| Step | Time | What happens |
|---|---|---|
| 1. Welcome | 2 min | Explain the goal: we are testing the game, not the player. Ask the participant to think aloud. |
| 2. Pre-test | 5 min | The six questions in section 4, on paper, no help. |
| 3. Play | 20 min | The participant starts a new campaign and plays without help. The observer only answers "what would you try?". Stop at 20 minutes, at the end of the current turn. |
| 4. Quiz and export | 2 min | If the campaign ended, the participant does the in-game quiz and presses **Esporta dati partita**. If it did not, the observer presses **Esporta dati partita** in the last debrief reached (see section 6). |
| 5. Post-test | 4 min | The same six questions. |
| 6. Interview | 3 min | The questions in section 5. |

Open the game as `index.html?playtest`: in this mode every debrief also shows **Esporta dati partita**, so data are not lost when a session stops mid-campaign. Use the same browser for every participant, and press **Nuova campagna** before each session so that no save carries over.

## 4. Pre-test and post-test (in Italian, as given to players)

1. Metti in ordine le fasi: consegna, ricognizione, azioni sull'obiettivo, sfruttamento, armamento, comando e controllo, installazione.
2. Un'email finta della banca chiede di inserire la password. In quale fase dell'attacco siamo?
3. Quale difesa ferma un documento Office che, aperto, scarica un programma? (Filtro email · Macro disattivate · Segmentazione di rete · Audit account)
4. Un attaccante entra con una password rubata. Quale difesa lo ferma anche se la password è giusta?
5. Perché conviene avere due difese diverse sulla stessa fase, invece di una sola che copra tutto?
6. Cita un attacco reale a un'infrastruttura e cosa ha insegnato.

Scoring: 1 point per correct answer, 0.5 for a partly correct one (question 1: 0.5 if at most two phases are out of place). The answer key is kept by the observer.

## 5. Final interview

1. Come si vince una missione?
2. Qual è stato il momento più confuso?
3. C'è stata una sconfitta che ti è sembrata ingiusta? Perché?
4. Rigiocheresti? Cosa cambieresti?

Question 1 checks Q3: an answer about phases and threats ("fermare l'attacco prima della fase 7") is a good sign; an answer only about numbers ("superare la soglia") suggests the score is drawing attention away from security.

## 6. Exported data

**Esporta dati partita** (end screen, quiz result, and every debrief in `?playtest` mode) saves a JSON file with no personal data:

| Field | Meaning |
|---|---|
| `missionReached`, `lives` | How far the campaign went and with how much Resilience |
| `missions[]` | One entry per mission played: `win`, `total`, `goal`, `blocked`, `objectiveReached`, `seconds`, `discardsLeft`, and `phases[]` with the techniques used, whether the phase was blocked, the controls that blocked it (`by`) and the controls placed in the wrong place (`wrong`) |
| `missions[]` (added fields) | `missionSeconds` (from the briefing shown to the debrief shown), `campaignSeconds` (running total at that debrief), `deck` (defenses in the chosen deck), `placed` (defenses placed on at least one phase), `blockedBy` (defenses that blocked at least one technique), `jokers` (jokers owned during the mission), `socAnalyses` (SOC analyses used, free or paid) |
| `campaignSeconds`, `defenseUse` | Total campaign time so far; per defense, the number of missions in which it was in the deck, placed, and blocked something |
| `missed` | Techniques that got through, with the number of times |
| `quiz[]` | The six quiz answers: `kind` (`phase` or `control`), `technique`, `answer`, `right`, `ok` |

The file covers the missions completed so far; a mission interrupted mid-attack is not included. The same data are also kept in the browser's local storage under `spezza-la-catena-v1` (field `stats`).

## 7. Observation sheet

One row per event, written during play:

| Time | Screen | What the player did or said | Type (confusion · error · discovery · frustration · fun) |
|---|---|---|---|

Things to watch:

- How long before the first card is placed.
- Whether the player opens the simulations and the debrief details, or skips them.
- The first time a fallback gets through: does the player understand why?
- Whether the player looks at the score while placing cards, or at the attack profile.

## 8. Metrics and targets

| Metric | Source | Target for this prototype |
|---|---|---|
| Learning gain: post-test minus pre-test | Paper tests | Positive for most participants |
| Win rate per mission | `missions[].win` | Roughly 50-70% for missions 1-3 |
| Phase 7 reached | `missions[].objectiveReached` | Falls from mission 1 to mission 3 |
| Seconds per mission | `missions[].seconds` | Under 8 minutes |
| Cheap early blocks | `phases[].by` in phases 1-3 | Not the same 1-credit card in every mission |
| Quiz on controls | `quiz[]` with `kind: control` | At least 2 of 3 correct |

Changes to the score system and to the mission thresholds will be decided only after these data are collected.
