# 09 - CSIRT Academy and interface simplification

Status: implemented on branch `feat/accademia`, **to tune after playtest**. No player data yet: the evaluation will happen in the 5-8 student playtest. Plan: `docs/superpowers/plans/2026-12-07-academy-and-simplification.md`.

## Why

The first mission put about twenty different cards in front of the player at once (21 techniques, 10 defenses in the deck, jokers, credits, SOC, fallbacks, Mult). The audit of December 2026 found that even experienced players read too much before acting. The Academy (*Accademia CSIRT di Calvera*) teaches the game one kill chain phase at a time, as short missions rather than a tutorial, and ends with the player hired into the Scudo task force.

## Structure

Seven lessons. Lesson *n* puts only phases 1..*n* in play: the other columns are hidden (`body[data-acph]`, `css/academy.css`) and their result is set to `off`, so they never count. Each lesson adds one phase and at most one rule.

| Lesson | Phases | Turns | Threshold (*Soglia*) | Reserves | Known cards | New rule |
|---|---|---|---|---|---|---|
| 1 | 1 | one | 50 | 0 | all | Each defense stops only some techniques (tiles on the card) |
| 2 | 1-2 | one | 100 | 0 | all | The adversary's character tells you what to expect |
| 3 | 1-3 | one | 160 | 0 | all | Each defense costs credits |
| 4 | 1-4 | two | 220 | 0 | all but the new phase | Face-down card and SOC analysis |
| 5 | 1-5 | two | 260 | 1 | all but the new phase | Fallback: a second, different defense |
| 6 | 1-6 | three | 300 | 1 | all but the new phase | Defense = Coverage x Mult; tap the Shield bar to see the math |
| 7 (exam) | 1-7 | three | 350 | 1 | 3 at random | Unknown character; if phase 7 gets through the attack is lost |

Thresholds grow to 350, the threshold of Valdoria (Act I mission 1). They are new numbers, to be tuned after the playtest. Lessons 1-3 give 2 extra credits in the first turn, lessons 4-7 give 1.

## Three characters

Each lesson has one adversary character, and the character always uses the same move in each phase. Reading the character tells the player which defense to bring. The briefing shows a table *character, move, defense* for the new phase, with today's character highlighted.

| Phase | Noisy (*Il Rumoroso*) | Patient (*Il Paziente*) | Manipulator (*Il Manipolatore*) |
|---|---|---|---|
| 1 Reconnaissance | Active scanning (T1595) | Identity gathering (T1589) | Phishing for information (T1598) |
| 2 Weaponization | Obtain capabilities: tool (T1588.002) | Develop capabilities: malware (T1587.001) | Lookalike domain (T1583.001) |
| 3 Delivery | External remote services (T1133) | Supply chain compromise (T1195.002) | Spearphishing attachment (T1566.001) |
| 4 Exploitation | Exploit public-facing application (T1190) | Valid accounts (T1078) | Malicious macro (T1204.002) |
| 5 Installation | Create account (T1136) | Create or modify system service (T1543.003) | Boot or logon autostart execution (T1547) |
| 6 Command and control | Web protocols (T1071.001) | DNS (T1071.004) | Remote access software (T1219) |
| 7 Actions on objectives | Exfiltration (T1041) | Data destruction (T1485) | Data encrypted for impact (T1486) |

Techniques and counters come from `G.TECH` and `G.DEFS`, so ids and controls follow `js/data.js`. The lesson collection is one counter per move (a starting defense when there is one), so it grows by about three cards per lesson: 3, 6, 9, 11, 11, 14, 15. The proposed deck puts first the counters of today's character, and in lessons 1-6 those cards are drawn first: the lesson is reading the character, not luck. The exam has no help: the character is drawn at random and the player works it out from the revealed cards.

## Story

The first screen is a title card (*Accademia CSIRT di Calvera*). Each lesson opens with a lesson card and one line from Nico. After the exam: diploma, top score of the class; Alba Ferri, director of Scudo, has followed the course and hires the player into the task force; first assignment, Valdoria. Then the normal start screen (deck and threat) and Act I.

## Flow and code

- Offered at the first *Nuova campagna* (replaces the old one-turn tutorial offer; "Skip, I know the game"), and from the *Accademia* button in *Altro*. Off in `?playtest`.
- `js/game/academy.js`: campaign `academy` registered with `G.campaign`; hooks `newCampaign`, `runIntro`, `afterDebrief`; bus `run:start`, `mission:start`, `mission:end`. `G.TURNS` is swapped per lesson and restored on any other run.
- Ephemeral runs: no campaign save, no news, no rewards, no achievements (`codex.js` ignores `camp === 'academy'`). Progress in the new key `scudo-accademia-v1` (`done`, `grad`, `offered`). A won lesson moves on; a lost lesson is replayed.
- `end.js`: the win rule uses `foe.phases` when present; the phase 7 rule applies only when phase 7 is in play.
- Test: `?autotest=academy` plays the seven lessons and ends with `ACADEMY OK`; `&lesson=7` starts at the exam.

## Interface simplification (same branch)

| # | Change | Where |
|---|---|---|
| 1 | One score indicator: the Shield bar; Coverage x Mult opens on tap | `css/simple.css`, `js/game/shieldbar.js` |
| 2 | After a mission one screen: the Gazette headline in one line and the story on request (*Leggi la Gazzetta*, *Guarda la storia*) | `js/game/end.js` |
| 3 | Columns no longer repeat the possible techniques in text (the tiles already show them) | `css/simple.css` |
| 4 | Rules and Layout only in the Menu | `css/simple.css` |
| 5 | Briefing: one goal line, adversary profile as symbols (name on tap), deck grid behind *Cambia mazzo* | `js/game/prep.js` |
| 6 | Jokers: a short text (at most 10 words) on the card and in the tooltip; the full text stays in the card's title | `js/data.js` (`s`), `js/ui.js`, `js/game/core.js` |
| 7 | Achievement toasts only in the debrief and on the title screen | `js/game/menu.js` |
| 8 | Phone: only the current turn's columns while deciding; smaller Menu button | `css/simple.css` |
| 9 | The automatic Gazette and story scenes no longer interrupt the flow to the shop (see 2) | `js/game/end.js`, `js/autotest.js` |

## Follow-up: deck, phase focus, hints, cutscenes (December 2026)

| Change | Where |
|---|---|
| Deck section always visible, with tabs *In the deck* / *Whole collection* (*Nel mazzo* / *Tutta la collezione*) | `js/game/prep.js`, `css/deck.css` |
| Filter by phase (1-7) and by action (*Agisce su*: mail and messages, malware, passwords and accounts, network and internet, people, suppliers, data) | `js/game/prep.js` (`ACTIONS`) |
| Cards that stop none of the adversary's possible techniques are marked *Not needed here* (*Non serve qui*); a warning lists them and *Replace them* (*Sostituiscile*) swaps them for useful cards of the collection. Phases with no information count every technique of that phase as possible | `js/game/prep.js` (`possibleFor`) |
| In play, with no card selected, tapping a phase marks the cards in hand that stop it (*Stops it* / *Maybe* for a face-down card) and dims the others | `js/game/phasefocus.js` |
| *Next time* (*Prossima volta*) in the debrief only suggests a card that was in hand when the phase was resolved; if the card had been used in another phase, or never reached the hand, the tip says so | `js/game/end.js`, `js/game/attack.js` (`entry.handK`) |
| Cutscenes already seen (intro, Alba's call, mission scene) are skipped and the game goes straight to the briefing; *Watch the scene again* (*Rivedi il filmato*) replays them. New key `scudo-visti-v1` | `js/game/boot.js` |
| Side hand on desktop: no fan overlap, the selected card no longer covers the row above | `css/layout.css` |
| Supply chain icon (`boxin`) redrawn as a sealed parcel with an X: it looked like the exfiltration icon (`boxout`); GDD tiles updated | `js/data.js`, `docs/manual/` |
| Hand at the bottom (tablet, phone): the action bar docks above the hand while deciding, so *Avanza* is always on screen; compact on phones | `css/simple.css`, `js/game/layout.js` (`--handH`) |
| Shop: smaller map, the cards for sale are on the first screen | `css/simple.css` |
| Turn text: the rule about unspent credits and kept cards is shown once (mission 1, turn 2) | `js/game/core.js` |
| Empty joker box at the top hidden (the shop introduces jokers) | `css/simple.css` |
| Phone: achievement toast is a one-line pill next to the Menu, it no longer covers the debrief title | `css/simple.css` |
| *Next time* says when the card was in hand but the credits had run out | `js/game/end.js` (`entry.credits`) |
| Card names and technique labels on the track never go below about 10 px; the picture shrinks instead | `css/simple.css` |
| Achievement toast at the top right on every screen, it no longer covers screen titles (Archivio, debrief) | `css/simple.css` |
| Larger touch areas: the phase 5 and 7 "!" (about 40 px) and the profile symbols in the briefing (38 px) | `css/simple.css` |
| *Server sequestrato*: smaller scene, compact *Rank up* strip, *Continua* always on screen | `css/simple.css` |
| Briefing: *Rivedi il filmato* is a link next to the title; on phones the campaign route is a row of numbers | `js/game/prep.js`, `css/deck.css` |
| *Accademia* stays in the main title row until it is completed | `js/game/academy.js` |

