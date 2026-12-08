/* Scudo 3.0: boss con una meccanica di firma, oltre alla regola che già hanno (Silenzioso, Venerdì sera).
   Le definizioni stanno qui, indicizzate per la chiave k dell'avversario (G.FOES[i].k), non in js/data.js.
     eclissi   Operazione Eclissi (Atto I, missione 6):  una fase per turno è «spenta», non riceve nuove difese  (MITRE T1562, Impair Defenses)
     gru       Gru Cenerina (Atto I, missione 5):         a ogni turno dopo il primo una carta scoperta torna coperta (MITRE T1070, Indicator Removal)
     sussurri  I Sussurri (Atto II, missione 4):          a ogni turno una difesa in mano è «stanca» e costa +1 credito (MITRE T1621, MFA Request Generation)
   Agganci: K.boss.turn(t) da startTurn (attack.js), K.boss.blocked(p) / K.boss.extra(s) da dropOn (cards.js); il resto passa da G.bus.
   Spento in ?playtest, rispetta il movimento ridotto (U.calm). Stato in S.enc.dark e nei campi _fat delle carte; un attacco ripreso da salvataggio ritrova la fase spenta e la carta stanca del turno (K.boss.restore). */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio;
  const PLAYTEST = /playtest/.test(location.search) || !!(G.prog && G.prog.playtest);
  const AUTO = /autotest/.test(location.search), STOP = /autotest=boss/.test(location.search);

  const DEFS = {
    eclissi: {
      n: G.t("Operazione Eclissi"), tag: G.t("Boss finale"), camp: 'act1', mission: 5, emblem: 'eclissi', sig: G.t("Eclissi"),
      rule: G.t("A ogni turno una fase si spegne: non può ricevere nuove difese fino al turno dopo. Non succede mai alla fase 7 né a una fase che ha già una difesa."),
      real: G.t("Prima di colpire, gli attaccanti spengono o accecano i controlli di sicurezza (MITRE T1562, Impair Defenses): per un po' una parte della rete resta senza protezione."),
      bar: d => d == null ? G.t("Eclissi: nessuna fase spenta") : G.t("Eclissi: la fase {0} è spenta", [d + 1]),
    },
    gru: {
      n: G.t("Gru Cenerina"), tag: G.t("Boss · gruppo statale"), camp: 'act1', mission: 4, emblem: 'gru', sig: G.t("Passo silenzioso"),
      rule: G.t("All'inizio di ogni turno dopo il primo, una carta già scoperta di una fase non ancora risolta torna coperta: va analizzata di nuovo."),
      real: G.t("Un gruppo sostenuto da uno Stato usa gli strumenti già presenti nel sistema e cancella le tracce (MITRE T1070, Indicator Removal): quello che avevi capito torna incerto."),
      bar: () => G.t("Passo silenzioso: una carta scoperta si richiude a ogni turno"),
    },
    sussurri: {
      n: 'I Sussurri', tag: G.t("Boss · ingegneria sociale"), camp: 'act2', mission: 3, emblem: 'sussurri', sig: G.t("Notifiche a raffica"),
      rule: G.t("A ogni turno una difesa in mano è «stanca» e costa 1 credito in più, solo per quel turno. Il segno +1 sulla carta la indica."),
      real: G.t("Nel 2022 un intruso mandò richieste di approvazione a un collaboratore Uber finché una venne accettata (MITRE T1621, MFA Request Generation): un controllo che chiede troppo si logora."),
      bar: () => G.t("Notifiche a raffica: la difesa con il +1 costa un credito in più"),
    },
  };
  const defOf = () => (!PLAYTEST && S.enc && S.enc.foe && DEFS[S.enc.foe.k]) || null;
  const calm = () => U.calm || !document.body.animate;

  /* ---------- emblemi in pixel (16x16), disegnati in codice ---------- */
  const PAL = { '#': '#0b1420', o: '#e4ebec', m: '#ffb000', r: '#ee4f3a', b: '#2468c4', g: '#93aab8', f: '#10283a' };
  const ART = {
    eclissi: [
      '................', '.....mmmmmm.....', '...mmmmmmmmmm...', '..mmmm####mmmm..', '..mmm######mmm..', '.mmm########mmm.',
      '.mmm########mmm.', '.mmm########mmm.', '.mmm########mmm.', '.mmm########mmm.', '..mmm######mmm..', '..mmmm####mmmm..',
      '...mmmmmmmmmm...', '.....mmmmmm.....', '................', '................'],
    gru: [
      '................', '.........gg.....', '........goog....', '.......gooorrr..', '.......gooog....', '.......goo......', '.......goo......',
      '......goog......', '.....gooog......', '....gooooog.....', '...goooooooog...', '...gooooooog....', '....ggoooggg....', '......g..g......',
      '......g..g......', '.....gg..gg.....'],
    sussurri: [
      '................', '...gggggggggg...', '...goooooooog...', '...goffffffog...', '...gofrfrffog...', '...gofffffog....'.padEnd(16, '.'), '...gofmmmmfog...',
      '...gofffffffg...'.slice(0, 16), '...gofmmmmfog...', '...gofffffffg...'.slice(0, 16), '...gofrrrrfog...', '...goffffffog...', '...goooooooog...',
      '...gggggggggg...', '.....gg##gg.....'.slice(0, 16), '................'],
  };
  function emblem(k, px) {
    const c = document.createElement('canvas'); c.width = c.height = 16; c.className = 'bossemb'; c.setAttribute('aria-hidden', 'true');
    c.style.width = c.style.height = (px || 64) + 'px';
    const x = c.getContext('2d'), rows = ART[k] || [];
    rows.forEach((row, y) => { for (let i = 0; i < 16; i++) { const col = PAL[row[i]]; if (col) { x.fillStyle = col; x.fillRect(i, y, 1, 1); } } });
    return c;
  }

  /* ---------- scheda del boss all'inizio dell'attacco ---------- */
  let intro = null;
  function closeIntro() {
    if (!intro) return;
    const o = intro; intro = null;
    o.remove();
    if (S.mode === 'plan') { const adv = K.el && K.el.advanceBtn; if (adv && adv.focus) adv.focus({ preventScroll: true }); }
  }
  function showIntro(d) {
    closeIntro();
    const o = document.createElement('div');
    o.className = 'bossintro'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', 'Boss: ' + d.n);
    o.innerHTML = `<div class="bosscard">
      <p class="bossribbon">${d.tag}</p>
      <div class="bossart"></div>
      <h2>${d.n}</h2>
      <p class="bosssig">${d.sig}</p>
      <p class="bossrule">${d.rule}</p>
      <p class="bossreal"><strong>${G.t("Nella realtà.")}</strong> ${d.real}</p>
      <button type="button" class="btn primary" data-autopick="boss">${G.t("Ho capito, si parte")}</button>
    </div>`;
    o.querySelector('.bossart').appendChild(emblem(d.emblem, 72));
    const ok = o.querySelector('button');
    ok.addEventListener('click', () => { A.blip(520, .06, 'triangle', .05); closeIntro(); });
    o.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closeIntro(); } if (e.key === 'Tab') { e.preventDefault(); ok.focus(); } });
    document.body.appendChild(o);
    intro = o; ok.focus({ preventScroll: true });
    A.blip(150, .25, 'sawtooth', .05);
    // Con ?autotest la scheda non deve fermare la campagna (tranne nella fermata ?autotest=boss, che la guarda).
    if (AUTO && !STOP) setTimeout(() => { if (intro === o) ok.click(); }, 700);
  }

  /* ---------- indicatore in partita ---------- */
  function bar() {
    let b = document.getElementById('bossbar');
    if (!b) {
      b = document.createElement('p'); b.id = 'bossbar'; b.className = 'bossbar';
      const r = document.getElementById('reserves');
      if (r && r.parentNode) r.parentNode.insertBefore(b, r.nextSibling);
    }
    return b;
  }
  function paintBar(d) {
    const b = bar(), t = d.bar(S.enc.dark == null ? null : S.enc.dark);
    if (!b.firstChild) b.appendChild(emblem(d.emblem, 20));
    let sp = b.querySelector('span'); if (!sp) { sp = document.createElement('span'); b.appendChild(sp); }
    sp.textContent = t;
    if (!calm()) { b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse'); }
  }
  function clean() {
    const b = document.getElementById('bossbar'); if (b) b.remove();
    K.cols && K.cols.forEach(c => { c.bslot.classList.remove('eclipsed'); const e = c.bslot.querySelector('.eclipse'); if (e) e.remove(); });
    document.querySelectorAll('#hand .fatigue, .slot .fatigue').forEach(x => x.remove());
    closeIntro();
  }

  /* ---------- Eclissi: una fase spenta per turno ---------- */
  function endEclipse() {
    if (S.enc.dark == null) return;
    const c = K.cols[S.enc.dark];
    c.bslot.classList.remove('eclipsed');
    const e = c.bslot.querySelector('.eclipse'); if (e) e.remove();
    S.enc.dark = null;
  }
  function turnEclissi(t, d) {
    endEclipse();
    // Mai la fase 7 (la missione resta vincibile) e mai una fase che ha già una difesa o è già risolta.
    const ok = [0, 1, 2, 3, 4, 5].filter(p => S.enc.result[p] === null && !S.enc.locked[p] && !S.enc.placed[p].length);
    if (!ok.length) { paintBar(d); return; }
    const p = ok[Math.random() * ok.length | 0];
    (S.enc.bossLog = S.enc.bossLog || []).push(p + 1);
    paintEclipse(p);
    A.blip(110, .35, 'sawtooth', .05);
    S.enc.turnNote = G.t("{0} Eclissi: la fase {1} è spenta in questo turno, non riceve nuove difese.", [S.enc.turnNote, p + 1]).trim();
    K.announce && K.announce(G.t("Eclissi: la fase {0}, {1}, è spenta in questo turno.", [p + 1, G.PHASES[p]]));
    paintBar(d);
  }
  function paintEclipse(p) {
    S.enc.dark = p;
    const b = K.cols[p].bslot, e = document.createElement('div');
    e.className = 'eclipse'; e.setAttribute('aria-hidden', 'true');
    e.innerHTML = `<i class="sun"></i><i class="moon"></i><b>${G.t("ECLISSI")}</b>`;
    b.appendChild(e); b.classList.add('eclipsed');
    const m = e.querySelector('.moon');
    if (!calm() && m.animate) m.animate([{ translate: '-110% 0', opacity: .4 }, { translate: '0 0', opacity: 1 }], { duration: K.AUTO ? 120 : 1100, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
    else e.classList.add('still');
  }

  /* ---------- Gru Cenerina: una carta scoperta torna coperta ---------- */
  function flipDown(p) {
    const r = K.cols[p].red;
    S.enc.revealed[p] = false;
    r.classList.add('down');
    r.setAttribute('aria-label', G.t("Fase {0}: carta coperta dell'attaccante", [p + 1]));
    const f = r.querySelector('.front'); if (f && !calm()) setTimeout(() => { if (S.enc && !S.enc.revealed[p]) f.textContent = ''; }, 520); else if (f) f.textContent = '';
    K.paintPoss(p);
  }
  function turnGru(t, d) {
    if (t < 1) { paintBar(d); return; }
    const ok = [0, 1, 2, 3, 4, 5, 6].filter(p => S.enc.revealed[p] && S.enc.result[p] === null);
    if (ok.length) {
      const p = ok[Math.random() * ok.length | 0];
      flipDown(p); (S.enc.bossLog = S.enc.bossLog || []).push(p + 1);
      G.fx.burst(K.cols[p].red, { colors: ['#93aab8', '#10283a'], n: 10, speed: 120 });
      A.blip(180, .18, 'triangle', .05);
      S.enc.turnNote = G.t("{0} Passo silenzioso: la carta della fase {1} è tornata coperta.", [S.enc.turnNote, p + 1]).trim();
      K.announce && K.announce(G.t("Gru Cenerina: la carta della fase {0} è tornata coperta.", [p + 1]));
    }
    paintBar(d);
  }

  /* ---------- I Sussurri: una difesa in mano è stanca ---------- */
  function clearFat() {
    document.querySelectorAll('.fatigue').forEach(x => x.remove());
    [...K.el.hand.children, ...S.enc.placed.flat()].forEach(s => { s._fat = false; s.classList.remove('fatigued'); });
  }
  function turnSussurri(t, d) {
    clearFat();
    const hand = [...K.el.hand.children].filter(s => !s._free);
    if (hand.length) {
      const s = hand[Math.random() * hand.length | 0];
      markFat(s);
      (S.enc.bossLog = S.enc.bossLog || []).push(s._c.d.n);
      S.enc.turnNote = G.t("{0} Notifiche a raffica: {1} è stanca e costa 1 credito in più.", [S.enc.turnNote, s._c.d.n]).trim();
      K.announce && K.announce(G.t("I Sussurri: {0} è stanca e costa 1 credito in più in questo turno.", [s._c.d.n]));
      A.blip(880, .05, 'square', .04); setTimeout(() => A.blip(880, .05, 'square', .04), 120);
    }
    paintBar(d);
  }
  function markFat(s) {
    s._fat = true; s.classList.add('fatigued');
    const i = document.createElement('i'); i.className = 'fatigue'; i.textContent = '+1'; i.setAttribute('aria-hidden', 'true');
    s.appendChild(i);
  }

  /* ---------- ripresa da salvataggio: la fase spenta e la carta stanca del turno tornano come erano ---------- */
  function restore(a) {
    const d = defOf();
    if (!d) return;
    clean();
    S.enc.dark = null; S.enc.bossLog = Array.isArray(a.bossLog) ? a.bossLog.slice() : [];
    if (S.enc.foe.k === 'eclissi' && a.dark != null && K.cols[a.dark]) paintEclipse(a.dark);
    if (S.enc.foe.k === 'sussurri') [...K.el.hand.children].forEach((s, i) => { if (a.hand[i] && a.hand[i].fat) markFat(s); });
    paintBar(d);
  }

  /* ---------- agganci ---------- */
  const TURN = { eclissi: turnEclissi, gru: turnGru, sussurri: turnSussurri };
  K.boss = {
    defs: DEFS,
    turn(t) { const d = defOf(); if (d && S.enc.turn === t) TURN[S.enc.foe.k](t, d); },
    // dropOn: la fase spenta rifiuta la difesa; la carta stanca costa un credito in più
    blocked: p => !!defOf() && S.enc.dark === p,
    blockMsg: p => `<strong>${G.t("Eclissi:")}</strong> ${G.t("la fase {0} è spenta in questo turno e non riceve nuove difese. Torna disponibile dal turno dopo.", [p + 1])}`,
    extra: s => (defOf() && s._fat && !s._free) ? 1 : 0,
    flipDown, showIntro, restore,
  };
  G.bus.on('mission:start', d => {
    clean();
    const df = defOf();
    if (!df) return;
    S.enc.dark = null; S.enc.bossLog = [];
    showIntro(df);
  });
  G.bus.on('mission:end', clean);

  /* ---------- briefing e debrief: la regola di firma e la sua ragione nel mondo reale ---------- */
  function sigHtml(d, done) {
    const log = S.enc && S.enc.bossLog && S.enc.bossLog.length ? S.enc.bossLog : null;
    const did = !done || !log ? '' : ({
      eclissi: ` ${G.t("In questa missione ha spento le fasi: {0}.", [log.join(', ')])}`,
      gru: ` ${G.t("In questa missione ha richiuso {0} {1}.", [log.length, log.length === 1 ? G.t("carta") : G.t("carte")])}`,
      sussurri: ` ${G.t("In questa missione ha reso stanche: {0}.", [log.join(', ')])}`,
    })[S.enc.foe.k];
    return `<p class="rule bosssigline"><strong>${G.t("Firma · {0}.", [d.sig])}</strong> ${d.rule}${did || ''} <em>${G.t("Nella realtà:")}</em> ${d.real}</p>`;
  }
  function watch(node, find, done) {
    if (!node) return;
    new MutationObserver(() => {
      if (PLAYTEST || node.hidden || node.querySelector('.bosssigline')) return;
      let f = null; try { f = find(); } catch (e) { return; }
      const d = f && DEFS[f.k]; if (!d) return;
      const at = node.querySelector(done ? 'h2' : '.rule');
      if (!at) return;
      at.insertAdjacentHTML(done ? 'afterend' : 'afterend', sigHtml(d, done));
    }).observe(node, { childList: true, subtree: true });
  }
  watch(K.el && K.el.prep, () => (S.run && G.FOES[S.run.enc]) || null, false);
  watch(K.el && K.el.debrief, () => S.enc && S.enc.foe, true);

  /* ---------- ?autotest=boss&b=eclissi|gru|sussurri: salta alla missione del boss e si ferma sulla scheda ---------- */
  G.autoStops.boss = async t => {
    const b = ((location.search.match(/[?&]b=(\w+)/) || [])[1]) || 'eclissi', d = DEFS[b];
    if (!d) return t.log('BOSS ' + b + ' sconosciuto');
    if (G.cut && G.cut.closeTitle) G.cut.closeTitle();
    G.game.newRun({ camp: d.camp });
    S.run.enc = d.mission;
    if (!await t.waitMode('prep')) return;
    await t.sleep(200);
    const slots = [...document.querySelectorAll('#coll .slot')], go = t.byId('prepGo');
    slots.forEach(s => { if (go.disabled) s.click(); });
    go.click();
    if (!await t.waitMode('plan')) return;
    await t.sleep(400);
    const o = document.querySelector('.bossintro'), st = G.game.state();
    if (!o) return t.log('BOSS ' + d.n + G.t(" FALLITO: scheda assente"));
    t.log('BOSS scheda: ' + o.querySelector('h2').textContent + ' | ' + o.querySelector('.bosssig').textContent);
    if (b === 'gru') {   // la meccanica scatta dal secondo turno: si prova a mano
      const p = [5, 6].find(q => !st.enc.revealed[q]) ;
      K.flipUp(p); const t0 = st.enc.turn; st.enc.turn = 1; K.boss.turn(1); st.enc.turn = t0;
      t.log(`BOSS gru: fase ${p + 1} ${st.enc.revealed[p] ? G.t("ancora scoperta") : 'richiusa'}`);
      if (st.enc.revealed[p]) return t.log('BOSS ' + d.n + ' FALLITO');
    }
    const bad = ({
      eclissi: () => st.enc.dark == null || !document.querySelector('.eclipsed') ? G.t("nessuna fase spenta") : '',
      sussurri: () => !document.querySelector('#hand .fatigued') ? G.t("nessuna carta stanca") : '',
      gru: () => '',
    })[b]();
    if (bad) return t.log('BOSS ' + d.n + ' FALLITO: ' + bad);
    t.log('BOSS ' + d.n + ' OK');
  };
})(window.SLC);
