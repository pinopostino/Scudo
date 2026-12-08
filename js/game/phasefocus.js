/* Scudo, fase in primo piano durante l'attacco.
   Senza una carta scelta, toccare una fase evidenzia nella mano le carte che la fermano: meno conti a mente.
   Fase già scoperta: «Ferma» sulle carte giuste. Fase coperta: «Forse» sulle carte che fermano una delle tecniche possibili.
   File autonomo: legge K.cols, K.el e G.st, ascolta i clic sulla pista e gli eventi 'def:placed' e 'phase' (js/hooks.js). */
(function (G) {
  const S = G.st, K = G.k, U = G.ui;
  const { cols, el, say } = K;
  let focus = null;

  function clear() {
    focus = null;
    el.hand.querySelectorAll('.slot').forEach(s => { s.classList.remove('pf-fit', 'pf-maybe', 'pf-no'); delete s.dataset.pf; });
    cols.forEach(c => c.el.classList.remove('pfocus'));
  }
  function possible(p) {
    const enc = S.enc;
    if (enc.revealed[p]) return [enc.chain[p].k];
    if (enc.foe.hide.includes(p)) return G.TECH[p].filter(t => S.run.camp === 'act2' || t.act !== 2).map(t => t.k);
    return enc.foe.pool[p];
  }
  function show(p) {
    clear();
    const enc = S.enc;
    if (!enc || S.mode !== 'plan' || enc.result[p] !== null) return;
    focus = p;
    cols[p].el.classList.add('pfocus');
    const poss = possible(p), known = enc.revealed[p] || poss.length === 1, good = [];
    el.hand.querySelectorAll('.slot').forEach(s => {
      const hit = s._c.d.x.some(k => poss.includes(k));
      s.classList.add(hit ? (known ? 'pf-fit' : 'pf-maybe') : 'pf-no');
      if (hit) { s.dataset.pf = known ? G.t("Ferma") : G.t("Forse"); good.push(s._c.d.n); }
    });
    const here = enc.placed[p].filter(s => s._c.d.x.some(k => poss.includes(k))).map(s => s._c.d.n);
    const head = `<strong>${G.t("Fase {0} · {1}.", [p + 1, G.PHASES[p]])}</strong>`;
    const what = known ? G.t("L'attaccante usa «{0}».", [G.t(G.T[poss[0]].pl)]) : G.t("Carta coperta: possibili {0}.", [poss.map(k => `«${G.t(G.T[k].pl)}»`).join(', ')]);
    const hand = good.length ? (known ? G.t("In mano la fermano: {0}.", [good.join(', ')]) : G.t("In mano possono servire: {0}.", [good.join(', ')]))
      : G.t("Nessuna carta in mano la ferma.");
    const placed = here.length ? ` ${G.t("Già schierata qui: {0}.", [here.join(', ')])}` : '';
    const scout = enc.revealed[p] ? '' : ` ${G.t("{0} la carta coperta per farla analizzare dal SOC.", [U.tap])}`;
    say(`${head} ${what} ${hand}${placed}${scout}`);
  }
  // In cattura si guarda se c'era una carta scelta: in quel caso il tocco schiera la carta e non serve il primo piano.
  let hadSel = false;
  el.track.addEventListener('click', () => { hadSel = !!S.sel; }, true);
  el.track.addEventListener('click', e => {
    if (S.mode !== 'plan' || hadSel || !S.enc) return;
    const col = e.target.closest('.col');
    const p = cols.findIndex(c => c.el === col);
    if (p < 0) return;
    if (focus === p && !e.target.closest('.rslot')) { clear(); say(S.defaultInfo); return; }
    setTimeout(() => show(p), 0);   // dopo l'analisi del SOC o il messaggio di dropOn
  });
  // Dopo aver schierato, il primo piano si aggiorna (la carta è uscita dalla mano); a fine turno sparisce.
  G.bus.on('def:placed', () => { if (focus !== null) { const p = focus; setTimeout(() => { if (S.mode === 'plan') show(p); }, 420); } });
  G.bus.on('phase', clear);
  G.bus.on('mission:start', clear);
  G.phaseFocus = { show, clear };
})(window.SLC);
