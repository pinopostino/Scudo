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
    renderStatus(); renderPrep();
    U.retrigger(el.prep, 'enter');
    newRules(foe);
    // Il cronometro della missione parte dal briefing (se non è già in corso dopo un ricaricamento).
    const T = K.teleTick(); if (T && T.m === null) { T.m = 0; T.scouts = 0; }
    save('prep');
    window.scrollTo(0, 0);
  }
  function renderPrep() {
    const foe = foeNow(), notes = [];
    if (S.run.flags.backdoor) notes.push(G.t("Una backdoor rimasta dall'attacco precedente dà all'attaccante 1 riserva in più."));
    if (S.run.flags.noIntel) notes.push(G.t("I dati esfiltrati nell'attacco precedente ti lasciano senza fasi note all'inizio."));
    notes.push(G.t("Ferma la fase 7, Obiettivo: se passa, l'attacco è perso anche con la Difesa sopra la soglia."));
    const route = G.FOES.map((f, i) => `<li class="${i < S.run.enc ? 'past' : i === S.run.enc ? 'cur' : ''}"><b>${i + 1}</b>${f.city}</li>`).join('');
    const prof = G.PHASES.map((name, p) => `<li><b>${p + 1}</b><span class="phn">${name}</span><span class="chips">${
      foe.hide.includes(p) ? `<span class="chip unk">${G.t("Nessuna informazione")}</span>`
        : foe.pool[p].map(k => `<button type="button" class="chip" data-k="${k}">${G.T[k].n}</button>`).join('')}</span></li>`).join('');
    el.prep.innerHTML = `<ol class="route" aria-label="${G.t("Campagna")}">${route}</ol>
      <div class="brief">
        <div>
          <h2>${G.t("Briefing")}</h2><p>${foe.brief}</p>
          <dl class="facts">
            <div><dt>${G.t("Soglia")}</dt><dd>${foe.goal}</dd></div>
            <div><dt>${G.t("Riserve")}</dt><dd>${foe.reserves + (S.run.flags.backdoor ? 1 : 0)}</dd></div>
            <div><dt>${G.t("Fasi note")}</dt><dd>${S.run.flags.noIntel ? 0 : foe.intel}</dd></div>
          </dl>
          ${foe.boss ? `<p class="rule"><strong>${G.t("Regola del boss · {0}.", [foe.boss.n])}</strong> ${foe.boss.e}</p>` : ''}
          ${notes.map(n => `<p class="note">${n}</p>`).join('')}
        </div>
        <div>
          <div class="profhead"><canvas class="emb" id="prepEmb" width="16" height="16" aria-hidden="true"></canvas><div><h2>${G.t("Profilo dell'avversario")}</h2><p class="foeline">${foe.n} · ${foe.tag}</p></div></div>
          <p>${G.t("Per ogni fase, le tecniche che questo avversario potrebbe usare. Quella vera la scoprirai solo durante l'attacco.")}</p>
          <ol class="prof">${prof}</ol>
        </div>
      </div>
      <div class="deckbar"><h2>${G.t("Scegli il mazzo")}</h2><b id="deckCount"></b><button type="button" class="btn small" id="prepHow" disabled>${G.t("Come funziona")}</button></div>
      <p class="info" id="prepInfo">${prepInfo()}</p>
      <div class="pick" id="coll"></div>
      <div class="shopfoot" id="prepFoot"></div>`;

    G.drawEmblem($('prepEmb').getContext('2d'), foe.k);
    const grid = $('coll');
    S.run.coll.slice().sort((a, b) => a.d.n.localeCompare(b.d.n)).forEach(c => {
      const s = U.blueEl(c);
      hoverInfo(s, () => U.describe(c));
      s.addEventListener('click', () => {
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
    el.prep.querySelectorAll('.chip[data-k]').forEach(chip => {
      const t = G.T[chip.dataset.k];
      const show = () => { say(techInfo(t)); if (hints()) grid.querySelectorAll('.slot').forEach(s => s.classList.toggle('hint', s._c.d.x.includes(t.k))); };
      const hide = () => { say(S.defaultInfo); grid.querySelectorAll('.slot').forEach(s => s.classList.remove('hint')); };
      chip.addEventListener('pointerenter', show); chip.addEventListener('focus', show); chip.addEventListener('click', () => openSim(techShots(t)));
      chip.addEventListener('pointerleave', hide); chip.addEventListener('blur', hide);
    });
    $('prepHow').addEventListener('click', () => { if (S.prepFocus) openSim(defShots(S.prepFocus.d)); });
    $('prepFoot').appendChild(mkBtn(G.t("Inizia l'attacco"), () => {
      if (S.prepSel.size !== deckSize() || S.mode !== 'prep') return;
      S.run.deck = S.run.coll.filter(c => S.prepSel.has(c));
      A.blip(380, .08, 'triangle', .06);
      S.mode = 'leaving';
      fadeTo(el.prep, K.startEncounter);
    }, { cls: 'primary', id: 'prepGo' }));
    updatePrep();
  }
  // Riserve e fasi senza informazioni compaiono nella missione 2: si spiegano lì, una volta sola, con un esempio.
  function newRules(foe) {
    const news = [];
    if (foe.reserves > 0 && !S.run.seen.reserves) {
      S.run.seen.reserves = true;
      news.push(`<li><strong>${G.t("Riserve.")}</strong> ${G.t("Questo avversario ha delle riserve: quando blocchi una sua tecnica può spenderne una e ripiegare su un'altra tecnica della stessa fase. Esempio: fermi lo spear phishing con il Filtro email e l'attaccante prova con una chiavetta infetta. Per fermare anche il ripiego serve una seconda difesa, diversa dalla prima, nella stessa fase, come Blocco porte USB. Due copie della stessa carta, o una carta sola che copre entrambe le tecniche, non bastano: un solo controllo è un unico punto di rottura, e basta un suo punto debole (una regola sbagliata, un'eccezione concessa) per far passare entrambi i tentativi. Se il ripiego passa, la fase conta come passata. Dove il profilo prevede una sola tecnica, l'attaccante non ha ripiego.")}</li>`);
    }
    if (foe.hide.length && !S.run.seen.hidden) {
      S.run.seen.hidden = true;
      news.push(`<li><strong>${G.t("Fasi senza informazioni.")}</strong> ${G.t("Per alcune fasi il profilo dice «Nessuna informazione»: non sai quali tecniche aspettarti. Durante l'attacco puoi far analizzare la carta coperta dal SOC prima di decidere dove schierare: la prima analisi di ogni turno è gratis.")}</li>`);
    }
    if (!news.length || AUTO) return;
    U.modal(`<p class="kicker">${G.t("Novità in questa missione")}</p><h2>${news.length > 1 ? G.t("Due regole nuove") : G.t("Una regola nuova")}</h2><ul class="rules">${news.join('')}</ul>`,
      [{ label: G.t("Ho capito"), primary: true, fn: U.closeModal }], { dismiss: true });
  }
  function updatePrep() {
    $('coll').querySelectorAll('.slot').forEach(s => {
      s.classList.toggle('in', S.prepSel.has(s._c));
      s.setAttribute('aria-pressed', String(S.prepSel.has(s._c)));
    });
    $('deckCount').textContent = G.t("{0} su {1}", [S.prepSel.size, deckSize()]);
    $('prepGo').disabled = S.prepSel.size !== deckSize();
  }

  // Esportati agli altri file.
  Object.assign(K, { openPrep, resume });
})(window.SLC);
