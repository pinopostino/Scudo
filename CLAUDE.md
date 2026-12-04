# CLAUDE.md - Scudo (Break-The-Chain)

Scudo is a single-player cyber-defense card game with a story campaign, in vanilla HTML/CSS/JS with no build step. The player leads the national incident response team of the fictional Republic of Calvera through 6 missions, each modelled on a real incident (Equifax, HSE Ireland, Colonial Pipeline, Target, Ukraine grid 2015, NotPetya), and breaks the Cyber Kill Chain (7 phases) with security controls against MITRE ATT&CK techniques; the final adversary is Operazione Eclissi. Primary audience: the university course "Serious Games for Cyber-Security" (UniBa), exam first; secondary: casual web/itch.io players. Live at https://pinopostino.github.io/Scudo/ (GitHub Pages from `main`). UI is Italian; README, docs and code comments for docs are English.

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

1. Runs from `file://`: plain `<script>` globals, content as JS objects in `js/data.js`, no runtime JSON, no `fetch()` of local files, no npm dependencies, no libraries (no GSAP), no ES modules, no build.
2. `index.html?autotest` must end with `COMPLETATO` on desktop and at a 360x740 phone viewport; `?autotest=prep|play|debrief|shop|cut|sim|cont` stop at one screen.
3. The save key `spezza-la-catena-v1` never changes.
4. No Claude attribution in commits or PRs (no Co-Authored-By: Claude, no "Generated with Claude Code").
5. Docs speak about evaluation in future tense: no invented playtest results or learning-gain claims; simulated numbers are labelled SIMULATED.
6. Security facts must be correct (ATT&CK ids, control-to-technique matches, incident details).
7. Work on a branch; never commit to `main`, never merge (the user merges). The working copy uses CRLF: do not reformat untouched lines.
8. UI text stays Italian; use `U.tap`/`U.touch` for touch-aware wording.
9. Changes to scoring, thresholds or card numbers are tagged "after playtest" and wait for the 5-8 student playtest.

## Coding conventions

- `js/game/*.js` are IIFEs sharing state in `G.st` and functions in `G.k` on `window.SLC` (`G`); UI helpers in `G.ui` (`U`). Script order in `index.html` matters.
- Progression: tables in `G.PROG` (`js/data.js`), logic in `js/game/profile.js` (`G.prog`), screens in `js/game/profileui.js` + `css/progress.css`. Story scenes: `js/story.js` + `css/story.css`, text in `G.STORY`. Card simulations: pixel scenes in `js/pixscenes.js` and `js/pix/*.js` (kit `G.pix.kit`), captions attached to `G.SIMWIN`.
- `css/mobile.css` loads last and holds the phone/touch layout. Reduced motion lives in `css/finale.css`.
- Content changes go in `js/data.js` (`G.TECH`, `G.DEFS`, `G.JOKERS`, `G.FOES`, `G.STORY`); a new card also needs a simulation entry in `js/sims.js`.
- Joker effects are coded in `js/game/` (search `has('`); keep one trigger and one effect per joker.
- One number per commit when tuning; log before/after in the design doc.
- Animate only `transform` and `opacity`; no new dependency.

## How to test

- Open `index.html?autotest` in a browser (desktop and 360x740): it plays the full campaign and must end `COMPLETATO`.
- Partial runs: `?autotest=prep`, `play`, `debrief`, `shop`, `cut`, `sim`, `cont`, `reward`, `story`, `news`. Force progression with `?autotest&deck=zerotrust&threat=3&hq=max`.
- `?playtest` exports a JSON log of a run.
- `node tests/check-data.js` checks the content (must print `RESULT: OK`); `node tests/sim.js` prints SIMULATED win rates (see `tests/README.md`). Run both after any change to cards, jokers or missions.

## Do not

- Do not list shipped features as gaps (cutscenes, clues, debrief, quiz, `?playtest`, simulations, phone layout, save/resume, autotest).
- Do not add a node map or a quiz gate on the ending. Permanent power exists only through the HQ upgrades in `docs/design/05-progression-rewards.md` (capped, off in `?playtest`, can be toggled off).
- Rewards and progression ARE wanted (decision of the team, 2026-12-04), including a capped power progression (the HQ, earned with Reputazione) plus variety, collection and status: a cyber-themed reward after a win ("server sequestrato"), CSIRT career ranks, unlockable starting decks and jokers (sidegrades), threat levels for replay, cosmetics (card backs, table themes). Deterministic, no paid or gambling mechanics. Design: `docs/design/05-progression-rewards.md` (when it exists). The playtest build stays frozen: progression must be off or neutral in `?playtest`.
- Do not adopt numbers from the KB that it marks unverified or proposal; keep the label.
