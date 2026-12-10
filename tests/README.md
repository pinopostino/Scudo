# tests/

Node only, no npm dependencies. Both scripts load `js/data.js` in a `vm` context with a fake `window` and never modify it.

## check-data.js (roadmap R-01)

```
node tests/check-data.js
```

Prints one PASS/FAIL line per check and exits 1 if any check fails (2 if the data file cannot be loaded). Checks: every defense stops a real technique; every technique has a stopper; every mission pool pair (technique, fallback) in one phase can be stopped by two different defenses; no duplicated key; text length of defense `d`, joker `e` and edition `e`; TECH ids match `T\d{4}(\.\d{3})?`; plus a check that pools and `wants` reference real keys.

The length limits are provisional constants at the top of the script: the roadmap says "documented max length" but no number is documented in the repo yet.

## duel-sim.js (Sfida a due)

```
node tests/duel-sim.js                 # 4000 rounds per cell, seed 7
node tests/duel-sim.js --winBlocks 3 --income 4   # what-if: override any G.DUEL number (winBlocks, winWith7, income, bans, maxRes, deck, budget)
```

SIMULATED defender win rate of one duel round, for attacker bots (random, smart) against defender bots (random, novice, expert). The model follows `js/game/duel.js` and `js/duel-rules.js`: budget and links, reserves, bans, 10-card deck, three turns with `G.DUEL.income` credits, hand of 5 with guided draw, 3 discards, at most two defenses a phase, a reserve needs two different defenses. Results are in `docs/design/10-duel.md` (balance pass). Bots are not players.

## sim.js (roadmap R-02)

```
node tests/sim.js                      # 1000 games per mission and bot, seed 20260101, about 1 minute
node tests/sim.js --n 200 --no-loo     # quick run, skips the leave-one-out table
node tests/sim.js --seed 7             # another seed
```

The same seed gives byte-identical output. It starts by asserting 4 hand-computed scoring cases (exits 2 if one fails). Every line of output is labelled SIMULATED.

Output:

- Table 1, isolated mission: win rate, mean Difesa (Copertura x Molt) and mean phases blocked, for the random and the greedy bot. The bot gets the 14 starter cards plus the shop cards offered as `wants` up to that mission, no jokers.
- Table 2, full campaign with shop and jokers: win rate per mission among the runs that reached it (so late missions are conditioned on survival), campaign completion rate, mean missions won, jokers the greedy bot ended with.
- Table 3, leave-one-out: each defense is removed from the starter collection and the shop and the same seeds are replayed. `delta` is the change in missions won per campaign (negative means the card helps), `z` is delta over the standard error of the paired difference. FLAG marks cards more than 2 SD from the mean delta of all defenses (kb/03 rule 6).
- Red flags from `.claude/skills/balancing/SKILL.md` (random above 14% from mission 2, greedy near 100%, leave-one-out outliers).

## Limits of the simulation

- Two simple bots, not players. Random: random deck and random legal placements. Greedy: deck by coverage of the briefing, placement by expected points per credit, only free SOC analyses. A human can do much better or worse; the numbers say nothing about real difficulty.
- Bots never take debt jokers (Shadow IT, Sistema legacy), sell jokers or pay for "Nuove offerte"; placement is final and only on the current turn. The engine implements all 11 jokers and both bosses; the bots just do not use the debts.
- Isolated mode is optimistic about the collection. Campaign mode is conditioned on reaching the mission.
- Leave-one-out deltas have noise (see z) and depend on the bots' deck choice: a removed card can show a small positive delta because the bot built a different deck, not because the card hurts.
- UI behaviour (hints, save/resume, sounds, quiz) is not modelled. If `js/game/` rules change, `tests/sim.js` must be updated by hand; the 4 sanity cases will catch scoring drift only for the covered rules.
- SIMULATED figures must never be reported as player results and justify no change to scoring, goals or card numbers before the 5-8 student playtest (CLAUDE.md, "after playtest" rule).

## Progression (docs/design/05-progression-rewards.md)

`check-data.js` also loads `js/game/profile.js` (no DOM needed, the profile stays in memory) and checks the progression tables (ranks, decks, threat levels, HQ, cosmetics: every unlock has a condition text, every reward a reason, the full HQ stays under `G.PROG.CAP`) plus a few functional cases (stars, XP, rank-up, determinism, HQ purchase).

`sim.js` takes `--deck standard|budget|zerotrust|purple`, `--threat 0..8` and `--hq none|max|soc=2,backup=1,...` and uses the same `G.prog.effectsFor/foeFor/startSetup` as the game. `node tests/sim.js --matrix --n 1000` prints the SIMULATED completion rate per deck, threat level and HQ level (about 3 minutes). Without flags the output is identical to the version before progression. The bots ignore the HQ fallback display, and the greedy bot redraws its first hand when fewer than 3 cards can stop anything (a proposal).

## check-online.js and online-e2e.py (Sfida online)

```
node tests/check-online.js             # room rules of server/src/room.js, prints ONLINE ROOM: OK
python tests/online-e2e.py             # two Chrome pages play a whole online match on the published server
python tests/online-e2e.py http://127.0.0.1:8787 --phone   # local server (npm run dev in server/), phone size
```

`check-online.js` drives the room rules without Cloudflare: lobby and seats, start, who may send what, score and end of the match, rematch, chat limits, disconnections, missed moves kept for a player who comes back, forfeits and room expiry. `online-e2e.py` opens `index.html?autotest=online&bot=host` and `...&bot=join&room=CODE` and waits for both pages to print `ONLINE MATCH OK` (design: `docs/design/11-online.md`).

## eclissi-sim.js (Operazione Eclissi)

```
node tests/eclissi-sim.js [--n 3000] [--seed 7]   # checks of the computer defender, SIMULATED city win rates, prints ECLISSI CPU: OK
```

Loads `js/data.js`, `js/duel-rules.js` and `js/eclissi-cpu.js` and plays rounds that follow the table (credits per turn, hand of 5 with guided draw, 2 cards per phase, reserves, a blocked phase uncovers the next card). It checks that the defender builds a deck of 10 different allowed cards, makes only legal moves and never gets easier from one city to the next, and prints how often a random and a smart attacker take each city (design: `docs/design/12-eclissi.md`). The whole mode in the browser: `index.html?autotest=eclissi`, ends `ECLISSI OK`.
