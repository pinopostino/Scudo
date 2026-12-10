/* Scudo, Sfida online (docs/design/11-online.md): la Sfida a due con ogni giocatore sul suo dispositivo.
   Pulsante ONLINE nel titolo: «Crea stanza» (codice di 5 caratteri) o «Entra con codice». Nella stanza i due si mettono pronti,
   poi si gioca come nella Sfida a due (js/game/duel.js, che presta le sue schermate da G.duel.kit): l'attaccante costruisce la catena
   sul suo dispositivo e guarda in diretta la difesa; il difensore gioca sul tavolo della campagna sul suo.
   Il server è un Cloudflare Worker con una stanza per partita (server/), raggiunto con il WebSocket del browser: nessuna libreria.
   In più: chat con provocazioni pronte e messaggi brevi, avvisi se l'altro si disconnette, vittoria a tavolino se non rientra in 2 minuti.
   Si aggancia da js/hooks.js (G.bus 'title' / 'mission:start', G.autoStops.online) e dal kit di duel.js. Nome e stemma in 'scudo-online-v1'. */
(function (G) {
  const SEARCH = location.search, AUTO = /autotest/.test(SEARCH);
  if (/playtest/.test(SEARCH) || (G.prog && G.prog.playtest) || !G.duel || !G.duel.kit || !window.WebSocket) return;
  const S = G.st, K = G.k, U = G.ui, A = G.audio, D = G.duel.kit, DU = G.DUEL;
  const $ = id => document.getElementById(id), esc = D.esc;
  const M = () => G.duel.state();

  // Indirizzo del server (server/wrangler.toml, npm run deploy). ?server=http://127.0.0.1:8787 per provarlo in locale.
  const SERVER = 'https://scudo-online.cannonegiuseppe13.workers.dev';
  const server = () => { const q = /[?&]server=([^&]+)/.exec(SEARCH); return (q ? decodeURIComponent(q[1]) : SERVER).replace(/\/+$/, ''); };
  const GRACE = 125000;   // come LIMITS.grace del server, più un margine

  /* ---------- nome e stemma del giocatore ---------- */
  const PREF = 'scudo-online-v1';
  const AV = () => Object.keys(G.EMBLEMS).filter(k => !['scudo', 'nottola', 'karsa'].includes(k));
  const embOk = k => (G.EMBLEMS[k] && AV().includes(k) ? k : 'gru');
  const NICKS = ['Zero Day', 'Root', 'Honeypot', 'Packet', 'Firewall', 'Kernel', 'Cipher', 'Sandbox', 'Proxy', 'Patch', 'Payload', 'Sentinel', 'Botnet', 'Hash', 'Token', 'Phantom'];
  function me() {
    let o = {};
    try { o = JSON.parse(localStorage.getItem(PREF)) || {}; } catch (e) { /* prima volta */ }
    if (!o.emb) { const l = AV(); o.emb = l[Math.floor(Math.random() * l.length)]; saveMe(o); }   // stemma a caso la prima volta: due giocatori nuovi non partono uguali
    return { name: String(o.name || '').slice(0, 16), emb: embOk(o.emb) };
  }
  // Stemmi da mostrare: se sono uguali cambia quello del posto 1, uguale su tutti e due i dispositivi.
  function embsOf(players) {
    const e = players.map(x => embOk(x && x.emb));
    if (e[0] === e[1]) { const l = AV(); e[1] = l[(l.indexOf(e[0]) + 1) % l.length]; }
    return e;
  }
  function saveMe(o) { if (AUTO) return; try { localStorage.setItem(PREF, JSON.stringify(o)); } catch (e) { /* senza memoria si richiede la prossima volta */ } }

  /* ---------- provocazioni pronte: viaggiano come id, ognuno le legge nella sua lingua ---------- */
  const TAUNTS = [
    ['firewall', "Il tuo firewall è di cartone."],
    ['phish', "Abboccato! Come un phishing del lunedì."],
    ['mfa', "Bel tentativo. Peccato per l'MFA."],
    ['patch', "Hai mai sentito parlare di patch?"],
    ['logs', "Ti vedo nei log."],
    ['backup', "Spero tu abbia un backup."],
    ['zeroday', "Ho uno zero-day col tuo nome sopra."],
    ['honeypot', "Era un honeypot. Ci sei cascato."],
    ['hurry', "Il tempo scorre…"],
    ['oops', "Ops."],
    ['wp', "Ben giocato."],
    ['gg', "GG, bella sfida!"],
  ];
  const tauntText = id => { const t = TAUNTS.find(x => x[0] === id); return t ? G.t(t[1]) : ''; };

  /* ---------- collegamento con la stanza ---------- */
  let N = null;   // sessione in corso
  const rid = () => { const a = new Uint8Array(15); crypto.getRandomValues(a); return Array.from(a, x => (x % 36).toString(36)).join(''); };
  function session(code, host, who) {
    const n = { code, host, who, pid: rid(), seat: null, ws: null, closed: false, players: [null, null], phase: 'lobby', inbox: {}, wait: {}, on: {}, drop: 0, tries: 0, ping: 0, pong: 0 };
    n.listen = (k, f) => { (n.on[k] = n.on[k] || []).push(f); };
    n.unlisten = (k, f) => { n.on[k] = (n.on[k] || []).filter(x => x !== f); };
    n.emit = (k, d) => (n.on[k] || []).slice().forEach(f => f(d));
    n.send = o => { if (n.ws && n.ws.readyState === 1) n.ws.send(JSON.stringify(o)); };
    // Le mosse dell'altro arrivano in coda per tipo: chi le aspetta le prende in ordine, anche se sono arrivate prima.
    n.take = k => new Promise(res => { const q = n.inbox[k]; if (q && q.length) return res(q.shift()); (n.wait[k] = n.wait[k] || []).push(res); });
    n.put = (k, d) => { const w = n.wait[k]; if (w && w.length) return w.shift()(d); (n.inbox[k] = n.inbox[k] || []).push(d); };
    n.other = () => n.players[1 - n.seat] || null;
    n.open = () => {
      let ws;
      try { ws = n.ws = new WebSocket(server().replace(/^http/, 'ws') + '/api/room/' + code); } catch (e) { return retry(); }
      ws.onopen = () => {
        ws.send(JSON.stringify({ t: 'hello', pid: n.pid, name: who.name, emb: who.emb, host }));
        n.pong = Date.now(); clearInterval(n.ping);
        // Tieni viva la connessione; se il server tace da troppo, chiudi e ricollegati.
        n.ping = setInterval(() => { if (ws.readyState !== 1) return; if (Date.now() - n.pong > 45000) { try { ws.close(); } catch (e) { /* già chiuso */ } return; } ws.send('ping'); }, 15000);
      };
      ws.onmessage = e => { n.pong = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } recv(n, m); };
      ws.onclose = e => {
        clearInterval(n.ping);
        if (n.ws !== ws || n.closed) return;
        if (e.code === 4010) { n.emit('closed'); return; }
        if (e.code >= 4000 && e.code < 4010) return;   // rifiutato: il motivo è già arrivato come messaggio 'error'
        retry();
      };
    };
    function retry() {
      if (n.closed) return;
      if (!n.drop) { n.drop = Date.now(); n.emit('net', false); }
      if (Date.now() - n.drop > GRACE) { n.emit('lost'); return; }
      const wait = Math.min(8000, 1000 * Math.pow(2, n.tries++));
      setTimeout(() => { if (!n.closed) n.open(); }, wait);
    }
    n.close = leave => {
      if (n.closed) return;
      if (leave) n.send({ t: 'leave' });
      n.closed = true; clearInterval(n.ping);
      const ws = n.ws; setTimeout(() => { try { ws && ws.close(1000); } catch (e) { /* già chiuso */ } }, 80);
    };
    return n;
  }
  function recv(n, m) {
    if (n !== N) return;
    switch (m.t) {
      case 'welcome': n.seat = m.seat; n.players = m.players; n.phase = m.phase; n.tries = 0; if (n.drop) { n.drop = 0; lastSnap = ''; n.emit('net', true); } n.emit('welcome', m); break;
      case 'lobby': n.players = m.players; n.emit('lobby', m); break;
      case 'start': n.players = m.players; n.phase = 'play'; startMatch(m); break;
      case 'game':
        if (m.k === 'clock') mirror(m.d);
        else if (m.k === 'table') {
          const mt = M(), d = m.d;
          if (!mt || mt.me !== D.atk() || m.from !== D.def() || !d) break;
          if (d.round !== undefined && (d.round !== mt.round || d.match !== mt.match)) break;
          n.table = { round: mt.round, data: d };
          n.emit('table', d);
        }
        else n.put(m.k, m.d);
        break;
      case 'peer': peer(m); break;
      case 'forfeit': forfeit(m); break;
      case 'rematch': n.emit('rematch', m); break;
      case 'closed': n.emit('closed'); break;
      case 'error': n.emit('error', m.code); break;
      case 'chat': case 'taunt': case 'emote': chatIn(m); break;
      case 'slow': toast(G.t("Piano con i messaggi: aspetta un attimo.")); break;
      default: break;
    }
  }
  const errText = c => ({
    nostanza: G.t("Stanza non trovata: controlla il codice."),
    piena: G.t("La stanza è piena o la partita è già iniziata."),
    uscito: G.t("Hai già lasciato questa partita."),
  })[c] || G.t("Collegamento non riuscito. Riprova.");
  const NOSERVER = () => G.t("Il server non risponde. Controlla la connessione e riprova.");
  function connect(code, host) {
    return new Promise((res, rej) => {
      const n = N = session(code, host, me());
      let done = false;
      const fin = err => {
        if (done) return; done = true; clearTimeout(t);
        if (err) { n.close(false); if (N === n) N = null; rej(new Error(err)); } else res(n);
      };
      const t = setTimeout(() => fin(NOSERVER()), 10000);
      n.listen('welcome', () => fin());
      n.listen('error', c => fin(errText(c)));
      n.listen('closed', () => { if (done) roomClosed(); else fin(G.t("La stanza è stata chiusa.")); });
      n.listen('net', on => netBanner(on));
      n.listen('lost', () => lost());
      n.open();
    });
  }
  async function createRoom() {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
    try {
      const r = await fetch(server() + '/api/room', { method: 'POST', signal: ctl.signal });
      if (!r.ok) throw new Error('http ' + r.status);
      return await r.json();
    } finally { clearTimeout(t); }
  }

  /* ---------- menu ONLINE ---------- */
  let screen = '';
  function openMenu(err, code) {
    if (U.closeModal) U.closeModal();
    screen = 'menu';
    const who = me();
    const p = D.panel(`<div class="duelwrap donl">
      <header class="dshead"><p class="duelrole">${G.t("Online")}</p><h2>${G.t("Sfida online")}</h2>
        <p>${G.t("Attaccante contro difensore, ognuno sul suo dispositivo. Vince chi arriva per primo a {0} round.", [DU.win])}</p></header>
      <div class="dpl oprof${who.name ? ' named' : ''}">
        <button type="button" class="dav" id="oAv" aria-label="${G.t("Cambia il tuo stemma")}"><canvas data-emb="${who.emb}" width="16" height="16" aria-hidden="true"></canvas><small>${G.t("Cambia")}</small></button>
        <label class="dpln"><span>${G.t("Il tuo nome")}</span><input id="oName" maxlength="16" autocomplete="off" spellcheck="false" placeholder="${G.t("Il tuo nome")}" value="${esc(who.name)}"></label>
        <button type="button" class="ddice" id="oDice">${G.t("Nome a caso")}</button></div>
      <div class="ochoice">
        <section class="obox"><h3>${G.t("Crea stanza")}</h3><p>${G.t("Ricevi un codice da dare al tuo avversario.")}</p>
          <button type="button" class="btn primary" id="oCreate">${G.t("Crea stanza")}</button></section>
        <section class="obox"><h3>${G.t("Entra con codice")}</h3><p>${G.t("Scrivi il codice che ti ha dato il tuo avversario.")}</p>
          <form id="oJoinF" class="ojoin"><input id="oCode" maxlength="5" autocomplete="off" spellcheck="false" autocapitalize="characters" placeholder="K7QRM" aria-label="${G.t("Codice della stanza")}" value="${esc(code || '')}">
          <button type="submit" class="btn primary" id="oJoin">${G.t("Entra")}</button></form></section>
      </div>
      <p class="oerr" id="oErr" role="alert">${err ? esc(err) : ''}</p>
      <div class="dfoot"><button type="button" class="btn" id="oBack">${G.t("Indietro")}</button></div></div>`);
    const name = $('oName'), keep = () => { const o = me(); o.name = name.value.trim().slice(0, 16); saveMe(o); name.closest('.dpl').classList.toggle('named', !!o.name); };
    name.addEventListener('input', keep);
    $('oDice').addEventListener('click', () => { const pool = NICKS.filter(x => x !== name.value); name.value = pool[Math.floor(Math.random() * pool.length)]; keep(); A.blip(700, .04); });
    $('oAv').addEventListener('click', () => {
      const o = me(), list = AV(), n = (list.indexOf(o.emb) + 1) % list.length; o.emb = list[n]; o.name = name.value.trim().slice(0, 16); saveMe(o);
      const c = $('oAv').querySelector('canvas'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); G.drawEmblem(x, o.emb);
      const b = $('oAv'); b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin'); A.blip(520 + n * 20, .04);
    });
    const code5 = $('oCode');
    code5.addEventListener('input', () => { code5.value = code5.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); });
    const busy = (on, msg) => { ['oCreate', 'oJoin', 'oCode', 'oName'].forEach(id => { const e = $(id); if (e) e.disabled = on; }); $('oErr').textContent = msg || ''; $('oErr').classList.toggle('wait', !!on); };
    $('oCreate').addEventListener('click', async () => {
      keep(); busy(true, G.t("Creo la stanza…"));
      try { const r = await createRoom(); await connect(r.code, r.host); lobby(); } catch (e) { busy(false, e.name === 'AbortError' || /fetch|network|http/i.test(e.message) ? NOSERVER() : e.message); }
    });
    $('oJoinF').addEventListener('submit', async e => {
      e.preventDefault(); keep();
      const c = code5.value.trim().toUpperCase();
      if (!/^[A-Z0-9]{5}$/.test(c)) { $('oErr').textContent = G.t("Il codice ha 5 caratteri."); code5.focus(); return; }
      busy(true, G.t("Entro nella stanza…"));
      try { await connect(c); lobby(); } catch (x) { busy(false, x.message); }
    });
    $('oBack').addEventListener('click', () => { screen = ''; D.closePanel(); });
    (code ? code5 : name.value ? $('oCreate') : name).focus();
    return p;
  }

  /* ---------- stanza d'attesa ---------- */
  function lobby() {
    screen = 'lobby';
    document.body.dataset.online = '1';
    chatUI();
    const render = () => {
      if (screen !== 'lobby' || !N) return;
      const mine = N.players[N.seat], both = N.players.every(x => x && x.online);
      const link = /^https?:/.test(location.protocol) ? `${location.origin}${location.pathname}?room=${N.code}` : '';
      const seat = i => {
        const x = N.players[i];
        if (!x) return `<div class="dpl oempty"><span class="ohole" aria-hidden="true">?</span><b>${G.t("Posto libero")}</b><small>${G.t("In attesa…")}</small></div>`;
        const st = !x.online ? G.t("Disconnesso") : x.ready ? G.t("Pronto") : G.t("Non ancora pronto");
        return `<div class="dpl named${x.ready ? ' oready' : ''}${i === N.seat ? ' ome' : ''}"><img class="oav" src="${D.avatar(embsOf(N.players)[i])}" alt=""><b>${esc(x.name)}</b><small>${i === N.seat ? G.t("Tu") + ' · ' : ''}${st}</small></div>`;
      };
      const p = D.panel(`<div class="duelwrap dlobby">
        <header class="dshead"><p class="duelrole">${G.t("Stanza")}</p>
          <h2 class="ocode" aria-label="${G.t("Codice della stanza: {0}", [N.code.split('').join(' ')])}">${N.code.split('').map(c => `<b>${c}</b>`).join('')}</h2>
          <p>${G.t("Dai questo codice al tuo avversario: lo scrive in ONLINE, «Entra con codice».")}</p>
          <div class="ocopy"><button type="button" class="btn small" id="oCopy">${G.t("Copia il codice")}</button>${link ? `<button type="button" class="btn small" id="oLink">${G.t("Copia il link")}</button>` : ''}</div></header>
        <div class="dvs">${seat(0)}<div class="dvsb" aria-hidden="true"><b>VS</b></div>${seat(1)}</div>
        <p class="dnote" aria-live="polite">${!N.players[1 - N.seat] ? G.t("In attesa che il tuo avversario entri…") : G.t("Quando siete pronti tutti e due, la sfida parte. Chi attacca per primo lo decide il gioco.")}</p>
        <div class="dfoot"><button type="button" class="btn" id="oLeave">${G.t("Esci")}</button>
          <button type="button" class="btn primary" id="oReady"${both ? '' : ' disabled'} aria-pressed="${mine && mine.ready ? 'true' : 'false'}">${mine && mine.ready ? G.t("Non sono pronto") : G.t("Sono pronto")}</button></div></div>`);
      const copy = (txt, b) => { const ok = () => { b.textContent = G.t("Copiato!"); setTimeout(() => render(), 1400); }; if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, () => { b.textContent = txt; }); else b.textContent = txt; };
      $('oCopy').addEventListener('click', e => copy(N.code, e.currentTarget));
      if ($('oLink')) $('oLink').addEventListener('click', e => copy(link, e.currentTarget));
      $('oReady').addEventListener('click', () => { const x = N.players[N.seat]; N.send({ t: 'ready', on: !(x && x.ready) }); A.blip(520, .05); });
      $('oLeave').addEventListener('click', () => leave());
      return p;
    };
    if (!N.lobbyHooked) { N.lobbyHooked = true; N.listen('lobby', () => { render(); chatHead(); }); }
    render(); chatHead();
  }

  /* ---------- la partita ---------- */
  const api = {
    clock(label, sec) { if (N) N.send({ t: 'game', k: 'clock', d: { label: label || '', sec } }); },
    roundEnd(last) { stopSync(); if (N) N.send({ t: 'game', k: 'roundEnd', d: last }); },
    intro: () => defIntro(),
    afterRound: () => afterRound(),
  };
  function startMatch(m) {
    if (!N) return;
    screen = 'match';
    const names = m.players.map((x, i) => (x && x.name) || G.t("Giocatore {0}", [i + 1]));
    const embs = embsOf(m.players);   // due stemmi diversi sul tabellone
    const mt = D.newMatch(names, embs);
    mt.first = m.first; mt.match = m.match; mt.net = api; mt.me = N.seat;
    N.table = null;
    D.set(mt);
    if (G.cut.closeTitle) G.cut.closeTitle();
    G.campaign.register(D.CAMP, { foes: [D.foeOf0()], city: [G.campaign.get('act1').city[0].slice()], story: {} });
    chatHead();
    (async () => { await D.toss(); playRound(mt); })();
  }
  async function playRound(mt) {
    if (M() !== mt || !N) return;
    stopMirror();
    if (mt.me === D.atk()) {
      await D.builder();
      if (M() !== mt || !N) return;
      N.send({ t: 'game', k: 'attack', d: { chain: mt.chain, res: mt.res, bans: mt.bans } });
      const d = await spectate(mt);
      if (M() !== mt || !N || !d) return;
      mt.wins[d.defWon ? D.def() : D.atk()]++;
      mt.log.push({ round: mt.round, atk: D.atk(), defWon: !!d.defWon });
      mt.last = { defWon: !!d.defWon, result: d.result || Array(7).fill(null), log: d.log || [] };
      await afterRound();
    } else {
      // Il difensore gioca sul tavolo della campagna: una partita nuova a ogni round in difesa (runIntro chiama defIntro).
      G.game.newRun({ camp: D.CAMP, neutral: true, ephemeral: true });
    }
  }
  // Difensore: aspetta l'attacco guardando l'orologio dell'altro, poi carte bandite, mazzo e tavolo come nella Sfida a due.
  async function defIntro() {
    const mt = M();
    wait(G.t("{0} sta costruendo l'attacco", [mt.names[D.atk()]]), G.t("Sceglie una tecnica per ognuna delle sette fasi e bandisce {0} difese. Poi tocca a te: leggerai gli indizi e sceglierai il mazzo.", [DU.bans]), 'def');
    const a = await N.take('attack');
    if (M() !== mt) return;
    mt.chain = a.chain.slice(); mt.res = Object.assign({}, a.res || {}); mt.bans = (a.bans || []).slice();
    stopMirror();
    await D.bannedScreen();
    D.setupRun(); D.skipCut();
  }
  // Il Worker usa il messaggio deck per aprire il tavolo; non ha bisogno delle chiavi delle carte.
  G.bus.on('mission:start', e => {
    const mt = M();
    if (e.camp !== D.CAMP || !mt || !mt.net || !N || mt.me !== D.def()) return;
    stopMirror();
    N.send({ t: 'game', k: 'deck', d: { keys: [] } });
    startSync(mt);
  });
  let syncT = 0, lastSnap = '', sendTable = null;
  // Schieramento e conferma partono dall'azione, anche se il browser ritarda i timer.
  ['turn', 'def:placed', 'def:unplaced', 'turn:committed'].forEach(event => {
    G.bus.on(event, () => sendTable?.());
  });
  function startSync(mt) {
    stopSync(); lastSnap = '';
    const session = N, { match, round } = mt, encounter = S.enc;
    sendTable = () => {
      if (N !== session || M() !== mt || mt.round !== round || S.enc !== encounter || session.ws?.readyState !== 1) return;
      const e = encounter, resolving = S.mode === 'resolve';
      const current = G.TURNS[e.turn]?.ph || [];
      const pending = Array(e.placed.length).fill(0);
      let credits = e.credits;
      // Una difesa su una fase futura può ancora cambiare dopo Avanza. Esce solo quando si risolve quella fase.
      const placed = e.placed.map((cards, p) => {
        if (e.result[p] !== null || (resolving && current.includes(p))) return cards.map(s => s._c.d.k);
        pending[p] = cards.length;
        cards.forEach(s => { credits += s._paid; });
        return [];
      });
      const d = {
        match, round, turn: e.turn, planning: S.mode === 'plan', active: K.cols.findIndex(c => c.el.classList.contains('active')),
        placed, pending, result: e.result, revealed: e.revealed,
        chain: e.chain.map(t => t.k), reserves: e.reserves, credits, discards: e.discards,
        hand: K.el.hand.children.length,
      };
      const j = JSON.stringify(d);
      if (j !== lastSnap) { lastSnap = j; session.send({ t: 'game', k: 'table', d }); }
    };
    syncT = setInterval(sendTable, 500);
  }
  function stopSync() { clearInterval(syncT); syncT = 0; sendTable = null; }

  // L'attaccante usa il tavolo reale in sola lettura. Il suo motore non gioca il round.
  let stopWatching = null;
  function spectate(mt) {
    return new Promise(resolve => {
      const session = N, { el, cols } = K, modeBefore = S.mode, round = mt.round;
      const defender = mt.names[D.def()], handLabel = el.hand.getAttribute('aria-label');
      const maxRes = Object.keys(mt.res).length;
      let watching = false, done = false, lastTurn = -1, active = -1;
      const count = (n, max) => Number.isInteger(n) && n >= 0 ? Math.min(n, max) : null;
      const passive = card => { card.disabled = true; return card; };

      function openTable() {
        watching = true;
        S.mode = 'spectate';
        document.body.dataset.duel = '1';
        el.table.dataset.spectating = '1';
        K.prepareArena(p => passive(U.redEl(p)), () => false);
        K.counters('plan');
        el.eyebrow.textContent = G.t("Attacco · round {0}", [mt.round]);
        el.foeName.textContent = mt.names[D.atk()];
        el.hand.setAttribute('aria-label', G.t("Mano del difensore"));
        el.advanceBtn.disabled = el.discardBtn.disabled = el.howBtn.disabled = true;
        el.redrawBtn.hidden = el.actHint.hidden = true;
        el.discardBtn.title = el.howBtn.title = '';
        cols.forEach(c => { c.bslot.tabIndex = -1; c.bslot.setAttribute('aria-disabled', 'true'); });
        D.paintTable(mt.chain, []);
        if (mir) mir.el.classList.add('ontable');
        D.closePanel();
      }

      function render(d) {
        if (done || M() !== mt || mt.round !== round || !d || !Number.isInteger(d.turn) || !G.TURNS[d.turn] || !Array.isArray(d.result)) return;
        const opening = !watching;
        if (opening) openTable();
        const ph = G.TURNS[d.turn].ph;
        const result = cols.map((_, p) => d.result[p] === 'ok' || d.result[p] === 'ko' ? d.result[p] : null);
        const reserves = count(d.reserves, maxRes);
        const credits = count(d.credits, K.INCOME * G.TURNS.length);
        const discards = count(d.discards, K.DISCARDS);
        const hand = count(d.hand, K.HAND) ?? 0;
        document.body.classList.toggle('deciding', d.planning === true);
        if (d.turn !== lastTurn) {
          lastTurn = d.turn;
          K.renderSteps(d.turn);
          el.advanceBtn.textContent = G.t("Avanza: fasi {0}-{1}", [ph[0] + 1, ph[ph.length - 1] + 1]);
          el.info.textContent = G.t("{0} difende: turno {1} di {2}.", [defender, d.turn + 1, G.TURNS.length]);
        }
        K.renderCredits(credits);
        K.renderReserves(reserves ?? maxRes, maxRes);
        el.discardBtn.textContent = discards === null ? G.t("Scarta") : G.t("Scarta") + ' (' + discards + ')';

        const flips = [];
        cols.forEach((c, p) => {
          const key = d.chain?.[p] === mt.res[p] && mt.res[p] ? mt.res[p] : mt.chain[p];
          const revealed = d.revealed?.[p] === true;
          if (revealed && c.red._t?.k !== key) {
            U.paintRed(c.red, G.T[key]);
            c.red.setAttribute('aria-label', G.t("Fase {0}: {1}, {2}", [p + 1, G.t(G.T[key].pl), G.T[key].n]));
          }
          c.red.classList.toggle('down', !revealed);
          // Un client precedente spediva anche le bozze. Mostra solo le sue fasi già risolte.
          const placed = d.round !== undefined || result[p] ? d.placed?.[p] : null;
          const keys = Array.isArray(placed) ? placed.slice(0, 2).filter(k => typeof k === 'string' && G.D[k]?.k === k) : [];
          const old = [...c.bslot.querySelectorAll('.slot')];
          const total = keys.length || (count(d.pending?.[p], 2) ?? 0);
          old.slice(total).forEach(card => card.remove());
          for (let i = 0; i < total; i++) {
            const k = keys[i];
            let card = old[i];
            if (!card || (!k && card._c)) {
              if (card) card.remove();
              card = U.blueBack();
              c.bslot.appendChild(card);
            }
            if (k && card._c?.d.k !== k) {
              U.paintBlueFront(card, K.newCard(k));
              if (!result[p] || old[i] === card) flips.push(card);
              else card.classList.remove('down');
            }
          }
          c.bslot.classList.toggle('one', total === 1);
          c.bslot.classList.toggle('two', total === 2);
          c.el.classList.toggle('now', ph.includes(p) && !result[p]);
          c.el.classList.toggle('active', d.active === p);
          c.el.classList.toggle('blocked', result[p] === 'ok');
          c.el.classList.toggle('passed', result[p] === 'ko');
          const fallback = key !== mt.chain[p];
          c.verdict.textContent = result[p] === 'ok' ? (fallback ? G.t("Doppio blocco") : G.t("Bloccata"))
            : result[p] === 'ko' ? (fallback ? G.t("Ripiego passato") : keys.length ? G.t("Aggirata") : G.t("Superata")) : '';
        });
        if (el.hand.children.length !== hand) {
          while (el.hand.children.length > hand) el.hand.lastElementChild.remove();
          while (el.hand.children.length < hand) el.hand.appendChild(U.blueBack());
          U.fan(el.hand);
        }
        if (flips.length) {
          // Registra anche il dorso di una carta arrivata nello stesso aggiornamento della conferma.
          if (!U.calm) void el.track.offsetWidth;
          flips.forEach(card => card.classList.remove('down'));
        }
        D.paintGoal(false, result);
        if (opening && K.focusArena) K.focusArena();
        if (active !== d.active && Number.isInteger(d.active) && cols[d.active]) K.focusCol(cols[d.active]);
        active = d.active;
      }

      function finish(result) {
        if (done) return;
        done = true; stopWatching = null;
        session.unlisten('table', render);
        if (session.table?.round === round) session.table = null;
        stopMirror();
        if (watching) {
          delete el.table.dataset.spectating;
          delete document.body.dataset.duel;
          document.body.classList.remove('deciding');
          el.arena.hidden = true;
          el.hand.replaceChildren();
          el.hand.setAttribute('aria-label', handLabel);
          cols.forEach(c => c.bslot.removeAttribute('aria-disabled'));
          $('duelGoal')?.remove();
          if (S.mode === 'spectate') S.mode = modeBefore;
        }
        resolve(result);
      }

      stopWatching = finish;
      session.listen('table', render);
      session.take('deck');   // consuma la transizione anche con l'altra versione del client
      session.take('roundEnd').then(finish);
      wait(G.t("La tua catena sotto attacco"), G.t("{0} legge gli indizi e sceglie 10 difese.", [esc(defender)]), 'atk');
      if (session.table?.round === round) render(session.table.data);
    });
  }
  async function afterRound() {
    stopSync(); stopMirror();
    const over = await D.roundResult();
    const mt = M();
    if (!mt || !N) return;
    if (over) { matchEnd(); return; }
    mt.round++;
    setTimeout(() => playRound(mt), 0);   // non dentro afterDebrief: il round dopo può essere di nuovo in difesa e riaprire il resoconto
  }
  async function matchEnd() {
    const again = await D.matchResult();
    if (!N) return;
    if (!again) { leave(); return; }
    N.send({ t: 'rematch' });
    const mt = M();
    wait(G.t("Rivincita"), G.t("Aspetto che {0} accetti la rivincita.", [esc(mt ? mt.names[1 - mt.me] : '')]), '', true);
  }
  // Schermata d'attesa con l'orologio dell'altro (se c'è) e la chat a lato.
  function wait(title, text, side, exit) {
    const mt = M();
    const p = D.panel(`<div class="duelwrap owait">${mt ? D.scoreBar() : ''}<span class="dring">${D.emb(side === 'def' ? 'def' : 'atk', 'big')}</span>
      <h2>${esc(title)}</h2><p>${text}</p><p class="odots" aria-hidden="true"><i></i><i></i><i></i></p>
      <p class="dnote">${G.t("Intanto puoi scrivergli dalla chat, o provocarlo.")}</p>
      ${exit ? `<div class="dfoot"><button type="button" class="btn" id="oWaitExit">${G.t("Esci")}</button></div>` : ''}</div>`, side || '');
    if (exit) p.querySelector('#oWaitExit').addEventListener('click', () => leave());
  }

  /* ---------- orologio dell'altro giocatore ---------- */
  let mir = null;
  function mirror(d) {
    stopMirror();
    if (!d || !(d.sec > 0)) return;
    const el = document.createElement('div'); el.className = 'duelclock omirror' + (K.el.table.dataset.spectating ? ' ontable' : ''); el.setAttribute('role', 'timer');
    document.body.appendChild(el);
    const end = Date.now() + d.sec * 1000, who = N && N.other() ? N.other().name : '';
    const paint = () => {
      const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      el.innerHTML = `<span>${esc(who)}${d.label ? ' · ' + esc(d.label) : ''}</span><b>${t}</b>`;
      el.classList.toggle('low', s <= 10);
      el.setAttribute('aria-label', G.t("Tempo rimasto all'avversario: {0}", [t]));
      if (s <= 0) stopMirror();
    };
    mir = { el, iv: setInterval(paint, 250) };
    paint();
  }
  function stopMirror() { if (mir) { clearInterval(mir.iv); mir.el.remove(); mir = null; } }

  /* ---------- disconnessioni, abbandoni, fine ---------- */
  let banT = 0;
  function banner(text, until) {
    let b = $('oBanner');
    clearInterval(banT);
    if (!text) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'oBanner'; b.className = 'obanner'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    const paint = () => {
      const s = until ? Math.max(0, Math.ceil((until - Date.now()) / 1000)) : 0;
      b.textContent = until ? text.replace('{t}', `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`) : text;
    };
    paint();
    if (until) banT = setInterval(paint, 500);
  }
  function netBanner(on) { banner(on ? '' : G.t("Connessione persa: provo a ricollegarmi…")); }
  function peer(m) {
    if (!N || m.seat === N.seat) return;
    if (N.players[m.seat]) N.players[m.seat].online = !!m.online;
    chatHead();
    const name = (N.players[m.seat] && N.players[m.seat].name) || G.t("L'avversario");
    if (m.online) { lastSnap = ''; banner(''); toast(G.t("{0} è di nuovo collegato.", [name])); return; }
    if (m.left) { banner(G.t("{0} ha lasciato la stanza.", [name])); return; }
    if (m.grace) banner(G.t("{0} si è disconnesso: ha {t} per rientrare, poi la partita è tua.", [name]), Date.now() + m.grace);
  }
  function endPanel(big, text) {
    stopWatching?.(); stopSync(); stopMirror(); D.stopClock(); banner('');
    if (U.closeModal) U.closeModal();
    const p = D.panel(`<div class="duelwrap dres dfinal"><div class="dbanner"><i class="drays" aria-hidden="true"></i><canvas class="demb big" data-emb="scudo" width="16" height="16" aria-hidden="true"></canvas><p class="duelrole">${G.t("Sfida online")}</p>
      <h2>${esc(big)}</h2></div><p class="dlead">${esc(text)}</p><div class="dfoot"><button type="button" class="btn primary" id="oEndMenu">${G.t("Menu")}</button></div></div>`);
    p.querySelector('#oEndMenu').addEventListener('click', () => leave());
  }
  function forfeit(m) {
    const name = (N && N.other() && N.other().name) || G.t("L'avversario");
    A.stinger('rankup');
    endPanel(G.t("Vittoria a tavolino"), m.why === 'left' ? G.t("{0} ha lasciato la partita: la vittoria è tua.", [name]) : G.t("{0} non è rientrato in tempo: la vittoria è tua.", [name]));
  }
  function lost() { endPanel(G.t("Connessione persa"), G.t("Non riesco a ricollegarmi al server. La partita è finita.")); }
  function roomClosed() { if (screen === 'lobby') { closeSession(); openMenu(G.t("La stanza è stata chiusa.")); } else endPanel(G.t("Stanza chiusa"), G.t("La stanza non esiste più.")); }
  function closeSession(leaveIt) {
    stopWatching?.(); stopSync(); stopMirror(); banner('');
    if (N) { N.close(leaveIt !== false); N = null; }
    screen = '';
    delete document.body.dataset.online;
    ['oChat', 'oChatBtn', 'oBubble'].forEach(id => { const e = $(id); if (e) e.remove(); });
    document.querySelectorAll('.oemote').forEach(e => e.remove());
  }
  function leave() {
    closeSession(true);
    if (M()) D.toTitle(); else D.closePanel();
  }
  // Ritorno al titolo dal menu della partita: si esce anche dalla stanza.
  G.bus.on('title', () => { if (N) closeSession(true); });
  // Chiudere la pagina è un abbandono: l'altro lo sa subito invece di aspettare 2 minuti.
  window.addEventListener('pagehide', e => { if (N && !e.persisted) N.close(true); });

  /* ---------- chat: emote animate, frasi pronte, messaggi ----------
     Un pulsante a sinistra con Bit animato apre un pannello a tre schede. Le emote (js/game/emotes.js) volano sullo schermo
     come nei giochi di carte online: le tue in basso, quelle dell'avversario in alto, con rimbalzo, scintille e un suono a 8 bit. */
  let unread = 0, muted = false, heard = 0, lastSay = 0, lastEmote = 0, tab = 'emo';
  const EMO_GAP = 2200;   // pausa tra due emote: niente raffiche
  // Stesso ritmo del server (LIMITS.chatGap): un messaggio troppo ravvicinato non parte e non compare come inviato.
  const canSay = () => { const now = Date.now(); if (now - lastSay < 900) { toast(G.t("Piano con i messaggi: aspetta un attimo.")); return false; } lastSay = now; return true; };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EMO = () => G.EMOTES || [];
  const emoName = k => { const e = EMO().find(x => x.k === k); return e ? G.t(e.n) : ''; };
  const emoCanvas = (k, cls) => `<canvas class="${cls || ''}" data-emote="${k}" width="24" height="24" aria-hidden="true"></canvas>`;

  // Un solo ciclo requestAnimationFrame disegna i fotogrammi di tutte le emote visibili; si ferma quando non ce ne sono.
  let raf = 0;
  function tick(now) {
    const list = document.querySelectorAll('canvas[data-emote]');
    if (!list.length) { raf = 0; return; }
    const still = calm();
    list.forEach(c => {
      if (c.closest('[hidden]')) return;
      const e = EMO().find(x => x.k === c.dataset.emote); if (!e) return;
      const t0 = +(c.dataset.t0 || (c.dataset.t0 = now)), f = still ? 0 : Math.floor((now - t0) * e.fps / 1000) % e.f;
      if (c._f === f) return;
      c._f = f; G.drawEmote(c.getContext('2d'), e.k, f);
    });
    raf = requestAnimationFrame(tick);
  }
  const animate = () => { if (!raf && G.drawEmote) raf = requestAnimationFrame(tick); };

  // Suoni a 8 bit, uno per emote (Web Audio di js/audio.js).
  const SFX = {
    gg: [[523, .07, 'square'], [659, .07, 'square'], [784, .12, 'square']],
    lol: [[760, .05, 'square'], [900, .05, 'square'], [760, .05, 'square'], [900, .05, 'square'], [1040, .08, 'square']],
    cry: [[620, .12, 'triangle'], [520, .12, 'triangle'], [400, .22, 'triangle']],
    rage: [[110, .12, 'sawtooth'], [95, .12, 'sawtooth'], [130, .18, 'sawtooth']],
    pwned: [[880, .05, 'square'], [220, .09, 'sawtooth'], [990, .05, 'square'], [180, .14, 'sawtooth']],
    cool: [[392, .1, 'sine'], [523, .16, 'sine']],
    think: [[440, .07, 'triangle'], [440, .07, 'triangle'], [660, .12, 'triangle']],
    fire: [[180, .1, 'sawtooth'], [240, .1, 'sawtooth'], [200, .16, 'sawtooth']],
  };
  const play = k => (SFX[k] || []).forEach(([f, d, w], i) => setTimeout(() => A.blip(f, d, w, .05), i * 85));

  // L'emote che vola: rimbalza, saltella, sprizza pixel e se ne va. side 'me' (in basso) o 'them' (in alto).
  function fly(k, side, who) {
    const host = document.createElement('div');
    host.className = 'oemote ' + side; host.setAttribute('role', 'status');
    host.setAttribute('aria-label', `${who}: ${emoName(k)}`);
    const sparks = Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + Math.random() * .4, r = 70 + Math.random() * 50;
      return `<i style="--dx:${Math.round(Math.cos(a) * r)}px;--dy:${Math.round(Math.sin(a) * r)}px;--c:${['#ffb000', '#5fd0e0', '#ee4f3a', '#e4ebec'][i % 4]}"></i>`;
    }).join('');
    host.innerHTML = `<div class="oeback"><span class="oering"></span><span class="oesparks">${sparks}</span></div>
      <div class="oepop"><div class="oebob">${emoCanvas(k, 'oecv')}</div><b class="oelab">${esc(emoName(k))}</b><small class="oewho">${esc(who)}</small></div>`;
    document.querySelectorAll('.oemote.' + side).forEach(x => x.remove());   // una alla volta per lato
    document.body.appendChild(host);
    animate(); play(k);
    setTimeout(() => host.remove(), calm() ? 2200 : 2700);
  }
  function sendEmote(k) {
    if (!N) return;
    const now = Date.now();
    if (now - lastEmote < EMO_GAP || now - lastSay < 900) return;
    lastEmote = lastSay = now;
    N.send({ t: 'emote', id: k });
    fly(k, 'me', mineName());
    line('me', mineName(), '', k);
    cooldown();
    open(false);
  }
  // Barra di ricarica sul pulsante: si svuota in EMO_GAP millisecondi (solo transform).
  function cooldown() {
    const bar = document.querySelector('#oChatBtn .ocool'); if (!bar) return;
    bar.classList.remove('run'); void bar.offsetWidth; bar.style.setProperty('--cd', EMO_GAP + 'ms'); bar.classList.add('run');
    document.querySelectorAll('.oemobtn').forEach(b => { b.disabled = true; });
    setTimeout(() => document.querySelectorAll('.oemobtn').forEach(b => { b.disabled = false; }), EMO_GAP);
  }

  function chatUI() {
    if ($('oChatBtn')) return;
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'oChatBtn'; b.className = 'ochatbtn'; b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'oChat');
    b.setAttribute('aria-label', G.t("Emote e chat"));
    b.innerHTML = `${emoCanvas('gg', 'ocbit')}<span class="oclab">${G.t("Emote")}</span><i class="obadge" hidden>0</i><span class="ocool" aria-hidden="true"></span>`;
    const box = document.createElement('section');
    box.id = 'oChat'; box.className = 'ochat'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', G.t("Emote e chat"));
    const tabBtn = (k, label) => `<button type="button" role="tab" class="otab" data-tab="${k}" id="oTab-${k}" aria-controls="oPane-${k}" aria-selected="${k === tab}">${label}${k === 'chat' ? '<i class="obadge" hidden>0</i>' : ''}</button>`;
    box.innerHTML = `<header class="ochead"><img class="ochav" id="oChatAv" alt=""><div class="ocwho"><b id="oChatWho">${G.t("Avversario")}</b><small id="oChatState">${G.t("in linea")}</small></div>
        <button type="button" class="ocicon omute" id="oMute" aria-pressed="false">${G.t("Silenzia")}</button><button type="button" class="ocicon" id="oChatX" aria-label="${G.t("Chiudi")}">✕</button></header>
      <div class="otabs" role="tablist" aria-label="${G.t("Emote e chat")}">${tabBtn('emo', G.t("Emote"))}${tabBtn('frasi', G.t("Frasi"))}${tabBtn('chat', G.t("Chat"))}</div>
      <div class="opane" role="tabpanel" id="oPane-emo" data-pane="emo"><div class="oemogrid">${EMO().map(e => `<button type="button" class="oemobtn" data-emo="${e.k}" aria-label="${esc(G.t(e.n))}">${emoCanvas(e.k)}<span>${esc(G.t(e.n))}</span></button>`).join('')}</div></div>
      <div class="opane" role="tabpanel" id="oPane-frasi" data-pane="frasi" hidden><div class="otaunts">${TAUNTS.map(([id, t]) => `<button type="button" data-taunt="${id}">${esc(G.t(t))}</button>`).join('')}</div></div>
      <div class="opane ochatpane" role="tabpanel" id="oPane-chat" data-pane="chat" hidden>
        <ol class="olog" id="oLog" aria-live="polite"><li class="osys">${G.t("Messaggi ed emote arrivano solo al tuo avversario. Sii sportivo.")}</li></ol>
        <form class="osay" id="oSay"><input id="oMsg" maxlength="80" autocomplete="off" placeholder="${G.t("Scrivi un messaggio")}" aria-label="${G.t("Messaggio")}"><button type="submit" class="ocsend" aria-label="${G.t("Invia")}">➤</button></form></div>`;
    document.body.append(b, box);
    b.addEventListener('click', () => open(box.hidden));
    $('oChatX').addEventListener('click', () => { open(false); b.focus(); });
    box.addEventListener('keydown', e => { if (e.key === 'Escape') { open(false); b.focus(); } });
    // Clic fuori dal pannello: si chiude, come un menu.
    document.addEventListener('pointerdown', e => { if (!box.hidden && !box.contains(e.target) && !b.contains(e.target)) open(false); }, true);
    box.querySelectorAll('.otab').forEach(t => t.addEventListener('click', () => showTab(t.dataset.tab)));
    box.querySelectorAll('[data-emo]').forEach(x => x.addEventListener('click', () => sendEmote(x.dataset.emo)));
    $('oMute').addEventListener('click', e => {
      muted = !muted; e.currentTarget.setAttribute('aria-pressed', String(muted)); e.currentTarget.textContent = muted ? G.t("Riattiva") : G.t("Silenzia");
      line('osys', '', muted ? G.t("Non vedrai messaggi ed emote dell'avversario.") : G.t("Vedi di nuovo messaggi ed emote dell'avversario."));
    });
    box.querySelectorAll('[data-taunt]').forEach(t => t.addEventListener('click', () => {
      if (!N || !canSay()) return;
      N.send({ t: 'taunt', id: t.dataset.taunt }); line('me', mineName(), tauntText(t.dataset.taunt)); A.blip(660, .04);
      t.classList.remove('sent'); void t.offsetWidth; t.classList.add('sent');
    }));
    $('oSay').addEventListener('submit', e => {
      e.preventDefault();
      const inp = $('oMsg'), txt = inp.value.replace(/\s+/g, ' ').trim().slice(0, 80);
      if (!txt || !N || !canSay()) return;
      N.send({ t: 'chat', text: txt }); line('me', mineName(), txt); inp.value = '';
    });
    chatHead(); animate();
  }
  function open(on) {
    const box = $('oChat'), b = $('oChatBtn'); if (!box || !b) return;
    box.hidden = !on; b.setAttribute('aria-expanded', String(on));
    if (on) { const bb = $('oBubble'); if (bb) bb.remove(); if (tab === 'chat') { unread = 0; badge(); } const l = $('oLog'); if (l) l.scrollTop = l.scrollHeight; animate(); }
  }
  function showTab(k) {
    tab = k;
    document.querySelectorAll('#oChat .otab').forEach(t => t.setAttribute('aria-selected', String(t.dataset.tab === k)));
    document.querySelectorAll('#oChat .opane').forEach(p => { p.hidden = p.dataset.pane !== k; });
    if (k === 'chat') { unread = 0; badge(); const l = $('oLog'); l.scrollTop = l.scrollHeight; setTimeout(() => { const i = $('oMsg'); if (i && !matchMedia('(pointer: coarse)').matches) i.focus(); }, 0); }
    animate();
  }
  const mineName = () => (N && N.players[N.seat] && N.players[N.seat].name) || G.t("Tu");
  function chatHead() {
    const w = $('oChatWho'), o = N && N.other(), av = $('oChatAv'), st = $('oChatState');
    if (w) w.textContent = o ? o.name : G.t("In attesa dell'avversario");
    if (av) { if (o) { av.src = D.avatar(embsOf(N.players)[1 - N.seat]); av.hidden = false; } else av.hidden = true; }
    if (st) { st.textContent = !o ? '' : o.online === false ? G.t("disconnesso") : G.t("in linea"); st.classList.toggle('off', !!o && o.online === false); }
  }
  function badge() {
    document.querySelectorAll('#oChatBtn .obadge, #oTab-chat .obadge').forEach(i => { i.hidden = !unread; i.textContent = unread > 9 ? '9+' : String(unread); });
  }
  function line(cls, who, text, emo) {
    const l = $('oLog'); if (!l) return;
    const li = document.createElement('li'); li.className = cls + (emo ? ' oemo' : '');
    li.innerHTML = (who ? `<b>${esc(who)}</b>` : '') + (emo ? `${emoCanvas(emo, 'olemo')}<span>${esc(emoName(emo))}</span>` : `<span>${esc(text)}</span>`);
    l.appendChild(li);
    while (l.children.length > 80) l.removeChild(l.children[1]);
    l.scrollTop = l.scrollHeight;
    if (emo) animate();
  }
  function chatIn(m) {
    if (muted || !N) return;
    const who = (N.players[m.from] && N.players[m.from].name) || G.t("L'avversario");
    if (m.t === 'emote') {
      if (!EMO().some(e => e.k === m.id)) return;
      heard++; line('them', who, '', m.id); fly(m.id, 'them', who);
      return;
    }
    const text = m.t === 'taunt' ? tauntText(m.id) : m.text;
    if (!text) return;
    line('them', who, text); heard++;
    A.blip(m.t === 'taunt' ? 300 : 560, .05, 'square', .04);
    const box = $('oChat');
    if (box && !box.hidden && tab === 'chat') return;
    unread++; badge();
    // Fumetto con lo stemma dell'avversario: si legge senza aprire la chat.
    const old = $('oBubble'); if (old) old.remove();
    const bub = document.createElement('div');
    bub.id = 'oBubble'; bub.className = 'obubble' + (m.t === 'taunt' ? ' taunt' : ''); bub.setAttribute('role', 'status');
    const e = embsOf(N.players)[m.from] || 'gru';
    bub.innerHTML = `<img src="${D.avatar(e)}" alt=""><div><b>${esc(who)}</b><span>${esc(text)}</span></div>`;
    bub.addEventListener('click', () => { bub.remove(); open(true); showTab('chat'); });
    document.body.appendChild(bub);
    setTimeout(() => bub.remove(), 4200);
  }
  function toast(text) {
    const t = document.createElement('div'); t.className = 'otoast'; t.setAttribute('role', 'status'); t.textContent = text;
    document.body.appendChild(t); setTimeout(() => t.remove(), 3000);
  }

  /* ---------- pulsante ONLINE nel titolo ---------- */
  const front = document.createElement('button');
  front.type = 'button'; front.className = 'btn onlinefront'; front.id = 'onlineFront'; front.textContent = G.t("ONLINE");
  front.addEventListener('click', () => { if (!N) openMenu(); });
  const anchor = $('duelFront') || $('helpBtn');
  if (anchor) anchor.after(front);
  // Link con ?room=CODICE: si apre il menu con il codice già scritto.
  const roomQ = /[?&]room=([A-Za-z0-9]{5})(?:&|$)/.exec(SEARCH);
  if (roomQ && !AUTO) setTimeout(() => openMenu(null, roomQ[1].toUpperCase()), 600);

  G.online = { open: openMenu, session: () => N };

  /* ---------- ?autotest=online ----------
     Da solo: il pulsante ONLINE apre il menu con «Crea stanza» ed «Entra con codice» (ONLINE OK).
     Con &server=...&bot=host oppure &bot=join&room=CODICE (tests/online-e2e.py apre due pagine): una partita intera tra due bot. */
  G.autoStops.online = async t => {
    const b = $('onlineFront');
    if (!b) { t.log('ONLINE ERRORE: manca il pulsante ONLINE'); return; }
    b.click(); await t.sleep(250);
    if (!$('oCreate') || !$('oJoin')) { t.log('ONLINE ERRORE: mancano Crea stanza ed Entra con codice'); return; }
    const bot = (/[?&]bot=(host|join)/.exec(SEARCH) || [])[1];
    if (!bot) { $('oBack').click(); await t.sleep(200); t.log($('oCreate') ? 'ONLINE ERRORE: il menu non si chiude' : 'ONLINE OK (menu con Crea stanza ed Entra con codice)'); return; }
    $('oName').value = bot === 'host' ? 'Bot Alba' : 'Bot Nico'; $('oName').dispatchEvent(new Event('input'));
    if (bot === 'host') $('oCreate').click();
    else { $('oCode').value = ((/[?&]room=([A-Za-z0-9]{5})/.exec(SEARCH) || [])[1] || '').toUpperCase(); $('oJoinF').requestSubmit(); }
    for (let i = 0; i < 150 && !(N && N.seat !== null); i++) await t.sleep(100);
    if (!N) { t.log('ONLINE ERRORE: ' + (($('oErr') || {}).textContent || 'collegamento non riuscito')); return; }
    t.log(`ONLINE ROOM ${N.code} seat ${N.seat}`);
    let guard = 0, final = null, placed = 0, rounds = 0, chatted = false;
    while (guard++ < 6000) {
      await t.sleep(120);
      if (!N && !final) { t.log('ONLINE ERRORE: sessione chiusa'); break; }
      const rd = $('oReady');
      if (rd && !rd.disabled && rd.getAttribute('aria-pressed') === 'false') { rd.click(); continue; }
      if (!chatted && N && N.phase === 'play') { chatted = true; N.send({ t: 'taunt', id: bot === 'host' ? 'firewall' : 'logs' }); setTimeout(() => sendEmote(bot === 'host' ? 'lol' : 'pwned'), 1200); }
      const mb = document.querySelector('#modal:not([hidden]) .sheetbtns .primary');
      if (mb) { mb.click(); continue; }
      if ($('dDeck')) { $('dDeck').click(); continue; }
      if ($('dNextRound')) { rounds++; $('dNextRound').click(); await t.sleep(200); continue; }
      if ($('dAgain')) { const mt = M(); final = { wins: mt.wins.slice(), rounds: mt.log.length, me: mt.me }; $('dMenu').click(); await t.sleep(400); break; }
      if ($('oEndMenu')) { t.log('ONLINE ERRORE: ' + ($('duel').textContent || '').replace(/\s+/g, ' ').slice(0, 160)); break; }
      const st = G.game.state(), mt = M();
      if (st.mode === 'plan' && st.enc && mt && mt.net) {
        if (mt.round % 2) {
          const enc = st.enc;
          for (const s of [...document.querySelectorAll('#hand .slot')]) {
            const p = s._ph.find(q => G.TURNS[enc.turn].ph.includes(q) && enc.result[q] === null && !enc.locked[q] && enc.placed[q].length < 2 && s._c.d.x.includes(enc.chain[q].k));
            if (p === undefined) continue;
            s.click(); document.querySelectorAll('.bslot')[p].click(); placed++;
          }
        }
        await t.sleep(700);   // l'attaccante vede le difese arrivare (sincronizzazione ogni mezzo secondo)
        $('advanceBtn').click(); await t.sleep(300); continue;
      }
      if (st.mode === 'debrief' && $('nextBtn') && (!$('duel') || $('duel').hidden)) { $('nextBtn').click(); await t.sleep(400); continue; }
    }
    const ok = final && Math.max(...final.wins) >= DU.win && !N && !M();
    t.log(ok ? `ONLINE MATCH OK (seat ${final.me}, round ${final.rounds}, punteggio ${final.wins.join('-')}, difese schierate ${placed}, risultati visti ${rounds}, messaggi ricevuti ${heard})` : `ONLINE ERRORE: final ${JSON.stringify(final)}, sessione ${!!N}`);
  };
})(window.SLC);
