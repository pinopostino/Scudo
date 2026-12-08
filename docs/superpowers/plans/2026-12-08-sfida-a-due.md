# Sfida a due (two-player duel) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A two-player, same-device attacker-vs-defender mode ("Sfida a due"), first to 3 rounds, reachable from a new title button and detached from the story.

**Architecture:** Pure rules (options, costs, autofill, bans, deck fill) live in a DOM-free file `js/duel-rules.js`, tested in node. Screens, clocks and the match loop live in `js/game/duel.js` + `css/duel.css` and attach through `js/hooks.js` (`G.campaign.register('duel')`, `runIntro`, `afterDebrief`, `G.titleButton`, `G.autoStops.duel`). The defender's play reuses the campaign table: each round becomes a one-mission ephemeral run whose adversary is built from the attacker's chain; a few marked hooks in the engine handle the duel rules.

**Tech Stack:** vanilla HTML/CSS/JS, plain `<script>` globals, node for checks, browser `?autotest`.

**Spec:** `docs/design/10-duel.md`

## Global Constraints

- Runs from `file://`: plain `<script>` globals, no `fetch()`, no npm dependencies, no libraries, no ES modules, no build.
- `index.html?autotest` ends `COMPLETATO` on desktop and at 360x740, Italian and `?lang=en`; `?autotest=act2` too; the new mode adds `?autotest=duel`.
- Save keys never change; the duel stores nothing (ephemeral run, no new key).
- No Claude attribution in commits or PRs. Work on `feat/sfida-a-due`, never commit to `main`, never merge. CRLF line endings: new files CRLF, do not reformat untouched lines (`sed -i` leaves LF: renormalize).
- Campaign cards, numbers and SIMULATED campaign output are unchanged: `node tests/sim.js` prints the same numbers before and after.
- UI text Italian, every string through `G.t()` with its English entry in `js/i18n/en.js` (keyed by the Italian text); `node tests/check-i18n.js` OK.
- Hooks added to shared engine files are marked `// hook Scudo 3.0`.
- Animate only `transform` and `opacity`; respect `U.calm` (reduced motion).
- After adding a script or stylesheet: `python tools/make-icons.py --sw`.
- Security facts correct: read `.claude/skills/cyber-accuracy/SKILL.md` and `.claude/skills/card-design/SKILL.md` before Task 1.
- Duel numbers (from the spec): budget **18**, technique cost **2** or **3**, max **2** reserves, **3** bans, defender deck **10**, attacker clock **120 s**, defender deck clock **240 s**, turn clock **30 s per phase in the turn**, **2** analyses per round, first to **3** wins, at most **5** rounds.

## Review Focus

1. Duel-only defenses leaking into the campaign (shop, collection, debrief "Serviva:", Archivio, sim.js): they must appear only when the current campaign is `duel`.
2. A round lost by the defender must not cost campaign-style consequences: no lives lost to game over, no `backdoor`/`noIntel`/funds flags, no XP/rewards.
3. Covered cards must not leak the attacker's choice: the "possible techniques" hint shows every technique of the phase, not the chosen one.
4. A blocked phase without a planned reserve must not trigger a random fallback (the campaign picks a random alt from the pool).
5. The phone goes to background or the screen locks mid-clock: clocks pause and resume, never fire twice.

---

### Task 1: Duel data and duel-only defenses

**Files:**
- Modify: `js/data.js` (8 defenses appended to `G.DEFS` with `duel: true`; new `G.DUEL` block)
- Modify: `js/sims.js` (one simulation entry per new defense, same format as the existing ones)
- Modify: `js/i18n/en.js` (English for every new Italian string)
- Modify: `tests/check-data.js` (new numbered checks 11-14)
- Modify: `tests/sim.js` (ignore `d.duel` cards)

**Interfaces:**
- Produces: `G.DUEL = { budget: 18, maxRes: 2, bans: 3, deck: 10, clockAtk: 120, clockDeck: 240, clockPhase: 30, scouts: 2, win: 3, rounds: 5, links: { <techKey>: [<techKey>, ...] }, cost: { <techKey>: 2|3 } }`; defense objects with `duel: true` and keys `ids, drp, sandbox, avsig, aware, numatch, pam, egress`.

- [ ] **Step 1: Write the failing checks in `tests/check-data.js`**
  - 11 `duel links`: every key of `G.DUEL.links` is a technique of phase 1-6 and every target is a technique of the next phase; every technique of phases 2-7 is reachable from some technique of phase 1 (BFS from all phase-1 keys).
  - 12 `duel costs`: every technique (both acts) has `G.DUEL.cost[k]` in {2, 3}; the seven cheapest options of a cheapest path plus two cost-2 reserves fit in `G.DUEL.budget`.
  - 13 `duel stoppers`: counting all defenses (campaign + `duel`), every technique has at least 2 different stoppers.
  - 14 `duel isolation`: no campaign defense has `duel`; no FOES pool, `wants`, start deck or shop list references a duel key.
- [ ] **Step 2: Run `node tests/check-data.js`** — expected: checks 11-14 FAIL (`G.DUEL` undefined).
- [ ] **Step 3: Add the data.** Links and costs exactly as the spec tables (cost 3 = phase 7 techniques and techniques whose only campaign stopper is an Act II card or none; 2 otherwise). For `usb`, open `macro` and `autorun` (spec note: payload on insertion; keep it, write the reason in a comment). Defenses as the spec table (`ids: scan,c2web`, `drp: osint,domain`, `sandbox: maldev`, `avsig: tool,autorun`, `aware: quish,vishing`, `numatch: mfafat`, `pam: deploy,acct`, `egress: c2dns,rat`); every field an existing defense has (`n, c, p, i, x, d, lim`, …), cost/points inside the campaign range, icons from `G.ICONS`; verify each control-to-technique match against ATT&CK mitigations/detections and fix the table (and the spec) if one is wrong.
- [ ] **Step 4: Make `tests/sim.js` skip `d.duel`.** Run `node tests/sim.js` on `main` and on the branch with the same seed; expected: identical output.
- [ ] **Step 5: Run `node tests/check-data.js` and `node tests/check-i18n.js`** — expected: `RESULT: OK`, `I18N: OK`.
- [ ] **Step 6: Commit** `feat(duel): duel data, links, costs and eight duel-only defenses`.

### Task 2: Pure duel rules

**Files:**
- Create: `js/duel-rules.js` (no DOM; `G.duelRules`)
- Create: `tests/check-duel.js` (loads `js/data.js` then `js/duel-rules.js` in one vm context, like `check-data.js`)

**Interfaces:**
- Consumes: `G.DUEL`, `G.TECH`, `G.DEFS`.
- Produces `G.duelRules`:
  - `options(chain: string[], p: number) -> string[]` — phase-1 keys when `p === 0`, else `G.DUEL.links[chain[p-1]]`.
  - `spent(chain: string[], res: {[p]: string}) -> number`.
  - `minRest(chain, p) -> number` — cheapest cost to fill phases `p..6` given `chain[p-1]` (search over links).
  - `canPick(chain, res, p, k) -> boolean` — `k` in options and `spent + cost(k) + minRest(after k) <= budget`.
  - `canReserve(chain, res, p, k) -> boolean` — phase filled, no reserve yet on `p`, fewer than `maxRes` reserves, `k` in `options(chain, p)`, `k !== chain[p]`, budget still allows filling the rest.
  - `truncate(chain, res, p) -> {chain, res}` — clears phase `p` and later, with their reserves.
  - `autofill(chain, res, rng) -> string[]` — fills empty phases at random among `canPick` options; never adds reserves.
  - `autoBans(bans: string[], rng) -> string[]` — completes to `G.DUEL.bans` distinct defense keys at random.
  - `deckFill(allowed: string[], picked: string[], rng) -> string[]` — completes to `G.DUEL.deck` from `allowed` minus `picked`.
  - `allowedDefs(bans) -> string[]` — every defense key (campaign both acts + duel) minus bans.
  - `rng` is a function returning [0,1); tests pass a seeded one.

- [ ] **Step 1: Write the failing tests** (`tests/check-duel.js`, prints `DUEL RULES: OK` or exits 1):
  - `options([], 0)` equals the phase-1 keys; `options(['scan'], 1)` equals `['maldev','tool']`.
  - for 500 seeded runs, `autofill([], {}, rng)` returns 7 keys, each in `options` of its prefix, and `spent <= 18`.
  - `canPick` refuses a pick that leaves the remaining phases unaffordable (construct: prefix of cost-3 picks until `minRest` binds).
  - `canReserve` refuses a third reserve, a reserve equal to the main technique, a second reserve on the same phase.
  - `truncate(chain, {2:'usb'}, 2)` clears phases 2-6 and the reserve on 2.
  - `autoBans([], rng)` length 3, distinct, all real defense keys; `autoBans(['mfa'], rng)` keeps `mfa`.
  - `deckFill(allowed, ['mfa'], rng)` length 10, includes `mfa`, all in `allowed`, distinct.
- [ ] **Step 2: Run `node tests/check-duel.js`** — expected: FAIL (`G.duelRules` undefined).
- [ ] **Step 3: Implement `js/duel-rules.js`** as an IIFE on `window.SLC`, plain globals, CRLF.
- [ ] **Step 4: Run `node tests/check-duel.js`** — expected: `DUEL RULES: OK`.
- [ ] **Step 5: Commit** `feat(duel): pure duel rules with node checks`.

### Task 3: Engine hooks for the duel

**Files:**
- Modify: `js/game/attack.js` (`startTurn`, `advance`, `altOf`)
- Modify: `js/game/cards.js` (`scout`)
- Modify: `js/game/end.js` (`endEncounter`)

**Interfaces:**
- Produces (all no-ops in other campaigns):
  - `G.bus.emit('turn', { t })` at the end of `startTurn`, after `K.boss.turn`.
  - `S.enc.stop`: when true after a `resolvePhase`, `advance` stops resolving and calls `K.endEncounter()`.
  - `S.enc.altsStrict`: when true, `altOf(p, cur)` returns only the planned `S.enc.alts[p]` (or `null`), never a random pool alt.
  - `S.enc.scoutCap`: when a number, `scout` denies with `G.t("Analisi finite per questo round.")` once `S.enc.scoutsUsed >= scoutCap`.
  - `foe.duel === true` in `endEncounter`: `win = S.enc.result.includes('ok')`; skip the "Conseguenze" block (no flags, no funds) and keep `S.run.lives` unchanged.

- [ ] **Step 1: Add the five hooks**, each marked `// hook Scudo 3.0`.
- [ ] **Step 2: Run `?autotest`, `?autotest=act2&lang=en` and `?autotest=boss&b=eclissi`** (local server `python -m http.server`, open in a browser) — expected: `COMPLETATO` / boss stop as before, no console errors.
- [ ] **Step 3: Commit** `feat(duel): engine hooks for turn event, early end, strict reserves, scout cap`.

### Task 4: Duel mode, screens and clocks

**Files:**
- Create: `js/game/duel.js`, `css/duel.css`
- Modify: `index.html` (`js/duel-rules.js` after `js/data.js`; `js/game/duel.js` after `js/game/academy.js`; `css/duel.css` after `css/deck.css`), `sw.js` via `python tools/make-icons.py --sw`
- Modify: `js/i18n/en.js`

**Interfaces:**
- Consumes: `G.duelRules` (Task 2), hooks (Task 3), `G.campaign.register`, `G.hooks.add('runIntro'|'afterDebrief')`, `G.titleButton`, `G.game.newRun`, `K.openPrep`, `K.enterMission`, `U.modal`.
- Produces: `G.duel = { begin(), state() }`; match state `{ names: [string, string], wins: [n, n], round: n, atk: 0|1, chain: string[7], res: {[p]: key}, bans: string[3] }`.

Behavior (spec "A round, step by step"); the decisions the spec leaves to the builder are fixed here:

- [ ] **Step 1: Card filter.** Wrap `G.DEFS.filter` (chain on top of the `act2.js` wrapper, same technique) so `duel` cards are dropped unless `G.campaign.current === 'duel'`; check `act2.js`'s `hideNew()` shows Act II cards in the duel camp, else extend it. Verify by hand: in `?autotest=shop` the shop and the debrief "Serviva:" list no duel card.
- [ ] **Step 2: Start.** `G.titleButton('duelBtn', G.t("Sfida a due"), begin)`. `begin()` asks the two names (modal, two optional inputs, defaults *Giocatore 1* / *Giocatore 2*), registers camp `duel` (`{ foes: [placeholder], city: [...], story: {} }`) and calls `G.game.newRun({ camp: 'duel', neutral: true, ephemeral: true })`.
- [ ] **Step 3: Round setup** (`runIntro` for round 1, `afterDebrief` for the next ones; both return `true`): hand-over modal to the attacker → builder → hand-over to the defender → *Carte bandite* screen → set `G.FOES[0] = foeOf(state)`, `S.run.coll = allowedDefs(bans).map(K.newCard)`, `S.run.deck = []`, `S.run.lives = S.run.maxLives`, `S.run.enc = 0` → (round > 1) `K.enterMission()`. Skip the mission cutscene with a one-shot `G.cut.play` bypass (as `academy.js` `shortCut`).
  - `foeOf`: `{ k: 'duel', duel: true, n: name of attacker, city: G.t("Round {0}", [round]), goal: 0, reserves: count of reserves, intel: 0, hide: [], pool: every phase's full technique list, phases: [0..6], brief, cut: [[], [], []], real: {...} }`.
  - `mission:start` (camp `duel`): `st.chain = chain.map(k => G.T[k])`, `st.alts = phases.map(p => res[p] || null)`, `st.altsStrict = true`, `st.scoutCap = 2`, `e.intel.length = 0`.
- [ ] **Step 4: Builder screen** (full-screen panel `#duel`, attacker clock 120 s): seven phase rows; the active row lists `options` as small cards (name, ATT&CK id, `d`, cost; disabled with the reason when `!canPick`); tapping a filled row calls `truncate`; each filled row has a *Riserva* button opening the same options under `canReserve`; budget left on top; then a bans step listing every defense of `allowedDefs([])` with three toggles. *Conferma* when 7 phases and 3 bans are set. Timeout: `autofill` + `autoBans`, then continue.
- [ ] **Step 5: Defender side.** *Carte bandite* screen: the three bans with name, `d` and the techniques each stops; button *Scegli il mazzo*. Wrap `K.openPrep` (as `academy.js`): in camp `duel` insert a panel with the seven clues (technique `ind` text, not the name) and the reserve badge "2", and start the 240 s clock; timeout: `deckFill` then click `#prepGo`.
- [ ] **Step 6: Table.** On `turn` (camp `duel`): paint a clue under each face-down attacker card (`ind`), a "2" badge on phases with a reserve, and run the turn clock `30 * G.TURNS[t].ph.length` s; at zero `K.advance()`. On `phase` with `ok`: if that phase has no reserve left, `S.enc.stop = true`. Hide score boxes and jokers with `body[data-duel]` rules in `css/duel.css`.
- [ ] **Step 7: Round and match result** (`afterDebrief`): winner of the round (defender if `S.enc.result.includes('ok')`), chain revealed with reserves, score `wins`; at 3 wins the match screen with *Rivincita* (same names, first attacker swapped) and *Menu*; otherwise swap roles and go to Step 3.
- [ ] **Step 8: Clock** (one helper `clock(sec, el, onEnd)`): mm:ss text, class `low` in the last 10 s (colour only under `U.calm`), pauses on `document.hidden`, `onEnd` fires once; cancelled when its screen closes.
- [ ] **Step 9: Run** `node tests/check-i18n.js` — expected `I18N: OK`; play one round by hand at 360x740 and on desktop.
- [ ] **Step 10: Commit** `feat(duel): Sfida a due mode with builder, bans, clocks and rounds`.

### Task 5: `?autotest=duel`, docs and handover

**Files:**
- Modify: `js/game/duel.js` (`G.autoStops.duel`)
- Modify: `docs/design/10-duel.md` (status, clue = `ind`), `CLAUDE.md` (duel files, `?autotest=duel`, `G.DUEL`), `docs/REPO_MAP.md`

- [ ] **Step 1: Write `G.autoStops.duel`**: clocks shortened to 1 s under `AUTO`, builder and deck resolved by their timeout path, turns advanced by clicking `#advanceBtn`, modals' primary buttons clicked; plays until the match ends; logs `DUEL round {n}: attacker {i}, defender won {bool}` per round and `DUEL OK (rounds {n}, score {a}-{b})`, else `DUEL ERRORE: ...`. After it, the title screen is back and `G.campaign.current !== 'duel'`.
- [ ] **Step 2: Run** `?autotest=duel` desktop and 360x740, Italian and `&lang=en` — expected `DUEL OK`; then `?autotest`, `?autotest=act2`, `?autotest=academy` — expected `COMPLETATO` / `ACADEMY OK`; `node tests/check-data.js`, `node tests/check-duel.js`, `node tests/check-i18n.js`, `node tests/sim.js` (unchanged).
- [ ] **Step 3: Update docs**, commit `docs(duel): CLAUDE.md, repo map and design status`, push the branch and open the PR (no attribution).
