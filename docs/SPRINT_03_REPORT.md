# Sprint 3 report: Scudo 3.0, new content, modes and wow moments

Branch `feat/scudo-3`, based on `ai/graphics-rewards` (PR #8 was merged into `main` before its last four commits, the story and progression screens, were pushed, so this branch carries them too). Design notes: [07 Act II](design/07-act2.md), [08 bosses](design/08-bosses.md). Research: [kb/09 Act II](kb/09-act2-research.md).

## How the work was split

Ten features in three waves, built in parallel git worktrees by separate agents. Each feature lives in its own files and attaches to the game only through `js/hooks.js`:

- `G.bus`: events such as `mission:start`, `phase`, `mission:end`, `campaign:end`, `tech:seen`, `def:placed`, `scout`, `title`, `run:start`;
- `G.hooks`: flow steps such as `beforeShop`, `afterDebrief`, `ending`, `runIntro`, `newCampaign`;
- `G.campaign`: interchangeable campaigns, `act1`, `act2`, `daily`, `tutorial`;
- `G.autoStops`: extra `?autotest=<stop>` checks;
- `G.titleButton`: buttons on the title screen.

The shared files (`core.js`, `attack.js`, `cards.js`, `end.js`, `boot.js`, `prep.js`, `autotest.js`, `index.html`) only received small hooks, each marked with the comment `hook Scudo 3.0`.

## What was added

| Feature | Files | Summary |
|---|---|---|
| F1 Atto II "La Rete di Eclissi" | `js/data.js` (appended), `js/game/act2.js`, `js/pix/act2.js`, `js/story.js`, `js/scenes.js` | Unlocks after the Act I credits. It adds:<br>• 4 missions based on SolarWinds 2020, Kaseya 2021, MOVEit 2023 and the Uber 2022 MFA-fatigue breach;<br>• 6 techniques: T1566.002 QR phishing, T1566.004 voice phishing, T1621, T1078.004, T1072, T1530;<br>• 6 defenses and 5 jokers, all with pixel simulations;<br>• the full story treatment, with a twist that hints at an Act III.<br>The new cards appear only in Act II, so Act I is unchanged. |
| F2 Events between missions | `js/game/events.js` | 50% chance after a mission: 18 security dilemmas with 2-3 choices, visible consequences and a one-line "Perché". |
| F3 Archivio MITRE and achievements | `js/game/codex.js`, `G.prog.addXp` | A collection of every technique and defense, unlocked when seen in play, with a link to attack.mitre.org and a replay of the simulation. 25 achievements with toasts and XP. |
| F4 Operazione del giorno | `js/game/daily.js` | One mission a day, seeded from the date, with a standard deck and no HQ. A share text without spoilers and a 1080×1350 pixel result card. The streak has no penalty for a missed day. |
| F5 Chiptune | `js/audio.js` | Procedural square, triangle and noise channels. 4 tracks, an adaptive percussion layer during the attack, and stingers for block, breach, rank-up and achievement. |
| F6 Bosses | `js/game/bosses.js` | Signature mechanics, each with an intro card:<br>• Eclissi switches off a phase each turn (T1562);<br>• Gru Cenerina flips a revealed card back face down (T1070);<br>• I Sussurri tires out one defense in hand (T1621). |
| F7 Tutorial "Turno di prova" | `js/game/tutorial.js` | Offered on the first new campaign and replayable from the rules window. 8 one-sentence steps guided by Nico, each waiting for the real action. |
| F8 Holographic editions and juice | `js/game/holo.js`, `css/holo.css` | Foil, holo and cert sheens, pointer and gyroscope tilt, a shine sweep on purchase, trauma-based screen shake and particle caps on phones. |
| F9 English | `js/i18n/*`, `tests/check-i18n.js` | A `G.t()` layer whose keys are the Italian text, so Italian is unchanged.<br>• UI and all data texts are translated, including story, events, achievements, Act II, bosses and tutorial: about 2,500 entries.<br>• `?lang=en` or the switch on the title screen.<br>• ATT&CK names use their official English form.<br>`node tests/check-i18n.js` reports missing translations. |
| F10 Installable app | `manifest.webmanifest`, `sw.js`, `icons/`, `js/pwa.js` | Offline play on GitHub Pages:<br>• the page is fetched network-first and the files are revalidated in the background;<br>• the service worker is registered only on https;<br>• an install hint on phones.<br>Run `python tools/make-icons.py --sw` after adding files. |

All new modes and rewards are off in `?playtest`. New data uses new keys: `scudo-codex-v1`, `scudo-daily-v1`, `scudo-atto2-v1`, `scudo-eventi-v1`, `scudo-tutorial-v1`, `scudo-pwa-v1`, `scudo-lang-v1`. The keys `spezza-la-catena-v1` and `scudo-profilo-v1` are unchanged, and old saves load as Act I.

## Checks

- `index.html?autotest` reaches `COMPLETATO` at 1280×800 and at 360×740 with touch, in Italian and with `?lang=en`, with no console errors.
- `?autotest=act2` reaches `COMPLETATO` at both sizes, in both languages.
- `node tests/check-i18n.js` reports `I18N: OK`. A scan of the visible text of the English screens (briefing, attack, debrief, shop, event, archive, tutorial, boss, daily) finds no Italian left.
- In both languages, these stops all pass with no console errors: `event`, `codex`, `daily`, `dailyplay`, `boss&b=eclissi|gru|sussurri`, `tutorial`, `holo`, `sim` (0 problems), `shop`, `reward`, `cont`.
- `node tests/check-data.js` reports `RESULT: OK`, including the new Act II checks.
- `?playtest` shows no Archivio, daily, Act II, tutorial, events or bosses.
- PWA, tested on localhost: the service worker activates, the game loads offline, and a changed file reaches the player on the next online reload.

## Balance (SIMULATED, `node tests/sim.js`, 300 games, greedy bot, campaign completion)

| Configuration | Before sprint 3 | After |
|---|---|---|
| Act I, Standard, threat 0, no HQ | 41.0% | 36.7% (boss mechanics; `--no-bosses` gives 41.0%) |
| Act I M5 Gru Cenerina, in campaign | 39.5% | 37.7% |
| Act I M6 Operazione Eclissi, in campaign | 51.2% | 46.4% |
| Act II campaign (new) | – | 37.0% (per mission: 80.7 / 68.0 / 61.3 / 38.3%) |

The Act I cards, numbers and thresholds are untouched; with the bosses switched off the simulator reproduces the previous output exactly. The Act II thresholds (550 / 550 / 400 / 300) and the boss mechanics are new content, tagged "to tune after playtest".

## Open risks

- **Long tasks on slow phones.** On a 360px phone profile with the CPU throttled 4×, the attack has long tasks of 200-500 ms. They were already there before this sprint and come from the existing attack and startup code. A profiling pass is needed.
- **Thresholds and difficulty.** The Act II goals barely bind in the simulator, where difficulty comes from phase 7 and fallback pairs. The daily missions reuse Act I goals with reseeded pools. Both need a human playtest.
- **The Act I filter override.** `js/game/act2.js` hides the Act II cards during Act I runs by overriding `filter`/`flat` on `G.DEFS`, `G.JOKERS` and `G.TECH`. It is simple but implicit, so new code that lists cards should know about it.
- **Bosses and saves.** Fixed after the sprint: the save now keeps the eclipsed phase, the tired card and the boss log, and `K.boss.restore` paints them back on resume.
- **Untested on real devices.** Audio levels, gyroscope tilt, `mix-blend-mode` sheens and the real Android and iOS install flows need a check on real phones.
- **Translation upkeep.** English entries are keyed by the Italian text, so editing an Italian string drops its translation until `en.js` is updated. `tests/check-i18n.js` catches this. `en.js` is about 270 KB and loads in Italian too. The English text needs a proofread by a native or fluent speaker.
- **A misleading rank-up line.** Fixed after the sprint: "Analista SOC" no longer mentions a seized server, since lost missions give XP too.
