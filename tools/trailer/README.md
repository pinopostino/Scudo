# Scudo trailer (30 s, 16:9)

A 30-second trailer built from the game's own code: the pixel scenes (`G.scenes`), the character portraits (`G.story.portrait`, `G.eclFace.draw`), a card simulation (`G.pix.draw`) and the real cards (`G.ui.blueEl`, `redEl`, `paintRed`). Nothing in the game changes: the trailer is a layer injected over a running game page.

| File | What it does |
|---|---|
| `trailer.js` | The timeline. `TRAILER.render(t)` draws the frame at second `t` (a pure function of time, so every frame can be redone identically); `TRAILER.music()` renders the chiptune soundtrack (120 BPM, cuts on the beat) to a WAV with an `OfflineAudioContext`. |
| `trailer.css` | Styles of the layer (1920x1080). Class names that already exist in the game CSS carry an `x` prefix (`xboard`, `xscore`, `xhand`...). |
| `render.py` | Serves the repo on localhost, opens `index.html?autotest=play` in headless Chromium (Playwright), injects the two files, captures 60 frames per second, renders the music and joins everything with ffmpeg. |

## Render

From the repo root (needs Python with Playwright and ffmpeg; `--ffmpeg` points to the binary if it is not on the PATH):

```
python tools/trailer/render.py                    # tools/trailer/out/scudo-trailer.mp4
python tools/trailer/render.py --stills 6.5,19.7  # PNG stills only, for a quick check
```

The output folder `tools/trailer/out/` is ignored by git.

## Timeline

| Time | Shot |
|---|---|
| 0-3 s | Calvera at night, the eclipse covers the moon: "CALVERA DORME." |
| 3-5 s | Glitch, the fake ransomware window of Operazione Eclissi |
| 5-8 s | Villain card: OPERAZIONE ECLISSI, "Vuole Calvera. Tutta." |
| 8-10 s | Versus: Alba, Nico, Lince (SQUADRA SCUDO) against Eclissi |
| 10-17 s | The table: defenses slam onto six phases ("7 FASI. 1 MANO. 0 BRECCE."), the Copertura x Molt score, the mail filter simulation |
| 17-22 s | Last phase in slow motion: Backup offline against Ransomware, "CATENA SPEZZATA!" |
| 22-26 s | Modes: Campagna, Sfida a due, Online, and the secret Eclissi |
| 26-30 s | Logo, tagline, "GIOCA GRATIS NEL BROWSER", link; the villain pops up and switches off like an old TV |
