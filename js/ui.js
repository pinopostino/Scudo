/* Elementi dell'interfaccia riusati da js/game/: carte con la loro illustrazione, animazioni, finestra modale. */
(function (G) {
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Schermo touch senza mouse: i testi dicono "tocca" invece di "clicca" e "passa sopra".
  const touch = matchMedia('(hover: none)').matches, tap = touch ? G.t("Tocca") : G.t("Clicca");
  const sleep = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 100) : ms));
  const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const retrigger = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  /* ---------- illustrazioni delle carte ---------- */
  // Raddoppia un'icona 8x8 a 16x16 smussando le diagonali (algoritmo Scale2x).
  function scale2x(rows) {
    const g = (x, y) => x >= 0 && y >= 0 && x < 8 && y < 8 && rows[y][x] === '#';
    const out = Array.from({ length: 16 }, () => Array(16).fill(false));
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const P = g(x, y), A = g(x, y - 1), B = g(x + 1, y), C = g(x - 1, y), D = g(x, y + 1);
      out[2 * y][2 * x] = C === A && C !== D && A !== B ? A : P;
      out[2 * y][2 * x + 1] = A === B && A !== C && B !== D ? B : P;
      out[2 * y + 1][2 * x] = D === C && D !== B && C !== A ? C : P;
      out[2 * y + 1][2 * x + 1] = B === D && B !== A && D !== C ? D : P;
    }
    return out;
  }
  const TONES = {
    blue: { bg: ['#0e2f66', '#154a94', '#1c5fba'], line: 'rgba(160,210,255,.16)', base: '#e4ebec', hi: '#ffffff', lo: '#8fa9bd', out: '#081220' },
    red: { bg: ['#1a0807', '#2a0e0b', '#3b140f'], line: 'rgba(255,120,90,.13)', base: '#ee4f3a', hi: '#ffa184', lo: '#a82c1c', out: '#0d0302' },
  };
  // Disegna l'illustrazione di una carta: sfondo a tema, poi l'icona con ombra, contorno, luci e ombre.
  function drawArt(cv, iconKey, tone, seed) {
    const W = 32, H = 24, T = TONES[tone], c = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const px = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
    let s = 7;
    for (const ch of seed) s = (Math.imul(s, 31) + ch.charCodeAt(0)) >>> 0;
    const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

    T.bg.forEach((col, i) => px(col, 0, i * 8, W, 8));
    if (tone === 'blue') {
      for (let x = 3; x < W; x += 6) px(T.line, x, 0, 1, H);
      for (let y = 3; y < H; y += 6) px(T.line, 0, y, W, 1);
    } else {
      for (let i = -H; i < W; i += 6) for (let y = 0; y < H; y++) px(T.line, i + y, y, 2, 1);
      for (let i = 0; i < 3; i++) px('rgba(255,120,90,.28)', r() * W | 0, r() * H | 0, 3 + (r() * 8 | 0), 1);
    }
    for (let i = 0; i < 4; i++) px('#ffb000', r() * W | 0, r() * H | 0);

    const g = scale2x(G.ICONS[iconKey]), ox = 8, oy = 4;
    const at = (x, y) => x >= 0 && y >= 0 && x < 16 && y < 16 && g[y][x];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (at(x, y)) px('rgba(0,0,0,.45)', ox + x + 2, oy + y + 2);
    for (let y = -1; y <= 16; y++) for (let x = -1; x <= 16; x++) {
      if (!at(x, y) && (at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1))) px(T.out, ox + x, oy + y);
    }
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (at(x, y)) px(!at(x, y - 1) || !at(x - 1, y) ? T.hi : !at(x, y + 1) || !at(x + 1, y) ? T.lo : T.base, ox + x, oy + y);
    }
  }
  // Dorso delle carte: losanghe e un'eclissi al centro.
  function drawBack(cv, blue = false) {
    const W = 30, H = 40, c = cv.getContext('2d');
    cv.width = W; cv.height = H;
    const px = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
    const disc = (cx0, cy0, rad, col) => { for (let dy = -rad; dy <= rad; dy++) { const w = Math.floor(Math.sqrt(rad * rad - dy * dy)); px(col, cx0 - w, cy0 + dy, 2 * w + 1, 1); } };
    const shade = blue ? '#173a70' : '#a82c1c', light = blue ? '#2468c4' : '#ee4f3a';
    px(shade, 0, 0, W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if ((x + y) % 6 === 0 || (x - y + 60) % 6 === 0) px(light, x, y);
    px('#ffb000', 2, 2, W - 4, 1); px('#ffb000', 2, H - 3, W - 4, 1); px('#ffb000', 2, 2, 1, H - 4); px('#ffb000', W - 3, 2, 1, H - 4);
    disc(15, 20, 10, shade); disc(15, 20, 8, '#ffb000'); disc(15, 20, 7, '#02060b'); disc(12, 18, 1, '#3b140f');
  }

  // Una carta del mazzo è { id, d: definizione, ed: edizione o null, bonus: punti da potenziamento }.
  const costOf = c => Math.max(0, c.d.c - (c.ed === 'cert' ? 1 : 0));
  const ptsOf = c => c.d.p + c.bonus + (c.ed === 'foil' ? 20 : 0);
  // Cosa ferma una carta, in parole semplici e al massimo due tecniche: "Ferma: A, B +1 · fase 3" (le carte dell'Atto II hanno la stessa riga).
  function phasesText(ph) { return ph.length > 1 ? G.t("fasi {0}", [ph.length > 2 ? ph.slice(0, -1).map(p => p + 1).join(', ') + G.t(" e ") + (ph[ph.length - 1] + 1) : ph.map(p => p + 1).join(G.t(" e "))]) : G.t("fase {0}", [ph[0] + 1]); }
  function stopsLine(c) {
    const ks = c.d.x, ph = [...new Set(ks.map(k => G.T[k].p))].sort((a, b) => a - b);
    return G.t("Ferma: {0}{1} · {2}", [ks.slice(0, 2).map(k => G.t(G.T[k].pl)).join(', '), ks.length > 2 ? ` +${ks.length - 2}` : '', phasesText(ph)]);
  }
  // Descrizione breve (cosa ferma, quanto costa, quanto vale); i dettagli reali stanno in describeFull.
  function describe(c, free) {
    const ed = c.ed ? ` ${G.t("Edizione {0}: {1}.", [G.EDITIONS[c.ed].n, G.EDITIONS[c.ed].e])}` : '';
    const cost = free ? 0 : costOf(c);
    const mm = [...new Set(c.d.x.map(k => (G.T[k].p < 3 ? 2 : 1) + (c.ed === 'holo' ? 1 : 0)))].sort().map(m => '+' + m).join('/');
    return `<strong>${c.d.n}</strong>. ${stopsLine(c)}. ${G.t("Costa {0} {1} · +{2} Copertura · {3} Molt per blocco.", [cost, cost === 1 ? G.t("credito") : G.t("crediti"), ptsOf(c), mm])}${ed}`;
  }
  function describeFull(c, free) {
    const ed = c.ed ? ` ${G.t("Edizione {0}: {1}.", [G.EDITIONS[c.ed].n, G.EDITIONS[c.ed].e])}` : '';
    const stops = c.d.x.map(k => G.t("{0} (fase {1}, +{2} Molt)", [G.T[k].n, G.T[k].p + 1, G.T[k].p < 3 ? 2 : 1])).join(', ');
    const cost = free ? 0 : costOf(c);
    return `<strong>${c.d.n}</strong>${G.t(". Costa {0} {1}. Ogni blocco dà +{2} Copertura.{3}", [cost, cost === 1 ? G.t("credito") : G.t("crediti"), ptsOf(c), ed])} <em>${G.t("Nel gioco:")}</em> ${G.t("ferma {0}.", [stops])} <em>${G.t("Nella realtà:")}</em> ${c.d.d} <em>${G.t("Limite:")}</em> ${c.d.lim}`;
  }

  // Simbolo di una tecnica (la stessa icona della carta rossa), per abbinare a colpo d'occhio difese e attacchi.
  // L'icona 8x8 passa per Scale2x (16x16): a 15-20 pixel i pixel restano netti e le diagonali non si sfaldano.
  function mini(key, title, cls) {
    const g = G.ICONS[key] ? scale2x(G.ICONS[key]) : [];
    let d = '';
    g.forEach((r, y) => r.forEach((on, x) => { if (on) d += `M${x} ${y}h1v1h-1z`; }));
    const t = title || key;
    return `<svg class="mini${cls ? ' ' + cls : ''}" viewBox="0 0 16 16" role="img" aria-label="${t}"><title>${t}</title><path d="${d}"/></svg>`;
  }
  // Tessera del simbolo: fondo chiaro, icona rossa, bordo scuro. È uguale sulla carta blu (riga "ferma"), sulla carta rossa
  // (angolo dell'illustrazione) e sotto le colonne: se due tessere sono uguali, quella difesa ferma quell'attacco.
  const tile = (key, title) => `<span class="tile" title="${title || ''}">${mini(key, title)}</span>`;
  // Tecniche visibili in questa campagna (l'Atto I nasconde quelle dell'Atto II).
  const shown = k => G.TECH.flat().some(t => t.k === k);
  const stopIcons = c => c.d.x.filter(shown).map(k => tile(G.T[k].i, G.t(G.T[k].pl || G.T[k].n))).join('');
  function paintBlue(s, front) {
    const c = s._c, cost = s._free ? 0 : costOf(c);
    s.setAttribute('aria-label', G.t("{0}, costo {1} {2}, +{3} Copertura, fasi {4}", [c.d.n, cost, cost === 1 ? G.t("credito") : G.t("crediti"), ptsOf(c), s._ph.map(p => p + 1).join(G.t(" e "))]));
    const face = front || document.createElement('span');
    face.className = 'card' + (front ? ' front' : '') + (c.ed ? ' ed-' + c.ed : '');
    face.innerHTML = `<span class="band"><span class="cost${s._free ? ' free' : ''}">${cost}</span><span class="pts${c.bonus ? ' up' : ''}">+${ptsOf(c)}</span></span>
      <span class="art"><canvas></canvas>${c.ed ? `<span class="edtag">${G.EDITIONS[c.ed].n}</span>` : ''}</span>
      <span class="stoprow" title="${G.t("Ferma questi attacchi")}"><span class="sr-only">${G.t("Ferma:")}</span>${stopIcons(c)}</span>
      <span class="name${nmCls(c.d.n)}">${c.d.n}</span>
      <span class="pips">${G.PHASES.map((_, i) => `<i class="${s._ph.includes(i) ? 'on' : ''}"></i>`).join('')}</span>
      ${c.ed ? '<span class="edfx"></span>' : ''}`;
    if (!front) s.replaceChildren(face);
    drawArt(face.querySelector('canvas'), c.d.i, 'blue', c.d.k);
    if (s._stops) addStops(s);
  }
  // Briefing e negozio: sotto la carta la riga "Ferma: ..." e un pulsante "i" per i dettagli (anche con pressione lunga su telefono).
  function addStops(s) {
    const c = s._c;
    s.insertAdjacentHTML('beforeend', `<span class="stopln">${stopsLine(c)}</span><span class="ibtn" role="button" tabindex="0" aria-label="${G.t("Dettagli: {0}", [c.d.n])}" title="${G.t("Dettagli")}">i</span>`);
    const b = s.querySelector('.ibtn');
    // La «i» apre la carta in grande (js/game/cardzoom.js); senza quel file resta la finestra dei dettagli.
    const info = () => (G.cardzoom ? G.cardzoom.open(s) : cardDetails(c));
    b.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); info(); });
    b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); e.preventDefault(); info(); } });
  }
  function cardDetails(c) {
    const K = G.k, shots = K.defShots && K.defShots(c.d);
    modal(`<p class="kicker">${G.t("Dettagli")}</p><h2>${c.d.n}</h2><p>${describeFull(c)}</p>`,
      (shots ? [{ label: G.t("Come funziona"), fn: () => { closeModal(); K.openSim(shots); } }] : []).concat([{ label: G.t("Chiudi"), primary: true, fn: closeModal }]), { dismiss: true });
  }
  // Nomi lunghi (più comuni in inglese, con i nomi ufficiali ATT&CK): font più piccolo, per restare in due righe.
  const nmCls = n => (n.length > 32 ? ' xlong' : n.length > 25 ? ' long' : '');
  function blueEl(c, o) {
    const s = document.createElement('button');
    s.type = 'button'; s.className = 'slot blue';
    s._c = c; s._at = null; s._free = false; s._paid = 0; s._stops = !!(o && o.stops);
    s._ph = [...new Set(c.d.x.map(k => G.T[k].p))];
    paintBlue(s);
    s.addEventListener('pointermove', e => {
      const r = s.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      s.style.setProperty('--mx', (100 - px * 100) + '%'); s.style.setProperty('--my', (100 - py * 100) + '%');
      if (calm) return;   /* hook Scudo 3.0: holo, inclinazione al massimo 8 gradi */
      s.style.setProperty('--rx', ((.5 - py) * 16) + 'deg'); s.style.setProperty('--ry', ((px - .5) * 16) + 'deg');
    });
    s.addEventListener('pointerleave', () => { s.style.removeProperty('--rx'); s.style.removeProperty('--ry'); });
    if (s._stops) {
      s.classList.add('withstops');
      // Pressione lunga al tocco: apre i dettagli senza aggiungere la carta al mazzo.
      let lp = null;
      s.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') lp = setTimeout(() => { lp = null; s._noclick = true; setTimeout(() => { s._noclick = false; }, 900); if (G.cardzoom) G.cardzoom.open(s); else cardDetails(c); }, 520); });
      ['pointerup', 'pointercancel', 'pointermove'].forEach(n => s.addEventListener(n, () => { if (lp) { clearTimeout(lp); lp = null; } }));
      s.addEventListener('contextmenu', e => { if (s._noclick || e.pointerType === 'touch') e.preventDefault(); });
    }
    return s;
  }

  function prepareFlip(s, blue) {
    s.innerHTML = `<span class="flip">
      <span class="card back"><canvas aria-hidden="true"></canvas></span>
      <span class="card front"></span></span>`;
    drawBack(s.querySelector('.back canvas'), blue);
  }
  function blueBack() {
    const s = document.createElement('span');
    s.className = 'slot blue down';
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', G.t("Carta coperta"));
    prepareFlip(s, true);
    return s;
  }
  function paintBlueFront(s, c) {
    s._c = c;
    s._ph = [...new Set(c.d.x.map(k => G.T[k].p))];
    paintBlue(s, s.querySelector('.front'));
  }

  // Carta dell'attaccante, coperta: la faccia resta vuota finché paintRed non la scrive,
  // così nome e codice della tecnica non si trovano nella pagina prima del tempo.
  function redEl(p) {
    const s = document.createElement('button');
    s.type = 'button'; s.className = 'slot red down'; s._p = p;
    s.setAttribute('aria-label', G.t("Fase {0}: carta coperta dell'attaccante", [p + 1]));
    prepareFlip(s, false);
    return s;
  }
  function paintRed(s, t) {
    const f = s.querySelector('.front');
    s._t = t;   // la tecnica, per l'ingrandimento con doppio clic (js/game/cardzoom.js)
    f.innerHTML = `<span class="band"><span>${G.t("ATTACCO")}</span></span>
        <span class="art"><canvas></canvas>${tile(t.i, G.t(t.pl))}</span>
        <span class="name${nmCls(t.pl)}">${G.t(t.pl)}</span>
        <span class="tidline">${t.n}</span>`;
    drawArt(f.querySelector('canvas'), t.i, 'red', t.k);
  }

  // Icona pixel 8x8 del joker (campo `i` in G.JOKERS): blu per i joker, rossa per i debiti.
  function jokerIco(j) {
    const cv = document.createElement('canvas'), ic = G.ICONS[j.i] || G.ICONS.shield, cx = cv.getContext('2d');
    cv.width = 8; cv.height = 8; cv.className = 'jico'; cv.setAttribute('aria-hidden', 'true');
    cx.fillStyle = j.debt ? '#a82c1c' : '#2468c4';
    ic.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') cx.fillRect(x, y, 1, 1); }));
    return cv;
  }
  function jokerEl(j, owned) {
    const d = document.createElement('div');
    d.className = 'joker' + (j.debt ? ' debt' : ''); d.tabIndex = 0;
    if (owned) d.id = 'jk-' + j.k;
    d.innerHTML = `<em>${j.debt ? 'DEBITO' : 'JOKER'}</em><div class="jhead"><strong>${j.n}</strong></div><span>${j.s || j.e}</span>`;
    d.title = j.e;
    d.querySelector('.jhead').prepend(jokerIco(j));
    return d;
  }

  // Sposta un elemento nel DOM e lo anima dalla posizione di partenza a quella nuova.
  function fly(s, move) {
    const a = s.getBoundingClientRect();
    s.style.transition = 'none';
    move();
    const b = s.getBoundingClientRect();
    s.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`;
    void s.offsetWidth;
    s.style.transition = calm ? 'none' : 'transform .35s cubic-bezier(.2,.9,.3,1.2)';
    s.style.transform = '';
    setTimeout(() => { s.style.transition = ''; }, 400);
  }
  // Anima lo spostamento degli elementi di un contenitore quando la sua composizione cambia (tecnica FLIP):
  // si misura dove sono, si cambia il DOM, e ognuno scivola dalla vecchia posizione alla nuova.
  function reflow(box, mutate) {
    const before = new Map([...box.children].map(k => [k, k.getBoundingClientRect()]));
    mutate();
    if (calm) return;
    [...box.children].forEach(k => {
      const a = before.get(k);
      if (!a || !k.animate) return;
      const b = k.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      k.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0 0' }], { duration: 300, easing: 'cubic-bezier(.2, .9, .3, 1)' });
    });
  }
  function fan(hand) {
    const slots = [...hand.children], mid = (slots.length - 1) / 2;
    slots.forEach((s, i) => {
      s.style.setProperty('--r', ((i - mid) * 2.6) + 'deg');
      s.style.setProperty('--arc', ((i - mid) ** 2 * 2) + 'px');
      s.style.setProperty('--d', (-i * .45) + 's');
    });
  }
  function pop(slot, text) {
    const p = document.createElement('span'); p.className = 'pop'; p.textContent = text;
    slot.appendChild(p); setTimeout(() => p.remove(), 1100);
  }
  function countTo(el, to, ms) {
    return new Promise(res => {
      // Un nuovo conteggio sullo stesso numero sostituisce quello in corso: il valore finale è sempre l'ultimo.
      const tok = el._count = (el._count || 0) + 1;
      if (calm || !ms) { el.textContent = to; return res(); }
      const from = parseInt(el.textContent, 10) || 0, t0 = performance.now();
      let done = false;
      const finish = () => { if (!done) { done = true; if (el._count === tok) el.textContent = to; res(); } };
      const stepFn = t => {
        if (done) return;
        if (el._count !== tok) return finish();
        const k = Math.min(1, (t - t0) / ms);
        el.textContent = Math.round(from + (to - from) * k);
        if (k < 1) requestAnimationFrame(stepFn); else finish();
      };
      requestAnimationFrame(stepFn);
      // Se la scheda è in secondo piano requestAnimationFrame si ferma: il timer chiude comunque il conteggio.
      setTimeout(finish, ms + 300);
    });
  }

  // Finestra modale. o.dismiss = true: si chiude anche con Esc. Il focus resta dentro e torna dov'era alla chiusura.
  let modalBack = null, modalDismiss = false;
  // o.back = true: in alto a sinistra c'e' "Indietro", lo stesso pulsante delle altre schermate del titolo (clarity pass N11).
  function modal(html, actions, o) {
    const sheet = $('sheet');
    if ($('modal').hidden) modalBack = document.activeElement;
    modalDismiss = !!(o && o.dismiss);
    sheet.innerHTML = (o && o.back ? `<button type="button" class="btn small mnback">${G.t("‹ Indietro")}</button>` : '') + html + '<div class="sheetbtns"></div>';
    const back = sheet.querySelector('.mnback'); if (back) back.addEventListener('click', closeModal);
    const bar = sheet.querySelector('.sheetbtns');
    (actions || []).forEach(a => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn' + (a.primary ? ' primary' : ''); b.textContent = a.label;
      b.addEventListener('click', a.fn);
      bar.appendChild(b);
    });
    $('modal').hidden = false;
    sheet.scrollTop = 0;
    const first = bar.querySelector('.primary') || bar.querySelector('button');
    if (first) first.focus();
    return sheet;
  }
  function closeModal() {
    if ($('modal').hidden) return;
    $('modal').hidden = true;
    if (modalBack && document.contains(modalBack) && typeof modalBack.focus === 'function') modalBack.focus();
    modalBack = null;
  }
  // Tocco fuori dalla scheda: chiude le finestre che si possono chiudere (le stesse che chiude Esc).
  $('modal').addEventListener('click', e => { if (e.target === $('modal') && modalDismiss) closeModal(); });
  document.addEventListener('keydown', e => {
    if ($('modal').hidden) return;
    if (e.key === 'Escape' && modalDismiss) { e.preventDefault(); closeModal(); return; }
    if (e.key !== 'Tab') return;
    const f = [...$('sheet').querySelectorAll('button:not(:disabled), [tabindex="0"]')];
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    else if (!$('sheet').contains(document.activeElement)) { e.preventDefault(); first.focus(); }
  });

  G.ui = { mini, tile, nmCls, drawArt, cardDetails, $, calm, touch, tap, sleep, shuffle, retrigger, costOf, ptsOf, describe, describeFull, stopsLine, phasesText, paintBlue, paintBlueFront, paintRed, blueEl, blueBack, redEl, jokerEl, jokerIco, fly, fan, reflow, pop, countTo, modal, closeModal };
})(window.SLC);
