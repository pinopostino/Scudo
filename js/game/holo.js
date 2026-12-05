/* Scudo 3.0: edizioni olografiche, joker rari, inclinazione col puntatore o col giroscopio, scuotimento a "trauma".
   Tutto passa da CSS (css/holo.css): qui si aggiornano solo variabili e classi, una volta per frame, con un ascoltatore per tutta la pagina. */
(function (G) {
  const K = G.k, U = G.ui, el = K.el;
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => mq.matches || U.calm;
  const root = document.documentElement;
  const off = G.prog && G.prog.playtest || /playtest/.test(location.search);
  if (off) root.classList.add('holo-off');
  const RARE = 6;                                   // un joker (non debito) da questo prezzo in su e' "raro"
  const SEL = '.ed-foil,.ed-holo,.ed-cert,.jchip.rare,.joker.rare';

  /* ---------- joker rari ---------- */
  const byName = {};
  G.JOKERS.forEach(j => { byName[j.n] = j; });
  function tag(n) {
    if (n.nodeType !== 1) return;
    const list = n.matches('.jchip,.joker') ? [n] : n.querySelectorAll ? n.querySelectorAll('.jchip,.joker') : [];
    for (const t of list) {
      const j = t.classList.contains('jchip') ? G.J[(t.id || '').slice(3)] : byName[(t.querySelector('strong') || {}).textContent];
      if (j && !j.debt && j.price >= RARE) t.classList.add('rare');
    }
  }
  const added = new Set();
  let tagRaf = 0;
  const mo = new MutationObserver(ms => {
    ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) added.add(n); }));
    if (!tagRaf) tagRaf = requestAnimationFrame(() => { tagRaf = 0; added.forEach(tag); added.clear(); });
  });
  [el.jokers, el.shop].forEach(n => n && mo.observe(n, { childList: true, subtree: true }));
  document.querySelectorAll('.sheet').forEach(tag);
  mo.observe(document.body, { childList: true });   // finestre (modali) con joker o carte

  /* ---------- puntatore: il riflesso segue la mano, i joker si inclinano di al massimo 8 gradi ---------- */
  let cur = null, last = null, raf = 0;
  const fxOf = t => t.classList.contains('card') ? t.querySelector('.edfx') : t;
  function release() {
    if (!cur) return;
    const f = fxOf(cur); f.classList.remove('hot');
    cur.style.removeProperty('--rx'); cur.style.removeProperty('--ry');
    cur = null;
  }
  function apply() {
    raf = 0;
    if (!last || calm()) return;
    const t = last.target, r = t.getBoundingClientRect();
    if (!r.width) return;
    const px = Math.max(0, Math.min(1, (last.x - r.left) / r.width)), py = Math.max(0, Math.min(1, (last.y - r.top) / r.height));
    const f = fxOf(t);
    if (!f) return;
    f.classList.add('hot');
    f.style.setProperty('--hx', ((px - .5) * 56).toFixed(1) + '%'); f.style.setProperty('--hy', ((py - .5) * 16).toFixed(1) + '%');
    if (!t.classList.contains('card')) { t.style.setProperty('--rx', ((.5 - py) * 16).toFixed(1) + 'deg'); t.style.setProperty('--ry', ((px - .5) * 16).toFixed(1) + 'deg'); }
  }
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || off || calm()) return;
    const t = e.target.closest && e.target.closest(SEL);
    if (t !== cur) { release(); cur = t && (t.classList.contains('card') || t.classList.contains('jchip') || t.classList.contains('joker')) ? t : null; }
    if (!cur) return;
    last = { target: cur, x: e.clientX, y: e.clientY };
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });
  document.addEventListener('pointerleave', release, true);
  window.addEventListener('blur', release);

  /* ---------- giroscopio (telefono): il riflesso scorre quando inclini il telefono. Senza sensore resta il ciclo lento. ---------- */
  let gyroOn = false, gx = 0, gAsk = false, gRaf = 0, gt = 0;
  function gyro(e) {
    if (e.gamma == null || calm()) return;
    gt = Math.max(-1, Math.min(1, e.gamma / 35));
    if (!gyroOn) { gyroOn = true; root.classList.add('gyro'); }
    if (!gRaf) gRaf = requestAnimationFrame(() => {
      gRaf = 0;
      if (Math.abs(gt - gx) < .02) return;
      gx = gt; root.style.setProperty('--gx', (gx * 28).toFixed(1) + '%');
    });
  }
  function gyroStart() {
    if (!('DeviceOrientationEvent' in window) || gAsk || off) return;
    // iOS chiede il permesso solo dopo un gesto: lo facciamo al primo tocco su una carta speciale, mai al caricamento.
    if (typeof DeviceOrientationEvent.requestPermission === 'function') return;
    gAsk = true; window.addEventListener('deviceorientation', gyro, { passive: true });
  }
  gyroStart();
  document.addEventListener('pointerdown', e => {
    if (gAsk || off || e.pointerType !== 'touch' || typeof (window.DeviceOrientationEvent || {}).requestPermission !== 'function') return;
    if (!(e.target.closest && e.target.closest(SEL))) return;
    gAsk = true;
    DeviceOrientationEvent.requestPermission().then(r => { if (r === 'granted') window.addEventListener('deviceorientation', gyro, { passive: true }); }).catch(() => {});
  }, { passive: true });

  /* ---------- riflesso di acquisto o potenziamento ---------- */
  function sweep(node, burst) {
    if (!node || off || calm()) return;
    const host = node.querySelector('.card') || node, s = document.createElement('span');
    s.className = 'holo-sweep'; host.appendChild(s);
    setTimeout(() => s.remove(), 900);
    if (burst !== false && G.fx) G.fx.burst(node, { colors: ['#ffb000', '#e4ebec', '#2468c4'], n: 12, up: true, speed: 240, gravity: 380 });
  }
  // Una carta potenziata appare un attimo al centro, brilla e sale.
  function reveal(c) {
    if (off || calm()) return;
    const s = U.blueEl(c); s.classList.add('holo-reveal'); s.tabIndex = -1; s.setAttribute('aria-hidden', 'true');
    document.body.appendChild(s);
    setTimeout(() => sweep(s), 220);
    setTimeout(() => s.remove(), 1400);
  }

  /* ---------- scuotimento a trauma: trauma 0-1 che decade, spostamento = massimo * trauma^2, a caso a ogni frame ---------- */
  const small = () => innerWidth < 480;
  let trauma = 0, qRaf = 0, ql = 0;
  function qloop(t) {
    const dt = Math.min(.05, (t - ql) / 1000); ql = t;
    trauma = Math.max(0, trauma - 1.8 * dt);
    const s = trauma * trauma, m = small() ? 6 : 10, tb = el.table;
    if (trauma > 0.01) {
      tb.style.transform = `translate(${Math.round((Math.random() * 2 - 1) * m * s)}px, ${Math.round((Math.random() * 2 - 1) * m * s)}px) rotate(${((Math.random() * 2 - 1) * .5 * s).toFixed(2)}deg)`;
      qRaf = requestAnimationFrame(qloop);
    } else { trauma = 0; tb.style.transform = ''; qRaf = 0; }
  }
  // amount: 0-1, quanto trauma aggiungere (predefinito .75: lo scossone di una fase non bloccata)
  function quake(amount) {
    if (calm()) { if (el.table.animate) el.table.animate([{ opacity: .82 }, { opacity: 1 }], { duration: 180 }); return; }
    trauma = Math.min(1, trauma + (amount == null ? .75 : amount));
    if (!qRaf) { ql = performance.now(); qRaf = requestAnimationFrame(qloop); }
  }

  G.holo = { sweep, reveal, quake, tag, get trauma() { return trauma; } };

  /* ---------- vetrina per le schermate: ?autotest=holo ---------- */
  G.autoStops.holo = async t => {
    const ks = Object.keys(G.D), ov = document.createElement('div');
    ov.className = 'holo-show'; ov.id = 'holoShow';
    ov.innerHTML = `<div class="cap">${G.t("EDIZIONI E JOKER RARI")}</div>`;
    ['foil', 'holo', 'cert'].forEach((ed, i) => {
      const cell = document.createElement('div'); cell.className = 'cell';
      const s = U.blueEl(K.newCard(ks[i], ed));
      s.style.setProperty('--cw', (innerWidth < 480 ? 96 : 130) + 'px'); s.style.setProperty('--ch', (innerWidth < 480 ? 134 : 182) + 'px');
      s.style.setProperty('--r', '0deg'); s.style.transform = 'none';
      cell.appendChild(s); cell.insertAdjacentHTML('beforeend', `<span>${G.EDITIONS[ed].n}</span>`);
      ov.appendChild(cell);
    });
    const jr = document.createElement('div'); jr.className = 'jrow';
    ['depth', 'honey'].forEach(k => jr.appendChild(U.jokerEl(G.J[k], false)));
    ov.appendChild(jr);
    document.body.appendChild(ov);
    tag(ov);
    await t.sleep(600);
    const n = ov.querySelectorAll('.edfx').length, r = ov.querySelectorAll('.joker.rare').length;
    t.log(n === 3 && r === 1 ? 'HOLO OK (3 edizioni, 1 joker raro, 1 normale)' : `HOLO FALLITO edfx=${n} rari=${r}`);
  };
})(window.SLC);
