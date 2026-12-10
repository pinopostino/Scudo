/* Scudo, Sfida a due (docs/design/10-duel.md): attaccante contro difensore sullo stesso dispositivo, vince chi arriva a 3 round.
   Ogni round: l'attaccante compone la catena (una tecnica per fase, al massimo 2 riserve, budget) e bandisce 3 difese in 2 minuti;
   il difensore vede le carte bandite, sceglie 10 difese in 4 minuti leggendo gli indizi, poi gioca sul tavolo della campagna
   con un orologio per turno. Il difensore vince il round se blocca la fase 7 e un'altra fase, oppure 4 fasi (R.defenderWins, numeri in G.DUEL).
   Regole pure in js/duel-rules.js. Partite senza salvataggio (ephemeral), nessun XP, nessun obiettivo dell'Archivio.
   Si aggancia da js/hooks.js: G.campaign 'duel', G.hooks 'runIntro' / 'afterDebrief', G.bus 'mission:start' / 'turn' / 'phase' / 'mission:end',
   G.titleButton, G.autoStops.duel; più gli agganci "hook Scudo 3.0" del motore (altsStrict, scoutCap, foe.duel; S.enc.stop resta nel motore ma la sfida non lo usa più). */
(function (G) {
  const SEARCH = location.search, AUTO = /autotest/.test(SEARCH);
  if (/playtest/.test(SEARCH) || (G.prog && G.prog.playtest) || !G.campaign || !G.hooks || !G.duelRules || !G.DUEL) return;
  const S = G.st, K = G.k, U = G.ui, A = G.audio, R = G.duelRules, DU = G.DUEL;
  const $ = id => document.getElementById(id);
  const CAMP = 'duel';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  /* ---------- le difese della sfida esistono solo nella sfida ---------- */
  // Online (js/game/online.js) l'attaccante gioca solo nei pannelli, senza partita sul tavolo: la sfida è in corso lo stesso.
  const inDuel = () => (!!S.run && S.run.camp === CAMP && S.mode !== 'title') || !!(M && M.net);
  const f0 = G.DEFS.filter;
  G.DEFS.filter = function (fn, th) { const r = f0.call(this, fn, th); return inDuel() ? r : Array.prototype.filter.call(r, x => !x.duel); };

  /* ---------- stato della partita ---------- */
  let M = null;
  const newMatch = (names, embs) => ({ names, embs: embs || ['ryvex', 'gru'], wins: [0, 0], round: 1, first: Math.random() < 0.5 ? 0 : 1, chain: [], res: {}, bans: [], log: [] });
  const atk = () => (M.first + M.round - 1) % 2, def = () => 1 - atk();
  const nm = i => esc(M.names[i]);

  /* ---------- schermo a tutto campo e orologio ---------- */
  // side: 'atk' (sfondo rosso), 'def' (sfondo blu) o vuoto (neutro, giallo): lo sfondo dice a colpo d'occhio chi deve guardare lo schermo.
  function panel(html, side) {
    let p = $('duel');
    if (!p) { p = document.createElement('section'); p.id = 'duel'; p.className = 'duel'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); document.body.appendChild(p); }
    p.innerHTML = html; p.hidden = false; p.scrollTop = 0;
    p.dataset.side = side || '';
    p.querySelectorAll('canvas[data-emb]').forEach(c => G.drawEmblem(c.getContext('2d'), c.dataset.emb));
    return p;
  }
  // Emblema in pixel: la nottola per l'attacco, lo scudo per la difesa (G.EMBLEMS).
  const emb = (side, cls) => `<canvas class="demb${cls ? ' ' + cls : ''}" data-emb="${side === 'atk' ? 'nottola' : 'scudo'}" width="16" height="16" aria-hidden="true"></canvas>`;
  // Stemma scelto da un giocatore come immagine (non canvas: il tabellone viene ridisegnato con innerHTML in più schermate).
  const avURL = {};
  const avatar = k => { if (!avURL[k]) { const c = document.createElement('canvas'); c.width = c.height = 16; G.drawEmblem(c.getContext('2d'), k); avURL[k] = c.toDataURL(); } return avURL[k]; };
  // Tabellone: i due nomi, i round vinti come tacche (primo a DU.win) e il round in corso.
  function scoreBar() {
    const pipsOf = i => Array.from({ length: DU.win }, (_, j) => `<i class="${j < M.wins[i] ? 'won' : ''}"></i>`).join('');
    const who = i => `<span class="dsbn${i === atk() ? ' isatk' : ' isdef'}"><span class="dsbid"><img class="davs" src="${avatar(M.embs[i])}" alt=""><b>${nm(i)}</b></span><small>${i === atk() ? G.t("Attacca") : G.t("Difende")}</small><span class="dsbp" aria-label="${G.t("Round vinti: {0}", [M.wins[i]])}">${pipsOf(i)}</span></span>`;
    return `<div class="dsb">${who(0)}<span class="dsbr">${G.t("Round")}<b>${M.round}</b></span>${who(1)}</div>`;
  }
  // Fila di carte blu bandite con il timbro (montate da mountCards).
  const banCards = (cls) => M.bans.map(k => `<figure class="dbanc on ${cls || ''}" data-blue="${k}"><b class="dstamp">${G.t("BANDITA")}</b></figure>`).join('');
  function closePanel() { const p = $('duel'); if (p) { p.hidden = true; p.innerHTML = ''; } stopClock(); }
  let clk = null;
  // Bordi rossi negli ultimi 10 secondi: un elemento proprio, non body::after (lo usa il tema «Fosfori verdi»).
  function lowEdge(on) {
    let v = document.getElementById('duelLow');
    if (on && !v) { v = document.createElement('div'); v.id = 'duelLow'; v.className = 'duellow'; v.setAttribute('aria-hidden', 'true'); document.body.appendChild(v); }
    if (!on && v) v.remove();
  }
  function stopClock() { lowEdge(false); if (clk) { clearInterval(clk.iv); document.removeEventListener('visibilitychange', clk.vis); clk.el && clk.el.remove(); clk = null; } }
  // Orologio: mm:ss, ultimi 10 secondi evidenziati, in pausa quando la pagina è nascosta. onEnd parte una volta sola.
  function clock(sec, host, onEnd, label) {
    stopClock();
    const el = document.createElement('div'); el.className = 'duelclock' + (host && host !== document.body ? '' : ' ontable'); el.setAttribute('role', 'timer');   // sul tavolo e nel mazzo: in alto a destra, lontano dal menu e dal titolo
    (host || document.body).appendChild(el);
    const total = AUTO ? 1 : sec;
    const c = clk = { left: total, el, done: false, iv: 0, vis: null };
    if (M && M.net) M.net.clock(label, total);   // online: l'altro giocatore vede lo stesso orologio
    const paint = () => {
      const s = Math.max(0, Math.ceil(c.left)), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      el.innerHTML = `${label ? `<span>${esc(label)}</span>` : ''}<b>${t}</b>`;
      el.classList.toggle('low', s <= 10);
      lowEdge(s <= 10 && s > 0);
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
      const side = who === atk() ? 'atk' : 'def';
      const p = panel(`<div class="duelpass">${scoreBar()}<span class="dring">${emb(side, 'big')}</span><p class="duelrole">${esc(what)}</p><h2>${G.t("Passa il dispositivo a {0}", [nm(who)])}</h2>
        <p>${who === atk() ? G.t("Il difensore non guarda lo schermo.") : G.t("L'attaccante non guarda lo schermo.")}</p>
        <button type="button" class="btn primary" id="duelReady">${G.t("Pronto")}</button></div>`, side);
      p.querySelector('#duelReady').addEventListener('click', () => { A.blip(520, .06); res(); });
      p.querySelector('#duelReady').focus();
    });
  }

  /* ---------- attaccante: catena, riserve, ban ----------
     Si gioca con le carte vere: in alto la catena (7 carte rosse piccole), al centro le carte rosse della fase scelta,
     poi le carte blu delle difese da bandire. Le carte nascono vuote nel markup e U.redEl / U.blueEl le riempiono. */
  const tName = k => G.T[k].n, tPlain = k => G.t(G.T[k].pl || G.T[k].n);
  function redCard(k) { const s = U.redEl(G.T[k].p); U.paintRed(s, G.T[k]); s.classList.remove('down'); s.setAttribute('aria-label', G.T[k].n); return s; }
  function mountCards(root) {
    root.querySelectorAll('[data-red]').forEach(h => { const s = redCard(h.dataset.red); if (h.dataset.still) s.tabIndex = -1; h.prepend(s); });
    root.querySelectorAll('[data-blue]').forEach(h => h.prepend(U.blueEl(K.newCard(h.dataset.blue), { stops: true })));
  }
  const pips = (spent, left) => Array.from({ length: DU.budget }, (_, i) => `<i class="${i < spent ? 'used' : i < DU.budget - left ? '' : 'free'}"></i>`).join('');
  function builder() {
    return new Promise(resolve => {
      let chain = [], res = {}, bans = [], step = 'chain', focus = 0, fresh = -1, done = false;
      const finish = () => { if (done) return; done = true; stopClock(); M.chain = chain; M.res = res; M.bans = bans; resolve(); };
      const timeout = () => { chain = R.autofill(chain, res, Math.random); bans = R.autoBans(bans, Math.random); finish(); };
      const left = () => DU.budget - R.spent(chain, res);
      const resLeft = () => DU.maxRes - Object.keys(res).length;
      // riserva in una fase già scelta: si può anche sostituire quella che c'è
      const canRes = (p, k) => { const r = Object.assign({}, res); delete r[p]; return R.canReserve(chain, r, p, k); };
      function strip() {
        return G.PHASES.map((ph, p) => {
          const k = chain[p], st = k ? 'filled' : p === chain.length && step === 'chain' ? 'cur' : 'wait';
          return `<li class="dsl ${st}${p === focus && step === 'chain' ? ' focus' : ''}${p === fresh ? ' dnew' : ''}">
            <button type="button" class="dslb" data-slot="${p}"${k || st === 'cur' ? '' : ' disabled'} aria-label="${G.t("Fase {0}", [p + 1])}${k ? ': ' + esc(tName(k)) : ''}">
              <span class="dsn">${p + 1}</span>${k ? `<span class="dmini" data-red="${k}" data-still="1"></span>` : `<span class="dhole"><b>${p + 1}</b></span>`}
              ${res[p] ? `<span class="dmini dres" data-red="${res[p]}" data-still="1" title="${G.t("Riserva: {0}", [esc(tName(res[p]))])}"></span><i class="dtwo">2</i>` : ''}</button>
            <small>${ph}</small></li>`;
        }).join('');
      }
      // Quante difese possono ancora fermare ogni tecnica della catena, ban compresi: a 0 la fase è imparabile.
      // Insegna il punto singolo di rottura e mostra la mossa forte (bandire tutte le difese di una tecnica).
      function cover() {
        return `<ol class="dcover" aria-label="${G.t("Difese che possono ancora fermare la tua catena")}">${chain.map((t, p) => {
          const c = R.cover(t, res[p], bans), dead = c.left === 0;
          return `<li class="${dead ? 'dead' : c.pairs === 1 ? 'thin' : ''}"><b>${p + 1}</b><span class="dcvi">${U.mini(G.T[t].i, tName(t))}</span><small>${dead ? G.t("IMPARABILE") : c.left === 1 ? G.t("1 difesa") : G.t("{0} difese", [c.left])}</small></li>`;
        }).join('')}</ol><p class="dhelp dcovhelp">${G.t("Se bandisci tutte le difese che fermano una tua tecnica, quella fase diventa imparabile. La fase 7 imparabile costringe il difensore a bloccarne {0}.", [DU.winBlocks])}</p>`;
      }
      function stage() {
        if (step === 'bans') {
          const hits = new Set(chain.concat(Object.values(res)));
          const all = G.DEFS.map(d => d.k), mine = all.filter(k => G.D[k].x.some(x => hits.has(x)));
          const order = mine.concat(all.filter(k => !mine.includes(k)));
          return `<section class="dstage"><div class="dsthead"><h3>${G.t("Bandisci 3 difese")}</h3><b class="dcount">${bans.length}/${DU.bans}</b></div>
            <p class="dhelp">${G.t("Il difensore non potrà sceglierle in questo round. Puoi bandire quelle che servono davvero o bluffare.")} ${G.t("Prima ci sono le difese che fermano la tua catena.")}</p>
            ${cover()}
            <div class="dbangrid">${order.map(k => `<div class="dbanc${bans.includes(k) ? ' on' : ''}${mine.includes(k) ? ' hit' : ''}" data-blue="${k}" data-ban="${k}">
              ${mine.includes(k) ? `<span class="dhit">${G.t("Ferma la tua catena")}</span>` : ''}<b class="dstamp">${G.t("BANDITA")}</b></div>`).join('')}</div></section>`;
        }
        if (focus < 0 || focus >= 7) {
          return `<section class="dstage ddone"><h3>${G.t("La catena è completa")}</h3>
            <p class="dhelp">${G.t("Tocca una carta della catena per cambiarla o per aggiungere una riserva (te ne restano {0}).", [resLeft()])}</p></section>`;
        }
        const p = focus, k = chain[p], opts = R.options(chain, p);
        const head = `<div class="dsthead"><span class="dphn">${p + 1}</span><h3>${G.PHASES[p]}<small>${G.t(G.PHASE_PLAIN[p])}</small></h3></div>`;
        if (!k) {
          return `<section class="dstage">${head}<p class="dhelp">${p ? G.t("Queste sono le tecniche che la tua scelta precedente rende possibili. Il numero giallo è il costo.") : G.t("Scegli una tecnica per fase, in ordine. Ogni scelta apre solo alcune tecniche nella fase dopo. Il numero giallo è il costo.")}</p>
            <div class="dopts">${opts.map(o => { const ok = R.canPick(chain, res, p, o);
              return `<div class="dopt${ok ? '' : ' off'}" data-red="${o}" data-pick="${o}"><span class="dcost">${R.cost(o)}</span><p>${esc(G.T[o].d)}</p>${ok ? '' : `<small class="dwhy">${G.t("Con questa scelta il budget non basta per le fasi dopo")}</small>`}</div>`; }).join('')}</div></section>`;
        }
        return `<section class="dstage">${head}<p class="dhelp">${G.t("Fase già scelta. Tocca un'altra carta per metterla come riserva: se il difensore blocca la prima, l'attacco prova questa (riserve rimaste: {0}).", [resLeft() + (res[p] ? 1 : 0)])}</p>
          <div class="dopts">${opts.map(o => {
            if (o === k) return `<div class="dopt chosen" data-red="${o}" data-still="1"><span class="dcost">${R.cost(o)}</span><span class="dtag">${G.t("Scelta")}</span></div>`;
            if (o === res[p]) return `<div class="dopt isres" data-red="${o}" data-unres="${p}"><span class="dcost">${R.cost(o)}</span><span class="dtag">${G.t("Riserva")}</span><small class="dwhy">${G.t("Tocca per toglierla")}</small></div>`;
            const ok = canRes(p, o);
            return `<div class="dopt${ok ? '' : ' off'}" data-red="${o}" data-reserve="${o}"><span class="dcost">${R.cost(o)}</span><p>${esc(G.T[o].d)}</p>${ok ? '' : `<small class="dwhy">${resLeft() || res[p] ? G.t("Budget insufficiente") : G.t("Hai già 2 riserve")}</small>`}</div>`; }).join('')}</div>
          <div class="dfoot left"><button type="button" class="btn small" data-back="${p}">${G.t("Cambia la scelta (si svuotano le fasi dopo)")}</button>
            ${chain.length < 7 ? `<button type="button" class="btn small" id="dResume">${G.t("Torna alla fase {0}", [chain.length + 1])}</button>` : ''}</div></section>`;
      }
      function render() {
        if (done) return;
        const spent = R.spent(chain, res), ready = chain.length === 7;
        const p = panel(`<div class="duelwrap datk">${scoreBar()}<header class="dtop">${emb('atk')}<div><p class="duelrole">${M.label ? esc(M.label) : G.t("Attacco · round {0}", [M.round])}</p><h2>${nm(atk())}</h2></div>
            <div class="dbudget"><span>${G.t("Budget")}</span><b>${left()}</b><small>/ ${DU.budget}</small><i class="dpips" aria-hidden="true">${pips(spent, left())}</i></div></header>
          <ol class="dstrip" aria-label="${G.t("La tua catena")}">${strip()}</ol>${stage()}
          <div class="dfoot">${step === 'chain' ? `<button type="button" class="btn primary" id="dNext"${ready ? '' : ' disabled'}>${G.t("Avanti: i ban")}</button>`
            : `<button type="button" class="btn" id="dBack">${G.t("Torna alla catena")}</button><button type="button" class="btn primary" id="dGo"${bans.length === DU.bans ? '' : ' disabled'}>${G.t("Conferma l'attacco")}</button>`}</div></div>`, 'atk');
        if (clk && clk.el && !p.contains(clk.el)) p.prepend(clk.el);
        mountCards(p); fresh = -1;
        // Sul telefono la catena scorre di lato: porta al centro la fase su cui si lavora.
        const sb = p.querySelector('.dstrip'), fs = sb && sb.querySelector('.dsl.focus, .dsl.cur');
        if (sb && fs && sb.scrollWidth > sb.clientWidth) sb.scrollLeft = fs.offsetLeft - (sb.clientWidth - fs.offsetWidth) / 2;
        const on = (sel, fn) => p.querySelectorAll(sel).forEach(h => h.addEventListener('click', e => { const s = h.querySelector('.slot'); if ((s && s._noclick) || e.target.closest('.ibtn')) return; fn(h); }));
        on('.dopt[data-pick]:not(.off)', h => { chain.push(h.dataset.pick); fresh = chain.length - 1; focus = chain.length < 7 ? chain.length : -1; A.blip(520, .05); render(); });
        on('.dopt[data-reserve]:not(.off)', h => { res[focus] = h.dataset.reserve; fresh = focus; A.blip(600, .05); render(); });
        on('.dopt[data-unres]', h => { delete res[h.dataset.unres]; A.blip(330, .05); render(); });
        p.querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => { if (step !== 'chain') return; focus = +b.dataset.slot; render(); }));
        p.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => { const t = R.truncate(chain, res, +b.dataset.back); chain = t.chain; res = t.res; focus = chain.length; A.blip(330, .05); render(); }));
        on('[data-ban]', h => {
          const k = h.dataset.ban;
          if (bans.includes(k)) bans = bans.filter(x => x !== k); else if (bans.length < DU.bans) bans.push(k); else return;
          if (bans.includes(k)) { A.blip(140, .09, 'square', .07); A.blip(90, .12, 'sawtooth', .04); } else A.blip(330, .05);   // timbro
          const scrollTop = p.scrollTop;
          render();
          p.scrollTop = scrollTop;
        });
        const rs = $('dResume'); if (rs) rs.addEventListener('click', () => { focus = chain.length; render(); });
        const nx = $('dNext'); if (nx) nx.addEventListener('click', () => { step = 'bans'; render(); p.scrollTop = 0; });
        const bk = $('dBack'); if (bk) bk.addEventListener('click', () => { step = 'chain'; focus = -1; render(); });
        const go = $('dGo'); if (go) go.addEventListener('click', finish);
      }
      render();
      clock(DU.clockAtk, $('duel'), timeout, G.t("Attacco"));
      render();
    });
  }

  /* ---------- difensore: carte bandite, mostrate come carte vere con il timbro ---------- */
  function bannedScreen() {
    return new Promise(res => {
      const p = panel(`<div class="duelwrap ddef">${scoreBar()}<header class="dtop">${emb('def')}<div><p class="duelrole">${G.t("Difesa · round {0}", [M.round])}</p><h2>${G.t("Carte bandite")}</h2></div></header>
        <p class="dlead">${G.t("{0} ha bandito queste difese: in questo round non puoi sceglierle. Forse servivano davvero, forse è un bluff.", [nm(atk())])}</p>
        <div class="dbanrow">${banCards('big')}</div><div class="dfoot"><button type="button" class="btn primary" id="dDeck">${G.t("Scegli il mazzo")}</button></div></div>`, 'def');
      mountCards(p);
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
      brief: G.t("{0} ha costruito una catena d'attacco di sette fasi{1}. Leggi gli indizi, scegli 10 difese e blocca la fase 7 più un'altra fase, oppure {2} fasi qualsiasi.", [M.names[atk()], nres ? G.t(" con {0} riserve", [nres]) : '', DU.winBlocks]),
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
  const goalText = () => G.t("Per vincere il round blocca la fase 7 e almeno un'altra fase, oppure {0} fasi qualsiasi. Una fase con riserva conta solo se fermi anche la riserva.", [DU.winBlocks]);
  // Tecniche che una fase può contenere nella sfida: tutte quelle della fase 1, poi quelle aperte da una tecnica della fase prima (G.DUEL.links).
  // Si mostrano tutte, non solo quella scelta: il difensore deve capire dall'indizio quale icona è quella giusta.
  function phaseTechs(p) {
    if (!p) return G.TECH[0].map(t => t.k);
    const out = [];
    G.TECH[p - 1].forEach(t => (DU.links[t.k] || []).forEach(k => { if (!out.includes(k)) out.push(k); }));
    return out;
  }
  const clueRows = () => G.PHASES.map((ph, p) => `<li><b>${p + 1}</b><span>${ph}</span><p>${esc(G.T[M.chain[p]].ind || '')}</p><span class="dchips" aria-label="${G.t("Tecniche possibili in questa fase")}">${phaseTechs(p).map(k => `<button type="button" class="chip ic" data-k="${k}" title="${esc(G.t(G.T[k].pl || G.T[k].n))} · ${esc(G.T[k].n)} · ${G.T[k].id}" aria-label="${esc(G.t(G.T[k].pl || G.T[k].n))}">${U.mini(G.T[k].i, G.t(G.T[k].pl || G.T[k].n))}</button>`).join('')}</span>${M.res[p] ? `<i class="dtwo" title="${G.t("In questa fase l'attaccante ha una riserva: servono due difese diverse")}">2</i>` : ''}</li>`).join('');
  const openPrep = K.openPrep;
  K.openPrep = function () {
    openPrep.apply(this, arguments);
    if (!inDuel()) return;
    K.el.eyebrow.textContent = G.t("Round {0} · difende {1}", [M.round, M.names[def()]]);
    S.prepSel.clear();
    const all = K.el.prep.querySelector('.dtab[data-view="all"]'); if (all) all.click();
    const box = document.createElement('section');
    box.className = 'dclues';
    box.innerHTML = `<h2>${G.t("Indizi sull'attacco di {0}", [nm(atk())])}</h2><p>${G.t("Quello che il SOC vede in ogni fase. Il «2» indica una riserva: lì servono due difese diverse. Durante la partita hai 2 analisi per scoprire una carta.")}</p><p class="drule">${goalText()}</p><ol>${clueRows()}</ol>
      <div class="dbannedbox"><h3>${G.t("Bandite in questo round")}</h3><p>${G.t("Non puoi metterle nel mazzo: nella collezione qui sotto hanno il timbro.")}</p><div class="dbanrow small">${banCards('small')}</div></div>`;
    const brief = K.el.prep.querySelector('.brief');
    if (brief) brief.parentNode.insertBefore(box, brief);
    mountCards(box);
    // Come le icone del profilo nella campagna: tocco = simulazione, passaggio = si illuminano le carte che fermano la tecnica.
    box.querySelectorAll('.chip[data-k]').forEach(chip => {
      const k = chip.dataset.k, cells = () => K.el.prep.querySelectorAll('#coll .slot');
      const show = () => cells().forEach(s => s.classList.toggle('hint', !!s._c && s._c.d.x.includes(k)));
      const hide = () => cells().forEach(s => s.classList.remove('hint'));
      chip.addEventListener('pointerenter', show); chip.addEventListener('focus', show);
      chip.addEventListener('pointerleave', hide); chip.addEventListener('blur', hide);
      chip.addEventListener('click', () => K.openSim(K.techShots(G.T[k])));
    });
    // Il suggerimento della campagna parla di un mazzo consigliato già pronto: nella sfida il mazzo parte vuoto.
    S.defaultInfo = G.t("Tocca una carta per metterla nel mazzo o toglierla: servono 10 difese. Le carte con il timbro sono bandite.");
    const info = $('prepInfo'); if (info) info.textContent = S.defaultInfo;
    // Le carte bandite restano nella collezione, al loro posto in ordine alfabetico, con il timbro: si leggono ma non si scelgono.
    const grid = $('coll');
    if (grid) M.bans.forEach(k => {
      const s = U.blueEl(K.newCard(k), { stops: true });
      s.classList.add('dbanned'); s.setAttribute('aria-disabled', 'true'); s.title = G.t("Bandita dall'attaccante in questo round");
      const st = document.createElement('b'); st.className = 'dstamp'; st.textContent = G.t("BANDITA"); s.appendChild(st);
      s.addEventListener('click', e => { e.stopPropagation(); A.blip(200, .05); }, true);
      const next = [...grid.querySelectorAll('.slot')].find(x => x._c && x._c.d.n.localeCompare(G.D[k].n) > 0);
      grid.insertBefore(s, next || null);
    });
    clock(DU.clockDeck, document.body, () => {
      if (!inDuel() || S.mode !== 'prep') return;
      const keys = R.deckFill(S.run.coll.map(c => c.d.k), [...S.prepSel].map(c => c.d.k), Math.random);
      S.prepSel.clear(); S.run.coll.forEach(c => { if (keys.includes(c.d.k)) S.prepSel.add(c); });
      const go = $('prepGo'); if (go) { go.disabled = false; go.click(); }
    }, G.t("Mazzo"));
  };

  /* ---------- in partita ---------- */
  G.bus.on('run:start', e => { if (e.camp !== CAMP) delete document.body.dataset.duel; const g = $('duelGoal'); if (g) g.remove(); });
  G.bus.on('mission:start', () => { const g = $('duelGoal'); if (g) g.remove(); });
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
    e.notes.push(G.t("Sfida a due: vinci se blocchi la fase 7 e un'altra fase, oppure {1} fasi. Hai {0} analisi gratuite e {2} crediti a turno.", [DU.scouts, DU.winBlocks, DU.income]));
  });
  function paintTable(chain = M.chain, revealed = S.enc.revealed) {
    K.cols.forEach((c, p) => {
      let two = c.el.querySelector('.dtwo');
      if (M.res[p] && !two) { two = document.createElement('i'); two.className = 'dtwo'; two.textContent = '2'; two.title = G.t("Riserva: servono due difese diverse"); c.el.appendChild(two); }
      // Sotto ogni carta coperta l'indizio della sua fase (testo intero nel title); una carta scoperta mostra già la tecnica.
      if (!revealed[p] && c.possic) { const ind = esc(G.T[chain[p]].ind || ''); c.possic.innerHTML = `<span class="dclue" title="${ind}">${ind}</span>`; }
    });
  }
  G.bus.on('turn', ({ t }) => {
    if (!inDuel() || !M) return;
    S.enc.freeScouts = Math.max(0, DU.scouts - (S.enc.scoutsUsed || 0));   // le analisi della sfida sono gratuite, al massimo 2 per round
    // Nella sfida il difensore guadagna DU.income crediti a turno invece dei K.INCOME della campagna (bilanciamento, tests/duel-sim.js).
    if (DU.income !== undefined && K.INCOME > DU.income) { S.enc.credits = Math.max(0, S.enc.credits - (K.INCOME - DU.income)); K.ui(); }
    paintTable(); paintGoal();
    if (t === 0) { S.enc.duelWon = false; flash(G.t("Round {0}", [M.round]), G.t("Difendi la catena, {0}", [M.names[def()]]), 'def'); }
    const n = G.TURNS[t].ph.length;
    clock(DU.clockPhase * n, document.body, () => { if (inDuel() && S.mode === 'plan' && S.enc.turn === t) { U.closeModal(); K.advance(); } }   /* l'avviso «Nessuna difesa» aperto non deve restare sul turno dopo */, G.t("Turno {0}", [t + 1]));
  });
  G.bus.on('scout', () => { if (inDuel() && S.enc) S.enc.freeScouts = Math.max(0, DU.scouts - (S.enc.scoutsUsed || 0)); });
  // L'attacco arriva sempre alla fase 7: il round si decide alla fine con R.defenderWins (fase 7 + un'altra, oppure 3 fasi).
  G.bus.on('phase', e => {
    if (!inDuel() || !M) return;
    paintGoal(true);
    // Il momento in cui il difensore ha vinto il round, anche se l'attacco continua fino alla fase 7.
    if (!S.enc.duelWon && R.defenderWins(S.enc.result)) { S.enc.duelWon = true; if (!A.isMusic()) A.stinger('block');   /* con la musica accesa la suona già audio.js su ogni fase */ flash(G.t("CATENA SPEZZATA!"), G.t("Il round è tuo: l'attacco prosegue solo per il resoconto."), 'def'); }
  });
  // Scritta grande al centro dello schermo per i momenti del round (inizio, catena spezzata); sparisce da sola.
  function flash(big, small, side) {
    if (AUTO) return;
    const f = document.createElement('div');
    f.className = 'dflash'; f.dataset.side = side || ''; f.setAttribute('role', 'status');
    f.innerHTML = `<b>${esc(big)}</b>${small ? `<span>${esc(small)}</span>` : ''}`;
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1900);
  }
  // Contatore accanto ai crediti (la riga resta visibile sopra la mano anche sul telefono): fasi bloccate su DU.winBlocks e stato della fase 7.
  function paintGoal(pop, r = S.enc ? S.enc.result : []) {
    const host = document.querySelector('.budget'); if (!host) return;
    let g = $('duelGoal');
    if (!g) { g = document.createElement('div'); g.id = 'duelGoal'; g.className = 'duelgoal'; g.setAttribute('aria-live', 'polite'); host.after(g); }
    const n = R.blockedCount(r), p7 = r[6], won = R.defenderWins(r);
    g.classList.toggle('won', won);
    g.innerHTML = `<span class="dgl">${G.t("Bloccate")}</span><b>${n}/${DU.winBlocks}</b><span>${G.t("F7")}</span><b class="${p7 === 'ok' ? 'ok' : p7 === 'ko' ? 'ko' : ''}">${p7 === 'ok' ? '✓' : p7 === 'ko' ? '✗' : '–'}</b>`;
    g.title = goalText();
    if (pop) { g.classList.remove('dgpop'); void g.offsetWidth; g.classList.add('dgpop');   /* non .pop: è il numero volante di U.pop (carte.css) */ }
  }
  G.bus.on('mission:end', e => {
    if (e.camp !== CAMP) return;
    stopClock();
    const dw = e.win;
    M.wins[dw ? def() : atk()]++;
    M.log.push({ round: M.round, atk: atk(), defWon: dw });
    // Esito del round in una forma che si può anche spedire all'altro dispositivo (online): fasi e difese per chiave.
    M.last = { defWon: dw, result: e.result.slice(), log: (e.log || []).map(l => ({ p: l.p, ok: !!l.ok, byK: (l.byK || []).slice() })) };
    if (M.net) M.net.roundEnd(M.last);
    let n = 0;
    const iv = setInterval(() => { const b = $('nextBtn'); if (b || ++n > 60) { clearInterval(iv); if (b) b.textContent = G.t("Risultato del round"); } }, 100);
  });

  /* ---------- risultato del round e della partita ---------- */
  function roundResult() {
    return new Promise(res => {
      const last = M.log[M.log.length - 1], winner = last.defWon ? def() : atk();
      const out = M.last || { result: S.enc.result, log: S.enc.log };   // M.last arriva anche dall'altro dispositivo (online)
      const lines = G.PHASES.map((ph, p) => {
        const l = (out.log || []).find(x => x.p === p);
        const st = !l ? G.t("non giocata") : l.ok ? G.t("bloccata da {0}", [(l.byK || []).map(k => G.D[k] ? G.D[k].n : k).join(' + ')]) : G.t("passata");
        return `<li class="${l && l.ok ? 'ok' : l ? 'ko' : ''}" style="--i:${p}"${l && l.ok ? ` data-stamp="${G.t("BLOCCATA")}"` : ''}><b>${p + 1}</b><span class="dri">${U.mini(G.T[M.chain[p]].i, tName(M.chain[p]))}</span><span>${esc(tName(M.chain[p]))}${M.res[p] ? ` <em>${G.t("riserva: {0}", [esc(tName(M.res[p]))])}</em>` : ''}</span><small>${st}</small></li>`;
      }).join('');
      const over = M.wins[0] >= DU.win || M.wins[1] >= DU.win || M.round >= DU.rounds;
      const side = last.defWon ? 'def' : 'atk';
      const p = panel(`<div class="duelwrap dres">${scoreBar()}<div class="dbanner">${emb(side, 'big')}<b class="dverdict">${last.defWon ? G.t("CATENA SPEZZATA") : G.t("OBIETTIVO RAGGIUNTO")}</b>
        <h2>${last.defWon ? G.t("{0} spezza la catena!", [nm(winner)]) : G.t("{0} arriva all'obiettivo!", [nm(winner)])}</h2></div>
        <p class="dscore"><span>${nm(0)}</span><b>${M.wins[0]} – ${M.wins[1]}</b><span>${nm(1)}</span></p>
        <p class="dcountline">${G.t("Fasi bloccate: {0} · fase 7 {1}", [R.blockedCount(out.result), out.result[6] === 'ok' ? G.t("fermata") : G.t("passata")])}</p>
        <h3>${G.t("La catena di {0}", [nm(atk())])}</h3><ol class="dreveal">${lines}</ol>
        <h3>${G.t("Bandite in questo round")}</h3><div class="dbanrow small">${banCards('small')}</div>
        <div class="dfoot"><button type="button" class="btn primary" id="dNextRound">${over ? G.t("Risultato finale") : G.t("Round successivo")}</button></div></div>`, side);
      mountCards(p);
      A.stinger(last.defWon ? 'block' : 'breach');
      p.querySelector('#dNextRound').addEventListener('click', () => res(over));
    });
  }
  function matchResult() {
    return new Promise(res => {
      const w = M.wins[0] === M.wins[1] ? -1 : M.wins[0] > M.wins[1] ? 0 : 1;
      const p = panel(`<div class="duelwrap dres dfinal"><div class="dbanner"><i class="drays" aria-hidden="true"></i><canvas class="demb big" data-emb="scudo" width="16" height="16" aria-hidden="true"></canvas><p class="duelrole">${G.t("Sfida a due")}</p>
        <h2>${w < 0 ? G.t("Pareggio") : G.t("Vince {0}!", [nm(w)])}</h2></div>
        <p class="dscore"><span>${nm(0)}</span><b>${M.wins[0]} – ${M.wins[1]}</b><span>${nm(1)}</span></p>
        <ol class="dhist">${M.log.map(l => { const win = l.defWon ? 1 - l.atk : l.atk; return `<li class="${l.defWon ? 'def' : 'atk'}"><b>${G.t("Round {0}", [l.round])}</b><span>${nm(win)}</span><small>${l.defWon ? G.t("spezza la catena in difesa") : G.t("arriva all'obiettivo in attacco")}</small></li>`; }).join('')}</ol>
        <div class="dfoot"><button type="button" class="btn" id="dMenu">${G.t("Menu")}</button><button type="button" class="btn primary" id="dAgain">${G.t("Rivincita")}</button></div></div>`);
      A.stinger('rankup');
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
  // Scheda iniziale: due giocatori uno di fronte all'altro, ognuno con nome e stemma (G.EMBLEMS), e le regole dei due ruoli.
  const NICKS = ['Zero Day', 'Root', 'Honeypot', 'Packet', 'Firewall', 'Kernel', 'Cipher', 'Sandbox', 'Proxy', 'Patch', 'Payload', 'Sentinel', 'Botnet', 'Hash', 'Token', 'Phantom'];
  let picked = null;
  function askNames() {
    // Avatar: gli stemmi del gioco tranne scudo e nottola (sono i simboli dei ruoli difensore e attaccante) e karsa (poco leggibile da piccolo).
    const AV = Object.keys(G.EMBLEMS).filter(k => !['scudo', 'nottola', 'karsa'].includes(k));
    const emb0 = ['ryvex', 'gru'].map((k, i) => AV.includes(k) ? k : AV[i]);
    return new Promise(res => {
      const card = i => `<div class="dpl" data-p="${i}">
          <button type="button" class="dav" data-av="${i}" aria-label="${G.t("Cambia lo stemma del giocatore {0}", [i + 1])}"><canvas data-emb="${emb0[i]}" width="16" height="16" aria-hidden="true"></canvas><small>${G.t("Cambia")}</small></button>
          <label class="dpln"><span>${G.t("Giocatore {0}", [i + 1])}</span><input id="dN${i + 1}" maxlength="16" autocomplete="off" spellcheck="false" placeholder="${G.t("Il tuo nome")}"></label>
          <button type="button" class="ddice" data-dice="${i}">${G.t("Nome a caso")}</button></div>`;
      const role = (side, name, text) => `<div class="drole" data-side="${side}">${emb(side)}<div><b>${name}</b><span>${text}</span></div></div>`;
      const p = panel(`<div class="duelwrap dstart">
        <header class="dshead"><p class="duelrole">${G.t("Sfida a due")}</p><h2>${G.t("Attaccante contro difensore")}</h2>
          <p>${G.t("Due giocatori, un solo dispositivo. Vince chi arriva per primo a {0} round.", [DU.win])}</p></header>
        <div class="dvs">${card(0)}<div class="dvsb" aria-hidden="true"><b>VS</b></div>${card(1)}</div>
        <div class="droles">${role('atk', G.t("Attaccante"), G.t("Costruisce una catena di sette tecniche con {0} punti, aggiunge fino a {1} riserve e bandisce {2} difese.", [DU.budget, DU.maxRes, DU.bans]))}
          ${role('def', G.t("Difensore"), G.t("Legge gli indizi, sceglie {0} difese e vince il round se blocca la fase 7 e un'altra fase, oppure {1} fasi.", [DU.deck, DU.winBlocks]))}</div>
        <p class="dnote">${G.t("A ogni round i ruoli si invertono. Chi attacca per primo lo decide il gioco.")}</p>
        <div class="dfoot"><button type="button" class="btn" id="dCancel">${G.t("Indietro")}</button><button type="button" class="btn primary" id="dStart">${G.t("Inizia la sfida")}</button></div></div>`);
      const embs = emb0.slice();
      p.querySelectorAll('[data-av]').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.av, other = embs[1 - i];
        let n = (AV.indexOf(embs[i]) + 1) % AV.length; if (AV[n] === other) n = (n + 1) % AV.length;   // due stemmi sempre diversi
        embs[i] = AV[n]; const c = b.querySelector('canvas'), x = c.getContext('2d'); c.dataset.emb = embs[i];
        x.clearRect(0, 0, c.width, c.height); G.drawEmblem(x, embs[i]);   // senza clearRect i pixel trasparenti lasciavano vedere lo stemma di prima
        b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin'); A.blip(520 + n * 20, .04);
      }));
      p.querySelectorAll('[data-dice]').forEach(b => b.addEventListener('click', () => {
        const i = +b.dataset.dice, inp = $('dN' + (i + 1)), taken = $('dN' + (2 - i)).value.trim();
        const pool = NICKS.filter(n => n !== taken && n !== inp.value);
        inp.value = pool[Math.floor(Math.random() * pool.length)]; inp.dispatchEvent(new Event('input')); A.blip(700, .04);
      }));
      // Il riquadro del giocatore si accende quando ha un nome
      [1, 2].forEach(n => { const inp = $('dN' + n); inp.addEventListener('input', () => inp.closest('.dpl').classList.toggle('named', !!inp.value.trim()));
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); n === 1 ? $('dN2').focus() : $('dStart').click(); } }); });
      p.querySelector('#dCancel').addEventListener('click', () => { closePanel(); res(null); });
      p.querySelector('#dStart').addEventListener('click', () => { picked = embs.slice(); res([($('dN1').value || '').trim() || G.t("Giocatore 1"), ($('dN2').value || '').trim() || G.t("Giocatore 2")]); });
    });
  }
  // Sorteggio: chi attacca per primo è casuale (M.first). Le due schede si illuminano a turno, sempre più piano, e si fermano sull'attaccante.
  function toss() {
    return new Promise(res => {
      if (AUTO) return res();
      const face = i => `<div class="dtf" data-i="${i}"><img class="dtav" src="${avatar(M.embs[i])}" alt=""><b>${nm(i)}</b><small class="dtrole"></small></div>`;
      const p = panel(`<div class="duelwrap dtoss"><p class="duelrole">${G.t("Sorteggio")}</p><h2>${G.t("Chi attacca per primo?")}</h2>
        <div class="dtfaces">${face(0)}${face(1)}</div><p class="dtres" aria-live="polite"></p>
        <div class="dfoot"><button type="button" class="btn primary" id="dTossGo" hidden>${G.t("Si comincia")}</button></div></div>`);
      const faces = p.querySelectorAll('.dtf'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const steps = calm ? 1 : 12 + Math.floor(Math.random() * 2) * 2, at = k => (M.first + steps - 1 - k) % 2;   // l'ultimo passo cade su M.first
      let k = 0;
      const tick = () => {
        faces.forEach((f, i) => f.classList.toggle('on', i === at(k)));
        if (!calm) A.blip(380 + (k % 2) * 140, .04);
        if (++k < steps) return setTimeout(tick, 70 + k * k * 2.2);
        const w = M.first;
        faces[w].classList.add('win'); faces[1 - w].classList.add('lose');
        faces[w].querySelector('.dtrole').textContent = G.t("Attacca"); faces[1 - w].querySelector('.dtrole').textContent = G.t("Difende");
        p.querySelector('.dtres').textContent = G.t("{0} attacca per primo, {1} difende. Al round dopo i ruoli si invertono.", [M.names[w], M.names[1 - w]]);
        A.stinger('achievement');
        const go = $('dTossGo'); go.hidden = false; go.focus(); go.addEventListener('click', () => res(), { once: true });
      };
      setTimeout(tick, calm ? 0 : 450);
    });
  }
  async function begin(names) {
    U.closeModal();
    picked = null;
    names = names || await askNames();
    if (!names) return;
    M = newMatch(names, picked);
    await toss();
    G.cut.closeTitle();
    G.campaign.register(CAMP, { foes: [foeOf0()], city: [G.campaign.get('act1').city[0].slice()], story: {} });
    G.game.newRun({ camp: CAMP, neutral: true, ephemeral: true });
  }
  const foeOf0 = () => Object.assign({}, G.campaign.get('act1').foes[0]);
  G.hooks.add('runIntro', async ctx => {
    if (ctx.camp !== CAMP) return false;
    if (M && M.net) { await M.net.intro(); return true; }   // online: le carte bandite e la catena arrivano dall'altro dispositivo
    await roundSetup();
    return true;
  });
  let busy = false;   // un solo passaggio di round alla volta, anche se il resoconto riceve due clic
  G.hooks.add('afterDebrief', async ctx => {
    if (ctx.camp !== CAMP) return false;
    if (busy) return true;
    busy = true;
    try { if (M && M.net) await M.net.afterRound(); else await nextRound(); } finally { busy = false; }
    return true;
  });
  async function nextRound() {
    const over = await roundResult();
    if (over) {
      const again = await matchResult();
      if (!again) { toTitle(); return; }
      M = newMatch(M.names.slice(), M.embs.slice());   // rivincita: stessi nomi e stemmi, nuovo sorteggio
      await toss();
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

  G.duel = { begin, state: () => M,
    // Pezzi della sfida che riusa la Sfida online (js/game/online.js): stesse schermate, ma ogni giocatore sul suo dispositivo.
    kit: { panel, closePanel, clock, stopClock, scoreBar, builder, bannedScreen, setupRun, skipCut, roundResult, matchResult, toss, avatar, emb, mountCards, esc, newMatch, foeOf0, toTitle, paintTable, paintGoal,
      atk: () => atk(), def: () => def(), set: m => { M = m; }, CAMP } };

  /* ---------- ?autotest=duel: una partita intera, scelte a caso allo scadere degli orologi (1 secondo in autotest) ---------- */
  G.autoStops.duel = async t => {
    // Il titolo è un #cut con classe istitle: la sfida si apre dal titolo e deve stargli sopra (bug del 2026-12-09:
    // la regola che alza #cut sopra la sfida per il filmato della carta copriva anche il titolo).
    const cut = $('cut');
    if (cut) { cut.hidden = false; cut.classList.add('istitle'); }
    begin();   // come il pulsante del titolo: prima la scheda dei nomi, con il titolo ancora aperto sotto
    await t.sleep(300);
    const z = el => +getComputedStyle(el).zIndex || 0, zc = cut ? z(cut) : 0, zd = z($('duel'));
    if (zc >= zd || !$('dStart')) { t.log(`DUEL ERRORE: la scheda dei nomi non è in primo piano (z-index titolo ${zc}, sfida ${zd})`); return; }
    $('dN1').value = G.t("Giocatore 1"); $('dN2').value = G.t("Giocatore 2"); $('dStart').click();
    // begin chiude da solo il titolo (G.cut.closeTitle) appena i nomi sono confermati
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
        // Un difensore attento a metà: schiera le carte che fermano la tecnica, ma solo nei round dispari, così di solito vincono tutti e due i ruoli (DUEL OK chiede solo che qualcuno arrivi a 3).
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
