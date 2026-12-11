# CLAUDE.md - Scudo (Break-The-Chain)

Scudo is a single-player cyber-defense card game with a story campaign, in vanilla HTML/CSS/JS with no build step. The player leads the national incident response team of the fictional Republic of Calvera through 6 missions (Act I), each modelled on a real incident (Equifax, HSE Ireland, Colonial Pipeline, Target, Ukraine grid 2015, NotPetya), then 4 more in Act II (SolarWinds, Kaseya, MOVEit, Uber 2022), and breaks the Cyber Kill Chain (7 phases) with security controls against MITRE ATT&CK techniques; the final adversary is Operazione Eclissi. Primary audience: the university course "Serious Games for Cyber-Security" (UniBa), exam first; secondary: casual web/itch.io players. Live at https://pinopostino.github.io/Scudo/ (GitHub Pages from `main`). UI is Italian; README, docs and code comments for docs are English.

## Always read the relevant skill first

Before touching cards, balance, animations or story, read the matching skill in `.claude/skills/`:

| Task | Skill |
|---|---|
| Techniques, defenses, jokers, editions | `.claude/skills/card-design/SKILL.md` |
| Any number affecting score or difficulty | `.claude/skills/balancing/SKILL.md` |
| Campaign loop, missions, jokers, shop | `.claude/skills/run-structure/SKILL.md` |
| Cutscenes, briefings, clues, ending | `.claude/skills/narrative-campaign/SKILL.md` |
| Motion, CSS, particles, audio, phone perf | `.claude/skills/game-feel-html/SKILL.md` |
| First minutes, sharing, store, accessibility | `.claude/skills/onboarding-virality/SKILL.md` |
| Any security fact (ids, controls, incidents) | `.claude/skills/cyber-accuracy/SKILL.md` |

Research in `docs/kb/` (01 cyber serious games, 02 deckbuilder, 03 card balancing, 05 virality/store, 06 game feel; no 04 or 07). Plans: `docs/DESIGN_PILLARS.md`, `docs/GAP_ANALYSIS.md`, `docs/ROADMAP.md`. Repo structure: `docs/REPO_MAP.md`. Design docs: `docs/design/`.

## Pillars

1. The rules are the lesson: every mechanic is a security concept.
2. Every outcome is explainable: debrief, visible score math.
3. Real facts, fictional world: security facts must be correct.
4. Short decisions under pressure: one sitting per mission, failure never resets the campaign.
5. Zero friction: link or file://, phone-ready, reduced motion.

## Hard constraints

1. Runs from `file://`: plain `<script>` globals, content as JS objects in `js/data.js`, no runtime JSON, no `fetch()` of local files, no npm dependencies, no libraries (no GSAP), no ES modules, no build. The one exception is `server/` (the online rooms, a Cloudflare Worker): it uses npm only to publish the server, never inside the game.
2. `index.html?autotest` must end with `COMPLETATO` on desktop and at a 360x740 phone viewport, in Italian and with `?lang=en`; `?autotest=act2` too. Every new mode adds its own `?autotest=<stop>` via `G.autoStops`.
3. Save keys never change: `spezza-la-catena-v1` (campaign) and `scudo-profilo-v1` (profile). New data uses new keys (`scudo-codex-v1`, `scudo-daily-v1`, `scudo-atto2-v1`, `scudo-eventi-v1`, `scudo-tutorial-v1`, `scudo-accademia-v1`, `scudo-visti-v1` (cutscenes already seen: skipped, replay from the briefing), `scudo-online-v1` (online nickname and emblem), `scudo-eclissi-v1` (secret attacker mode: unlocked, on, next city), `scudo-pwa-v1`, `scudo-lang-v1`); old saves load as Act I.
4. No Claude attribution in commits or PRs (no Co-Authored-By: Claude, no "Generated with Claude Code").
5. Docs speak about evaluation in future tense: no invented playtest results or learning-gain claims; simulated numbers are labelled SIMULATED.
6. Security facts must be correct (ATT&CK ids, control-to-technique matches, incident details).
7. Work on a branch; never commit to `main`, never merge (the user merges). The working copy uses CRLF: do not reformat untouched lines.
8. UI text stays Italian; use `U.tap`/`U.touch` for touch-aware wording.
9. Changes to scoring, thresholds or card numbers are tagged "after playtest" and wait for the 5-8 student playtest.

## Coding conventions

- `js/game/*.js` are IIFEs sharing state in `G.st` and functions in `G.k` on `window.SLC` (`G`); UI helpers in `G.ui` (`U`). Script order in `index.html` matters.
- Progression: tables in `G.PROG` (`js/data.js`), logic in `js/game/profile.js` (`G.prog`), screens in `js/game/profileui.js` + `css/progress.css`. Story scenes: `js/story.js` + `css/story.css`, text in `G.STORY`. Card simulations: pixel scenes in `js/pixscenes.js` and `js/pix/*.js` (kit `G.pix.kit`), captions attached to `G.SIMWIN`.
- `css/mobile.css` holds the phone/touch layout; after it load `css/cards.css` (card size and symbol tiles), `css/layout.css` (hand position chosen by the player, `js/game/layout.js`) and `css/cardzoom.css` (double-click card close-up, `js/game/cardzoom.js`), then `css/simple.css` (interface simplification: one score indicator, fewer texts), `css/academy.css` and `css/deck.css` (deck filters in the briefing, phase focus in play: `js/game/phasefocus.js`). The CSIRT Academy (seven lessons, one kill chain phase each, before Act I) lives in `js/game/academy.js`; design in `docs/design/09-academy.md`. The two-player duel (*Sfida a due*, same device, attacker against defender, first to 3 rounds) lives in `js/game/duel.js` + `css/duel.css`, with its pure rules in `js/duel-rules.js` and its data in `G.DUEL` plus eight defenses marked `duel: true` (hidden outside the duel); design in `docs/design/10-duel.md`, English in `js/i18n/en-duel.js`. The online duel (*Sfida online*: title button ONLINE, *Crea stanza* / *Entra con codice*, a panel with 8 animated pixel emotes from `js/game/emotes.js`, ready-made taunts and chat) lives in `js/game/online.js` + `css/online.css` and reuses the duel screens through `G.duel.kit`; its server is `server/` (Cloudflare Worker + one Durable Object per room, rules in `server/src/room.js`, publish with `npm run deploy` there, address in `SERVER` at the top of `online.js`); design in `docs/design/11-online.md`, English in `js/i18n/en-online.js`. The secret attacker mode *Operazione Eclissi* (type ECLISSI on the title, or 7 taps on the title word: fake ransomware scene, then the same six cities attacked with the duel attacker rules against the Scudo team played by the computer on the real table) lives in `js/game/eclissi.js` + `css/eclissi.css`, the boss portrait and talking box in `js/game/eclissi-face.js`, the computer defender (pure rules, levels) in `js/eclissi-cpu.js`; villain music through `A.mood('eclissi')`; design in `docs/design/12-eclissi.md`, English in `js/i18n/en-eclissi.js`. The home (title screen, same layout for Scudo and Operazione Eclissi: full-screen scene, one big button, a fixed row of small choices, the "Altro" panel in three groups, the "Due giocatori" chooser for the duel and the online duel) is laid out by `js/game/menu.js` + `css/home.css`, loaded last. Reduced motion lives in `css/finale.css`. The Game Design Document (HTML + PDF, Italian, course template) is in `docs/manual/`.
- Content changes go in `js/data.js` (`G.TECH`, `G.DEFS`, `G.JOKERS`, `G.FOES`, `G.STORY`); a new card also needs a simulation entry in `js/sims.js`.
- Joker effects are coded in `js/game/` (search `has('`); keep one trigger and one effect per joker.
- One number per commit when tuning; log before/after in the design doc.
- Animate only `transform` and `opacity`; no new dependency.
- New features live in their own files and attach through `js/hooks.js` only: `G.bus` events (`mission:start`, `phase`, `mission:end`, ...), `G.hooks` flow steps (`beforeShop`, `afterDebrief`, `ending`, `runIntro`, `newCampaign`), `G.campaign` (act1, act2, daily, tutorial, academy, duel), `G.autoStops`, `G.titleButton`. Hooks in shared files are marked `hook Scudo 3.0`.
- Act II cards carry `act: 2`; `js/game/act2.js` hides them during Act I runs. UI and data text go through `G.t()` (`js/i18n/`): add Italian and English together.
- After adding a script or stylesheet, run `python tools/make-icons.py --sw` so the service worker precaches it.

## How to test

- Open `index.html?autotest` in a browser (desktop and 360x740): it plays the full campaign and must end `COMPLETATO`.
- Partial runs: `?autotest=prep`, `play`, `debrief`, `shop`, `cut`, `sim`, `cont`, `reward`, `story`, `news`, `act2`, `event`, `codex`, `daily`, `dailyplay`, `boss&b=eclissi|gru|sussurri`, `tutorial`, `academy` (the seven Academy lessons, ends `ACADEMY OK`; `&lesson=7` starts at the exam), `holo`, `zoom` (card close-up), `layout` (every hand position and card size), `duel` (a whole two-player match with random choices, ends `DUEL OK`), `online` (the ONLINE menu, ends `ONLINE OK`; a whole online match between two pages: `python tests/online-e2e.py`, both end `ONLINE MATCH OK`), `eclissi` (the cheat code, the six cities of Operazione Eclissi and the ending, ends `ECLISSI OK`). Force progression with `?autotest&deck=zerotrust&threat=3&hq=max`.
- The service worker serves cached files: before checking a change in the browser, unregister it in DevTools or test only `?autotest` URLs (they never register it).
- `?playtest` exports a JSON log of a run.
- `node tests/check-data.js` checks the content (must print `RESULT: OK`); `node tests/check-duel.js` checks the duel rules (must print `DUEL RULES: OK`); `node tests/check-online.js` checks the online room rules (must print `ONLINE ROOM: OK`); `node tests/eclissi-sim.js` checks the computer defender of Operazione Eclissi and prints SIMULATED city win rates (must print `ECLISSI CPU: OK`); `node tests/sim.js` prints SIMULATED win rates and `node tests/duel-sim.js` SIMULATED duel round win rates (see `tests/README.md`). Run both after any change to cards, jokers or missions.

## Do not

- Do not list shipped features as gaps (cutscenes, clues, debrief, quiz, `?playtest`, simulations, phone layout, save/resume, autotest).
- Do not add a node map or a quiz gate on the ending. Permanent power exists only through the HQ upgrades in `docs/design/05-progression-rewards.md` (capped, off in `?playtest`, can be toggled off).
- Rewards and progression ARE wanted (decision of the team, 2026-12-04), including a capped power progression (the HQ, earned with Reputazione) plus variety, collection and status: a cyber-themed reward after a win ("server sequestrato"), CSIRT career ranks, unlockable starting decks and jokers (sidegrades), threat levels for replay, cosmetics (card backs, table themes). Deterministic, no paid or gambling mechanics. Design: `docs/design/05-progression-rewards.md` (when it exists). The playtest build stays frozen: progression must be off or neutral in `?playtest`.
- Do not adopt numbers from the KB that it marks unverified or proposal; keep the label.
