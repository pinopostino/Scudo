---
name: cyber-accuracy
description: Use before writing or changing any security fact in Scudo: ATT&CK ids, which control stops which technique, Kill Chain phases, real-incident debriefs, joker lessons, simulations or quiz questions.
---

# Cyber accuracy (Scudo)

Hard constraints: content stays in js/data.js as JS objects (no runtime JSON, no deps); UI text Italian, docs English; save key fixed; `?autotest` COMPLETATO desktop and 360x740; no Claude attribution; docs never claim learning gains. A wrong security fact is a P0 bug: when unsure, check attack.mitre.org or the incident's primary report, and say "verify" in the PR instead of guessing.

## Concept glossary

| Concept | Definition used in Scudo |
|---|---|
| Cyber Kill Chain (Lockheed Martin, Hutchins et al. 2011) | 7 ordered phases: Ricognizione (Reconnaissance), Armamento (Weaponization), Consegna (Delivery), Exploit (Exploitation), Installazione (Installation), Comando C2 (Command and Control), Obiettivo (Actions on Objectives) |
| MITRE ATT&CK | Knowledge base of real adversary techniques; ids `T1xxx` or `T1xxx.yyy` (sub-technique). Game uses 22 |
| Security control | Technical, procedural or human measure that stops or reduces techniques (20 in the game) |
| Defense in depth | Independent controls on the same phase (two defenses per phase, fallback needs a different one) |
| Early disruption | Block in phases 1-3 worth more (+2 Molt vs +1; design/01) |
| Threat intelligence / SOC visibility | Knowing adversary habits / paying credits to see hidden attack cards |
| Adaptive adversary | Reserves: after a block the attacker switches technique |

## Techniques in the game (id, phase)

Reconnaissance: T1595 scan, T1589 osint, T1598 infophish. Weaponization: T1587.001 maldev, T1583.001 domain, T1588.002 tool. Delivery: T1566.001 phish, T1091 usb, T1133 remote, T1195.002 supply. Exploitation: T1190 pubexp, T1204.002 macro, T1078 valid. Installation: T1547 autorun, T1136 acct, T1543.003 service. C2: T1071.001 c2web, T1071.004 c2dns, T1219 rat. Objective: T1486 ransom, T1041 exfil, T1485 wipe.

## Which control stops what (current `x` in G.DEFS)

| Control | Stops | Realism note |
|---|---|---|
| Hardening perimetro | scan, remote | Scanning cannot be prevented; hardening shrinks what it finds (game abstraction) |
| Igiene social | osint | Reduces, does not prevent |
| Threat intelligence | tool | Recognise known tooling (detection/prevention via IOCs) |
| Filtro email | phish, infophish | Real |
| Blocco porte USB | usb | Real |
| Formazione | phish, infophish, usb | Reduces user error; never 100% |
| Patch management | pubexp | For known vulnerabilities only |
| Macro disattivate | macro | Real |
| EDR | maldev, autorun, service, ransom | Behavioural detection, imperfect |
| Audit account | acct | Detects rogue accounts |
| Proxy con ispezione | c2web, exfil | Needs TLS inspection |
| Monitoraggio DNS | c2dns | Detection by anomaly |
| Backup offline | ransom, wipe | Recovery, not prevention |
| DLP | exfil | Real |
| MFA | remote, valid | Real; stolen passwords alone not enough |
| Sorveglianza domini | domain | Detects lookalike registrations |
| Verifica fornitori | supply | Reduces, does not eliminate |
| Privilegi minimi | service, acct | Real |
| Lista applicazioni | rat, macro, usb | Allowlisting; the macro link is a simplification |
| Segmentazione di rete | wipe, ransom | Limits spread |

Rule: a control may be added to `x` only if you can state the real mechanism in one sentence. Prefer "reduces/limits" wording in `d` when the game treats a mitigation as a block.

## Incident facts as currently in the game (js/data.js `real`)

| M | Incident | Facts shown |
|---|---|---|
| 1 | Equifax 2017 | Known Apache Struts flaw on a web portal unpatched about two months after the fix; data of about 147 million people |
| 2 | Irish health service (HSE) 2021 | Employee opened a malicious Excel file from email; about eight weeks later Conti ransomware halted systems |
| 3 | Colonial Pipeline 2021 | Unused VPN account, password from a leak, no MFA; ransomware on IT systems; precautionary pipeline shutdown for days |
| 4 | Target 2013 | Credentials of an HVAC supplier led to the store network; about 40 million payment cards |
| 5 | Ukrainian grid 2015 | Phishing brought BlackEnergy; months later breakers opened remotely; about 225,000 customers without power for hours |
| 6 | NotPetya 2017 | M.E.Doc update as vehicle; spread via stolen Windows credentials and SMB flaws like EternalBlue; looked like ransomware, data unrecoverable; damage estimated around 10 billion USD |

Keep wording hedged as in the data ("circa", "stimati"). Do not add attribution to a named state in game text; the fictional Gru Cenerina is invented.

## Fact-check checklist

1. ATT&CK id exists, is the right technique/sub-technique and its name matches the Italian label in meaning.
2. The technique sits in the right Kill Chain phase for the game's mapping (ATT&CK tactics differ from Kill Chain phases; the game's mapping is a simplification, say so if it matters).
3. Every `x` entry passes the one-sentence mechanism test.
4. Joker `l` states a real practice correctly (honeypot = decoy; bug bounty = paid external reporting; purple team = red and blue collaboration; Zero Trust = verify every access; cyber insurance = covers costs, does not stop incidents).
5. Incident numbers hedged and consistent with the table; no invented details.
6. Simulation steps (js/sims.js) show a realistic sequence.
7. Quiz answers have exactly one correct option.
8. Docs and data agree (docs/design/03 currently differs on goals; roadmap R-03).

## Examples

- Good: MFA stops `valid` (T1078): "una password rubata, da sola, non basta" matches real MFA; Colonial Pipeline `real.l` reinforces it.
- Careful: Hardening perimetro stops `scan`: real scanning still happens; keep the `d` text "da fuori si vede e si raggiunge poco".
- Reject: adding Formazione to `valid`: training does not stop credential reuse; the right control is MFA.
