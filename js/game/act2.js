/* Scudo 3.0, Atto II: «La Rete di Eclissi». Seconda campagna di 4 missioni che si sblocca dopo i titoli di coda dell'Atto I.
   Contenuti in js/data.js (G.FOES2, G.CITY2, G.STORY.act2, carte con act: 2). Qui: registrazione della campagna, sblocco, pulsante del titolo,
   introduzione, finale e gli effetti dei 5 joker nuovi, tutto tramite G.bus / G.hooks (js/hooks.js). Niente di questo tocca l'Atto I. */
(function (G) {
  if (!G.FOES2 || !G.campaign) return;
  const S = G.st, K = G.k, U = G.ui, A = G.audio;
  const SEARCH = location.search, AUTO = /autotest/.test(SEARCH);
  const PLAYTEST = /playtest/.test(SEARCH) || !!(G.prog && G.prog.playtest);
  const ST = G.STORY.act2;

  G.campaign.register('act2', { foes: G.FOES2, city: G.CITY2, story: { calls: ST.calls, room: ST.room, news: ST.news, channel: ST.channel } });

  /* ---------- le carte act: 2 non si vedono nelle partite dell'Atto I ----------
     Quiz finale e suggerimenti leggono G.DEFS / G.JOKERS / G.TECH direttamente: durante una partita dell'Atto I (non al titolo) le liste filtrate
     e G.TECH.flat() non mostrano le carte nuove, così l'Atto I resta identico. Nell'Atto II (e al titolo) si vede tutto. */
  const hideNew = () => !!S.run && S.run.camp !== 'act2' && S.run.camp !== 'duel' && S.mode !== 'title';   // hook Scudo 3.0: la Sfida a due usa tutte le carte
  [G.DEFS, G.JOKERS].forEach(list => {
    list.filter = function (fn, th) { const r = Array.prototype.filter.call(this, fn, th); return hideNew() ? r.filter(x => !x.act) : r; };
  });
  G.TECH.flat = function (d) { const r = Array.prototype.flat.call(this, d); return hideNew() ? r.filter(x => !x.act) : r; };

  /* ---------- sblocco (chiave nuova, solo in memoria con ?autotest) ---------- */
  const KEY = 'scudo-atto2-v1';
  let mem = {};
  const read = () => { if (AUTO) return mem; try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const write = o => { if (AUTO) { mem = o; return; } try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* senza memoria resta sbloccato solo in questa sessione */ } };
  let session = false;                                   // sbloccato in questa sessione anche se la memoria non è disponibile
  const unlocked = () => !PLAYTEST && (session || /[?&]act2=1/.test(SEARCH) || !!read().u);

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'a2toast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 5200);
  }

  /* ---------- avvio dell'Atto II ---------- */
  function syncAudio() {
    const e = K.el; if (!e || !e.sfxBtn) return;
    e.sfxBtn.textContent = A.isSfx() ? G.t("Effetti attivi") : G.t("Effetti spenti"); e.sfxBtn.setAttribute('aria-pressed', String(A.isSfx()));
    e.musBtn.textContent = A.isMusic() ? G.t("Musica attiva") : G.t("Musica spenta"); e.musBtn.setAttribute('aria-pressed', String(A.isMusic()));
  }
  function start() {
    U.closeModal();
    const go = () => K.chooseStart(o => { A.music(true); syncAudio(); G.cut.closeTitle(); K.newRun(Object.assign({}, o, { camp: 'act2' })); });
    if (!K.loadSave()) return go();
    // Stesso schema del pulsante «Nuova campagna»: avvisa prima di sostituire il salvataggio.
    U.modal(`<p class="kicker">${G.t("Campagna salvata")}</p><h2>${G.t("Ricominciare da capo?")}</h2><p>${G.t("C'è una campagna in corso. Iniziando l'Atto II il salvataggio verrà sostituito.")}</p>`, [
      { label: G.t("Annulla"), fn: U.closeModal },
      { label: G.t("Ricomincia"), primary: true, fn: () => { U.closeModal(); K.clearSave(); go(); } },
    ], { dismiss: true });
  }
  const btn = PLAYTEST ? null : G.titleButton('act2Btn', G.t("Atto II · La Rete di Eclissi"), start, { hidden: !unlocked(), cls: 'act2btn' });

  // Al titolo: il pulsante compare se l'Atto II è sbloccato; la prima volta c'è un momento tutto suo.
  G.bus.on('title', () => {
    if (!btn) return;
    btn.hidden = !unlocked();
    const o = read();
    if (AUTO || btn.hidden || !o.u || o.seen) return;
    write(Object.assign(o, { seen: 1 }));
    U.modal(`<p class="kicker">${G.t("Atto II sbloccato")}</p><h2>${G.t("La Rete di Eclissi")}</h2><p>${G.t("Eclissi non lavora più da sola: compra accessi, affitta ransomware, subappalta. Quattro nuove missioni, sei difese e cinque joker in più, tutti sul tema degli incidenti reali degli ultimi anni.")}</p><p>${G.t("Il pulsante resta nella schermata del titolo.")}</p>`, [
      { label: G.t("Più tardi"), fn: U.closeModal },
      { label: G.t("Inizia l'Atto II"), primary: true, fn: start },
    ], { dismiss: true });
  });
  // Sblocco: si vince l'Atto I e si guardano i titoli (campaign:end arriva dopo finale e titoli di coda).
  G.bus.on('campaign:end', d => {
    if (PLAYTEST || d.camp !== 'act1' || !d.win) return;
    const o = read(); session = true;
    if (!o.u) { write(Object.assign(o, { u: 1, seen: 0 })); setTimeout(() => toast(G.t("Atto II sbloccato · La Rete di Eclissi")), 600); }
    if (btn) btn.hidden = false;
  });

  /* ---------- nuova campagna: collezione di partenza ---------- */
  // Fresca come l'Atto I: i 14 starter di sempre più le difese di G.ACT2.start. Lo stesso a ogni riavvio perché il salvataggio conserva la collezione.
  G.bus.on('run:start', d => {
    if (d.camp !== 'act2' || !d.run) return;
    G.ACT2.start.forEach(k => { if (G.D[k] && !d.run.coll.some(c => c.d.k === k)) d.run.coll.push(K.newCard(k)); });
    if (K.renderStatus) K.renderStatus();
  });

  /* ---------- introduzione e finale ---------- */
  G.hooks.add('runIntro', async ctx => {
    if (ctx.camp !== 'act2') return false;
    const L = ST.intro;
    await G.cut.play([
      { card: { big: G.t("Atto II"), sub: G.t("La Rete di Eclissi") }, hold: 3200 },
      { scene: 'map', args: { cur: -1 }, cam: { z0: 1, z1: 1.18, dur: 11 }, place: G.t("Repubblica di Calvera · tre mesi dopo"), lines: L[0] },
      { scene: 'dossier', args: { emblem: 'eclissi' }, cam: { z0: 1.35, z1: 1, y0: 46, dur: 6 }, glitch: true, place: G.t("Eclissi · la Rete"), lines: L[1] },
      { scene: 'map', args: { cur: 'all' }, cam: { z0: 1.18, z1: 1, dur: 9 }, place: G.t("Quattro città, quattro contratti"), lines: L[2], hold: 3200 },
    ], { cine: true });
    return true;
  });
  // Il finale (con la svolta) lo racconta G.story.epilogue; qui si evita il finale generico dell'Atto I e si passa al riepilogo.
  G.hooks.add('ending', async ctx => ctx.camp === 'act2');

  /* ---------- joker dell'Atto II: un innesco e un effetto ciascuno ---------- */
  const has = k => K.has(k), fire = k => setTimeout(() => K.fire(k), 500);
  let irUsed = false;
  G.bus.on('mission:start', d => {
    irUsed = false;
    const st = d.st, notes = d.notes;
    if (has('hunt') && st.reserves > 0) {                  // Threat hunting: una riserva in meno
      st.reserves--; st.reservesMax = Math.max(0, (st.reservesMax || 0) - 1);
      notes.push(G.t("Threat hunting: l'attaccante ha 1 riserva in meno.")); fire('hunt');
    }
    if (has('redteam')) {                                  // Red team: una fase ancora ignota è già nota
      const unsure = [0, 1, 2, 3, 4, 5, 6].filter(p => (d.foe.pool[p].length > 1 || d.foe.hide.includes(p)) && !d.intel.includes(p));
      if (unsure.length) {
        const p = unsure[Math.random() * unsure.length | 0]; d.intel.push(p);
        notes.push(G.t("Red team: la fase {0}, {1}, è già nota.", [p + 1, G.PHASES[p]])); fire('redteam');
      }
    }
    if (has('phishsim')) {                                 // Phishing simulato: 25 Copertura di partenza
      st.chips += 25; notes.push(G.t("Phishing simulato: parti con 25 Copertura.")); fire('phishsim');
    }
    if (has('playbook')) {                                 // Playbook: una ripescata in più della prima mano
      st.redraw = (st.redraw || 0) + 1; notes.push(G.t("Playbook: puoi ripescare la prima mano.")); fire('playbook');
    }
  });
  G.bus.on('phase', d => {                                 // Piano di risposta: la prima fase che passa dà 2 crediti
    if (d.ok || irUsed || !has('irplan') || !S.enc) return;
    irUsed = true; S.enc.credits += 2; fire('irplan');
    if (K.ui) K.ui();
  });

  /* ---------- ?autotest=act2title: il pulsante e lo sblocco funzionano ---------- */
  G.autoStops.act2title = async t => {
    const b = document.getElementById('act2Btn');
    t.log('ATTO2 pulsante: ' + (b ? (b.hidden ? 'nascosto' : 'visibile') : 'assente'));
    G.bus.emit('campaign:end', { win: true, camp: 'act1', run: null });
    t.log('ATTO2 dopo la vittoria: ' + (b && !b.hidden ? 'visibile' : G.t("ancora nascosto")));
  };
})(window.SLC);
