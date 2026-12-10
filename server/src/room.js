/* Scudo online: the rules of a room, with no Cloudflare API (worker.js runs them in a Durable Object, tests/check-online.js in node).
   A room holds two seats (0 = who created it, 1 = who joined with the code), the lobby, the match score and whose turn it is.
   The game itself runs in the two browsers, as in the same-device duel (js/game/duel.js): the server checks who may send what,
   relays the moves, keeps what a disconnected player missed, and ends the match if a player does not come back in time.
   Every function takes the room state s and returns { out: [{ to: 0 | 1 | 'all', m }], save, destroy }. */

export const LIMITS = {
  name: 16, chat: 80, chatGap: 800, chatPerMin: 20,
  grace: 120000,            // a player who drops mid-match has 2 minutes to come back, then the match goes to the other
  ttl: 6 * 3600000,         // a room lives at most 6 hours
  outbox: 200, rounds: 5, win: 3, maxMsg: 8192,
};
export const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   // no 0/O, 1/I/L: codes are read aloud and typed on phones
const KEY = /^[a-z0-9]{1,24}$/;
const PID = /^[A-Za-z0-9_-]{8,40}$/;

export function newCode(rand) { let c = ''; for (let i = 0; i < 5; i++) c += ALPHABET[Math.floor(rand() * ALPHABET.length) % ALPHABET.length]; return c; }
const token = rand => { let t = ''; for (let i = 0; i < 24; i++) t += ALPHABET[Math.floor(rand() * ALPHABET.length) % ALPHABET.length]; return t; };

export function newRoom(code, now, rand) {
  return { v: 1, code, host: token(rand), created: now, seats: [null, null], phase: 'lobby', stage: null, first: 0, round: 1, wins: [0, 0], match: 0, rematch: [false, false], outbox: [[], []], forfeitAt: null };
}

export const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
export const atk = s => (s.first + s.round - 1) % 2;
export const def = s => 1 - atk(s);
const pub = s => s.seats.map(x => x && { name: x.name, emb: x.emb, ready: !!x.ready, online: !!x.online, left: !!x.left });
const lobby = s => ({ to: 'all', m: { t: 'lobby', players: pub(s), phase: s.phase } });
export function snapshot(s, seat) {
  return { t: 'welcome', seat, code: s.code, phase: s.phase, stage: s.stage, players: pub(s), first: s.first, round: s.round, wins: s.wins.slice(), match: s.match };
}
// What a player who is offline will receive when they come back. Live things (clock, table, chat, presence) are not kept.
export const queueable = m => !['chat', 'taunt', 'emote', 'peer', 'slow', 'lobby'].includes(m.t) && !(m.t === 'game' && (m.k === 'table' || m.k === 'clock'));
export function enqueue(s, seat, m) { const q = s.outbox[seat]; q.push(m); if (q.length > LIMITS.outbox) q.shift(); }

function start(s, rand) {
  s.phase = 'play'; s.stage = 'build'; s.round = 1; s.wins = [0, 0]; s.rematch = [false, false]; s.match++; s.forfeitAt = null;
  s.first = rand() < 0.5 ? 0 : 1;
  s.seats.forEach(x => { if (x) x.ready = false; });
  return { to: 'all', m: { t: 'start', first: s.first, players: pub(s), match: s.match } };
}

/* ---------- a socket says who it is ---------- */
export function onHello(s, msg, now, rand) {
  if (!s) return { error: 'nostanza' };
  const pid = String(msg.pid || '');
  if (!PID.test(pid)) return { error: 'dati' };
  let seat = s.seats.findIndex(x => x && x.pid === pid);
  const out = [];
  if (seat >= 0) {
    const x = s.seats[seat];
    if (x.left) return { error: 'uscito' };
    x.online = true;
    if (s.forfeitAt && s.seats.every(y => !y || y.online)) s.forfeitAt = null;
    out.push({ to: seat, m: snapshot(s, seat) });
    s.outbox[seat].splice(0).forEach(m => out.push({ to: seat, m }));
    out.push({ to: 1 - seat, m: { t: 'peer', seat, online: true } });
    out.push(lobby(s));
    return { seat, out, save: true };
  }
  if (s.phase !== 'lobby') return { error: 'piena' };
  if (msg.host && msg.host === s.host && !s.seats[0]) seat = 0;
  else if (!s.seats[1]) seat = 1;
  else return { error: 'piena' };
  s.seats[seat] = { pid, name: clean(msg.name, LIMITS.name) || (seat ? 'Giocatore 2' : 'Giocatore 1'), emb: KEY.test(String(msg.emb)) ? String(msg.emb) : 'gru', ready: false, online: true, left: false, chatAt: [] };
  out.push({ to: seat, m: snapshot(s, seat) });
  out.push(lobby(s));
  return { seat, out, save: true };
}

/* ---------- moves ---------- */
const okChain = d => d && Array.isArray(d.chain) && d.chain.length === 7 && d.chain.every(k => KEY.test(String(k)))
  && d.res && typeof d.res === 'object' && Object.keys(d.res).length <= 2 && Object.keys(d.res).every(p => /^[0-6]$/.test(p) && KEY.test(String(d.res[p])))
  && Array.isArray(d.bans) && d.bans.length <= 3 && d.bans.every(k => KEY.test(String(k)));

export function onMessage(s, seat, msg, now, rand) {
  const me = s.seats[seat], other = 1 - seat, out = [];
  if (!me || !msg || typeof msg.t !== 'string') return { out };
  switch (msg.t) {
    case 'ready': {
      if (s.phase !== 'lobby') return { out };
      me.ready = !!msg.on;
      out.push(lobby(s));
      if (s.seats.every(x => x && x.ready && x.online)) out.push(start(s, rand));
      return { out, save: true };
    }
    case 'game': {
      if (s.phase !== 'play') return { out };
      const k = msg.k, d = msg.d && typeof msg.d === 'object' ? msg.d : {};
      const send = to => out.push({ to, m: { t: 'game', k, d, from: seat } });
      if (k === 'clock') { send(other); return { out }; }
      if (k === 'attack' && s.stage === 'build' && seat === atk(s) && okChain(d)) { s.stage = 'deck'; send(other); return { out, save: true }; }
      if (k === 'deck' && s.stage === 'deck' && seat === def(s) && Array.isArray(d.keys) && d.keys.length <= 20) { s.stage = 'table'; send(other); return { out, save: true }; }
      if (k === 'table' && s.stage === 'table' && seat === def(s)) { send(other); return { out }; }
      if (k === 'roundEnd' && s.stage === 'table' && seat === def(s)) {
        s.wins[d.defWon ? def(s) : atk(s)]++;
        send(other);
        if (Math.max(...s.wins) >= LIMITS.win || s.round >= LIMITS.rounds) { s.phase = 'over'; s.stage = null; }
        else { s.round++; s.stage = 'build'; }
        return { out, save: true };
      }
      return { out };
    }
    case 'rematch': {
      if (s.phase !== 'over' || s.seats.some(x => !x || x.left)) return { out };
      s.rematch[seat] = true;
      if (s.rematch[0] && s.rematch[1]) out.push(start(s, rand));
      else out.push({ to: other, m: { t: 'rematch', from: seat } });
      return { out, save: true };
    }
    case 'leave': return leave(s, seat);
    case 'chat':
    case 'taunt':
    case 'emote': {
      const text = msg.t === 'chat' ? clean(msg.text, LIMITS.chat) : '';
      const id = msg.t !== 'chat' ? String(msg.id || '') : '';
      if (msg.t === 'chat' ? !text : !KEY.test(id)) return { out };
      me.chatAt = (me.chatAt || []).filter(t => now - t < 60000);
      if ((me.chatAt.length && now - me.chatAt[me.chatAt.length - 1] < LIMITS.chatGap) || me.chatAt.length >= LIMITS.chatPerMin) {
        out.push({ to: seat, m: { t: 'slow' } });
        return { out };
      }
      me.chatAt.push(now);
      out.push({ to: other, m: msg.t === 'chat' ? { t: 'chat', from: seat, text } : { t: msg.t, from: seat, id } });
      return { out };
    }
    default: return { out };
  }
}

function leave(s, seat) {
  const out = [], other = 1 - seat, me = s.seats[seat];
  if (s.phase === 'lobby') {
    if (seat === 0) { out.push({ to: 1, m: { t: 'closed' } }); return { out, destroy: true }; }
    s.seats[seat] = null;
    out.push(lobby(s));
    return { out, save: true };
  }
  me.left = true; me.online = false;
  if (s.phase === 'play') {
    s.phase = 'over'; s.stage = null; s.forfeitAt = null;
    out.push({ to: other, m: { t: 'forfeit', winner: other, why: 'left' } });
  } else out.push({ to: other, m: { t: 'peer', seat, online: false, left: true } });
  return { out, save: true, destroy: s.seats.every(x => !x || !x.online) };
}

/* ---------- a socket closed without saying goodbye ---------- */
export function onClose(s, seat, now) {
  const me = s.seats[seat], out = [];
  if (!me || me.left) return { out };
  me.online = false;
  if (s.phase === 'lobby' && seat === 1) { s.seats[1] = null; out.push(lobby(s)); return { out, save: true }; }
  if (s.phase === 'play') {
    s.forfeitAt = now + LIMITS.grace;
    out.push({ to: 1 - seat, m: { t: 'peer', seat, online: false, grace: LIMITS.grace } });
    return { out, save: true };
  }
  out.push({ to: 1 - seat, m: { t: 'peer', seat, online: false } });
  return { out, save: true, destroy: s.phase === 'over' && s.seats.every(x => !x || !x.online) };
}

/* ---------- timers ---------- */
export function nextAlarm(s) { return s ? Math.min(s.forfeitAt || Infinity, s.created + LIMITS.ttl) : null; }
export function onAlarm(s, now) {
  const out = [];
  if (now >= s.created + LIMITS.ttl) { out.push({ to: 'all', m: { t: 'closed' } }); return { out, destroy: true }; }
  if (s.forfeitAt && now >= s.forfeitAt && s.phase === 'play') {
    const gone = s.seats.findIndex(x => x && !x.online), winner = 1 - gone;
    s.phase = 'over'; s.stage = null; s.forfeitAt = null;
    if (gone >= 0) s.seats[gone].left = true;
    out.push({ to: winner, m: { t: 'forfeit', winner, why: 'timeout' } });
    return { out, save: true, destroy: s.seats.every(x => !x || !x.online) };
  }
  return { out, save: true };
}
