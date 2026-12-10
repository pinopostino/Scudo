# 11 - Sfida online (online duel)

Status: built on branch `feat/online` (2026-12-10), asked by Giuseppe: "the mechanism is identical to *Sfida a due*, only online", with one title button called **ONLINE**, a choice between **Crea stanza** and **Entra con codice**, and a chat with taunts. The duel rules and numbers are those of `10-duel.md`; nothing here changes them.

## Why

*Sfida a due* needs both players on one device, passed between them with hand-over screens. Online, each student plays on their own phone or computer: the attacker's choices stay on the attacker's screen without anyone having to look away, and two students can play from different rooms (or at home after the lesson).

## Goals, non-goals

- Goals: same match as *Sfida a due* (roles, clocks, bans, clues, rounds, rematch) on two devices; a room code that is easy to read aloud and type on a phone; a free server with no accounts and no personal data; the game itself still runs from `file://` with no library.
- Non-goals: matchmaking with strangers, rankings, spectators, saving a match after a page reload, server-side anti-cheat (see *Trust* below).

## How it works

```
browser A  --WebSocket-->  Cloudflare Worker  -->  Durable Object "Room" (one per code)  <--WebSocket--  browser B
```

- **Server**: `server/` (Cloudflare Worker + one Durable Object per room, SQLite-backed, WebSocket Hibernation API). Published at `https://scudo-online.<subdomain>.workers.dev` on the Workers Free plan. The rules of a room are in `server/src/room.js` (no Cloudflare API, tested by `tests/check-online.js`); `server/src/worker.js` only wires them to sockets, storage and alarms.
- **Client**: `js/game/online.js` + `css/online.css`, English in `js/i18n/en-online.js`. It reuses the screens of `js/game/duel.js` through `G.duel.kit` (builder, banned cards, round result, match result, coin toss, scoreboard), so the two modes cannot drift apart. `duel.js` only gained a few `M.net` branches: the clock tells the other device, the round result can come from the other device (`M.last`), and `runIntro` / `afterDebrief` hand over to the online flow.
- **Player name and emblem**: saved in `scudo-online-v1` (new key, nothing else is stored).

## A match

1. **ONLINE** on the title screen opens the menu: name, emblem (random the first time), *Crea stanza* or *Entra con codice*.
2. *Crea stanza* asks the server for a room and shows its **5-character code** (alphabet without 0/O and 1/I/L), with *Copia il codice* and, when the game is served over https, *Copia il link* (`?room=CODE` opens the menu with the code already typed).
3. The other player types the code. Both see the two seats and press **Sono pronto**; when both are ready the server starts the match and draws who attacks first. Both devices show the same coin toss.
4. **Attacker's device**: the attack builder of `10-duel.md` with its 2-minute clock. After *Conferma l'attacco* the attacker sees a waiting screen while the defender chooses a deck. During the turn the attacker watches the same game table in read-only mode. The table shows revealed attacks, credits and phase results. Pending defenses appear face down in their slots. The room relays only the card count for each pending slot. When the defender advances the turn that resolves a slot, its cards flip using the same animation as an attack reveal. Live snapshots identify their match and round, and each new attacker receives the shared view.
5. **Defender's device**: while the attacker builds, a waiting screen with the attacker's clock. Then the banned cards, the deck choice with the clues (4 minutes) and the normal table with the turn clocks, exactly as in *Sfida a due*.
6. Both devices show the round result, then the next round with roles swapped. After the deciding round: match result, *Rivincita* (the server starts a new match when both ask) or *Menu*.

The clock of the player who is acting is mirrored on the other device (dashed border, opponent's name).

## Emotes, lines and chat

A button on the left edge, with Bit animated inside a pixel frame, opens a panel with the opponent's emblem, name and status and three tabs. It is visible only during an online session and shows an unread badge. On a phone the panel slides up from the bottom.

- **Emote** (`js/game/emotes.js`): 8 animated pixel sprites (24x24, 2-4 frames each, drawn in code like the rest of the game's pixel art). Six are Bit, a small CRT monitor with an antenna; two are a glitching skull and a burning firewall. They are cyber versions of the best-known emote memes of online card games, in our own art:

  | Emote | Meme | Cyber version |
  |---|---|---|
  | HEHEHE | the mocking laugh | Bit shaking with laughter, "HA" jumping from side to side |
  | Nooo! | the crying king | Bit's screen turns into a blue screen `:(` and leaks tears |
  | Grrr! | the angry king | red screen, V brows, clenched teeth, steam |
  | GG! | thumbs up | Bit smiling with a bobbing thumb and a sparkle |
  | Pwned! | the taunt after a big play | pixel skull with a cyan/red glitch and "PWN" |
  | Facile. | "deal with it" | sunglasses with a moving glint |
  | Buffering… | "what are you doing?" | question mark and loading dots |
  | Tutto ok. | "this is fine" | a firewall on fire |

  Sending one makes it **fly on both screens**: yours rises at the bottom, the opponent's drops in at the top with their name. It pops in with an overshooting bounce, bobs while its frames play, throws a ring and 12 pixel sparks, plays its own 8-bit sound and fades out after about 2.7 s. Only `transform` and `opacity` are animated; one `requestAnimationFrame` loop draws the frames of every visible emote and stops when there are none. With reduced motion the emote fades in and out on its first frame. A recharge bar on the button allows one emote every 2.2 s.
- **Frasi**: the 12 ready-made cyber taunts (*Il tuo firewall è di cartone.*, *Ti vedo nei log.*, *GG, bella sfida!*). Emotes and lines travel as ids, so each player reads them in their own language.
- **Chat**: short messages (at most 80 characters, control characters removed by the server), with emotes shown in the log as small sprites. A message that arrives with the panel closed appears for 4 seconds as a bubble with the sender's emblem.
- **Silenzia** hides the opponent's messages and emotes on one's own device.
- Pace: one message every 0.8 s and 20 a minute, enforced by the server; the client does not show a message as sent if it would be refused.
- Nothing is stored: the server relays chat and emotes and forgets them.

The game will be played by students in a course: free text cannot be moderated by the server, so the mute button and the short limit are the safeguards. If the team prefers, free text can be removed and only the taunts kept (one line in `online.js`).

## Disconnections

- The client sends a keep-alive every 15 s (answered by the Durable Object without waking it) and reconnects by itself with growing waits.
- A player who drops mid-match has **2 minutes** to come back; the other sees a banner with the countdown. Moves sent meanwhile are kept by the server and delivered on return.
- Not back in time, or the page closed, or *Menu* during the match: the other player wins **by forfeit**.
- A page reload cannot resume a match (the match lives in the page), so it counts as leaving.
- Rooms expire after 6 hours; an empty or finished room is deleted.

## Trust

The server checks who may send what (only the attacker sends the attack, only the defender sends the deck, the table and the round end; chains of 7, at most 2 reserves and 3 bans), but the match is simulated in the defender's browser, as in *Sfida a due*. A player with the browser's developer tools could read the techniques before they are revealed, and a clue already points to one technique for anyone who reads `js/data.js`. For a classroom game this is the same trust as passing a phone; real anti-cheat would mean running the whole table engine on the server.

## Cost

Workers Free plan: 100,000 requests a day; with the Hibernation API idle rooms cost nothing and incoming WebSocket messages count 1/20 of a request. A match is a few hundred messages, so the free plan covers thousands of matches a day. Past a daily limit Cloudflare refuses requests until the next day (00:00 UTC); it never bills a Free account.

## Tests

- `node tests/check-online.js`: room rules (lobby, start, who may send what, score, end, rematch, chat and emote limits, disconnections, forfeits). Prints `ONLINE ROOM: OK`.
- `index.html?autotest=online`: the ONLINE button opens the menu with both choices (`ONLINE OK`).
- `python tests/online-e2e.py [server] [--phone] [--lang en]`: two browser pages play a whole match against each other through the server (bots with the 1-second autotest clocks; each bot sends a taunt and an emote). Both print `ONLINE MATCH OK`.
