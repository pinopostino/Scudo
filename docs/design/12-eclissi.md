# 12 - Operazione Eclissi (secret attacker mode)

Status: built on branch `feat/eclissi`. Every number below is provisional, **to tune after playtest**. No player data yet.

## Why

In the campaign the player defends Calvera against attackers the game controls. In the secret mode the roles swap: the player works for Operazione Eclissi and attacks the same six cities, while the Scudo team defends. The player builds each attack phase by phase, then watches a defender read the clues and place controls. The aim is to show what a defender sees and where a chain breaks: the result of every city lists each phase of the player's chain and the defense that stopped it. The ending sends the player back to defending.

## Goals, non-goals

- Goals:
  - The same rules as the attacker in *Sfida a due* (`10-duel.md`): chain of seven techniques, budget, up to 2 reserves, 3 bans, the same round rule.
  - A computer defender that plays on the real table, one card at a time, so that the player watches the defense being built.
  - Six cities with rising difficulty, story scenes in the existing pixel style, a "villain" audio and visual theme.
  - Unlocked by a cheat code on the title screen.
- Non-goals:
  - New mechanics for the attacker during the defender's turns (option B, one move per turn, was discussed and not chosen).
  - Score (Copertura x Molt), jokers, shop and progression rewards.
  - Real malware behaviour of any kind: the ransomware is a scene drawn in the page.

## Unlocking

| Device | Code |
|---|---|
| Keyboard | Type `ECLISSI` on the title screen |
| Touch | Tap the big title word 7 times, each tap within 1.5 s of the previous one |

The existing easter egg (Konami code or five taps on the moon, theme *Fosfori verdi*) is unchanged.

After the code a sequence of about 15 seconds plays. It is skippable at any moment with *Salta*:

1. The title freezes. The music stops with a falling "tape stop" sound.
2. Video noise covers the screen. The word SCUDO is overwritten letter by letter with ECLISSI.
3. A fake ransomware window opens: *ECLISSI-LOCKER*, "IL TUO SCUDO È STATO CIFRATO", eight game files marked *cifrato* one at a time, a progress bar, a countdown, a padlock that closes. A line in the window says that it is only a scene and that no file was touched.
4. The window glitches and closes. The head of Operazione Eclissi appears and speaks four lines. There is no voice: the mouth moves letter by letter and a short low digital pulse plays every two letters.
5. The stamp "OPERAZIONE ECLISSI ATTIVATA" closes the sequence. The title becomes ECLISSI and the villain music starts.

With reduced motion the window appears already filled, without noise or flashes, and the lines appear whole.

## The title in Eclissi mode

- The title scene shows the capital with the moon fully eclipsed and the city lights going out. A red tint sits over the scene.
- The logo reads ECLISSI with an offset glitch. The tagline is "Sei città. Sei catene. Le costruisci tu.".
- Buttons:
  - *Inizia l'operazione*, then *Continua · city* or *Rigioca l'operazione*.
  - *Come si attacca*: the rules in five lines.
  - The music toggle.
  - *Torna a Scudo*: the normal title. Once the mode is unlocked, *Operazione Eclissi* in *Altro* switches back without typing the code again.

## The head of Operazione Eclissi

The character already exists in the campaign: "polite, cold, glitched text", writing over a hijacked channel. This mode gives the character a face:

- A 48x48 pixel portrait drawn in code (`js/game/eclissi-face.js`).
- A dark hood in front of the golden corona of an eclipse, with a red rim light.
- A black disc with a golden ring over the left eye, and a narrow red right eye that blinks.
- Five mouth frames: closed, half open, open, round and a cold smile. The frame follows the letter being typed: open vowels open the mouth, *i* and *u* half open it, consonants alternate, pauses close it.
- Light glitch strips, as in the existing portrait.
- The name stays *Eclissi*: the character has no personal name.

## Story

The player is *Nodo 7*, recruited by Eclissi after defending Calvera "better than anyone". The six missions are the Act I attacks seen from the other side: the groups of the campaign were contractors, and the player coordinates them.

| # | City | Briefing (Eclissi) | After a win |
|---|---|---|---|
| 1 | Valdoria, waterworks | The Nottola Collective makes noise; "it's only a test" | "You understand how a chain moves" |
| 2 | San Brivio, hospital | Ryvex wants the ransom, Eclissi wants the reaction time; "leave the signature, the black circle" | "Now they know we exist" |
| 3 | Altamare, oil terminal | Vorago pays up front, someone else bought the passwords; "an access everyone forgot" | "Next stop: Lumera" |
| 4 | Lumera, bank | Through the supplier; "Scudo is starting to see the circle" | "The supplier didn't even notice" |
| 5 | Monteluce, power station | Gru Cenerina is patient; "now Scudo is hunting you" | "One night to go" |
| 6 | Rocca Ardenza, election night | "All the earlier attacks were rehearsals"; Alba Ferri and the whole team defend | Ending |

- The briefings follow the clue chain of the campaign (black circle, same malware, the funder, the supply chain, the date). They do not contradict it, and they contain no instructions beyond the cards already in the game.
- After a loss Eclissi gives one of three lines, for example "A single control in the right place. Study it, then try again."
- Ending: Calvera in the dark, then Eclissi's last lines: "Now you know where a chain breaks: wherever nobody is looking. Alba Ferri needs someone like you. Go back to defending." Then the card "Fine dell'operazione", which points to the Scudo campaign.

## A city, step by step

1. **Briefing scene**:
   - The map of Calvera (cities already taken shown cracked in red, the moon darkening city by city), then the city scene. Eclissi speaks three lines.
   - Button: *Prepara l'attacco*. After a loss the retry skips the briefing.
2. **Attack**:
   - The attacker screen of *Sfida a due*, with its 2-minute clock and the label "Operazione Eclissi · city".
   - Chain of seven techniques, reserves and 3 bans, with the same cover panel ("IMPARABILE" when every stopper is banned).
3. **Scudo reads the clues**:
   - Ten blue card backs arrive one at a time under the Scudo emblem. The banned defenses are listed.
   - The defender's deck stays hidden, as in the duel.
4. **The table**:
   - The real game table. The Scudo team plays it: it uses its SOC analyses on the latest face-down phases of the turn, selects a card, places it in a phase, then presses *Avanza*. There is about half a second between actions.
   - The player cannot act on the table; Esc still opens the Menu.
   - A bar at the top shows:
     - Eclissi's face, which comments on the turn, the analyses and every phase ("Phase 3 passed.", "They found phase 5.").
     - The player's seven techniques, one icon per phase, marked as current, analysed, blocked or passed.
5. **Result**:
   - Win: the city scene goes dark under a growing black disc with a golden ring, stamp *CITTÀ AL BUIO*.
   - Loss: a blue Scudo scan crosses the city, stamp *TRACCIATO*.
   - Both show the count of blocked phases, an Eclissi line, and the chain phase by phase with the defense that blocked each phase.
   - Buttons: *Prossima città* (or *Il finale*), *Riprova*, *Torna al titolo*.

**Round rule:** the attacker takes the city when the defender does not win under the duel rule. The defender wins by blocking phase 7 plus another phase, or 4 phases (`G.DUEL.winBlocks`, `winWith7`). A lost city is replayed without losing the others.

## The computer defender

`js/eclissi-cpu.js` contains pure rules with no DOM. They are used both in the game and in the simulator. The model follows the `novice` and `expert` bots of `tests/duel-sim.js`.

- **Reading the clues:**
  - For each phase the defender guesses the real technique with probability `q`. Otherwise it believes a random technique among those possible in that phase: the same icons a human sees under the clue.
  - A card revealed by an analysis, or by a broken chain, tells the truth.
- **Deck:**
  - For phase 7 first, then for phases 1-6, it takes the cheapest allowed defense that stops the believed technique.
  - For each reserve it adds a defense for another technique possible in that phase.
  - It fills the deck with the defenses that stop the most techniques.
- **Turn:**
  - It uses `scouts` analyses on the latest face-down phases of the current turn.
  - Then, phase 7 first, it places the cheapest card in hand that stops the believed technique. Where there is a reserve it places a second, different card for another technique.
  - It follows the table limits: credits, at most 2 cards per phase, only the phases where the card works.

### Levels (provisional, to tune after playtest)

| City | q | Analyses | SIMULATED attacker wins, random attacker | SIMULATED attacker wins, smart attacker |
|---|---|---|---|---|
| 1 Valdoria | 0 | 0 | 68% | 88% |
| 2 San Brivio | 0.1 | 0 | 59% | 84% |
| 3 Altamare | 0.25 | 1 | 46% | 78% |
| 4 Lumera | 0.35 | 1 | 39% | 74% |
| 5 Monteluce | 0.5 | 2 | 26% | 66% |
| 6 Rocca Ardenza | 0.6 | 2 | 19% | 62% |

SIMULATED with `node tests/eclissi-sim.js` (n = 3000 per cell, seed 7):

- The "random" attacker fills the chain and the bans at random.
- The "smart" attacker bans every stopper of its weakest phase and uses both reserves.
- Bots are not players: the table says how the levels lean, not how students will play. The first targets are set so that a first attempt usually succeeds; the capital is meant to need a planned chain.

## Audio

- `js/audio.js` gains a mood, `A.mood('eclissi')`, that replaces every track with a villain version:
  - `dark`: D Phrygian at 66 bpm, sawtooth bass, a heartbeat kick.
  - `darkatk`: a Phrygian ostinato at 132 bpm with a straight kick.
- New stingers:
  - `tapestop` and `glitch`, for the unlock sequence;
  - `lock`, a closing padlock;
  - `blackout`, a city going dark.
- The music still follows the player's toggle. The unlock sequence turns it on.

## Saves

New key `scudo-eclissi-v1`: `{ unlocked, on, m (next city), done, tries }`. The campaign save and the profile are not touched. With `?autotest` nothing is written.

## Files

| File | Content |
|---|---|
| `js/eclissi-cpu.js` | Computer defender, pure rules, levels |
| `js/game/eclissi-face.js` | Portrait, mouth frames, the talking box |
| `js/game/eclissi.js` | Code, ransomware scene, title theme, cities, the defender on the table, results, ending, `?autotest=eclissi` |
| `css/eclissi.css` | Title theme, ransomware window, scenes, top bar |
| `js/i18n/en-eclissi.js` | English texts |
| `tests/eclissi-sim.js` | Checks of the defender (legal moves, deck of 10, no banned card, levels never easier) and SIMULATED rates; ends `ECLISSI CPU: OK` |

Hooks into shared files, marked `hook Scudo 3.0`:

- `G.titleArgs` in `js/cutscene.js`: the title scene arguments, used for the eclipsed moon.
- `A.mood` and the four stingers in `js/audio.js`.
- `M.label` in the duel attack screen (`js/game/duel.js`).
- In `js/game/cardzoom.js`, the card close-up hint is not shown when Scudo plays the cards.

## Tests

- `index.html?autotest=eclissi` plays the code, the six cities (retries included) and the ending, and ends `ECLISSI OK`. After two losses in the same city the test defender plays blind, so the run always reaches the ending.
- Run it on desktop and at 360x740, also with `&lang=en`.
- `node tests/eclissi-sim.js` must print `ECLISSI CPU: OK`.
