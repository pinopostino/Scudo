# Clarity pass (sprint 4)

Branch `ux/clarity`. Goal: make Scudo clear for players who know nothing about cybersecurity, without touching the animations, the story or the numbers (scores, thresholds and card values wait for the playtest).

## Problems reported by the owner (2026-12-05)

1. The home screen has too many buttons; it is not clear where to tap.
2. The player can never go back: every screen only moves forward.
3. Too much text, especially when a new rule is introduced.
4. Choosing the deck and the shop are hard to understand.
5. Non-experts cannot play: cyber jargon is the bottleneck.
6. Keep the player hooked: the animations stay, the noise around them goes.

## Skills and agents

| Skill / agent | Role |
|---|---|
| `.claude/skills/usability-critic` + agent `usability-expert` | Harsh audit, played with Playwright, written for the game designer |
| `.claude/skills/ui-clarity` | Rules and "done" criteria for whoever implements the fixes |
| agent `game-designer` (existing) | Turns the audits into `FIX_PLAN.md` |
| agent `gameplay-engineer` / `frontend-animator` (existing) | Implement the fixes |
| agent `qa-playtester` (existing) | Autotest on desktop and phone, both languages |

## Subtasks

| Id | Subtask | Who | Output |
|---|---|---|---|
| A1 | Audit: home, first 10 minutes, rule introductions, navigation and dead ends | `usability-expert` | `AUDIT_A_home_onboarding.md` |
| A2 | Audit: deck choice, attack screen, shop, events, HQ, archive, Act II, jargon | `usability-expert` | `AUDIT_B_deck_loop.md` |
| D1 | Merge the two audits into one ranked fix plan, one owner per item | game designer (lead) | `FIX_PLAN.md` |
| F1 | Home: one main button, at most 3 choices, the rest in "Altro"; buttons visible on laptop and phone | engineer | code |
| F2 | Navigation: "Menu" button and pause, "Indietro" on every screen, undo before confirming, back to title without losing the save | engineer | code |
| F3 | Text diet: rule introductions in one sentence + "Dettagli"; shorter briefing; plain Italian before jargon | engineer | code + `en.js` |
| F4 | Deckbuilding: deck choice and shop show what each card stops, in plain words, before the tap | engineer | code + `en.js` |
| Q1 | QA: autotest desktop/phone, IT/EN, act2, before/after screenshots | `qa-playtester` | report |

F1+F2 touch the same files (title, `boot.js`, `index.html`) and go to one engineer. F3+F4 touch the texts and `en.js` and go to a second one, so the two do not conflict.
