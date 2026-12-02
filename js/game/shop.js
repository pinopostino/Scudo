/* Scudo, negozio tra una missione e l'altra. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, A = G.audio, $ = U.$;
  const { MAX_JOKERS, SHOP_INFO, deny, el, fadeTo, hoverInfo, jokerInfo, mkBtn, newCard, renderStatus, save, say } = K;

  /* ---------- negozio ---------- */
  // I debiti tecnici non occupano posti joker: sono un rischio accettato, non un potenziamento.
  const jokerCount = () => S.run.jokers.filter(k => !G.J[k].debt).length;
  function rollShop() {
    const next = G.FOES[S.run.enc + 1], eds = ['foil', 'holo', 'cert'];
    const owned = new Set(S.run.coll.map(c => c.d.k)), cards = [];
    // Prima le carte nuove che servono alla prossima missione, poi altre carte nuove, infine un'edizione speciale.
    (next.wants || []).forEach(k => { if (!owned.has(k) && cards.length < 2) cards.push({ card: newCard(k), price: 3, sold: false }); });
    U.shuffle(G.DEFS.filter(d => !owned.has(d.k) && !cards.some(o => o.card.d.k === d.k)))
      .forEach(d => { if (cards.length < 2) cards.push({ card: newCard(d.k), price: 3, sold: false }); });
    U.shuffle(G.DEFS.filter(d => !cards.some(o => o.card.d.k === d.k)))
      .forEach(d => { if (cards.length < 3) cards.push({ card: newCard(d.k, eds[Math.random() * eds.length | 0]), price: 4, sold: false }); });
    S.shopState = {
      cards,
      jokers: U.shuffle(G.JOKERS.filter(j => !j.debt && !S.run.jokers.includes(j.k))).slice(0, 2).map(j => ({ j, price: j.price, sold: false })),
    };
  }
  function offer(item, button) {
    const d = document.createElement('div'); d.className = 'offer';
    d.appendChild(item); d.appendChild(button);
    return d;
  }
  function spend(n) {
    if (S.run.funds < n) { deny(null, 'Fondi insufficienti.'); return false; }
    S.run.funds -= n; A.blip(620, .08);
    return true;
  }
  function picker(title, sub, fn) {
    const sheet = U.modal(`<p class="kicker">Collezione · ${S.run.coll.length} carte</p><h2>${title}</h2><p>${sub}</p><div class="pick"></div>`,
      [{ label: 'Annulla', fn: U.closeModal }], { dismiss: true });
    const grid = sheet.querySelector('.pick');
    S.run.coll.slice().sort((a, b) => a.d.n.localeCompare(b.d.n)).forEach(c => {
      const s = U.blueEl(c);
      s.addEventListener('click', () => { U.closeModal(); fn(c); renderShop(); });
      grid.appendChild(s);
    });
  }
  function renderShop() {
    const next = G.FOES[S.run.enc + 1];
    renderStatus(); save('shop');
    el.shop.innerHTML = `<div class="shophead">
        <p class="teaser"><strong>Prossima missione: ${next.city}.</strong> ${next.hint}</p>
        <p class="info" id="shopInfo">${SHOP_INFO}</p></div>
      <div class="shoprow"><h3>Carte per la collezione</h3><div class="offers" id="offCards"></div></div>
      <div class="shoprow"><h3>Joker in vendita</h3><div class="offers" id="offJokers"></div></div>
      <div class="shoprow"><h3>I tuoi joker <small>${jokerCount()} su ${MAX_JOKERS}</small></h3><div class="offers" id="myJokers"></div></div>
      <div class="shoprow"><h3>Debiti tecnici <small>fondi subito, un punto debole finché non lo estingui</small></h3><div class="offers" id="offDebts"></div></div>
      <div class="shoprow"><h3>Servizi</h3><div class="offers" id="services"></div></div>
      <div class="shopfoot" id="shopFoot"></div>`;

    S.shopState.cards.forEach(o => {
      const s = U.blueEl(o.card);
      hoverInfo(s, () => U.describe(o.card));
      $('offCards').appendChild(offer(s, mkBtn(o.sold ? 'Comprata' : `Compra · ${o.price}`, () => {
        if (!spend(o.price)) return;
        S.run.coll.push(o.card); o.sold = true; renderShop();
      }, { cls: 'buy', off: o.sold || S.run.funds < o.price })));
    });

    const full = jokerCount() >= MAX_JOKERS;
    S.shopState.jokers.forEach(o => {
      const t = U.jokerEl(o.j, false);
      hoverInfo(t, () => jokerInfo(o.j));
      t.addEventListener('click', () => say(jokerInfo(o.j)));
      $('offJokers').appendChild(offer(t, mkBtn(o.sold ? 'Comprato' : `Compra · ${o.price}`, () => {
        if (jokerCount() >= MAX_JOKERS) return deny(null, `Hai già ${MAX_JOKERS} joker: vendine uno per fare spazio.`);
        if (!spend(o.price)) return;
        S.run.jokers.push(o.j.k); o.sold = true; renderShop();
      }, { cls: 'buy', off: o.sold || full || S.run.funds < o.price })));
    });
    if (!S.shopState.jokers.length) $('offJokers').innerHTML = '<p class="nojoker">Hai già tutti i joker disponibili.</p>';

    if (!S.run.jokers.length) $('myJokers').innerHTML = '<p class="nojoker">Ancora nessuno.</p>';
    S.run.jokers.forEach(k => {
      const j = G.J[k], t = U.jokerEl(j, false);
      hoverInfo(t, () => jokerInfo(j));
      t.addEventListener('click', () => say(jokerInfo(j)));
      // Un debito non si rivende: si estingue pagando.
      $('myJokers').appendChild(offer(t, j.debt
        ? mkBtn(`Estingui · ${j.price}`, () => {
          if (!spend(j.price)) return;
          S.run.jokers = S.run.jokers.filter(x => x !== k); renderShop();
        }, { cls: 'buy', off: S.run.funds < j.price })
        : mkBtn('Vendi · +2', () => {
          S.run.jokers = S.run.jokers.filter(x => x !== k); S.run.funds += 2; A.blip(300, .08, 'triangle'); renderShop();
        })));
    });

    const debts = G.JOKERS.filter(j => j.debt && !S.run.jokers.includes(j.k));
    if (!debts.length) $('offDebts').innerHTML = '<p class="nojoker">Hai già accettato tutti i debiti.</p>';
    debts.forEach(j => {
      const t = U.jokerEl(j, false);
      const info = () => `${jokerInfo(j)} Accettarlo ti dà ${j.gain} fondi subito; estinguerlo costa ${j.price}.`;
      hoverInfo(t, info);
      t.addEventListener('click', () => say(info()));
      $('offDebts').appendChild(offer(t, mkBtn(`Accetta · +${j.gain}`, () => {
        S.run.jokers.push(j.k); S.run.funds += j.gain; A.blip(300, .1, 'sawtooth', .05); renderShop();
      }, { cls: 'buy' })));
    });

    const service = (name, text, label, fn, off) => {
      const d = document.createElement('div'); d.className = 'service';
      d.innerHTML = `<strong>${name}</strong><span>${text}</span>`;
      $('services').appendChild(offer(d, mkBtn(label, fn, { cls: 'buy', off })));
    };
    service('Potenziamento', 'Una carta a tua scelta vale +15 Copertura per il resto della campagna.', 'Scegli · 3', () => {
      picker('Potenzia una carta', 'La carta scelta vale +15 Copertura.', c => {
        if (!spend(3)) return;
        c.bonus += 15;
      });
    }, S.run.funds < 3);
    service('Nuove offerte', 'Cambia le carte e i joker in vendita.', 'Rinnova · 1', () => {
      if (!spend(1)) return;
      rollShop(); renderShop();
    }, S.run.funds < 1);

    $('shopFoot').appendChild(mkBtn('Prossima missione', () => {
      if (S.mode !== 'shop') return;
      S.mode = 'leaving';
      fadeTo(el.shop, () => { S.run.enc++; K.enterMission(); });
    }, { cls: 'primary', id: 'shopNext' }));
    S.defaultInfo = SHOP_INFO;
  }
  // keep = true riusa le offerte già estratte (ripresa da salvataggio) invece di estrarne di nuove.
  function openShop(keep) {
    S.mode = 'shop';
    A.track('shop');
    el.arena.hidden = true; el.prep.hidden = true; el.shop.hidden = false;
    el.table.classList.add('offfield');
    el.eyebrow.textContent = `Dopo la missione ${S.run.enc + 1} di ${G.FOES.length}`;
    el.foeName.textContent = 'Negozio';
    el.reserves.textContent = ''; el.steps.innerHTML = '';
    if (!keep || !S.shopState) rollShop();
    renderShop();
    U.retrigger(el.shop, 'enter');
    window.scrollTo(0, 0);
  }

  // Esportati agli altri file.
  Object.assign(K, { openShop });
})(window.SLC);
