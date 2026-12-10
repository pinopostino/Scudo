/* Scudo online: checks the room rules of server/src/room.js without Cloudflare (node tests/check-online.js, prints ONLINE ROOM: OK).
   Lobby, start, who may send what, round score, end of match, rematch, chat limits, disconnections and forfeits. */
const path = require('path'), { pathToFileURL } = require('url');

(async () => {
  const R = await import(pathToFileURL(path.join(__dirname, '..', 'server', 'src', 'room.js')).href);
  let fails = 0, n = 0;
  const ok = (c, msg) => { n++; if (!c) { fails++; console.log('FAIL ' + msg); } };
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const to = (res, seat) => res.out.filter(o => o.to === seat || o.to === 'all').map(o => o.m);
  const chain = ['osint', 'domain', 'phish', 'valid', 'acct', 'c2web', 'exfil'];

  const code = R.newCode(rand);
  ok(/^[A-HJ-KMNP-Z2-9]{5}$/.test(code), 'room code uses the readable alphabet: ' + code);
  const s = R.newRoom(code, 0, rand);
  ok(R.onHello(null, { pid: 'aaaaaaaa' }, 0, rand).error === 'nostanza', 'unknown room is refused');
  ok(R.onHello(s, { pid: 'x' }, 0, rand).error === 'dati', 'bad player id is refused');

  // lobby
  const h = R.onHello(s, { pid: 'host00001', name: 'Alba\u0007  la\nrossa', emb: 'gru', host: s.host }, 0, rand);
  ok(h.seat === 0 && s.seats[0].name === 'Alba la rossa', 'host takes seat 0, name cleaned');
  const j = R.onHello(s, { pid: 'join00001', name: 'Nico', emb: '<b>' }, 0, rand);
  ok(j.seat === 1 && s.seats[1].emb === 'gru', 'guest takes seat 1, bad emblem replaced');
  ok(R.onHello(s, { pid: 'third0001', name: 'X' }, 0, rand).error === 'piena', 'third player is refused');
  ok(R.onHello(s, { pid: 'imposter1', host: 'wrong' }, 0, rand).error === 'piena', 'wrong host token gets no seat');
  R.onMessage(s, 0, { t: 'ready', on: true }, 0, rand);
  ok(s.phase === 'lobby', 'one ready player does not start');
  const st = R.onMessage(s, 1, { t: 'ready', on: true }, 0, rand);
  ok(s.phase === 'play' && s.stage === 'build' && to(st, 0).some(m => m.t === 'start'), 'both ready: the match starts');

  // a round
  const A = R.atk(s), D = R.def(s);
  ok(R.onMessage(s, D, { t: 'game', k: 'attack', d: { chain, res: {}, bans: [] } }, 0, rand).out.length === 0, 'the defender cannot send the attack');
  ok(R.onMessage(s, A, { t: 'game', k: 'attack', d: { chain: chain.slice(0, 6), res: {}, bans: [] } }, 0, rand).out.length === 0, 'a chain of 6 is refused');
  ok(R.onMessage(s, A, { t: 'game', k: 'attack', d: { chain, res: { 3: 'x', 4: 'y', 5: 'z' }, bans: [] } }, 0, rand).out.length === 0, 'three reserves are refused');
  const at = R.onMessage(s, A, { t: 'game', k: 'attack', d: { chain, res: { 2: 'macro' }, bans: ['mfa', 'filter', 'edr'] } }, 0, rand);
  ok(s.stage === 'deck' && to(at, D).some(m => m.k === 'attack'), 'attack goes to the defender');
  ok(R.onMessage(s, D, { t: 'game', k: 'table', d: {} }, 0, rand).out.length === 0, 'no table update before the deck');
  R.onMessage(s, D, { t: 'game', k: 'deck', d: { keys: ['mfa'] } }, 0, rand);
  ok(s.stage === 'table', 'deck confirmed: table');
  ok(to(R.onMessage(s, D, { t: 'game', k: 'table', d: { turn: 0 } }, 0, rand), A).length === 1, 'table updates reach the attacker');
  ok(to(R.onMessage(s, A, { t: 'game', k: 'clock', d: { sec: 30 } }, 0, rand), D).length === 1, 'clocks are relayed');
  R.onMessage(s, D, { t: 'game', k: 'roundEnd', d: { defWon: true } }, 0, rand);
  ok(s.wins[D] === 1 && s.round === 2 && s.stage === 'build' && R.atk(s) === D, 'round to the defender, roles swap');

  // play until someone has 3
  let guard = 0;
  while (s.phase === 'play' && guard++ < 10) {
    const a = R.atk(s), d = R.def(s);
    R.onMessage(s, a, { t: 'game', k: 'attack', d: { chain, res: {}, bans: [] } }, 0, rand);
    R.onMessage(s, d, { t: 'game', k: 'deck', d: { keys: [] } }, 0, rand);
    R.onMessage(s, d, { t: 'game', k: 'roundEnd', d: { defWon: false } }, 0, rand);
  }
  ok(s.phase === 'over' && Math.max(...s.wins) === 3 && s.round <= 5, 'match ends at 3 wins: ' + s.wins.join('-'));

  // rematch
  const r1 = R.onMessage(s, 0, { t: 'rematch' }, 0, rand);
  ok(s.phase === 'over' && to(r1, 1).some(m => m.t === 'rematch'), 'one rematch request waits for the other');
  R.onMessage(s, 1, { t: 'rematch' }, 0, rand);
  ok(s.phase === 'play' && s.round === 1 && s.wins.join() === '0,0' && s.match === 2, 'both want the rematch: new match');

  // chat
  const c1 = R.onMessage(s, 0, { t: 'chat', text: '  ciao\u0000 a tutti  ' + 'x'.repeat(200) }, 1000, rand);
  ok(to(c1, 1)[0].text.startsWith('ciao a tutti') && to(c1, 1)[0].text.length === R.LIMITS.chat, 'chat text cleaned and cut');
  ok(to(R.onMessage(s, 0, { t: 'chat', text: 'spam' }, 1500, rand), 0)[0].t === 'slow', 'chat too fast is slowed down');
  ok(to(R.onMessage(s, 0, { t: 'taunt', id: 'firewall' }, 3000, rand), 1)[0].id === 'firewall', 'taunts are relayed by id');
  ok(R.onMessage(s, 0, { t: 'taunt', id: '<script>' }, 6000, rand).out.length === 0, 'bad taunt id is dropped');
  const em = to(R.onMessage(s, 1, { t: 'emote', id: 'lol' }, 6000, rand), 0)[0];
  ok(em && em.t === 'emote' && em.id === 'lol' && em.from === 1 && !R.queueable(em), 'emotes are relayed by id and never queued');
  ok(R.onMessage(s, 0, { t: 'chat', text: '   ' }, 9000, rand).out.length === 0, 'empty chat is dropped');

  // disconnection, return, offline queue
  const cl = R.onClose(s, 1, 10000);
  ok(s.forfeitAt === 10000 + R.LIMITS.grace && to(cl, 0)[0].t === 'peer', 'drop mid-match: the other is told, 2 minutes to return');
  const a2 = R.atk(s);
  if (a2 === 0) {
    const m = { t: 'game', k: 'attack', d: {}, from: 0 };
    ok(R.queueable(m) && !R.queueable({ t: 'game', k: 'table' }) && !R.queueable({ t: 'chat' }), 'moves are kept for an offline player, live updates are not');
  }
  R.enqueue(s, 1, { t: 'game', k: 'attack', d: { chain }, from: 0 });
  const back = R.onHello(s, { pid: 'join00001' }, 20000, rand);
  ok(back.seat === 1 && s.forfeitAt === null && to(back, 1)[0].t === 'welcome' && to(back, 1).some(m => m.k === 'attack') && !s.outbox[1].length, 'back in time: welcome, missed moves, no forfeit');
  R.onClose(s, 1, 30000);
  const al = R.onAlarm(s, 30000 + R.LIMITS.grace);
  ok(s.phase === 'over' && to(al, 0).some(m => m.t === 'forfeit' && m.winner === 0), 'not back in time: the other wins');
  ok(R.onHello(s, { pid: 'join00001' }, 40000 + R.LIMITS.grace, rand).error === 'uscito', 'a forfeited player cannot come back');

  // leaving
  const s2 = R.newRoom('ABCDE', 0, rand);
  R.onHello(s2, { pid: 'host00002', host: s2.host }, 0, rand); R.onHello(s2, { pid: 'join00002' }, 0, rand);
  const lg = R.onMessage(s2, 1, { t: 'leave' }, 0, rand);
  ok(!s2.seats[1] && s2.phase === 'lobby' && !lg.destroy, 'guest leaves the lobby: seat free again');
  ok(R.onMessage(s2, 0, { t: 'leave' }, 0, rand).destroy, 'host leaves the lobby: room closed');
  const s3 = R.newRoom('FGHJK', 0, rand);
  R.onHello(s3, { pid: 'host00003', host: s3.host }, 0, rand); R.onHello(s3, { pid: 'join00003' }, 0, rand);
  R.onMessage(s3, 0, { t: 'ready', on: true }, 0, rand); R.onMessage(s3, 1, { t: 'ready', on: true }, 0, rand);
  const lf = R.onMessage(s3, 0, { t: 'leave' }, 0, rand);
  ok(s3.phase === 'over' && to(lf, 1).some(m => m.t === 'forfeit' && m.winner === 1), 'leaving mid-match gives the match to the other');
  ok(R.onAlarm(R.newRoom('LMNPQ', 0, rand), R.LIMITS.ttl).destroy, 'rooms expire');

  console.log(fails ? `ONLINE ROOM: ${fails} of ${n} checks failed` : `ONLINE ROOM: OK (${n} checks)`);
  process.exit(fails ? 1 : 0);
})();
