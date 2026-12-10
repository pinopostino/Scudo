/* Scudo, carta in grande: doppio clic (o doppio tocco) su una carta e la carta si stacca dal tavolo, vola al centro
   dello schermo e accanto compare la spiegazione di cosa fa in partita. Funziona su ogni carta: mano, colonne, briefing,
   negozio, carte rosse scoperte e coperte. Da tastiera: tasto "i" sulla carta che ha il focus.
   Si chiude con Chiudi, Esc o un tocco fuori: la carta torna al suo posto con la stessa animazione al contrario.
   Animazione: tecnica FLIP (si misura dove sta la carta, la si disegna grande al centro e la si fa partire dalla
   posizione e dalla scala di quella piccola), solo transform e opacity; con "riduci movimento" solo dissolvenza. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, $ = U.$;
  const DBL = 340;                         // ms entro cui il secondo clic conta come doppio clic
  const EASE_IN = 'cubic-bezier(.16, 1, .3, 1)', EASE_OUT = 'cubic-bezier(.5, 0, .75, .2)';
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  /* ---------- riconoscere il doppio clic senza rompere il clic singolo ---------- */
  // Il clic singolo resta immediato (selezionare una carta in mano non deve aspettare). Fanno eccezione le carte in cui il primo
  // clic cambierebbe il tavolo: una difesa già schierata (il clic la riporta in mano) e una carta rossa (il clic apre la
  // simulazione o paga l'analisi del SOC). Su quelle il clic singolo parte dopo DBL ms, se non arriva il secondo.
  // Nel briefing il primo clic mette o toglie la carta dal mazzo: col doppio clic lo si annulla, così il mazzo non cambia.
  let last = null, lastT = 0, pending = null;
  const deferred = s => s.classList.contains('red') || !!s.closest('.bslot');
  document.addEventListener('click', e => {
    if (!e.isTrusted) return;                                     // i clic del gioco e di ?autotest passano sempre
    const s = e.target.closest && e.target.closest('.slot');
    if (!s || s.closest('.cz') || e.target.closest('.ibtn') || e.detail === 0) { last = null; return; }   // detail 0: Invio o Spazio da tastiera
    const now = performance.now();
    if (last === s && now - lastT < DBL) {
      last = null; e.stopPropagation(); e.preventDefault();
      if (pending) { clearTimeout(pending); pending = null; }
      else if (s.closest('#coll')) s.click();                       // briefing: annulla il primo clic
      openZoom(s);
      return;
    }
    last = s; lastT = now;
    if (deferred(s)) {
      e.stopPropagation(); e.preventDefault();
      if (pending) clearTimeout(pending);
      pending = setTimeout(() => { pending = null; if (s.isConnected) s.click(); }, DBL);
    }
  }, true);
  document.addEventListener('keydown', e => {
    if ((e.key === 'i' || e.key === 'I') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const s = document.activeElement && document.activeElement.closest && document.activeElement.closest('.slot');
      if (s && !s.closest('.cz')) { e.preventDefault(); openZoom(s); }
    }
  });

  /* ---------- contenuto: cosa fa la carta in partita ---------- */
  const shown = k => G.TECH.flat().some(t => t.k === k);
  const phaseName = p => G.t(G.PHASES[p]);
  function blueInfo(c, free) {
    const ks = c.d.x.filter(shown), cost = free ? 0 : U.costOf(c), pts = U.ptsOf(c);
    const ph = [...new Set(ks.map(k => G.T[k].p))].sort((a, b) => a - b);
    const mm = [...new Set(ks.map(k => (G.T[k].p < 3 ? 2 : 1) + (c.ed === 'holo' ? 1 : 0)))].sort().map(m => '+' + m).join('/');
    const ed = c.ed ? `<p class="czed"><b>${G.t("Edizione {0}", [G.EDITIONS[c.ed].n])}</b> ${G.EDITIONS[c.ed].e}</p>` : '';
    return `<p class="kicker">${G.t("Carta difesa")}</p>
      <h2>${c.d.n}</h2>
      <ul class="czstats">
        <li><b>${cost}</b><span>${cost === 1 ? G.t("credito per giocarla") : G.t("crediti per giocarla")}</span></li>
        <li><b>+${pts}</b><span>${G.t("Copertura per ogni blocco")}</span></li>
        <li><b>${mm}</b><span>${G.t("Molt per ogni blocco")}</span></li>
      </ul>
      <h3>${G.t("Cosa fa in partita")}</h3>
      <p>${ph.length > 1 ? G.t("Mettila in una di queste fasi: {0}", [ph.map(p => p + 1).join(', ')]) : G.t("Mettila nella fase {0}", [ph[0] + 1])} ${G.t("(i quadratini blu sulla carta). Se l'attaccante usa una di queste tecniche, la difesa la blocca:")}</p>
      <ul class="czstops">${ks.map(k => `<li>${U.tile(G.T[k].i, G.t(G.T[k].pl))}<span><b>${G.t(G.T[k].pl)}</b><small>${G.T[k].n} · ${G.t("fase {0}", [G.T[k].p + 1])}, ${phaseName(G.T[k].p)}</small></span></li>`).join('')}</ul>
      <p class="czhow">${G.t("Le tessere rosse sotto il disegno sono le stesse delle carte attacco: se la tessera è uguale, questa difesa ferma quell'attacco.")}</p>
      ${ed}
      <h3>${G.t("Nella realtà")}</h3>
      <p>${c.d.d}</p>
      <p class="czlim"><b>${G.t("Limite:")}</b> ${c.d.lim}</p>`;
  }
  function redInfo(t) {
    const stops = G.countersOf(t.k).map(d => d.n);
    return `<p class="kicker">${G.t("Carta attacco · fase {0}, {1}", [t.p + 1, phaseName(t.p)])}</p>
      <h2>${G.t(t.pl)}</h2>
      <p class="czid">${t.n} · ${G.t("catalogo MITRE ATT&amp;CK: {0}", [t.id])}</p>
      <h3>${G.t("Cosa fa l'attaccante")}</h3>
      <p>${t.d}</p>
      <h3>${G.t("Come la fermi in partita")}</h3>
      <p>${G.t("Metti nella fase {0} una difesa con questa tessera:", [t.p + 1])} ${U.tile(t.i, G.t(t.pl))}</p>
      <p>${stops.length ? G.t("In questo gioco la fermano: {0}.", [stops.join(', ')]) : ''}</p>
      <h3>${G.t("Come riconoscerla")}</h3>
      <p>${t.ind}</p>`;
  }
  function coveredInfo(p) {
    const foe = S.enc && S.enc.foe, hidden = !foe || foe.hide.includes(p), pool = hidden ? [] : foe.pool[p];
    return `<p class="kicker">${G.t("Carta coperta · fase {0}, {1}", [p + 1, phaseName(p)])}</p>
      <h2>${G.t("Carta coperta")}</h2>
      <p>${G.t("Qui l'attaccante ha già scelto la sua tecnica, ma non la vedi ancora. Si gira quando arriva il turno della fase, oppure prima se la fai analizzare dal SOC ({0} sulla carta, costa crediti).", [U.tap.toLowerCase()])}</p>
      <h3>${G.t("Tecniche possibili")}</h3>
      ${hidden ? `<p>${G.t("Nessuna informazione: il profilo dell'avversario non dice nulla su questa fase.")}</p>`
        : `<ul class="czstops">${pool.map(k => `<li>${U.tile(G.T[k].i, G.t(G.T[k].pl))}<span><b>${G.t(G.T[k].pl)}</b><small>${G.T[k].n}</small></span></li>`).join('')}</ul>
           <p class="czhow">${G.t("Porta una difesa con una di queste tessere: è quella che serve qui.")}</p>`}`;
  }

  /* ---------- apertura e chiusura animate ---------- */
  let cur = null;
  function build(src) {
    let big, info, sim = null;
    if (src.classList.contains('red')) {
      big = U.redEl(src._p != null ? src._p : 0);
      if (src.classList.contains('down') || !src._t) info = coveredInfo(src._p != null ? src._p : 0);
      else { U.paintRed(big, src._t); big.classList.remove('down'); info = redInfo(src._t); const sh = K.techShots && K.techShots(src._t); if (sh) sim = { label: G.t("Guarda l'attacco"), shots: sh }; }
    } else if (src._c) {
      big = U.blueEl(src._c); if (src._free) { big._free = true; U.paintBlue(big); }
      info = blueInfo(src._c, src._free);
      const sh = K.defShots && K.defShots(src._c.d); if (sh) sim = { label: G.t("Guarda come funziona"), shots: sh };
    } else return null;
    big.tabIndex = -1; big.setAttribute('aria-hidden', 'true'); big.classList.remove('sel');
    return { big, info, sim };
  }
  function openZoom(src) {
    if (cur || !src || !src.isConnected) return;
    const b = build(src); if (!b) return;
    const back = document.activeElement;
    const root = h('div', 'cz'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', G.t("Carta in grande"));
    const bg = h('div', 'czbg'), wrap = h('div', 'czwrap'), stage = h('div', 'czstage'), panel = h('div', 'czinfo', b.info), bar = h('div', 'czbtns');
    stage.appendChild(b.big);
    if (b.sim) { const sb = h('button', 'btn', b.sim.label); sb.type = 'button'; sb.addEventListener('click', () => { close(true); K.openSim(b.sim.shots); }); bar.appendChild(sb); }
    const cb = h('button', 'btn primary', G.t("Chiudi")); cb.type = 'button'; cb.addEventListener('click', () => close()); bar.appendChild(cb);
    panel.appendChild(bar);
    wrap.append(stage, panel); root.append(bg, wrap); document.body.appendChild(root);
    document.body.classList.add('czopen');
    bg.addEventListener('click', () => close());
    wrap.addEventListener('click', e => { if (e.target === wrap) close(); });

    cur = { root, src, back, stage, panel, bg };
    // FLIP: la carta grande parte esattamente sopra quella piccola e vola al centro.
    const a = src.getBoundingClientRect(), z = stage.getBoundingClientRect();
    src.classList.add('czsrc');
    if (U.calm || !a.width) {
      root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
    } else {
      const k = a.width / z.width, dx = a.left - z.left, dy = a.top - z.top;
      stage.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${k}) rotateY(0deg)`, offset: 0 },
        { transform: `translate(${dx * .25}px, ${dy * .25 - 18}px) scale(${.55 + k * .45}) rotateY(-14deg)`, offset: .45 },
        { transform: 'none', offset: 1 },
      ], { duration: 620, easing: EASE_IN });
      bg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
      [...panel.children].forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
        { duration: 380, delay: 200 + i * 45, easing: EASE_IN, fill: 'backwards' }));
    }
    if (G.audio && G.audio.blip) G.audio.blip(660, .06, 'triangle', .04);
    cb.focus({ preventScroll: true });
  }
  function close(now) {
    if (!cur) return;
    const { root, src, back, stage, panel, bg } = cur; cur = null;
    const done = () => { root.remove(); src.classList.remove('czsrc'); document.body.classList.remove('czopen'); if (!now && back && back.isConnected && back.focus) back.focus({ preventScroll: true }); };
    if (now || U.calm) { done(); return; }
    const a = src.isConnected ? src.getBoundingClientRect() : null, z = stage.getBoundingClientRect();
    panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
    bg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 340, delay: 80, fill: 'forwards' });
    const to = a && a.width ? `translate(${a.left - z.left}px, ${a.top - z.top}px) scale(${a.width / z.width})` : 'translateY(30px) scale(.6)';
    const an = stage.animate([{ transform: 'none', opacity: 1 }, { transform: to, opacity: a && a.width ? 1 : 0 }], { duration: 380, easing: 'cubic-bezier(.4, 0, .2, 1)', fill: 'forwards' });
    an.onfinish = done;
    setTimeout(() => { if (root.isConnected) done(); }, 700);   // se l'animazione non parte (scheda in secondo piano)
  }
  // Esc chiude la carta prima che il Menu di pausa (js/game/menu.js, ascolta su document) lo veda.
  window.addEventListener('keydown', e => {
    if (!cur) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key === 'Tab') {
      const f = [...cur.root.querySelectorAll('button:not([tabindex="-1"])')];
      const i = f.indexOf(document.activeElement);
      e.preventDefault(); e.stopPropagation();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  }, true);

  /* ---------- suggerimento, una volta sola ---------- */
  const HINT = 'scudo-zoomhint-v1';
  G.bus.on('mission:start', () => {
    let seen = false; try { seen = localStorage.getItem(HINT) === '1'; } catch (e) { /* ignora */ }
    if (seen || K.AUTO || document.body.dataset.eclplay) return;   // hook Scudo 3.0: in Operazione Eclissi le carte le gioca Scudo
    let n = 0;
    const iv = setInterval(() => {
      if (S.mode !== 'plan' || !$('modal').hidden || !$('cut').hidden) { if (++n > 80) clearInterval(iv); return; }
      clearInterval(iv);
      try { localStorage.setItem(HINT, '1'); } catch (e) { /* ignora */ }
      const t = h('div', 'czhint', G.t("Non ricordi cosa fa una carta? {0} due volte sulla carta per vederla in grande.", [U.touch ? G.t("Tocca") : G.t("Clicca")]));
      t.setAttribute('role', 'status'); document.body.appendChild(t);
      const off = () => { t.classList.add('out'); setTimeout(() => t.remove(), 400); };
      setTimeout(off, 7000); t.addEventListener('click', off);
    }, 250);
  });

  G.cardzoom = { open: openZoom, close: () => close(), isOpen: () => !!cur };

  // ?autotest=zoom: apre in grande una carta della mano, una difesa schierata e una carta rossa, poi chiude.
  G.autoStops.zoom = async t => {
    if (!await G.layout.toPlan(t)) return;
    await t.sleep(400);
    const tries = [['mano', document.querySelector('#hand .slot')], ['rossa', document.querySelector('.rslot .slot')]];
    for (const [name, s] of tries) {
      if (!s) { t.log('ZOOM ' + name + ': nessuna carta'); continue; }
      openZoom(s); await t.sleep(700);
      const r = document.querySelector('.cz .czstage .slot'), ok = !!(r && r.getBoundingClientRect().width > s.getBoundingClientRect().width);
      t.log(`ZOOM ${name}: ${ok ? 'OK' : 'NO'} ${document.querySelector('.cz h2') ? document.querySelector('.cz h2').textContent : ''}`);
      close(); await t.sleep(600);
      t.log(`ZOOM ${name} chiusa: ${document.querySelector('.cz') ? 'NO' : 'OK'}`);
    }
  };
})(window.SLC);
