/* Scudo, campagna, regole, pulsanti del titolo e avvio. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio, $ = U.$;
  const { AUTO, LIVES, clearSave, defShots, el, loadSave, newCard, openSim, renderJokers, renderStatus, techShots, ui } = K;

  /* ---------- avvio ---------- */
  // Divide un testo in frasi, una per riga della cutscene.
  const sentences = str => (str.match(/[^.!?]+[.!?]+/g) || [str]).map(x => x.trim());
  // Cutscene di una missione: cartello, mappa con zoom sulla città, la città, la scheda dell'avversario.
  function missionShots(i) {
    const f = G.FOES[i], [cx0, cy0] = G.CITY[i], last = i === G.FOES.length - 1;
    return [
      { card: { big: G.t("Missione {0}", [i + 1]), sub: `${f.city} · ${f.site}` }, hold: 2800 },
      { scene: 'map', args: { cur: i }, cam: { z0: 1, z1: 1.75, x0: 96, y0: 54, x1: cx0, y1: cy0, dur: 8 }, place: G.t("{0} · Repubblica di Calvera", [f.city]), lines: f.cut[0] },
      { scene: f.scene, args: last ? { k: 1 } : {}, cam: { z0: 1.3, z1: 1.06, x0: 60, x1: 126, y0: 50, y1: 56, dur: 12 }, glitch: true, place: `${f.city} · ${f.site}`, lines: f.cut[1] },
      { scene: 'dossier', args: { emblem: f.k }, cam: { z0: 1.35, z1: 1, y0: 46, dur: 6 }, place: `${f.n} · ${f.tag}`, lines: f.cut[2], hold: 3000 },
    ];
  }
  // N6: dalla nuova campagna al briefing un solo "Salta" (in alto a destra) salta tutte le scene d'apertura: intro, chiamata di Alba, cutscene della missione.
  const chain = { on: false, skip: false };
  const skipLabels = on => { $('cutSkip').textContent = on ? G.t("Salta l'introduzione") : G.t("Salta"); const s = document.querySelector('.stskip'); if (s) s.textContent = on ? G.t("Salta l'introduzione") : G.t("Salta"); };
  const chainStart = intro => { chain.on = true; chain.skip = false; if (intro) skipLabels(true); };
  const chainEnd = () => { chain.on = false; chain.skip = false; skipLabels(false); };
  document.addEventListener('click', e => { if (chain.on && e.target.closest('#cutSkip, .stskip')) chain.skip = true; }, true);
  // Scene già viste (chiave nuova 'scudo-visti-v1'): dopo una sconfitta o in una nuova campagna non si rivede tutto il filmato,
  // si va dritti al briefing; il filmato resta a richiesta («Rivedi il filmato» nel briefing). Vale per Atto I, Atto II e Accademia.
  const SEEN_KEY = 'scudo-visti-v1', SEEN_CAMPS = ['act1', 'act2', 'academy'];
  let seenMem = {};
  const seen = {
    all() { if (AUTO) return seenMem; try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || {}; } catch (e) { return seenMem; } },
    has(k) { return !!seen.all()[k]; },
    mark(k) { const s = seen.all(); s[k] = 1; seenMem = s; if (AUTO) return; try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch (e) { /* senza memoria il filmato si rivede */ } },
    mission: () => `${S.run.camp || 'act1'}:${S.run.enc}`,
  };
  function enterMission() {
    S.mode = 'cut'; A.track('cut');
    el.arena.hidden = true; el.shop.hidden = true; el.prep.hidden = true;
    if (!chain.on) chainStart();
    const key = seen.mission(), skip = SEEN_CAMPS.includes(S.run.camp || 'act1') && seen.has(key);
    if (SEEN_CAMPS.includes(S.run.camp || 'act1')) seen.mark(key);
    const go = () => chain.skip || skip ? Promise.resolve() : G.cut.play(missionShots(S.run.enc), { cine: true });
    (S.run.ephemeral || chain.skip || skip ? Promise.resolve() : G.story.call(S.run.enc)).then(go).then(() => { chainEnd(); K.openPrep(); });   // capitolo 6: la chiamata di Alba prima della cutscene
  }
  // «Rivedi il filmato» dal briefing: chiamata di Alba (se c'è) e cutscene della missione, poi di nuovo il briefing.
  function replayMission() {
    if (S.mode !== 'prep') return;
    S.mode = 'cut'; A.track('cut');
    (S.run.ephemeral ? Promise.resolve() : G.story.call(S.run.enc)).then(() => G.cut.play(missionShots(S.run.enc), { cine: true })).then(() => { S.mode = 'prep'; A.track('prep'); });
  }
  // o = { deck, threat } scelti in K.chooseStart. Gli effetti di mazzo, minaccia e Quartier generale si fotografano qui (S.run.prog)
  // e restano quelli per tutta la campagna, anche dopo un ricaricamento: comprare QG a campagna in corso vale dalla prossima.
  function newRun(o) {
    U.closeModal();
    // hook Scudo 3.0: o.camp sceglie la campagna (js/hooks.js), o.neutral = mazzo Standard senza QG né minaccia, o.ephemeral = niente salvataggio.
    const camp = G.campaign.use(o && o.camp || 'act1');
    const prog = o && o.neutral ? G.prog.legacy() : G.prog.snapshot(o && o.deck, o && o.threat), setup = G.prog.startSetup(prog.fx, G.DEFS, { funds: 4, lives: LIVES });
    chainStart(true);
    S.run = { enc: 0, lives: setup.lives, maxLives: setup.lives, funds: setup.funds, coll: setup.keys.map(k => newCard(k)), deck: [], jokers: setup.jokers.filter(k => G.J[k]), flags: {}, seen: {}, missed: {}, stats: [], tele: K.teleNew(null, false), prog, camp, ephemeral: !!(o && o.ephemeral) };
    setup.upgrades.forEach(k => { S.run.coll.find(c => c.d.k === k).bonus += setup.upgAmt; });
    renderStatus();
    G.bus.emit('run:start', { camp, run: S.run, o: o || {} });   // hook Scudo 3.0
    if (camp !== 'act1') { S.mode = 'cut'; A.track('cut'); return G.hooks.first('runIntro', { camp, o: o || {} }).then(enterMission); }
    if (S.seenIntro || seen.has('intro')) { S.seenIntro = true; return enterMission(); }
    S.seenIntro = true; seen.mark('intro'); S.mode = 'cut'; A.track('cut');
    G.cut.play([
      { card: { big: G.t("Repubblica di Calvera"), sub: G.t("Sei settimane prima delle elezioni") }, hold: 3400 },
      { scene: 'map', args: { cur: -1 }, cam: { z0: 1, z1: 1.18, dur: 12 }, place: G.t("Repubblica di Calvera"), lines: G.STORY.intro[0] },
      { scene: 'rocca', args: { k: 0, k1: .28 }, cam: { z0: 1.35, x0: 96, x1: 138, y0: 78, y1: 36, dur: 9 }, place: G.t("Rocca Ardenza · la capitale"), lines: G.STORY.intro[1] },
      { scene: 'dossier', args: { emblem: 'scudo' }, cam: { z0: 1.35, z1: 1, y0: 46, dur: 6 }, place: G.t("Scudo · squadra nazionale di risposta"), lines: G.STORY.intro[2] },
      { scene: 'map', args: { cur: 'all' }, cam: { z0: 1.18, z1: 1, dur: 9 }, glitch: true, place: G.t("Repubblica di Calvera"), lines: G.STORY.intro[3], hold: 3200 },
    ], { cine: true }).then(enterMission);
  }
  const RULES = `<p class="kicker">${G.t("Come si gioca")}</p><h2>${G.t("Le regole in breve")}</h2>
      <ul class="rules rules5">
        <li><strong>${G.t("Prepara.")}</strong> ${G.t("Scegli le 10 carte difesa da portare in missione.")}</li>
        <li><strong>${G.t("Schiera.")}</strong> ${G.t("Un attacco ha 7 fasi: metti ogni difesa nella fase dove funziona (quadratini blu).")}</li>
        <li><strong>${G.t("Avanza.")}</strong> ${G.t("Ogni blocco aggiunge Copertura e Molt: Difesa = Copertura × Molt.")}</li>
        <li><strong>${G.t("Vinci.")}</strong> ${G.t("Raggiungi la soglia e blocca la fase 7, l'Obiettivo.")}</li>
        <li><strong>${G.t("Impara.")}</strong> ${G.t("Dopo ogni attacco il resoconto spiega cosa avrebbe fermato ogni tecnica.")}</li>
      </ul>
      <details class="more allrules"><summary>${G.t("Tutte le regole")}</summary>
      <ul class="rules">
        <li><strong>${G.t("Prepara.")}</strong> ${G.t("Prima di ogni missione leggi il briefing e scegli quali carte portare. Il mazzo è piccolo: non puoi coprire tutto.")}</li>
        <li><strong>${G.t("Schiera.")}</strong> ${G.t("Un attacco è una kill chain: 7 fasi che l'attaccante percorre in ordine, dalla ricognizione all'obiettivo. Durante l'attacco metti ogni difesa nella fase in cui agisce (la carta la indica con i quadratini blu). Ogni carta costa crediti. Puoi schierare anche sulle fasi dei turni successivi e riprendere una carta finché la sua fase non è risolta. Le carte in mano e i crediti non spesi restano per il turno dopo.")}</li>
        <li><strong>${G.t("Indaga.")}</strong> ${G.t("Le tecniche dell'attaccante sono coperte; sotto ognuna vedi quelle possibili secondo il profilo. Il SOC, il centro che sorveglia la rete, ne rivela una: la prima analisi di ogni turno è gratis, le altre costano 1 credito.")}</li>
        <li><strong>${G.t("Avanza.")}</strong> ${G.t("L'attacco si risolve in 3 turni. Ogni blocco aggiunge alla Copertura i punti della carta e al Molt (il moltiplicatore, che parte da 1) +2 nelle fasi 1-3 e +1 nelle fasi 4-7. La Difesa è Copertura × Molt. Esempio: una carta da 30 che blocca in fase 1 porta la Copertura a 30 e il Molt a 3, quindi la Difesa a 90.")}</li>
        <li><strong>${G.t("Spezza la catena.")}</strong> ${G.t("Ogni fase bloccata costringe l'attaccante a scoprirsi: la prima carta ancora coperta dei turni successivi si gira.")}</li>
        <li><strong>${G.t("Occhio alle riserve.")}</strong> ${G.t("Un attaccante bloccato può spendere una riserva (ne ha un numero limitato) per ripiegare su un'altra tecnica della stessa fase. Serve una seconda difesa, indipendente dalla prima, che fermi il ripiego: due copie della stessa carta, o una carta sola che copre entrambe le tecniche, non bastano, perché un solo controllo è un unico punto di rottura. Se il ripiego passa la fase non vale nulla. Dove il profilo prevede una sola tecnica, l'attaccante non ha ripiego.")}</li>
        <li><strong>${G.t("Vinci.")}</strong> ${G.t("L'attacco è respinto se la Difesa raggiunge la soglia e la fase 7, Obiettivo, è bloccata. Se la fase 7 passa hai perso, qualunque sia il punteggio.")}</li>
        <li><strong>${G.t("Conseguenze.")}</strong> ${G.t("Fase 5 passata: l'attaccante lascia una backdoor (1 riserva in più la prossima volta). Fase 7 passata: dati esfiltrati (nessuna fase nota la prossima volta) oppure fino a 3 fondi persi. Un attacco perso costa 1 Resilienza; a zero la campagna finisce.")}</li>
        <li><strong>${G.t("Rinforza.")}</strong> ${G.t("Tra una missione e l'altra spendi i fondi in carte nuove, joker e potenziamenti. Se vinci ricevi 5 fondi (7 contro un boss), più 1 per ogni credito avanzato (massimo 3); se perdi ne ricevi 2. I debiti tecnici danno fondi subito ma lasciano un punto debole finché non li estingui.")}</li>
        <li><strong>${G.t("Impara.")}</strong> ${G.t("Nelle prime due missioni il gioco ti dice quali difese fermano ogni tecnica. Poi lo dice solo nel debrief: le simulazioni restano sempre a disposizione. Nel debrief trovi anche come riconoscere ogni tecnica e i limiti delle difese: nella realtà nessun controllo è infallibile.")}</li>
      </ul></details>`;
  // hook Scudo 3.0: G.rulesButtons = [{ label, fn }] aggiunge pulsanti alla finestra delle regole (es. il tutorial).
  // N10: la prima voce delle regole e' il turno di prova (se disponibile), in cima alla finestra.
  const showRules = () => {
    const extra = (G.rulesButtons || []).slice(), lead = extra.shift();
    const sheet = U.modal(RULES, extra.concat([{ label: G.t("Chiudi"), primary: true, fn: U.closeModal }]), { dismiss: true });
    if (lead) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn primary ruleslead'; b.textContent = lead.label;
      b.addEventListener('click', lead.fn); sheet.insertBefore(b, sheet.firstChild);
    }
  };
  function title() {
    S.mode = 'title';
    renderJokers(); ui();
    A.track('cut');
    const s = loadSave();
    if (!s) G.campaign.use('act1');   // hook Scudo 3.0
    $('contBtn').hidden = !s;
    if (s) $('contBtn').textContent = G.t("Continua · missione {0}", [s.enc + (s.stage === 'shop' ? 2 : 1)]);
    G.cut.title();
    G.bus.emit('title', {});   // hook Scudo 3.0
  }
  const begin = fn => { A.music(true); syncAudio(); G.cut.closeTitle(); fn(); };
  $('startBtn').addEventListener('click', () => {
    const start = () => K.chooseStart(o => begin(() => newRun(o)));
    // hook Scudo 3.0: 'newCampaign' può proporre il tutorial prima della scelta del mazzo; chi restituisce true chiama ctx.start() quando ha finito.
    const go = () => G.hooks.first('newCampaign', { start }).then(h => { if (!h) start(); });
    if (!loadSave()) return go();
    U.modal(`<p class="kicker">${G.t("Campagna salvata")}</p><h2>${G.t("Ricominciare da capo?")}</h2><p>${G.t("C'è una campagna in corso. Iniziandone una nuova il salvataggio verrà sostituito.")}</p>`, [
      { label: G.t("Annulla"), fn: U.closeModal },
      { label: G.t("Ricomincia"), primary: true, fn: () => { U.closeModal(); clearSave(); go(); } },
    ], { dismiss: true });
  });
  $('contBtn').addEventListener('click', () => { const s = loadSave(); if (s) begin(() => K.resume(s)); });
  $('helpBtn').addEventListener('click', showRules);
  $('rulesBtn').addEventListener('click', showRules);
  function syncAudio() {
    el.sfxBtn.textContent = A.isSfx() ? G.t("Effetti attivi") : G.t("Effetti spenti");
    el.sfxBtn.setAttribute('aria-pressed', String(A.isSfx()));
    el.musBtn.textContent = A.isMusic() ? G.t("Musica attiva") : G.t("Musica spenta");
    el.musBtn.setAttribute('aria-pressed', String(A.isMusic()));
  }
  // Effetto CRT: righe di scansione e vignettatura, disattivabili.
  const CRT_KEY = 'spezza-la-catena-crt';
  function syncCrt(on) {
    document.body.classList.toggle('nocrt', !on);
    $('crtBtn').textContent = on ? G.t("Effetto CRT attivo") : G.t("Effetto CRT spento");
    $('crtBtn').setAttribute('aria-pressed', String(on));
  }
  let crtOn = true;
  try { crtOn = localStorage.getItem(CRT_KEY) !== 'off'; } catch (e) { /* preferenza non disponibile */ }
  $('crtBtn').addEventListener('click', () => {
    crtOn = !crtOn; syncCrt(crtOn);
    try { localStorage.setItem(CRT_KEY, crtOn ? 'on' : 'off'); } catch (e) { /* preferenza non salvata */ }
  });
  syncCrt(crtOn);

  el.advanceBtn.addEventListener('click', K.advance);
  el.discardBtn.addEventListener('click', K.discardSel);
  el.redrawBtn.addEventListener('click', K.redrawHand);
  el.howBtn.addEventListener('click', () => { if (S.mode === 'plan' && S.sel) openSim(defShots(S.sel._c.d)); });
  el.sfxBtn.addEventListener('click', () => { A.setSfx(!A.isSfx()); syncAudio(); });
  el.musBtn.addEventListener('click', () => { A.music(!A.isMusic()); syncAudio(); });

  G.game = { newRun, title,   // hook Scudo 3.0: title() per tornare al titolo dalle funzioni nuove
    simTech: k => openSim(techShots(G.T[k])), simDef: k => openSim(defShots(G.D[k])) };
  // Lo stato interno (carte coperte comprese) è visibile solo allo strumento di sviluppo ?autotest.
  if (AUTO) G.game.state = () => ({ run: S.run, enc: S.enc, mode: S.mode });
  syncAudio();
  title();
  G.story.boot();   // capitolo 6: avvio di SCUDO-OS, solo al primo lancio

  // Esportati agli altri file.
  Object.assign(K, { enterMission, newRun, sentences, replayMission, seen });
})(window.SLC);
