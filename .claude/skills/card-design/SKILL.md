---
name: card-design
description: Use when adding, editing or reviewing any attack technique, defense card, joker or edition in js/data.js (G.TECH, G.DEFS, G.JOKERS, G.EDITIONS), including costs, points and card text.
---

# Card design (Scudo)

Hard constraints: plain JS objects in js/data.js (no runtime JSON, no fetch, no npm); UI text Italian; docs English; save key `spezza-la-catena-v1` unchanged; `?autotest` must end COMPLETATO (desktop and 360x740); no Claude attribution in commits. Changing cost/points/Molt numbers is a balance change: read the `balancing` skill and tag it "after playtest" unless it is wording only.

## Real templates (copy the field names exactly)

```js
// G.TECH[phase][]  (22 techniques over 7 phases)
{ k: 'macro', id: 'T1204.002', i: 'file', n: 'Macro malevola', d: 'L\'utente apre il file e ne esegue il codice.' }
// G.DEFS[]  (20 defenses; start:true = starting collection of 14, others bought in the shop)
{ k: 'nomacro', start: true, n: 'Macro disattivate', c: 1, p: 25, i: 'doc', x: ['macro'], d: 'I documenti arrivati da Internet non possono eseguire macro.' }
// G.JOKERS[]  (11; debt:true jokers are accepted for funds `gain`, repaid at `price`)
{ k: 'purple', i: 'arrows', n: 'Purple team', price: 6, e: 'Quando in una fase blocchi sia la tecnica dell\'attaccante sia il suo ripiego: +3 Molt.', l: 'Nel purple teaming ...' }
// G.EDITIONS: foil (+20 Copertura), holo (+1 Molt per block), cert (-1 credit)
```

Field meanings: `k` unique internal key; `id` MITRE ATT&CK id; `i` key of an 8x8 icon in `G.ICONS` ('#' = pixel); `n` name; `d` description; `c` cost in credits; `p` Copertura points; `x` array of technique keys the control stops; `e` effect in game; `l` what it means in reality (lesson, one sentence).

## Where a new card also needs entries

- `js/sims.js`: one step-by-step simulation per technique/control (SIM table). `IND`/`LIM` tables feed the debrief.
- `G.ICONS`: reuse an icon or add an 8x8 one.
- Joker effects are coded in `js/game/` (search `has('<key>')`); a new joker needs code, not only data.
- Mission pools (`G.FOES[].pool`) and `wants` (shop offers) if the card must appear in the campaign.
- Lookups `G.T/G.D/G.J` are built from the arrays at the end of data.js; do not hand-edit them.

## Keyword glossary (keep it closed; every keyword must appear on at least one card, kb/03 rule 9)

| Term (IT) | Meaning |
|---|---|
| Copertura | Points added by each successful block |
| Molt | Multiplier; Difesa = Copertura x Molt vs Soglia (goal). Block in phases 1-3 +2 Molt, in 4-7 +1 (design/01, verify in code) |
| Credito | Per-turn budget to place cards (4 base per turn; Sistema legacy 3) |
| Fondi | Campaign currency for the shop |
| Resilienza | 3 lives; one lost per failed mission |
| Riserva / Ripiego | Attacker switch after a block / the new technique; needs a second, different defense |
| Fase nota / Analisi SOC | Revealed card at start / paying credits to reveal a hidden card |
| Debito | Joker taken for funds with a drawback |

## Cost and points rules

Observed in data.js (descriptive, not verified balance): cost 1-3; points 20-45; most plain cards are 2 credits for 30-40 points; p/c median is 20 (derived arithmetic). Proposals for new cards (label as proposal):

- Stop 1 technique: p/c within the observed band 15-25. A card above it (DLP is 35) needs a reason.
- Stop 2-4 techniques: may sit at the high end of points, never below the p/c band.
- Cost 3 only for broad controls (EDR stops 4).
- Every defense stops at least one technique and every technique has at least one stopper; a fallback pair in one phase must need two different defenses (kb/03 rules 3-4).
- Joker: one trigger, one effect (kb/02 rule 4). Debt joker: net value positive only after the drawback is counted (kb/03 rule 8).
- Plain defense text stays short (common tier); multi-clause text belongs to jokers (kb/03).

## Cyber-flavor mapping

A defense name is a real control; `x` must reflect what it genuinely stops (read `cyber-accuracy`). Abstractions are allowed when stated in `d` ("meno informazioni da raccogliere" for Igiene social vs OSINT: reduces, not prevents).

## Checklist

1. Fields complete and keys unique; icon exists.
2. ATT&CK id real; Italian name and description plain.
3. `x` lists only techniques the real control addresses.
4. Cost/points inside the observed band, or justified in the PR text.
5. Simulation entry added; debrief tables updated.
6. Reachable: appears in the starting collection, a shop `wants`, or a pool.
7. `node tests/check-data.js` passes once it exists (roadmap R-01); `?autotest` COMPLETATO.
8. Numbers changed? Tag "after playtest" and log before/after.

## Examples

- Good: `mailf` Filtro email, c 2, p 40, stops `phish` and `infophish`: two email techniques, real control, in the p/c band (20).
- Needs review: `dlp` DLP, c 1, p 35 for one technique (`exfil`): p/c 35, highest in the set; flagged G16, change only after playtest.
- Joker wording: Stagista ("una carta a caso costa 0 ... un'altra viene scartata") has two effects; reword to one trigger/one effect without changing the code (R-12).
