---
name: ui-clarity
description: Use when implementing clarity fixes in Scudo: the title/home screen, navigation and going back, rule introductions and text length, plain-language jargon, the deck choice and the shop. Read the audit in docs/ux/ first.
---

# UI clarity fixes (Scudo)

Goal: a player who knows nothing about cybersecurity understands where to tap and why, in every screen, without reading paragraphs. The animations, pixel simulations and story are the strength of the game: **keep them, shorten what surrounds them.**

Source of truth for what to fix: `docs/ux/FIX_PLAN.md` (built from the audits in `docs/ux/AUDIT_*.md`). Fix only the items your task assigns; note anything else in your report.

## Rules for every change

1. **One primary action per screen**, styled `btn primary`, visible without scrolling at 1280x800 and 360x740. Secondary actions are plain `btn`; rare ones live in a menu.
2. **Max 3 visible choices** on a menu screen; the rest go behind "Altro".
3. **Always a way back.** Every screen outside the attack has "Indietro" or "Menu"; the attack has a "Menu" (pause) with Riprendi / Come si gioca / Impostazioni / Torna al titolo. Leaving a mission never deletes the save: progress is kept and "Continua" resumes it. Confirm only when something would be lost.
4. **Text diet.** A new rule = one sentence (max 15 words) + the existing animation or a highlight of the real UI element. Anything longer moves behind "Dettagli" (collapsed by default). Body text over 60 words on one screen is a bug.
5. **Plain words first.** Show the plain Italian meaning first and the technical name second, smaller: "Finta mail che ruba la password · Spear phishing (T1566.001)". Never remove ATT&CK ids or real names: they are the lesson (pillar 1), but they come second.
6. **Game terms one at a time.** A counter (Fondi, Collezione, Resilienza, Crediti, Molt, Copertura, Riserve) appears only when it starts to matter; every counter has a tooltip / tap explanation of one sentence.
7. **Show the consequence before the commitment.** On a card in the deck choice and in the shop: what it stops (the phase and technique, in plain words) and its points, before the tap that buys or adds it.
8. **Disabled buttons say why** (title attribute + a short visible hint).

## Technical constraints (from CLAUDE.md, repeated because they bite)

- Vanilla JS on `window.SLC` (`G`), IIFEs in `js/game/`, no libraries, no modules, runs from `file://`.
- **i18n:** every visible string goes through `G.t()` and its key is the Italian text. If you change an Italian string, add the English entry for the new key in `js/i18n/en.js` in the same change, then run `node tests/check-i18n.js` (must print `I18N: OK`).
- New title-screen entries go through `G.titleButton` (`js/hooks.js`); to move existing buttons into a menu, change how `#titleExtra` is rendered rather than each feature file, so features keep attaching through the hook.
- New files: add the `<script>`/`<link>` to `index.html` in the right order, then `python tools/make-icons.py --sw`.
- Phone layout lives in `css/mobile.css` (loads last). Animate only `transform` and `opacity`. Respect reduced motion (`css/finale.css`).
- Do not change scores, thresholds, card numbers, save keys or the `?playtest` flow logic. In `?playtest` the screens may get clearer, but no new mode or reward may appear.
- The autotest clicks real buttons by id: if you move or rename a button, keep its id or update `js/autotest.js` and every `G.autoStops` entry that uses it.
- CRLF line endings; do not reformat untouched lines. No Claude attribution.

## Done means

- `index.html?autotest` ends `COMPLETATO` at 1280x800 and 360x740 (touch), in Italian and `?lang=en`; `?autotest=act2` too; the stops your change touches pass with no console errors.
- `node tests/check-data.js` prints `RESULT: OK`; `node tests/check-i18n.js` prints `I18N: OK`.
- Before/after screenshots of every screen you changed, both sizes, saved in the scratchpad path given by the task (not in the repo), listed in your report.
- Each FIX_PLAN item you closed is marked `[x]` with the commit hash.
