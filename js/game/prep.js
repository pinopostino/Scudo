/* Scudo, ripresa dal salvataggio, briefing e scelta del mazzo. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio, $ = U.$;
  const { AUTO, deckSize, defShots, deny, el, fadeTo, foeNow, hints, hoverInfo, mkBtn, newCard, openSim, prepInfo, renderStatus, save, say, techInfo, techShots } = K;

  function resume(s) {
    S.run = {
      enc: s.enc, lives: s.lives, funds: s.funds, jokers: (s.jokers || []).filter(k => G.J[k]), flags: s.flags || {}, deck: [],
      seen: s.seen || {}, missed: s.missed || {}, stats: s.stats || [],
      coll: s.coll.map(c => { const n = newCard(c.k, c.ed); n.bonus = c.bonus || 0; return n; }),
      // Progressione: fotografia degli effetti presa all'avvio della campagna. I salvataggi vecchi (e ?playtest) non hanno effetti.
      prog: G.prog.enabled && s.prog && s.prog.fx ? Object.assign({}, s.prog, { fx: Object.assign(G.prog.neutral(), s.prog.fx) }) : G.prog.legacy(),
      maxLives: G.prog.enabled && s.maxLives ? s.maxLives : K.LIVES,
      camp: G.campaign.use(s.camp || 'act1'),   // hook Scudo 3.0: Atto I o Atto II
    };
    S.run.deck = (s.deck || []).map(i => S.run.coll[i]).filter(Boolean);
    S.run.tele = K.teleNew(s.tele, s.stage !== 'shop');
    S.seenIntro = true;
    renderStatus();
    if (s.stage === 'shop') {
      S.shopState = s.shop ? {
        cards: s.shop.cards.filter(o => G.D[o.k]).map(o => ({ card: newCard(o.k, o.ed), price: o.price, sold: o.sold })),
        jokers: s.shop.jokers.filter(o => G.J[o.k]).map(o => ({ j: G.J[o.k], price: o.price, sold: o.sold })),
        refreshed: s.shop.refreshed || 0,
      } : null;
      K.openShop(true);
    } else if (s.stage === 'attack') {
      try { K.resumeEncounter(s.att); } catch (e) { openPrep(); }
    } else openPrep();
  }

  /* ---------- briefing e scelta del mazzo ---------- */
  function openPrep() {
    const foe = foeNow();
    S.mode = 'prep'; S.sel = null; S.prepFocus = null; S.defaultInfo = prepInfo();
    A.track('prep');
    el.arena.hidden = true; el.shop.hidden = true; el.prep.hidden = false;
    el.table.classList.add('offfield');
    el.eyebrow.textContent = G.t("Missione {0} di {1} · {2}", [S.run.enc + 1, G.FOES.length, foe.site]);
    el.foeName.textContent = foe.city;
    el.reserves.textContent = `${foe.n} · ${foe.tag}`;
    el.steps.innerHTML = '';
    // Riparte dal mazzo della missione precedente, se c'è.
    const last = new Set(S.run.deck);
    S.prepSel = new Set(S.run.coll.filter(c => last.has(c)).slice(0, deckSize()));
    // Mazzo già pronto: nelle prime missioni (con i suggerimenti) le 10 carte che fermano più tecniche del profilo; poi si completa quello della missione prima.
    // Si preselezionano solo carte che il giocatore possiede, e si possono cambiare.
    if (S.prepSel.size < deckSize()) recommended(foe, S.prepSel, hints());
    renderStatus(); K.counters('prep'); renderPrep();
    U.retrigger(el.prep, 'enter');
    newRules(foe);
    // Il cronometro della missione parte dal briefing (se non è già in corso dopo un ricaricamento).
    const T = K.teleTick(); if (T && T.m === null) { T.m = 0; T.scouts = 0; }
    save('prep');
    window.scrollTo(0, 0);
  }
  // Carte ordinate per quante tecniche (note) del profilo fermano; a parità, più punti. Completa il mazzo fino a deckSize.
  function recommended(foe, sel, byProfile) {
    const vis = new Set(); foe.pool.forEach((l, p) => { if (!foe.hide.includes(p)) l.forEach(k => vis.add(k)); });
    const sc = c => byProfile ? c.d.x.filter(k => vis.has(k)).length : c.d.x.length;
    if (byProfile) sel.clear();
    S.run.coll.slice().sort((a, b) => sc(b) - sc(a) || U.ptsOf(b) - U.ptsOf(a) || a.d.n.localeCompare(b.d.n)).forEach(c => { if (sel.size < deckSize() && !sel.has(c)) sel.add(c); });
  }
  // Una riga con mazzo, minaccia e Quartier generale attivi, solo se il profilo li ha cambiati.
  function bonusLine() {
    const P = S.run.prog;
    if (!P || !G.prog.enabled) return '';
    const parts = [], dk = (G.PROG.DECKS || []).find(d => d.k === P.deck);
    if (dk && P.deck !== 'standard') parts.push(G.t("Mazzo {0}", [dk.n]));
    if (P.threat > 0) parts.push(G.t("Minaccia {0}", [P.threat]));
    const rooms = P.hq ? G.prog.hqList().filter(x => x.level > 0) : [];
    if (rooms.length) parts.push(G.t("Quartier generale: {0}", [rooms.map(x => `${x.n} ${x.level}`).join(', ')]));
    return parts.length ? `<p class="note bonusline">${parts.join(' · ')}</p>` : '';
  }
  const FACT = {
    goal: () => G.t("Soglia: i punti di Difesa che devi raggiungere per respingere l'attacco."),
    res: () => G.t("Riserve: tentativi di scorta dell'attaccante. Se lo blocchi, riprova con un'altra tecnica nella stessa fase."),
    intel: () => G.t("Carte già scoperte: quante carte dell'attaccante vedi prima di iniziare."),
  };
  function renderPrep() {
    const foe = foeNow(), notes = [];
    if (S.run.flags.backdoor) notes.push(G.t("Una backdoor rimasta dall'attacco precedente dà all'attaccante 1 riserva in più."));
    if (S.run.flags.noIntel) notes.push(G.t("I dati esfiltrati nell'attacco precedente ti lasciano senza fasi note all'inizio."));
    const route = G.FOES.map((f, i) => `<li class="${i < S.run.enc ? 'past' : i === S.run.enc ? 'cur' : ''}"><b>${i + 1}</b>${f.city}</li>`).join('');
    const prof = G.PHASES.map((name, p) => `<li><b>${p + 1}</b><span class="phn" title="${G.t(G.PHASE_PLAIN[p])}">${name}<small>${G.t(G.PHASE_PLAIN[p])}</small></span><span class="chips">${
      foe.hide.includes(p) ? `<span class="chip unk">${G.t("Nessuna informazione")}</span>`
        : foe.pool[p].map(k => `<button type="button" class="chip ic" data-k="${k}" title="${G.t(G.T[k].pl)} · ${G.T[k].n} · ${G.T[k].id}" aria-label="${G.t(G.T[k].pl)}">${U.mini(G.T[k].i, G.t(G.T[k].pl))}</button>`).join('')}</span></li>`).join('');
    const resv = foe.reserves + (S.run.flags.backdoor ? 1 : 0), intelN = S.run.flags.noIntel ? 0 : foe.intel, first = S.run.enc === 0 && (S.run.camp || 'act1') === 'act1';
    el.prep.innerHTML = `<ol class="route" aria-label="${G.t("Campagna")}">${route}</ol>
      <div class="brief">
        <div>
          <h2>${G.t("Briefing")}</h2><p>${foe.brief}</p>
          <dl class="facts">
            <div class="fact" data-f="goal" tabindex="0" role="button" title="${FACT.goal()}"><dt>${G.t("Soglia")}</dt><dd>${foe.goal}</dd></div>
            ${first ? '' : `${resv > 0 ? `<div class="fact" data-f="res" tabindex="0" role="button" title="${FACT.res()}"><dt>${G.t("Riserve")}</dt><dd>${resv}</dd></div>` : ''}
            <div class="fact" data-f="intel" tabindex="0" role="button" title="${FACT.intel()}"><dt>${G.t("Carte già scoperte")}</dt><dd>${intelN}</dd></div>`}
          </dl>
          <p class="goalline">${foe.phases && !foe.phases.includes(6) ? G.t("Fai almeno {0} punti di Difesa.", [foe.goal]) : G.t("Fai almeno {0} punti di Difesa e ferma la fase 7.", [foe.goal])}</p>
          ${bonusLine()}
          ${foe.boss ? `<p class="rule"><strong>${G.t("Regola del boss · {0}.", [foe.boss.n])}</strong> ${foe.boss.e}</p>` : ''}
          ${notes.map(n => `<p class="note">${n}</p>`).join('')}
        </div>
        <div>
          <div class="profhead"><canvas class="emb" id="prepEmb" width="16" height="16" aria-hidden="true"></canvas><div><h2>${G.t("Profilo dell'avversario")}</h2><p class="foeline">${foe.n} · ${foe.tag}</p></div></div>
          <p class="profhint">${U.tap} ${G.t("un simbolo per vedere la tecnica.")}</p>
          <ol class="prof">${prof}</ol>
        </div>
      </div>
      <div class="deckbar"><h2>${G.t("Il tuo mazzo")}</h2><b id="deckCount"></b><button type="button" class="btn small" id="prepDeckToggle" aria-expanded="false">${G.t("Cambia mazzo")}</button><button type="button" class="btn small" id="prepHow" disabled title="${G.t("Tocca una carta per vedere come funziona")}">${G.t("Come funziona: tocca una carta")}</button></div>
      <p class="info" id="prepInfo">${prepInfo()}</p>
      <div class="pick" id="coll"></div>
      <div class="shopfoot" id="prepFoot"></div>`;

    G.drawEmblem($('prepEmb').getContext('2d'), foe.k);
    const grid = $('coll');
    S.run.coll.slice().sort((a, b) => a.d.n.localeCompare(b.d.n)).forEach(c => {
      const s = U.blueEl(c, { stops: true });
      if (!U.touch) hoverInfo(s, () => U.describe(c));   // al tocco il tocco sceglie la carta: i dettagli stanno nel pulsante «i» e nella pressione lunga
      s.addEventListener('click', () => {
        if (s._noclick) return;
        S.prepFocus = c;
        $('prepHow').disabled = false; $('prepHow').textContent = G.t("Come funziona: {0}", [c.d.n]);
        if (S.prepSel.has(c)) S.prepSel.delete(c);
        else if (S.prepSel.size >= deckSize()) return deny(s, `${G.t("Il mazzo è pieno: togli una carta per fare posto a")} <strong>${c.d.n}</strong>.`);
        else S.prepSel.add(c);
        A.blip(S.prepSel.has(c) ? 520 : 330, .05);
        updatePrep();
      });
      grid.appendChild(s);
    });
    el.prep.querySelectorAll('.fact').forEach(f => {
      const show = () => say(FACT[f.dataset.f]());
      f.addEventListener('click', show); f.addEventListener('focus', show); f.addEventListener('pointerenter', show);
      f.addEventListener('pointerleave', () => say(S.defaultInfo));
    });
    el.prep.querySelectorAll('.chip[data-k]').forEach(chip => {
      const t = G.T[chip.dataset.k];
      const show = () => { say(techInfo(t)); if (hints()) grid.querySelectorAll('.slot').forEach(s => s.classList.toggle('hint', s._c.d.x.includes(t.k))); };
      const hide = () => { say(S.defaultInfo); grid.querySelectorAll('.slot').forEach(s => s.classList.remove('hint')); };
      chip.addEventListener('pointerenter', show); chip.addEventListener('focus', show); chip.addEventListener('click', () => openSim(techShots(t)));
      chip.addEventListener('pointerleave', hide); chip.addEventListener('blur', hide);
    });
    $('prepHow').addEventListener('click', () => { if (S.prepFocus) openSim(defShots(S.prepFocus.d)); });
    // Il mazzo è già proposto: la griglia della collezione si apre solo con «Cambia mazzo» (o se il mazzo non è completo).
    const deckOpen = on => { [grid, $('prepInfo'), $('prepHow')].forEach(n => { n.hidden = !on; }); $('prepDeckToggle').setAttribute('aria-expanded', String(on)); $('prepDeckToggle').textContent = on ? G.t("Chiudi") : G.t("Cambia mazzo"); };
    $('prepDeckToggle').addEventListener('click', () => deckOpen(grid.hidden));
    deckOpen(S.prepSel.size < deckSize());
    $('prepFoot').appendChild(mkBtn(G.t("Scegli ancora {0} carte", [deckSize()]), () => {
      if (S.prepSel.size !== deckSize() || S.mode !== 'prep') return;
      S.run.deck = S.run.coll.filter(c => S.prepSel.has(c));
      A.blip(380, .08, 'triangle', .06);
      S.mode = 'leaving';
      fadeTo(el.prep, K.startEncounter);
    }, { cls: 'primary', id: 'prepGo' }));
    updatePrep();
  }
  // Riserve e fasi senza informazioni compaiono nella missione 2: una regola alla volta, una frase, l'elemento vero evidenziato e i dettagli a richiesta.
  function newRules(foe) {
    const news = [];
    // Nell'Atto II chi arriva dall'Atto I conosce già le regole.
    const known = S.run.camp === 'act2';
    if (foe.reserves > 0 && !S.run.seen.reserves) {
      S.run.seen.reserves = true;
      if (!known) news.push({ title: G.t("Riserve"), sel: '.fact[data-f=res]', one: G.t("Se lo blocchi, l'attaccante riprova nella stessa fase: serve una seconda difesa diversa."),
        more: G.t("Esempio: fermi lo spear phishing con il Filtro email e l'attaccante prova con una chiavetta infetta. Per fermare anche il ripiego serve una seconda difesa, diversa dalla prima, nella stessa fase, come Blocco porte USB. Due copie della stessa carta, o una carta sola che copre entrambe le tecniche, non bastano: un solo controllo è un unico punto di rottura, e basta un suo punto debole (una regola sbagliata, un'eccezione concessa) per far passare entrambi i tentativi. Se il ripiego passa, la fase conta come passata. Dove il profilo prevede una sola tecnica, l'attaccante non ha ripiego.") });
    }
    if (foe.hide.length && !S.run.seen.hidden) {
      S.run.seen.hidden = true;
      if (!known) news.push({ title: G.t("Fasi senza informazioni"), sel: '.chip.unk', one: G.t("Fase coperta: tocca la carta per farla analizzare dal SOC, la prima è gratis."),
        more: G.t("Per alcune fasi il profilo dice «Nessuna informazione»: non sai quali tecniche aspettarti. Durante l'attacco puoi far analizzare la carta coperta dal SOC prima di decidere dove schierare: la prima analisi di ogni turno è gratis.") });
    }
    if (!news.length || AUTO) return;
    const spot = (sel, on) => el.prep.querySelectorAll(sel).forEach(n => n.classList.toggle('spot', on));
    const show = i => {
      const r = news[i]; spot(r.sel, true);
      const end = () => { spot(r.sel, false); if (i + 1 < news.length) show(i + 1); else U.closeModal(); };
      U.modal(`<p class="kicker">${G.t("Nuova regola")}</p><h2>${r.title}</h2><p class="onerule">${r.one}</p><details class="more"><summary>${G.t("Dettagli")}</summary><p>${r.more}</p></details>`,
        [{ label: G.t("Ho capito"), primary: true, fn: end }], { dismiss: true });
      const f = el.prep.querySelector(r.sel); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'center', behavior: 'auto' });
    };
    show(0);
  }
  function updatePrep() {
    $('coll').querySelectorAll('.slot').forEach(s => {
      s.classList.toggle('in', S.prepSel.has(s._c));
      s.setAttribute('aria-pressed', String(S.prepSel.has(s._c)));
    });
    $('deckCount').textContent = G.t("{0} su {1}", [S.prepSel.size, deckSize()]);
    const go = $('prepGo'), left = deckSize() - S.prepSel.size;
    go.disabled = left !== 0;
    go.textContent = left === 0 ? G.t("{0} su {1} · Inizia l'attacco", [S.prepSel.size, deckSize()]) : G.t("Scegli ancora {0} carte", [left]);
    go.title = left === 0 ? '' : G.t("Il mazzo ha {0} posti: ne mancano {1}.", [deckSize(), left]);
  }

  // Esportati agli altri file.
  Object.assign(K, { openPrep, resume });
})(window.SLC);
