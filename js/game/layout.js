/* Scudo, disposizione del tavolo: dove sta la mano delle carte difesa e quanto sono grandi le carte.
   - Posizione: Automatica (come prima: a destra sui portatili, in basso altrove), Sotto, Sopra, Sinistra, Destra.
   - Grandezza: Normali, Grandi, Molto grandi (moltiplica la larghezza delle carte della mano e del briefing).
   La scelta si salva in 'scudo-layout-v1' e vale anche alla prossima visita. Il CSS è in css/layout.css e css/cards.css.
   Si apre da: pulsante "Disposizione" accanto a "Regole" durante la partita, Menu di pausa e "Altro" nel titolo. */
(function (G) {
  const S = G.st, U = G.ui, $ = U.$;
  const KEY = 'scudo-layout-v1';
  const POS = ['auto', 'bottom', 'top', 'left', 'right'];
  const SIZE = { m: 1, l: 1.2, xl: 1.4 };
  const POS_LABEL = { auto: "Automatica", bottom: "Sotto", top: "Sopra", left: "A sinistra", right: "A destra" };
  const SIZE_LABEL = { m: "Normali", l: "Grandi", xl: "Molto grandi" };

  let pref = { pos: 'auto', size: 'm' };
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (POS.includes(o.pos)) pref.pos = o.pos; if (o.size in SIZE) pref.size = o.size; } catch (e) { /* resta il predefinito */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch (e) { /* senza localStorage vale solo per questa visita */ } };

  // "Automatica" ripete la disposizione di prima: mano a destra sui desktop larghi e bassi (css/mobile.css, N7), sotto altrove.
  const sideAuto = matchMedia('(min-width: 1180px) and (max-height: 960px)');
  const pos = () => pref.pos !== 'auto' ? pref.pos : sideAuto.matches ? 'right' : 'bottom';
  function apply() {
    const b = document.body, p = pos();
    POS.forEach(x => b.classList.remove('hl-' + x));
    b.classList.remove('hl-side');
    b.classList.add('hl-' + p);
    if (p === 'left' || p === 'right') b.classList.add('hl-side');
    b.style.setProperty('--hs', SIZE[pref.size]);
    b.dataset.cards = pref.size;
  }
  sideAuto.addEventListener('change', apply);
  apply();

  /* ---------- finestra "Disposizione" ---------- */
  // Pittogramma: il tavolo (rettangolo) e la mano (striscia gialla) nella posizione scelta.
  const pict = p => `<span class="hlpict hlp-${p}" aria-hidden="true"><i class="t"></i><i class="h"></i></span>`;
  function openPanel() {
    const opt = (grp, v, label, extra) => `<button type="button" class="hlopt" data-g="${grp}" data-v="${v}" aria-pressed="${pref[grp] === v}">${extra || ''}<span>${G.t(label)}</span></button>`;
    const sheet = U.modal(`<p class="kicker">${G.t("Tavolo")}</p><h2>${G.t("Disposizione")}</h2>
      <p>${G.t("Scegli dove tenere le tue carte difesa e quanto grandi vederle. La scelta resta salvata.")}</p>
      <h3 class="hlh">${G.t("Posizione della mano")}</h3>
      <div class="hlgrid">${POS.map(p => opt('pos', p, POS_LABEL[p], pict(p))).join('')}</div>
      <h3 class="hlh">${G.t("Grandezza delle carte")}</h3>
      <div class="hlgrid hlsize">${Object.keys(SIZE).map(s => opt('size', s, SIZE_LABEL[s], `<span class="hlcard hlc-${s}" aria-hidden="true"></span>`)).join('')}</div>
      <p class="hltip">${G.t("Non ricordi cosa fa una carta? {0} due volte sulla carta: si apre in grande con la spiegazione.", [U.touch ? G.t("Tocca") : G.t("Clicca")])}</p>`,
      [{ label: G.t("Fatto"), primary: true, fn: U.closeModal }], { dismiss: true });
    sheet.classList.add('hlsheet');
    sheet.querySelectorAll('.hlopt').forEach(b => b.addEventListener('click', () => {
      pref[b.dataset.g] = b.dataset.v; save(); apply();
      sheet.querySelectorAll(`.hlopt[data-g="${b.dataset.g}"]`).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      if (G.audio && G.audio.blip) G.audio.blip(520, .05);
    }));
  }

  // Pulsante in partita, accanto a "Regole".
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn small'; btn.id = 'layoutBtn';
  btn.textContent = G.t("Disposizione");
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.addEventListener('click', openPanel);
  const rules = $('rulesBtn');
  if (rules) rules.parentNode.insertBefore(btn, rules);
  // Nel Menu di pausa e in "Altro": insieme agli interruttori di audio e CRT, che js/game/menu.js sposta in entrambi.
  const tbtn = btn.cloneNode(true);
  tbtn.id = 'layoutBtn2'; tbtn.textContent = G.t("Disposizione del tavolo");
  tbtn.addEventListener('click', () => { if (!$('modal').hidden) U.closeModal(); const a = $('altro'); if (a && !a.hidden) a.hidden = true; setTimeout(openPanel, 0); });
  const tg = $('mnToggles'); if (tg) tg.appendChild(tbtn);

  G.layout = { pos, pref: () => ({ ...pref }), open: openPanel, set(o) { Object.assign(pref, o); save(); apply(); } };

  // ?autotest=layout: prova tutte le posizioni e le grandezze su un attacco vero e controlla che la mano resti nello schermo.
  // Porta il gioco al primo turno di una missione dell'Atto I (usato anche da ?autotest=zoom).
  async function toPlan(t) {
    if (G.cut && G.cut.closeTitle) G.cut.closeTitle();
    G.game.newRun({ camp: 'act1' });
    if (!await t.waitMode('prep')) return false;
    await t.sleep(200);
    const go = t.byId('prepGo');
    [...document.querySelectorAll('#coll .slot')].forEach(s => { if (go.disabled) s.click(); });
    go.click();
    return t.waitMode('plan');
  }
  G.layout.toPlan = toPlan;
  G.autoStops.layout = async t => {
    if (!await toPlan(t)) return;
    await t.sleep(400);
    const keep = { ...pref };
    for (const p of POS) for (const s of Object.keys(SIZE)) {
      G.layout.set({ pos: p, size: s }); await t.sleep(120);
      const h = $('hand').getBoundingClientRect(), n = $('hand').children.length;
      const ok = h.width > 0 && h.height > 0 && h.left >= -2 && h.right <= innerWidth + 2;
      t.log(`LAYOUT ${p}/${s} -> ${pos()} mano ${Math.round(h.width)}x${Math.round(h.height)} carte ${n} ${ok ? 'OK' : 'FUORI'}`);
    }
    G.layout.set(keep);
  };

  // Mano in basso: l'altezza vera della mano va in --handH, così la barra con testo e pulsanti (.mid) si aggancia subito sopra
  // invece di scorrere dietro la mano (tablet e telefono: Avanza restava fuori schermo). Regola in css/simple.css.
  if (window.ResizeObserver) new ResizeObserver(es => es.forEach(e => document.body.style.setProperty('--handH', Math.round(e.target.getBoundingClientRect().height) + 'px'))).observe($('hand'));
})(window.SLC);
