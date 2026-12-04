---
topic: game feel and HTML animation
status: done
sources: [https://aerotwist.com/blog/flip-your-animations/, https://web.dev/articles/animations-guide, https://web.dev/articles/optimize-long-tasks, https://web.dev/articles/prefers-reduced-motion, https://developer.mozilla.org/docs/Web/API/Web_animations_API, https://gdcvault.com/play/1016487/Juice-It-or-Lose, https://blakecrosley.com/guides/design/balatro, https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count]
---

## Key findings

- Juice talk "Juice It or Lose It" (Jonasson and Purho) is the canonical reference for adding feedback polish to a simple game; the GDC Vault listing confirms the session, but I did not read its transcript, so specific tweaks are not verified here. [evidence: https://gdcvault.com/play/1016487/Juice-It-or-Lose]
- FLIP = First, Last, Invert, Play: measure start and end state up front, invert with transform/opacity, then transition to identity. Its point is that the visible animation uses cheap transform and opacity changes. [evidence: https://aerotwist.com/blog/flip-your-animations/]
- FLIP caveats: keep the measuring work inside the roughly 100 ms post-interaction window, avoid overlapping precalculations, and note that scaling can distort content. [evidence: https://aerotwist.com/blog/flip-your-animations/]
- Stick to `opacity` and `transform`; avoid any property that triggers layout or paint unless necessary; move elements with `translate`, not `top`/`left`. [evidence: https://web.dev/articles/animations-guide]
- `will-change` should be used sparingly, only when a problem is observed; for occasional changes, add it from JS shortly before and remove it after. `transform: translateZ(0)` is the fallback where unsupported. [evidence: https://web.dev/articles/animations-guide]
- Animations on the compositor keep running when the main thread is busy; layer count has a memory cost, so manage it. [evidence: https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count]
- Any task over 50 ms is a long task; break work up and yield to the main thread (e.g. `scheduler.yield()`). [evidence: https://web.dev/articles/optimize-long-tasks]
- `prefers-reduced-motion` does not mean remove all motion: swap for calmer alternatives (e.g. dissolve), wrap decorative motion in `no-preference`, and handle JS animations with a `matchMedia` change listener. [evidence: https://web.dev/articles/prefers-reduced-motion]
- Web Animations API `Animation` has a `finish` event (fires on natural completion or `finish()`), the usual hook for cleanup; MDN advises pause/disable options plus the reduced-motion query. [evidence: https://developer.mozilla.org/docs/Web/API/Web_animations_API]
- Balatro (author's reading, not official docs): score-driven screen shake, cards with hover/tilt and about ±3° random rotation, chip counts rolling like slot digits, Jokers bouncing in sequence over about 300 ms, and rising pitch per scored card. Treat as qualitative; the author's CSS timings are illustrative. [evidence: https://blakecrosley.com/guides/design/balatro]
- No primary source found for hit-stop durations, easing cubic-bezier tokens, or sound pitch-variation ranges. Do not adopt numbers from secondary sites; tune by playtest.

## Patterns worth stealing

| Pattern | Seen in | Why it works | How it maps to Scudo |
|---|---|---|---|
| FLIP for hand reflow and card-to-column moves | Layout animation (Lewis) | Measure once, animate with transform only | Read card rects once after a play, then animate via transform; no layout reads during tween |
| Score-scaled screen shake | Balatro (per author) | Shake magnitude pre-announces score size | Map shake intensity to Copertura x Molt tier, capped |
| Sequential bounce per activated item | Balatro (per author, ~300 ms) | Order makes cause-and-effect readable | Phase columns pulse left to right when they score |
| Slot-style rolling counter | Balatro (per author) | Counting makes the total feel earned | Roll Copertura and Molt digits before the final product |
| Small random rotation per card | Balatro (per author, ±3°) | Breaks uniformity, reads as physical | Tiny per-card rotation in the hand, seeded so it does not jitter |
| Compositor-only motion | web.dev guide | Keeps animation smooth when JS is busy | Restrict all card and particle motion to transform/opacity |
| Reduced-motion substitution | web.dev, MDN | Keeps feedback without vestibular triggers | Under reduce, replace shake and bounce with opacity or color flash |

## Anti-patterns / pitfalls

- Animating `top`, `left`, `width`, `height`, or box-shadow on many elements per frame (triggers layout/paint). [evidence: https://web.dev/articles/animations-guide]
- Putting `will-change` on every card or particle (layer overhead). [evidence: https://web.dev/articles/animations-guide]
- Running a multi-hundred-millisecond scoring function in one task, freezing the animation. [evidence: https://web.dev/articles/optimize-long-tasks]
- Using `display:none` or removing reduced-motion users' feedback entirely, rather than substituting. [evidence: https://web.dev/articles/prefers-reduced-motion]
- JS-driven tweens that ignore a runtime change of the reduced-motion preference. [evidence: https://web.dev/articles/prefers-reduced-motion]
- Stacking shake and flash on every card event, which desensitises the player (design judgement, not sourced).

## Actionable rules for Scudo

1. Animate only `transform` and `opacity` for card, particle, and counter motion; verify in DevTools Performance that animation frames show no Layout or Paint events.
2. Before any card-play animation, read all card rects in one batch, then write transforms in a second batch; no DOM reads between writes.
3. Apply `will-change: transform` to a card only from the play action until its `finish` event; then remove it. Check that at most a handful of layers exist at once in DevTools Layers.
4. Keep each main-thread task triggered by a play under 50 ms; split scoring work across frames with yielding if the Performance panel shows a long task.
5. Use `requestAnimationFrame` for per-frame JS motion (particles, counters), and drive it with time deltas, not frame counts.
6. Map shake amplitude to score tier with a hard cap; test that the cap holds at the maximum possible score.
7. Wrap decorative motion (wobble, hover tilt, background drift) in `@media (prefers-reduced-motion: no-preference)`.
8. For reduced-motion users, replace shake and bounce with opacity or color feedback; test with the OS "reduce motion" setting on.
9. Subscribe to `matchMedia('(prefers-reduced-motion: reduce)')` changes and cancel running JS animations when it flips to reduce.
10. Confirm 60fps on a mid-range Android phone via Chrome remote DevTools: target no frames over 16.7 ms during a full scoring sequence.
11. Set all easing curves and durations as CSS custom properties in one token block; tune by playtest. Do not copy values from secondary sites.
12. Verify the hand sticky bar on phone uses touch-action and transform-only drag; no scroll-jank during a drag.
