# Scudo online server

The rooms of the online duel (*Sfida online*, `js/game/online.js`, design in `docs/design/11-online.md`): one Cloudflare Worker and one Durable Object per room. The game itself has no dependencies; this folder is the only part of the project that uses npm, and only to publish the server.

| File | What it does |
|---|---|
| `src/room.js` | Rules of a room: seats, lobby, who may send what, score, rematch, chat limits, disconnections, forfeits. No Cloudflare API, tested by `node tests/check-online.js` |
| `src/worker.js` | `POST /api/room` creates a room and returns `{ code, host }`; `GET /api/room/CODE` (WebSocket) enters it. Wires `room.js` to sockets, storage and alarms |
| `wrangler.toml` | Worker name, Durable Object binding, SQLite migration (required on the Free plan) |

## Run it locally

```
cd server
npm install
npm run dev            # http://127.0.0.1:8787
```

Then open `index.html?server=http://127.0.0.1:8787`, or run `python tests/online-e2e.py http://127.0.0.1:8787` from the project folder.

## Publish it

1. A free Cloudflare account, with a `workers.dev` subdomain (dashboard: Compute, Workers & Pages).
2. `npx wrangler login` once on the computer that publishes.
3. `npm run deploy` in this folder. If Wrangler cannot find the account by itself, set `CLOUDFLARE_ACCOUNT_ID` first (dashboard: Account home, Account ID).
4. If the address changes, update `SERVER` at the top of `js/game/online.js`.

The Free plan is enough (see `docs/design/11-online.md`, *Cost*). Nothing about the players is stored except their nickname and emblem, for the life of the room (at most 6 hours).
