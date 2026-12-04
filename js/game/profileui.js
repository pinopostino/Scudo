/* Scudo, interfaccia minima della progressione: scelta di mazzo e minaccia, elenco del Quartier generale, azzeramento del profilo.
   Solo schermate semplici (finestre modali della pagina, nessun dialogo del browser): le schermate grafiche vivranno sopra G.prog. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, Pg = G.prog, $ = U.$;

  /* ---------- nuova campagna: mazzo e livello di minaccia ---------- */
  // cb riceve { deck, threat }. Se è sbloccato un solo mazzo e nessun livello di minaccia, parte subito come prima.
  function chooseStart(cb) {
    const o = Pg.startOptions();
    if (!o.needsChoice) return cb(Object.assign({}, o.sel));
    let deck = o.decks.some(d => d.k === o.sel.deck && d.unlocked) ? o.sel.deck : 'standard', threat = o.sel.threat;
    const draw = () => {
      const d = o.decks.find(x => x.k === deck);
      threat = Math.min(threat, d.maxThreat);
      const locked = o.decks.filter(x => !x.unlocked);
      const th = threat ? o.threats[threat - 1] : null;
      const sheet = U.modal(`<p class="kicker">Nuova campagna</p><h2>Scegli mazzo e minaccia</h2>
        <h3>Mazzo di partenza</h3>
        <div class="quizopts">${o.decks.map(x => `<button type="button" class="btn${x.k === deck ? ' primary' : ''}" data-deck="${x.k}"${x.unlocked ? '' : ' disabled'}>${x.n}</button>`).join('')}</div>
        <p><strong>${d.n}.</strong> ${d.e} <em>${d.lesson}</em></p>
        ${locked.map(x => `<p class="note"><strong>${x.n}</strong> (bloccato): ${x.cond}</p>`).join('')}
        <h3>Livello di minaccia</h3>
        <div class="quizopts"><button type="button" class="btn${threat === 0 ? ' primary' : ''}" data-threat="0">0 · Nessuna</button>${o.threats.map(t =>
    `<button type="button" class="btn${t.lvl === threat ? ' primary' : ''}" data-threat="${t.lvl}"${t.lvl <= d.maxThreat ? '' : ' disabled'} title="${t.lvl <= d.maxThreat ? t.e : t.cond}">${t.lvl} · ${t.n}</button>`).join('')}</div>
        <p>${th ? `<strong>Livello ${th.lvl}, ${th.n}.</strong> ${th.e} I livelli precedenti restano attivi.` : 'Nessun modificatore: le regole di sempre.'}${d.maxThreat < o.threats.length ? ` Prossimo livello: ${(o.threats[d.maxThreat] || {}).cond || ''}` : ''}</p>
        <p class="note">${o.hqEnabled ? 'Il Quartier generale è attivo: i suoi potenziamenti valgono in questa campagna.' : 'Il Quartier generale è spento: campagna «pura».'}</p>`,
      [{ label: 'Annulla', fn: U.closeModal }, { label: 'Inizia la campagna', primary: true, fn: () => cb({ deck, threat }) }]);
      sheet.querySelectorAll('[data-deck]').forEach(b => b.addEventListener('click', () => { deck = b.dataset.deck; draw(); }));
      sheet.querySelectorAll('[data-threat]').forEach(b => b.addEventListener('click', () => { threat = +b.dataset.threat; draw(); }));
    };
    draw();
  }
  K.chooseStart = chooseStart;
  K.startNew = () => chooseStart(o => K.newRun(o));

  /* ---------- Quartier generale e profilo ---------- */
  // confirm = true: chiede conferma in pagina prima di azzerare il profilo. msg = esito dell'ultima azione.
  function openHQ(msg, confirm) {
    const s = Pg.state, r = Pg.rankInfo();
    const rows = Pg.hqList().map(h => `<li><strong>${h.room} · ${h.n}</strong> <small>livello ${h.level} su ${h.max}</small><br>
        <em>${h.real}</em><br>${h.now ? `Ora: ${h.now}<br>` : ''}${h.next ? `Prossimo: ${h.next.e} <button type="button" class="btn small" data-buy="${h.k}"${h.canBuy ? '' : ' disabled'}>Potenzia · ${h.next.cost}</button>` : 'Livello massimo.'}</li>`).join('');
    const sheet = U.modal(`<p class="kicker">Profilo</p><h2>Quartier generale</h2>
      <p>Grado: <strong>${r.n}</strong> · ${r.xp} XP${r.next ? ` (prossimo: ${r.next.n}, a ${r.next.xp} XP)` : ''} · Server aperti: ${s.servers}<br>
      Reputazione: <strong>${s.rep}</strong>. Si guadagna giocando: 1 per ogni stella del server, 1 per una missione persa, 2 per una campagna completata.</p>
      <p><button type="button" class="btn" id="hqToggle" aria-pressed="${s.settings.hqEnabled}">Quartier generale ${s.settings.hqEnabled ? 'attivo' : 'spento'}</button>
      <small>Spento: la prossima campagna parte senza potenziamenti.</small></p>
      <p class="info" aria-live="polite">${msg || 'Ogni potenziamento ha un costo in Reputazione. Vale dalla prossima campagna.'}</p>
      <ul class="rules">${rows}</ul>
      ${confirm ? '<p class="note"><strong>Azzerare il profilo?</strong> Grado, XP, Reputazione, Quartier generale e cosmetici tornano allo stato iniziale. Non si può annullare. La campagna salvata non cambia.</p>' : ''}`,
    confirm
      ? [{ label: 'Annulla', primary: true, fn: () => openHQ('Profilo non toccato.') }, { label: 'Sì, azzera il profilo', fn: () => { Pg.reset(); openHQ('Profilo azzerato.'); } }]
      : [{ label: 'Chiudi', primary: true, fn: U.closeModal }, { label: 'Azzera profilo', fn: () => openHQ('', true) }], { dismiss: true });
    sheet.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => { const res = Pg.buyHQ(b.dataset.buy); openHQ(res.reason); }));
    const t = sheet.querySelector('#hqToggle');
    t.addEventListener('click', () => { Pg.setHq(!s.settings.hqEnabled); openHQ(s.settings.hqEnabled ? 'Quartier generale attivo.' : 'Quartier generale spento.'); });
  }
  Pg.ui = { chooseStart, openHQ };

  if (Pg.enabled) {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', className: 'btn', id: 'hqBtn', textContent: 'Quartier generale' });
    b.addEventListener('click', () => openHQ());
    $('helpBtn').insertAdjacentElement('afterend', b);
  }
})(window.SLC);
