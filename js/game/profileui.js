/* Scudo, interfaccia della progressione: server sequestrato (G.ui.reward.play), distintivi dei gradi, Quartier generale,
   Profilo/Carriera e scelta di mazzo e minaccia. Tutto sta sopra G.prog (js/game/profile.js): qui c'è solo grafica e animazione.
   Stile: pixel art disegnata su canvas (palette di G.pix.kit.C), testi in HTML, nessuna libreria, nessun dialogo del browser.
   ?playtest: nessuna interfaccia di progressione. ?autotest: la ricompensa si salta da sola; ?autotest=reward si ferma sulla ricompensa. */
(function (G) {
  const K = G.k, U = G.ui, Pg = G.prog, A = G.audio, $ = U.$, C = G.pix.kit.C, P = G.PROG, calm = U.calm;
  const SEARCH = location.search, AUTO = Pg.auto, STOP_REWARD = /autotest=reward/.test(SEARCH);

  /* ---------- utilità ---------- */
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = p => { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); };
  const lerp = (a, b, p) => a + (b - a) * p;
  const hash = (a, b) => { let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
  const R = (g, x, y, w, hh, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(hh)); };
  const blip = (f, d, t, v) => A.blip(f, d, t, v);
  const centerOf = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const canvas = (w, hh, cls) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; c.className = 'px ' + (cls || ''); return c; };
  // Le schermate piene bloccano lo scorrimento della pagina e portano le particelle sopra di loro.
  const layers = new Set();
  function layer(on, k) { if (on) layers.add(k); else layers.delete(k); document.body.classList.toggle('prog-open', layers.size > 0); }
  const coinHtml = '<i class="coin" aria-hidden="true"></i>';
  const stripStar = s => String(s || '').replace(/^★+\s*/, '');

  // Monetine che volano da un punto all'altro (elementi o coordinate).
  function flyCoins(from, to, n) {
    if (calm) return;
    const a = from instanceof Element ? centerOf(from) : from, b = to instanceof Element ? centerOf(to) : to;
    for (let i = 0; i < n; i++) {
      const c = h('i', 'fcoin'); c.style.left = (a.x - 7) + 'px'; c.style.top = (a.y - 7) + 'px';
      document.body.appendChild(c);
      setTimeout(() => { c.style.transform = `translate(${b.x - a.x + (Math.random() - .5) * 26}px, ${b.y - a.y + (Math.random() - .5) * 18}px) scale(.7)`; c.style.opacity = '.95'; }, 40 + i * 70);
      setTimeout(() => c.remove(), 900 + i * 70);
    }
  }

  /* ---------- font 3x5 (cifre esadecimali e le lettere di SCUDO) ---------- */
  const HEX = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001', '111100111001111', '111100111101111', '111001001001001',
    '111101111101111', '111101111001111', '111101111101101', '110101110101110', '111100100100111', '110101101101110', '111100111100111', '111100111100100'];
  const GL = { S: HEX[5], U: '101101101101111', O: HEX[0], '%': '101001010100101', '.': '000000000000010', '+': '000010111010000' };
  function txt(g, x, y, s, c, sc) {
    sc = sc || 1;
    [...String(s)].forEach((ch, i) => {
      const p = GL[ch] || (/[0-9A-F]/.test(ch) ? HEX[parseInt(ch, 16)] : null);
      if (!p) return;
      for (let k = 0; k < 15; k++) if (p[k] === '1') R(g, x + i * 4 * sc + (k % 3) * sc, y + ((k / 3) | 0) * sc, sc, sc, c);
    });
  }

  /* ---------- distintivi dei gradi: 8 scudi 16x16, uno per grado ---------- */
  const EXT = [[2, 13], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [1, 14], [2, 13], [3, 12], [4, 11], [5, 10], [6, 9], [7, 8]];
  const inM = (x, y) => y >= 0 && y < 16 && x >= EXT[y][0] && x <= EXT[y][1];
  const TIER = [
    { f: C.mud, hi: C.mut, lo: '#3c505d', e: C.bone }, { f: C.bd, hi: C.blue, lo: C.ink, e: C.bone },
    { f: C.blue, hi: C.bh, lo: C.bd, e: C.bone }, { f: C.blue, hi: C.bh, lo: C.bd, e: C.mus },
    { f: C.red, hi: C.rh, lo: '#6b1a10', e: C.bone }, { f: C.red, hi: C.rh, lo: '#6b1a10', e: C.mus },
    { f: C.bone, hi: '#ffffff', lo: C.mut, e: C.bd }, { f: C.mus, hi: '#ffe08a', lo: '#a86e00', e: C.ink },
  ];
  const EMB = [   // persona, monitor con battito, lente, mirino, fulmine, stella, torre, corona
    ['...##...', '..####..', '..####..', '...##...', '.######.', '########', '########', '........'],
    ['########', '#......#', '#.#..#.#', '#..##..#', '#......#', '########', '...##...', '..####..'],
    ['..####..', '.##..##.', '##....##', '##....##', '.##..##.', '..#####.', '.....###', '......##'],
    ['...##...', '.#.##.#.', '..####..', '########', '########', '..####..', '.#.##.#.', '...##...'],
    ['....###.', '...###..', '..###...', '.######.', '...###..', '..###...', '.##.....', '.#......'],
    ['...##...', '...##...', '########', '.######.', '..####..', '.######.', '.##..##.', '.#....#.'],
    ['#.#..#.#', '########', '.######.', '.######.', '.##..##.', '.##..##.', '.##..##.', '########'],
    ['#..##..#', '#.####.#', '########', '########', '########', '.######.', '........', '........'],
  ];
  function drawBadge(g, idx, ox, oy) {
    const T = TIER[idx] || TIER[0];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (!inM(x, y)) continue;
      const edge = !inM(x - 1, y) || !inM(x + 1, y) || !inM(x, y - 1) || !inM(x, y + 1);
      let c = T.f;
      if (edge) c = C.ink;
      else if (!inM(x - 2, y) || !inM(x, y - 2)) c = T.hi;
      else if (!inM(x + 2, y) || !inM(x, y + 2)) c = T.lo;
      R(g, ox + x, oy + y, 1, 1, c);
    }
    EMB[idx].forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') R(g, ox + 4 + i, oy + 3 + j, 1, 1, T.e); }));
  }
  // Canvas con il distintivo, mostrato a `px` pixel di lato.
  function badge(idx, px) {
    const c = canvas(16, 16, 'badge'); drawBadge(c.getContext('2d'), idx, 0, 0);
    c.style.width = c.style.height = px + 'px'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Distintivo ' + P.RANKS[idx].n);
    return c;
  }
  const segPct = (xp, r) => { const lo = P.RANKS[r].xp, nx = P.RANKS[r + 1]; return nx ? clamp((xp - lo) / (nx.xp - lo), 0, 1) : 1; };

  /* ---------- anteprime dei cosmetici (stesse regole CSS del gioco, vedi css/progress.css) ---------- */
  const prevHtml = c => c.kind === 'back' ? `<span class="bkprev bk-${c.k}"><b>?</b></span>` : `<span class="thprev th-${c.k}"></span>`;
  const kindLabel = c => (c.kind === 'back' ? G.t("Dorso carte") : G.t("Tema tavolo"));

  /* ---------- server sequestrato: scena del rack su canvas 192x108 ---------- */
  const T_SLIDE = .55, T_DEC0 = .55, T_DEC1 = 1.75, T_OPEN = 1.75;
  function decProgress(t) {   // avanza a scatti, con qualche passo indietro (decifratura "sporca")
    const x = clamp((t - T_DEC0) / (T_DEC1 - T_DEC0), 0, 1);
    if (x >= 1) return 1;
    return clamp(Math.floor(ease(x) * 14) / 14 - (hash(Math.floor(t * 9), 3) > .82 ? .06 : 0), 0, .99);
  }
  function drawRack(g, t, gold) {
    const W = 192, H = 108, pal = gold
      ? { fr: C.mus, fr2: '#a86e00', pn: '#4a3300', pn2: '#7a5200', lk: C.mus, glow: [255, 217, 102] }
      : { fr: C.mut, fr2: C.mud, pn: C.felt2, pn2: '#243f56', lk: C.rh, glow: [255, 176, 0] };
    const slide = ease(t / T_SLIDE), dec = decProgress(t), open = ease((t - T_OPEN) / .4);
    const glitch = dec > 0 && dec < 1 && hash(Math.floor(t * 12), 9) > .78;
    R(g, 0, 0, W, 92, C.felt); R(g, 0, 92, W, 16, C.floor);
    for (let x = 0; x < W; x += 16) R(g, x, 0, 1, 92, C.felt2);
    for (let y = 8; y < 92; y += 16) R(g, 0, y, W, 1, C.felt2);
    R(g, 0, 92, W, 1, C.mud);
    for (let x = -10; x < W + 10; x += 24) R(g, x + (x < 96 ? -1 : 1) * ((x - 96) / 24) * 3, 100, 10, 1, C.felt2);
    // pioggia di codice esadecimale
    const rain = t < T_DEC0 - .2 ? 0 : (open > 0 ? .3 : clamp((t - T_DEC0 + .2) / .4, 0, 1) * .85);
    if (rain > 0) {
      g.globalAlpha = rain;
      for (let col = 0; col < 24; col++) {
        const sp = 12 + hash(col, 1) * 34, off = (t * sp) % 7, base = Math.floor(t * sp / 7);
        for (let r = -1; r < 16; r++) {
          const p = HEX[Math.floor(hash(col, r - base) * 16)], gx = col * 8 + 2, gy = Math.round(r * 7 + off);
          for (let k = 0; k < 15; k++) if (p[k] === '1') R(g, gx + (k % 3), gy + ((k / 3) | 0), 1, 1, hash(col, r - base + 40) > .9 ? C.bh : (gold ? '#7a5200' : C.bd));
        }
      }
      g.globalAlpha = 1;
    }
    const rx = 68 + (1 - slide) * 150 + (glitch ? (hash(Math.floor(t * 12), 4) > .5 ? 2 : -2) : 0), ry = 12, cx = rx + 28, cy = ry + 42;
    // luce che esce dal rack aperto
    if (open > 0) {
      for (let i = 0; i < 14; i++) {
        const a = i * Math.PI * 2 / 14 + t * .25, w = .1 + .03 * Math.sin(t * 2 + i);
        g.fillStyle = `rgba(${pal.glow[0]},${pal.glow[1]},${pal.glow[2]},${(.2 * open * (.55 + .45 * Math.sin(t * 3 + i * 1.7))).toFixed(3)})`;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a - w) * 170, cy + Math.sin(a - w) * 170); g.lineTo(cx + Math.cos(a + w) * 170, cy + Math.sin(a + w) * 170); g.fill();
      }
      for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${pal.glow[0]},${pal.glow[1]},${pal.glow[2]},${(.07 * open).toFixed(3)})`; g.fillRect(rx - 6 - i * 8, ry - 4 - i * 6, 68 + i * 16, 96 + i * 12); }
    }
    R(g, rx - 5, 92, 66, 3, C.ink);
    R(g, rx - 2, ry - 2, 60, 88, pal.fr2); R(g, rx - 1, ry - 1, 58, 86, C.ink);
    // unità dei server dentro il rack
    for (let u = 0; u < 9; u++) {
      const y = ry + 2 + u * 9;
      R(g, rx + 2, y, 52, 7, pal.pn2); R(g, rx + 2, y, 52, 1, pal.fr2);
      for (let k = 0; k < 4; k++) R(g, rx + 4 + k * 8, y + 2, 6, 3, C.ink);
      const on = hash(u, Math.floor(t * (2 + u % 3))) > .45;
      R(g, rx + 46, y + 2, 2, 2, open > .3 ? (on ? C.bh : C.mus) : (on ? C.rh : '#6b1a10'));
      R(g, rx + 50, y + 2, 2, 2, open > .3 ? C.bh : '#6b1a10');
    }
    // porte
    const dw = Math.round(26 * (1 - open));
    if (dw > 0) {
      [[rx, 0], [rx + 56 - dw, 1]].forEach(([dx, right]) => {
        R(g, dx, ry, dw, 84, pal.fr); R(g, dx + 1, ry + 1, dw - 2, 82, pal.pn);
        if (dw > 8) for (let y = ry + 14; y < ry + 82; y += 4) for (let x = dx + 3; x < dx + dw - 3; x += 3) R(g, x, y, 1, 1, C.ink);
        R(g, right ? dx : dx + dw - 1, ry, 1, 84, C.ink);
        if (dw > 5) R(g, right ? dx + 3 : dx + dw - 5, ry + 40, 2, 9, pal.fr2);
      });
      if (open === 0) {   // display con i codici e lucchetto
        R(g, rx + 8, ry + 4, 40, 9, C.ink);
        for (let i = 0; i < 6; i++) {
          const n = dec >= 1 ? 0 : Math.floor(hash(i, Math.floor(t * 14)) * 16), p = HEX[n];
          for (let k = 0; k < 15; k++) if (p[k] === '1') R(g, rx + 10 + i * 6 + (k % 3), ry + 6 + ((k / 3) | 0), 1, 1, dec >= 1 ? C.mus : C.bh);
        }
        const done = dec >= 1, lc = done ? C.mus : pal.lk;
        R(g, rx + 24, ry + 36, 8, 7, lc); R(g, rx + 24, ry + 36, 8, 1, C.bone); R(g, rx + 27, ry + 39, 2, 3, C.ink);
        R(g, rx + 25, ry + 31 - (done ? 3 : 0), 1, 5, C.bone); R(g, rx + 30, ry + 31 - (done ? 3 : 0), 1, 5, done ? C.ink : C.bone); R(g, rx + 25, ry + 30 - (done ? 3 : 0), 6, 1, C.bone);
      }
    }
    if (glitch) for (let i = 0; i < 5; i++) { const y = Math.floor(hash(Math.floor(t * 12), 20 + i) * H); R(g, hash(i, 5) * 60, y, 70 + hash(i, 6) * 90, 2, i % 2 ? C.rh : C.bh); }
    // scintille e bagliore
    if (open > 0) {
      for (let i = 0; i < 18; i++) {
        const sx = cx + (hash(i, 31) - .5) * 120, sy = H - ((t * (14 + hash(i, 32) * 22) + hash(i, 33) * H) % H);
        R(g, sx, sy, hash(i, 34) > .6 ? 2 : 1, hash(i, 34) > .6 ? 2 : 1, hash(i, 35) > .5 ? C.bone : C.mus);
      }
      for (let i = 0; i < 6; i++) R(g, cx - 40 + i * 6, 93 + (i % 2), 52 - i * 2 * (i > 3 ? 1 : 0), 1, 'rgba(255,224,138,.5)');
    }
    const fl = t - T_OPEN;
    if (fl > 0 && fl < .3) { g.globalAlpha = (1 - fl / .3) * .85; R(g, 0, 0, W, H, C.bone); g.globalAlpha = 1; }
    if (t < .25) { g.globalAlpha = 1 - t / .25; R(g, 0, 0, W, H, C.ink); g.globalAlpha = 1; }
  }

  /* ---------- server sequestrato: schermata di ricompensa ---------- */
  const reward = { play(list) {
    list = [].concat(list || []).filter(Boolean);
    if (!Pg.enabled || !list.length) return Promise.resolve();
    // L'XP del profilo include già tutte le ricompense: per ognuna si ricostruisce l'XP a quel punto.
    const total = list.reduce((s, r) => s + r.xp, 0);
    let xpAfter = Pg.state.xp;
    const ends = list.map((r, i) => { const e = xpAfter - list.slice(i + 1).reduce((s, q) => s + q.xp, 0); return e; });
    void total;
    return list.reduce((p, r, i) => p.then(() => one(r, ends[i])), Promise.resolve());
  } };

  function one(res, xpAfter) {
    return new Promise(done => {
      const kind = res.campaign ? 'gold' : res.win ? 'win' : 'loss', gold = kind === 'gold', rack = kind !== 'loss';
      const xpBefore = xpAfter - res.xp, rkB = Pg.rankOf(xpBefore), rkA = Pg.rankOf(xpAfter), rep = Pg.state.rep;
      const nextOf = r => P.RANKS[r + 1];
      const ov = h('div', `rw rw-${kind}`);
      ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.setAttribute('aria-label', gold ? G.t("Server dorato") : res.win ? G.t("Server sequestrato") : G.t("Esperienza sul campo"));
      const starLines = gold
        ? [res.reasons[0], G.t("Server dorato: un oggetto dal pool raro."), (res.unlocks.find(u => u.kind === 'threat') || {}).name || G.t("Tutta Calvera è al sicuro.")]
        : [0, 1, 2].map(i => (i < res.stars ? stripStar(res.reasons[i]) : i === res.stars ? (res.hints[0] || '') : ''));
      const nStars = gold ? 3 : res.win ? res.stars : 0;
      const it = res.item ? P.COSMETICS.find(c => c.k === res.item.k) : null;
      const unlocksOther = res.rankUp ? res.unlocks.filter(u => u.kind !== 'threat' || true) : res.unlocks;
      ov.innerHTML = `<div class="rw-in">
        <p class="rw-kick">${gold ? G.t("Campagna completata") : res.win ? G.t("Server sequestrato") : G.t("Esperienza sul campo")}</p>
        ${rack ? `<div class="rw-stage"><canvas class="px rw-cv" width="192" height="108" aria-hidden="true"></canvas>
          <div class="rw-dec"><span class="rw-decl">${G.t("DECIFRATURA…")}</span><span class="xpbar rw-decbar"><i></i></span></div></div>` : ''}
        ${rack ? `<ol class="rw-stars">${[0, 1, 2].map(i => `<li class="${i < nStars ? 'earn' : 'ghost'}"><span class="st">${i < nStars ? '★' : '☆'}</span><span class="why">${starLines[i] || ''}</span></li>`).join('')}</ol>`
          : `<p class="rw-lossmsg">${res.reasons[0]}</p>`}
        <div class="rw-stats">
          <div class="rw-xp"><span class="rw-badge"></span><div class="rw-xpin">
            <div class="rw-rankn"><b class="rw-rname">${P.RANKS[rkB].n}</b><em>+<span class="rw-xpn">0</span> ${G.t("XP")}</em></div>
            <span class="xpbar"><i></i></span><small class="rw-xpt"></small></div></div>
          <div class="rw-rep">${coinHtml}<span class="rw-repl">${G.t("Reputazione")}</span><b class="rw-repn">${rep - res.reputazione}</b><em class="rw-repp">+${res.reputazione}</em></div>
        </div>
        ${it ? `<div class="rw-itemwrap${it.rare ? ' rare' : ''}"><div class="rw-card"><div class="rw-front"><b>?</b></div>
            <div class="rw-faceb"><span class="rw-prev">${prevHtml(it)}</span><div class="rw-itext"><small>${it.rare ? 'Raro · ' : ''}${kindLabel(it)}</small><b>${it.n}</b>
            <span>${res.item.reason}</span><button type="button" class="btn small rw-equip">${G.t("Equipaggia ora")}</button></div></div></div></div>` : (res.win && !res.item ? `<p class="rw-lossmsg">${res.reasons[res.reasons.length - 1]}</p>` : '')}
        <div class="rw-rank" hidden><div class="rw-rbadge"></div><div class="rw-rtext"><p class="rw-ru">${G.t("RANK UP")}</p>
          <p class="rw-rto">${res.rankUp ? res.rankUp.from : ''} <span>→</span> <b>${res.rankUp ? res.rankUp.to : ''}</b></p>
          <p class="rw-rwhy">${res.rankUp ? res.rankUp.reason : ''}</p></div></div>
        ${unlocksOther.length ? `<ul class="rw-unl" hidden>${unlocksOther.map(u => `<li><b>${G.t("Sbloccato")}</b> ${u.name}<span>${u.reason}</span></li>`).join('')}</ul>` : ''}
        <button type="button" class="btn primary rw-go" hidden>${G.t("Continua")}</button>
        <p class="rw-hint">${G.t("{0} per saltare", [U.tap])}</p></div>`;
      document.body.appendChild(ov);
      layer(true, ov);
      const q = s => ov.querySelector(s);
      const cv = q('.rw-cv'), g = cv && cv.getContext('2d'), decl = q('.rw-decl'), decbar = q('.rw-decbar i');
      const bar = q('.rw-xp .xpbar i'), xpn = q('.rw-xpn'), repn = q('.rw-repn'), rname = q('.rw-rname'), xpt = q('.rw-xpt'), bslot = q('.rw-badge');
      const stars = [...ov.querySelectorAll('.rw-stars li')], card = q('.rw-card'), rankBox = q('.rw-rank'), unl = q('.rw-unl'), go = q('.rw-go'), hint = q('.rw-hint');
      let T0 = performance.now(), raf = 0, last = 0, skipped = false, finished = false, closed = false, ivs = [];
      const wakers = [];
      const nap = ms => new Promise(r => { if (skipped) return r(); const to = setTimeout(fin, ms); function fin() { clearTimeout(to); r(); } wakers.push(fin); });
      const setBadge = r => { bslot.innerHTML = ''; bslot.appendChild(badge(r, 44)); };
      const setBar = (p, ms) => { bar.style.transition = ms ? `transform ${ms}ms cubic-bezier(.2,.8,.2,1)` : 'none'; bar.style.transform = `scaleX(${clamp(p, 0, 1)})`; };
      const xpText = (xp, r) => { xpt.textContent = nextOf(r) ? G.t("{0} / {1} XP · prossimo grado: {2}", [xp, nextOf(r).xp, nextOf(r).n]) : G.t("{0} XP · grado massimo", [xp]); };
      setBadge(rkB); setBar(segPct(xpBefore, rkB)); xpText(xpBefore, rkB);
      if (it) { const eq = q('.rw-equip'); eq.addEventListener('click', e => { e.stopPropagation(); if (Pg.equip(it.kind, it.k)) { eq.textContent = G.t("Equipaggiato"); eq.disabled = true; blip(660, .08, 'square', .04); } }); }

      function frame(ms) {
        if (closed) return;
        if (ms - last >= 48) {
          last = ms; const t = (performance.now() - T0) / 1000;
          if (g) {
            drawRack(g, t, gold);
            const p = decProgress(t);
            decbar.style.transform = `scaleX(${p})`;
            decl.textContent = p >= 1 ? G.t("SERVER APERTO") : t < T_DEC0 ? 'CONNESSIONE…' : `DECIFRATURA… ${Math.round(p * 100)}%`;
            if (p >= 1) ov.classList.add('dec-ok');
          }
        }
        raf = requestAnimationFrame(frame);
      }
      if (g) { if (calm) { T0 = performance.now() - 20000; drawRack(g, 20, gold); } else raf = requestAnimationFrame(frame); }

      const showStats = () => { ov.classList.add('stats-on'); };
      function finalize() {
        if (finished) return; finished = true; skipped = true;
        wakers.splice(0).forEach(f => f()); ivs.forEach(clearInterval);
        ov.classList.add('final', 'stats-on', 'no-anim');
        if (g) { T0 = performance.now() - 20000; drawRack(g, 20, gold); decbar.style.transform = 'scaleX(1)'; decl.textContent = G.t("SERVER APERTO"); ov.classList.add('dec-ok'); if (calm) cancelAnimationFrame(raf); }
        stars.forEach(s => s.classList.add('on'));
        setBadge(rkA); setBar(segPct(xpAfter, rkA)); xpText(xpAfter, rkA);
        xpn.textContent = res.xp; repn.textContent = rep; rname.textContent = P.RANKS[rkA].n;
        if (card) card.classList.add('flip');
        if (rankBox && res.rankUp) { rankBox.hidden = false; rankBox.classList.add('in'); const rb = q('.rw-rbadge'); if (!rb.firstChild) rb.appendChild(badge(rkA, 96)); }
        if (unl) unl.hidden = false;
        go.hidden = false; hint.hidden = true; ov.dataset.final = '1';
        if (!AUTO) try { go.focus({ preventScroll: true }); } catch (e) { /* focus non disponibile */ }
      }
      function close() {
        if (closed) return; closed = true; cancelAnimationFrame(raf); ivs.forEach(clearInterval);
        document.removeEventListener('keydown', onKey, true);
        res.shown = true;
        ov.classList.add('out');
        setTimeout(() => { ov.remove(); layer(false, ov); done(); }, calm ? 0 : 180);
      }
      function onKey(e) {
        if (!['Enter', ' ', 'Escape'].includes(e.key)) return;
        e.preventDefault(); e.stopPropagation();
        if (!finished) finalize(); else if (e.key !== ' ' || true) close();
      }
      document.addEventListener('keydown', onKey, true);
      ov.addEventListener('click', e => { if (!finished) finalize(); else if (e.target === go) close(); });

      const fxAt = (el, o) => { if (el && G.fx) G.fx.burst(el, o); };
      async function main() {
        if (calm || AUTO) {
          finalize();
          if (AUTO && !STOP_REWARD) { await pause(60); close(); }
          return;
        }
        if (rack) {
          blip(110, .22, 'square', .05);
          ivs.push(setInterval(() => { const t = (performance.now() - T0) / 1000; if (t > T_DEC0 && t < T_DEC1) blip(240 + Math.random() * 700, .035, 'square', .018); }, 85));
          await nap(T_OPEN * 1000); ivs.forEach(clearInterval);
          if (skipped) return;
          A.boom(); [392, 523, 659, 784, 1047].forEach((f, i) => setTimeout(() => !skipped && blip(f, .12, 'triangle', .04), 80 + i * 70));
          ov.classList.add('burst');
          fxAt(q('.rw-stage'), { n: 46, speed: 330, colors: gold ? ['#ffb000', '#ffe08a', '#e4ebec'] : ['#ffb000', '#6fa8ff', '#e4ebec', '#ee4f3a'], gravity: 380 });
          await nap(650);
        } else { await nap(250); }
        if (skipped) return;
        for (let i = 0; i < nStars; i++) {
          stars[i].classList.add('on'); blip([523, 659, 784][i], .16, 'square', .05);
          fxAt(stars[i].querySelector('.st'), { n: 14, speed: 170, colors: ['#ffb000', '#e4ebec'], up: true });
          await nap(380); if (skipped) return;
        }
        if (nStars) stars.forEach(s => s.classList.add('on'));
        showStats(); await nap(180); if (skipped) return;
        // XP: la barra si riempie; con un nuovo grado arriva in fondo, il distintivo cambia e riparte
        const xpMs = 900;
        U.countTo(xpn, res.xp, xpMs);
        ivs.push(setInterval(() => blip(700 + Math.random() * 200, .02, 'square', .012), 70));
        if (rkA > rkB) {
          setBar(1, 600); await nap(650); if (skipped) return;
          ivs.forEach(clearInterval);
          setBadge(rkA); rname.textContent = P.RANKS[rkA].n; bslot.classList.add('rwstamp');
          fxAt(bslot, { n: 24, speed: 240, colors: ['#ffb000', '#e4ebec', '#6fa8ff'] });
          [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => !skipped && blip(f, .14, 'square', .05), i * 90));
          setBar(0); await nap(80); if (skipped) return;
          setBar(segPct(xpAfter, rkA), 500); xpText(xpAfter, rkA); await nap(550);
        } else {
          setBar(segPct(xpAfter, rkA), xpMs); xpText(xpAfter, rkA); await nap(xpMs);
          ivs.forEach(clearInterval);
        }
        if (skipped) return;
        // Reputazione: monete dallo schermo al contatore
        const n = Math.min(8, Math.max(1, res.reputazione));
        flyCoins(q('.rw-stage') || q('.rw-xp'), q('.rw-rep .coin'), n);
        for (let i = 0; i < n; i++) setTimeout(() => !skipped && blip(988 + i * 40, .06, 'square', .035), 380 + i * 70);
        await nap(480 + n * 70); if (skipped) return;
        U.countTo(repn, rep, 400); ov.classList.add('rep-pop'); await nap(450); if (skipped) return;
        if (it) {
          card.classList.add('flip'); blip(880, .1, 'triangle', .05); setTimeout(() => !skipped && blip(1175, .14, 'triangle', .05), 160);
          await nap(650); if (skipped) return;
          fxAt(q('.rw-itemwrap'), { n: it.rare ? 34 : 18, speed: 220, colors: it.rare ? ['#ffb000', '#ffe08a', '#e4ebec'] : ['#6fa8ff', '#e4ebec'] });
        }
        if (res.rankUp) {
          rankBox.hidden = false; rankBox.classList.add('in'); const rb = q('.rw-rbadge'); rb.appendChild(badge(rkA, 96));
          try { rankBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* ok */ }
          A.boom(); fxAt(rb, { n: 40, speed: 300, colors: ['#ffb000', '#e4ebec', '#ee4f3a', '#6fa8ff'] });
          await nap(900); if (skipped) return;
        }
        if (unl) { unl.hidden = false; await nap(200); }
        if (!skipped) finalize();
      }
      main();
    });
  }
  U.reward = reward;
  G.ui.reward = reward;
  // Nel resoconto di fine missione la ricompensa non si anticipa: il riepilogo testuale compare solo dopo la schermata animata.
  Pg.serverHtml = res => {
    if (!res || !res.shown) return '';
    const st = n => '★'.repeat(n);
    const head = res.campaign ? G.t("Server dorato") : res.win ? G.t("Server sequestrato {0}", [st(res.stars)]) : G.t("Esperienza sul campo");
    return `<div class="serverbox"><h3>${head}</h3><p>${G.t("+{0} XP · +{1} Reputazione{2}{3}", [res.xp, res.reputazione, res.item ? ` ${G.t("· Oggetto: {0}", [res.item.n])}` : '', res.rankUp ? ` ${G.t("· Nuovo grado: {0}", [res.rankUp.to])}` : ''])}</p></div>`;
  };

  /* ---------- Quartier generale: sezione dell'edificio su canvas 256x152 ---------- */
  const RW = 58, RH = 54, HW = 256, HH = 152;
  const roomPos = i => ({ x: 10 + (i % 4) * 60, y: 26 + ((i / 4) | 0) * 56 });
  function lineR(r, x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) r(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, c);
  }
  function scaffold(r) {
    const m = '#a86e00';
    for (let x = 2; x < RW; x += 14) r(x, 0, 2, RH, m);
    for (let y = 8; y < RH; y += 18) r(0, y, RW, 2, m);
    for (let x = 4; x < RW - 14; x += 14) { lineR(r, x, 10, x + 14, 26, '#7a5200'); lineR(r, x + 14, 28, x, 44, '#7a5200'); }
    for (let x = 4; x < RW; x += 14) r(x - 1, 8, 4, 1, C.mus);
  }
  function person(r, x, y, col, t, typing, seed) {
    r(x, y, 4, 4, C.mut); r(x, y, 4, 1, C.ink); r(x - 1, y + 4, 6, 7, col);
    if (typing) r(x + 5, y + 7 + (Math.floor(t * 7 + seed) % 2), 2, 1, C.mut);
  }
  const PCOL = [C.red, C.blue, C.bone, C.bd, C.mus];
  const SCREEN = (r, x, y, w, hh, t, seed, cols) => {
    r(x, y, w, hh, C.ink); r(x - 1, y - 1, w + 2, 1, C.mut); r(x - 1, y + hh, w + 2, 1, C.mud);
    const bars = Math.floor((w - 2) / 2), fl = hash(seed, Math.floor(t * 4)) > .93;
    for (let b = 0; b < bars; b++) {
      const bh = 1 + Math.floor(hash(seed * 7 + b, Math.floor(t * (1.5 + b % 3))) * (hh - 2));
      r(x + 1 + b * 2, y + hh - 1 - bh, 1, bh, fl ? C.mud : cols[b % cols.length]);
    }
  };
  // Disegna una stanza al livello L (0 = non costruita) con le coordinate locali 0..58 x 0..54.
  function room(g, key, L, t, ox, oy) {
    const r = (x, y, w, hh, c) => R(g, ox + x, oy + y, w, hh, c);
    if (L === 0) {
      r(0, 0, RW, RH, '#08111b');
      for (let x = 0; x < RW; x += 6) r(x, RH - 5, 3, 1, C.felt2);
      r(8, 14, 42, 24, C.felt); r(9, 15, 40, 22, '#0b1a28');
      for (let i = 0; i < 6; i++) { r(10 + i * 7, 16, 4, 1, C.bd); r(10, 18 + i * 3, 3, 1, C.bd); }
      scaffold(r);
      return;
    }
    r(0, 0, RW, RH, '#13304a'); r(0, 0, RW, 2, C.ink); r(0, RH - 6, RW, 6, C.floor); r(0, RH - 6, RW, 1, C.mud);
    r(RW / 2 - 7, 2, 14, 1, hash(1, Math.floor(t * 2)) > .96 ? C.mud : C.bone);
    for (let y = 8; y < RH - 8; y += 10) r(0, y, RW, 1, '#17395a');
    if (key === 'soc') {
      if (L >= 3) { r(5, 4, 48, 12, C.ink); r(4, 3, 50, 1, C.mut); let py = 10; for (let x = 0; x < 46; x++) { const ny = 5 + Math.round(3 + 3 * Math.sin((x + t * 18) * .35 + Math.sin(x * .13) * 2)); r(6 + x, ny, 1, 1, C.bh); py = ny; } void py; }
      else r(RW / 2 - 4, 6, 8, 5, C.ink);
      const n = Math.min(4, L + 1);
      for (let i = 0; i < Math.min(3, L); i++) person(r, 5 + [0, 2, 3][i] * 13 + 3, 17, PCOL[(i + 2) % 5], t, true, i);
      for (let i = 0; i < n; i++) SCREEN(r, 3 + i * 13, 26, 11, 8, t, 11 + i, [C.bh, C.mus, C.bh, C.rh]);
      r(2, 36, 54, 3, C.mud); r(4, 39, 2, 9, C.mud); r(50, 39, 2, 9, C.mud);
    } else if (key === 'backup') {
      const n = L + 1;
      for (let i = 0; i < n; i++) {
        const x = 3 + i * 14; r(x, 9, 11, 35, C.ink); r(x, 9, 11, 1, C.mut);
        for (let u = 0; u < 8; u++) {
          const y = 11 + u * 4; r(x + 1, y, 9, 3, '#243f56');
          r(x + 2, y + 1, 4, 1, C.ink); r(x + 8, y + 1, 1, 1, hash(i * 8 + u, Math.floor(t * (1.5 + u % 3))) > .45 ? C.bh : C.rh);
        }
      }
      for (let k = 0; k < 4; k++) r(2 + hash(k, 3) * 50, 44 + Math.floor(t * 8 + k * 3) % 3, 1, 1, C.bh);
      if (L >= 3) { r(RW - 14, 3, 11, 6, C.mus); r(RW - 12, 0, 1, 3, C.bone); r(RW - 5, 0, 1, 3, C.bone); r(RW - 12, 0, 8, 1, C.bone); r(RW - 9, 5, 2, 2, C.ink); }
      lineR(r, 0, 46, 20, 46, C.mud); lineR(r, 30, 47, 58, 47, C.mud);
    } else if (key === 'budget') {
      const nb = 3 + L;
      r(3, 4, 26, 22, C.bone); r(3, 4, 26, 1, C.mut); r(3, 25, 26, 1, C.mut);
      for (let b = 0; b < nb; b++) { const bh = 3 + Math.round((b + 1) * (L + 1.5) * 1.1); r(5 + b * (nb > 4 ? 4 : 5), 24 - Math.min(bh, 18), 3, Math.min(bh, 18), b === nb - 1 ? C.mus : C.blue); }
      lineR(r, 5, 22, 5 + nb * 4, 8, C.rh); r(5 + nb * 4 - 1, 6, 3, 3, C.rh);
      for (let i = 0; i < L + 1; i++) { const x = 6 + i * 6, hh = 3 + i * 2; r(x, 36 - hh, 5, hh, C.mus); for (let y = 36 - hh + 1; y < 36; y += 2) r(x, y, 5, 1, '#a86e00'); if (hash(i, Math.floor(t * 3)) > .8) r(x + 1, 36 - hh - 2, 1, 1, C.bone); }
      person(r, 40, 22, PCOL[1], t, true, 3); r(36, 28, 8, 5, C.ink); r(37, 29, 6, 3, hash(5, Math.floor(t * 3)) > .5 ? C.bh : C.bd);
      r(2, 36, 54, 3, C.mud); r(4, 39, 2, 9, C.mud); r(50, 39, 2, 9, C.mud);
    } else if (key === 'train') {
      r(10, 4, 38, 17, C.bone); r(10, 4, 38, 1, C.mut); r(9, 3, 40, 1, C.ink);
      r(13, 7, 14, 1, C.bd); r(13, 10, 20, 1, C.mud); r(13, 13, 16, 1, C.mud);
      if (L >= 2) for (let b = 0; b < 4; b++) r(34 + b * 3, 18 - (b + 1) * 2, 2, (b + 1) * 2, C.red);
      person(r, 3, 24, C.red, t, false, 1); r(8, 26, 1, 6 + Math.floor(t * 2) % 2, C.mut);
      const rows = L === 1 ? [[3]] : L === 2 ? [[3], [3]] : [[4], [4]];
      let sx = 0; void sx;
      const heads = L === 1 ? 3 : L === 2 ? 5 : 8;
      for (let i = 0; i < heads; i++) {
        const row = i < Math.ceil(heads / 2) && heads > 3 ? 0 : (heads > 3 ? 1 : 0), idx = heads > 3 ? (row ? i - Math.ceil(heads / 2) : i) : i;
        const x = 14 + idx * 10 + (row ? 4 : 0), y = row ? 41 : 33;
        r(x, y, 4, 4, C.mut); r(x, y, 4, 1, C.ink); r(x - 1, y + 4, 6, 3, PCOL[(i + 1) % 5]);
        if (hash(i, Math.floor(t * .8)) > .86) r(x + 4, y - 3, 1, 4, C.mut);
      }
      void rows;
      r(10, 46, 46, 2, C.mud);
    } else if (key === 'intel') {
      r(2, 3, 36, 27, '#1d4a63'); r(2, 3, 36, 1, C.mut); r(2, 29, 36, 1, C.ink);
      [[6, 8, 10, 6], [20, 6, 12, 8], [10, 18, 8, 6], [24, 19, 10, 7]].forEach(b => r(b[0], b[1], b[2], b[3], C.mud));
      const pins = [[8, 10], [26, 10], [13, 21], [29, 22], [18, 14]].slice(0, L + 2);
      pins.forEach((p, i) => { if (i) lineR(r, pins[i - 1][0], pins[i - 1][1], p[0], p[1], C.rh); });
      pins.forEach((p, i) => r(p[0] - 1, p[1] - 1, 3, 3, hash(i, Math.floor(t * 2)) > .5 ? C.rh : C.mus));
      const a = t * 2.4; lineR(r, 38 - 9, 18, Math.round(29 + Math.cos(a) * 8), Math.round(18 + Math.sin(a) * 8), '#6fa8ff');
      if (L >= 3) { r(40, 6, 7, 7, C.mus); r(41, 7, 5, 5, C.bh); r(46, 13, 3, 3, C.mus); }
      person(r, 45, 20, PCOL[3], t, true, 5); SCREEN(r, 40, 28, 14, 8, t, 30, [C.bh, C.mus]);
      if (L >= 2) SCREEN(r, 20, 36, 12, 7, t, 31, [C.rh, C.bh]);
      r(2, 36, 54, 3, C.mud); r(4, 39, 2, 9, C.mud); r(50, 39, 2, 9, C.mud);
    } else if (key === 'harden') {
      drawBadge(g, 1 + L * 2 > 7 ? 7 : 1 + L * 2, ox + 21, oy + 3);
      r(2, 38, 54, 3, C.mud); r(4, 41, 2, 7, C.mud); r(50, 41, 2, 7, C.mud);
      for (let i = 0; i < L + 1; i++) {
        const x = 4 + i * 11; r(x, 24, 9, 14, C.ink); r(x, 24, 9, 1, C.mut);
        for (let u = 0; u < 3; u++) { r(x + 1, 26 + u * 4, 7, 2, '#243f56'); r(x + 6, 26 + u * 4, 1, 1, hash(i * 3 + u, Math.floor(t * 2)) > .4 ? C.bh : C.rh); }
      }
      r(46, 30, 6, 8, C.bh); r(48, 27, 2, 3, C.bh); r(46, 33, 6, 1, C.bone);
      for (let k = 0; k < 2; k++) r(47 + k * 2, 36 - Math.floor((t * 6 + k * 3) % 8), 1, 1, C.bone);
      r(40, 32, 5, 6, C.rh); r(41, 29, 3, 3, C.rh);
    } else if (key === 'crisis') {
      r(3, 3, 52, 18, C.ink); r(3, 3, 52, 1, C.mut);
      SCREEN(r, 5, 6, 14, 12, t, 41, [C.bh, C.mus]); SCREEN(r, 39, 6, 14, 12, t, 42, [C.rh, C.bh]);
      const blink = Math.floor(t * 2.5) % 2;
      r(26, 7, 6, 1, blink ? C.rh : C.mus); r(25, 8, 8, 1, blink ? C.rh : C.mus); r(24, 9, 10, 8, blink ? C.rh : '#6b1a10'); r(28, 10, 2, 4, C.bone); r(28, 15, 2, 1, C.bone);
      for (let i = 0; i < 4; i++) { const x = 8 + i * 11; person(r, x, 27, PCOL[i], t, i % 2 === 0, i); }
      r(5, 37, 48, 4, C.mud); r(8, 41, 42, 2, C.bd); r(12, 43, 2, 5, C.mud); r(44, 43, 2, 5, C.mud);
      const bc = Math.floor(t * 3) % 2 ? C.rh : '#6b1a10'; r(52, 22, 4, 4, bc); r(51, 21, 6, 1, C.mut);
    } else if (key === 'isac') {
      const N = [[29, 8], [47, 20], [40, 38], [15, 38], [9, 20]], hub = [29, 24];
      const n = L + 2;
      for (let i = 0; i < n; i++) {
        lineR(r, hub[0], hub[1], N[i][0], N[i][1], C.mud);
        const k = (t * .7 + i * .31) % 1; r(Math.round(lerp(hub[0], N[i][0], k)), Math.round(lerp(hub[1], N[i][1], k)), 2, 2, C.bh);
      }
      for (let i = 0; i < n; i++) { r(N[i][0] - 3, N[i][1] - 3, 7, 7, C.ink); r(N[i][0] - 2, N[i][1] - 2, 5, 5, C.bh); r(N[i][0] - 1, N[i][1] - 1, 3, 1, C.bone); }
      r(hub[0] - 4, hub[1] - 4, 9, 9, C.ink); r(hub[0] - 3, hub[1] - 3, 7, 7, hash(2, Math.floor(t * 2)) > .5 ? C.mus : '#ffe08a');
      r(RW - 8, 4, 4, 4, C.mut); lineR(r, RW - 6, 8, RW - 6, 14, C.mut); r(RW - 10, 14, 8, 1, C.mut);
    }
  }

  // Animazione di costruzione di una stanza: ponteggi, mattoni che cadono, cavi, luci.
  function roomBuild(g, key, Lold, Lnew, t, ox, oy, p) {
    room(g, key, Lold, t, ox, oy);
    const rev = Math.floor(clamp((p - .1) / .45, 0, 1) * (RH / 3)) * 3, r = (x, y, w, hh, c) => R(g, ox + x, oy + y, w, hh, c);
    g.save(); g.beginPath(); g.rect(ox, oy + RH - rev, RW, rev); g.clip(); room(g, key, Lnew, t, ox, oy); g.restore();
    if (rev < RH && p > .1) {
      for (let b = 0; b < 10; b++) {
        const ph = (p * 3.2 + b * .37) % 1, bx = hash(b, 7) * (RW - 8), by = lerp(-4, RH - rev - 3, ph * ph);
        if (by < RH - rev - 1) { r(bx, by, 7, 3, C.red); r(bx, by, 7, 1, C.rh); }
      }
      r(0, RH - rev, RW, 1, C.mus);
    }
    const sa = p < .12 ? p / .12 : p > .8 ? 1 - (p - .8) / .15 : 1;
    if (sa > 0) { g.globalAlpha = clamp(sa, 0, 1); scaffold(r); g.globalAlpha = 1; }
    if (p > .55 && p < .9) {
      const q = clamp((p - .55) / .3, 0, 1);
      [12, 24, 40].forEach((y, i) => { const w = Math.round(q * RW / 2); r(0, y + i, w, 1, C.bh); r(RW - w, y + i, w, 1, C.bh); r(Math.round(w * ((t * 3 + i) % 1)), y + i - 1, 2, 3, C.bone); });
    }
    if (p > .84) { g.globalAlpha = clamp((1 - (p - .84) / .16) * .7, 0, 1); r(0, 0, RW, RH, C.bone); g.globalAlpha = 1; }
  }

  function drawHQ(g, t, v) {
    R(g, 0, 0, HW, HH, '#07101a');
    for (let i = 0; i < 30; i++) { const tw = hash(i, Math.floor(t * .6)) > .35; if (tw) R(g, hash(i, 1) * HW, hash(i, 2) * 18, 1, 1, i % 5 ? C.mud : C.bone); }
    g.fillStyle = C.bone; g.beginPath(); g.arc(232, 12, 6, 0, 7); g.fill(); g.fillStyle = '#07101a'; g.beginPath(); g.arc(235, 10, 5.5, 0, 7); g.fill();
    // edificio
    R(g, 4, 20, 248, 120, C.mud); R(g, 6, 22, 244, 116, C.felt2); R(g, 4, 18, 248, 3, C.mut); R(g, 4, 20, 248, 1, C.ink);
    R(g, 38, 4, 2, 15, C.mut); R(g, 37, 3, 4, 2, hash(1, Math.floor(t * 1.3)) > .4 ? C.rh : '#6b1a10');
    R(g, 214, 8, 2, 11, C.mut); R(g, 210, 6, 10, 2, C.mud); R(g, 212, 4, 6, 2, C.mut);
    R(g, 98, 3, 60, 14, C.ink); R(g, 99, 4, 58, 1, C.mut); R(g, 99, 16, 58, 1, C.mud); txt(g, 109, 5, 'SCUDO', C.mus, 2);
    P.HQ.forEach((hq, i) => {
      const L = v.levels[hq.k] | 0, ps = roomPos(i), an = v.anim && v.anim.i === i ? v.anim : null;
      if (an) roomBuild(g, hq.k, an.Lold, an.Lnew, t, ps.x, ps.y, clamp((performance.now() - an.t0) / an.dur, 0, 1));
      else room(g, hq.k, L, t, ps.x, ps.y);
      // livelli e marcatori
      for (let k = 0; k < hq.lv.length; k++) R(g, ps.x + RW - 4 - (hq.lv.length - 1 - k) * 4, ps.y + RH - 4, 3, 3, k < (an ? an.Lnew : L) ? C.mus : '#3c505d');
      if (v.afford[hq.k] && !an) { const b = Math.floor(t * 3) % 2; R(g, ps.x + RW - 9, ps.y + 3 + b, 5, 1, C.mus); R(g, ps.x + RW - 8, ps.y + 4 + b, 3, 1, C.mus); R(g, ps.x + RW - 7, ps.y + 5 + b, 1, 1, C.mus); R(g, ps.x + RW - 7, ps.y + 7 + b, 1, 3, C.mus); }
    });
    if (v.sel != null) {
      const ps = roomPos(v.sel), c = Math.floor(t * 2.5) % 2 ? C.mus : C.bone;
      R(g, ps.x - 1, ps.y - 1, RW + 2, 1, c); R(g, ps.x - 1, ps.y + RH, RW + 2, 1, c); R(g, ps.x - 1, ps.y - 1, 1, RH + 2, c); R(g, ps.x + RW, ps.y - 1, 1, RH + 2, c);
    }
    R(g, 0, 140, HW, 12, C.floor); R(g, 0, 140, HW, 1, C.mud);
    for (let x = 0; x < HW; x += 24) R(g, x + 4, 146, 10, 1, C.felt2);
    const cx = ((t * 14) % 300) - 20; R(g, cx, 142, 14, 4, C.red); R(g, cx + 3, 140, 7, 3, C.rh); R(g, cx + 3, 141, 3, 2, C.bh); R(g, cx + 1, 146, 3, 2, C.ink); R(g, cx + 10, 146, 3, 2, C.ink);
  }

  /* ---------- schermata del Quartier generale ---------- */
  function openHQ() {
    if (!Pg.enabled || document.querySelector('.hq')) return;
    const ov = h('div', 'pg-screen hq'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', G.t("Quartier generale"));
    ov.innerHTML = `<div class="pg-in"><header class="pg-top"><button type="button" class="btn small pg-back">${G.t("‹ Indietro")}</button>
      <div class="pg-title"><p class="kicker">${G.t("Scudo · sede centrale")}</p><h2>${G.t("Quartier generale")}</h2></div>
      <div class="hq-rep" title="${G.t("Reputazione")}">${coinHtml}<b class="hq-repn">0</b><span>${G.t("Reputazione")}</span></div></header>
      <div class="hq-body"><div class="hq-view"><canvas class="px hq-cv" width="${HW}" height="${HH}" aria-hidden="true"></canvas><div class="hq-plus" hidden></div></div>
        <aside class="hq-panel" aria-live="polite"></aside></div>
      <div class="hq-rooms" role="group" aria-label="${G.t("Stanze")}"></div>
      <footer class="hq-foot"></footer></div>`;
    document.body.appendChild(ov); layer(true, ov);
    const q = s => ov.querySelector(s), cv = q('.hq-cv'), g = cv.getContext('2d'), panel = q('.hq-panel'), foot = q('.hq-foot'), repn = q('.hq-repn'), view = q('.hq-view'), plus = q('.hq-plus');
    let list = Pg.hqList(), sel = Math.max(0, list.findIndex(x => x.canBuy)), anim = null, busy = false, raf = 0, last = 0, closed = false, confirmReset = false, note = '';
    const levels = () => { const o = {}; list.forEach(x => { o[x.k] = x.level; }); return o; };
    const afford = () => { const o = {}; list.forEach(x => { o[x.k] = x.canBuy; }); return o; };
    repn.textContent = Pg.state.rep;

    function paint(force) {
      const t = calm ? 0 : performance.now() / 1000;
      drawHQ(g, t, { sel, levels: levels(), afford: afford(), anim });
      void force;
    }
    function frame(ms) {
      if (closed) return;
      if (ms - last >= (anim ? 33 : 66)) { last = ms; paint(); }
      raf = requestAnimationFrame(frame);
    }
    if (calm) paint(); else raf = requestAnimationFrame(frame);

    function renderPanel() {
      const x = list[sel], st = Pg.state, pips = Array.from({ length: x.max }, (_, i) => `<i class="${i < x.level ? 'on' : ''}"></i>`).join('');
      const need = x.next ? Math.max(0, x.next.cost - st.rep) : 0;
      panel.innerHTML = `<p class="kicker">${x.room} · ${x.level ? G.t("livello {0} di {1}", [x.level, x.max]) : G.t("da costruire")}</p><h3>${x.n}</h3>
        <div class="lvpips" aria-hidden="true">${pips}</div>
        <p class="real"><b>${G.t("Nella realtà.")}</b> ${x.real}</p>
        <p class="now">${x.now ? `<b>${G.t("Ora.")}</b> ${x.now}` : `<b>${G.t("Ora.")}</b> ${G.t("Stanza non ancora costruita: nessun effetto.")}`}</p>
        ${x.next ? `<p class="nxt"><b>${x.level ? G.t("Prossimo livello") : G.t("Primo livello")}.</b> ${x.next.e}</p>
          <button type="button" class="btn primary hq-buy"${x.canBuy && !busy ? '' : ' disabled'}>${x.level ? G.t("Potenzia") : G.t("Costruisci")} · ${coinHtml} ${x.next.cost}</button>
          ${x.canBuy ? '' : `<p class="hq-need">${need ? G.t("Mancano {0} Reputazione.", [need]) : ''}</p>`}` : `<p class="nxt"><b>${G.t("Livello massimo.")}</b> ${G.t("Questa stanza è completa.")}</p>`}
        <p class="hq-msg">${note}</p>
        <p class="hq-how">${G.t("Si guadagna giocando: 1 Reputazione per ogni stella del server, 1 per una missione persa, 2 per una campagna completata. I potenziamenti valgono dalla prossima campagna.")}</p>`;
      const b = panel.querySelector('.hq-buy'); if (b) b.addEventListener('click', buy);
      ov.querySelectorAll('.hq-rooms button').forEach((bt, i) => { bt.classList.toggle('sel', i === sel); bt.setAttribute('aria-pressed', String(i === sel)); bt.classList.toggle('can', list[i].canBuy); });
    }
    function renderRooms() {
      const box = q('.hq-rooms'); box.innerHTML = '';
      list.forEach((x, i) => {
        const b = h('button', 'hq-chip', `<span>${x.room}</span><em>${x.level}/${x.max}</em>`); b.type = 'button';
        b.addEventListener('click', () => { if (busy) return; sel = i; note = ''; blip(520, .05, 'square', .03); renderPanel(); paint(); });
        box.appendChild(b);
      });
    }
    function renderFoot() {
      const on = Pg.state.settings.hqEnabled;
      if (confirmReset) {
        foot.innerHTML = `<p class="note"><strong>${G.t("Azzerare il profilo?")}</strong> ${G.t("Grado, XP, Reputazione, Quartier generale e cosmetici tornano allo stato iniziale. Non si può annullare. La campagna salvata non cambia.")}</p>
          <button type="button" class="btn primary" data-a="no">${G.t("Annulla")}</button><button type="button" class="btn" data-a="yes">${G.t("Sì, azzera il profilo")}</button>`;
      } else {
        foot.innerHTML = `<button type="button" class="btn" data-a="tog" aria-pressed="${on}">${G.t("Quartier generale {0}", [on ? G.t("attivo") : G.t("spento")])}</button>
          <small>${on ? G.t("I potenziamenti valgono nella prossima campagna.") : G.t("Spento: la prossima campagna parte senza potenziamenti.")}</small>
          <button type="button" class="btn" data-a="pf">${G.t("Profilo e carriera")}</button><button type="button" class="btn small" data-a="rst">${G.t("Azzera profilo")}</button>`;
      }
      foot.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => {
        const a = b.dataset.a;
        if (a === 'tog') { Pg.setHq(!Pg.state.settings.hqEnabled); blip(500, .06, 'square', .03); }
        else if (a === 'rst') confirmReset = true;
        else if (a === 'no') confirmReset = false;
        else if (a === 'yes') { Pg.reset(); confirmReset = false; list = Pg.hqList(); sel = 0; note = G.t("Profilo azzerato."); repn.textContent = Pg.state.rep; renderPanel(); paint(); }
        else if (a === 'pf') { closeHQ(); return openProfile(); }
        renderFoot();
      }));
    }
    function floatLabel(text, i) {
      const ps = roomPos(i);
      plus.hidden = false; plus.textContent = '+ ' + text;
      plus.style.left = ((ps.x + RW / 2) / HW * 100) + '%'; plus.style.top = ((ps.y + 6) / HH * 100) + '%';
      plus.classList.remove('go'); void plus.offsetWidth; plus.classList.add('go');
    }
    function buy() {
      if (busy) return;
      const i = sel, x = list[i], label = x.next && x.next.e, ps = roomPos(i);
      const res = Pg.buyHQ(x.k);
      if (!res.ok) { note = res.reason; blip(160, .12, 'sawtooth', .04); renderPanel(); return; }
      const cr = cv.getBoundingClientRect(), target = { x: cr.left + (ps.x + RW / 2) / HW * cr.width, y: cr.top + (ps.y + RH / 2) / HH * cr.height };
      flyCoins(repn, target, Math.min(8, Math.max(3, res.cost)));
      list = Pg.hqList(); note = ''; U.countTo(repn, Pg.state.rep, 500);
      if (calm) { note = G.t("{0}, livello {1}: {2}", [x.n, res.level, label]); floatLabel(label, i); renderPanel(); renderRooms(); paint(); renderPanel(); return; }
      busy = true; const dur = 2600;
      anim = { i, Lold: res.level - 1, Lnew: res.level, t0: performance.now(), dur };
      renderPanel();
      [0, 1, 2, 3, 4].forEach(k => setTimeout(() => blip(150 + k * 22, .05, 'square', .04), 300 + k * 230));
      [60, 520].forEach(ms => setTimeout(() => blip(330, .05, 'triangle', .03), ms));
      setTimeout(() => { blip(740, .08, 'square', .04); blip(988, .1, 'square', .03); }, dur * .62);
      setTimeout(() => {
        if (closed) return;
        A.boom(); [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => blip(f, .14, 'triangle', .045), k * 80));
        const c = cv.getBoundingClientRect(); G.fx.burst([c.left + (ps.x + RW / 2) / HW * c.width, c.top + (ps.y + RH / 2) / HH * c.height], { n: 36, speed: 260, colors: ['#ffb000', '#e4ebec', '#6fa8ff'] });
        floatLabel(label, i);
      }, dur * .85);
      setTimeout(() => { anim = null; busy = false; note = G.t("{0}, livello {1}: {2}", [x.n, res.level, label]); renderRooms(); renderPanel(); paint(); }, dur + 60);
    }
    cv.addEventListener('click', e => {
      if (busy) return;
      const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * HW, py = (e.clientY - r.top) / r.height * HH;
      for (let i = 0; i < 8; i++) { const ps = roomPos(i); if (px >= ps.x && px < ps.x + RW && py >= ps.y && py < ps.y + RH) { sel = i; note = ''; blip(520, .05, 'square', .03); renderPanel(); paint(); return; } }
    });
    function closeHQ() {
      if (closed) return; closed = true; cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey, true);
      ov.remove(); layer(false, ov);
    }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeHQ(); } }
    document.addEventListener('keydown', onKey, true);
    q('.pg-back').addEventListener('click', closeHQ);
    renderRooms(); renderPanel(); renderFoot(); paint();
    q('.pg-back').focus({ preventScroll: true });
    return { close: closeHQ };
  }

  /* ---------- Profilo e carriera ---------- */
  function openProfile() {
    if (!Pg.enabled || document.querySelector('.pf')) return;
    const ov = h('div', 'pg-screen pf'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', G.t("Profilo e carriera"));
    let closed = false;
    const closeP = () => { if (closed) return; closed = true; document.removeEventListener('keydown', onKey, true); ov.remove(); layer(false, ov); };
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeP(); } }
    document.addEventListener('keydown', onKey, true);
    function render() {
      const wasOpen = !!(ov.querySelector('.pf-more') && ov.querySelector('.pf-more').open);
      const st = Pg.state, ri = Pg.rankInfo(), so = Pg.startOptions(), pool = Pg.pool(), owned = k => st.cos.owned.includes(k);
      const eq = st.cos.equipped;
      const ladder = P.RANKS.map((r, i) => `<li class="${i <= ri.index ? 'got' : ''}${i === ri.index ? ' cur' : ''}" title="${G.t("{0}: {1} XP", [r.n, r.xp])}"><span class="lb" data-r="${i}"></span><b>${r.n}</b><small>${G.t("{0} XP", [r.xp])}</small>
          <em>${r.unlocks.map(u => u.text).join(' · ')}</em></li>`).join('');
      const decks = so.decks.map(d => `<li class="${d.unlocked ? '' : 'locked'}"><b>${d.n}</b>${d.unlocked ? `<span class="tag">${G.t("Sbloccato")}</span>` : `<span class="tag lock">${G.t("Bloccato")}</span>`}
          <p>${d.e}</p><p class="les">${d.lesson}</p>${d.unlocked ? '' : `<p class="cond">${d.cond}</p>`}</li>`).join('');
      const threats = so.decks.filter(d => d.unlocked).map(d => `<li><b>${d.n}</b><span class="tpips" aria-label="${G.t("Livello massimo {0} su 8", [d.maxThreat])}">${Array.from({ length: 8 }, (_, i) => `<i class="${i < d.maxThreat ? 'on' : ''}" style="--c:${GAUGE[i]}"></i>`).join('')}</span><em>${d.maxThreat ? G.t("fino al livello {0}", [d.maxThreat]) : G.t("nessun livello sbloccato")}</em></li>`).join('');
      const cosCard = c => {
        if (c.src === 'secret' && !owned(c.k)) return '';
        const has = owned(c.k), on = eq[c.kind] === c.k;
        return `<li class="${has ? '' : 'locked'}${on ? ' on' : ''}">${prevHtml(c)}<b>${has ? c.n : '???'}</b>
          <small>${has ? c.e : c.cond}</small>${has ? `<button type="button" class="btn small" data-eq="${c.kind}:${c.k}"${on ? ' disabled' : ''}>${on ? G.t("Equipaggiato") : G.t("Equipaggia")}</button>` : ''}</li>`;
      };
      const poolRow = p => `<tr class="${p.owned ? 'own' : ''}"><td>${p.n}</td><td>${p.kind === 'back' ? G.t("Dorso") : G.t("Tema")}</td><td>${p.rare ? 'Raro (3 stelle)' : G.t("Comune")}</td><td>${p.w}</td><td>${p.owned ? G.t("Posseduto") : p.pct + '%'}</td></tr>`;
      ov.innerHTML = `<div class="pg-in"><header class="pg-top"><button type="button" class="btn small pg-back">${G.t("‹ Indietro")}</button>
        <div class="pg-title"><p class="kicker">${G.t("Scudo · CSIRT di Calvera")}</p><h2>${G.t("Profilo e carriera")}</h2></div></header>
        <section class="pf-hero"><span class="pf-big"></span><div><b class="pf-rank">${ri.n}</b>
          <span class="xpbar"><i style="transform:scaleX(${ri.pct / 100})"></i></span>
          <p>${ri.next ? `${G.t("{0} / {1} XP · mancano {2} XP per", [ri.xp, ri.next.xp, ri.next.need])} <b>${ri.next.n}</b>.` : G.t("{0} XP · grado massimo raggiunto.", [ri.xp])}</p>
          ${ri.next ? `<p class="pf-unl">${G.t("Al prossimo grado: {0}.", [ri.next.unlocks.join(', ')])}</p>` : ''}</div>
          <dl class="pf-stats"><div><dt>${G.t("Server aperti")}</dt><dd>${st.servers}</dd></div><div><dt>${G.t("Campagne")}</dt><dd>${st.campaigns}</dd></div><div><dt>${G.t("Reputazione")}</dt><dd>${st.rep}</dd></div></dl></section>
        <details class="more pf-more"${wasOpen ? ' open' : ''}><summary>${G.t("Dettagli: gradi, mazzi, minaccia, cosmetici")}</summary>
        <div class="pf-grid">
          <section class="pf-card wide"><h3>${G.t("Gradi")}</h3><ol class="pf-ladder">${ladder}</ol></section>
          <section class="pf-card"><h3>${G.t("Mazzi di partenza")}</h3><ul class="pf-decks">${decks}</ul></section>
          <section class="pf-card"><h3>${G.t("Livelli di minaccia")}</h3><p class="note">${G.t("Si sbloccano per mazzo: completa la campagna a un livello per aprire il successivo.")}</p><ul class="pf-thr">${threats || `<li><em>${G.t("Nessun mazzo sbloccato.")}</em></li>`}</ul></section>
          <section class="pf-card wide"><h3>${G.t("Dorsi delle carte")}</h3><ul class="pf-cos">${P.COSMETICS.filter(c => c.kind === 'back').map(cosCard).join('')}</ul></section>
          <section class="pf-card wide"><h3>${G.t("Temi del tavolo")}</h3><ul class="pf-cos">${P.COSMETICS.filter(c => c.kind === 'theme').map(cosCard).join('')}</ul></section>
          <section class="pf-card wide"><h3>${G.t("Che cosa può uscire da un server")}</h3>
            <p class="note">${G.t("Server a 1 o 2 stelle: oggetto dal pool comune. Server a 3 stelle e campagne completate: dal pool raro (se è vuoto, dal comune). La probabilità è tra gli oggetti non ancora posseduti dello stesso pool; nessun acquisto, nessun caso nascosto.")}</p>
            <div class="pf-tab"><table><thead><tr><th>${G.t("Oggetto")}</th><th>${G.t("Tipo")}</th><th>${G.t("Pool")}</th><th>${G.t("Peso")}</th><th>${G.t("Probabilità")}</th></tr></thead><tbody>${pool.map(poolRow).join('')}</tbody></table></div></section>
        </div></details>
        <footer class="pg-foot"><button type="button" class="btn primary" data-a="hq">${G.t("Quartier generale")}</button><button type="button" class="btn" data-a="close">${G.t("Chiudi")}</button></footer></div>`;
      ov.querySelectorAll('.lb').forEach(s => { s.appendChild(badge(+s.dataset.r, 40)); });
      ov.querySelector('.pf-big').appendChild(badge(ri.index, 88));
      ov.querySelectorAll('[data-eq]').forEach(b => b.addEventListener('click', () => { const [k, id] = b.dataset.eq.split(':'); if (Pg.equip(k, id)) { blip(660, .08, 'square', .04); const sc = ov.scrollTop; render(); ov.scrollTop = sc; } }));
      ov.querySelector('.pg-back').addEventListener('click', closeP);
      ov.querySelector('[data-a=close]').addEventListener('click', closeP);
      ov.querySelector('[data-a=hq]').addEventListener('click', () => { closeP(); openHQ(); });
    }
    document.body.appendChild(ov); layer(true, ov); render();
    ov.querySelector('.pg-back').focus({ preventScroll: true });
  }

  /* ---------- nuova campagna: mazzo e livello di minaccia ---------- */
  const GAUGE = [C.blue, C.blue, C.bh, C.mus, C.mus, C.rh, C.rh, C.red];
  function deckArt(k) {
    const c = canvas(32, 32, 'deckart'), g = c.getContext('2d'), disc = (cx, cy, rr, col, fl) => { for (let y = -rr; y <= rr; y++) for (let x = -rr; x <= rr; x++) if (x * x + y * y <= rr * rr + 1 && (!fl || fl(x, y))) R(g, cx + x, cy + y, 1, 1, col); };
    R(g, 0, 0, 32, 32, C.felt); R(g, 0, 26, 32, 6, C.floor);
    for (let i = 0; i < 8; i++) R(g, 2 + i * 4, 8 + (i % 3) * 5, 1, 1, C.felt2);
    if (k === 'standard') { g.save(); g.scale(1.5, 1.5); drawBadge(g, 2, 4, 2); g.restore(); R(g, 13, 14, 2, 2, C.bone); R(g, 15, 16, 2, 2, C.bone); R(g, 17, 12, 2, 4, C.bone); }
    else if (k === 'budget') {
      [[6, 3], [13, 5], [20, 2]].forEach(([x, n]) => { for (let i = 0; i < n + 2; i++) { R(g, x, 24 - i * 3, 7, 3, C.mus); R(g, x, 24 - i * 3, 7, 1, '#ffe08a'); R(g, x, 26 - i * 3, 7, 1, '#a86e00'); } });
      R(g, 25, 4, 3, 7, C.rh); R(g, 23, 10, 7, 1, C.rh); R(g, 24, 11, 5, 1, C.rh); R(g, 25, 12, 3, 1, C.rh); R(g, 26, 13, 1, 1, C.rh);
    } else if (k === 'zerotrust') {
      R(g, 9, 14, 14, 11, C.mus); R(g, 9, 14, 14, 1, '#ffe08a'); R(g, 9, 24, 14, 1, '#a86e00'); R(g, 11, 6, 3, 9, C.bone); R(g, 18, 6, 3, 9, C.bone); R(g, 11, 4, 10, 3, C.bone);
      R(g, 15, 18, 2, 4, C.ink); R(g, 14, 18, 4, 2, C.ink);
      for (let i = 0; i < 24; i += 4) { R(g, 4 + i, 2, 2, 1, C.rh); R(g, 4 + i, 28, 2, 1, C.rh); }
    } else {
      disc(16, 15, 11, C.red, (x, y) => x < 0); disc(16, 15, 11, C.blue, (x, y) => x >= 0);
      R(g, 15, 4, 2, 23, C.bone); disc(11, 12, 2, C.bone); disc(22, 12, 2, C.bone); R(g, 9, 19, 14, 1, C.bone);
    }
    c.style.width = c.style.height = '64px';
    return c;
  }
  function chooseStart(cb) {
    const o = Pg.startOptions();
    if (!o.needsChoice) return cb(Object.assign({}, o.sel));
    if (document.querySelector('.nc')) return;
    let deck = o.decks.some(d => d.k === o.sel.deck && d.unlocked) ? o.sel.deck : 'standard', threat = o.sel.threat;
    const ov = h('div', 'pg-screen nc'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', G.t("Nuova campagna"));
    ov.innerHTML = `<div class="pg-in"><header class="pg-top"><div class="pg-title"><p class="kicker">${G.t("Nuova campagna")}</p><h2>${G.t("Scegli mazzo e minaccia")}</h2></div></header>
      <h3 class="nc-h">${G.t("Mazzo di partenza")}</h3><div class="nc-decks" role="radiogroup" aria-label="${G.t("Mazzo")}"></div>
      <h3 class="nc-h">${G.t("Livello di minaccia")}</h3>
      <div class="nc-thr"><div class="gauge" role="radiogroup" aria-label="${G.t("Livello di minaccia")}"></div><div class="gauge-read"></div><p class="note nc-more" hidden></p><details class="more nc-det"><summary>${G.t("Dettagli: tutti i livelli")}</summary><ol class="nc-mods"></ol></details></div>
      <p class="note nc-hq"></p>
      <footer class="pg-foot"><button type="button" class="btn" data-a="x">${G.t("Annulla")}</button><button type="button" class="btn primary" data-a="go">${G.t("Inizia la campagna")}</button></footer></div>`;
    document.body.appendChild(ov); layer(true, ov);
    const q = s => ov.querySelector(s);
    let closed = false;
    const closeN = () => { if (closed) return; closed = true; document.removeEventListener('keydown', onKey, true); ov.remove(); layer(false, ov); };
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeN(); } }
    document.addEventListener('keydown', onKey, true);
    function draw() {
      const d = o.decks.find(x => x.k === deck); threat = Math.min(threat, d.maxThreat);
      const box = q('.nc-decks'); box.innerHTML = '';
      o.decks.forEach(x => {
        const b = h('button', `nc-deck${x.k === deck ? ' sel' : ''}${x.unlocked ? '' : ' locked'}`); b.type = 'button'; b.disabled = !x.unlocked;
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(x.k === deck));
        b.innerHTML = `<span class="art"></span><span class="tx"><b>${x.n}</b><span class="e">${x.e}</span>${x.k === deck ? `<em>${x.lesson}</em>` : ''}${x.unlocked ? '' : `<span class="cond">${G.t("Bloccato: {0}", [x.cond])}</span>`}</span>`;
        b.querySelector('.art').appendChild(deckArt(x.k));
        b.addEventListener('click', () => { deck = x.k; blip(520, .05, 'square', .03); draw(); });
        box.appendChild(b);
      });
      const gz = q('.gauge'); gz.innerHTML = '';
      for (let l = 0; l <= Math.min(8, d.maxThreat + 1); l++) {
        const b = h('button', `gcell${l <= threat ? ' on' : ''}${l > d.maxThreat ? ' lock' : ''}${l === threat ? ' cur' : ''}`, `<b>${l}</b>`); b.type = 'button';
        b.style.setProperty('--c', l ? GAUGE[l - 1] : C.mut); b.disabled = l > d.maxThreat;
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(l === threat));
        b.setAttribute('aria-label', l ? G.t("Livello {0}: {1}", [l, o.threats[l - 1].n]) : G.t("Livello 0: nessuna minaccia")); b.title = l > d.maxThreat ? o.threats[l - 1].cond : (l ? o.threats[l - 1].e : G.t("Le regole di sempre."));
        b.addEventListener('click', () => { threat = l; blip(300 + l * 70, .06, 'square', .035); draw(); });
        gz.appendChild(b);
      }
      const th = threat ? o.threats[threat - 1] : null;
      q('.gauge-read').innerHTML = `<b class="gn" style="--c:${threat ? GAUGE[threat - 1] : C.mut}">${threat}</b><div><strong>${th ? th.n : G.t("Nessuna minaccia")}</strong><span>${th ? G.t("I livelli precedenti restano attivi.") : G.t("Nessun modificatore: le regole di sempre.")}</span></div>`;
      const hid = 8 - Math.min(8, d.maxThreat + 1);
      q('.nc-more').hidden = !hid; q('.nc-more').textContent = hid ? G.t("Altri {0} livelli da sbloccare.", [hid]) : '';
      q('.nc-mods').innerHTML = o.threats.map(t => `<li class="${t.lvl <= threat ? 'act' : ''}${t.lvl > d.maxThreat ? ' lk' : ''}"><i style="--c:${GAUGE[t.lvl - 1]}">${t.lvl}</i><span><b>${t.n}</b> ${t.e}${t.lvl > d.maxThreat ? ` <em>${G.t("Bloccato: {0}", [t.cond])}</em>` : ''}</span></li>`).join('');
      q('.nc-hq').textContent = o.hqEnabled ? G.t("Il Quartier generale è attivo: i suoi potenziamenti valgono in questa campagna.") : G.t("Il Quartier generale è spento: campagna «pura».");
    }
    q('[data-a=x]').addEventListener('click', closeN);
    q('[data-a=go]').addEventListener('click', () => { const r = { deck, threat }; closeN(); cb(r); });
    draw(); q('[data-a=go]').focus({ preventScroll: true });
  }
  K.chooseStart = chooseStart;
  K.startNew = () => chooseStart(o => K.newRun(o));
  Pg.ui = { chooseStart, openHQ, openProfile, reward };

  /* ---------- titolo: grado con barra XP e pulsanti ---------- */
  if (Pg.enabled) {
    const t = $('cutTitle'), box = h('div', 'rankbox');
    box.innerHTML = `<button type="button" class="rb-badge" aria-label="${G.t("Apri il profilo")}"></button><div class="rb-tx"><b class="rb-name"></b><span class="xpbar"><i></i></span><small class="rb-xp"></small></div>`;
    t.insertBefore(box, t.querySelector('.btns'));
    const refresh = () => {
      const ri = Pg.rankInfo(), slot = box.querySelector('.rb-badge'); slot.innerHTML = ''; slot.appendChild(badge(ri.index, 48));
      box.querySelector('.rb-name').textContent = ri.n;
      box.querySelector('.xpbar i').style.transform = `scaleX(${ri.pct / 100})`;
      box.querySelector('.rb-xp').textContent = ri.next ? G.t("{0} / {1} XP", [ri.xp, ri.next.xp]) : G.t("{0} XP · grado massimo", [ri.xp]);
    };
    box.querySelector('.rb-badge').addEventListener('click', openProfile);
    new MutationObserver(() => { if (!t.hidden) refresh(); }).observe(t, { attributes: true, attributeFilter: ['hidden'] });
    refresh();
    const mk = (id, label, fn) => { const b = h('button', 'btn'); Object.assign(b, { type: 'button', id, textContent: label }); b.addEventListener('click', fn); return b; };
    const hb = mk('hqBtn', G.t("Quartier generale"), () => openHQ()), pb = mk('pfBtn', G.t("Profilo"), openProfile);
    $('helpBtn').insertAdjacentElement('afterend', hb); hb.insertAdjacentElement('afterend', pb);
  }
})(window.SLC);
