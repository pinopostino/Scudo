/* Scudo, fine dell'attacco e della campagna: riepilogo, quiz, esportazione. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio, $ = U.$;
  const { LIVES, PLAYTEST, acts, announce, clearSave, el, fadeTo, fire, has, openSim, quake, renderJokers, renderStatus, save, say, setNum, techShots, ui } = K;

  async function endEncounter() {
    S.mode = 'ending'; ui();
    if (has('depth') && S.enc.layers >= 3) {
      S.enc.mult *= 2; fire('depth'); setNum(el.mult, S.enc.mult); el.multBox.classList.add('hot');
      quake(); A.blip(880, .14);
      await U.sleep(600);
    }
    const total = S.enc.chips * S.enc.mult, foe = S.enc.foe;
    // Si vince solo se l'attaccante non ha raggiunto l'obiettivo: una Difesa alta non compensa la fase 7 passata.
    const reached = S.enc.result[6] !== 'ok', win = total >= foe.goal && !reached;
    await U.countTo(el.total, total, 800);
    setNum(el.total, total);
    el.stamp.textContent = win ? 'CATENA SPEZZATA' : 'VIOLAZIONE';
    el.stamp.classList.toggle('lose', !win); el.stamp.hidden = false;
    quake();
    if (win) G.fx.confetti();
    el.total.closest('.box').classList.toggle('won', win);
    if (win) [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => A.blip(f, .16), i * 110));
    else [300, 220, 160].forEach((f, i) => setTimeout(() => A.blip(f, .22, 'sawtooth', .05), i * 140));

    // Conseguenze delle fasi passate
    const cons = [], last = S.run.enc === G.FOES.length - 1;
    if (S.enc.result[4] === 'ko') {
      S.run.flags.backdoor = true;
      cons.push('Fase 5 passata: l\'attaccante lascia una backdoor. Nella prossima missione avrà 1 riserva in più.');
    }
    if (reached) {
      if (S.enc.chain[6].k === 'exfil') {
        S.run.flags.noIntel = true;
        cons.push('Fase 7 passata: i dati esfiltrati aiutano chi verrà dopo. Nella prossima missione non avrai fasi note all\'inizio.');
      } else {
        const lost = Math.min(3, S.run.funds); S.run.funds -= lost;
        cons.push(`Fase 7 passata: ${S.enc.chain[6].k === 'ransom' ? 'il ransomware cifra i dati' : 'i dati vengono distrutti'}. Il ripristino ti costa ${lost} fondi.`);
      }
    }
    const F = K.fx(), P = S.run.prog;
    let hqFunds = 0;
    if (!win) {
      const why = reached ? 'L\'attaccante ha raggiunto l\'obiettivo' : 'Soglia non raggiunta';
      // QG, Backup offline: poche volte per campagna una missione persa non costa Resilienza (non nell'ultima missione).
      if (F.shield > P.shielded && !last) {
        P.shielded++; hqFunds += F.shieldFunds;
        cons.push(`${why}. Il backup offline ti fa ripristinare senza pagare: non perdi Resilienza${F.shieldFunds ? ` e recuperi ${F.shieldFunds} fondi` : ''} (usato ${P.shielded} su ${F.shield}).`);
      } else if (has('insurance') && !last) {
        S.run.jokers = S.run.jokers.filter(k => k !== 'insurance'); renderJokers();
        cons.push(`${why}. La polizza cyber copre il danno e si esaurisce: non perdi Resilienza.`);
      } else {
        S.run.lives--;
        cons.push(`${why}: perdi 1 Resilienza.`);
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

    const head = win ? `Attacco respinto: ${S.enc.blocked} fasi bloccate su 7`
      : reached ? 'Violazione: l\'attaccante ha raggiunto l\'obiettivo' : `Violazione: Difesa ${total} su ${foe.goal}`;
    const lead = win ? 'Hai fermato l\'attaccante prima dell\'obiettivo. Ogni fase bloccata è un anello spezzato; quelle rimaste scoperte hanno comunque un costo.'
      : reached ? 'La fase 7 è passata: qualunque punteggio tu abbia fatto, l\'attaccante ha ottenuto ciò che voleva. Qui sotto, fase per fase, le difese che in questo gioco coprono ogni tecnica. Nella realtà nessun controllo è infallibile: apri i dettagli per i limiti.'
        : 'L\'attaccante ha trovato troppe fasi scoperte. Qui sotto, fase per fase, le difese che in questo gioco coprono ogni tecnica. Nella realtà nessun controllo è infallibile: apri i dettagli per i limiti.';
    announce(`${head}.`);
    el.debrief.innerHTML = `<h2>${head}</h2>
      <p>${lead}</p>
      <ol>${S.enc.log.map(K.logLine).join('')}</ol>
      ${cons.length ? `<h3>Conseguenze</h3><ul class="cons">${cons.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
      <div class="realcase"><h3>Caso reale · ${foe.real.t}</h3><p>${foe.real.d}</p><p><strong>Lezione.</strong> ${foe.real.l}</p></div>
      ${closing ? '' : `<p class="reward">Ricompensa: +${reward} fondi${win && S.enc.credits ? ` (di cui ${Math.min(3, S.enc.credits)} per i crediti risparmiati)` : ''}${hqFunds ? `${win && S.enc.credits ? ',' : ' (di cui'} ${hqFunds} dal Quartier generale${win && S.enc.credits ? '' : ')'}` : ''}.</p>`}
      ${G.prog.serverHtml(S.run.server)}${G.prog.serverHtml(S.run.campaign)}
      <button class="btn primary" id="nextBtn" type="button">${closing ? 'Fine della campagna' : 'Vai al negozio'}</button>
      ${PLAYTEST ? '<button class="btn" id="expBtn" type="button">Esporta dati partita</button>' : ''}`;
    if (PLAYTEST) $('expBtn').addEventListener('click', exportData);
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
      if (!win) { S.mode = 'leaving'; return fadeTo(el.arena, () => G.story.between(S.run.enc, false).then(() => G.hooks.run('beforeShop', { enc: S.run.enc, win: false, camp: S.run.camp || 'act1' })).then(() => K.openShop())); }   // hook Scudo 3.0: eventi tra missioni
      // Dopo una vittoria: il cerchio nero copre un altro pezzo di luna.
      S.mode = 'cut'; A.track('cut');
      const n = G.FOES.length;
      G.cut.play([{ scene: 'eclipse', args: { from: S.run.enc / n, k: (S.run.enc + 1) / n }, cam: { z0: 1, z1: 1.18, dur: 8 }, place: `${foe.city} · cosa scopri`, lines: K.sentences(foe.after), hold: 3000 }], { cine: true }).then(() => G.story.between(S.run.enc, true)).then(() => G.hooks.run('beforeShop', { enc: S.run.enc, win: true, camp: S.run.camp || 'act1' })).then(() => K.openShop());   // hook Scudo 3.0: eventi tra missioni   // capitolo 6: sala operativa prima del negozio
    });
    await U.sleep(900);
    el.hand.hidden = true; el.debrief.hidden = false;
    if (!S.run.ephemeral) await G.story.news(S.run.enc, win);   // hook Scudo 3.0: niente Gazzetta nelle partite singole   // capitolo 6: la Gazzetta di Calvera in cima al riepilogo
    S.defaultInfo = U.touch ? 'Tocca le carte dell\'attaccante per rivederle in azione.' : 'Passa sopra le carte dell\'attaccante per rileggere ogni tecnica e le difese che la fermano.';
    say(S.defaultInfo);
    S.mode = 'debrief';
  }
  async function ending(win) {
    S.mode = 'cut'; A.track('cut');
    if (await G.hooks.first('ending', { win, camp: S.run.camp || 'act1' })) return over(win);   // hook Scudo 3.0: finale dell'Atto II
    G.cut.play(win ? [
      { card: { big: 'Alba', sub: 'Rocca Ardenza · il giorno dopo il voto' }, hold: 2800 },
      { scene: 'rocca', args: { dawn: true }, cam: { z0: 1.3, z1: 1, y0: 70, y1: 54, dur: 12 }, place: 'Rocca Ardenza · alba', lines: K.sentences(G.STORY.win), hold: 3200 },
      { card: { big: 'La catena si è spezzata', sub: 'Campagna completata' }, hold: 3200 },
    ] : [
      { scene: 'rocca', args: { dark: true, k: 1 }, cam: { z0: 1, z1: 1.25, y0: 54, y1: 70, dur: 12 }, glitch: true, place: 'Repubblica di Calvera', lines: K.sentences(G.STORY.lose), hold: 3200 },
      { card: { big: 'Calvera è al buio', sub: 'Campagna terminata' }, hold: 3200 },
    ], { cine: true }).then(() => over(win));
  }
  function over(win) {
    S.mode = 'over'; clearSave();
    G.bus.emit('campaign:end', { win, camp: S.run.camp || 'act1', run: S.run });   // hook Scudo 3.0
    U.modal((win
      ? `<p class="kicker">Campagna completata</p><h2>La catena si è spezzata</h2>
         <p>Hai chiuso con ${S.run.lives} Resilienza su ${S.run.maxLives || LIVES} e una collezione di ${S.run.coll.length} carte.</p>`
      : `<p class="kicker">Campagna terminata · missione ${S.run.enc + 1} di ${G.FOES.length}</p><h2>Calvera è al buio</h2><p>Puoi riprovare: le missioni restano le stesse, ma le tecniche che gli avversari usano cambiano a ogni campagna.</p>`) + G.prog.serverHtml(S.run.campaign) + profLine() + recapHtml(),
      [{ label: 'Quiz finale · 6 domande', fn: quiz }, { label: 'Esporta dati partita', fn: exportData }, { label: 'Nuova campagna', primary: true, fn: () => K.startNew() }]);
  }
  // Grado, XP e Reputazione del profilo (niente con ?playtest).
  function profLine() {
    if (!G.prog.enabled) return '';
    const r = G.prog.rankInfo();
    return `<p class="profline">Grado: <strong>${r.n}</strong> · ${r.xp} XP${r.next ? ` (prossimo: ${r.next.n}, a ${r.next.xp} XP)` : ''} · Reputazione: ${G.prog.state.rep}</p>`;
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
      game: 'Scudo', format: 1, exported: new Date().toISOString(),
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
    if (!ks.length) return '<p>In tutta la campagna nessuna tecnica è passata.</p>';
    return `<h3>Le tecniche che ti sono sfuggite</h3><ul class="recap">${ks.map(k => {
      const t = G.T[k];
      return `<li><strong>${t.n}</strong> <small>${t.id} · fase ${t.p + 1} · ${missed[k] > 1 ? `${missed[k]} volte` : 'una volta'}</small><br>La coprono: ${G.countersOf(k).map(d => d.n).join(', ')}.<br><em>Come riconoscerla:</em> ${t.ind}</li>`;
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
    const done = () => U.modal(`<p class="kicker">Quiz finale</p><h2>${score} su ${N}</h2>
      <p>${score === N ? 'Tutte giuste: conosci la catena e le difese che la spezzano.' : 'Per ripassare, le sette fasi nell\'ordine in cui l\'attaccante le percorre:'}</p>
      <ol class="phaselist">${G.PHASES.map(n => `<li>${n}</li>`).join('')}</ol>`,
      [{ label: 'Esporta dati partita', fn: exportData }, { label: 'Nuova campagna', primary: true, fn: () => K.startNew() }]);
    const ask = () => {
      const q = qs[i], t = q.t;
      let opts, right, question, feedback;
      if (q.kind === 'phase') {
        right = String(t.p);
        opts = U.shuffle([t.p, ...U.shuffle([0, 1, 2, 3, 4, 5, 6].filter(p => p !== t.p)).slice(0, 3)])
          .map(p => ({ v: String(p), label: `${p + 1} · ${G.PHASES[p]}` }));
        question = 'In quale fase della kill chain si colloca?';
        feedback = ok => `<strong>${ok ? 'Giusto.' : 'No:'}</strong> ${t.n} è nella fase ${t.p + 1}, ${G.PHASES[t.p]}.`;
      } else {
        const good = G.countersOf(t.k), pick = good[Math.random() * good.length | 0];
        // Distrattori plausibili: prima le difese che agiscono nella stessa fase, ma su altre tecniche.
        const near = G.DEFS.filter(d => !d.x.includes(t.k) && d.x.some(k => G.T[k].p === t.p));
        const far = G.DEFS.filter(d => !d.x.includes(t.k) && !near.includes(d));
        right = pick.k;
        opts = U.shuffle([pick, ...[...U.shuffle(near), ...U.shuffle(far)].slice(0, 3)]).map(d => ({ v: d.k, label: d.n }));
        question = 'Quale di queste difese la ferma?';
        feedback = (ok, v) => ok
          ? `<strong>Giusto.</strong> ${pick.d}${good.length > 1 ? ` La fermano anche: ${good.filter(d => d !== pick).map(d => d.n).join(', ')}.` : ''}`
          : `<strong>No:</strong> ${G.D[v].n} agisce su ${acts(G.D[v])}. Contro ${t.n} serve ${pick.n}: ${pick.d}`;
      }
      const sheet = U.modal(`<p class="kicker">Domanda ${i + 1} di ${N} · ${q.kind === 'phase' ? 'fasi' : 'difese'}</p><h2>${t.n}</h2><p>${t.d}</p><p>${question}</p>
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
        next.type = 'button'; next.className = 'btn primary'; next.textContent = i < N - 1 ? 'Avanti' : 'Vedi il risultato';
        next.addEventListener('click', () => { i++; if (i < N) ask(); else done(); });
        sheet.querySelector('.sheetbtns').appendChild(next); next.focus();
      }));
    };
    ask();
  }

  // Esportati agli altri file.
  Object.assign(K, { endEncounter });
})(window.SLC);
