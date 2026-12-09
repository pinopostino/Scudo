# Duel: round rule, technique icons, desktop chain tiles Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The defender needs phase 7 plus one other phase, or any 3 phases, to win a round. The defender sees the possible technique icons per phase. The attacker's chain strip uses readable icon tiles on every screen.

**Architecture:** The pure rule goes in `js/duel-rules.js` (tested in node) and `js/game/end.js` calls it. The duel UI changes stay in `js/game/duel.js` + `css/duel.css`. The work continues on branch `feat/duel-polish` (PR #23).

**Tech Stack:** Vanilla JS/CSS, no build; node for the rule tests.

**Spec:** `docs/superpowers/specs/2026-12-09-duel-round-rule-icons-design.md`

## Global Constraints

- CRLF line endings; do not reformat untouched lines. No Claude attribution in commits or PRs. Never commit to `main` or merge.
- UI text in Italian through `G.t()`, with English added to `js/i18n/en-duel.js` in the same commit.
- Animate only `transform`/`opacity`; decorative motion inside `prefers-reduced-motion: no-preference`.
- `?autotest=duel` must end `DUEL OK`, also with `lang=en` and at 360x740. `?autotest` must end `COMPLETATO`.
- Duel numbers are labelled "da tarare al playtest" (to tune at the playtest).

## Review Focus

- Reserve phase: the main technique is blocked and the reserve passes. Then `result[p]` is `'ko'` and the phase must not count.
- Phase 7 blocked alone (no other block): the attacker wins.
- Exactly 3 blocks, none of them phase 7: the defender wins.
- Turn clock runs out with nothing placed: all phases resolve, the round still ends after phase 7 and the result screen shows the count.
- Icons in the recap on a phone: 6 icons in one clue row must wrap and must not push the "2" reserve badge off the row.

---

### Task 1: Round rule

**Files:**
- Modify: `js/data.js` (`G.DUEL`: add `winBlocks: 3, winWith7: 1` with the comment `// da tarare al playtest`)
- Modify: `js/duel-rules.js` (add `blockedCount(result) -> number` and `defenderWins(result) -> boolean`, export both in `G.duelRules`)
- Modify: `js/game/end.js:51` (`foe.duel ? G.duelRules.defenderWins(S.enc.result) : ...`)
- Modify: `js/game/duel.js` (remove the `phase` listener that sets `S.enc.stop`; update the brief, the mission note and the clue-box text to the new rule; add the table counter and the count line on the round result)
- Test: `tests/check-duel.js`

`result` is `S.enc.result`: an array of 7 entries, each `'ok' | 'ko' | null`.

- [ ] **Step 1: Write failing tests** in `tests/check-duel.js`:
```js
const r = a => a.map(x => x === 1 ? 'ok' : 'ko');
ok(!R.defenderWins(r([0,0,0,0,0,0,1])), 'phase 7 alone is not enough');
ok(R.defenderWins(r([0,0,0,1,0,0,1])), 'phase 7 + one other wins');
ok(R.defenderWins(r([1,0,1,0,1,0,0])), 'three phases without phase 7 win');
ok(!R.defenderWins(r([1,1,0,0,0,0,0])), 'two phases without phase 7 lose');
ok(!R.defenderWins([null,null,null,null,null,null,null]), 'nothing played: attacker wins');
ok(R.blockedCount(r([1,0,1,0,0,0,1])) === 3, 'blockedCount counts ok');
```
- [ ] **Step 2:** `node tests/check-duel.js`. Expected: FAIL (`R.defenderWins is not a function`).
- [ ] **Step 3:** Implement both functions; `defenderWins = (result[6] === 'ok' && blockedCount(result) - 1 >= winWith7) || blockedCount(result) >= winBlocks`, reading `G.DUEL`.
- [ ] **Step 4:** `node tests/check-duel.js` prints `DUEL RULES: OK`; `node tests/check-data.js` prints `RESULT: OK`.
- [ ] **Step 5:** In `duel.js`:
  - drop the early stop;
  - new texts: brief "... scegli 10 difese e blocca la fase 7 più un'altra fase, oppure 3 fasi qualsiasi.", note "Sfida a due: vinci se blocchi la fase 7 e un'altra fase, oppure 3 fasi. Hai {0} analisi gratuite.";
  - table counter `#duelGoal`, updated on `G.bus` `'phase'` and `'turn'`: "Bloccate {0}/3 · Fase 7 ✓/–", placed in the table header under the clock, not over the menu;
  - round result: one line "Fasi bloccate: {0} · fase 7 {fermata|passata}";
  - the autotest defender in `G.autoStops.duel` still has to make both roles win (check the log);
  - English strings.
- [ ] **Step 6:** `?autotest=duel` → `DUEL OK` (it, en, 360x740).
- [ ] **Step 7:** Update `docs/design/10-duel.md` (round rule section, with a line of before/after) and commit `feat(duel): defender wins with phase 7 plus one, or three phases`.

### Task 2: Technique icons in the recap

**Files:**
- Modify: `js/game/duel.js` (`clueRows`; bind the chips after `box` is inserted)
- Modify: `css/duel.css`

**Interfaces:** consumes `U.mini(iconKey, title)`, `G.TECH[p]` (all acts: build it with `forEach`, not `filter`, because `G.TECH` lists are filtered by act2.js only through `G.DEFS.filter`; check that Act II techniques appear) and `G.sim`/`openSim` as used by the prep chips. If `openSim` is not reachable from duel.js, use the same entry the prep chip calls (`K.openSim` or the `techShots` path in `js/game/prep.js`) and expose it through `K` with a `hook Scudo 3.0` comment.

- [ ] **Step 1:** Each clue `<li>` gets `<span class="dchips">` with one `<button class="chip ic" data-k="...">` per technique of `G.TECH[p]`. Tap opens the simulation. Hover/focus adds the class `hint` to the `#coll .slot` whose card stops it (`s._c.d.x.includes(k)`), and leave/blur removes it.
- [ ] **Step 2:** CSS: chips wrap inside the row, about 30px each, with the reserve badge kept at the top right.
- [ ] **Step 3:** Check in the browser at desktop and 360px: icons are visible in rows 1-7, the Act II icons (e.g. `quish` in phase 3) are present, a tap opens the simulation, and nothing overflows. Run `?autotest=duel` → `DUEL OK`.
- [ ] **Step 4:** Commit `feat(duel): technique icons under each clue in the deck recap`.

### Task 3: Chain tiles on every screen

**Files:**
- Modify: `js/game/duel.js` (`strip()`: drop the `.dmini` cards; filled slot = `.dico` tile + name; reserve = `.dico.dres` smaller tile)
- Modify: `css/duel.css` (tile styles out of the phone media query; dashed line behind the tiles with `z-index`; tile name under it on desktop, hidden under 560px)

- [ ] **Step 1:** Implement the strip and the CSS. Keep `.dnew` (the landing animation) on the tile.
- [ ] **Step 2:** Browser at 1366x768 and 360x740: the tiles are readable, the reserve is visible behind the tile, the focused slot's outline does not cover the phase label, and the line does not cross the tiles. `?autotest=duel` → `DUEL OK`.
- [ ] **Step 3:** Commit `fix(duel): readable chain tiles on desktop`, push, and update the PR #23 description.

### Task 4: Final check

- [ ] `?autotest` at 360x740 → `COMPLETATO`; `?lang=en&autotest=duel` → `DUEL OK`; `node tests/check-duel.js`, `node tests/check-data.js` OK. Push.
