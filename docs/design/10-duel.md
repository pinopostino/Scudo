# 10 - Sfida a due (two-player duel)

Status: design **approved by Pietro (2026-12-08)**, implemented on branch `feat/sfida-a-due`. Plan: `docs/superpowers/plans/2026-12-08-sfida-a-due.md`. Choices made while building: phase 7 techniques cost 2 like the others (a 3 would not fit the budget of 18 with two reserves); *Chiavetta infetta* opens only *Macro malevola* (autorun on insertion would skip phase 4); the first attacker of each match is drawn at random; the campaign's "Nuova regola" pop-ups do not appear in the duel (the clues box explains reserves and analyses). Every number below is new and provisional, **to tune after playtest**. No player data yet.

## Why

The campaign teaches the defender's side of the kill chain against an attacker the game controls. The duel lets two students play the attacker against each other, on the same device. Building the attack card by card teaches what the techniques are and that one choice opens some paths and closes others, so the same intrusion can unfold in different ways. Defending against a human who bluffs teaches reading signals instead of matching names. Win condition = the lesson: **break the chain**.

## Goals, non-goals, anti-goals

- Goals: a two-player match reachable from one new title button, detached from the story; timed decisions (chess clock / Rainbow Six Siege pace); every rule is a security concept.
- Non-goals (for now): online play on two devices; jokers (Pietro and Claude agree: no jokers in the duel, the score they act on is not used), score (Copertura x Molt), shop, progression, rewards, saves of a match in progress.
- Anti-goals: a mode that changes the campaign (cards, numbers, save keys); a defender who must guess blindly.

## Constraints

All the hard constraints of `CLAUDE.md`: file://, no dependencies, Italian UI with English via `G.t()`, `?autotest` still ends COMPLETATO, campaign save keys untouched, no change to campaign card numbers (rule 9). The mode lives in its own files and attaches through `js/hooks.js` (`G.titleButton`, `G.campaign.register('duel', ...)`, `G.autoStops.duel`).

## Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | New screens in their own file (menu, attack builder, bans, deck choice, hand-over screens, clocks, round score); the defender's play reuses the campaign table, with the attacker's chain turned into a one-off adversary | Least code, same look and feel, table improvements carry over; needs a few engine hooks (reserve per phase, turn clock, round end on first broken phase, no jokers/score) |
| B | A separate table just for the duel | Independent, but doubles table, animation and phone-layout code, and the two drift apart |
| C | A separate page `sfida.html` | Most isolated, but leaves the menu, duplicates PWA/cache handling |

Pietro chose A: "it is practically identical to the campaign, no point making the game heavier".

## The match (decided with Pietro)

- Two players, **one device**, passed between them. Player names: *Giocatore 1* and *Giocatore 2* (editable, optional, or a themed random name from the *Nome a caso* button).
- **Start screen:** the two player cards face each other with a "VS" badge. Each player picks a pixel emblem as avatar by tapping it. The avatars are the game's emblems (`G.EMBLEMS`) except the role symbols (shield and owl, which would look like a role) and *karsa* (hard to read when small). The two players always have different emblems, and each emblem stays next to its name on the scoreboard. Below the cards, one box per role says what the attacker does and how the defender wins, with numbers read from `G.DUEL`.
- **Coin toss:** who attacks first is random (`M.first`, 50%). A *Sorteggio* screen shows it: the two cards light up in turn, slower and slower, and stop on the attacker. With reduced motion the result appears at once; `?autotest=duel` skips it.
- Up to **5 rounds**, first to **3** wins. Roles swap every round (the toss winner attacks in rounds 1, 3, 5). Pietro accepts that one player defends once more: "as in Siege, it is about playing well".
- A **round** is won by the defender if they block **phase 7 and at least one other phase**, or **any 4 phases** (`G.DUEL.winWith7 = 1`, `winBlocks = 4`, to tune at the playtest; `G.duelRules.defenderWins`). A phase with a reserve counts only if the reserve is blocked too. Otherwise the attacker wins. History: 2026-12-09 Pietro replaced "first phase blocked with no reserve" (too easy for the defender) with "phase 7 + one, or 3 phases"; the same day the balance pass below moved 3 to 4 and the defender's income from 4 to 3 credits a turn (`G.DUEL.income`).

## A round, step by step

1. **Hand-over screen** "Passa il dispositivo a {attaccante}. Il difensore non guarda." with one *Pronto* button. Shown before every secret step.
2. **Attack builder (attacker, 2:00 clock).**
   - The attacker picks **one technique per phase, in order 1 to 7**. Phase 1 offers all its techniques; from phase 2 on, only the techniques **opened** by the technique chosen in the previous phase (table below). Each card shows name, ATT&CK id, description and cost.
   - **Budget** 18 points; techniques cost 2 or 3 (table below). The builder never lets the attacker reach a phase they cannot afford (it reserves the cheapest cost of each phase still to fill).
   - **Reserves**: at most **2**, each one tied to a phase. A reserve is a second technique for the same phase, taken from the same opened set, different from the main one, paid from the same budget. Total attacker cards: up to 9.
   - Going back: tapping an earlier phase clears it and every later phase (their options may change).
   - **Bans**: after the chain, the attacker bans **3 defenses**, freely: even two or three that stop the same phase (Pietro: "the defender still has six other phases to break the chain"). The attacker may ban useful cards or bluff with useless ones. Bans last one round.
   - **Timeout**: missing phases are filled at random, respecting the opened sets and the budget; missing bans are filled at random; no reserve is added.
3. **Hand-over screen** to the defender.
4. **Banned cards screen (defender):** the three banned defenses, each with its name, description and the techniques it would have stopped, under the title *Carte bandite*. One *Scegli il mazzo* button; the deck clock starts after it.
5. **Deck choice (defender, 4:00 clock).**
   - The defender sees the **clues** of the seven phases (one short sentence per technique: the existing `ind` field of `G.TECH`, already in Italian and English, written from what a SOC would notice, not the name), the **reserve badge** "2" on phases with a reserve, and the 3 banned defenses greyed out with a "Bandita" stamp.
   - They pick **10 defenses** from the full list (campaign defenses of both acts plus the duel-only ones below), minus the bans. Same card UI and filters as the briefing deck picker (`css/deck.css`).
   - **Timeout**: the deck is filled at random up to 10 among the allowed cards.
6. **Play (defender only; the attacker watches).** The campaign table with:
   - the attacker's chain face down, each card showing its clue; phases with a reserve show the badge "2";
   - **2 analyses** per round (reveal one card: the existing SOC analysis, here free and limited to 2, no other scouting);
   - credits, hand size, draw and the three turns (phases 1-3, 4-5, 6-7) as in the campaign, no jokers, no Mult/score, no boss rules, no threat level, no HQ effects;
   - **turn clock: 30 s per phase in the turn** (90 s, 60 s, 60 s). At zero the turn resolves with what is placed;
   - resolution as in the campaign; when a phase with reserve is blocked the attacker switches to the reserve technique of that phase (not a random fallback); the attack always plays all seven phases and the round is decided at the end by the rule above; a counter next to the credits shows "Bloccate n/3 · F7".
7. **Round result** for both: who won, the full chain revealed with the reserves, one line per phase ("Fase 3: Spearphishing fermato da Filtro email"). Score so far, *Round successivo* button.
8. After the deciding round: **match result** screen, *Rivincita* (same names and emblems, new coin toss) and *Menu*.

## Balance pass (2026-12-09, SIMULATED)

`node tests/duel-sim.js` plays duel rounds between bots. These are bots, not players: the numbers say how the rules lean, they are not results.

- Attacker bots: *random* (random chain, random reserves and bans) and *smart* (2 reserves; bans every defense that stops one technique, phase 7 first, so that phase cannot be blocked).
- Defender bots: *random*, *novice* (reads 55% of the clues right, uses the analyses on late phases) and *expert* (reads every clue right).
- Every technique is stopped by only 2 or 3 defenses. This is why banning all of them is the attacker's strongest move. The ban screen now shows, for each phase of the chain, how many defenses can still stop it, and marks a phase "IMPARABILE" when none are left (`G.duelRules.cover`). A phase with a reserve needs two different defenses, so a defense that stops both techniques cannot cover it alone: banning the other one is enough.

Defender round win rate, 4000 rounds a cell, seed 7 (SIMULATED). Each row is one command: `node tests/duel-sim.js` plus the options shown.

| Rules | Options | smart vs novice | smart vs expert | random vs novice | random vs expert |
|---|---|---|---|---|---|
| 7 + 1 or 3 phases, 4 credits (before) | `--winBlocks 3 --income 4` | 72.0% | 95.1% | 95.6% | 99.9% |
| 7 + 1 or 3 phases, 3 credits | `--winBlocks 3 --income 3` | 61.5% | 89.5% | 90.6% | 99.4% |
| 7 + 1 or 4 phases, 4 credits | `--winBlocks 4 --income 4` | 44.6% | 73.8% | 89.3% | 98.7% |
| **7 + 1 or 4 phases, 3 credits (chosen)** | none | **36.8%** | **58.2%** | **83.1%** | **96.3%** |
| chosen rules with 4 bans and 3 reserves | `--bans 4 --maxRes 3` | 22.3% | 35.7% | 80.6% | 94.6% |

The model follows the real rules closely (a reserve needs two different defenses, at most two defenses a phase, credits carry over, guided draw). A review on 2026-12-09 tried three differences from the real game: placing on any open phase, every block revealing the next phase, and an attacker who bans stoppers shared by a technique and its reserve. None changes the conclusion; the last one lowers smart vs expert to about 55%. Real attackers who learn that move will push the number down a little.

The chosen rules leave the expert defender a small edge (about 60%) against an attacker who uses the bans well. Roles alternate and the match is first to 3, so the player who defends first defends 3 of 5 rounds. With an edge near 60% this advantage is small; with the old 95% the first defender would almost always have won. All numbers are to be checked at the 5-8 student playtest.

## Chain links (draft, verify with the cyber-accuracy skill before coding)

Each technique opens two or three techniques of the next phase. Phase 1 is free.

| From | Opens |
|---|---|
| scan | maldev, tool |
| osint | domain, maldev, tool |
| infophish | domain, tool |
| maldev | phish, usb, supply |
| domain | phish, quish, vishing |
| tool | remote, phish, usb |
| phish | macro, valid |
| usb | macro, autorun* |
| remote | valid, pubexp |
| supply | pubexp, valid |
| quish | valid, cloud |
| vishing | valid, mfafat |
| pubexp | service, autorun, acct |
| macro | autorun, service |
| valid | acct, service, deploy |
| mfafat | acct, deploy |
| cloud | acct, deploy |
| autorun | c2web, rat |
| acct | c2web, c2dns |
| service | c2dns, rat |
| deploy | c2web, rat |
| c2web | exfil, ransom, bucket |
| c2dns | exfil, wipe |
| rat | ransom, wipe, exfil |

\* `usb -> autorun` skips the exploitation column in the real world (the payload runs on insertion); the builder decides whether phase 4 accepts *macro* only or a duel-only "user execution" technique (T1204). Every technique must be reachable; `tests/check-data.js` gets a duel section that checks it.

Costs (draft): **3** for techniques that only a duel-only or Act II defense stops on its own (fewer counters in the base set) and for phase 7; **2** for the others. Budget 18 = seven cheapest (14) + two cheap reserves. Tuning waits for real duels (after playtest); a duel mode in `tests/sim.js` is not part of the first version.

## Duel-only defenses

Thirteen techniques have exactly one stopper today (scan, osint, maldev, domain, tool, quish, vishing, mfafat, autorun, deploy, c2web, c2dns, rat). Campaign cards stay untouched; the duel adds its own defenses, marked `duel: true` in `G.DEFS` and hidden outside the duel (the same filter `act2.js` uses for Act II). Draft, each to be checked against ATT&CK mitigations/detections:

| Key | Name (IT) | Stops |
|---|---|---|
| ids | Rilevamento intrusioni (IDS) | scan, c2web |
| drp | Monitoraggio esposizione digitale | osint, domain |
| sandbox | Analisi in sandbox | maldev |
| avsig | Antivirus con firme aggiornate | tool, autorun |
| aware | Campagne di sensibilizzazione | quish, vishing |
| numatch | MFA con conferma del numero | mfafat |
| pam | Gestione accessi privilegiati (PAM) | deploy, acct |
| egress | Filtro del traffico in uscita | c2dns, rat |

After this every technique has at least two stoppers, so a single ban never makes a phase unbreakable; three bans on one phase can, and that is a legal tactic. Each new card needs icons, cost/points like the campaign range, an English text and a simulation entry in `js/sims.js` (CLAUDE.md).

## Files

- `js/game/duel.js` (match state, screens, clocks, bans, builder, round end) + `css/duel.css`; data (`DUEL.links`, `DUEL.cost`, budget, clocks, clues) in `js/data.js` as `G.DUEL`; clues reuse the `ind` field of `G.TECH`.
- Engine hooks, marked `hook Scudo 3.0`: per-phase planned reserve (`S.enc.alts` already exists: reserve only where planned), turn clock, jokers/score/progression off when `S.run.camp === 'duel'`.
- `G.titleButton('duelBtn', 'Sfida a due', ...)`; `G.campaign.register('duel', ...)`; no save (ephemeral run, like the daily mission), no new storage key.
- `?autotest=duel`: plays a 3-round match with random choices and fast clocks, ends `DUEL OK`; desktop and 360x740, Italian and English.
- `python tools/make-icons.py --sw` after adding the files; GDD gets a short "Sfida a due" section later.

## Left to the builder

Exact clue sentences (IT + EN), card art reuse vs new icons for duel-only defenses, hand-over screen look, clock look and sound in the last 10 s (respect reduced motion), what happens to a clock when the app goes to background (pause), and the cost table after a SIMULATED run.
