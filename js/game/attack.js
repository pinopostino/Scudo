/* Scudo, attacco: turni, risoluzione delle fasi e debrief. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio;
  const { AUTO, DISCARDS, INCOME, acts, announce, bossIs, cols, el, fire, focusCol, foeNow, fx, has, multOf, possText, quake, renderJokers, renderReserves, renderStatus, renderSteps, saveAttack, say, setNum, stopsWhere, ui } = K;

  /* ---------- svolgimento di un attacco ---------- */
  function startEncounter() {
    const foe = foeNow(), notes = [], F = fx();
    S.enc = {
      foe, chain: foe.pool.map(list => G.T[list[Math.random() * list.length | 0]]),
      revealed: Array(7).fill(false), result: Array(7).fill(null),
      placed: Array.from({ length: 7 }, () => []), locked: Array(7).fill(false),
      reserves: foe.reserves, reservesMax: foe.reserves, turn: -1, credits: 0, chips: 0, mult: 1, blocked: 0, layers: 0, hits: 0,
      draw: U.shuffle(S.run.deck.slice()), pile: [], discards: DISCARDS + F.discards, redraw: F.redraw, freeScouts: 0, log: [], notes, turnNote: '', t0: Date.now(),
    };
    if (S.run.flags.backdoor) { S.enc.reserves++; S.enc.reservesMax++; }
    // QG, Threat intelligence livello 3: il ripiego di ogni fase si decide subito, così si può mostrare nelle fasi già note.
    if (F.showFallbacks) S.enc.alts = S.enc.chain.map((t, p) => { const l = foe.pool[p].filter(k => k !== t.k); return l.length ? l[Math.random() * l.length | 0] : null; });
    const intelN = S.run.flags.noIntel ? 0 : foe.intel;
    S.run.flags = {};
    if (has('shadow')) {
      // Mai la fase 7: un debito non deve rendere l'attacco impossibile da vincere.
      const p = Math.random() * 6 | 0;
      S.enc.locked[p] = true; setTimeout(() => fire('shadow'), 400);
      notes.push(G.t("Shadow IT: la fase {0} non può ricevere difese.", [p + 1]));
    }
    // Le fasi note si scelgono solo tra quelle incerte: una fase con un'unica tecnica possibile è già nota dal briefing.
    const unsure = [0, 1, 2, 3, 4, 5, 6].filter(p => foe.pool[p].length > 1 || foe.hide.includes(p));
    const intel = U.shuffle(unsure).slice(0, intelN);
    if (has('bounty') && !intel.includes(3)) {
      if (S.run.funds > 0) {
        S.run.funds--; intel.push(3); setTimeout(() => fire('bounty'), 500);
        notes.push(G.t("Bug bounty: la fase 4, Exploit, è già nota. Hai pagato 1 fondo."));
      } else notes.push(G.t("Bug bounty: senza fondi il programma è sospeso per questo attacco."));
    }

    // hook Scudo 3.0: chi ascolta può modificare S.enc prima del primo turno (modificatori di eventi, Operazione del giorno, boss).
    G.bus.emit('mission:start', { foe, enc: S.run.enc, camp: S.run.camp || 'act1', st: S.enc, run: S.run, intel, notes });
    showArena();
    intel.forEach((p, i) => {
      S.enc.revealed[p] = true;
      setTimeout(() => { K.flipUp(p); A.blip(600 + i * 90, .07); }, 350 + i * 240);
    });
    startTurn(0);
  }
  // Lo stesso tavolo ospita il gioco e la vista in sola lettura della Sfida online.
  function prepareArena(makeRed, isLocked) {
    el.table.classList.remove('offfield');
    el.shop.hidden = true; el.prep.hidden = true; el.arena.hidden = false;
    el.stamp.hidden = true; el.debrief.hidden = true; el.hand.hidden = false;
    el.hand.textContent = ''; el.info.textContent = '';
    U.retrigger(el.arena, 'enter');
    cols.forEach((c, p) => {
      c.el.className = 'col'; c.verdict.textContent = '';
      c.el.querySelectorAll('.need').forEach(n => n.remove()); c.need = null;
      c.rslot.replaceChildren(c.red = makeRed(p));
      c.poss.textContent = ''; c.possic.textContent = '';
      const locked = isLocked(p);
      c.bslot.querySelectorAll('.slot').forEach(x => x.remove());
      c.bslot.className = 'bslot' + (locked ? ' locked' : '');
      c.bslot.tabIndex = locked ? -1 : 0;
      c.plus.textContent = locked ? G.t("Shadow IT") : '+';
    });
    window.scrollTo(0, 0);
  }
  // Prepara il tavolo per un attacco nuovo o ripreso da un salvataggio.
  function showArena() {
    const foe = S.enc.foe;
    S.sel = null; S.defaultInfo = '';
    A.track('attack');
    prepareArena(K.makeRed, p => S.enc.locked[p]);
    el.eyebrow.textContent = G.t("Missione {0} di {1} · {2} · {3}", [S.run.enc + 1, G.FOES.length, foe.city, foe.tag]);
    el.foeName.textContent = foe.n;
    el.goal.textContent = foe.goal;
    el.base.textContent = S.enc.chips; el.mult.textContent = S.enc.mult; el.total.textContent = S.enc.chips * S.enc.mult;
    el.multBox.classList.toggle('hot', S.enc.mult >= 6); el.total.closest('.box').classList.remove('won', 'reached');
    cols.forEach((_, p) => K.paintPoss(p));
    renderStatus(); renderJokers(); renderReserves(); K.counters('attack');
  }
  // Riprende un attacco salvato esattamente dove era: stesso turno, stessa mano, stesse carte coperte.
  function resumeEncounter(a) {
    const foe = foeNow(), C = i => S.run.coll[i];
    const card = o => { const c = C(o.i); if (!c) throw new Error('carta mancante'); return c; };
    S.enc = {
      foe, chain: a.chain.map(k => G.T[k]), revealed: a.revealed.slice(), result: a.result.slice(), locked: a.locked.slice(),
      placed: Array.from({ length: 7 }, () => []), draw: a.draw.map(C).filter(Boolean), pile: a.pile.map(C).filter(Boolean),
      log: a.log.map(l => Object.assign({}, l, { techs: l.techs.map(k => G.T[k]) })),
      reserves: a.reserves, reservesMax: a.reservesMax, turn: a.turn, credits: a.credits, chips: a.chips, mult: a.mult,
      blocked: a.blocked, layers: a.layers || 0, hits: a.hits, discards: a.discards, freeScouts: a.freeScouts || 0, notes: a.notes || [], turnNote: a.turnNote || '', t0: Date.now(),
      redraw: a.redraw || 0, alts: Array.isArray(a.alts) ? a.alts : null,
    };
    showArena();
    cols.forEach((c, p) => {
      if (S.enc.revealed[p]) K.flipUp(p);
      a.placed[p].forEach(o => {
        const s = K.makeBlue(card(o));
        s._at = p; s._paid = o.paid; s._free = o.free;
        if (s._free) U.paintBlue(s);
        S.enc.placed[p].push(s); c.bslot.appendChild(s);
      });
      K.slotState(p);
      c.verdict.textContent = a.verdicts[p] || '';
      if (S.enc.result[p]) c.el.classList.add(S.enc.result[p] === 'ok' ? 'blocked' : 'passed');
      c.el.classList.toggle('now', S.enc.result[p] === null && G.TURNS[S.enc.turn].ph.includes(p));
    });
    a.hand.forEach(o => {
      const s = K.makeBlue(card(o));
      if (o.free) { s._free = true; U.paintBlue(s); }
      if (o.off) markOff(s);
      el.hand.appendChild(s);
    });
    U.fan(el.hand);
    if (K.boss) K.boss.restore(a);   // hook Scudo 3.0: boss (fase spenta, carta stanca)
    S.mode = 'plan';
    renderSteps(); ui(); say(S.defaultInfo);
    // Se la pagina è stata chiusa durante la risoluzione, le difese erano già schierate: si risolve subito.
    if (a.resolving) advance();
  }
  // Minaccia interna (livello 7): una difesa in mano non si può schierare nel turno 1.
  function markOff(s) {
    s._off = true; s.classList.add('unavail'); s.style.opacity = '.45'; s.setAttribute('aria-disabled', 'true');
  }
  function applyOff() {
    const hand = [...el.hand.children];
    if (!fx().offCard || S.enc.turn !== 0 || !hand.length) return;
    const s = hand[Math.random() * hand.length | 0];
    markOff(s);
    S.enc.turnNote = G.t("{0} Minaccia interna: {1} non è disponibile in questo turno.", [S.enc.turnNote, s._c.d.n]).trim();
  }
  function startTurn(t) {
    const F = fx();
    S.enc.turn = t; S.enc.turnNote = t === 0 ? S.enc.notes.join(' ') : '';
    // Crediti: 4 a turno, meno joker/boss/mazzo, più o meno per QG e minaccia nei primi due turni.
    S.enc.credits += Math.max(0, INCOME - (has('legacy') ? 1 : 0) - (bossIs('friday') ? 1 : 0) + F.creditAll + (t === 0 ? F.credit1 : 0) + (t === 1 ? F.credit2 : 0));
    // Una analisi gratuita a ogni turno (nessuna dal turno 2 con la minaccia 5); SOC 24/7 le rende tutte gratuite nel primo turno; la regola Silenzioso le toglie.
    // Il QG (Monitoraggio 24/7) ne aggiunge una nei primi `socHq` turni.
    S.enc.freeScouts = bossIs('silent') ? 0 : (has('soc247') && t === 0 ? 7 : (F.noFreeAfter1 && t > 0 ? 0 : 1)) + (t < F.socHq ? 1 : 0);
    if (has('legacy')) fire('legacy');
    // La gratuità dello Stagista vale un turno solo, anche per le carte già schierate su fasi future.
    [...el.hand.children, ...S.enc.placed.flat()].forEach(s => {
      if (s._free) { s._free = false; U.paintBlue(s); }
      if (s._off) { s._off = false; s.classList.remove('unavail'); s.style.opacity = ''; s.removeAttribute('aria-disabled'); }
    });
    K.drawUp(true);
    if (has('intern')) {
      const slots = U.shuffle([...el.hand.children]);
      if (slots.length >= 2) {
        const [free, lost] = slots;
        S.enc.pile.push(lost._c); lost.remove();
        free._free = true; U.paintBlue(free);
        U.fan(el.hand); fire('intern');
        S.enc.turnNote = G.t("{0} Stagista: {1} costa 0, {2} è stata scartata.", [S.enc.turnNote, free._c.d.n, lost._c.d.n]).trim();
      }
    }
    applyOff();
    if (K.boss) K.boss.turn(t);   // hook Scudo 3.0: boss (meccanica di firma, js/game/bosses.js)
    cols.forEach((c, p) => c.el.classList.toggle('now', G.TURNS[t].ph.includes(p)));
    S.mode = 'plan';
    renderSteps(); ui(); say(S.defaultInfo);
    saveAttack();
    G.bus.emit('turn', { t });   // hook Scudo 3.0: inizio turno (orologio della Sfida a due)
  }

  async function award(s, p) {
    const pts = U.ptsOf(s._c), before = S.enc.chips * S.enc.mult;
    S.enc.chips += pts;
    S.enc.mult += multOf(p) + (s._c.ed === 'holo' ? 1 : 0) + (has('zerotrust') && p >= 3 ? 1 : 0);
    U.retrigger(s, 'bump'); U.pop(s, '+' + pts);
    G.fx.burst(s, { colors: ['#ffb000', '#2468c4', '#e4ebec'], n: 16, up: true, speed: 300 });
    setNum(el.base, S.enc.chips, 240);
    A.blip(440 * 2 ** (S.enc.hits * 2 / 12), .1); S.enc.hits++;
    await U.sleep(200);
    setNum(el.mult, S.enc.mult, 200); el.multBox.classList.toggle('hot', S.enc.mult >= 6);
    A.blip(660 * 2 ** (S.enc.hits * 2 / 12), .08, 'square', .04);
    if (has('zerotrust') && p >= 3) fire('zerotrust');
    if (p < 3) quake();
    // Il totale non diventa «vinto» prima della fine: la vittoria si decide anche sulla fase 7.
    U.countTo(el.total, S.enc.chips * S.enc.mult, 260);
    // Soglia dell'obiettivo superata per la prima volta: un solo momento forte per missione.
    const tb = el.total.closest('.box');
    const goal = S.enc.foe.goal;
    if (before < goal && S.enc.chips * S.enc.mult >= goal &&!tb.classList.contains('reached')) {
      tb.classList.add('reached'); U.retrigger(tb, 'reach');
      A.blip(988, .12, 'triangle', .05);
    }
    await U.sleep(280);
  }
  // Tecnica di ripiego: un'altra del profilo per quella fase. Se il profilo ne prevede una sola, non c'è ripiego:
  // il giocatore può sempre prevedere il ripiego leggendo il profilo.
  function altOf(p, cur) {
    const planned = S.enc.alts && S.enc.alts[p];
    if (planned && planned !== cur.k) return G.T[planned];
    if (S.enc.altsStrict) return null;   // hook Scudo 3.0: Sfida a due, la riserva c'è solo dove l'attaccante l'ha messa
    const list = S.enc.foe.pool[p].filter(k => k !== cur.k).map(k => G.T[k]);
    return list.length ? list[Math.random() * list.length | 0] : null;
  }
  async function swapRed(p, alt) {
    const c = cols[p], old = c.red;
    // Scambio rapido: la carta si richiude di taglio, poi la nuova si gira.
    A.blip(170, .2, 'sawtooth', .05);
    if (!U.calm && old.animate) { const a = old.animate([{ scale: '1 1' }, { scale: '0 1.06' }], { duration: AUTO ? 40 : 160, easing: 'ease-in', fill: 'forwards' }); await a.finished; }
    else { old.classList.add('burn'); await U.sleep(380); }
    old.remove();
    S.enc.chain[p] = alt; S.enc.revealed[p] = false;
    c.red = K.makeRed(p); c.rslot.appendChild(c.red);
    await U.sleep(60);
    K.flipUp(p); A.blip(240, .08, 'triangle', .07);
    await U.sleep(AUTO ? 150 : 460);
  }
  function strike(p) {
    setTimeout(() => G.fx.burst(cols[p].bslot, { colors: ['#ee4f3a', '#a82c1c'], n: 10, speed: 190 }), 140);
  }
  // Impatto di una fase: la carta d'attacco scatta verso la difesa. Solo transform e opacity, circa 400 ms.
  // Con movimento ridotto resta un lampo di colore; in ?autotest i tempi si accorciano.
  const pxCrack = '<svg viewBox="0 0 16 24" shape-rendering="crispEdges" aria-hidden="true"><path d="M8 0h2v4H8zM6 4h2v4H6zM8 8h2v3H8zM10 11h2v4h-2zM8 15h2v3H8zM6 18h2v6H6z" fill="#ee4f3a"/><path d="M6 10h2v2H6zM4 14h2v2H4zM12 6h2v2h-2z" fill="#e4ebec"/></svg>';
  async function impact(p, kind, def) {
    const c = cols[p], atk = c.red, tgt = def || c.bslot, ms = t => Math.round(AUTO ? t / 4 : t);
    const flash = document.createElement('i');
    flash.className = 'hitfx ' + (kind === 'block' ? 'ok' : 'ko');
    if (kind !== 'block') flash.innerHTML = pxCrack;
    tgt.appendChild(flash);
    if (U.calm || !atk.animate) {
      flash.animate([{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }], { duration: 180 }).finished.then(() => flash.remove(), () => flash.remove());
      await U.sleep(120); return;
    }
    const ar = atk.getBoundingClientRect(), tr = tgt.getBoundingClientRect();
    const reach = tr.top - ar.bottom + ar.height * .4, ease = 'cubic-bezier(.5,0,.9,.6)';
    atk.style.zIndex = 8;
    const go = (to, d, e, extra) => atk.animate([{ translate: getComputedStyle(atk).translate === 'none' ? '0px 0px' : getComputedStyle(atk).translate }, Object.assign({ translate: `0 ${to}px` }, extra)], { duration: d, easing: e || 'ease-out', fill: 'forwards' });
    const step = async (to, d, e, extra) => { const a = go(to, d, e, extra); await a.finished; a.commitStyles(); a.cancel(); };
    atk.style.translate = '0 0';
    await step(reach * (kind === 'block' ? 1 : .55), ms(130), ease);
    // Il colpo: lampo sulla difesa (o crepa sullo slot), particelle, e una breve pausa.
    flash.animate(kind === 'block' ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: ms(kind === 'block' ? 220 : 380), easing: 'steps(4)' }).finished.then(() => flash.remove(), () => flash.remove());
    tgt.animate(kind === 'block'
      ? [{ translate: '0 0' }, { translate: '0 5px' }, { translate: '0 0' }]
      : [{ translate: '0 0' }, { translate: '-7px 0' }, { translate: '7px 0' }, { translate: '-4px 0' }, { translate: '0 0' }], { duration: ms(260), easing: 'steps(6)' });
    if (kind === 'block') G.fx.burst(tgt, { colors: ['#e4ebec', '#2468c4', '#ffb000'], n: 14, speed: 260, gravity: 300 });
    A.blip(kind === 'block' ? 520 : 140, .07, kind === 'block' ? 'square' : 'sawtooth', .05);
    await U.sleep(ms(kind === 'block' ? 100 : 70));
    if (kind !== 'block') await step(reach * .9, ms(120), 'ease-in', { opacity: .35 });
    await step(0, ms(130), 'ease-out', { opacity: 1 });
    atk.style.translate = ''; atk.style.zIndex = ''; atk.style.opacity = '';
  }
  // Scopre la prima carta ancora coperta tra le fasi dei turni successivi. Restituisce la fase scoperta, o -1.
  async function exposeNext(p, why) {
    const later = G.TURNS.slice(S.enc.turn + 1).flatMap(T => T.ph);
    const q = later.find(x => x > p && !S.enc.revealed[x]);
    if (q === undefined) return -1;
    K.flipUp(q); A.blip(760, .07);
    G.fx.burst(cols[q].red, { colors: ['#ffb000', '#e4ebec'], n: 10, speed: 170 });
    say(G.t("{0} La fase {1} è scoperta: {2}.", [why, q + 1, S.enc.chain[q].n]));
    await U.sleep(520);
    return q;
  }
  // Fase persa: sotto la colonna resta scritto quale difesa l'avrebbe fermata e dove si trova (mano, mazzo, collezione, negozio).
  function needFor(c, t) {
    c.need = stopsWhere(t);
    const n = document.createElement('p'); n.className = 'need';
    n.innerHTML = `<b>${G.t("Serviva:")}</b> ${c.need}`;
    c.el.appendChild(n);
  }
  async function resolvePhase(p) {
    const c = cols[p], cards = S.enc.placed[p], tech = S.enc.chain[p];
    // handK: le carte in mano quando la fase si risolve (per il «Prossima volta» del debrief: suggerisce solo carte che avevi davvero).
    const entry = { p, techs: [tech], ok: false, by: [], byK: [], wrong: [], same: '', placedK: cards.map(s => s._c.d.k), handK: [...el.hand.children].map(s => s._c.d.k), credits: S.enc.credits };
    const stops = (s, t) => s._c.d.x.includes(t.k);
    let why;
    c.el.classList.add('active');
    focusCol(c);
    if (!S.enc.revealed[p]) { K.flipUp(p); A.blip(200, .06, 'triangle', .07); await U.sleep(480); }
    else await U.sleep(220);

    const b1 = cards.find(s => stops(s, tech));
    const alt = b1 && S.enc.reserves > 0 ? altOf(p, tech) : null;
    if (alt) {
      // Il premio arriva solo a ripiego risolto: se il ripiego passa, la fase non vale nulla.
      S.enc.reserves--; renderReserves();
      U.retrigger(b1, 'bump');
      // La prima volta che succede, il gioco si ferma un momento a spiegare la regola.
      const first = !S.run.seen.fallback; S.run.seen.fallback = true;
      say(`<strong>${G.t("Ripiego.")}</strong> ${G.t("{0} è bloccata da {1}, ma l'attaccante spende una riserva e cambia tecnica: {2}.{3}", [tech.n, b1._c.d.n, alt.n, first ? G.t(" Per fermare anche il ripiego serve una seconda difesa, indipendente dalla prima, in questa stessa fase.") : ''])}`);
      if (first) await U.sleep(1800);
      await impact(p, 'block', b1);
      await swapRed(p, alt);
      entry.techs.push(alt);
      // Due difese diverse: una per la tecnica iniziale, l'altra per il ripiego. Due copie della stessa difesa non contano.
      const pair = cards.flatMap(x => cards.filter(y => y._c.d.k !== x._c.d.k && stops(x, tech) && stops(y, alt)).map(y => [x, y]))[0];
      if (pair) {
        await award(pair[0], p); await award(pair[1], p);
        entry.by.push(pair[0]._c.d.n, pair[1]._c.d.n); entry.byK.push(pair[0]._c.d.k, pair[1]._c.d.k); entry.ok = true;
        if (has('purple')) { S.enc.mult += 3; fire('purple'); setNum(el.mult, S.enc.mult); el.total.textContent = S.enc.chips * S.enc.mult; }
        c.verdict.textContent = G.t("Doppio blocco");
        why = `<strong>${G.t("Doppio blocco.")}</strong> ${G.t("{0} ferma {1}, {2} ferma il ripiego, {3}: due strati indipendenti.", [pair[0]._c.d.n, tech.n, pair[1]._c.d.n, alt.n])}`;
      } else {
        entry.by.push(b1._c.d.n); entry.byK.push(b1._c.d.k);
        const again = cards.find(s => stops(s, alt));
        if (again) entry.same = again._c.d.n;
        await impact(p, 'pass', again || cards[0]);
        c.verdict.textContent = G.t("Ripiego passato"); strike(p);
        A.blip(150, .16, 'sawtooth', .05);
        why = again
          ? `<strong>${G.t("Ripiego passato.")}</strong> ${G.t("{0} fermerebbe anche {1}, ma un solo controllo è un unico punto di rottura: contro il ripiego serviva una seconda difesa, indipendente.", [again._c.d.n, alt.n])}`
          : `<strong>${G.t("Ripiego passato.")}</strong> ${G.t("{0} ha fermato {1}, ma in questa fase nessuna difesa ferma {2}.", [b1._c.d.n, tech.n, alt.n])}`;
        needFor(c, alt);
      }
    } else if (b1) {
      await impact(p, 'block', b1);
      await award(b1, p);
      entry.by.push(b1._c.d.n); entry.byK.push(b1._c.d.k); entry.ok = true;
      c.verdict.textContent = G.t("Bloccata");
      why = `<strong>${G.t("Bloccata.")}</strong> ${G.t("{0} ferma {1}. {2}{3}", [b1._c.d.n, tech.n, b1._c.d.d, S.enc.reserves > 0 ? G.t(" L'attaccante non ha altre tecniche note in questa fase: niente ripiego.") : ''])}`;
    } else if (cards.length) {
      await impact(p, 'pass', cards[0]);
      c.verdict.textContent = G.t("Aggirata"); strike(p);
      entry.wrong = cards.map(s => s._c.d.n);
      A.blip(180, .14, 'sawtooth', .04);
      why = `<strong>${G.t("Aggirata.")}</strong> ${G.t("{0}: qui l'attaccante ha usato {1}.", [cards.map(s => G.t("{0} agisce su {1}", [s._c.d.n, acts(s._c.d)])).join('; '), tech.n])}`;
      needFor(c, tech);
    } else {
      await impact(p, 'pass');
      c.verdict.textContent = G.t("Superata"); strike(p);
      A.blip(120, .16, 'sawtooth', .05);
      why = `<strong>${G.t("Superata.")}</strong> ${G.t("Nessuna difesa in questa fase: {0} passa indisturbata.", [G.t(tech.pl)])}`;
      needFor(c, tech);
    }

    c.el.classList.add(entry.ok ? 'blocked' : 'passed');
    if (c.need) why += ` <strong>${G.t("Serviva:")}</strong> ${c.need}.`;
    say(why);
    announce(G.t("Fase {0}, {1}: {2}.", [p + 1, G.PHASES[p], c.verdict.textContent]));
    if (entry.ok) { S.enc.blocked++; if (cards.length >= 2) S.enc.layers++; }
    S.enc.result[p] = entry.ok ? 'ok' : 'ko';
    S.enc.log.push(entry);
    G.bus.emit('phase', { p, ok: entry.ok, techs: entry.techs.map(t => t.k), byK: entry.byK.slice(), placedK: entry.placedK, fallback: entry.techs.length > 1, fallbackStopped: entry.techs.length > 1 && entry.ok, total: S.enc.chips * S.enc.mult, goal: S.enc.foe.goal });   // hook Scudo 3.0
    // Un fallimento resta sullo schermo un po' più a lungo: è lì che c'è da capire.
    await U.sleep(entry.ok ? 800 : 1300);
    c.el.classList.remove('active', 'now');
    // La catena: un anello spezzato costringe l'attaccante a scoprirsi più avanti.
    if (entry.ok) await exposeNext(p, `<strong>${G.t("Catena spezzata in fase {0}.", [p + 1])}</strong> ${G.t("L'attaccante deve ripartire allo scoperto.")}`);
    else if (has('honey') && await exposeNext(p, `<strong>${G.t("Honeypot.")}</strong> ${G.t("L'attaccante passa, ma si tradisce.")}`) >= 0) fire('honey');
  }
  // Conferma prima di avanzare a mani vuote: nessuna difesa nelle fasi che si risolvono e crediti per schierarne una (una volta per missione).
  function emptyTurnWarning() {
    if (AUTO || S.enc.warned) return false;
    const ph = G.TURNS[S.enc.turn].ph;
    if (ph.some(p => S.enc.placed[p].length)) return false;
    const can = [...el.hand.children].some(s => !s._off && K.slotCost(s) <= S.enc.credits && ph.some(p => s._ph.includes(p) && !S.enc.locked[p] && S.enc.result[p] === null));
    return can;
  }
  async function advance(ev) {
    if (S.mode !== 'plan') return;
    if (ev && ev.type === 'click' && emptyTurnWarning()) {
      S.enc.warned = true;
      const ph = G.TURNS[S.enc.turn].ph;
      U.modal(`<p class="kicker">${G.t("Attenzione")}</p><h2>${G.t("Nessuna difesa nelle fasi {0}-{1}", [ph[0] + 1, ph[ph.length - 1] + 1])}</h2><p>${G.t("Se avanzi ora, l'attaccante supera queste fasi. Hai ancora {0} crediti per schierare una carta.", [S.enc.credits])}</p>`,
        [{ label: G.t("Annulla"), primary: true, fn: U.closeModal }, { label: G.t("Avanza lo stesso"), fn: () => { U.closeModal(); advance(); } }], { dismiss: true });
      return;
    }
    S.mode = 'resolve';
    G.bus.emit('turn:committed', { t: S.enc.turn });   // hook Scudo 3.0
    if (S.sel) { S.sel.classList.remove('sel'); S.sel = null; }
    saveAttack(true);
    ui(); A.tempo(true);
    for (const p of G.TURNS[S.enc.turn].ph) { await resolvePhase(p); if (S.enc.stop) break; }   // hook Scudo 3.0: S.enc.stop chiude l'attacco (Sfida a due)
    A.tempo(false);
    if (S.enc.turn < G.TURNS.length - 1 && !S.enc.stop) startTurn(S.enc.turn + 1);
    else await K.endEncounter();
  }

  function logLine(l) {
    const t0 = l.techs[0], t1 = l.techs[1], miss = t1 || t0;
    let txt;
    if (l.ok && !t1) txt = G.t("Bloccata da {0}.", [l.by[0]]);
    else if (l.ok) txt = G.t("Bloccata da {0}. L'attaccante ha ripiegato su {1}, fermata da {2}.", [l.by[0], t1.n, l.by[1]]);
    else if (t1) txt = G.t("Bloccata da {0}, ma il ripiego su {1} è passato: {2}serviva una seconda difesa indipendente. In questo gioco lo fermano: {3}.", [l.by[0], t1.n, l.same ? `${G.t("{0} lo fermerebbe, ma un solo controllo è un unico punto di rottura, quindi", [l.same])} ` : '', stopsWhere(t1)]);
    else if (l.wrong.length) txt = G.t("{0} non {1} questa tecnica. In questo gioco la fermano: {2}.", [l.wrong.join(G.t(" e ")), l.wrong.length > 1 ? G.t("fermano") : G.t("ferma"), stopsWhere(t0)]);
    else txt = G.t("Nessuna difesa schierata. In questo gioco la fermano: {0}.", [stopsWhere(t0)]);
    // Dettagli a richiesta: come riconoscere la tecnica e i limiti delle difese usate.
    const lims = (l.byK || []).filter(k => G.D[k]).map(k => `<li><strong>${G.t("Limite di {0}:", [G.D[k].n])}</strong> ${G.D[k].lim}</li>`).join('');
    const more = `<details class="more"><summary>${G.t("Come riconoscerla{0}", [lims ? G.t(" e limiti delle difese") : ''])}</summary><ul><li><strong>${miss.n}:</strong> ${miss.ind}</li><li>${G.t("Codice nel catalogo MITRE ATT&amp;CK: {0}", [l.techs.map(t => `${t.n} ${t.id}`).join(' · ')])}</li>${lims}</ul></details>`;
    return `<li class="${l.ok ? 'ok' : ''}"><b>${l.p + 1}</b><span><strong>${G.t(t0.pl)}</strong> <small>${t0.n}</small><br>${txt}${l.ok ? '' : ` <button type="button" class="btn small see" data-k="${miss.k}">${G.t("Guarda l'attacco")}</button>`}${more}</span></li>`;
  }

  // Esportati agli altri file.
  Object.assign(K, { advance, applyOff, logLine, prepareArena, resumeEncounter, startEncounter });
})(window.SLC);
