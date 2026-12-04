# 6. Story extension and extras

Status: design, team decision of 2026-12-04. The six missions, their incidents and the clues stay as they are. This chapter adds characters, scenes between missions and visual extras, all in the existing pixel style. The skill `narrative-campaign` and the checklist in `cyber-accuracy` apply.

## 6.1 Goals

- Give the campaign faces and voices, so that the player cares about Calvera and about the team.
- Make the thread (the black circle, the eclipse) visible and satisfying to follow.
- Add moments that players remember and share, without adding reading load to the missions.

Writing rules:
- At most 2 lines per speech bubble and 3-6 bubbles per scene.
- Every scene is skippable with one tap.
- Teach by situation, never by lecture: a character reacts to what happened.
- Security facts follow the cyber-accuracy skill.

## 6.2 Cast

All characters are fictional. Each has a pixel portrait drawn in code (32×32, 2-3 expressions).

| Character | Role | Voice | Function |
|---|---|---|---|
| **Alba Ferri** | Director of Scudo | Calm, dry, protective | Opens each mission with the phone call; reacts to wins and losses |
| **Nico Sarti** | Junior analyst, first week on the job | Curious, ironic, a bit anxious | Says what the player may be thinking; gives the in-mission tips in missions 1-2 |
| **Lince** | Veteran threat hunter | Few words, precise | Connects the clue to the thread; tells the real incident in one line in the debrief |
| **Eclissi** | The final adversary | Polite, cold, glitched text | Writes to Scudo over a hijacked channel after missions 2, 4 and 5 |

## 6.3 Structure

| Act | Missions | Title | What changes |
|---|---|---|---|
| Prologue | Before M1 | *Il telefono di notte* | Today's intro, followed by the first call: Alba introduces Nico and the team |
| Act I | M1-M2 | *Rumore* | The attacks look like noise; Nico thinks they are unrelated; Lince is not sure |
| Act II | M3-M4 | *Il filo* | Money and targets point to one sponsor; the evidence board fills up |
| Act III | M5-M6 | *Eclissi* | The name appears; the last mission is on election night |
| Epilogue | After M6 | *La luna torna* / *Buio* | Ending for a win or a loss, credits, a post-credits message |

## 6.4 New scenes and extras

| # | Extra | Where | Description |
|---|---|---|---|
| 1 | **La chiamata** | Start of each mission, before the cutscene | A pixel phone rings in the dark operations room. One tap answers it, and Alba says in 1-2 bubbles which city is under attack. It turns the start of a mission into a ritual. |
| 2 | **Sala operativa** | Between missions, before the shop | A short dialogue in Scudo's operations room (monitor wall, coffee, the phone, the evidence board), with 3-5 bubbles and a win or loss variant. Nico, Alba and Lince react to the mission. |
| 3 | **Bacheca delle prove** | Inside the operations room | A cork board with pinned pixel photos of each adversary's emblem, the clue cards and red string between them. After each mission a new pin drops and a string stretches to the black circle in the middle. At M5 the circle becomes the eclipse. |
| 4 | **Gazzetta di Calvera** | End of each debrief | A newspaper front page spins in (pixel art), with a headline that depends on the result. Examples: "Valdoria, l'acqua scorre: respinto l'attacco al portale", "San Brivio, ospedale al buio: reparti in emergenza". Each has a one-line subtitle with the lesson. |
| 5 | **Canale cifrato** | After M2, M4 and M5 | The screen glitches and a terminal window opens by itself: Eclissi writes 2-3 lines with a typing effect and signs with the black circle. The player cannot reply, and the window closes itself. |
| 6 | **Avvio di SCUDO-OS** | First launch only, skippable | A fake boot sequence (BIOS lines, `scudo-os v1.0 … OK`, a modem handshake) dissolves into the title screen. It is shown once and is not shown again after that. |
| 7 | **Finale** | After M6 | **Win:** the full eclipse slowly opens and the moon comes back over Rocca Ardenza while the city lights turn on one by one. **Loss:** the city goes dark, block by block. |
| 8 | **Titoli di coda** | After the finale | Credits roll over the night city: the authors, the course, Prof. Veronica Rossano and the University of Bari. A **Crediti** button is also added on the title screen. |
| 9 | **Messaggio dopo i titoli** | After the credits, only on a win | A last encrypted message: "Avete spento un'eclissi. Ne arriveranno altre." Then a hint that threat levels are unlocked (it links the story to replay). |
| 10 | **Easter egg** | Title screen | The Konami code (↑↑↓↓←→←→BA), or five taps on the moon on phones, unlocks the secret cosmetic table theme **Fosfori verdi** (green CRT terminal), with a short glitch. |

## 6.5 Story text (Italian, first draft for the narrative designer)

**La chiamata, M1.**
- Alba: «Valdoria. Qualcuno sta bussando al portale dell'acquedotto.»
- Alba: «Nico, è il tuo primo giorno: guarda e impara.»

**Sala operativa after M1, win.**
- Nico: «Hacktivisti con uno strumento fatto così bene? Strano.»
- Lince: «Non l'hanno scritto loro. Guarda la firma.»
- (A pin drops: the black circle.)

**Canale cifrato after M2.**
- «Bel lavoro a San Brivio. Gli ospedali sono fragili, vero?»
- «Ci vediamo alla prossima luna.» ●

**Canale cifrato after M4.**
- «Avete trovato il filo. Peccato che il gomitolo sia così grande.» ●

**Canale cifrato after M5.**
- «Avete una data cerchiata. Anche noi.» ●

**Gazzetta, loss example (M3).**
- "Altamare, terminal fermo: code ai distributori"
- "Un account VPN senza secondo fattore ha aperto la porta."

The narrative designer writes the full set: one call per mission, a win and a loss variant for each operations-room scene, one headline per mission and result, and the three encrypted messages. Every line is checked against the facts in `js/data.js` (`real`, `after`).

## 6.6 Technical notes

- Story text lives in `js/data.js` under `G.STORY`, with keys such as `calls`, `room`, `news` and `channel`. The players (dialogue with portraits, newspaper, encrypted channel, phone, evidence board) live in a new `js/story.js` and `css/story.css`. Portraits and backgrounds are drawn in code, like `js/scenes.js`.
- Every scene is skippable with one tap. Under `prefers-reduced-motion` the result is shown without animation.
- `?autotest` skips story scenes automatically, and `?autotest=story` stops on the first operations-room scene.
- `?playtest` keeps the story scenes, which are short and part of the experience. It turns off the boot sequence and the easter egg.
