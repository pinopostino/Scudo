/* Scudo, nucleo: costanti, stato condiviso, helper, pista, pannelli di stato, simulazioni e salvataggio. */
(function (G) {
  const S = G.st = {}, K = G.k = {}, U = G.ui, A = G.audio, $ = U.$;

    const HAND = 5, INCOME = 4, MAX_JOKERS = 4, LIVES = 3, DISCARDS = 3, DECK_SIZE = 10;
  const SHOP_INFO = (U.touch ? G.t("Tocca") : G.t("Passa sopra")) + G.t(" una carta o un joker per leggere cosa fa; «i» apre i dettagli. Le carte comprate entrano nella collezione.");
  const prepInfo = () => S.run.enc < HINT_UNTIL
    ? G.t("Mazzo consigliato già pronto: tocca una carta per toglierla o aggiungerla.") + ' ' + U.tap + G.t(" una tecnica del profilo per vederla in azione") + (U.touch ? '.' : G.t("; passandoci sopra si evidenziano le carte che la fermano."))
    : U.tap + G.t(" una tecnica del profilo per vederla in azione. Da questa missione nessuno ti dice quali carte la fermano: decidi tu, o guarda la simulazione. Il mazzo ha solo 10 posti.");

  const el = {};
  ['table', 'track', 'hand', 'info', 'stamp', 'debrief', 'base', 'mult', 'total', 'goal', 'multBox', 'advanceBtn', 'discardBtn',
    'coins', 'credN', 'jokers', 'eyebrow', 'foeName', 'reserves', 'lives', 'funds', 'deckN', 'steps', 'arena', 'shop', 'prep', 'sfxBtn', 'musBtn', 'howBtn']
    .forEach(id => { el[id] = $(id); });
  // «Ripesca la mano» (QG, Formazione del personale): compare solo nel turno 1, prima di schierare, se il QG lo concede.
  el.redrawBtn = document.createElement('button');
  Object.assign(el.redrawBtn, { type: 'button', className: 'btn', id: 'redrawBtn', hidden: true, textContent: G.t("Ripesca la mano") });
  el.discardBtn.insertAdjacentElement('afterend', el.redrawBtn);
  // Chiarezza: riga fissa sotto il punteggio e motivo dei pulsanti spenti (E2, T7/T8).
  el.scoreLine = document.createElement('p'); el.scoreLine.className = 'scoreline'; el.scoreLine.id = 'scoreLine';
  const topBar = document.querySelector('header.top'); if (topBar) topBar.insertAdjacentElement('afterend', el.scoreLine);
  el.actHint = document.createElement('p'); el.actHint.className = 'acthint'; el.actHint.id = 'actHint';
  { const bt = el.discardBtn.closest('.btns'); if (bt) bt.insertAdjacentElement('afterend', el.actHint); }
  // Un contatore compare solo dove serve: Collezione nella scelta del mazzo, Fondi nel negozio (ha il suo), Resilienza sempre.
  function counters(mode) {
    const f = el.funds && el.funds.closest('.stat'), c = el.deckN && el.deckN.closest('.stat');
    if (f) f.hidden = true;
    if (c) c.hidden = mode !== 'prep';
    if (el.scoreLine) el.scoreLine.hidden = mode !== 'attack';
  }
  counters('title');
  // Effetti di progressione della campagna in corso (fotografia presa all'avvio, S.run.prog.fx). Senza progressione: tutti a zero.
  let NEUTRAL = null;
  const fx = () => (S.run && S.run.prog ? S.run.prog.fx : (NEUTRAL = NEUTRAL || G.prog.neutral()));
  // La missione com'è per questa campagna: soglia, riserve e fasi senza informazioni modificate da minaccia e QG. Con effetti a zero è G.FOES[i].
  const foeNow = () => G.prog.foeFor(G.FOES[S.run.enc], S.run.enc, fx(), S.run.prog ? S.run.prog.seed : 0);

  // Dalla missione HINT_UNTIL in poi il gioco non dice più quali difese fermano una tecnica: lo dice solo nel debrief.
  const HINT_UNTIL = 2;
  // Molt di base per un blocco: le fasi 1-3 valgono doppio.
  const multOf = p => p < 3 ? 2 : 1;

  Object.assign(S, { run: null, enc: null, mode: 'title', sel: null, defaultInfo: '', shopState: null, prepSel: null, prepFocus: null, uid: 0, seenIntro: false });
  const cols = [];

  const newCard = (k, ed) => ({ id: ++S.uid, d: G.D[k], ed: ed || null, bonus: 0 });
  const has = k => !!S.run && S.run.jokers.includes(k);
  const bossIs = k => !!S.enc && !!S.enc.foe.boss && S.enc.foe.boss.k === k;
  const slotCost = s => s._free ? 0 : U.costOf(s._c);
  const scoutCost = () => S.enc.freeScouts > 0 ? 0 : 1;
  const credits = n => `${n} ${n === 1 ? G.t("credito") : G.t("crediti")}`;
  const deckSize = () => Math.min(DECK_SIZE, S.run.coll.length);
  const hints = () => !S.run || S.run.enc < HINT_UNTIL;
  const AUTO = /autotest/.test(location.search);
  // index.html?playtest mostra «Esporta dati» anche nel debrief di ogni missione, per le sessioni di playtest.
  const PLAYTEST = /playtest/.test(location.search);
  const stopsText = t => G.t("La fermano: {0}.", [G.countersOf(t.k).map(d => d.n).join(', ')]);
  // full = true mostra sempre le contromisure (debrief); altrimenti solo nelle prime missioni.
  const techInfo = (t, full) => `<strong>${G.t(t.pl)}</strong> <small>${t.n} · ${G.t("catalogo MITRE ATT&amp;CK: {0}", [t.id])}</small>. ${t.d}${full || hints() ? ' ' + stopsText(t) : ''} <em>${G.t("Come riconoscerla:")}</em> ${t.ind}`;
  // Dove si trova una difesa rispetto al giocatore: distingue il non sapere, il non averla portata e il non averla.
  function whereIs(d) {
    if (S.run.deck.some(c => c.d.k === d.k)) return G.t("era nel mazzo");
    if (S.run.coll.some(c => c.d.k === d.k)) return G.t("in collezione, non portata");
    return G.t("non ancora in collezione");
  }
  const stopsWhere = t => G.countersOf(t.k).map(d => `${d.n} <small>(${whereIs(d)})</small>`).join(', ');
  const acts = d => d.x.map(k => G.T[k].n).join(', ');
  const jokerInfo = j => `<strong>${j.n}</strong>. ${j.e} <em>${G.t("Nella realtà:")}</em> ${j.l}`;
  // Anteprima: cosa succederebbe se la carta in mano bloccasse in una fase. Parte dal punteggio già maturato
  // e non conta altre carte; serve solo a far vedere come Copertura e Molt si moltiplicano. Non tocca il calcolo vero.
  function previewText(s) {
    if (!S.enc || s._at !== null) return '';
    const c = s._c, pts = U.ptsOf(c), groups = {};
    s._ph.filter(p => S.enc.result[p] === null && !S.enc.locked[p]).forEach(p => {
      const dm = multOf(p) + (c.ed === 'holo' ? 1 : 0) + (has('zerotrust') && p >= 3 ? 1 : 0);
      (groups[dm] = groups[dm] || []).push(p + 1);
    });
    const rows = Object.keys(groups).map(dm => {
      const ps = groups[dm], tot = (S.enc.chips + pts) * (S.enc.mult + +dm);
      return G.t("{0} {1}: Difesa {2} / {3}", [ps.length > 1 ? G.t("fasi") : G.t("fase"), ps.join(', '), tot, S.enc.foe.goal]);
    });
    return rows.length ? ` <em>${G.t("Se blocca:")}</em> ${rows.join('; ')}.` : '';
  }
  const handInfo = s => U.describe(s._c, s._free) + (S.sel === s ? previewText(s) : '');

  function say(html) {
    const t = S.mode === 'shop' ? $('shopInfo') : S.mode === 'prep' ? $('prepInfo') : el.info;
    if (t) t.innerHTML = html;
  }
  // Annuncio per i lettori di schermo: solo rifiuti, verdetti ed esito, non ogni passaggio del mouse.
  function announce(html) {
    const a = $('announce');
    if (!a) return;
    const d = document.createElement('div'); d.innerHTML = html;
    a.textContent = ''; setTimeout(() => { a.textContent = d.textContent; }, 30);
  }
  function deny(target, msg) { if (target) U.retrigger(target, 'shake'); A.blip(140, .12, 'sawtooth', .04); if (msg) { say(msg); announce(msg); } }
  // ms > 0: il numero scorre fino al nuovo valore invece di saltare.
  function setNum(e, n, ms) { if (ms) U.countTo(e, n, ms); else e.textContent = n; U.retrigger(e.closest('.box'), 'tick'); }
  // Breve dissolvenza della schermata corrente prima di passare alla successiva.
  function fadeTo(node, fn) {
    if (U.calm || !node || node.hidden || !node.animate) return fn();
    const an = node.animate([{ opacity: 1 }, { opacity: 0, translate: '0 -8px' }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
    an.finished.then(() => { fn(); an.cancel(); }, () => fn());
  }
  // Su schermi stretti la pista scorre in orizzontale: la fase che si risolve deve restare in vista.
  function focusCol(c) {
    const w = c.el.closest('.trackwrap');
    if (w && w.scrollWidth > w.clientWidth + 2) c.el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: U.calm ? 'auto' : 'smooth' });
  }
  // Il joker scatta: la carta sul tavolo scuote e si accende, con una piccola etichetta che sale.
  function fire(k, label) {
    const t = $('jk-' + k);
    if (!t) return;
    U.retrigger(t, 'fire');
    U.pop(t, label || JLABEL[k] || '');
  }
  function quake(a) { if (G.holo) return G.holo.quake(a); U.retrigger(el.table, 'quake'); }   /* hook Scudo 3.0: holo, scossone a trauma */
  function hoverInfo(node, htmlFn) {
    const show = () => say(htmlFn()), hide = () => say(S.defaultInfo);
    node.addEventListener('pointerenter', show); node.addEventListener('focus', show);
    // Al tocco il puntatore "esce" subito dopo il tap: il testo resta finché non si tocca altro.
    node.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hide(); });
    node.addEventListener('blur', hide);
  }
  function mkBtn(label, fn, o) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn' + (o && o.cls ? ' ' + o.cls : ''); b.textContent = label;
    if (o && o.id) b.id = o.id;
    if (o && o.off) b.disabled = true;
    b.addEventListener('click', fn);
    return b;
  }

  /* ---------- pista: sette colonne, costruite una volta ---------- */
  // Cosa succede se una fase passa: lo si vede sulla colonna prima di decidere, non solo nel debrief.
  const STAKES = {
    4: G.t("Se la fase 5 passa, l'attaccante lascia una backdoor: nella prossima missione avrà 1 riserva in più."),
    6: G.t("Se la fase 7 passa, l'attaccante raggiunge l'obiettivo: l'attacco è perso qualunque sia il punteggio. Esfiltrazione: nessuna fase nota nella prossima missione. Ransomware o distruzione dati: perdi fino a 3 fondi."),
  };
  G.PHASES.forEach((name, p) => {
    const c = document.createElement('div');
    c.className = 'col';
    c.innerHTML = `<div class="ph"><b>${p + 1}</b><span>${name}</span></div>
      <div class="phmeta"><span class="molt" title="${G.t("Molt per ogni blocco in questa fase")}">${G.t("Molt +{0}", [multOf(p)])}</span>${STAKES[p] ? `<button type="button" class="stake" aria-label="${G.t("Conseguenza se la fase {0} passa", [p + 1])}">!</button>` : ''}</div>
      <div class="chain" aria-hidden="true"><i></i><i></i></div>
      <div class="rslot"></div>
      <p class="possic" aria-hidden="true"></p>
      <p class="poss"></p>
      <div class="bslot" role="button" tabindex="0" aria-label="${G.t("Fase {0}, {1}: schiera qui una difesa", [p + 1, name])}"><span class="plus">+</span></div>
      <div class="verdict"></div>`;
    el.track.appendChild(c);
    const o = { el: c, rslot: c.querySelector('.rslot'), bslot: c.querySelector('.bslot'), plus: c.querySelector('.plus'), verdict: c.querySelector('.verdict'), poss: c.querySelector('.poss'), possic: c.querySelector('.possic'), red: null };
    o.bslot.addEventListener('click', () => K.dropOn(p));
    o.bslot.addEventListener('keydown', e => { if (e.target === o.bslot && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); K.dropOn(p); } });
    const stake = c.querySelector('.stake');
    if (stake) { hoverInfo(stake, () => STAKES[p]); stake.addEventListener('click', () => say(STAKES[p])); }
    cols.push(o);
  });
  // Sotto ogni carta coperta: i simboli e i nomi delle tecniche possibili. Le tessere sono le stesse che le difese mostrano nella riga sotto l'illustrazione.
  function paintPoss(p) {
    const c = cols[p];
    c.poss.textContent = possText(p);
    c.possic.innerHTML = S.enc.foe.hide.includes(p) ? '<span class="unk">?</span>' : S.enc.foe.pool[p].map(k => U.tile(G.T[k].i, G.t(G.T[k].pl || G.T[k].n))).join('');
  }
  // Sotto ogni carta coperta: le tecniche che il profilo dell'avversario prevede per quella fase.
  function possText(p) {
    // QG, Threat intelligence livello 3: nelle fasi già note si vede anche la tecnica di ripiego.
    const alt = fx().showFallbacks && S.enc.revealed[p] && S.enc.alts && S.enc.alts[p] && S.enc.alts[p] !== S.enc.chain[p].k && S.enc.reserves > 0 ? ` ${G.t("· Ripiego: {0}", [G.T[S.enc.alts[p]].n])}` : '';
    if (S.enc.foe.hide.includes(p)) return G.t("Possibili: nessuna informazione") + alt;
    const pool = S.enc.foe.pool[p];
    return G.t("Possibili: {0}{1}", [pool.map(k => G.T[k].n).join(' / '), alt]);
  }

  /* ---------- pannelli di stato ---------- */
  function renderStatus() {
    const maxLives = S.run.maxLives || LIVES;
    el.lives.innerHTML = Array.from({ length: maxLives }, (_, i) => `<i class="${i < S.run.lives ? '' : 'off'}"></i>`).join('');
    el.lives.setAttribute('aria-label', G.t("{0} su {1}", [S.run.lives, maxLives]));
    el.funds.textContent = S.run.funds;
    el.deckN.textContent = S.run.coll.length;
  }
  function renderReserves(reserves = S.enc.reserves, max = S.enc.reservesMax) {
    el.reserves.innerHTML = max
      ? `${G.t("Riserve dell'attaccante")} <span class="pipsrow red" aria-label="${G.t("{0} su {1}", [reserves, max])}">${Array.from({ length: max }, (_, i) => `<i class="${i < reserves ? '' : 'off'}"></i>`).join('')}</span>`
      : G.t("Attaccante senza riserve");
  }
  function renderSteps(turn = S.enc.turn) {
    el.steps.innerHTML = G.TURNS.map((T, i) => `<li class="${i === turn ? 'cur' : i < turn ? 'past' : ''}">${G.t("Turno {0} · fasi {1}-{2}", [i + 1, T.ph[0] + 1, T.ph[T.ph.length - 1] + 1])}</li>`).join('');
  }
  function renderCredits(n) {
    el.credN.textContent = n ?? '–';
    el.coins.innerHTML = Array.from({ length: Math.min(n || 0, 14) }, () => '<i></i>').join('');
  }
  // Joker sul tavolo: carte piccole con icona pixel. Il testo dell'effetto compare sotto la fila e nel riquadro info.
  const JLABEL = { honey: G.t("Carta scoperta"), depth: '×2 Molt', shadow: G.t("Fase chiusa"), intern: 'Costo 0', bounty: G.t("Fase 4 nota"), legacy: G.t("−1 credito"), purple: '+3 Molt', zerotrust: '+1 Molt', insurance: G.t("Polizza"), soc247: G.t("Analisi gratis"), tabletop: G.t("+1 carta") };
  function jokerChip(j) {
    const t = document.createElement('div'), cv = U.jokerIco(j);   // icona dal campo `i` del joker (js/data.js)
    t.className = 'jchip' + (j.debt ? ' debt' : ''); t.tabIndex = 0; t.id = 'jk-' + j.k;
    t.setAttribute('role', 'button'); t.setAttribute('aria-label', `${j.debt ? G.t("Debito") : G.t("Joker")} ${j.n}: ${j.e}`);
    t.innerHTML = `<em>${j.debt ? 'DEBITO' : 'JOKER'}</em>`;
    const body = document.createElement('div'); body.className = 'jbody';
    body.appendChild(cv); body.insertAdjacentHTML('beforeend', `<strong>${j.n}</strong>`);
    t.appendChild(body);
    return t;
  }
  function renderJokers() {
    el.jokers.textContent = '';
    const tip = document.createElement('div'); tip.className = 'jtip'; tip.setAttribute('aria-hidden', 'true');
    el.jokers.classList.toggle('empty', !S.run || !S.run.jokers.length);
    if (!S.run || !S.run.jokers.length) {
      el.jokers.innerHTML = `<p class="jempty">${G.t("Joker: si comprano nel negozio")}</p>`;
      return;
    }
    const showTip = j => { tip.innerHTML = `<strong>${j.n}</strong> ${j.s || j.e}`; tip.classList.add('on'); };
    const hideTip = () => tip.classList.remove('on');
    S.run.jokers.forEach(k => {
      const j = G.J[k], t = jokerChip(j);
      hoverInfo(t, () => jokerInfo(j));
      t.addEventListener('pointerenter', () => showTip(j)); t.addEventListener('focus', () => showTip(j));
      t.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') hideTip(); }); t.addEventListener('blur', hideTip);
      t.addEventListener('click', () => { say(jokerInfo(j)); showTip(j); });
      el.jokers.appendChild(t);
    });
    el.jokers.appendChild(tip);
  }
  function planInfo() {
    const t = S.enc.turn, T = G.TURNS[t], ph = T.ph;
    // La prima riga dice sempre cosa fare adesso.
    const any = S.enc.placed.some(a => a.length);
    const act = S.sel ? G.t("Ora tocca una fase evidenziata per schierare la carta.")
      : any ? G.t("Schiera altre difese oppure premi Avanza. Tocca una carta schierata per riprenderla.") : G.t("Scegli una carta dalla mano, oppure {0} una fase per vedere quali carte la fermano.", [U.tap.toLowerCase()]);
    let s = `<strong>${act}</strong> ${(G.TURNS.length === 3 ? G.t("Turno {0} di 3 · fasi {1}-{2}.", [t + 1, ph[0] + 1, ph[ph.length - 1] + 1]) : G.t("Turno {0} di {1} · fasi {2}-{3}.", [t + 1, G.TURNS.length, ph[0] + 1, ph[ph.length - 1] + 1]))} `;
    if (S.run.enc === 0 && t === 0 && !any) {
      s += G.t("I quadratini blu sulla carta indicano le fasi in cui funziona. ") + U.tap + G.t(" una carta coperta per farla analizzare dal SOC, il centro che sorveglia la rete: la prima analisi di ogni turno è gratis.");
    } else if (S.run.enc === 0 && t === 1 && !any) {
      // La regola dei crediti e delle carte che restano si spiega una volta sola (missione 1, turno 2): poi basta la riga del turno.
      s += G.t("Avanza risolve le fasi {0}-{1}. I crediti non spesi e le carte in mano restano per il turno dopo, e ogni fase accetta fino a due difese.", [ph[0] + 1, ph[ph.length - 1] + 1]);
    }
    if (S.enc.freeScouts > 0) s += G.t(" Analisi del SOC gratuita disponibile.");
    return S.enc.turnNote ? `${s} ${S.enc.turnNote}` : s;
  }
  function ui() {
    const plan = S.mode === 'plan';
    // Mentre il giocatore decide lo schermo resta fermo: lo sfondo si ferma, si muove solo ciò che tocca (js/bg.js, css/clarity.css).
    document.body.classList.toggle('deciding', plan);
    if (S.enc) {
      renderCredits(S.enc.credits);
      const ph = S.enc.turn >= 0 ? G.TURNS[S.enc.turn].ph : [0, 2];
      el.advanceBtn.textContent = G.t("Avanza: fasi {0}-{1}", [ph[0] + 1, ph[ph.length - 1] + 1]);
      el.discardBtn.textContent = `${G.t('Scarta')} (${S.enc.discards})`;
      cols.forEach((c, p) => c.bslot.classList.toggle('target',
        plan && !!S.sel && S.sel._ph.includes(p) && S.enc.result[p] === null && !S.enc.locked[p] && S.enc.placed[p].length < 2));
      if (plan) S.defaultInfo = planInfo() + (S.sel ? previewText(S.sel) : '');
    }
    el.advanceBtn.disabled = !plan;
    el.discardBtn.disabled = !(plan && S.sel && S.enc.discards > 0);
    el.howBtn.disabled = !(plan && S.sel);
    el.redrawBtn.hidden = !(plan && S.enc && S.enc.redraw > 0 && S.enc.turn === 0 && S.enc.placed.every(a => !a.length));
    // Pulsanti spenti: dicono perché (title e riga visibile).
    const why = !plan ? '' : !S.sel ? G.t("Scegli una carta: potrai scartarla o vedere come funziona.") : S.enc && S.enc.discards <= 0 ? G.t("Scarti finiti: puoi ancora vedere come funziona.") : '';
    el.discardBtn.title = el.discardBtn.disabled ? (why || '') : G.t("Cambia questa carta con una nuova del mazzo");
    el.howBtn.title = el.howBtn.disabled ? (why || '') : G.t("Guarda la simulazione di questa difesa");
    if (el.actHint) { el.actHint.textContent = why; el.actHint.hidden = !why; }
    if (S.enc && el.scoreLine) el.scoreLine.textContent = G.t("Punti = Copertura × Molt · supera {0}", [S.enc.foe.goal]);
  }

  /* ---------- simulazioni: come funziona una tecnica, come la ferma una difesa ---------- */
  const lower = s => s.charAt(0).toLowerCase() + s.slice(1);
  // Una tecnica: lo schema di rete, poi i due passaggi dell'attacco, poi ogni difesa che la ferma.
  function techShots(t) {
    const place = G.t("{0} · {1} · fase {2}", [t.n, t.id, t.p + 1]), W = G.SIMWIN.tech[t.k];
    const [from, to, , mark] = t.sim[0];
    const shots = [{ scene: 'net', args: { from, to, hit: t.hit.slice(), mark }, place, text: t.d }];
    t.sim.forEach(([, , text], i) => shots.push({ win: W[i], place: G.t("{0} · l'attacco, passo {1} di 2", [t.n, i + 1]), text }));
    const counters = G.countersOf(t.k);
    if (counters.length) shots.push({ scene: 'net', args: { from, to, hit: t.hit.slice(), mark, block: true }, place: G.t("{0} · come si ferma", [t.n]), text: G.t("Una difesa al posto giusto ferma il passaggio prima che il bersaglio venga compromesso. Come riconoscere l'attacco: {0}", [lower(t.ind)]) });
    counters.forEach(d => shots.push({ win: G.SIMWIN.def[d.k], place: G.t("{0} · come si ferma · {1}", [t.n, d.n]), text: G.t("{0} Limite: {1}", [d.d, lower(d.lim)]) }));
    return shots;
  }
  // Una difesa: la difesa al lavoro, poi ogni tecnica che ferma.
  function defShots(d) {
    const shots = [{ win: G.SIMWIN.def[d.k], place: G.t("{0} · la difesa al lavoro", [d.n]), text: d.d }];
    d.x.forEach(k => {
      const t = G.T[k];
      shots.push({ win: G.SIMWIN.tech[k][0], place: G.t("{0} ferma · {1} (fase {2})", [d.n, t.n, t.p + 1]), text: t.sim[0][2] });
    });
    return shots;
  }
  function openSim(shots) {
    const prev = A.currentTrack();
    A.track('cut');
    G.cut.play(shots).then(() => A.track(prev));
  }

  /* ---------- salvataggio ----------
     La campagna si salva al briefing, nel negozio (offerte comprese), a ogni turno dell'attacco e dopo ogni analisi o scarto.
     Così ricaricare la pagina non annulla una sconfitta e non rinnova le offerte del negozio. */
  const SAVE_KEY = 'spezza-la-catena-v1';
  // Telemetria del playtest, nello stato della campagna: ms di campagna (c), ms della missione in corso dal briefing (m, null fuori missione),
  // analisi del SOC della missione (scouts). Si salva a ogni save(), quindi sopravvive al ricaricamento; i salvataggi vecchi ripartono da zero.
  function teleNew(saved, running) {
    const n = v => (isFinite(v) && v > 0 ? +v : 0);
    return { c: n(saved && saved.c), m: running ? n(saved && saved.m) : null, scouts: n(saved && saved.scouts), t: Date.now() };
  }
  function teleTick() {
    const T = S.run && S.run.tele; if (!T) return null;
    const now = Date.now(), d = Math.max(0, now - T.t); T.t = now; T.c += d; if (T.m !== null) T.m += d;
    return T;
  }
  function save(stage, extra) {
    if (S.run && S.run.ephemeral) return;   // hook Scudo 3.0: partite senza salvataggio (Operazione del giorno)
    try {
      const T = teleTick();
      const s = {
        tele: T ? { c: Math.round(T.c), m: T.m === null ? null : Math.round(T.m), scouts: T.scouts } : undefined,
        prog: S.run.prog, maxLives: S.run.maxLives, camp: S.run.camp || 'act1',   // hook Scudo 3.0: campagna (Atto I/II)
        v: 1, stage, enc: S.run.enc, lives: S.run.lives, funds: S.run.funds, jokers: S.run.jokers, flags: S.run.flags, seen: S.run.seen, missed: S.run.missed, stats: S.run.stats,
        coll: S.run.coll.map(c => ({ k: c.d.k, ed: c.ed, bonus: c.bonus })),
        deck: S.run.deck.map(c => S.run.coll.indexOf(c)).filter(i => i >= 0),
      };
      if (stage === 'shop' && S.shopState) {
        s.shop = {
          cards: S.shopState.cards.map(o => ({ k: o.card.d.k, ed: o.card.ed, price: o.price, sold: o.sold })),
          jokers: S.shopState.jokers.map(o => ({ k: o.j.k, price: o.price, sold: o.sold })),
          refreshed: S.shopState.refreshed || 0,
        };
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(Object.assign(s, extra)));
    } catch (e) { /* salvataggio non disponibile: si gioca lo stesso */ }
  }
  // Fotografia dell'attacco in corso. Le carte si identificano con la loro posizione nella collezione.
  function saveAttack(resolving) {
    if (!S.enc || !S.run) return;
    const ix = c => S.run.coll.indexOf(c);
    save('attack', { att: {
      resolving: !!resolving,
      chain: S.enc.chain.map(t => t.k), revealed: S.enc.revealed, result: S.enc.result, locked: S.enc.locked,
      placed: S.enc.placed.map(a => a.map(s => ({ i: ix(s._c), paid: s._paid, free: s._free }))),
      hand: [...el.hand.children].map(s => ({ i: ix(s._c), free: s._free, off: !!s._off, fat: !!s._fat })),
      draw: S.enc.draw.map(ix), pile: S.enc.pile.map(ix),
      verdicts: cols.map(c => c.verdict.textContent),
      log: S.enc.log.map(l => Object.assign({}, l, { techs: l.techs.map(t => t.k) })),
      reserves: S.enc.reserves, reservesMax: S.enc.reservesMax, turn: S.enc.turn, credits: S.enc.credits, chips: S.enc.chips, mult: S.enc.mult,
      blocked: S.enc.blocked, layers: S.enc.layers, hits: S.enc.hits, discards: S.enc.discards, freeScouts: S.enc.freeScouts, notes: S.enc.notes, turnNote: S.enc.turnNote,
      redraw: S.enc.redraw, alts: S.enc.alts || null,
      dark: S.enc.dark == null ? null : S.enc.dark, bossLog: S.enc.bossLog || [],   // hook Scudo 3.0: stato del boss
    } });
  }
  function loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && s.v === 1) G.campaign.use(s.camp || 'act1');   // hook Scudo 3.0: i salvataggi vecchi sono dell'Atto I
      if (!s || s.v !== 1 || !G.FOES[s.enc] || !Array.isArray(s.coll) || s.coll.some(c => !G.D[c.k])) return null;
      if (s.stage === 'shop' && !G.FOES[s.enc + 1]) return null;
      if (s.stage === 'attack' && (!s.att || !Array.isArray(s.att.chain) || s.att.chain.some(k => !G.T[k]))) return null;
      return s;
    } catch (e) { return null; }
  }
  function clearSave() { if (S.run && S.run.ephemeral) return; try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* niente da cancellare */ } }

  // Esportati agli altri file.
  Object.assign(K, { counters, AUTO, DISCARDS, HAND, INCOME, LIVES, MAX_JOKERS, PLAYTEST, SHOP_INFO, acts, announce, bossIs, clearSave, cols, credits, deckSize, defShots, deny, el, fadeTo, fire, focusCol, foeNow, fx, handInfo, has, hints, hoverInfo, jokerInfo, loadSave, mkBtn, multOf, newCard, openSim, paintPoss, possText, prepInfo, quake, renderCredits, renderJokers, renderReserves, renderStatus, renderSteps, save, saveAttack, say, scoutCost, setNum, slotCost, stopsWhere, teleNew, teleTick, techInfo, techShots, ui });
})(window.SLC);
