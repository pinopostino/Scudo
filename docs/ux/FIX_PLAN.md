# Fix plan: clarity pass (sprint 4)

Built by the game designer from `AUDIT_A_home_onboarding.md` (A#) and `AUDIT_B_deck_loop.md` (B#): 54 findings, 16 S1. Duplicates merged. Rules: `.claude/skills/ui-clarity/SKILL.md`.

Two engineers work in parallel, in separate worktrees, on separate files:

- **E1 Navigation and layout**. Owns `index.html`, `css/*`, `js/game/boot.js`, `js/hooks.js`, `js/ui.js`, `js/cutscene.js`, `js/story.js` (flow only, not text), `js/game/tutorial.js`, `js/game/profileui.js` (layout and back buttons), `js/autotest.js`, a new `js/game/menu.js` and a new `js/i18n/en-ux-nav.js`.
- **E2 Text and deckbuilding**. Owns `js/data.js` (texts only), `js/i18n/en.js`, `js/game/prep.js`, `js/game/shop.js`, `js/game/cards.js`, `js/game/attack.js`, `js/game/end.js`, `js/game/core.js`, `js/game/codex.js`, `js/game/events.js`, `js/game/daily.js`, `js/game/act2.js`, `js/game/bosses.js` (texts) and a new `js/i18n/en-ux-text.js`.

If one of them must touch a file owned by the other, they keep the change minimal and say so in the report. New English strings go in `js/i18n/en-ux-nav.js` / `en-ux-text.js` (`Object.assign(G.I18N.en, {...})`, loaded after `en.js` and before `en-data.js`); `tests/check-i18n.js` already reads them.

## E1: home, navigation, layout

- [x] (77fcc3f) **N1 (S1, A1/A2/B-)** Home: one primary button (Continua if there is a save, otherwise Nuova campagna), then "Come si gioca" and "Altro". "Altro" opens a panel with everything else: Atto II (when unlocked), Operazione del giorno, Quartier generale, Profilo, Archivio, Riconoscimenti (the current "Crediti"), language, audio and CRT. `G.titleButton` keeps working: its buttons are rendered inside "Altro". On a fresh profile the XP badge, QG, Profilo, Archivio and Operazione del giorno stay hidden until the first mission ends. Keep the ids of `startBtn`, `contBtn` and `helpBtn`.
- [x] (77fcc3f) **N2 (S1, A1)** At 1280x800 the title art shrinks so all home buttons are above the fold (cause `css/cutscene.css:3`); check 1366x768 and 360x740 too.
- [x] (77fcc3f) **N3 (S2, A3)** The game table under the title: `inert` and not scrollable while the title is open (no Tab stops, no leaked controls on the phone).
- [x] (77fcc3f) **N4 (S1, A A#6/#5)** A "Menu" button, always visible during the campaign (briefing, attack, debrief, shop, map), and Esc opens it too. Contents: Riprendi (primary), Come si gioca, Audio and CRT switches, Torna al titolo. Torna al titolo saves and goes home; "Continua" then resumes. No confirm needed: nothing is lost. The browser and Android back button opens the Menu (`history.pushState` + `popstate`) instead of leaving the game.
- [x] (77fcc3f) **N5 (S2, B#12)** The Effetti / Musica / CRT switches leave the attack's action bar and live in the Menu (and in Altro on the home).
- [x] (77fcc3f) **N6 (S1, A#8)** After "Nuova campagna" one "Salta l'introduzione" skips all intro scenes straight to the briefing; "Salta" is always in the same place, at least 44 px.
- [x] (47e2a02) **N7 (S1, A#3 / B#7)** Attack fits the screen: at 1280x800 the hand and the phase slots are visible together (shorter empty slots, hand docked at the bottom); on the phone the hand does not cover the slots; on the first turn, scroll so both are in view.
- [x] (47e2a02) **N8 (S1, B#2)** End of attack: the debrief is scrolled into view, Avanza / Scarta / Come funziona are hidden during the debrief.
- [x] (47e2a02) **N9 (S3, A#24 / B#13)** "Obiettivo sbloccato" and XP toasts queue and wait for the debrief or the map; never more than one on screen.
- [x] (47e2a02) **N10 (S2, A#11)** Turno di prova: at the end, "Torna al titolo" or "Inizia la campagna"; it is the first entry of the rules window.
- [x] (47e2a02) **N11 (S3, A#23 / A#25)** Every modal closes with a tap outside and Esc; every home sub-screen (QG, Profilo, Archivio, Giornata, Riconoscimenti) has the same "← Indietro" in the same place.
- [x] (77fcc3f) **N12 (S3, A#21)** One line on the home under the title: who you are ("Guidi la squadra di difesa informatica di Calvera").

## E2: text, rules and deckbuilding

- [x] (419bb81) **T1 (S1, B#5 / B#21)** Every defense card, in the briefing and in the shop, shows before any tap one line "Ferma: <tecnica in parole semplici> · fase N". On the phone the details open on a long press or an "i" button, not on the tap that adds the card. The card description puts the useful part first and stays under 30 words; the real-world details go behind "Dettagli".
- [x] (1c14c22) **T2 (S1, B#6)** Shop: each offer shows "Utile a <prossima città>" when it stops a technique of the next mission's profile.
- [x] (419bb81) **T3 (S1, A#4 / B#4)** Briefing: the mission deck starts pre-filled with 10 recommended cards (the player can swap); a sticky bar "10 su 10 · Inizia l'attacco" is always visible; when disabled, it reads "Scegli ancora N carte".
- [x] (419bb81) **T4 (S1, A#9 / B#22)** Briefing of mission 1: only Soglia, with one line ("Fai almeno 350 punti di Difesa"). Riserve hidden when 0, Fondi only in the shop, Collezione only when choosing the deck. Every counter explains itself on tap (glossary in `AUDIT_B`, "Glossario minimo"). The adversary profile shows plain names first.
- [x] (419bb81) **T5 (S1, B#1)** Attacker cards: header "ATTACCO" instead of "ATT&CK"; the T-id moves to the card detail, the debrief and the Archivio detail, never removed. Plain name first, technical name second (skill rule 5).
- [x] (419bb81) **T6 (S1, B#3)** Counters only where used: in the attack Difesa/soglia, Crediti and Resilienza; Fondi in the shop; Collezione in the deck choice. Remove the shop's duplicates. Rename the title's "Crediti" (E1 does it in N1).
- [x] (e230d97) **T7 (S2, A#13 / B#8 / B#11)** Under the score: fixed line "Punti = Copertura × Molt · supera 350". "PASSA" becomes "SUPERATA". Turn chips read "Turno 1 · fasi 1-3".
- [x] (e230d97) **T8 (S1, A#2)** "Avanza" when the phases about to resolve have no defense and the player can still afford one: confirm, with "Annulla" as the primary choice. Disabled Scarta / Come funziona / Inizia say why (visible hint + title).
- [x] (419bb81) **T9 (S2, A#12 / A#17)** After placing a card: "Tocca la carta per riprenderla". The info panel's first line is always the next action.
- [x] (419bb81) **T10 (S2, A#14 / B#18)** Every new-rule popup: one sentence (max 15 words) + the real UI element highlighted + "Dettagli". Riserve: about 14 words. Mission 2 popup: one rule at a time.
- [x] (d055867) **T11 (S2, A#15)** "Come si gioca": 5 lines + "Tutte le regole" (the current text, collapsed).
- [x] (e230d97) **T12 (S2, A#18 / B#20)** Debrief opens with a 3-line summary: "Difesa 1320 = 165 × 8 su 350 ✓", "Fase 7 bloccata ✓", "Prossima volta: <one computed tip>". Per-phase detail collapsed.
- [x] (d055867) **T13 (S2, B#16 / B#17 / B#28)** Jargon in names: "Archivio MITRE" gets the subtitle "le tecniche e le difese che hai visto"; Act II and event acronyms (SBOM, CASB, WAF, MFA, ISAC, SQL) get the plain wording first, acronym second. Locked Archivio entries show the phase they belong to.
- [x] (d055867) **T14 (S2, B#14 / B#25)** Progressed profile: active HQ bonuses listed in one line in the briefing; the new-campaign screen shows deck and threat as two simple choices with one line each (details behind "Dettagli").

- [x] (1c14c22) **T15 (S2, B#24)** First shop of a campaign: only Carte and Joker; Debiti tecnici and Servizi (Potenziamento, Nuove offerte) appear from the second shop on. Prices and effects unchanged. Owner decision, moved from Deferred.
- [x] (d055867) **T16 (S3, B#29)** Profilo e carriera: short summary on top (rank, XP bar, next unlock), the rest behind "Dettagli". Owner decision, moved from Deferred.

## Deferred (after playtest, not in this sprint)

- Any change to scores, thresholds, card numbers or the order of missions.

## Note for the owner

These fixes also change the `?playtest` build (clearer screens, same rules and numbers). The designer recommends running the playtest on this clearer version, because the current one would mostly measure confusion. To be confirmed by the owner before the playtest tag.
