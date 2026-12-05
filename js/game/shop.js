/* Scudo, negozio tra una missione e l'altra. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio, $ = U.$;
  const { MAX_JOKERS, SHOP_INFO, deny, el, fadeTo, fx, hoverInfo, jokerInfo, mkBtn, newCard, renderStatus, save, say } = K;

  /* ---------- negozio ---------- */
  // I debiti tecnici non occupano posti joker: sono un rischio accettato, non un potenziamento.
  const jokerCount = () => S.run.jokers.filter(k => !G.J[k].debt).length;
  function rollShop() {
    const next = G.FOES[S.run.enc + 1], eds = ['foil', 'holo', 'cert'], F = fx();
    // QG (Condivisione informazioni) aggiunge carte e joker; la minaccia 6 alza i prezzi. Senza effetti: 2 carte + 1 edizione + 2 joker, come prima.
    const owned = new Set(S.run.coll.map(c => c.d.k)), cards = [];
    // Atto II: le carte e i joker con act: 2 si offrono solo in quella campagna (Atto I invariato).
    const inAct = x => !x.act || S.run.camp === 'act2';
    // Prima le carte nuove che servono alla prossima missione, poi altre carte nuove, infine un'edizione speciale.
    (next.wants || []).forEach(k => { if (!owned.has(k) && cards.length < 2) cards.push({ card: newCard(k), price: 3 + F.price, sold: false }); });
    U.shuffle(G.DEFS.filter(d => inAct(d) && !owned.has(d.k) && !cards.some(o => o.card.d.k === d.k)))
      .forEach(d => { if (cards.length < 2 + F.shopCards) cards.push({ card: newCard(d.k), price: 3 + F.price, sold: false }); });
    U.shuffle(G.DEFS.filter(d => inAct(d) && !cards.some(o => o.card.d.k === d.k)))
      .forEach(d => { if (cards.length < 3 + F.shopCards) cards.push({ card: newCard(d.k, eds[Math.random() * eds.length | 0]), price: 4 + F.price, sold: false }); });
    S.shopState = {
      cards,
      jokers: U.shuffle(G.JOKERS.filter(j => inAct(j) && !j.debt && !S.run.jokers.includes(j.k))).slice(0, 2 + F.shopJokers).map(j => ({ j, price: j.price + F.price, sold: false })),
    };
  }
  function offer(item, button, sold, note) {
    const d = document.createElement('div'); d.className = 'offer' + (sold ? ' sold' : '');
    const body = document.createElement('div'); body.className = 'offerbody';
    body.appendChild(item);
    if (note) { const n = document.createElement('p'); n.className = 'useful'; n.textContent = note; body.appendChild(n); }
    d.appendChild(body); d.appendChild(button);
    return d;
  }
  // Dato già pubblico nel briefing: le fasi senza informazioni restano nascoste anche qui.
  function nextProfile() {
    const nx = G.FOES[S.run.enc + 1]; if (!nx) return null;
    const f = G.prog.foeFor(nx, S.run.enc + 1, K.fx(), S.run.prog ? S.run.prog.seed : 0), set = new Set();
    f.pool.forEach((l, p) => { if (!f.hide.includes(p)) l.forEach(k => set.add(k)); });
    return { city: nx.city, set };
  }

  /* ---------- feedback d'acquisto: solo transform e opacity ---------- */
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let prev = null, pending = null, arrived = null;   // valori mostrati l'ultima volta, acquisto in volo, joker appena arrivato
  // La carta (o il joker) comprata vola verso il contatore o verso "I tuoi joker".
  function launch(src, make, dest) {
    pending = { dest, n: null };
    if (calm) return;
    const r = src.getBoundingClientRect(), n = make();
    n.classList.add('flyer');
    n.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    n.style.setProperty('--cw', r.width + 'px'); n.style.setProperty('--ch', r.height + 'px');
    document.body.appendChild(n); pending.n = n;
    if (G.holo) G.holo.sweep(n);   /* hook Scudo 3.0: holo, riflesso di acquisto */
  }
  const pop = (node, to) => { if (!calm && node.animate) node.animate([{ transform: `scale(${to || 1.35})` }, { transform: 'scale(1)' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1.3)' }); };
  // Il numero scorre un passo alla volta fino al nuovo valore.
  function tickNum(node, from, to) {
    node.textContent = from;
    if (calm || from === to) { node.textContent = to; return; }
    const dir = Math.sign(to - from); let v = from;
    const iv = setInterval(() => { v += dir; node.textContent = v; pop(node, dir < 0 ? 1.25 : 1.35); if (v === to) clearInterval(iv); }, Math.max(60, Math.min(140, 520 / Math.abs(to - from))));
  }
  function playFx() {
    const funds = $('shopFunds'), coll = $('shopColl'), p = pending; pending = null;
    if (!funds) return;
    if (prev && prev.funds !== S.run.funds) {
      tickNum(funds, prev.funds, S.run.funds);
      const d = S.run.funds - prev.funds;
      if (!calm && funds.animate) {
        const f = document.createElement('span'); f.className = 'shopfloat' + (d > 0 ? ' up' : ''); f.textContent = (d > 0 ? '+' : '\u2212') + Math.abs(d);
        funds.parentNode.appendChild(f);
        f.animate([{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-22px)', opacity: 0 }], { duration: 800, easing: 'ease-out' }).onfinish = () => f.remove();
      }
    }
    const dest = p && (p.dest === 'coll' ? coll : $('myJokers').parentNode.querySelector('h3'));
    if (p && p.n && dest) {
      const a = p.n.getBoundingClientRect(), b = dest.getBoundingClientRect();
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = Math.max(40, Math.min(innerHeight - 40, b.top + b.height / 2)) - (a.top + a.height / 2);
      if (p.dest === 'coll' && prev) coll.textContent = prev.coll;
      const an = p.n.animate([
        { transform: 'translate(0,0) scale(1)', opacity: 1 },
        { transform: `translate(${dx * .35}px, ${dy * .35 - 30}px) scale(.8)`, opacity: 1, offset: .4 },
        { transform: `translate(${dx}px, ${dy}px) scale(.18)`, opacity: .2 }], { duration: 560, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
      an.onfinish = () => { p.n.remove(); if (p.dest === 'coll') coll.textContent = S.run.coll.length; pop(dest, 1.3); A.blip(880, .05); };
    } else if (p && p.dest === 'coll') pop(coll, 1.3);
    prev = { funds: S.run.funds, coll: S.run.coll.length };
  }
  function spend(n) {
    if (S.run.funds < n) { deny(null, G.t("Fondi insufficienti.")); return false; }
    S.run.funds -= n; A.blip(620, .08);
    return true;
  }
  function picker(title, sub, fn) {
    const sheet = U.modal(`<p class="kicker">${G.t("Collezione · {0} carte", [S.run.coll.length])}</p><h2>${title}</h2><p>${sub}</p><div class="pick"></div>`,
      [{ label: G.t("Annulla"), fn: U.closeModal }], { dismiss: true });
    const grid = sheet.querySelector('.pick');
    S.run.coll.slice().sort((a, b) => a.d.n.localeCompare(b.d.n)).forEach(c => {
      const s = U.blueEl(c);
      s.addEventListener('click', () => { U.closeModal(); fn(c); renderShop(); });
      grid.appendChild(s);
    });
  }
  /* ---------- mappa di Calvera: solo da guardare ---------- */
  // Etichette: posizione in percentuale sulla tela 192x108 e lato rispetto al segnaposto.
  const MAPSIDE = ['l', 't', 'b', 'b', 'b', 'l'];
  const mapRes = () => S.run.stats.slice(0, S.run.enc + 1).concat(Array(Math.max(0, S.run.enc + 1 - S.run.stats.length)).fill({ win: true })).map(m => !!m.win);
  function mapHtml() {
    const res = mapRes(), next = S.run.enc + 1, lost = res.filter(w => !w).length;
    const cities = G.FOES.map((f, i) => {
      const [x, y] = G.CITY[i], st = i < res.length ? (res[i] ? 'done' : 'lost') : i === next ? 'next' : '';
      return `<span class="maplab ${MAPSIDE[i]} ${st}" style="left:${(x / 192 * 100).toFixed(2)}%;top:${(y / 108 * 100).toFixed(2)}%">${f.city}</span>`;
    }).join('');
    return `<div class="mapwrap"><canvas id="shopMap" width="192" height="108" role="img" aria-label="${G.t("Mappa di Calvera: {0} città difese, {1} perse. Prossima: {2}.", [res.length - lost, lost, G.FOES[next].city])}"></canvas>${cities}</div>
      <p class="maplegend"><span><i class="lg b"></i>${(G.lang === 'en' ? 'Defended' : G.t("Difesa"))}</span><span><i class="lg r"></i>${G.t("Persa")}</span><span><i class="lg a"></i>${G.t("Prossima")}</span></p>`;
  }
  function drawMap() {
    const cv = $('shopMap'); if (!cv) return;
    const c = cv.getContext('2d'); c.imageSmoothingEnabled = false;
    const args = { res: mapRes(), cur: S.run.enc + 1, k: Math.min(1, (S.run.enc + 1) / G.FOES.length) * .85, still: calm };
    const t0 = performance.now(); let last = -1;
    const frame = now => {
      if (!cv.isConnected) return;
      const t = (now - t0) / 1000, f = Math.floor(t * 12);
      if (f !== last) { last = f; G.scenes.calvera(c, t, args); }
      if (!calm) requestAnimationFrame(frame);
    };
    G.scenes.calvera(c, 0, args);
    if (!calm) requestAnimationFrame(frame);
  }
  function renderShop() {
    const next = G.FOES[S.run.enc + 1], early = S.run.enc === 0, prof = nextProfile();   // primo negozio: solo carte e joker
    renderStatus(); save('shop');
    const sec = (id, title, sub, cls) => `<section class="shopsec ${cls}"><h3>${title}${sub ? ` <small>${sub}</small>` : ''}</h3><div class="offers" id="${id}"></div></section>`;
    el.shop.innerHTML = `<div class="shopbar">
        <div class="shoptitle"><strong>${G.t("Negozio di Calvera")}</strong><small>${G.t("Dopo la missione {0} di {1}", [S.run.enc + 1, G.FOES.length])}</small></div>
        <div class="shopstats"><span class="shopstat">${G.t("Fondi")} <i class="shopcoin"></i><b id="shopFunds">${S.run.funds}</b></span>
          <span class="shopstat">${G.t("Collezione")} <b id="shopColl">${S.run.coll.length}</b></span></div></div>
      <div class="shophead">
        <div class="shopmap">${mapHtml()}</div>
        <p class="teaser"><strong>${G.t("Prossima missione: {0}.", [next.city])}</strong> ${next.hint}</p>
        <p class="info" id="shopInfo">${SHOP_INFO}</p></div>
      <div class="shopgrid">
        ${sec('offCards', G.t("Carte per la collezione"), '', 'cards')}
        ${sec('offJokers', G.t("Joker in vendita"), G.t("un potere che resta attivo per tutta la campagna"), 'jok')}
        ${sec('myJokers', G.t("I tuoi joker"), G.t("{0} su {1}", [jokerCount(), MAX_JOKERS]), 'jok')}
        ${early ? '' : sec('offDebts', G.t("Debiti tecnici"), G.t("fondi subito, un punto debole finché non lo estingui"), 'jok')}
        ${early ? '' : sec('services', G.t("Servizi"), '', 'serv wide')}
      </div>
      <div class="shopfoot" id="shopFoot"></div>`;
    drawMap();

    S.shopState.cards.forEach(o => {
      const s = U.blueEl(o.card, { stops: true });
      hoverInfo(s, () => U.describe(o.card));
      const useful = prof && o.card.d.x.some(k => prof.set.has(k)) ? G.t("Utile a {0}", [prof.city]) : '';
      $('offCards').appendChild(offer(s, mkBtn(o.sold ? G.t("Comprata") : `Compra · ${o.price}`, () => {
        if (!spend(o.price)) return;
        launch(s, () => U.blueEl(o.card), 'coll');
        S.run.coll.push(o.card); o.sold = true; renderShop();
      }, { cls: 'buy', off: o.sold || S.run.funds < o.price }), o.sold, useful));
    });

    const full = jokerCount() >= MAX_JOKERS;
    S.shopState.jokers.forEach(o => {
      const t = U.jokerEl(o.j, false);
      hoverInfo(t, () => jokerInfo(o.j));
      t.addEventListener('click', () => say(jokerInfo(o.j)));
      $('offJokers').appendChild(offer(t, mkBtn(o.sold ? G.t("Comprato") : `Compra · ${o.price}`, () => {
        if (jokerCount() >= MAX_JOKERS) return deny(null, G.t("Hai già {0} joker: vendine uno per fare spazio.", [MAX_JOKERS]));
        if (!spend(o.price)) return;
        launch(t, () => U.jokerEl(o.j, false), 'jok'); arrived = o.j.k;
        S.run.jokers.push(o.j.k); o.sold = true; renderShop();
      }, { cls: 'buy', off: o.sold || full || S.run.funds < o.price }), o.sold));
    });
    if (!S.shopState.jokers.length) $('offJokers').innerHTML = `<p class="nojoker">${G.t("Hai già tutti i joker disponibili.")}</p>`;

    if (!S.run.jokers.length) $('myJokers').innerHTML = `<p class="nojoker">${G.t("Ancora nessuno.")}</p>`;
    S.run.jokers.forEach(k => {
      const j = G.J[k], t = U.jokerEl(j, false);
      hoverInfo(t, () => jokerInfo(j));
      t.addEventListener('click', () => say(jokerInfo(j)));
      // Un debito non si rivende: si estingue pagando.
      const mine = offer(t, j.debt
        ? mkBtn(`Estingui · ${j.price}`, () => {
          if (!spend(j.price)) return;
          S.run.jokers = S.run.jokers.filter(x => x !== k); renderShop();
        }, { cls: 'buy', off: S.run.funds < j.price })
        : mkBtn('Vendi · +2', () => {
          S.run.jokers = S.run.jokers.filter(x => x !== k); S.run.funds += 2; A.blip(300, .08, 'triangle'); renderShop();
        }));
      if (k === arrived) mine.classList.add('arrive');
      $('myJokers').appendChild(mine);
    });
    arrived = null;

    const debts = early ? [] : G.JOKERS.filter(j => j.debt && !S.run.jokers.includes(j.k));
    if (!early && !debts.length) $('offDebts').innerHTML = `<p class="nojoker">${G.t("Hai già accettato tutti i debiti.")}</p>`;
    debts.forEach(j => {
      const t = U.jokerEl(j, false);
      const info = () => G.t("{0} Accettarlo ti dà {1} fondi subito; estinguerlo costa {2}.", [jokerInfo(j), j.gain, j.price]);
      hoverInfo(t, info);
      t.addEventListener('click', () => say(info()));
      $('offDebts').appendChild(offer(t, mkBtn(`Accetta · +${j.gain}`, () => {
        launch(t, () => U.jokerEl(j, false), 'jok'); arrived = j.k;
        S.run.jokers.push(j.k); S.run.funds += j.gain; A.blip(300, .1, 'sawtooth', .05); renderShop();
      }, { cls: 'buy' })));
    });

    const service = (name, text, label, fn, off) => {
      const d = document.createElement('div'); d.className = 'service';
      d.innerHTML = `<strong>${name}</strong><span>${text}</span>`;
      $('services').appendChild(offer(d, mkBtn(label, fn, { cls: 'buy', off })));
    };
    if (!early) {
    const upCost = 3 + fx().price, freeRoll = fx().freeRefresh && !S.shopState.refreshed, rollCost = freeRoll ? 0 : 1;
    service(G.t("Potenziamento"), G.t("Una carta a tua scelta vale +15 Copertura per il resto della campagna."), G.t("Scegli · {0}", [upCost]), () => {
      picker(G.t("Potenzia una carta"), G.t("La carta scelta vale +15 Copertura."), c => {
        if (!spend(upCost)) return;
        c.bonus += 15;
        if (G.holo) G.holo.reveal(c);   /* hook Scudo 3.0: holo, riflesso di potenziamento */
      });
    }, S.run.funds < upCost);
    service(G.t("Nuove offerte"), G.t("Cambia le carte e i joker in vendita.") + (freeRoll ? G.t(" Il primo rinnovo è gratis (Condivisione informazioni).") : ''), freeRoll ? 'Rinnova · gratis' : 'Rinnova · 1', () => {
      if (!spend(rollCost)) return;
      const n = (S.shopState.refreshed || 0) + 1;
      rollShop(); S.shopState.refreshed = n; renderShop();
    }, S.run.funds < rollCost);
    }

    $('shopFoot').appendChild(mkBtn(G.t("Prossima missione"), () => {
      if (S.mode !== 'shop') return;
      S.mode = 'leaving';
      fadeTo(el.shop, () => { S.run.enc++; K.enterMission(); });
    }, { cls: 'primary', id: 'shopNext' }));
    S.defaultInfo = SHOP_INFO;
    playFx();
  }
  // keep = true riusa le offerte già estratte (ripresa da salvataggio) invece di estrarne di nuove.
  function openShop(keep) {
    S.mode = 'shop';
    A.track('shop');
    el.arena.hidden = true; el.prep.hidden = true; el.shop.hidden = false;
    el.table.classList.add('offfield');
    el.eyebrow.textContent = G.t("Dopo la missione {0} di {1}", [S.run.enc + 1, G.FOES.length]);
    el.foeName.textContent = G.t("Negozio");
    el.reserves.textContent = ''; el.steps.innerHTML = ''; K.counters('shop');
    if (!keep || !S.shopState) rollShop();
    prev = null; pending = null; arrived = null;
    renderShop();
    U.retrigger(el.shop, 'enter');
    window.scrollTo(0, 0);
  }

  // Esportati agli altri file.
  Object.assign(K, { openShop });
})(window.SLC);
