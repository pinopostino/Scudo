/* Scudo, Sfida a due (docs/design/10-duel.md): attaccante contro difensore sullo stesso dispositivo, vince chi arriva a 3 round.
   Ogni round: l'attaccante compone la catena (una tecnica per fase, al massimo 2 riserve, budget) e bandisce 3 difese in 2 minuti;
   il difensore vede le carte bandite, sceglie 10 difese in 4 minuti leggendo gli indizi, poi gioca sul tavolo della campagna
   con un orologio per turno. Il difensore vince il round se spezza la catena: una fase bloccata senza riserva.
   Regole pure in js/duel-rules.js. Partite senza salvataggio (ephemeral), nessun XP, nessun obiettivo dell'Archivio.
   Si aggancia da js/hooks.js: G.campaign 'duel', G.hooks 'runIntro' / 'afterDebrief', G.bus 'mission:start' / 'turn' / 'phase' / 'mission:end',
   G.titleButton, G.autoStops.duel; più gli agganci "hook Scudo 3.0" del motore (S.enc.stop, altsStrict, scoutCap, foe.duel). */
(function (G) {
  const SEARCH = location.search, AUTO = /autotest/.test(SEARCH);
  if (/playtest/.test(SEARCH) || (G.prog && G.prog.playtest) || !G.campaign || !G.hooks || !G.duelRules || !G.DUEL) return;
  const S = G.st, K = G.k, U = G.ui, A = G.audio, R = G.duelRules, DU = G.DUEL;
  const $ = id => document.getElementById(id);
  const CAMP = 'duel';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ---------- le difese della sfida esistono solo nella sfida ---------- */
  const inDuel = () => !!S.run && S.run.camp === CAMP && S.mode !== 'title';
  const f0 = G.DEFS.filter;
  G.DEFS.filter = function (fn, th) { const r = f0.call(this, fn, th); return inDuel() ? r : Array.prototype.filter.call(r, x => !x.duel); };

  /* ---------- stato della partita ---------- */
  let M = null;
  const newMatch = names => ({ names, wins: [0, 0], round: 1, first: Math.random() < 0.5 ? 0 : 1, chain: [], res: {}, bans: [], log: [] });
  const atk = () => (M.first + M.round - 1) % 2, def = () => 1 - atk();
  const nm = i => esc(M.names[i]);

  /* ---------- schermo a tutto campo e orologio ---------- */
  function panel(html) {
    let p = $('duel');
    if (!p) { p = document.createElement('section'); p.id = 'duel'; p.className = 'duel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); document.body.appendChild(p); }
    p.innerHTML = html; p.hidden = false; p.scrollTop = 0;
    return p;
  }
  function closePanel() { const p = $('duel'); if (p) { p.hidden = true; p.innerHTML = ''; } stopClock(); }
  let clk = null;
  function stopClock() { if (clk) { clearInterval(clk.iv); document.removeEventListener('visibilitychange', clk.vis); clk.el && clk.el.remove(); clk = null; } }
  // Orologio: mm:ss, ultimi 10 secondi evidenziati, in pausa quando la pagina è nascosta. onEnd parte una volta sola.
  function clock(sec, host, onEnd, label) {
    stopClock();
    const el = document.createElement('div'); el.className = 'duelclock'; el.setAttribute('role', 'timer');
    (host || document.body).appendChild(el);
    const total = AUTO ? 1 : sec;
    const c = clk = { left: total, el, done: false, iv: 0, vis: null };
    const paint = () => {
      const s = Math.max(0, Math.ceil(c.left)), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      el.innerHTML = `${label ? `<span>${esc(label)}</span>` : ''}<b>${t}</b>`;
      el.classList.toggle('low', s <= 10);
      el.setAttribute('aria-label', G.t("Tempo rimasto: {0}", [t]));
    };
    let last = Date.now();
    c.vis = () => { last = Date.now(); };
    document.addEventListener('visibilitychange', c.vis);
    c.iv = setInterval(() => {
      const now = Date.now(), d = (now - last) / 1000; last = now;
      if (document.hidden) return;
      c.left -= d; paint();
      if (c.left <= 10 && c.left + d > 10 && !AUTO) A.blip(880, .05, 'square', .04);
      if (c.left <= 0 && !c.done) { c.done = true; stopClock(); onEnd(); }
    }, 250);
    paint();
    return c;
  }

  /* ---------- passaggio del dispositivo ---------- */
  function handOver(who, what) {
    return new Promise(res => {
      const p = panel(`<div class="duelpass"><p class="duelrole">${esc(what)}</p><h2>${G.t("Passa il dispositivo a {0}", [nm(who)])}</h2>
        <p>${who === atk() ? G.t("Il difensore non guarda lo schermo.") : G.t("L'attaccante non guarda lo schermo.")}</p>
        <button type="button" class="btn primary" id="duelReady">${G.t("Pronto")}</button></div>`);
      p.querySelector('#duelReady').addEventListener('click', () => { A.blip(520, .06); res(); });
      p.querySelector('#duelReady').focus();
    });
  }

  /* ---------- attaccante: catena, riserve, ban ---------- */
  const tName = k => G.T[k].n, tPlain = k => G.t(G.T[k].pl || G.T[k].n);
  function techBtn(k, on, why, extra) {
    const t = G.T[k];
    return `<button type="button" class="dtech${on ? '' : ' off'}" data-k="${k}"${on ? '' : ' aria-disabled="true"'} title="${esc(why || '')}">
      <span class="dti">${U.mini(t.i, tPlain(k))}</span><span class="dtn"><b>${esc(t.n)}</b><small>${t.id} · ${esc(tPlain(k))}</small><em>${esc(t.d)}</em></span>
      <span class="dtc">${R.cost(k)}</span>${extra || ''}</button>`;
  }
  function builder() {
    return new Promise(resolve => {
      let chain = [], res = {}, bans = [], step = 'chain', resAt = -1, done = false;
      const finish = () => { if (done) return; done = true; stopClock(); M.chain = chain; M.res = res; M.bans = bans; resolve(); };
      const timeout = () => { chain = R.autofill(chain, res, Math.random); bans = R.autoBans(bans, Math.random); finish(); };
      const left = () => DU.budget - R.spent(chain, res);
      function render() {
        if (done) return;
        const rows = G.PHASES.map((ph, p) => {
          const k = chain[p], cur = p === chain.length && step === 'chain';
          const head = `<div class="dphead"><b>${p + 1}</b><span>${ph}<small>${G.t(G.PHASE_PLAIN[p])}</small></span>${res[p] ? '<i class="dtwo" title="' + G.t("Riserva") + '">2</i>' : ''}</div>`;
          if (k) {
            const canRes = Object.keys(res).length < DU.maxRes && !res[p] && R.options(chain, p).some(o => R.canReserve(chain, res, p, o));
            return `<li class="dphase filled">${head}<div class="dpick"><button type="button" class="dchosen" data-back="${p}" title="${G.t("Cambia: si svuotano anche le fasi dopo")}">${U.mini(G.T[k].i, tPlain(k))} ${esc(tName(k))} <small>${R.cost(k)}</small></button>
              ${res[p] ? `<button type="button" class="dchosen res" data-unres="${p}" title="${G.t("Togli la riserva")}">${G.t("Riserva:")} ${esc(tName(res[p]))} <small>${R.cost(res[p])}</small></button>` : canRes && step === 'chain' ? `<button type="button" class="btn small" data-res="${p}">${G.t("+ Riserva")}</button>` : ''}</div>
              ${resAt === p ? `<div class="dopts">${R.options(chain, p).filter(o => o !== k).map(o => techBtn(o, R.canReserve(chain, res, p, o), R.canReserve(chain, res, p, o) ? '' : G.t("Budget insufficiente"))).join('')}</div>` : ''}</li>`;
          }
          if (!cur) return `<li class="dphase wait">${head}</li>`;
          return `<li class="dphase cur">${head}<div class="dopts">${R.options(chain, p).map(o => { const ok = R.canPick(chain, res, p, o); return techBtn(o, ok, ok ? '' : G.t("Con questa scelta il budget non basta per le fasi dopo")); }).join('')}</div></li>`;
        }).join('');
        const banList = step === 'bans' ? `<section class="dbans"><h3>${G.t("Bandisci 3 difese")}</h3><p>${G.t("Il difensore non potrà sceglierle in questo round. Puoi bandire quelle che servono davvero o bluffare.")}</p>
          <div class="dbangrid">${G.DEFS.map(d => d.k).map(k => { const d = G.D[k], on = bans.includes(k);
            return `<button type="button" class="dban${on ? ' on' : ''}" data-ban="${k}" aria-pressed="${on}">${U.mini(d.i, d.n)}<b>${esc(d.n)}</b><small>${G.t("Ferma:")} ${d.x.map(x => esc(tName(x))).join(', ')}</small></button>`; }).join('')}</div></section>` : '';
        const ready = chain.length === 7;
        const p = panel(`<div class="duelwrap"><header class="dtop"><div><p class="duelrole">${G.t("Attacco · round {0}", [M.round])}</p><h2>${nm(atk())}</h2></div>
            <div class="dbudget"><span>${G.t("Budget")}</span><b>${left()}</b><small>/ ${DU.budget}</small></div></header>
          <p class="dhelp">${step === 'chain' ? G.t("Scegli una tecnica per fase, in ordine. Ogni scelta apre solo alcune tecniche nella fase dopo. Puoi aggiungere fino a 2 riserve: il difensore vede dove sono.") : G.t("La catena è pronta. Ora scegli le 3 difese da bandire.")}</p>
          <ol class="dchain">${rows}</ol>${banList}
          <div class="dfoot">${step === 'chain' ? `<button type="button" class="btn primary" id="dNext"${ready ? '' : ' disabled'}>${G.t("Avanti: i ban")}</button>`
            : `<button type="button" class="btn" id="dBack">${G.t("Torna alla catena")}</button><button type="button" class="btn primary" id="dGo"${bans.length === DU.bans ? '' : ' disabled'}>${G.t("Conferma l'attacco")}</button>`}</div></div>`);
        if (clk && clk.el && !p.contains(clk.el)) p.prepend(clk.el);
        p.querySelectorAll('.dphase.cur .dtech:not(.off)').forEach(b => b.addEventListener('click', () => { chain.push(b.dataset.k); A.blip(520, .05); render(); }));
        p.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { const t = R.truncate(chain, res, +b.dataset.back); chain = t.chain; res = t.res; resAt = -1; step = 'chain'; A.blip(330, .05); render(); }));
        p.querySelectorAll('[data-res]').forEach(b => b.addEventListener('click', () => { resAt = resAt === +b.dataset.res ? -1 : +b.dataset.res; render(); }));
        p.querySelectorAll('[data-unres]').forEach(b => b.addEventListener('click', () => { delete res[b.dataset.unres]; render(); }));
        if (resAt >= 0) p.querySelectorAll(`.dphase:nth-child(${resAt + 1}) .dopts .dtech:not(.off)`).forEach(b => b.addEventListener('click', () => { res[resAt] = b.dataset.k; resAt = -1; A.blip(600, .05); render(); }));
        p.querySelectorAll('[data-ban]').forEach(b => b.addEventListener('click', () => {
          const k = b.dataset.ban;
          if (bans.includes(k)) bans = bans.filter(x => x !== k); else if (bans.length < DU.bans) bans.push(k); else return;
          A.blip(bans.includes(k) ? 420 : 330, .05); render();
        }));
        const nx = $('dNext'); if (nx) nx.addEventListener('click', () => { step = 'bans'; resAt = -1; render(); });
        const bk = $('dBack'); if (bk) bk.addEventListener('click', () => { step = 'chain'; render(); });
        const go = $('dGo'); if (go) go.addEventListener('click', finish);
      }
      render();
      clock(DU.clockAtk, $('duel'), timeout, G.t("Attacco"));
      render();
    });
  }

  /* ---------- difensore: carte bandite ---------- */
  function bannedScreen() {
    return new Promise(res => {
      const cards = M.bans.map(k => { const d = G.D[k]; return `<li>${U.mini(d.i, d.n)}<div><b>${esc(d.n)}</b><p>${esc(d.d)}</p><small>${G.t("Avrebbe fermato:")} ${d.x.map(x => esc(tName(x))).join(', ')}</small></div></li>`; }).join('');
      const p = panel(`<div class="duelwrap"><p class="duelrole">${G.t("Difesa · round {0}", [M.round])}</p><h2>${G.t("Carte bandite")}</h2>
        <p>${G.t("{0} ha bandito queste difese: in questo round non puoi sceglierle. Forse servivano davvero, forse è un bluff.", [nm(atk())])}</p>
        <ul class="dbanned">${cards}</ul><div class="dfoot"><button type="button" class="btn primary" id="dDeck">${G.t("Scegli il mazzo")}</button></div></div>`);
      p.querySelector('#dDeck').addEventListener('click', () => { closePanel(); res(); });
    });
  }

  /* ---------- l'avversario del round, costruito dalla catena ---------- */
  function foeOf() {
    const nres = Object.keys(M.res).length;
    return {
      k: 'nottola', duel: true, scene: 'valdoria', city: G.t("Round {0}", [M.round]), site: G.t("Sfida a due"), n: M.names[atk()], tag: G.t("Attaccante"),
      goal: 0, reserves: nres, intel: 0, hide: [0, 1, 2, 3, 4, 5, 6], phases: [0, 1, 2, 3, 4, 5, 6],
      pool: G.TECH.map(l => l.map(t => t.k)),
      brief: G.t("{0} ha costruito una catena d'attacco di sette fasi{1}. Leggi gli indizi, scegli 10 difese e spezza la catena: basta una fase bloccata senza riserva.", [M.names[atk()], nres ? G.t(" con {0} riserve", [nres]) : '']),
      cut: [[], [], []], after: '', real: { t: G.t("Sfida a due"), d: '', l: '' },
    };
  }
  function setupRun() {
    const foes = G.campaign.get(CAMP).foes;
    foes[0] = foeOf();
    S.run.enc = 0; S.run.flags = {}; S.run.lives = S.run.maxLives; S.run.jokers = [];
    // Le finestre «Nuova regola» della campagna non servono: il riquadro degli indizi spiega riserve e analisi della sfida.
    S.run.seen.reserves = true; S.run.seen.hidden = true;
    S.run.coll = R.allowedDefs(M.bans).map(k => K.newCard(k));
    S.run.deck = [];
    document.body.dataset.duel = '1';
  }
  // La cutscene della missione non serve: il round parte dal briefing.
  function skipCut() { const play = G.cut.play; G.cut.play = () => { G.cut.play = play; return Promise.resolve(); }; }
  async function roundSetup() {
    await handOver(atk(), G.t("Round {0} · attacca {1}", [M.round, M.names[atk()]]));
    await builder();
    await handOver(def(), G.t("Round {0} · difende {1}", [M.round, M.names[def()]]));
    await bannedScreen();
    setupRun();
    skipCut();
  }

  /* ---------- briefing del difensore: indizi, riserve, orologio del mazzo ---------- */
  const clueRows = () => G.PHASES.map((ph, p) => `<li><b>${p + 1}</b><span>${ph}</span><p>${esc(G.T[M.chain[p]].ind || '')}</p>${M.res[p] ? `<i class="dtwo" title="${G.t("In questa fase l'attaccante ha una riserva: servono due difese diverse")}">2</i>` : ''}</li>`).join('');
  const openPrep = K.openPrep;
  K.openPrep = function () {
    openPrep.apply(this, arguments);
    if (!inDuel()) return;
    K.el.eyebrow.textContent = G.t("Round {0} · difende {1}", [M.round, M.names[def()]]);
    S.prepSel.clear();
    const all = K.el.prep.querySelector('.dtab[data-view="all"]'); if (all) all.click();
    const box = document.createElement('section');
    box.className = 'dclues';
    box.innerHTML = `<h2>${G.t("Indizi sull'attacco di {0}", [nm(atk())])}</h2><p>${G.t("Quello che il SOC vede in ogni fase. Il «2» indica una riserva: lì servono due difese diverse. Durante la partita hai 2 analisi per scoprire una carta.")}</p><ol>${clueRows()}</ol>
      <p class="dbannedline"><strong>${G.t("Bandite:")}</strong> ${M.bans.map(k => esc(G.D[k].n)).join(', ')}</p>`;
    const brief = K.el.prep.querySelector('.brief');
    if (brief) brief.parentNode.insertBefore(box, brief);
    clock(DU.clockDeck, document.body, () => {
      if (!inDuel() || S.mode !== 'prep') return;
      const keys = R.deckFill(S.run.coll.map(c => c.d.k), [...S.prepSel].map(c => c.d.k), Math.random);
      S.prepSel.clear(); S.run.coll.forEach(c => { if (keys.includes(c.d.k)) S.prepSel.add(c); });
      const go = $('prepGo'); if (go) { go.disabled = false; go.click(); }
    }, G.t("Mazzo"));
  };

  /* ---------- in partita ---------- */
  G.bus.on('run:start', e => { if (e.camp !== CAMP) delete document.body.dataset.duel; });
  // Ritorno al titolo a sfida in corso (menu della partita): niente orologi o pannelli rimasti aperti.
  G.bus.on('title', () => { stopClock(); const p = $('duel'); if (p) { p.hidden = true; p.innerHTML = ''; } delete document.body.dataset.duel; M = null; busy = false; });
  G.bus.on('mission:start', e => {
    if (e.camp !== CAMP) return;
    stopClock();
    const st = e.st;
    st.chain = M.chain.map(k => G.T[k]);
    st.alts = M.chain.map((_, p) => M.res[p] || null);
    st.altsStrict = true; st.scoutCap = DU.scouts; st.freeScouts = 0;
    e.intel.length = 0;
    e.notes.push(G.t("Sfida a due: spezza la catena in una fase senza riserva. Hai {0} analisi gratuite.", [DU.scouts]));
  });
  function paintTable() {
    K.cols.forEach((c, p) => {
      let two = c.el.querySelector('.dtwo');
      if (M.res[p] && !two) { two = document.createElement('i'); two.className = 'dtwo'; two.textContent = '2'; two.title = G.t("Riserva: servono due difese diverse"); c.el.appendChild(two); }
      // Sotto ogni carta coperta l'indizio della sua fase (testo intero nel title); una carta scoperta mostra già la tecnica.
      if (!S.enc.revealed[p] && c.possic) { const ind = esc(G.T[M.chain[p]].ind || ''); c.possic.innerHTML = `<span class="dclue" title="${ind}">${ind}</span>`; }
    });
  }
  G.bus.on('turn', ({ t }) => {
    if (!inDuel() || !M) return;
    S.enc.freeScouts = Math.max(0, DU.scouts - (S.enc.scoutsUsed || 0));   // le analisi della sfida sono gratuite, al massimo 2 per round
    paintTable();
    const n = G.TURNS[t].ph.length;
    clock(DU.clockPhase * n, document.body, () => { if (inDuel() && S.mode === 'plan' && S.enc.turn === t) K.advance(); }, G.t("Turno {0}", [t + 1]));
  });
  G.bus.on('scout', () => { if (inDuel() && S.enc) S.enc.freeScouts = Math.max(0, DU.scouts - (S.enc.scoutsUsed || 0)); });
  G.bus.on('phase', e => { if (inDuel() && e.ok && S.enc) S.enc.stop = true; });
  G.bus.on('mission:end', e => {
    if (e.camp !== CAMP) return;
    stopClock();
    const dw = e.win;
    M.wins[dw ? def() : atk()]++;
    M.log.push({ round: M.round, atk: atk(), defWon: dw });
    let n = 0;
    const iv = setInterval(() => { const b = $('nextBtn'); if (b || ++n > 60) { clearInterval(iv); if (b) b.textContent = G.t("Risultato del round"); } }, 100);
  });

  /* ---------- risultato del round e della partita ---------- */
  function roundResult() {
    return new Promise(res => {
      const last = M.log[M.log.length - 1], winner = last.defWon ? def() : atk();
      const lines = G.PHASES.map((ph, p) => {
        const l = (S.enc.log || []).find(x => x.p === p);
        const st = !l ? G.t("non giocata") : l.ok ? G.t("bloccata da {0}", [l.by.join(' + ')]) : G.t("passata");
        return `<li class="${l && l.ok ? 'ok' : l ? 'ko' : ''}"><b>${p + 1}</b><span>${esc(tName(M.chain[p]))}${M.res[p] ? ` <em>${G.t("riserva: {0}", [esc(tName(M.res[p]))])}</em>` : ''}</span><small>${st}</small></li>`;
      }).join('');
      const over = M.wins[0] >= DU.win || M.wins[1] >= DU.win || M.round >= DU.rounds;
      const p = panel(`<div class="duelwrap dres"><p class="duelrole">${G.t("Round {0}", [M.round])}</p>
        <h2>${last.defWon ? G.t("{0} spezza la catena!", [nm(winner)]) : G.t("{0} arriva all'obiettivo!", [nm(winner)])}</h2>
        <p class="dscore"><span>${nm(0)}</span><b>${M.wins[0]} – ${M.wins[1]}</b><span>${nm(1)}</span></p>
        <h3>${G.t("La catena di {0}", [nm(atk())])}</h3><ol class="dreveal">${lines}</ol>
        <div class="dfoot"><button type="button" class="btn primary" id="dNextRound">${over ? G.t("Risultato finale") : G.t("Round successivo")}</button></div></div>`);
      p.querySelector('#dNextRound').addEventListener('click', () => res(over));
    });
  }
  function matchResult() {
    return new Promise(res => {
      const w = M.wins[0] === M.wins[1] ? -1 : M.wins[0] > M.wins[1] ? 0 : 1;
      const p = panel(`<div class="duelwrap dres dfinal"><p class="duelrole">${G.t("Sfida a due")}</p>
        <h2>${w < 0 ? G.t("Pareggio") : G.t("Vince {0}!", [nm(w)])}</h2>
        <p class="dscore"><span>${nm(0)}</span><b>${M.wins[0]} – ${M.wins[1]}</b><span>${nm(1)}</span></p>
        <div class="dfoot"><button type="button" class="btn" id="dMenu">${G.t("Menu")}</button><button type="button" class="btn primary" id="dAgain">${G.t("Rivincita")}</button></div></div>`);
      p.querySelector('#dMenu').addEventListener('click', () => res(false));
      p.querySelector('#dAgain').addEventListener('click', () => res(true));
    });
  }
  function toTitle() {
    closePanel(); delete document.body.dataset.duel; M = null;
    G.campaign.use('act1');
    G.game.title();
  }

  /* ---------- avvio ---------- */
  function askNames() {
    return new Promise(res => {
      const p = panel(`<div class="duelwrap dstart"><p class="duelrole">${G.t("Sfida a due")}</p><h2>${G.t("Attaccante contro difensore")}</h2>
        <p>${G.t("Due giocatori, un solo dispositivo. A ogni round uno costruisce l'attacco e l'altro lo difende, poi i ruoli si invertono. Vince chi arriva per primo a 3 round. Chi attacca per primo lo decide il gioco.")}</p>
        <label>${G.t("Giocatore 1")}<input id="dN1" maxlength="16" autocomplete="off" placeholder="${G.t("Giocatore 1")}"></label>
        <label>${G.t("Giocatore 2")}<input id="dN2" maxlength="16" autocomplete="off" placeholder="${G.t("Giocatore 2")}"></label>
        <div class="dfoot"><button type="button" class="btn" id="dCancel">${G.t("Indietro")}</button><button type="button" class="btn primary" id="dStart">${G.t("Inizia la sfida")}</button></div></div>`);
      p.querySelector('#dCancel').addEventListener('click', () => { closePanel(); res(null); });
      p.querySelector('#dStart').addEventListener('click', () => res([($('dN1').value || '').trim() || G.t("Giocatore 1"), ($('dN2').value || '').trim() || G.t("Giocatore 2")]));
    });
  }
  async function begin(names) {
    U.closeModal();
    names = names || await askNames();
    if (!names) return;
    M = newMatch(names);
    G.cut.closeTitle();
    G.campaign.register(CAMP, { foes: [foeOf0()], city: [G.campaign.get('act1').city[0].slice()], story: {} });
    G.game.newRun({ camp: CAMP, neutral: true, ephemeral: true });
  }
  const foeOf0 = () => Object.assign({}, G.campaign.get('act1').foes[0]);
  G.hooks.add('runIntro', async ctx => {
    if (ctx.camp !== CAMP) return false;
    await roundSetup();
    return true;
  });
  let busy = false;   // un solo passaggio di round alla volta, anche se il resoconto riceve due clic
  G.hooks.add('afterDebrief', async ctx => {
    if (ctx.camp !== CAMP) return false;
    if (busy) return true;
    busy = true;
    try { await nextRound(); } finally { busy = false; }
    return true;
  });
  async function nextRound() {
    const over = await roundResult();
    if (over) {
      const again = await matchResult();
      if (!again) { toTitle(); return; }
      const names = M.names.slice();
      M = newMatch(names);
    } else M.round++;
    await roundSetup();
    closePanel();
    K.enterMission();
  }
  G.titleButton('duelBtn', G.t("Sfida a due"), () => begin());
  const help = $('helpBtn'), front = document.createElement('button');
  front.type = 'button'; front.className = 'btn duelfront'; front.id = 'duelFront'; front.textContent = G.t("Sfida a due");
  front.addEventListener('click', () => begin());
  if (help) help.after(front);

  G.duel = { begin, state: () => M };

  /* ---------- ?autotest=duel: una partita intera, scelte a caso allo scadere degli orologi (1 secondo in autotest) ---------- */
  G.autoStops.duel = async t => {
    begin([G.t("Giocatore 1"), G.t("Giocatore 2")]);
    let guard = 0, final = null, seenRes = 0, placed = 0;
    while (guard++ < 4000) {
      await t.sleep(120);
      const mb = document.querySelector('#modal:not([hidden]) .sheetbtns .primary');
      if (mb) { mb.click(); continue; }
      if ($('duelReady')) { $('duelReady').click(); continue; }
      if ($('dDeck')) { $('dDeck').click(); continue; }
      if ($('dNextRound')) {
        if (seenRes !== M.round) {
          seenRes = M.round;
          const l = M.log[M.log.length - 1];
          t.log(`DUEL round ${l.round}: attacca ${M.names[l.atk]}, catena ${M.chain.join('>')}, riserve ${JSON.stringify(M.res)}, ban ${M.bans.join(',')}, ${l.defWon ? 'catena spezzata' : 'obiettivo raggiunto'}, punteggio ${M.wins.join('-')}`);
        }
        $('dNextRound').click(); continue;
      }
      if ($('dAgain')) { final = { wins: M.wins.slice(), rounds: M.log.length }; $('dMenu').click(); await t.sleep(400); break; }
      const st = G.game.state();
      if (st.mode === 'plan' && st.enc && inDuel()) {
        // Un difensore attento a metà: schiera le carte che fermano la tecnica, ma solo nei round dispari, così vincono tutti e due i ruoli.
        if (M.round % 2) {
          const enc = st.enc;
          for (const s of [...document.querySelectorAll('#hand .slot')]) {
            const p = s._ph.find(q => G.TURNS[enc.turn].ph.includes(q) && enc.result[q] === null && !enc.locked[q] && enc.placed[q].length < 2 && s._c.d.x.includes(enc.chain[q].k));
            if (p === undefined) continue;
            s.click(); document.querySelectorAll('.bslot')[p].click(); placed++;
          }
        }
        $('advanceBtn').click(); await t.sleep(300); continue;
      }
      if (st.mode === 'debrief' && $('nextBtn') && (!$('duel') || $('duel').hidden)) { $('nextBtn').click(); await t.sleep(400); continue; }
    }
    const ok = final && Math.max(...final.wins) >= DU.win && !M && G.campaign.current !== CAMP && !document.body.dataset.duel && !G.DEFS.filter(d => d.duel).length;
    t.log(ok ? `DUEL OK (round ${final.rounds}, punteggio ${final.wins.join('-')}, difese schierate ${placed})` : `DUEL ERRORE: final ${JSON.stringify(final)}, campagna ${G.campaign.current}, M ${!!M}`);
  };
})(window.SLC);
