/* Scudo, carte in gioco: mano, schieramento, pesca e scarto. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio;
  const { HAND, bossIs, cols, credits, deny, el, fire, fx, handInfo, has, hoverInfo, openSim, possText, saveAttack, say, scoutCost, slotCost, techInfo, techShots, ui } = K;

  /* ---------- carte in gioco ---------- */
  function makeBlue(card) {
    const s = U.blueEl(card);
    hoverInfo(s, () => handInfo(s));
    s.addEventListener('click', e => { e.stopPropagation(); onCard(s); });
    return s;
  }
  function makeRed(p) {
    const s = U.redEl(p);
    hoverInfo(s, () => S.enc.revealed[p]
      ? G.t("{0} {1} per vederla in azione.", [techInfo(S.enc.chain[p], S.mode === 'debrief'), U.tap])
      : S.mode === 'plan' ? G.t("Carta coperta. {0}. {1} per farla analizzare dal SOC: costa {2}.", [possText(p), U.tap, credits(scoutCost())]) : G.t("Carta coperta. {0}.", [possText(p)]));
    s.addEventListener('click', () => {
      if (S.enc.revealed[p] && (S.mode === 'plan' || S.mode === 'debrief')) return openSim(techShots(S.enc.chain[p]));
      scout(p, s);
    });
    return s;
  }
  // La faccia della carta si scrive nel DOM solo quando si gira: prima non c'è nulla da leggere.
  function flipUp(p) {
    S.enc.revealed[p] = true;
    const r = cols[p].red, t = S.enc.chain[p];
    U.paintRed(r, t);
    r.classList.remove('down');
    r.setAttribute('aria-label', G.t("Fase {0}: {1}, {2}", [p + 1, G.t(t.pl), t.n]));
    G.bus.emit('tech:seen', { k: t.k, p });   // hook Scudo 3.0
    if (fx().showFallbacks) K.paintPoss(p);
  }
  function scout(p, s) {
    if (S.mode !== 'plan' || S.enc.revealed[p]) return;
    if (S.enc.scoutCap != null && (S.enc.scoutsUsed || 0) >= S.enc.scoutCap) return deny(s, G.t("Analisi finite per questo round."));   // hook Scudo 3.0: Sfida a due
    const c = scoutCost();
    if (S.enc.credits < c) return deny(s, G.t("Crediti insufficienti per l'analisi del SOC."));
    S.enc.credits -= c;
    if (S.enc.freeScouts > 0) { S.enc.freeScouts--; if (has('soc247') && S.enc.turn === 0) fire('soc247'); }
    if (S.run.tele) S.run.tele.scouts++;
    S.enc.scoutsUsed = (S.enc.scoutsUsed || 0) + 1;   // hook Scudo 3.0: per obiettivi e Operazione del giorno
    flipUp(p); A.blip(700, .08); ui();
    G.bus.emit('scout', { p, k: S.enc.chain[p].k });   // hook Scudo 3.0
    G.fx.burst(s, { colors: ['#ffb000', '#e4ebec'], n: 10, speed: 170 });
    say(techInfo(S.enc.chain[p]));
    saveAttack();
  }
  function onCard(s) {
    if (S.mode !== 'plan') return;
    if (s._at !== null) return unplace(s);
    if (S.sel) S.sel.classList.remove('sel');
    S.sel = S.sel === s ? null : s;
    if (S.sel) S.sel.classList.add('sel');
    A.blip(S.sel ? 520 : 330, .05);
    ui();
    say(handInfo(s));
  }
  function slotState(p) {
    const n = S.enc.placed[p].length, b = cols[p].bslot;
    b.classList.toggle('one', n === 1); b.classList.toggle('two', n === 2);
    b.tabIndex = n === 2 ? -1 : 0;
  }
  function dropOn(p) {
    if (S.mode !== 'plan' || S.enc.result[p] !== null) return;
    if (S.enc.locked[p]) return deny(null, G.t("Shadow IT: questa fase non può ricevere difese."));
    if (K.boss && K.boss.blocked(p)) return deny(null, K.boss.blockMsg(p));   // hook Scudo 3.0: boss
    if (!S.sel) return say(G.t("Scegli prima una carta dalla mano."));
    if (S.enc.placed[p].length >= 2) return deny(S.sel, G.t("Ogni fase accetta al massimo due difese."));
    if (S.sel._off) return deny(S.sel, `${G.t("Minaccia interna:")} <strong>${S.sel._c.d.n}</strong> ${G.t("non è disponibile in questo turno.")}`);
    const d = S.sel._c.d;
    if (!S.sel._ph.includes(p)) return deny(S.sel, `<strong>${d.n}</strong> ${G.t("non agisce nella fase {0}. I quadratini blu sulla carta indicano le fasi in cui funziona.", [p + 1])}`);
    const cost = slotCost(S.sel) + (K.boss ? K.boss.extra(S.sel) : 0);   // hook Scudo 3.0: boss (Sussurri: difesa stanca)
    if (cost > S.enc.credits) return deny(S.sel, G.t("Crediti insufficienti per questa difesa."));
    const s = S.sel; S.sel = null;
    U.fly(s, () => U.reflow(el.hand, () => {
      s.classList.remove('sel');
      s.style.setProperty('--r', '0deg'); s.style.setProperty('--arc', '0px');
      cols[p].bslot.appendChild(s);
      U.fan(el.hand);
    }));
    s._at = p; s._paid = cost; S.enc.placed[p].push(s); S.enc.credits -= cost;
    G.bus.emit('def:placed', { k: d.k, p });   // hook Scudo 3.0
    slotState(p);
    A.blip(260, .1, 'triangle', .07);
    setTimeout(() => { U.retrigger(s, 'land'); G.fx.burst(s, { colors: ['#e4ebec', '#93aab8'], n: 8, speed: 150 }); }, 340);
    ui(); say(S.defaultInfo);
  }
  function unplace(s) {
    const p = s._at;
    if (S.enc.result[p] !== null) return;
    U.fly(s, () => U.reflow(el.hand, () => { el.hand.appendChild(s); U.fan(el.hand); }));
    S.enc.placed[p] = S.enc.placed[p].filter(x => x !== s);
    S.enc.credits += s._paid; s._at = null; s._paid = 0;
    G.bus.emit('def:unplaced', { p });   // hook Scudo 3.0
    slotState(p);
    A.blip(330, .06, 'triangle');
    ui(); say(S.defaultInfo);
  }
  // Pesca guidata: prima una carta che serve nelle fasi di questo turno, poi una per le fasi ancora aperte dopo;
  // solo se nel mazzo non ce n'è nessuna arriva una carta qualsiasi. Così la carta giusta non arriva a fase già persa.
  const phOf = c => c.d.x.map(k => G.T[k].p);
  function drawCard() {
    if (!S.enc.draw.length) { S.enc.draw = U.shuffle(S.enc.pile); S.enc.pile = []; }
    const d = S.enc.draw, T = G.TURNS[Math.max(0, S.enc.turn)] || G.TURNS[0];
    const open = p => S.enc.result[p] === null && !S.enc.locked[p];
    const now = T.ph.filter(open), later = [0, 1, 2, 3, 4, 5, 6].filter(p => p > T.ph[T.ph.length - 1] && open(p));
    for (const want of [now, later]) {
      for (let i = d.length - 1; i >= 0; i--) if (phOf(d[i]).some(p => want.includes(p))) return d.splice(i, 1)[0];
    }
    return d.pop();
  }
  // Inizio turno: le carte in mano che non servono più in nessuna fase aperta tornano nel mazzo, al loro posto se ne pescano di utili.
  function dropBricks() {
    const dead = [...el.hand.children].filter(s => s._ph.every(p => S.enc.result[p] !== null || S.enc.locked[p]));
    dead.forEach(s => { S.enc.pile.push(s._c); s.remove(); });
    if (S.sel && dead.includes(S.sel)) S.sel = null;
    return dead.length;
  }
  // QG, Formazione del personale livello 3: una carta in più nella prima mano.
  function handSize() { return HAND + (has('tabletop') ? 1 : 0) - (bossIs('friday') ? 1 : 0) + (S.enc.turn === 0 ? fx().handFirst : 0); }
  // Una carta pescata entra in mano con l'animazione di distribuzione; k ne scagliona l'ingresso.
  function dealt(c, k) {
    const s = makeBlue(c);
    s.classList.add('deal'); s.style.setProperty('--dl', (k * 70) + 'ms');
    s.addEventListener('animationend', () => s.classList.remove('deal'), { once: true });
    setTimeout(() => A.blip(480 + k * 40, .04, 'triangle', .04), k * 70);
    return s;
  }
  function drawUp(newTurn) {
    const dropped = newTurn && S.enc.turn > 0 ? dropBricks() : 0;
    if (dropped) S.enc.turnNote = `${S.enc.turnNote ? S.enc.turnNote + ' ' : ''}${G.t("{0} carte che non servivano più sono tornate nel mazzo: al loro posto ne hai pescate di utili.", [dropped])}`;
    U.reflow(el.hand, () => {
      let n = 0;
      while (el.hand.children.length < handSize()) {
        const c = drawCard();
        if (!c) break;
        el.hand.appendChild(dealt(c, n++));
      }
      U.fan(el.hand);
    });
  }
  // QG, Formazione del personale: nel turno 1, prima di schierare, la mano si può ripescare una volta (le carte tornano nel mazzo).
  function redrawHand() {
    if (S.mode !== 'plan' || !(S.enc.redraw > 0) || S.enc.turn !== 0 || S.enc.placed.some(a => a.length)) return;
    S.enc.redraw--; S.sel = null;
    [...el.hand.children].forEach(s => S.enc.pile.push(s._c));
    el.hand.textContent = '';
    S.enc.draw = U.shuffle(S.enc.draw.concat(S.enc.pile)); S.enc.pile = [];
    drawUp(); K.applyOff();
    A.blip(420, .08, 'triangle', .06);
    ui(); say(S.defaultInfo);
    saveAttack();
  }
  function discardSel() {
    if (S.mode !== 'plan' || !S.sel || S.enc.discards <= 0) return;
    const s = S.sel; S.sel = null; S.enc.discards--;
    S.enc.pile.push(s._c);
    s.style.pointerEvents = 'none';
    A.blip(300, .07, 'triangle');
    ui(); say(S.defaultInfo);
    // La carta scartata esce dal basso, poi la nuova viene distribuita e le altre si ricompongono.
    const swap = () => {
      U.reflow(el.hand, () => {
        s.remove();
        const c = drawCard();
        if (c) el.hand.appendChild(dealt(c, 0));
        U.fan(el.hand);
      });
      saveAttack();
    };
    if (U.calm || !s.animate) return swap();
    s.animate([{ opacity: 1 }, { translate: '0 70px', rotate: '-14deg', opacity: 0 }], { duration: 230, easing: 'ease-in', fill: 'forwards' })
      .finished.then(swap, swap);
  }

  // Esportati agli altri file.
  Object.assign(K, { discardSel, drawUp, dropOn, flipUp, makeBlue, makeRed, redrawHand, slotState });
})(window.SLC);
