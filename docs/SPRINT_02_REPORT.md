# Sprint 2 report: graphics, story and progression

Branch `ai/graphics-rewards`, PR #8. Design: [05 progression and rewards](design/05-progression-rewards.md), [06 story extension](design/06-story-extension.md). Research: [kb/08 rewards and retention](kb/08-rewards-retention.md).

## What changed

| Area | Change |
|---|---|
| Font | The display font is now Tiny5. Pixelify Sans drew the capital C almost like an O. |
| Attack screen | Jokers are shown as cards in the header and react when they trigger. Each phase plays an impact animation (lunge, sparks, hit-stop, crack) before its stamp. The control bar is tighter. |
| Shop | Grid layout, buy animations, and a pixel map of Calvera showing defended and lost cities and the eclipsing moon. |
| Simulations | All 42 card simulations (22 attacks, 20 defenses) are animated pixel scenes with one caption per beat, in `js/pixscenes.js` and `js/pix/*.js`. |
| Progression engine | A separate profile `scudo-profilo-v1` stores:<br>• XP and 8 ranks;<br>• Reputazione and 8 headquarters upgrades, 3 levels each;<br>• 4 starting decks and 8 threat levels;<br>• cosmetics.<br>Effects are fixed at campaign start, and `?playtest` keeps the game neutral. |
| Progression screens | • Seized-server reveal (decryption, stars with reasons, XP, Reputazione, item, rank-up).<br>• Rank badges.<br>• Headquarters cross-section with rooms that build and come alive.<br>• Profile.<br>• Deck and threat choice.<br>• 9 card backs and 10 table themes. |
| Story | • Cast with pixel portraits: Alba, Nico, Lince, Eclissi.<br>• Phone call at each mission start.<br>• Operations room with the evidence board.<br>• Gazzetta di Calvera headline after each mission.<br>• Encrypted channel after missions 2, 4 and 5.<br>• SCUDO-OS boot on first launch.<br>• Win and loss finales.<br>• Credits with the authors and the course, and a post-credits message.<br>• Easter egg: the Konami code, or five taps on the moon, unlocks the theme Fosfori verdi. |

## Checks

- `index.html?autotest` reaches `COMPLETATO` in four configurations, with no errors:
  - 1280×800;
  - 360×740 with touch;
  - Zero Trust deck at threat level 8 with a full headquarters;
  - `?playtest` loads with no progression.
- `node tests/check-data.js` reports OK, including the new progression checks.
- Old campaign saves still load. The save key `spezza-la-catena-v1` is unchanged.

## Balance (SIMULATED with `node tests/sim.js --matrix --n 400`, greedy bot, campaign completion)

| Configuration | Completion |
|---|---|
| Standard, threat 0, no headquarters | 41% |
| Standard, threat 0, full headquarters | 60% |
| Standard, threat 8, no headquarters | 3% |
| Standard, threat 8, full headquarters | 51% |
| Zero Trust / Purple team / Budget ridotto, threat 0, no headquarters | 50% / 31% / 25% |

Tuning in this sprint:
- the top Budget level gives +1 credit every turn;
- the top Hardening level upgrades 3 defenses by +20;
- threat level 8 also raises thresholds by 15%.

The bots ignore the information upgrades: extra SOC analyses, revealed briefing phases and visible fallbacks. Human players will gain more from the headquarters than these numbers show.

Still to tune with players:
- Budget ridotto and Purple team are weaker than Standard.
- Threat levels 6 and 7 are not strictly harder than level 5 for the bot.

## Next

1. Run the playtest on the frozen build, with `?playtest`.
2. Tune decks, threat levels and headquarters costs with playtest data plus `--matrix`.
3. English localisation, for reach outside Italy.
4. Proofread the story text and the simulation captions with the whole team.
