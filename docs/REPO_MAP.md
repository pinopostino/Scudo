# Repo map

Scudo is a single-player card game about cyber defense. It uses vanilla HTML, CSS and JavaScript, with no build step, no dependencies and no ES modules. It runs from `file://` and is published on GitHub Pages from `main`. The interface is in Italian.

## Folders

| Path | Contents |
|---|---|
| `index.html` | Markup and the load order of the scripts and stylesheets |
| `css/` | Stylesheets split by area. `mobile.css` holds the phone and touch layout; `cards.css`, `layout.css` and `cardzoom.css` load after it (card size and symbol tiles, hand position, card close-up) |
| `js/data.js` | All content as JS objects on `window.SLC` |
| `js/sims.js` | Step-by-step examples ("simulations") shown for each card |
| `js/game/*.js` | Game logic as IIFEs: core, cards, prep, attack, end, shop, boot |
| `js/ui.js` | Card rendering and interface helpers |
| `js/scenes.js`, `js/cutscene.js` | Pixel-art cutscenes drawn in code, and the title screen |
| `js/fx.js`, `js/audio.js`, `js/bg.js` | Particles, synthesised Web Audio, animated background |
| `js/duel-rules.js`, `js/game/duel.js` | *Sfida a due*: pure rules of the two-player duel (tested by `tests/check-duel.js`, SIMULATED round win rates in `tests/duel-sim.js`) and its screens, clocks and rounds (`docs/design/10-duel.md`) |
| `js/game/online.js`, `css/online.css`, `js/i18n/en-online.js` | *Sfida online*: the duel on two devices (title button ONLINE, rooms with a 5-character code, the attacker watching the defense live, emotes, taunts and chat, disconnections; the 8 animated pixel emotes are drawn in `js/game/emotes.js`) reusing the duel screens through `G.duel.kit` (`docs/design/11-online.md`) |
| `js/eclissi-cpu.js`, `js/game/eclissi.js`, `js/game/eclissi-face.js`, `css/eclissi.css`, `js/i18n/en-eclissi.js` | *Operazione Eclissi*: the secret attacker mode (code ECLISSI on the title, fake ransomware scene, talking pixel boss, six cities against the Scudo team played by the computer, villain music); the computer defender is pure rules (checked and SIMULATED by `tests/eclissi-sim.js`) (`docs/design/12-eclissi.md`) |
| `js/game/menu.js`, `css/home.css` | The home (title screen) for Scudo and Operazione Eclissi: full-screen scene, one big button, a fixed row of small choices with pixel icons, the *Altro* panel in three groups (Gioca, Progressi, Opzioni), the *Due giocatori* chooser; plus the pause Menu |
| `server/` | The online rooms: Cloudflare Worker + one Durable Object per room; rules in `server/src/room.js` (tested by `tests/check-online.js`), how to run and publish in `server/README.md` |
| `js/autotest.js` | `?autotest` plays a whole campaign and ends with `COMPLETATO` |
| `tests/`, `tools/` | Node checks and SIMULATED balance simulators (`tests/README.md`); `tools/make-icons.py` (icons, service worker precache list) and `tools/make-screenshots.py` (README screenshots, Playwright) |
| `docs/` | Concept, design docs, playtest protocol, logo, screenshots; `docs/manual/` holds the Game Design Document (Italian, course template): `index.html`, `gdd.css`, images in `img/`, `Scudo-GDD.pdf` built with `python docs/manual/make-pdf.py`; the pixel University of Bari seal on the cover (`img/uniba-seal.png`) is drawn by `python docs/manual/make-seal.py` |

Shared state lives in `G.st`, shared functions in `G.k` and UI helpers in `G.ui`, where `G = window.SLC`.

## Game loop

1. **Briefing.** Read the adversary profile, then pick 10 defenses from the collection.
2. **Attack.** There are 7 Cyber Kill Chain phases in 3 turns: phases 1-3, 4-5 and 6-7.
   - Each turn the hidden attack cards are revealed; the player can pay credits to analyse one, and the first analysis each turn is free.
   - Defenses can only go on the phases where they stop the technique.
   - Score is Copertura × Molt, against the mission's threshold (`goal`). Phase 7 must be blocked.
   - A blocked attacker can spend a reserve on a fallback technique, which needs a second, different defense.
3. **Debrief.** For each phase: what happened, the counters, the real incident.
4. **Shop.** Spend funds on cards, jokers and upgrades.

The campaign is a linear sequence of 6 missions with 3 Resilience points, and ends with a summary and a 6-question quiz. There is no branching map and no meta-progression across campaigns.

## Card data format (`js/data.js`)

- `G.TECH[phase][]` holds attack techniques:
  `{ k, id (MITRE ATT&CK), i (icon), n (name), d (description) }`. There are 22.
- `G.DEFS[]` holds defenses:
  `{ k, start?, n, c (cost), p (points), i, x: [technique keys stopped], d }`. There are 20.
- `G.JOKERS[]` holds jokers:
  `{ k, n, price, e (effect text), l (lesson), debt?, gain? }`. There are 11. Their effects are coded in `js/game/` and can be found by searching for `has('`.
- `G.FOES[]` holds missions:
  `{ k, scene, cut: [[lines]], city, site, n, tag, goal, reserves, intel, hide: [phases hidden in briefing], wants?, pool: [[technique keys per phase]], brief, after (clue), real: { t, d, l } }`. There are 6.
- `SIM`, `IND` and `LIM` are local tables used by the simulations and the debrief.

## Animations

- CSS keyframes and transitions live in `base.css`, `carte.css` and `finale.css` (card frame, card animations, reduced motion).
- JS animations are in `ui.js`, `cards.js`, `core.js`, `fx.js` (particles), `bg.js` and `cutscene.js`.
- `prefers-reduced-motion` is handled in `finale.css`.

## Story

- The cutscene text is in `FOES[].cut`, the clues in `FOES[].after`, and the scenes in `js/scenes.js`.
- The setting is the fictional Republic of Calvera. The final adversary is Operazione Eclissi.

## Known tech debt

- Mission thresholds come from a scripted random-play simulation that is not in the repo, and they have not been tuned with players. The agreed plan is to playtest before retuning.
- There is no headless balance simulator in the repo. The only automated check is `?autotest`, which runs in a browser.
- All code shares one global namespace, and script order in `index.html` matters.
- Joker effects are spread across the `js/game/` files.
- The interface exists only in Italian.
