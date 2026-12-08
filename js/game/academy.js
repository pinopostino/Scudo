/* Scudo, Accademia CSIRT di Calvera (piano "Accademia e semplificazione", dicembre 2026).
   Sette lezioni brevi prima della campagna: la lezione n mette in gioco solo le fasi 1..n della kill chain.
   In ogni lezione l'avversario ha un carattere (Rumoroso, Paziente, Manipolatore) e in ogni fase usa sempre la mossa del suo carattere:
   chi legge il carattere sa cosa aspettarsi e quale difesa portare. Le meccaniche arrivano una alla volta (crediti, carte coperte, ripiego, Molt).
   Dopo la settima lezione: diploma, assunzione nella task force e inizio dell'Atto I.
   Partite senza salvataggio di campagna (ephemeral); i progressi dell'Accademia stanno in 'scudo-accademia-v1'.
   Si aggancia solo da js/hooks.js: 'newCampaign', 'runIntro', 'afterDebrief', G.bus 'mission:start' / 'mission:end' / 'run:start', G.titleButton, G.autoStops.academy. */
(function (G) {
  const SEARCH = location.search, AUTO = /autotest/.test(SEARCH);
  if (/playtest/.test(SEARCH) || (G.prog && G.prog.playtest) || !G.campaign || !G.hooks) return;
  const S = G.st, K = G.k, U = G.ui, A = G.audio;
  const $ = id => document.getElementById(id);
  const CAMP = 'academy', KEY = 'scudo-accademia-v1';

  /* ---------- progressi: lezioni superate, diploma, offerta già fatta ---------- */
  let mem = { done: 0, grad: false, offered: false };
  function load() {
    if (AUTO) return Object.assign({}, mem);
    try { return Object.assign({ done: 0, grad: false, offered: false }, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return Object.assign({}, mem); }
  }
  function store(s) { mem = Object.assign({}, s); if (AUTO) return; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* senza memoria si riparte dalla lezione 1 */ } }

  /* ---------- i tre caratteri: una mossa per fase, sempre la stessa ---------- */
  const CHARS = [
    { k: 'loud', foe: 'nottola', n: G.t("Il Rumoroso"), trait: G.t("Rumoroso e impaziente: cerca un servizio esposto ed entra da lì, senza nascondersi."),
      t: ['scan', 'tool', 'remote', 'pubexp', 'acct', 'c2web', 'exfil'] },
    { k: 'patient', foe: 'terza', n: G.t("Il Paziente"), trait: G.t("Paziente e silenzioso: studia le persone, prepara tutto su misura e resta nascosto a lungo."),
      t: ['osint', 'maldev', 'supply', 'valid', 'service', 'c2dns', 'wipe'] },
    { k: 'trick', foe: 'ryvex', n: G.t("Il Manipolatore"), trait: G.t("Manipolatore: inganna le persone con messaggi, siti e file falsi."),
      t: ['infophish', 'domain', 'phish', 'macro', 'autorun', 'rat', 'ransom'] },
  ];
  // Soglie (numeri nuovi, da rivedere dopo il playtest): crescono fino a 350, la soglia di Valdoria, la prima missione vera.
  // Lezioni: fasi in gioco (le prime n), turni, soglia, riserve, crediti in più nel primo turno, fase nuova coperta, la regola nuova in una frase.
  const T3 = [0, 1, 2], T5 = [3, 4], T7 = [5, 6];
  const PLAN = [
    { n: 1, turns: [[0]], goal: 50, res: 0, cr: 2, cover: false, rule: G.t("Ogni difesa ferma solo certe tecniche: le tessere sulla carta dicono quali.") },
    { n: 2, turns: [[0, 1]], goal: 100, res: 0, cr: 2, cover: false, rule: G.t("Lo stesso avversario porta avanti l'attacco nel suo stile: il carattere ti dice cosa aspettarti.") },
    { n: 3, turns: [T3], goal: 160, res: 0, cr: 2, cover: false, rule: G.t("Ogni difesa costa crediti: scegli dove spenderli.") },
    { n: 4, turns: [T3, [3]], goal: 220, res: 0, cr: 1, cover: true, rule: G.t("La fase nuova è coperta: toccala e il SOC la analizza, la prima volta è gratis.") },
    { n: 5, turns: [T3, T5], goal: 260, res: 1, cr: 1, cover: true, rule: G.t("Se lo blocchi, l'attaccante riprova nella stessa fase: serve una seconda difesa diversa.") },
    { n: 6, turns: [T3, T5, [5]], goal: 300, res: 1, cr: 1, cover: true, rule: G.t("Difesa = Copertura × Molt, e le fasi 1-3 valgono di più. Tocca la barra Scudo per vedere il conto.") },
    { n: 7, turns: [T3, T5, T7], goal: 350, res: 1, cr: 1, cover: true, exam: true, rule: G.t("Esame: tutta la catena e un avversario sconosciuto. Se la fase 7 passa, l'attacco è perso.") },
  ];
  const ORIG_TURNS = G.TURNS;
  const lessonTurns = P => P.turns.map((ph, i) => ({ n: ORIG_TURNS[i].n, ph }));
  // Una difesa per tecnica (la prima della collezione di partenza, se c'è): la collezione della lezione cresce di poche carte alla volta.
  const pickFor = k => { const l = G.countersOf(k).filter(d => !d.act); return (l.find(d => d.start) || l[0] || {}).k; };
  const collFor = n => [...new Set(CHARS.flatMap(c => c.t.slice(0, n)).map(pickFor).filter(Boolean))];

  /* ---------- la campagna: sette avversari d'esercitazione ---------- */
  let exam = 0;   // carattere dell'esame, sorteggiato a ogni tentativo della lezione 7
  function lessonFoe(i) {
    const P = PLAN[i], ch = P.exam ? CHARS[exam] : CHARS[i % 3], base = G.campaign.get('act1').foes.find(f => f.k === ch.foe) || G.campaign.get('act1').foes[0];
    const p = P.n - 1, rows = CHARS.map(c => `${c.n}: ${G.T[c.t[p]].pl ? G.t(G.T[c.t[p]].pl) : G.T[c.t[p]].n} → ${G.D[pickFor(c.t[p])].n}`).join('; ');
    return {
      k: base.k, scene: base.scene, city: G.t("Lezione {0}", [P.n]), site: G.PHASES[p], tag: G.t("Esercitazione"),
      n: P.exam ? G.t("Avversario sconosciuto") : ch.n, goal: P.goal, reserves: P.res, intel: P.exam ? 3 : P.cover ? P.n - 1 : P.n, hide: [], phases: [...Array(P.n).keys()],
      pool: G.PHASES.map((_, q) => CHARS.map(c => c.t[q])),
      brief: P.exam ? G.t("Esame finale. Non sai chi attacca: guarda le carte già scoperte, deduci il carattere e scegli le difese per tutta la catena.")
        : `${ch.trait} ${G.t("Oggi si aggiunge la fase {0}, {1}.", [P.n, G.PHASES[p]])}`,
      cut: [[], [], [P.exam ? G.t("Nico: ultima prova, tutta la catena. Questa volta non ti dico chi attacca.") : G.t("Nico: oggi la fase {0}, {1}. Attacca {2}.", [P.n, G.PHASES[p], ch.n])]],
      after: '', real: { t: G.t("Accademia · lezione {0} di 7", [P.n]), d: rows + '.', l: P.rule },
      academy: { i, ch: ch.k },
    };
  }
  function register() {
    const a1 = G.campaign.get('act1');
    exam = Math.random() * 3 | 0;
    G.campaign.register(CAMP, { foes: PLAN.map((_, i) => lessonFoe(i)), city: PLAN.map(() => a1.city[0].slice()), story: {} });
  }
  // La lezione i: collezione e mazzo proposto (prima le difese contro il carattere di oggi), vite piene.
  function setLesson(i) {
    const foe = G.FOES[i], ch = CHARS.find(c => c.k === foe.academy.ch), n = PLAN[i].n;
    S.run.enc = i; S.run.lives = S.run.maxLives = K.LIVES; S.run.flags = {};
    S.run.coll = collFor(n).map(k => K.newCard(k));
    // Mazzo proposto: prima le carte che fermano il carattere di oggi, poi quelle che fermano più mosse dei tre caratteri.
    // All'esame il carattere non si sa: conta solo quante mosse ferma ciascuna carta (la fase 7 vale doppio).
    const moves = CHARS.flatMap(c => c.t.slice(0, n)), today = PLAN[i].exam ? [] : ch.t.slice(0, n);
    const score = c => (today.some(k => c.d.x.includes(k)) ? 100 : 0) + moves.filter(k => c.d.x.includes(k)).reduce((a, k) => a + (G.T[k].p === 6 ? 2 : 1), 0);
    S.run.deck = S.run.coll.slice().sort((x, y) => score(y) - score(x)).slice(0, Math.min(K.deckSize(), S.run.coll.length));
    document.body.dataset.acph = String(n);
  }

  /* ---------- in partita: solo le fasi della lezione ---------- */
  function clearMode() { G.TURNS = ORIG_TURNS; delete document.body.dataset.acph; }
  G.bus.on('run:start', e => { if (e.camp !== CAMP) clearMode(); });
  G.bus.on('mission:start', e => {
    if (e.camp !== CAMP) { clearMode(); return; }
    const P = PLAN[e.enc], ch = CHARS.find(c => c.k === e.foe.academy.ch), st = e.st, n = P.n;
    G.TURNS = lessonTurns(P);
    document.body.dataset.acph = String(n);
    st.chain = G.PHASES.map((_, p) => G.T[ch.t[p]]);
    for (let p = n; p < 7; p++) st.result[p] = 'off';
    st.credits += P.cr;
    // Esercitazione, non fortuna: nelle lezioni le carte contro il carattere di oggi si pescano per prime (all'esame no).
    if (!P.exam) { const today = ch.t.slice(0, n), hit = c => today.some(k => c.d.x.includes(k)); st.draw = [...st.draw.filter(c => !hit(c)), ...st.draw.filter(hit)]; }
    // Carte già scoperte: tutte nelle prime lezioni; poi tutte tranne la fase nuova; all'esame tre a caso.
    const known = P.exam ? U.shuffle([...Array(n).keys()]).slice(0, 3) : [...Array(n).keys()].filter(p => !(P.cover && p === n - 1));
    e.intel.length = 0; known.forEach(p => e.intel.push(p));
    if (e.notes) e.notes.push(P.rule);
  });
  // Il pulsante del resoconto dice cosa succede dopo.
  G.bus.on('mission:end', e => {
    if (e.camp !== CAMP) return;
    const label = e.win ? (e.enc >= PLAN.length - 1 ? G.t("Ricevi il diploma") : G.t("Prossima lezione")) : G.t("Riprova la lezione");
    let n = 0;
    const iv = setInterval(() => { const b = $('nextBtn'); if (b || ++n > 60) { clearInterval(iv); if (b) b.textContent = label; } }, 100);
  });

  /* ---------- briefing: la scheda della lezione sopra il profilo ---------- */
  const openPrep = K.openPrep;
  K.openPrep = function () {
    openPrep.apply(this, arguments);
    if (!S.run || S.run.camp !== CAMP) return;
    const i = S.run.enc, P = PLAN[i], p = P.n - 1, ch = CHARS.find(c => c.k === G.FOES[i].academy.ch);
    const row = c => { const t = G.T[c.t[p]], d = G.D[pickFor(c.t[p])]; return `<tr class="${!P.exam && c === ch ? 'today' : ''}"><th>${c.n}</th><td>${U.mini(t.i, G.t(t.pl || t.n))} ${G.t(t.pl || t.n)}</td><td>${d.n}</td></tr>`; };
    const card = document.createElement('section');
    card.className = 'aclesson';
    card.innerHTML = `<p class="kicker">${G.t("Accademia CSIRT · lezione {0} di 7", [P.n])}</p>
      <h2>${P.exam ? G.t("Esame finale: tutta la catena") : G.t("Fase {0} · {1}", [P.n, G.PHASES[p]])}</h2>
      <p>${P.exam ? G.t("Le sette fasi insieme. Il carattere dell'avversario lo scopri dalle sue mosse.") : G.t(G.PHASE_PLAIN[p]) + '. ' + G.t("Ogni carattere ci arriva a modo suo:")}</p>
      ${P.exam ? '' : `<table class="actable"><thead><tr><th>${G.t("Carattere")}</th><th>${G.t("La sua mossa")}</th><th>${G.t("La difesa")}</th></tr></thead><tbody>${CHARS.map(row).join('')}</tbody></table>`}
      <p class="acrule"><strong>${G.t("Regola nuova.")}</strong> ${P.rule}</p>`;
    const brief = K.el.prep.querySelector('.brief');
    if (brief) brief.parentNode.insertBefore(card, brief);
  };

  /* ---------- avvio, intro breve, una lezione dopo l'altra ---------- */
  // La cutscene della missione si accorcia: cartello della lezione + scheda dell'avversario con la frase di Nico.
  function shortCut() {
    const play = G.cut.play;
    G.cut.play = (shots, o) => {
      G.cut.play = play;
      const i = S.run ? S.run.enc : 0, P = PLAN[i], s = shots.slice();
      return play.call(G.cut, [{ card: { big: G.t("Lezione {0}", [P.n]), sub: P.exam ? G.t("Esame finale") : G.PHASES[P.n - 1] }, hold: 1600 }, s[s.length - 1]], o);
    };
  }
  function begin() {
    U.closeModal(); G.cut.closeTitle();
    if (!AUTO) A.music(true);
    register();
    G.game.newRun({ camp: CAMP, neutral: true, ephemeral: true });
  }
  G.hooks.add('runIntro', async ctx => {
    if (ctx.camp !== CAMP) return false;
    setLesson(Math.min(load().done, PLAN.length - 1));
    if (!K.seen.has(`${CAMP}:${S.run.enc}`)) {
      await G.cut.play([{ card: { big: G.t("Accademia CSIRT di Calvera"), sub: G.t("Sette lezioni, una fase alla volta") }, hold: 2200 }], { cine: true });
      shortCut();
    }
    return true;
  });
  G.hooks.add('afterDebrief', async ctx => {
    if (ctx.camp !== CAMP) return false;
    const s = load(), i = S.run.enc;
    if (ctx.win) { s.done = Math.max(s.done, i + 1); store(s); }
    if (ctx.win && i >= PLAN.length - 1) {
      s.grad = true; store(s);
      await diploma();
      clearMode();
      K.chooseStart(o => { A.music(true); G.cut.closeTitle(); K.newRun(o); });
      return true;
    }
    if (PLAN[i].exam && !ctx.win) { exam = Math.random() * 3 | 0; G.FOES[i] = lessonFoe(i); }
    setLesson(ctx.win ? i + 1 : i);
    if (!K.seen.has(`${CAMP}:${S.run.enc}`)) shortCut();   // lezione già vista (ripetizione): niente filmato, dritti al briefing
    K.enterMission();
    return true;
  });
  // Fine del corso: sei il migliore della classe e Alba ti chiama nella task force. Poi parte l'Atto I.
  function diploma() {
    A.track('cut');
    return G.cut.play([
      { card: { big: G.t("Diploma"), sub: G.t("Accademia CSIRT di Calvera · miglior punteggio del corso") }, hold: 2600 },
      { scene: 'dossier', args: { emblem: 'scudo' }, cam: { z0: 1.35, z1: 1, y0: 46, dur: 6 }, place: G.t("Accademia CSIRT · cerimonia di fine corso"),
        lines: [G.t("Sette fasi, sette lezioni: hai chiuso il corso con il punteggio più alto."), G.t("In fondo alla sala c'è Alba Ferri, la direttrice di Scudo. Ti ha seguito per tutto il corso."), G.t("«Ci serve qualcuno che legga gli attaccanti come li leggi tu. Da oggi sei nella task force.»")], hold: 3000 },
      { card: { big: G.t("Primo incarico: Valdoria"), sub: G.t("L'acquedotto municipale è sotto attacco") }, hold: 2600 },
    ], { cine: true });
  }

  /* ---------- offerta alla prima "Nuova campagna", pulsante in "Altro", regole ---------- */
  G.hooks.add('newCampaign', async () => {
    const s = load();
    if (AUTO || s.offered || s.grad) return false;
    return new Promise(res => {
      U.modal(`<div class="tut-end"><canvas class="tut-port big" id="acOfferPort" width="32" height="32" aria-hidden="true"></canvas><div><p class="kicker">${G.t("Nico")}</p><h2>${G.t("Prima l'Accademia?")}</h2><p>${G.t("Sette lezioni da due minuti: una fase alla volta, poche carte per volta. Alla fine ti aspetta la prima missione vera.")}</p></div></div>`, [
        { label: G.t("Salta, conosco il gioco"), fn: () => { store(Object.assign(load(), { offered: true })); U.closeModal(); res(false); } },
        { label: G.t("Entra in Accademia"), primary: true, fn: () => { store(Object.assign(load(), { offered: true })); res(true); begin(); } },
      ]);
      try { G.story.portrait($('acOfferPort'), 'nico', 'n'); } catch (e) { /* ritratto non disponibile */ }
    });
  });
  G.titleButton('acadBtn', G.t("Accademia"), () => begin());
  // Finché l'Accademia non è finita resta visibile anche nella riga principale del titolo, accanto a "Come si gioca":
  // chi l'ha saltata la prima volta la ritrova senza cercarla in "Altro".
  const help = $('helpBtn'), front = document.createElement('button');
  front.type = 'button'; front.className = 'btn acadfront'; front.id = 'acadFront'; front.textContent = G.t("Accademia");
  front.addEventListener('click', () => begin());
  if (help) help.after(front);
  const syncFront = () => { front.hidden = !!load().grad; };
  G.bus.on('title', syncFront); syncFront();
  G.rulesButtons = G.rulesButtons || [];
  const rb = { label: G.t("Accademia"), fn: () => begin() };
  const sync = () => { const i = G.rulesButtons.indexOf(rb), want = S.mode === 'title'; if (want && i < 0) G.rulesButtons.unshift(rb); else if (!want && i >= 0) G.rulesButtons.splice(i, 1); };
  G.bus.on('title', sync); G.bus.on('run:start', sync);
  sync();

  G.academy = { chars: CHARS, plan: PLAN, collFor, load, begin };

  /* ---------- ?autotest=academy: gioca le sette lezioni come un giocatore attento e arriva al diploma ---------- */
  G.autoStops.academy = async t => {
    const from = +((SEARCH.match(/[?&]lesson=(\d)/) || [])[1] || 1);   // ?autotest=academy&lesson=7 parte dall'esame
    store({ done: Math.max(0, Math.min(6, from - 1)), grad: false, offered: true });
    begin();
    let guard = 0, seen = -1;
    while (guard++ < 3000) {
      await t.sleep(120);
      if (!t.byId('cut').hidden && !t.byId('cutSkip').hidden) { t.byId('cutSkip').click(); continue; }
      const mb = document.querySelector('#modal:not([hidden]) .sheetbtns .primary');
      if (mb) { mb.click(); continue; }
      const st = G.game.state();
      if (st.run && st.run.camp === 'act1' && load().grad) break;
      if (st.mode === 'prep' && S.run.camp === CAMP) {
        const go = t.byId('prepGo');
        if (go.disabled) [...document.querySelectorAll('#coll .slot')].forEach(s => { if (go.disabled && !s.classList.contains('in')) s.click(); });
        t.log(`ACADEMY lezione ${S.run.enc + 1}: fasi ${PLAN[S.run.enc].n}, collezione ${S.run.coll.length}, mazzo ${[...document.querySelectorAll('#coll .slot.in')].length}`);
        go.click(); continue;
      }
      if (st.mode === 'plan' && st.enc) {
        const enc = st.enc;
        for (const s of [...document.querySelectorAll('#hand .slot')]) {
          const p = s._ph.slice().sort((x, y) => (y === 6) - (x === 6)).find(q => enc.result[q] === null && !enc.locked[q] && enc.placed[q].length < 2 && s._c.d.x.includes(enc.chain[q].k) && !enc.placed[q].some(o => o._c.d.x.includes(enc.chain[q].k)));
          if (p === undefined) continue;
          s.click(); document.querySelectorAll('.bslot')[p].click();
        }
        t.byId('advanceBtn').click(); await t.sleep(300); continue;
      }
      if (st.mode === 'debrief' && t.byId('nextBtn') && seen !== guard) {
        const off = st.enc.result.filter(r => r === 'off').length;
        t.log(`ACADEMY esito lezione ${st.run.enc + 1}: ${st.enc.chips * st.enc.mult} su ${st.enc.foe.goal}, bloccate ${st.enc.blocked}, fasi fuori gioco ${off}, esiti ${st.enc.result.map(r => r || '-').join('/')}, fase 7 ${st.enc.chain[6].k} con ${st.enc.placed[6].map(o => o._c ? o._c.d.k : (o.d ? o.d.k : '?')).join('+') || 'nulla'}, pulsante «${t.byId('nextBtn').textContent}»`);
        seen = guard; t.byId('nextBtn').click(); await t.sleep(400);
      }
    }
    const s = load();
    t.log(s.grad && G.campaign.current === 'act1' && G.TURNS === ORIG_TURNS ? `ACADEMY OK (lezioni ${s.done}, diploma, Atto I avviato)` : `ACADEMY ERRORE: lezioni ${s.done}, diploma ${s.grad}, campagna ${G.campaign.current}`);
  };
})(window.SLC);
