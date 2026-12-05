/* Scudo 3.0, F7: «Turno di prova», missione 0 facoltativa con Nico.
   Usa il motore vero (campagna 'tutorial' di una sola missione, partita effimera: niente salvataggio) e lo accompagna con suggerimenti
   su un elemento reale dello schermo (anello + freccia). Ogni passo aspetta l'azione del giocatore.
   Si aggancia solo da js/hooks.js: 'newCampaign' (offerta), G.rulesButtons (rigioco dalle regole), 'runIntro', 'afterDebrief', G.autoStops.tutorial. */
(function (G) {
  const SEARCH = location.search, AUTO = /autotest/.test(SEARCH);
  if (/playtest/.test(SEARCH) || (G.prog && G.prog.playtest) || !G.campaign || !G.hooks) return;
  const S = G.st, K = G.k, U = G.ui, A = G.audio;
  const KEY = 'scudo-tutorial-v1';
  const $ = id => document.getElementById(id);
  const low = s => s.charAt(0).toLowerCase() + s.slice(1);

  /* ---------- memoria: l'offerta si fa una volta sola (solo in memoria con ?autotest) ---------- */
  let mem = false;
  const offered = () => { if (AUTO) return mem; try { return !!localStorage.getItem(KEY); } catch (e) { return mem; } };
  const markOffered = () => { mem = true; if (AUTO) return; try { localStorage.setItem(KEY, '1'); } catch (e) { /* senza memoria si riproporrà */ } };

  /* ---------- la missione ---------- */
  const POOL = [['scan'], ['tool'], ['phish'], ['pubexp'], ['acct'], ['c2web'], ['exfil']];   // una tecnica per fase: niente ripiego, tutte fermate da carte di partenza
  function register() {
    const a1 = G.campaign.get('act1'), f0 = a1.foes[0];
    const foe = Object.assign({}, f0, {
      site: G.t("Turno di prova"), tag: G.t("Esercitazione"), goal: 150, reserves: 0, intel: 3, hide: [], pool: POOL.map(l => l.slice()),
      cut: [[], [], [G.t("Sono Nico, il tuo analista."), G.t("Un attacco finto, un turno alla volta: provalo con me.")]],
      brief: G.t("Un attacco simulato, senza rischi e senza salvataggio. Per ogni fase c'è una sola tecnica possibile, così puoi concentrarti sul metodo: leggi il profilo, scegli, schiera, avanza."),
    });
    delete foe.wants; delete foe.hint; delete foe.boss;
    G.campaign.register('tutorial', { foes: [foe], city: [a1.city[0].slice()], story: {} });
  }
  // La cutscene di apertura si accorcia: cartello + scheda dell'avversario con le parole di Nico.
  G.hooks.add('runIntro', async ctx => {
    if (ctx.camp !== 'tutorial') return false;
    const play = G.cut.play;
    G.cut.play = (shots, o) => {
      G.cut.play = play;
      const s = shots.slice();
      return play.call(G.cut, [{ card: { big: G.t("Turno di prova"), sub: G.t("Con Nico · nessun salvataggio") }, hold: 2000 }, s[s.length - 1]], o);
    };
    return true;
  });

  /* ---------- coach: anello, freccia, nuvoletta di Nico ---------- */
  const root = document.createElement('div');
  root.className = 'tut'; root.hidden = true; root.setAttribute('aria-live', 'polite');
  root.innerHTML = '<div class="tut-ring" hidden></div><div class="tut-arrow" hidden><i></i></div>'
    + '<div class="tut-bubble" role="status" hidden><canvas class="tut-port" width="32" height="32" aria-hidden="true"></canvas>'
    + `<div class="tut-body"><p class="tut-who">${G.t("Nico · turno di prova")}</p><p class="tut-text"></p>`
    + `<div class="tut-btns"><button type="button" class="btn small primary tut-next">${G.t("Capito")}</button><button type="button" class="tut-skip">${G.t("Salta tutorial")}</button></div></div></div>`
    + `<button type="button" class="tut-pill" hidden>${G.t("Salta tutorial")}</button>`;
  document.body.appendChild(root);
  const ring = root.querySelector('.tut-ring'), arrow = root.querySelector('.tut-arrow'), bubble = root.querySelector('.tut-bubble');
  const txt = root.querySelector('.tut-text'), nextB = root.querySelector('.tut-next'), pill = root.querySelector('.tut-pill');
  let portDrawn = false;

  let run = null;   // { i, shown, acked, after, skipped, dead, timer, raf, seen: [] }
  const api = { onStep: null, seen: () => (run ? run.seen.slice() : []), current: () => (run && run.shown ? STEPS[run.i].id : null), target: () => (run && run.shown && STEPS[run.i].target ? STEPS[run.i].target() : null), active: () => !!run };
  const hand = () => [...document.querySelectorAll('#hand .slot')].filter(s => !s._off);
  const col = p => document.querySelectorAll('#track .col')[p];
  const inEnc = () => ['plan', 'resolve', 'debrief'].includes(S.mode) && !!S.enc;
  const late = () => S.mode === 'debrief' || (inEnc() && S.enc.turn > 0);   // il primo turno � passato
  const afterPrep = () => ['leaving', 'plan', 'resolve', 'debrief'].includes(S.mode);
  const placedAny = () => S.enc && S.enc.placed.some(l => l.length);
  const plan = () => S.mode === 'plan' && !!S.enc;
  // Fase e carta da insegnare nel turno corrente: una fase non risolta che una carta in mano ferma davvero.
  let pickCache = null;
  function pick() {
    if (!plan()) return { p: -1, slot: null };
    const e = S.enc, ph = G.TURNS[e.turn].ph.filter(p => e.result[p] === null && !e.locked[p] && e.placed[p].length < 2);
    if (pickCache && pickCache.turn === e.turn && !e.result[pickCache.p] && (pickCache.slot === null || document.contains(pickCache.slot))) {
      if (!pickCache.slot || hand().includes(pickCache.slot) || S.sel === pickCache.slot) return pickCache;
    }
    const hs = hand();
    for (const p of ph) {
      const slot = hs.find(s => s._c.d.x.includes(e.chain[p].k) && s._ph.includes(p));
      if (slot) return (pickCache = { turn: e.turn, p, slot });
    }
    return (pickCache = { turn: e.turn, p: ph.find(p => !e.revealed[p]) ?? ph[0] ?? -1, slot: null });
  }
  const redOf = p => { const c = col(p); return c && c.querySelector('.rslot .red'); };

  const STEPS = [
    { id: 'soglia', ack: G.t("Capito"), text: () => G.t("Questa è la soglia: per respingere l'attacco la tua Difesa deve raggiungerla."),
      past: afterPrep, when: () => S.mode === 'prep' && !!$('coll'), target: () => document.querySelector('#prep .brief .facts'), done: () => run.acked === 'soglia' || S.mode !== 'prep',
      show() {   // il mazzo si prepara da solo con le carte utili, evidenziate: sul telefono scegliere 10 carte a mano sarebbe solo attrito
        const pool = new Set(POOL.flat());
        const slots = [...document.querySelectorAll('#coll .slot')], sc = s => s._c.d.x.filter(k => pool.has(k)).length;
        slots.forEach(s => s.classList.toggle('tut-rec', sc(s) > 0));
        slots.filter(s => s.classList.contains('in')).forEach(s => s.click());
        slots.slice().sort((a, b) => sc(b) - sc(a)).forEach(s => { if ($('prepGo').disabled) s.click(); });
      } },
    { id: 'mazzo', text: () => G.t("Ho scelto per te 10 carte che fermano le tecniche di questo attaccante (quelle col bordo giallo): inizia l'attacco."),
      past: afterPrep, when: () => S.mode === 'prep' && !$('prepGo').disabled, target: () => $('prepGo'), done: () => S.mode !== 'prep' },
    { id: 'scout', text: () => G.t("{0} la carta coperta della fase {1}: il SOC la rivela, e la prima analisi è gratis.", [U.tap, pick().p + 1]),
      past: () => late() || (inEnc() && placedAny()), when: () => plan() && S.enc.turn === 0 && pick().p >= 0 && !S.enc.revealed[pick().p] && S.enc.freeScouts > 0, target: () => redOf(pick().p),
      done: () => !plan() || S.enc.revealed[pickCache ? pickCache.p : 0] || placedAny() },
    { id: G.t("carta"), text: () => { const s = pick().slot; return G.t("{0} {1} nella mano: i quadratini blu sulla carta mostrano in quali fasi agisce.", [U.tap, s ? s._c.d.n : G.t("una difesa")]); },
      past: () => late() || (inEnc() && (placedAny() || !!S.sel)), when: () => plan() && !!pick().slot && !S.sel, target: () => pick().slot, done: () => !plan() || !!S.sel || placedAny() || !pick().slot },
    { id: 'schiera', back: G.t("carta"), text: () => G.t("Ora {0} la fase {1} per schierarvi la difesa.", [low(U.tap), pick().p + 1]),
      past: () => late() || (inEnc() && placedAny()), when: () => plan() && !!S.sel && !placedAny(), valid: () => plan() && !!S.sel && !placedAny(), target: () => { const p = S.sel && S.sel._ph.includes(pick().p) ? pick().p : (S.sel ? S.sel._ph.find(q => S.enc.result[q] === null) : -1); return p >= 0 && col(p) ? col(p).querySelector('.bslot') : null; },
      done: () => !plan() || placedAny() },
    { id: 'avanza', text: () => G.t("Avanza risolve le fasi di questo turno: ogni blocco ti dà punti."),
      past: late, when: () => plan() && placedAny() && S.enc.turn === 0, target: () => $('advanceBtn'), done: () => S.mode !== 'plan' || S.enc.turn > 0 },
    { id: 'punti', ack: G.t("Ok, ora gioco io"), text: () => G.t("Difesa = Copertura × Molt, e deve superare la soglia: gli ultimi due turni sono tuoi."),
      past: () => S.mode === 'debrief', when: () => plan() && S.enc.turn >= 1, target: () => document.querySelector('.score .eq'), done: () => run.acked === 'punti' || S.mode === 'debrief' },
    { id: 'debrief', text: () => G.t("Nel debrief trovi il perché di ogni fase e il caso reale: leggilo, poi chiudi da qui."),
      when: () => S.mode === 'debrief' && !!$('nextBtn'), target: () => $('nextBtn'), done: () => !$('nextBtn') || S.mode !== 'debrief',
      show() { const b = $('nextBtn'); if (b) b.textContent = G.t("Concludi il turno di prova"); } },
  ];

  function hide() {
    if (!run) return;
    run.shown = false; cancelAnimationFrame(run.raf);
    ring.hidden = arrow.hidden = bubble.hidden = true;
    pill.hidden = !!run.dead;
  }
  function show(st) {
    run.shown = true; run.seen.push(st.id);
    if (st.show) st.show();
    if (!portDrawn) { try { G.story.portrait(root.querySelector('.tut-port'), 'nico', 'n'); portDrawn = true; } catch (e) { /* ritratto non disponibile */ } }
    txt.textContent = st.text();
    nextB.hidden = !st.ack; nextB.textContent = st.ack || G.t("Capito");
    ring.hidden = bubble.hidden = false; pill.hidden = true;
    root.hidden = false; run.focusFor = null;
    if (!U.calm) U.retrigger(bubble, 'in');
    A.blip(560, .04, 'square', .04);
    if (api.onStep) api.onStep(st.id);
    layout(true);
    const loop = () => { if (!run || !run.shown) return; layout(false); run.raf = requestAnimationFrame(loop); };
    run.raf = requestAnimationFrame(loop);
  }
  // Anello sull'elemento vero, freccia, nuvoletta dal lato che non lo copre. Si rif� a ogni fotogramma: il layout del telefono sposta gli elementi
  // e la mano fissa in basso copre una parte dello schermo (vb = limite basso utile).
  function layout(first) {
    const st = STEPS[run.i], tg = st.target && st.target();
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, bh = bubble.offsetHeight, m = 8, AR = 30;
    if (txt.textContent !== st.text()) txt.textContent = st.text();
    root.style.visibility = $('modal').hidden ? '' : 'hidden';   // sotto una finestra (simulazione, regole) il coach sta zitto
    if (!tg || !document.contains(tg)) { ring.hidden = arrow.hidden = true; bubble.style.transform = `translate3d(0,${vh - bh - m}px,0)`; return; }
    const hd = $('hand'), hr = hd && !hd.hidden ? hd.getBoundingClientRect() : null;
    const stuck = hr && hr.height > 0 && getComputedStyle(hd).position === 'sticky' && !hd.contains(tg);
    let r = tg.getBoundingClientRect();
    const vb = stuck ? Math.min(vh, hr.top) : vh;
    if (first && run.focusFor !== tg && !hd.contains(tg)) {   // porta il bersaglio nella zona libera tra la nuvoletta in alto e la mano in basso
      run.focusFor = tg;
      const lo = m + bh + AR, room = vb - 6 - lo, want = lo + Math.max(0, (room - r.height) / 2), d = r.top - want;
      if (Math.abs(d) > 2 && (r.top < lo || r.bottom > vb - 6)) { window.scrollBy(0, d); r = tg.getBoundingClientRect(); }
    }
    const top = Math.max(r.top, 2), bot = Math.min(r.bottom, vb - 2), left = Math.max(r.left, 2), right = Math.min(r.right, vw - 2);
    ring.hidden = false;
    ring.style.width = Math.max(10, right - left + 8) + 'px'; ring.style.height = Math.max(10, bot - top + 8) + 'px';
    ring.style.transform = `translate3d(${left - 4}px,${top - 4}px,0)`;
    // nuvoletta in alto, salvo che il bersaglio ci stia sotto e non ci sia posto sopra; in basso solo se la mano non c'�
    const gapT = top - (m + bh), gapB = (vb - bh - m) - bot;
    const atBottom = gapT < AR && gapB >= AR;
    bubble.style.transform = `translate3d(0,${Math.round(atBottom ? vb - bh - m : m)}px,0)`;
    // freccia dal lato della nuvoletta, se ci sta; altrimenti dall'altro lato
    const wantDown = !atBottom, roomOn = wantDown ? gapT : gapB, roomOff = wantDown ? (vb - bot) : top;
    let down;
    if (roomOn >= AR) down = wantDown; else if (roomOff >= AR) down = !wantDown; else { arrow.hidden = true; return; }
    arrow.hidden = false;
    const ax = Math.min(Math.max((left + right) / 2 - 12, 4), vw - 28);
    const ay = down ? top - AR + 4 : bot + 6;
    arrow.style.transform = `translate3d(${Math.round(ax)}px,${Math.round(ay)}px,0)`;
    arrow.classList.toggle('down', down);
  }
  function tick() {
    if (!run || run.dead) return;
    if (run.skipped) {   // "Salta": si esce appena il gioco è fermo (prep o plan), senza interrompere animazioni a metà
      if (S.mode === 'prep' || S.mode === 'plan') abort();
      return;
    }
    const st = STEPS[run.i];
    if (!st) { if (!root.hidden && !run.shown) pill.hidden = false; return; }
    if (run.shown) {
      if (st.done()) { hide(); run.i++; run.acked = null; return tick(); }
      if (st.valid && !st.valid()) { hide(); run.i = STEPS.findIndex(x => x.id === st.back); }
      else if (st.when && !st.when() && !st.valid) { /* resta */ }
      return;
    }
    if (st.past && st.past()) { run.i++; run.acked = null; return tick(); }
    if (st.when()) show(st);
    else if (root.hidden || pill.hidden) { root.hidden = false; pill.hidden = !(S.mode === 'plan' || S.mode === 'prep' || S.mode === 'debrief'); }
  }
  nextB.addEventListener('click', () => { if (run && run.shown) { run.acked = STEPS[run.i].id; tick(); } });
  const skip = () => { if (!run || run.dead) return; run.skipped = true; hide(); pill.hidden = true; root.hidden = true; tick(); };
  root.querySelector('.tut-skip').addEventListener('click', skip);
  pill.addEventListener('click', skip);

  /* ---------- avvio, uscita ---------- */
  function cleanup() {
    const e = K.el;
    U.closeModal();
    e.prep.hidden = e.arena.hidden = e.shop.hidden = e.debrief.hidden = true; e.hand.hidden = false;
    G.campaign.use('act1');
    G.game.title();
  }
  function stop() {
    if (!run) return null;
    document.body.classList.remove('tut-on');
    run.dead = true; clearInterval(run.timer); cancelAnimationFrame(run.raf); root.hidden = true; ring.hidden = arrow.hidden = bubble.hidden = pill.hidden = true;
    const after = run.after; run = null; pickCache = null; sync();
    return after;
  }
  function abort() { const after = stop(); cleanup(); if (after) setTimeout(after, 60); }
  function begin(after) {
    if (run) return;
    U.closeModal(); G.cut.closeTitle();
    if (!AUTO) A.music(true);
    register(); document.body.classList.add('tut-on');
    run = { i: 0, shown: false, acked: null, after: after || null, skipped: false, dead: false, seen: [], raf: 0 };
    pickCache = null; sync();
    run.timer = setInterval(tick, 120);
    G.game.newRun({ camp: 'tutorial', neutral: true, ephemeral: true });
  }
  G.hooks.add('afterDebrief', async ctx => {
    if (ctx.camp !== 'tutorial') return false;
    const quiet = run && run.skipped;
    let after = run ? run.after : null, choice = 'start';
    if (!quiet) {
      if (run) { hide(); root.hidden = true; run.i = STEPS.length; }
      const cv = '<canvas class="tut-port big" id="tutEndPort" width="32" height="32" aria-hidden="true"></canvas>';
      choice = await new Promise(res => {
        U.modal(`<div class="tut-end">${cv}<div><p class="kicker">${G.t("Nico")}</p><h2>${G.t("Turno di prova finito")}</h2><p>${G.t("{0} Ora tocca alla campagna vera: in bocca al lupo.", [ctx.win ? G.t("Attacco respinto: hai letto il profilo, schierato e fatto i conti.") : G.t("Anche se è passato qualcosa, ora conosci il metodo: nel debrief c'è il perché.")])}</p></div></div>`,
          [{ label: G.t("Torna al titolo"), fn: () => res('title') }, { label: G.t("Inizia la campagna"), primary: true, fn: () => res('start') }]);
        try { G.story.portrait($('tutEndPort'), 'nico', ctx.win ? 's' : 'n'); } catch (e) { /* ritratto non disponibile */ }
      });
    }
    stop(); cleanup();
    // N10: alla fine "Inizia la campagna" (la scelta del mazzo) oppure "Torna al titolo"; avviata dalle regole non c'e' un "dopo", lo si crea qui.
    if (choice === 'start' && !quiet && !after) after = () => K.chooseStart(o => { A.music(true); G.cut.closeTitle(); K.newRun(o); });
    if (choice === 'title') after = null;
    if (after) setTimeout(after, 60);
    G.tutorial.done = true;
    return true;
  });

  /* ---------- offerta alla prima "Nuova campagna" e rigioco dalle regole ---------- */
  G.hooks.add('newCampaign', async ctx => {
    if (AUTO || offered() || run) return false;
    return new Promise(res => {
      U.modal(`<div class="tut-end"><canvas class="tut-port big" id="tutOfferPort" width="32" height="32" aria-hidden="true"></canvas><div><p class="kicker">${G.t("Nico")}</p><h2>${G.t("Prima volta?")}</h2><p>${G.t("Facciamo un turno di prova insieme: pochi minuti, un attacco finto, e niente viene salvato.")}</p></div></div>`, [
        { label: G.t("Salta, conosco il gioco"), fn: () => { markOffered(); U.closeModal(); res(false); } },
        { label: G.t("Turno di prova"), primary: true, fn: () => { markOffered(); res(true); begin(ctx.start); } },
      ]);
      try { G.story.portrait($('tutOfferPort'), 'nico', 'n'); } catch (e) { /* ritratto non disponibile */ }
    });
  });
  G.rulesButtons = G.rulesButtons || [];
  const rb = { label: G.t("Turno di prova"), fn: () => begin(null) };
  function sync() {   // il pulsante c'è solo dal titolo e fuori da un turno di prova: in campagna non si tocca nulla
    const i = G.rulesButtons.indexOf(rb), want = S.mode === 'title' && !run;
    if (want && i < 0) G.rulesButtons.push(rb); else if (!want && i >= 0) G.rulesButtons.splice(i, 1);
  }
  G.bus.on('title', sync); G.bus.on('run:start', sync);
  sync();

  G.tutorial = api;

  /* ---------- ?autotest=tutorial: un bot guida tutti i passi leggendo ciò che il coach evidenzia ---------- */
  G.autoStops.tutorial = async t => {
    const log = [];
    api.onStep = id => { log.push(id); t.log('TUTORIAL passo ' + id); };
    const byId = t.byId;
    begin(null);
    const expect = STEPS.map(s => s.id);
    let guard = 0, acted = '';
    while (guard++ < 900) {
      await t.sleep(150);
      if (!byId('cut').hidden && !byId('cutSkip').hidden) { byId('cutSkip').click(); continue; }
      const mb = document.querySelector('#modal:not([hidden]) .sheetbtns .primary');
      if (mb) { t.log('TUTORIAL chiusura di Nico'); mb.click(); continue; }
      if (S.mode === 'title' && G.tutorial.done) break;
      const id = api.current(), tg = api.target();
      if (id) {
        if (acted === id + S.mode + (S.enc ? S.enc.turn : '')) continue;
        acted = id + S.mode + (S.enc ? S.enc.turn : '');
        if (id === 'soglia' || id === 'punti') root.querySelector('.tut-next').click();
        else if (tg) tg.click();
        continue;
      }
      if (S.mode === 'plan' && run && run.i >= 6) {   // turni liberi: gioca come il bot della campagna
        const { enc } = G.game.state();
        for (const s of hand()) {
          const p = s._ph.find(q => enc.result[q] === null && !enc.locked[q] && enc.placed[q].length < 2 && s._c.d.x.includes(enc.chain[q].k) && !enc.placed[q].some(o => o._c.d.x.includes(enc.chain[q].k)));
          if (p === undefined) continue;
          s.click(); document.querySelectorAll('.bslot')[p].click();
        }
        byId('advanceBtn').click(); await t.sleep(300);
      }
    }
    const missing = expect.filter(x => !log.includes(x));
    t.log(missing.length || !G.tutorial.done ? `TUTORIAL ERRORE: passi mancanti ${missing.join(',')} (finito: ${!!G.tutorial.done}, modo ${S.mode})` : `TUTORIAL OK (${log.length} passi, modo ${S.mode}, campagna ${G.campaign.current})`);
  };
})(window.SLC);
