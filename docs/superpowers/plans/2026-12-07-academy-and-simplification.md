# Academy and simplification Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Teach Scudo one Kill Chain phase at a time through a short Academy campaign before Act I, and cut the reading load of the existing screens.

**Architecture:** The Academy is a new campaign (`G.campaign.register('academy', ...)`) in its own file `js/game/academy.js`, attached only through `js/hooks.js` hooks (`newCampaign`, `runIntro`, `mission:start`, `afterDebrief`, `G.autoStops`). A lesson plays only a prefix of the 7 phases: the file swaps `G.TURNS` for the lesson, marks the other phases `'off'` and hides their columns with a body class. The UI simplifications are small CSS/JS changes in the files that own each screen.

**Tech Stack:** vanilla HTML/CSS/JS, no build, runs from `file://`; tests are `node tests/check-data.js`, `node tests/check-i18n.js` and `index.html?autotest...` in Chrome via Playwright.

**Spec:** team doc "Scudo · Piano: Accademia e semplificazione" (https://claude.ai/artifact/2CFYt2YcvNxMTNdXx6YDzL), mirrored in `docs/design/09-academy.md`.

## Global Constraints

- No changes to costs, points, thresholds or card numbers of Act I/II (they wait for the playtest).
- Save keys `spezza-la-catena-v1` and `scudo-profilo-v1` never change; Academy progress uses the new key `scudo-accademia-v1`. The Academy run is `ephemeral` (it never touches the campaign save).
- Every new string goes through `G.t()` with an English entry (`js/i18n/en-academy.js` for the Academy, `js/i18n/en-ux-text.js` for the rest).
- `?playtest`: the Academy is off (build frozen); the simplifications are presentation only.
- `?autotest` must end `COMPLETATO` at 1280x800 and 360x740, Italian and `?lang=en`; `?autotest=act2` too; new stop `?autotest=academy`.
- CRLF line endings; no Claude attribution in commits or PRs (repo rule).
- After adding a script or stylesheet: `python tools/make-icons.py --sw`.

## Review Focus

- A lesson with fewer than 7 phases must not lose because phase 7 "passed": the win rule only checks phase 7 when it is in play.
- Reloading the page during the Academy returns to the title; `Accademia` from "Altro" restarts from the first lesson not yet passed.
- A lost lesson replays the same lesson (no Resilience game over in the Academy).
- `?lang=en` must translate every Academy line, including the diploma scene.
- The phone layout must not show the hidden columns of a lesson.

---

### Task 1: Simplify the attack table (doc items 1, 3, 4, 8)

**Files:** Modify `js/game/shieldbar.js`, `js/game/core.js`, `css/clarity.css`, `css/mobile.css`.

- [ ] In the attack, only the "Scudo" bar is visible: `.score .eq`, `.score .box.total` and `#scoreLine` are hidden by CSS unless `.score.math`; a tap on the bar toggles `.math` (the bar gets `role=button`, `tabindex=0`).
- [ ] `.poss` ("Possibili: ...") and `.need` ("Serviva") are hidden on the table; the debrief keeps them.
- [ ] `#rulesBtn` and `#layoutBtn` are hidden during the campaign (both live in the Menu).
- [ ] Phone (`max-width: 700px`) in plan mode: only `.col.now` and resolved columns are shown; the Menu button no longer covers `#steps`.
- [ ] Verify: `?autotest=play` and `?autotest` at both sizes, screenshots.

### Task 2: Shorter briefing (item 5)

**Files:** Modify `js/game/prep.js`, `css/briefing.css`.

- [ ] The objective is one line (`goalline`); the "Ferma la fase 7" note is removed (the goal line already says it).
- [ ] Profile chips show only the icon tile; the name is in `title` and in the info line on hover/tap.
- [ ] The deck grid is collapsed behind a `Cambia mazzo` button (`#prepDeckToggle`); the start button stays visible. Autotest clicks into `#coll` still work (grid is in the DOM, toggled by `hidden`; autotest opens it).
- [ ] Verify: `?autotest=prep` screenshots, word count lower than 260.

### Task 3: Short joker texts (item 6)

**Files:** Modify `js/data.js` (field `s` on 16 jokers), `js/ui.js` (`jokerEl` uses `j.s || j.e`), `js/game/core.js` (`jchip` tip uses `j.s`), `js/i18n/en-ux-text.js`.

- [ ] `s` at most 10 words, same meaning as `e`; `e` stays in the details (`jokerInfo`).
- [ ] Verify: `node tests/check-data.js`, `node tests/check-i18n.js`, `?autotest=shop` screenshot.

### Task 4: One screen after the mission (items 2, 7, 9)

**Files:** Modify `js/game/end.js`, `js/autotest.js`.

- [ ] The newspaper no longer opens by itself: the debrief shows its headline in one line with `Leggi la Gazzetta` (`#newsBtn`).
- [ ] The eclipse scene and the operations room no longer play by themselves after a win: `Guarda la storia` (`#storyBtn`) in the debrief plays them. The last mission's epilogue is unchanged.
- [ ] Achievement toasts already wait for the debrief (menu.js); they are not shown in the shop either (toastOk excludes `shop`).
- [ ] `?autotest=news` and `?autotest=story` click the new buttons.

### Task 5: Academy engine support

**Files:** Modify `js/game/end.js` (win rule and heading count use `foe.phases`).

- [ ] `reached` = phase 7 in play and not blocked; heading says "N fasi bloccate su M" with M = phases in play.

### Task 6: Academy campaign

**Files:** Create `js/game/academy.js`, `css/academy.css`, `js/i18n/en-academy.js`; modify `index.html`, `js/game/tutorial.js` (remove offer and rules button), `sw.js` (via make-icons).

- [ ] 7 lessons; lesson n plays phases 1..n; turns: n<=3 one turn, then `[0,1,2]`, `[3,4]`, `[5,6]` cut to n.
- [ ] Each lesson's adversary has a character (rumoroso, paziente, manipolatore, rotating); the new phase's technique follows the character, the other phases are random from the lesson pool.
- [ ] Collection = starting defenses that stop a technique of the phases in play; deck = whole collection up to 10.
- [ ] Mechanics: lessons 1-3 everything revealed (no SOC); 4-7 some phases hidden; reserves 0 until lesson 5, then 1; goal scaled to the phases in play.
- [ ] Briefing card per lesson: the phase, the three characters and the counter for each (table).
- [ ] After a lesson: win -> next lesson (save progress); loss -> same lesson again. After lesson 7: diploma scene (best of the class, recruited into the task force for Valdoria) -> Act I deck choice.
- [ ] Offer at the first "Nuova campagna" (replaces the Turno di prova offer) with "Salta, conosco il gioco"; "Accademia" in "Altro" to replay.
- [ ] `?autotest=academy` plays all 7 lessons and logs `ACADEMY OK`.

### Task 7: Docs

- [ ] `docs/design/09-academy.md`, `CLAUDE.md` (new stop, new key, new file), GDD: one paragraph on the Academy and regenerated PDF.
