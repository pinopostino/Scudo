<div align="center">

<img src="docs/logo.png" alt="Scudo" width="420">

A serious game about cyber defense along the Cyber Kill Chain

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?logo=css&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)

**[Play online](https://pinopostino.github.io/Scudo/)** · [Game Design Document (PDF)](docs/manual/Scudo-GDD.pdf) · [Concept](docs/CONCEPT.md) · [Design documentation](docs/design/README.md) · [Playtest protocol](docs/playtest/README.md)

</div>

Scudo is a single-player card game about cyber defense that runs in the browser. The player leads the national incident response team of a fictional country and has to stop six attacks on its critical infrastructure by breaking the attacker's kill chain, then a second act of four attacks by the network behind them. Before the campaign, the CSIRT Academy teaches the kill chain one phase at a time; after it, *Sfida a due* lets two players face each other on the same device, one building the attack and the other defending.

The game is playable online at <https://pinopostino.github.io/Scudo/>, with no installation, and can be installed as an app that also works offline. The interface is in Italian, with an English version.

The game was developed for the course *Serious Games for Cyber-Security* (Prof. Veronica Rossano), Master's Degree in Computer Science, University of Bari Aldo Moro.

**Authors:** Giuseppe Cannone, Pietro De Giglio, Tiziano Gadaleta, Antonio Marco Giglietto, Riccardo Zagaria.

![Title screen](docs/screenshots/01-title.png)

## Overview

The Republic of Calvera is small and depends on its networks for water, health care, energy and banking. Six weeks before the national election, six cities are attacked one after another by groups that look unrelated. After each mission the player finds a clue that links the attacks. The last mission takes place in the capital on election night.

| | |
|---|---|
| Genre | Strategy card game with a story campaign |
| Campaign | Act I: 6 missions; Act II "La Rete di Eclissi": 4 more, unlocked after the credits. Each mission is based on a real incident |
| Attack cards | 28 MITRE ATT&CK techniques (6 of them in Act II) |
| Defense cards | 34 security controls (6 added in Act II, 8 only in the two-player duel) |
| Jokers | 16 security practices that change the rules (5 of them in Act II) |
| Simulations | An animated pixel scene for every card |
| Progression | 8 ranks, 8 headquarters upgrades, 4 starting decks, 8 threat levels, cosmetics, 25 achievements |
| Modes | Story campaign (Act I and Act II), Accademia CSIRT (seven short lessons), Sfida a due (two players, attacker against defender), Sfida online (the same duel on two devices, with a room code), Operazione del giorno (one shared mission a day), Turno di prova (tutorial), Archivio MITRE (collection) |
| Extras | Events between missions, bosses with signature mechanics, holographic card editions, card close-up with explanation, hand position and card size chosen by the player, chiptune soundtrack, installable offline app |
| Platform | Any recent desktop or mobile browser |
| Language | Italian (English with `?lang=en` or the switch on the title screen) |

## How to play

1. **Briefing.** Read the adversary profile, which lists the techniques the attacker may use in each phase. Choose 10 defense cards from your collection.
2. **Attack.** The attack follows the seven phases of the Cyber Kill Chain and is played in three turns: phases 1-3, phases 4-5 and phases 6-7.
3. **Defend.** Each turn you receive credits. Each defense card costs credits and can only be placed on the phases where that control works. You can also ask the SOC to reveal a hidden attack card. The first analysis in each turn is free.
4. **Score.** Each block adds the card's points to *Copertura* (coverage) and raises *Molt* (the multiplier): +2 in phases 1-3, +1 in phases 4-7. The defense score is Copertura × Molt. During the attack it fills the *Scudo città* bar; tapping the bar shows the sum.
5. **Win.** You repel the attack if the defense score reaches the mission threshold and phase 7 is blocked.
6. **Fallbacks.** A blocked attacker can spend a reserve to switch to another technique from its profile. A phase only scores if a second, different defense also stops the fallback.
7. **Campaign.** A lost attack costs one of three Resilience points. Between missions you spend funds in the shop on new cards, jokers and upgrades.
8. **Rewards and career.** After each mission you decrypt a seized attacker server. It is worth 1 to 3 stars: one for the win, one for blocking early and one for stopping every fallback. Stars give XP and *Reputazione*. XP raises your rank in the CSIRT, from Stagista to CISO, which unlocks starting decks, threat levels for replay and cosmetics. Reputazione builds the rooms of Scudo's headquarters, each a permanent upgrade based on a real security practice.

Double-clicking (or double-tapping) any card opens a close-up with what it does in play. Tapping a phase with no card selected highlights the cards in hand that stop it.

The full rules are under **Come si gioca** on the title screen and under **Regole** during a mission.

## Sfida a due

Two players share one device: one attacks, the other defends, and the roles swap every round. The first to win 3 rounds wins the match.

1. **Names and emblems.** Each player writes a name, or picks a random one, and chooses a pixel emblem that stays next to the name on the scoreboard.
2. **Coin toss.** An animated toss decides who attacks first.
3. **Attack.** The attacker builds a chain of seven techniques, one per phase, with a budget of 18 points. Each technique must follow realistically from the one before. The attacker can add up to 2 reserves (a second technique on a phase) and bans 3 defenses. The ban screen shows how many defenses can still stop each phase, and marks it *IMPARABILE* when none are left.
4. **Defense.** The device passes to the defender, who reads one clue per hidden phase, picks 10 defenses and plays the attack on the normal table, with 3 credits a turn and 2 free analyses.
5. **Round.** The defender wins the round by blocking phase 7 and at least one other phase, or any 4 phases. A phase with a reserve counts only if the reserve is blocked too.

Every choice has a clock, and a hand-over screen hides each player's choices from the other. The duel numbers are to be tuned at the playtest; a bot simulation (`node tests/duel-sim.js`, SIMULATED) set them so that a skilled defender has a small edge. Design: [docs/design/10-duel.md](docs/design/10-duel.md).

| | |
|---|---|
| ![Duel start](docs/screenshots/21-duel-start.png) | ![Coin toss](docs/screenshots/22-duel-toss.png) |
| ![Attack builder](docs/screenshots/23-duel-builder.png) | ![Bans](docs/screenshots/24-duel-bans.png) |

## Sfida online

The same duel with each player on their own device. **ONLINE** on the title screen: one player chooses **Crea stanza** and gets a 5-character code, the other chooses **Entra con codice** and types it. When both press *Sono pronto* the match starts, with the same rules, clocks and rounds as *Sfida a due*.

- The attacker builds the chain on their device and then watches the defense live: which defenses are placed on each phase and how each phase ends.
- The defender waits while the attack is built (the attacker's clock is shown), then sees the banned cards, chooses the deck and plays on the normal table.
- A button on the left opens **Emote**, **Frasi** and **Chat**. Eight animated pixel emotes (Bit laughing *HEHEHE*, crying on a blue screen, raging, *GG!*, a glitching *Pwned!* skull, *Facile.* with sunglasses, *Buffering…*, and a burning firewall saying *Tutto ok.*) fly onto both screens with a bounce, sparks and an 8-bit sound. *Frasi* has ready-made cyber taunts, *Chat* short messages, and a mute button hides the opponent's.
- A player who drops has 2 minutes to come back; after that, or if they leave, the other wins by forfeit.

The rooms run on a small free server (a Cloudflare Worker in `server/`, see `server/README.md`); the game itself still has no dependencies. Nothing is stored about the players except the nickname and emblem, for the life of the room. Design: [docs/design/11-online.md](docs/design/11-online.md).

### Operazione Eclissi (secret mode)

<details><summary>Spoiler: how to unlock it and what it is</summary>

Type **ECLISSI** on the title screen (on a phone: tap the title word 7 times quickly). A fake ransomware takes over the screen, *only a scene in the game*, and the head of Operazione Eclissi, a hooded pixel face with an eclipse over one eye, speaks to you with a moving mouth. The title becomes ECLISSI and the music turns villainous.

Then you play the other side: the same six cities of Act I, attacked with the rules of the *Sfida a due* attacker (a chain of seven techniques, budget, reserves, 3 bans) against the Scudo team played by the computer, which reads your clues and places its defenses on the table while you watch. Scudo gets better city after city; a lost city can be replayed. Every result shows which defense stopped each phase of your chain. Design: [docs/design/12-eclissi.md](docs/design/12-eclissi.md).

</details>

## Learning objectives

After playing, the player should be able to:

1. name the seven phases of the Cyber Kill Chain and explain why stopping an attack early is worth more;
2. match common attacker techniques with the security controls that stop them;
3. apply defense in depth against an attacker who changes technique when blocked;
4. decide which risks to cover and which to accept when resources are limited.

Each mission reproduces a documented incident. The debrief at the end of the mission summarises the incident and its lesson.

| Mission | Target | Adversary | Real incident |
|---|---|---|---|
| 1. Valdoria | Water utility | Hacktivists | Equifax, 2017 |
| 2. San Brivio | Hospital | Ransomware gang | Irish health service (HSE), 2021 |
| 3. Altamare | Fuel terminal | Organised crime | Colonial Pipeline, 2021 |
| 4. Lumera | Bank | Supply-chain attackers | Target, 2013 |
| 5. Monteluce | Power plant | State-sponsored group | Ukrainian power grid, 2015 |
| 6. Rocca Ardenza | National election | Final adversary | NotPetya, 2017 |

Act II, *La Rete di Eclissi*, unlocks after the credits:

| Mission | Target | Adversary | Real incident |
|---|---|---|---|
| 1. Brenna | Digital services agency | Gli Orologiai | SolarWinds, 2020 |
| 2. Castelmaro | Port and coastal businesses | Franchising Karsa | Kaseya, 2021 |
| 3. Pontedoro | National file transfer platform | Gruppo Tenaglia | MOVEit, 2023 |
| 4. Solenza | Calvera Go, internal systems | I Sussurri | Uber, 2022 |

The learning objectives, task analysis and mission design are described in detail in [docs/design](docs/design/README.md).

## Screens

**Cutscene.** Each mission opens with a short animated scene that introduces the city, what is at stake and the adversary.

![Cutscene](docs/screenshots/02-cutscene.png)

**Briefing.** The adversary profile and the choice of the deck. In later missions some phases of the profile are unknown.

![Briefing](docs/screenshots/03-briefing.png)

**Attack.** The seven phases with attack cards in red and defense cards in blue. The score is at the top right.

![Attack](docs/screenshots/04-attack.png)

**Debrief.** What happened in each phase, which defenses would have stopped what got through, the consequences for the next mission and the real incident.

![Debrief](docs/screenshots/05-debrief.png)

**Shop.** New cards, jokers and upgrades between missions.

![Shop](docs/screenshots/06-shop.png)

**Simulations.** Every attack and defense card opens a short animated pixel scene, such as a phishing email or a mail filter that quarantines it.

![Simulation](docs/screenshots/07-simulation.png)

**Seized server.** The reward after a mission: the server is decrypted, then the stars, XP, Reputazione and an item appear.

![Seized server](docs/screenshots/08-reward.png)

**Operations room.** Between missions the team (Alba, Nico and Lince) reacts to what happened, in front of the evidence board that links the attacks.

![Operations room](docs/screenshots/09-operations-room.png)

**Gazzetta di Calvera.** After each mission the national newspaper reports the result and its lesson.

![Newspaper](docs/screenshots/10-newspaper.png)

**Headquarters.** Reputazione builds and upgrades the eight rooms of Scudo's headquarters.

![Headquarters](docs/screenshots/11-hq.png)

**Events between missions.** Half of the time a mission is followed by a security dilemma, such as a supplier asking for permanent remote access. Each choice has visible consequences and a one-line "Perché".

![Event](docs/screenshots/12-event.png)

**Archivio MITRE.** Every technique and defense seen in play is collected, with its ATT&CK id, a link to attack.mitre.org, what counters it and a replay of its simulation. The same screen lists 25 achievements that teach a defensive habit.

![Archive](docs/screenshots/13-archive.png)

**Operazione del giorno.** One mission a day, the same for everyone, with a standard deck. The result can be copied as a spoiler-free text or downloaded as a pixel card.

![Daily result card](docs/screenshots/14-daily-card.png)

**Bosses.** The last missions of each act have a signature mechanic with a real-world rationale, such as MFA fatigue.

![Boss](docs/screenshots/15-boss.png)

**Accademia CSIRT.** Seven short lessons before Act I. Lesson *n* puts only phases 1 to *n* of the kill chain in play, against an adversary with one clear character (noisy, patient or manipulative). The last lesson is the exam.

![Academy](docs/screenshots/19-academy.png)

**Card close-up.** A double click on any card flies it to the centre of the screen, next to an explanation of what it does in play.

![Card close-up](docs/screenshots/20-card-zoom.png)

**Turno di prova.** An optional first mission where Nico points at each element and waits for the player to do it.

![Tutorial](docs/screenshots/16-tutorial.png)

**Atto II.** Four missions based on SolarWinds, Kaseya, MOVEit and the 2022 Uber breach, with new techniques, defenses and jokers.

![Act II briefing](docs/screenshots/17-act2-briefing.png)

**Sfida a due.** Two players on the same device. Each player picks a name and a pixel emblem, then a coin toss decides who attacks first. The attacker builds a seven-phase chain with a budget, can add up to two reserves and bans three defenses. The defender reads one clue per phase, picks ten defenses and plays the match. The defender wins a round by blocking phase 7 and one other phase, or any four phases. Roles alternate, first to three rounds. The numbers are to be tuned at the playtest (`docs/design/10-duel.md`).

**Editions.** Foil, holographic and certified cards shine and tilt with the pointer or the phone.

![Editions](docs/screenshots/18-editions.png)

**Phone.** On a phone the hand stays at the bottom of the screen and the table scrolls above it. The player can move the hand and enlarge the cards from the menu.

<img src="docs/screenshots/25-attack-phone.png" alt="Attack on a phone" width="300">

## Running the game

### Online

The game is published with GitHub Pages from the `main` branch: <https://pinopostino.github.io/Scudo/>. Every push to `main` updates the online version within a few minutes.

### On a Google Site

Google Sites cannot host the game's separate files, but it accepts a whole HTML page as embed code. To play Scudo from a Google Site without GitHub Pages:

1. Run `python tools/google-sites/build.py`. It writes `dist/scudo-google-sites.html`, one self-contained file (about 1.5 MB) with every stylesheet and script inlined.
2. In Google Sites choose **Insert > Embed > Embed code**, paste the whole content of that file and click **Next**, then **Insert**.
3. Drag the embed box to the full width of the page and make it tall enough (at least 700 px). On a phone the game fills the box.

The file is a snapshot: run the script again and replace the embed code after every change to the game. It leaves out the installable app (the service worker cannot run inside the embed), and the invite link of the online duel may not open the game, so share the room code instead.

### Locally

The game has no build step and no dependencies. Either:

- open `index.html` in a browser, or
- serve the folder with any static web server, for example `python -m http.server`, and open <http://localhost:8000>.

### Saving

Progress is saved in the browser's local storage, on the device in use:

- at every briefing;
- in the shop, offers included;
- during an attack, at the start of each turn and after every SOC analysis or discard.

Reloading the page resumes the same attack and does not undo a defeat. **Nuova campagna** on the title screen starts over.

The career (XP, rank, Reputazione, headquarters, unlocks, cosmetics) is stored separately and survives new campaigns. **Azzera profilo** in the headquarters resets it. With `?playtest` the progression is off, so every tester plays the same game.

## Project structure

| Path | Contents |
|---|---|
| `index.html` | Page markup and the order in which scripts and stylesheets load |
| `css/base.css` | Palette, page frame, header, shared animations |
| `css/pista.css` | Seven-phase track and columns |
| `css/carte.css` | Cards, editions, hover and selection |
| `css/tavolo.css` | Center strip, hand, debrief panel |
| `css/negozio.css` | Shop |
| `css/modali.css` | Modal windows and the responsive rules for the table |
| `css/briefing.css` | Briefing and deck selection, case study in the debrief |
| `css/cutscene.css` | Cutscenes, title screen, simulation windows |
| `css/finale.css` | Card frame and art, card animations, end of campaign, quiz, reduced motion |
| `css/progress.css` | Reward reveal, ranks, headquarters, profile, campaign choice, cosmetics |
| `css/story.css` | Dialogues, phone call, operations room, newspaper, encrypted channel, finale, credits |
| `css/mobile.css` | Phone and touch layout: hand fixed at the bottom, description box fixed at the top, larger tap targets |
| `css/clarity.css`, `css/menu.css` | "Ferma:" row, info buttons and counters; the *Altro* panel on the title and the pause *Menu* |
| `css/cards.css`, `css/layout.css`, `css/cardzoom.css` | Card size and symbol tiles; hand position chosen by the player; card close-up |
| `css/simple.css`, `css/deck.css` | Fewer things on screen during the attack (one score bar); deck filters in the briefing and phase focus in play |
| `css/academy.css`, `css/duel.css`, `css/online.css` | Accademia CSIRT; Sfida a due; Sfida online and its chat |
| `js/data.js` | Game content: phases, techniques, defenses, jokers, missions, icons, emblems |
| `js/sims.js` | The examples shown in the simulations |
| `js/game/core.js` | Constants, shared state (`G.st`), helpers, track, status panels, saving |
| `js/game/cards.js` | Cards in play: hand, placing defenses, drawing, discarding |
| `js/game/prep.js` | Resume from a save, briefing and deck selection |
| `js/game/attack.js` | Three-turn attack, phase resolution, debrief |
| `js/game/end.js` | End of an attack and of the campaign, summary, final quiz, data export |
| `js/game/shop.js` | Shop between missions |
| `js/game/boot.js` | Campaign start, rules window, title buttons, startup |
| `js/game/profile.js` | Progression: profile, XP and ranks, rewards, headquarters, decks, threat levels (tables in `G.PROG` in `js/data.js`) |
| `js/game/profileui.js` | Progression screens and animations |
| `js/story.js` | Story scenes: cast portraits, calls, operations room, newspaper, encrypted channel, boot, finale, credits |
| `js/pixscenes.js`, `js/pix/*.js` | Pixel scenes of the card simulations and the drawing kit `G.pix.kit` |
| `js/ui.js` | Card rendering and shared interface helpers |
| `js/scenes.js` | Pixel-art scenes for the cutscenes, drawn in code |
| `js/cutscene.js` | Cutscene and simulation player, title screen |
| `js/hooks.js` | Shared hooks for the Scudo 3.0 features: event bus `G.bus`, flow hooks `G.hooks`, campaign switch `G.campaign`, autotest stops, title buttons |
| `js/game/act2.js`, `js/pix/act2.js` | Act II: campaign wiring, unlock, new jokers, pixel scenes of the new cards (content in `js/data.js`) |
| `js/game/events.js` | Events between missions |
| `js/game/codex.js` | Archivio MITRE and achievements |
| `js/game/daily.js` | Operazione del giorno and the share card |
| `js/game/bosses.js` | Boss signature mechanics |
| `js/game/tutorial.js` | Turno di prova |
| `js/game/holo.js` | Holographic editions, tilt, shine, screen shake |
| `js/game/menu.js`, `js/game/shieldbar.js` | Title *Altro* panel and pause *Menu*; the *Scudo città* score bar |
| `js/game/cardzoom.js`, `js/game/layout.js`, `js/game/phasefocus.js` | Card close-up; hand position and card size; highlighting the cards that stop a tapped phase |
| `js/game/academy.js` | Accademia CSIRT, seven lessons before Act I |
| `js/duel-rules.js`, `js/game/duel.js` | Sfida a due: pure rules (no DOM, tested in Node) and the screens, clocks, coin toss and rounds |
| `js/game/online.js`, `js/game/emotes.js`, `server/` | Sfida online: rooms with a code, the attacker's live view, emotes, lines and chat, reconnection; the 8 animated pixel emotes; the room server (Cloudflare Worker) |
| `js/i18n/` | Language layer `G.t()` and the Italian and English tables |
| `manifest.webmanifest`, `sw.js`, `icons/`, `js/pwa.js` | Installable app and offline play (service worker only on https); `python tools/make-icons.py --sw` regenerates the precache list |
| `js/fx.js` | Particle effects |
| `js/audio.js` | Sound effects and music, synthesised with the Web Audio API |
| `js/bg.js` | Animated background |
| `js/autotest.js` | Automated playthrough, see [Development](#development) |
| `tests/` | Run with Node: `check-data.js` (content), `check-i18n.js` (every text has an English version), `check-duel.js` (duel rules), `check-online.js` (online room rules), `online-e2e.py` (two browser pages play an online match), `sim.js` and `duel-sim.js` (headless balance simulators, SIMULATED numbers) |
| `tools/` | `make-icons.py` (app icons and service worker precache list), `make-screenshots.py` (the screenshots in this file) |
| `docs/` | Concept, design documentation, Game Design Document (`docs/manual/`, HTML and PDF), playtest protocol, research notes, the logo and the screenshots in this file |

The scripts are plain JavaScript files loaded in the order listed in `index.html`. The game does not use ES modules, so it also runs when `index.html` is opened directly from disk. Each file in `js/game/` is wrapped in a function: mutable state is kept in `G.st` and functions shared between files in `G.k`.

All graphics and sounds are generated in code. Apart from the screenshots in `docs/`, the repository contains no image or audio files.

## Development

### Adding content

Most content is in `js/data.js` and can be added without changing the game logic:

- **Defense:** add an entry to `DEFS` with cost, points, icon and the list of techniques it stops.
- **Technique:** add an entry to `TECH` under its phase, an entry to `SIM`, and the simulation windows in `js/sims.js`.
- **Mission:** add an entry to `FOES` with the city, the story text, the techniques available in each phase and the real incident.
- **Joker:** add an entry to `JOKERS`, then implement its effect in `js/game/`. Existing effects can be found by searching for `has('`.
- **Icon:** add eight rows of eight characters to `ICONS`, where `#` is a filled pixel.

### Automated playthrough

Opening `index.html?autotest` makes the game play a full campaign by itself and print a log at the bottom of the page. The log ends with `COMPLETATO` when the campaign finished without errors. Use it to check that a change has not broken the game flow. `?autotest=prep`, `?autotest=play`, `?autotest=debrief`, `?autotest=shop`, `?autotest=reward`, `?autotest=story` and `?autotest=news` stop at the corresponding screen. The Scudo 3.0 features add `?autotest=act2` (full Act II campaign), `event`, `codex`, `daily`, `dailyplay`, `boss&b=eclissi|gru|sussurri`, `tutorial`, `holo`, `academy` (the seven lessons, ends `ACADEMY OK`), `zoom` (card close-up), `layout` (every hand position and card size) and `duel` (a whole two-player match, ends `DUEL OK`), and `?lang=en&autotest` plays in English. In autotest the profile lives in memory only; `?autotest&deck=zerotrust&threat=3&hq=max` forces a deck, a threat level and a full headquarters.

`node tests/check-data.js` checks the content and the progression tables, `node tests/check-i18n.js` the English texts `node tests/check-duel.js` the duel rules and `node tests/check-online.js` the online room rules; `python tests/online-e2e.py` makes two browser pages play a whole online match through the server. `node tests/sim.js` plays seeded campaigns with a random and a greedy bot and prints simulated win rates; `--matrix` compares decks, threat levels and headquarters levels. `node tests/duel-sim.js` plays duel rounds between attacker and defender bots of different skill. See `tests/README.md`.

### Screenshots

`python tools/make-screenshots.py` serves the folder, opens every screen in Chrome with Playwright (mostly through the `?autotest` stops) and saves the images in `docs/screenshots/`. `python tools/make-screenshots.py 21-duel-start` retakes one image.

### Playtest mode and data export

At the end of the campaign the game lists the techniques that got through most often and offers a six-question quiz. Three questions are about the phases of the kill chain and three about which control stops a technique, starting from the player's own mistakes.

**Esporta dati partita** downloads a JSON file with the result of every mission and the quiz answers. The file contains no personal data. Opening the game with `?playtest` (for example <https://pinopostino.github.io/Scudo/?playtest>) adds the same button to every debrief, so that data are not lost when a session stops mid-campaign. The session plan and the metrics are in [docs/playtest](docs/playtest/README.md).

## Documentation

- [docs/CONCEPT.md](docs/CONCEPT.md): game concept, motivation and inspiration.
- [docs/manual](docs/manual/Scudo-GDD.pdf): Game Design Document in the course template (Italian, HTML and PDF).
- [docs/design](docs/design/README.md): learning objectives, task analysis, mission design, storyboards, progression, Act II, bosses, the Academy (`09-academy.md`) and the duel (`10-duel.md`).
- [docs/playtest](docs/playtest/README.md): playtest protocol.

## Notes

- Countries, cities and adversary groups are fictional. The incidents cited in the debriefs are public.
- The simulations are simplified for teaching. Names, domains and addresses in them are fictional and use reserved example ranges.
- Mission thresholds were set with a scripted balance simulation, in which random play wins at most about 14% of missions from mission 2 on. They have not yet been tuned with players. The same holds for the duel numbers, set with `tests/duel-sim.js`.
