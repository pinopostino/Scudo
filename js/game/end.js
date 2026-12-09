/* Scudo, fine dell'attacco e della campagna: riepilogo, quiz, esportazione. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio, $ = U.$;
  const { LIVES, PLAYTEST, acts, announce, clearSave, el, fadeTo, fire, has, openSim, quake, renderJokers, renderStatus, save, say, setNum, techShots, ui } = K;

  // "Prossima volta": una sola riga calcolata dal log, la prima cosa utile da cambiare.
  function nextTip(win) {
    const miss = S.enc.log.filter(l => !l.ok), inDeck = k => S.run.deck.some(c => c.d.k === k), inColl = k => S.run.coll.some(c => c.d.k === k);
    // Una carta conta come «a disposizione» solo se era in mano quando la fase si è risolta (handK); se l'avevi già schierata altrove, lo si dice.
    const usedAt = k => S.enc.log.filter(l => (l.placedK || []).includes(k)).map(l => l.p);
    for (const l of miss) {
      const t = l.techs[l.techs.length - 1], here = l.placedK || [];
      const d = l.handK && G.countersOf(t.k).find(x => l.handK.includes(x.k) && !here.includes(x.k));
      if (d && l.credits !== undefined && d.c > l.credits) return G.t("Avevi {0} in mano, ma per la fase {1} non ti restavano crediti ({2} su {3}): spendi meno nelle fasi che hanno già una difesa.", [d.n, l.p + 1, l.credits, d.c]);
      if (d) return G.t("Avevi {0} in mano ma non l'hai schierata in fase {1}.", [d.n, l.p + 1]);
    }
    for (const l of miss) {
      const t = l.techs[l.techs.length - 1], here = l.placedK || [];
      const d = G.countersOf(t.k).find(x => inDeck(x.k) && !here.includes(x.k) && usedAt(x.k).some(p => p !== l.p) && !(l.handK || []).includes(x.k));
      if (d) {
        const alt = G.countersOf(t.k).find(x => x.k !== d.k && inColl(x.k));
        return alt ? G.t("{0} serviva anche in fase {1}, ma l'avevi già usata in fase {2}: porta anche {3}, che ferma «{4}».", [d.n, l.p + 1, usedAt(d.k)[0] + 1, alt.n, G.t(t.pl)])
          : G.t("{0} serviva anche in fase {1}, ma l'avevi già usata in fase {2}: una seconda difesa contro «{3}» libera la carta.", [d.n, l.p + 1, usedAt(d.k)[0] + 1, G.t(t.pl)]);
      }
    }
    for (const l of miss) {
      const t = l.techs[l.techs.length - 1], d = l.handK && G.countersOf(t.k).find(x => inDeck(x.k) && !l.handK.includes(x.k) && !usedAt(x.k).length);
      if (d) return G.t("{0} era nel mazzo ma non ti è arrivata in mano in tempo per la fase {1}: con «Scarta» cambi le carte che non servono.", [d.n, l.p + 1]);
    }
    for (const l of miss) {
      const t = l.techs[l.techs.length - 1], d = G.countersOf(t.k).find(x => inColl(x.k) && !inDeck(x.k));
      if (d) return G.t("{0} era in collezione: portala nel mazzo per fermare «{1}» (fase {2}).", [d.n, G.t(t.pl), l.p + 1]);
    }
    if (miss.length && S.enc.credits > 0) return G.t("Avevi {0} crediti non spesi: schiera più difese prima di avanzare.", [S.enc.credits]);
    if (miss.length) { const l = miss[0], t = l.techs[l.techs.length - 1], d = G.countersOf(t.k)[0]; return G.t("Per fermare «{0}» (fase {1}) serve {2}: cercala nel negozio.", [G.t(t.pl), l.p + 1, d ? d.n : '']); }
    return win ? G.t("Nessun punto debole: continua così.") : G.t("Prova a coprire più fasi con difese diverse.");
  }
  async function endEncounter() {
    S.mode = 'ending'; ui();
    if (has('depth') && S.enc.layers >= 3) {
      S.enc.mult *= 2; fire('depth'); setNum(el.mult, S.enc.mult); el.multBox.classList.add('hot');
      quake(); A.blip(880, .14);
      await U.sleep(600);
    }
    const total = S.enc.chips * S.enc.mult, foe = S.enc.foe;
    // Si vince solo se l'attaccante non ha raggiunto l'obiettivo: una Difesa alta non compensa la fase 7 passata.
    // Accademia: una lezione mette in gioco solo le prime fasi (foe.phases); la regola della fase 7 vale solo se la fase 7 è in gioco.
    const inPlay = foe.phases || [0, 1, 2, 3, 4, 5, 6];
    const reached = !foe.duel && inPlay.includes(6) && S.enc.result[6] !== 'ok';
    // hook Scudo 3.0: Sfida a due, il difensore vince se blocca la fase 7 più un'altra fase, oppure 3 fasi (G.duelRules.defenderWins).
    const win = foe.duel ? G.duelRules.defenderWins(S.enc.result) : total >= foe.goal && !reached;
    await U.countTo(el.total, total, 800);
    setNum(el.total, total);
    el.stamp.textContent = win ? G.t("CATENA SPEZZATA") : 'VIOLAZIONE';
    el.stamp.classList.toggle('lose', !win); el.stamp.hidden = false;
    quake();
    if (win) G.fx.confetti();
    el.total.closest('.box').classList.toggle('won', win);
    if (win) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => A.blip(f, .16), i * 110));
    else [300, 220, 160].forEach((f, i) => setTimeout(() => A.blip(f, .22, 'sawtooth', .05), i * 140));

    // Conseguenze delle fasi passate
    const cons = [], last = S.run.enc === G.FOES.length - 1;
    if (S.enc.result[4] === 'ko' && !foe.duel) {   // hook Scudo 3.0: la Sfida a due non ha conseguenze di campagna
      S.run.flags.backdoor = true;
      cons.push(G.t("Fase 5 passata: l'attaccante lascia una backdoor. Nella prossima missione avrà 1 riserva in più."));
    }
    if (reached) {
      if (S.enc.chain[6].k === 'exfil') {
        S.run.flags.noIntel = true;
        cons.push(G.t("Fase 7 passata: i dati esfiltrati aiutano chi verrà dopo. Nella prossima missione non avrai fasi note all'inizio."));
      } else {
        const lost = Math.min(3, S.run.funds); S.run.funds -= lost;
        cons.push(G.t("Fase 7 passata: {0}. Il ripristino ti costa {1} fondi.", [S.enc.chain[6].k === 'ransom' ? G.t("il ransomware cifra i dati") : G.t("i dati vengono distrutti"), lost]));
      }
    }
    const F = K.fx(), P = S.run.prog;
    let hqFunds = 0;
    if (!win && !foe.duel) {
      const why = reached ? G.t("L'attaccante ha raggiunto l'obiettivo") : G.t("Soglia non raggiunta");
      // QG, Backup offline: poche volte per campagna una missione persa non costa Resilienza (non nell'ultima missione).
      if (F.shield > P.shielded && !last) {
        P.shielded++; hqFunds += F.shieldFunds;
        cons.push(G.t("{0}. Il backup offline ti fa ripristinare senza pagare: non perdi Resilienza{1} (usato {2} su {3}).", [why, F.shieldFunds ? ` ${G.t("e recuperi {0} fondi", [F.shieldFunds])}` : '', P.shielded, F.shield]));
      } else if (has('insurance') && !last) {
        S.run.jokers = S.run.jokers.filter(k => k !== 'insurance'); renderJokers();
        cons.push(G.t("{0}. La polizza cyber copre il danno e si esaurisce: non perdi Resilienza.", [why]));
      } else {
        S.run.lives--;
        cons.push(G.t("{0}: perdi 1 Resilienza.", [why]));
      }
    }
    // Le tecniche passate restano annotate per il riepilogo di fine campagna.
    S.enc.log.forEach(l => { if (!l.ok) { const k = (l.techs[1] || l.techs[0]).k; S.run.missed[k] = (S.run.missed[k] || 0) + 1; } });
    // Dati anonimi per il playtest: esito e scelte di ogni missione (i secondi ripartono se la pagina è stata ricaricata).
    const T = K.teleTick(), uniq = a => [...new Set(a)];
    (S.run.stats = S.run.stats || []).push({
      mission: S.run.enc + 1, city: foe.city, win, total, goal: foe.goal, blocked: S.enc.blocked, objectiveReached: reached,
      seconds: Math.round((Date.now() - S.enc.t0) / 1000), discardsLeft: S.enc.discards,
      phases: S.enc.log.map(l => ({ phase: l.p + 1, techniques: l.techs.map(t => t.k), blocked: l.ok, by: l.byK, wrong: l.wrong })),
      // Aggiunte per il playtest: tempo dal briefing al debrief, scelte sul mazzo, uso delle difese, jokers, analisi del SOC.
      missionSeconds: T && T.m !== null ? Math.round(T.m / 1000) : null, campaignSeconds: T ? Math.round(T.c / 1000) : null,
      deck: S.run.deck.map(c => c.d.k), placed: uniq(S.enc.log.flatMap(l => l.placedK || [])), blockedBy: uniq(S.enc.log.flatMap(l => l.byK || [])),
      jokers: S.run.jokers.slice(), socAnalyses: T ? T.scouts : null,
    });
    if (T) T.m = null;
    const dead = S.run.lives <= 0, closing = dead || last;
    // hook Scudo 3.0: notifica a Archivio, obiettivi, Operazione del giorno (js/hooks.js)
    G.bus.emit('mission:end', { win, total, goal: foe.goal, reached, enc: S.run.enc, camp: S.run.camp || 'act1', foe, result: S.enc.result.slice(), log: S.enc.log, blocked: S.enc.blocked, scouts: S.enc.scoutsUsed || 0, credits: S.enc.credits, jokers: S.run.jokers.slice(), lives: S.run.lives, dead, last, ephemeral: !!S.run.ephemeral });
    // Nell'ultima missione non c'è un negozio dopo: niente ricompensa da mostrare.
    // Server sequestrato e bonus di campagna: decisi e applicati al profilo subito, prima di qualunque animazione. Senza progressione sono null.
    S.run.server = S.run.ephemeral ? null : G.prog.serverFor({ win, result: S.enc.result, log: S.enc.log, mission: S.run.enc });
    S.run.campaign = closing && win && !S.run.ephemeral ? G.prog.campaignBonus({ win: true, deck: P.deck, threat: P.threat }) : null;
    if (!closing) hqFunds += F.shopFunds;
    const reward = (closing ? 0 : win ? 5 + Math.min(3, S.enc.credits) + (foe.boss ? 2 : 0) : 2) + hqFunds;
    S.run.funds += reward;
    renderStatus();
    // Il salvataggio passa subito al negozio: ricaricare la pagina non annulla l'esito.
    S.shopState = null;
    if (closing) clearSave(); else save('shop');

    const head = win ? G.t("Attacco respinto: {0} fasi bloccate su {1}", [S.enc.blocked, inPlay.length])
      : reached ? G.t("Violazione: l'attaccante ha raggiunto l'obiettivo") : G.t("Violazione: Difesa {0} su {1}", [total, foe.goal]);
    const lead = win ? G.t("Hai fermato l'attaccante prima dell'obiettivo. Ogni fase bloccata è un anello spezzato; quelle rimaste scoperte hanno comunque un costo.")
      : reached ? G.t("La fase 7 è passata: qualunque punteggio tu abbia fatto, l'attaccante ha ottenuto ciò che voleva. Qui sotto, fase per fase, le difese che in questo gioco coprono ogni tecnica. Nella realtà nessun controllo è infallibile: apri i dettagli per i limiti.")
        : G.t("L'attaccante ha trovato troppe fasi scoperte. Qui sotto, fase per fase, le difese che in questo gioco coprono ogni tecnica. Nella realtà nessun controllo è infallibile: apri i dettagli per i limiti.");
    announce(`${head}.`);
    const okMark = on => `<span class="mark ${on ? 'yes' : 'no'}" aria-label="${on ? G.t("sì") : G.t("no")}">${on ? '✓' : '✗'}</span>`;
    // Dopo la missione una schermata sola: il titolo della Gazzetta in una riga e la storia a richiesta (Leggi / Guarda la storia).
    const paper = !S.run.ephemeral && ((G.STORY.news || [])[S.run.enc] || {})[win ? 'win' : 'loss'];
    const storyRow = S.run.ephemeral || closing ? '' : `<div class="afterrow">${paper ? `<p class="newsline"><span>${G.t("Gazzetta di Calvera")}</span> «${paper[0]}»</p><button type="button" class="btn small" id="newsBtn">${G.t("Leggi la Gazzetta")}</button>` : ''}<button type="button" class="btn small" id="storyBtn">${G.t("Guarda la storia")}</button></div>`;
    el.debrief.innerHTML = `<h2>${head}</h2>
      <ul class="dsum">
        <li>${G.t("Difesa {0} = {1} × {2} su {3}", [total, S.enc.chips, S.enc.mult, foe.goal])} ${okMark(total >= foe.goal)}</li>
        ${inPlay.includes(6) ? `<li>${reached ? G.t("Fase 7 passata: l'attaccante ha raggiunto l'obiettivo") : G.t("Fase 7 bloccata")} ${okMark(!reached)}</li>` : ''}
        <li><strong>${G.t("Prossima volta:")}</strong> ${nextTip(win)}</li>
      </ul>
      <details class="more dphases"><summary>${G.t("Fase per fase")}</summary>
      <p>${lead}</p>
      <ol>${S.enc.log.map(K.logLine).join('')}</ol></details>
      ${cons.length ? `<h3>${G.t("Conseguenze")}</h3><ul class="cons">${cons.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
      <div class="realcase"><h3>${G.t("Caso reale · {0}", [foe.real.t])}</h3><p>${foe.real.d}</p><p><strong>${G.t("Lezione.")}</strong> ${foe.real.l}</p></div>
      ${closing ? '' : `<p class="reward">${G.t("Ricompensa: +{0} fondi{1}{2}.", [reward, win && S.enc.credits ? ` ${G.t("(di cui {0} per i crediti risparmiati)", [Math.min(3, S.enc.credits)])}` : '', hqFunds ? G.t("{0} {1} dal Quartier generale{2}", [win && S.enc.credits ? ',' : G.t(" (di cui"), hqFunds, win && S.enc.credits ? '' : ')']) : ''])}</p>`}
      ${G.prog.serverHtml(S.run.server)}${G.prog.serverHtml(S.run.campaign)}
      ${storyRow}
      <button class="btn primary" id="nextBtn" type="button">${closing ? G.t("Fine della campagna") : G.t("Vai al negozio")}</button>
      ${PLAYTEST ? `<button class="btn" id="expBtn" type="button">${G.t("Esporta dati partita")}</button>` : ''}`;
    if (PLAYTEST) $('expBtn').addEventListener('click', exportData);
    const nb = $('newsBtn'); if (nb) nb.addEventListener('click', () => G.story.news(S.run.enc, win));
    const sb = $('storyBtn'); if (sb) sb.addEventListener('click', () => {
      const n = G.FOES.length, m0 = S.mode; S.mode = 'cut'; A.track('cut');
      const eclipse = win ? G.cut.play([{ scene: 'eclipse', args: { from: S.run.enc / n, k: (S.run.enc + 1) / n }, cam: { z0: 1, z1: 1.18, dur: 8 }, place: G.t("{0} · cosa scopri", [foe.city]), lines: K.sentences(foe.after), hold: 3000 }], { cine: true }) : Promise.resolve();
      eclipse.then(() => G.story.between(S.run.enc, win)).then(() => { S.mode = m0; A.track('attack'); });
    });
    el.debrief.querySelectorAll('.see').forEach(b => b.addEventListener('click', () => openSim(techShots(G.T[b.dataset.k]))));
    $('nextBtn').addEventListener('click', async () => {
      A.blip(380, .08, 'triangle', .06);
      // Progressione: il server sequestrato (G.ui.reward, js/game/profileui.js) si apre quando si lascia il resoconto, prima di Sala operativa e negozio.
      if (S.mode === 'reward') return;
      if (S.run.server || S.run.campaign) { const m0 = S.mode; S.mode = 'reward'; await G.ui.reward.play([S.run.server, S.run.campaign]); S.mode = m0; }
      // Capitolo 6: sala operativa, finale, titoli di coda e messaggio dopo i titoli prima del riepilogo.
      if (await G.hooks.first('afterDebrief', { enc: S.run.enc, win, closing, dead, camp: S.run.camp || 'act1' })) return;   // hook Scudo 3.0 (Operazione del giorno)
      if (dead || last) { S.mode = 'cut'; return G.story.epilogue(S.run.enc, dead ? false : win).then(() => ending(dead ? false : win)); }
      if (S.mode !== 'debrief') return;
      // La storia (luna, sala operativa, canale) non parte più da sola: è nel pulsante «Guarda la storia» del resoconto.
      S.mode = 'leaving';
      return fadeTo(el.arena, () => G.hooks.run('beforeShop', { enc: S.run.enc, win, camp: S.run.camp || 'act1' }).then(() => K.openShop()));   // hook Scudo 3.0: eventi tra missioni
    });
    await U.sleep(900);
    el.hand.hidden = true; el.debrief.hidden = false;
    S.defaultInfo = U.touch ? G.t("Tocca le carte dell'attaccante per rivederle in azione.") : G.t("Passa sopra le carte dell'attaccante per rileggere ogni tecnica e le difese che la fermano.");
    say(S.defaultInfo);
    S.mode = 'debrief';
  }
  async function ending(win) {
    S.mode = 'cut'; A.track('cut');
    if (await G.hooks.first('ending', { win, camp: S.run.camp || 'act1' })) return over(win);   // hook Scudo 3.0: finale dell'Atto II
    G.cut.play(win ? [
      { card: { big: G.t("Alba"), sub: G.t("Rocca Ardenza · il giorno dopo il voto") }, hold: 2800 },
      { scene: 'rocca', args: { dawn: true }, cam: { z0: 1.3, z1: 1, y0: 70, y1: 54, dur: 12 }, place: G.t("Rocca Ardenza · alba"), lines: K.sentences(G.STORY.win), hold: 3200 },
      { card: { big: G.t("La catena si è spezzata"), sub: G.t("Campagna completata") }, hold: 3200 },
    ] : [
      { scene: 'rocca', args: { dark: true, k: 1 }, cam: { z0: 1, z1: 1.25, y0: 54, y1: 70, dur: 12 }, glitch: true, place: G.t("Repubblica di Calvera"), lines: K.sentences(G.STORY.lose), hold: 3200 },
      { card: { big: G.t("Calvera è al buio"), sub: G.t("Campagna terminata") }, hold: 3200 },
    ], { cine: true }).then(() => over(win));
  }
  function over(win) {
    S.mode = 'over'; clearSave();
    G.bus.emit('campaign:end', { win, camp: S.run.camp || 'act1', run: S.run });   // hook Scudo 3.0
    U.modal((win
      ? `<p class="kicker">${G.t("Campagna completata")}</p><h2>${G.t("La catena si è spezzata")}</h2>
         <p>${G.t("Hai chiuso con {0} Resilienza su {1} e una collezione di {2} carte.", [S.run.lives, S.run.maxLives || LIVES, S.run.coll.length])}</p>`
      : `<p class="kicker">${G.t("Campagna terminata · missione {0} di {1}", [S.run.enc + 1, G.FOES.length])}</p><h2>${G.t("Calvera è al buio")}</h2><p>${G.t("Puoi riprovare: le missioni restano le stesse, ma le tecniche che gli avversari usano cambiano a ogni campagna.")}</p>`) + G.prog.serverHtml(S.run.campaign) + profLine() + recapHtml(),
      [{ label: G.t("Quiz finale · 6 domande"), fn: quiz }, { label: G.t("Esporta dati partita"), fn: exportData }, { label: G.t("Nuova campagna"), primary: true, fn: () => K.startNew() }]);
  }
  // Grado, XP e Reputazione del profilo (niente con ?playtest).
  function profLine() {
    if (!G.prog.enabled) return '';
    const r = G.prog.rankInfo();
    return `<p class="profline">${G.t("Grado:")} <strong>${r.n}</strong> ${G.t("· {0} XP{1} · Reputazione: {2}", [r.xp, r.next ? ` ${G.t("(prossimo: {0}, a {1} XP)", [r.next.n, r.next.xp])}` : '', G.prog.state.rep])}</p>`;
  }
  // Scarica un file JSON con i dati della campagna: nessun dato personale, solo scelte ed esiti.
  function exportData() {
    const stats = S.run.stats || [], T = K.teleTick(), last = stats[stats.length - 1];
    // Per ogni difesa: in quante missioni era nel mazzo, in quante è stata schierata, in quante ha bloccato qualcosa.
    const defenseUse = {};
    stats.forEach(m => {
      [['deck', m.deck], ['placed', m.placed], ['blocked', m.blockedBy]].forEach(([f, ks]) => (ks || []).forEach(k => {
        const u = defenseUse[k] || (defenseUse[k] = { deck: 0, placed: 0, blocked: 0 }); u[f]++;
      }));
    });
    const data = {
      game: G.t("Scudo"), format: 1, exported: new Date().toISOString(),
      missionReached: S.run.enc + 1, lives: S.run.lives, jokers: S.run.jokers, collection: S.run.coll.map(c => c.d.k),
      missions: stats, missed: S.run.missed || {}, quiz: S.run.quiz || null,
      campaignSeconds: last && last.campaignSeconds != null ? last.campaignSeconds : T ? Math.round(T.c / 1000) : null, defenseUse,
    };
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `scudo-partita-${data.exported.slice(0, 16).replace(/[:T]/g, '-')}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  // Riepilogo: le tecniche passate più spesso, con le difese che le coprono e come riconoscerle.
  function recapHtml() {
    const missed = S.run.missed || {};
    const ks = Object.keys(missed).filter(k => G.T[k]).sort((a, b) => missed[b] - missed[a]).slice(0, 6);
    if (!ks.length) return `<p>${G.t("In tutta la campagna nessuna tecnica è passata.")}</p>`;
    return `<h3>${G.t("Le tecniche che ti sono sfuggite")}</h3><ul class="recap">${ks.map(k => {
      const t = G.T[k];
      return `<li><strong>${G.t(t.pl)}</strong> <small>${G.t("{0} · fase {1} · {2}", [`${t.n} ${t.id}`, t.p + 1, missed[k] > 1 ? G.t("{0} volte", [missed[k]]) : G.t("una volta")])}</small><br>${G.t("La fermano: {0}.", [G.countersOf(k).map(d => d.n).join(', ')])}<br><em>${G.t("Come riconoscerla:")}</em> ${t.ind}</li>`;
    }).join('')}</ul>`;
  }
  // Quiz finale: tre domande sulle fasi e tre sulle difese. Le domande sulle difese partono dalle tecniche
  // sfuggite in campagna, così il quiz ripassa proprio gli errori del giocatore.
  function quiz() {
    const missed = S.run.missed || {}, can = k => G.T[k] && G.countersOf(k).length;
    const hard = Object.keys(missed).filter(can).sort((a, b) => missed[b] - missed[a]);
    const ctl = [...hard, ...U.shuffle(G.TECH.flat().map(t => t.k).filter(k => can(k) && !hard.includes(k)))]
      .slice(0, 3).map(k => ({ kind: 'control', t: G.T[k] }));
    const qs = [...U.shuffle(G.TECH.flat().filter(t => !ctl.some(q => q.t.k === t.k))).slice(0, 3).map(t => ({ kind: 'phase', t })), ...ctl];
    const N = qs.length;
    let i = 0, score = 0;
    S.run.quiz = [];
    const done = () => U.modal(`<p class="kicker">${G.t("Quiz finale")}</p><h2>${G.t("{0} su {1}", [score, N])}</h2>
      <p>${score === N ? G.t("Tutte giuste: conosci la catena e le difese che la spezzano.") : G.t("Per ripassare, le sette fasi nell'ordine in cui l'attaccante le percorre:")}</p>
      <ol class="phaselist">${G.PHASES.map(n => `<li>${n}</li>`).join('')}</ol>`,
      [{ label: G.t("Esporta dati partita"), fn: exportData }, { label: G.t("Nuova campagna"), primary: true, fn: () => K.startNew() }]);
    const ask = () => {
      const q = qs[i], t = q.t;
      let opts, right, question, feedback;
      if (q.kind === 'phase') {
        right = String(t.p);
        opts = U.shuffle([t.p, ...U.shuffle([0, 1, 2, 3, 4, 5, 6].filter(p => p !== t.p)).slice(0, 3)])
          .map(p => ({ v: String(p), label: `${p + 1} · ${G.PHASES[p]}` }));
        question = G.t("In quale fase della kill chain si colloca?");
        feedback = ok => `<strong>${ok ? G.t("Giusto.") : 'No:'}</strong> ${G.t("{0} è nella fase {1}, {2}.", [t.n, t.p + 1, G.PHASES[t.p]])}`;
      } else {
        const good = G.countersOf(t.k), pick = good[Math.random() * good.length | 0];
        // Distrattori plausibili: prima le difese che agiscono nella stessa fase, ma su altre tecniche.
        const near = G.DEFS.filter(d => !d.x.includes(t.k) && d.x.some(k => G.T[k].p === t.p));
        const far = G.DEFS.filter(d => !d.x.includes(t.k) && !near.includes(d));
        right = pick.k;
        opts = U.shuffle([pick, ...[...U.shuffle(near), ...U.shuffle(far)].slice(0, 3)]).map(d => ({ v: d.k, label: d.n }));
        question = G.t("Quale di queste difese la ferma?");
        feedback = (ok, v) => ok
          ? `<strong>${G.t("Giusto.")}</strong> ${pick.d}${good.length > 1 ? ` ${G.t("La fermano anche: {0}.", [good.filter(d => d !== pick).map(d => d.n).join(', ')])}` : ''}`
          : `<strong>${G.t("No:")}</strong> ${G.t("{0} agisce su {1}. Contro {2} serve {3}: {4}", [G.D[v].n, acts(G.D[v]), t.n, pick.n, pick.d])}`;
      }
      const sheet = U.modal(`<p class="kicker">${G.t("Domanda {0} di {1} · {2}", [i + 1, N, q.kind === 'phase' ? G.t("fasi") : G.t("difese")])}</p><h2>${t.n}</h2><p>${t.d}</p><p>${question}</p>
        <div class="quizopts">${opts.map(o => `<button type="button" class="btn" data-v="${o.v}">${o.label}</button>`).join('')}</div>
        <p class="quizfb" aria-live="polite"></p>`, []);
      const btns = [...sheet.querySelectorAll('[data-v]')];
      btns[0].focus();
      btns.forEach(b => b.addEventListener('click', () => {
        const v = b.dataset.v, ok = v === right;
        if (ok) score++;
        // Nel file esportato le fasi sono numerate da 1 a 7, come sullo schermo.
        const num = x => q.kind === 'phase' ? +x + 1 : x;
        S.run.quiz.push({ kind: q.kind, technique: t.k, answer: num(v), right: num(right), ok });
        btns.forEach(x => { x.disabled = true; x.classList.toggle('right', x.dataset.v === right); });
        if (!ok) b.classList.add('wrong');
        A.blip(ok ? 700 : 160, .1, ok ? 'square' : 'sawtooth', .04);
        sheet.querySelector('.quizfb').innerHTML = feedback(ok, v);
        const next = document.createElement('button');
        next.type = 'button'; next.className = 'btn primary'; next.textContent = i < N - 1 ? G.t("Avanti") : G.t("Vedi il risultato");
        next.addEventListener('click', () => { i++; if (i < N) ask(); else done(); });
        sheet.querySelector('.sheetbtns').appendChild(next); next.focus();
      }));
    };
    ask();
  }

  // Esportati agli altri file.
  Object.assign(K, { endEncounter });
})(window.SLC);
