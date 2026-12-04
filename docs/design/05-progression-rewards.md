# 5. Progression and rewards

Status: design, decided by the team on 2026-12-04. Numbers marked *proposal* are tuned with `tests/sim.js` and, later, with players.

Research: [kb/08 rewards and retention](../kb/08-rewards-retention.md), [kb/02 deckbuilder mechanics](../kb/02-deckbuilder-mechanics.md).

## 5.1 Goal and limits

Players should want to play again after the campaign, and every win should feel rewarded.

Rewards add variety, collection and status, plus a **capped, visible power progression** (the HQ, section 5.10). The team decided this on 2026-12-04 so that every player, not only experts, can eventually beat the campaign, as in Hades (Mirror of Night) or Rogue Legacy:
- Decks, cosmetics and threat levels do not change baseline scoring, hand size, deck size or card numbers (kb/08 rule 2). Only the HQ grants power, and its total is capped.
- There is one earned-only currency, *Reputazione*: no purchase, no key, no pity counter, no streak penalty (kb/08 anti-patterns).
- Every reward shows why it was earned (kb/08 rules 1, 11).
- The reveal is cosmetic: the reward is decided before the animation starts, and one tap skips it (kb/08 rules 5, 6).
- Losing never removes anything (kb/08 rule 7).

Not chosen for now:
- MITRE archive/codex;
- achievements list;
- daily challenge;
- story extension.

They can reuse the same profile later.

## 5.2 Profile

The profile is separate from the campaign save.

| Item | Rule |
|---|---|
| Storage | A new localStorage key `scudo-profilo-v1`. The campaign save key `spezza-la-catena-v1` does not change. |
| Contents | XP, rank, unlocked starting decks, unlocked threat levels (per deck), owned and equipped cosmetics, servers opened |
| Reset | **Azzera profilo** in the rules window, with a confirmation, returns to the initial state (kb/08 rule 12). |
| `?playtest` | Progression is off: no XP, no rewards, standard deck, threat level 0, default cosmetics. Every tester plays the same game. |
| `?autotest` | Progression runs. `?autotest=reward` stops on the reveal screen. |

## 5.3 Server sequestrato (the reward after a win)

After a won mission, the debrief ends with a **seized attacker server**, which the player decrypts.

**Animation (pixel art):**
1. A server rack appears.
2. Hex code scrolls.
3. A progress bar reads `DECIFRATURA…`.
4. The rack opens.
5. The reward cards flip out.

It lasts about 3 s and skips with one tap. Under `prefers-reduced-motion` the result appears directly.

**Server tier** comes from the player's performance and is shown with 1–3 stars. Each star has a visible reason:

| Star | Condition | Why (lesson) |
|---|---|---|
| ★ | Mission won | The attack was repelled |
| ★★ | Also: at least 2 of phases 1–3 blocked | Stopping the chain early is worth more |
| ★★★ | Also: no fallback got through | Defense in depth |

**Contents:**
- **XP:** 100 per star (*proposal*).
- **One item** from a visible pool of not-yet-owned cosmetics. The pool and its weights are shown in the profile (kb/08 rule 3). A 3-star server draws from the rare pool.
- A **rank-up** is shown inside the server if the XP crosses a threshold.

Lost missions give 25 XP (*proposal*), shown as "Esperienza sul campo". There is no server and no item, but there is always some progress.

Completing the campaign gives 300 XP (*proposal*) and a gold server (rare pool).

## 5.4 CSIRT career

There are 8 ranks, with thresholds in one table (kb/08 rule 8; *proposal*). The first rank comes with the first mission win.

| Rank | XP | Unlocks |
|---|---|---|
| Stagista | 0 | Standard deck |
| Analista SOC | 100 | Card back "Terminale" |
| Analista senior | 400 | Deck "Budget ridotto" |
| Threat hunter | 900 | Threat levels (level 1) |
| Incident responder | 1600 | Deck "Zero Trust" |
| Incident manager | 2500 | Table theme "Sala server" |
| Responsabile CSIRT | 3600 | Deck "Purple team" |
| CISO | 5000 | Gold card back and title badge |

The rank badge is shown on the title screen and in the final summary.

## 5.5 Starting decks (sidegrades)

The player chooses a deck when starting a new campaign. Each deck has a trade-off and a lesson, and `tests/sim.js` must show it is not strictly better than Standard (kb/08 anti-pattern).

| Deck | Change (*proposal*) | Lesson |
|---|---|---|
| Standard | Today's 14 starting controls | — |
| Budget ridotto | 3 credits per turn instead of 4, +6 funds at the start | Security on a small budget: buy smart, place smart |
| Zero Trust | Starts with the Zero Trust joker; no perimeter hardening in the starting collection | The perimeter is not the only line of defense |
| Purple team | Starts with the Purple team joker; 2 Resilience instead of 3 | Red and blue learning together, at a higher risk |

The exact cards and joker keys are checked against `js/data.js` by the card designer, with the cyber-accuracy checklist.

## 5.6 Threat levels (replay)

- Level 1 unlocks at rank Threat hunter.
- Each next level unlocks after completing the campaign at the previous level with that deck.
- Modifiers stack.
- The names are realistic situations; all numbers are *proposals*.

| Level | Name | Modifier |
|---|---|---|
| 1 | Patch in ritardo | Mission thresholds +10% |
| 2 | Visibilità ridotta | One more phase hidden in each briefing |
| 3 | Budget tagliato | 1 credit less in the first turn of each attack |
| 4 | Avversario esperto | Attacker +1 reserve |
| 5 | SOC sotto organico | No free SOC analysis after turn 1 |
| 6 | Fornitori cari | Shop prices +1 |
| 7 | Minaccia interna | One random defense in the hand is unavailable in turn 1 |
| 8 | Stato d'emergenza | 2 Resilience |

## 5.7 Cosmetics

| Kind | Items |
|---|---|
| Card backs (defense) | Classico, Terminale, Circuito, Eclissi, Oro (CISO) |
| Table themes | Notte (default), Sala server, Terminale verde, Carta millimetrata |
| Title badge | The rank icon |

Each is a CSS class on the body or the card back, drawn in pixel art in code. Cosmetics never change readability: the contrast checks still apply.

## 5.8 Profile screen

- A **Profilo** button on the title screen opens a screen with:
  - the rank and an XP bar to the next rank, with what it unlocks;
  - starting decks, locked ones showing their condition;
  - threat levels per deck;
  - cosmetics to equip, plus the pool and weights of the server items;
  - servers opened.
- **Nuova campagna** asks for deck and threat level only once more than one is unlocked.

## 5.9 Acceptance

- `node tests/check-data.js` passes.
- A new check verifies that every unlock has a condition text and every reward a reason.
- `node tests/sim.js` reports, labelled SIMULATED, the win rate of each deck at threat level 0 and each threat level with the Standard deck. No deck beats Standard by more than 10 points for the greedy bot (*proposal*).
- `?autotest` reaches `COMPLETATO` on desktop and phone. `?playtest` shows no progression.
- Old campaign saves still load. Deleting `scudo-profilo-v1` returns to a fresh profile with no errors.

## 5.10 Quartier generale di Scudo (power progression)

**What the player sees:** a pixel-art cross-section of Scudo's headquarters. It starts almost empty, with one desk and one screen. Each upgrade builds and lights up a room: the SOC with its wall of monitors, the server room, the training room, the crisis room. **Upgrade animation:** scaffolding, pixel bricks falling into place, cables connecting, lights on, the room starts to live (people typing, LEDs blinking), then a big "+" label with the effect.

**Currency:** *Reputazione*, earned only by playing:
- 1 per server star;
- 2 for completing the campaign;
- 1 for a lost mission ("hai imparato qualcosa").

All amounts are *proposals*. Reputazione is shown in the HQ and the profile.

**Upgrades:** 3 levels each, every level costs more (*proposal*: 2, 4, 6). The names are plain words with one line explaining the real practice.

| Room | Upgrade | Effect per level (*proposal*) | Real practice |
|---|---|---|---|
| Sala SOC | Monitoraggio 24/7 | +1 free SOC analysis per attack (lv 1-3: in turn 1, turns 1-2, every turn) | A SOC that watches all the time sees attacks earlier |
| Sala server | Backup offline | Once per campaign, a lost mission costs no Resilience (lv 2: twice; lv 3: also +2 funds) | Offline backups let you recover without paying |
| Ufficio budget | Budget sicurezza | +1 credit in turn 1 (lv 2: +1 in turn 2; lv 3: +2 funds at each shop) | Security needs a budget |
| Aula formazione | Formazione del personale | First hand: redraw once (lv 2: +1 discard; lv 3: one more card in the first hand) | Trained people make fewer mistakes |
| Ufficio intelligence | Threat intelligence | Briefing reveals 1 hidden phase (lv 2: 2; lv 3: shows the fallback techniques too) | Knowing the adversary helps you prepare |
| Laboratorio | Hardening di base | Start each campaign with 1 defense upgraded +10 Copertura (lv 2: 2; lv 3: +15) | Secure configurations by default |
| Sala crisi | Piano di risposta | +1 max Resilience (lv 1 only, the most expensive: 8) | A rehearsed incident response plan limits the damage |
| Rete partner (ISAC) | Condivisione informazioni | The shop offers 1 more card (lv 2: 1 more joker; lv 3: first refresh free) | Sharing threat information between organisations |

**Limits that keep the game fair and the lesson intact:**
- The HQ effects never remove a rule: phase 7 must still be blocked, placement still needs the right control, fallbacks still need a second defense.
- `?playtest` disables the HQ.
- The HQ can be toggled off for a "pure" run. Threat levels add difficulty on top, so experts still find a challenge.
- `tests/sim.js` reports the win rate with the full HQ, labelled SIMULATED. Target (*proposal*): the greedy bot with the full HQ completes the campaign at threat level 0 in at least 80% of runs; at threat level 8 in at most 40%.

