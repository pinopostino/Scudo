/* Scudo online: Cloudflare Worker. POST /api/room creates a room and returns { code, host }; GET /api/room/CODE (WebSocket)
   enters it. Each room is one Durable Object with the WebSocket Hibernation API: between two moves it sleeps and costs nothing.
   The rules of the room are in room.js. */
import { DurableObject } from 'cloudflare:workers';
import * as R from './room.js';

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };
const json = (o, status) => new Response(JSON.stringify(o), { status: status || 200, headers: Object.assign({ 'Content-Type': 'application/json' }, CORS) });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    if (url.pathname === '/api/room' && req.method === 'POST') {
      for (let i = 0; i < 6; i++) {
        const code = R.newCode(Math.random);
        const r = await env.ROOM.get(env.ROOM.idFromName(code)).fetch('https://room/init', { method: 'POST', body: code });
        if (r.status === 200) return json({ code, host: (await r.json()).host });
      }
      return json({ error: 'busy' }, 503);
    }
    const m = /^\/api\/room\/([A-Z0-9]{5})$/.exec(url.pathname);
    if (m) {
      if (req.headers.get('Upgrade') !== 'websocket') return json({ error: 'websocket' }, 426);
      return env.ROOM.get(env.ROOM.idFromName(m[1])).fetch(req);
    }
    if (url.pathname === '/') return new Response('Scudo online: ok', { headers: Object.assign({ 'Content-Type': 'text/plain' }, CORS) });
    return json({ error: 'notfound' }, 404);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.s = null;
    ctx.blockConcurrencyWhile(async () => { this.s = (await ctx.storage.get('s')) || null; });
    // The clients' keep-alive is answered without waking the room.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/init') {
      if (this.s) return new Response('taken', { status: 409 });
      this.s = R.newRoom(await req.text(), Date.now(), Math.random);
      await this.save();
      return Response.json({ host: this.s.host });
    }
    const pair = new WebSocketPair(), [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ seat: null });
    return new Response(null, { status: 101, webSocket: client });
  }

  sockets(seat) {
    return this.ctx.getWebSockets().filter(w => { const a = w.deserializeAttachment(); return a && a.seat === seat && w.readyState === 1; });
  }
  // Sends each message to its seat; a seat with no open socket keeps the important ones for when it comes back.
  deliver(list) {
    let queued = false;
    for (const { to, m } of list || []) {
      for (const k of to === 'all' ? [0, 1] : [to]) {
        if (!this.s || !this.s.seats[k]) continue;
        const ws = this.sockets(k);
        if (ws.length) ws.forEach(w => { try { w.send(JSON.stringify(m)); } catch (e) { /* closing */ } });
        else if (R.queueable(m)) { R.enqueue(this.s, k, m); queued = true; }
      }
    }
    return queued;
  }
  async save() {
    await this.ctx.storage.put('s', this.s);
    const a = R.nextAlarm(this.s);
    if (a && isFinite(a)) await this.ctx.storage.setAlarm(a);
  }
  async destroy() {
    this.ctx.getWebSockets().forEach(w => { w.serializeAttachment({ seat: null }); try { w.close(4010, 'closed'); } catch (e) { /* already closed */ } });
    this.s = null;
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }
  async apply(res) {
    const queued = this.deliver(res.out);
    if (res.destroy) return this.destroy();
    if (res.save || queued) await this.save();
  }

  async webSocketMessage(ws, raw) {
    if (typeof raw !== 'string' || raw.length > R.LIMITS.maxMsg) return;
    let msg;
    try { msg = JSON.parse(raw); } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;
    if (!this.s) { ws.send(JSON.stringify({ t: 'error', code: 'nostanza' })); ws.close(4004, 'nostanza'); return; }
    const a = ws.deserializeAttachment() || { seat: null };
    if (msg.t === 'hello') {
      const res = R.onHello(this.s, msg, Date.now(), Math.random);
      if (res.error) { ws.send(JSON.stringify({ t: 'error', code: res.error })); ws.close(4000, res.error); return; }
      // An older socket of the same player (a reload, a network switch) is replaced without counting as a disconnection.
      this.sockets(res.seat).forEach(w => { if (w !== ws) { w.serializeAttachment({ seat: null }); try { w.close(4001, 'replaced'); } catch (e) { /* gone */ } } });
      ws.serializeAttachment({ seat: res.seat });
      return this.apply(res);
    }
    if (a.seat === null) return;
    const res = R.onMessage(this.s, a.seat, msg, Date.now(), Math.random);
    if (msg.t === 'leave') { ws.serializeAttachment({ seat: null }); try { ws.close(1000, 'bye'); } catch (e) { /* gone */ } }
    return this.apply(res);
  }
  async webSocketClose(ws) { return this.gone(ws); }
  async webSocketError(ws) { return this.gone(ws); }
  async gone(ws) {
    const a = ws.deserializeAttachment();
    try { ws.close(1000, 'bye'); } catch (e) { /* already closed */ }
    if (!a || a.seat === null || !this.s) return;
    if (this.sockets(a.seat).some(w => w !== ws)) return;
    return this.apply(R.onClose(this.s, a.seat, Date.now()));
  }
  async alarm() {
    if (!this.s) return;
    return this.apply(R.onAlarm(this.s, Date.now()));
  }
}
