---
name: game-feel-html
description: Use when adding or changing animations, particles, screen shake, counters, sounds, transitions or any motion/CSS in Scudo, including reduced-motion and phone performance.
---

# Game feel in plain HTML/CSS/JS (Scudo)

Hard constraints: vanilla JS/CSS, no GSAP or any library, no ES modules, no build; runs from file://; script order in index.html matters; css/mobile.css loads last; `?autotest` must end COMPLETATO on desktop and 360x740 (animations must not block it); save key fixed; UI text Italian, use `U.tap`/`U.touch` for touch wording; no Claude attribution.

## Where motion lives now

CSS keyframes/transitions: base.css, carte.css, finale.css (reduced motion is handled in finale.css). JS: ui.js, cards.js, core.js, fx.js (particles), bg.js, cutscene.js, audio.js (synthesised Web Audio).

## Rules (kb/06 rule numbers)

1. Animate only `transform` and `opacity` (rule 1). Move with `translate`, never `top/left/width/height`; no box-shadow animation on many elements.
2. Batch: read all rects first, then write transforms (FLIP) (rule 2). No DOM reads between writes.
3. `will-change: transform` only from the play action until `finish`, then remove (rule 3). Never on every card/particle.
4. Keep any task triggered by a play under 50 ms; split scoring work across frames (rule 4).
5. Per-frame JS (particles, counters) uses `requestAnimationFrame` with time deltas (rule 5).
6. Shake amplitude maps to score tier with a hard cap, tested at the maximum possible score (rule 6).
7. Decorative motion (wobble, hover tilt, background drift) inside `@media (prefers-reduced-motion: no-preference)` (rule 7).
8. Reduced motion substitutes, it does not delete: shake/bounce -> opacity or colour flash (rule 8). Subscribe to `matchMedia('(prefers-reduced-motion: reduce)')` changes and cancel running JS animations (rule 9).
9. One token block of custom properties for durations and easings (rule 11, roadmap R-09). Values below are PROPOSALS to tune by playtest; the KB found no primary source for hit-stop, easing or pitch numbers.

## Proposed tokens (proposal, not verified)

```css
:root{
  --dur-tap: 90ms;      /* press feedback */
  --dur-card: 220ms;    /* card move/flip */
  --dur-count: 600ms;   /* Copertura/Molt roll */
  --dur-pulse: 300ms;   /* phase column pulse, left to right */
  --ease-out: cubic-bezier(.2,.8,.2,1);
  --ease-in-out: cubic-bezier(.4,0,.2,1);
  --shake-max: 6px;     /* hard cap */
}
@media (prefers-reduced-motion: reduce){:root{--dur-card:0ms;--dur-pulse:0ms;--shake-max:0px}}
```

## Patterns to use (kb/06; Balatro items are the author's reading, qualitative)

- Slot-style rolling counter for Copertura and Molt, then the product (roadmap R-05).
- Sequential pulse over the seven phase columns when they score, left to right.
- Seeded per-card rotation of about +/-3 degrees in the hand, so it does not jitter.
- Score-tier shake and particle burst for threshold crossed; one bigger moment per mission, not per card (desensitisation, design judgment).
- Sound: one rising pitch per block via the existing audio.js; keep the mute control.

## Mobile

- 360x740 viewport must stay playable; tap targets at least 44 px (design judgment).
- Hand bar uses `touch-action` and transform-only drag; no scroll jank (kb/06 rule 12).
- Target: no frame over 16.7 ms in a full scoring sequence on a mid-range Android (measure with Chrome remote DevTools, rule 10).
- Particle count lower on `U.touch`.

## Checklist

1. Only transform/opacity; DevTools trace shows no Layout/Paint in the animation.
2. will-change added and removed.
3. Reduced motion tested with OS setting, also toggled while running.
4. Cap holds at the maximum score.
5. Phone: 360x740 screenshot and `?autotest` COMPLETATO on both viewports.
6. No new dependency; load order unchanged or documented.

## Examples

- Card played in the Preparation turn: read the hand and column rects once, write one `translate` per card, remove `will-change` on `animationend`/`finish`.
- Block in phase 5 (Installazione, `autorun` stopped by `edr`): +1 Molt per design/01 (verify in code); roll Molt digits, pulse column 5, shake at tier 1 only.
- Reduced motion: the threshold-crossed burst becomes a 400 ms colour flash on the score panel.
