---
name: onboarding-virality
description: Use when changing the first minutes of play (title, intro, rules window, mission 1, briefing), tutorial hints, share/clip features, store or itch.io material, or accessibility.
---

# Onboarding, virality, accessibility (Scudo)

Hard constraints: runs from file://, no libraries, no network calls required to play; stay free and login-free at https://pinopostino.github.io/Scudo/; `?autotest` COMPLETATO desktop and 360x740; save key fixed; UI Italian with `U.tap`/`U.touch` wording; no Claude attribution; no learning-gain claims in any copy (future tense for evaluation).

## Audience order

1. Course/exam: traceable objectives, correct facts, pre/post evaluation hooks.
2. Casual web/itch.io: fast first decision, readable score, clippable moments. Steam only if the course requires it (decision rule, verify).

## First 10 minutes (kb/05 rules; numbers are targets to test, not facts)

| Time | Goal | Scudo today / target |
|---|---|---|
| 0-60 s | First card play | Cutscene + rules window + briefing precede play (anti-pattern, kb/05). Target: first play under 60 s on a phone, skip always available (R-08) |
| 1-5 min | Mission 1 understood by doing | M1 has intel 3, no reserves, no hidden phases, hints; keep one new verb at a time (kb/01 rule 6) |
| by 10 min | First win | Playtest target: first win within 10 minutes for non-technical testers (kb/05 rule 2, to be measured) |
| after M1 | One call to action | A single CTA after mission 1 (course page / itch.io), never before play |

Briefing screen target: under 60 visible words, profile on demand (kb/05 rule 3). Teach by doing, low text; hints are rumours (see `narrative-campaign`). Show score math: Copertura x Molt must stay visible (kb/02, kb/05).

## Clip moments and sharing

- Candidate moments: threshold crossed with a rolling Copertura x Molt; blocking the fallback with Purple team (+3 Molt); the last-phase block on election night.
- "Condividi risultato": one tap copies mission, score, phase reached (kb/05 rule 5); handle missing clipboard API on file://.
- Free and no-install is the distribution strategy (kb/05 rule 6). Streamer-first outreach with a link; short run clips.
- Store/capsule: title and one verb legible at about 120x45 px (design judgment); itch.io first (no $100 Steam Direct fee, recoupable above $1,000 revenue per KB; verify at Steamworks).

## Accessibility checklist

1. `prefers-reduced-motion` honoured, including JS fx (see `game-feel-html`).
2. Tap targets at least 44 px at 360x740 (design judgment).
3. Colour never the only cue: Copertura, threshold, block/fail also use icon, shape or text; test with a colourblind simulation (design judgment).
4. Text contrast adequate on pixel-art backgrounds; font sizes legible on phone.
5. Sound is not required to play; mute available.
6. Keyboard/touch parity where practical; `U.tap` vs `U.touch` wording ("tocca" vs "clicca").
7. Language: Italian UI; any English text only in docs.
8. Optional "story vs standard" difficulty is proposed, "after playtest" (kb/05 rule 10).

## Evaluation hooks (future tense)

Pre/post self-assessment with the same items (one per LO), per-mission time and hint use in the `?playtest` export (kb/01 rules 1-2, 8); results are self-reported and labelled so until a control group exists (kb/01 rule 10). The 6-question quiz must never gate the ending.

## Checklist

1. Time to first play unchanged or lower.
2. No new text wall before play.
3. Skip/later for story and rules.
4. Mobile 360x740 screenshot checked.
5. Autotest passes on both viewports.

## Examples

- Cutting the briefing: keep "Valdoria, acquedotto: i Nottola cercano un servizio esposto" (one line) and move the technique table behind a "Profilo" tap.
- Share text (proposal): "Scudo, missione 3 Altamare: Difesa 520 su 450, catena spezzata alla fase 4." Facts only, no learning claims.
- Capsule: Scudo name plus a broken-chain icon; check at 120x45 px.
