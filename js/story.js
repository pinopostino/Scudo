/* Scudo, capitolo 6: personaggi e scene tra le missioni.
   Il testo sta in G.STORY (data.js). Qui ci sono i ritratti 32x32 disegnati via codice, il lettore dei dialoghi
   (ritratto, nome, nuvoletta con effetto macchina da scrivere), la chiamata, la sala operativa con la bacheca
   delle prove, la Gazzetta di Calvera, il canale cifrato, l'avvio di SCUDO-OS, il finale, i titoli di coda
   e l'easter egg. Ogni scena restituisce una Promise e si salta con un solo tocco su "Salta".
   Con ?autotest le scene si saltano da sole (?autotest=story si ferma sulla prima sala operativa,
   ?autotest=news sulla prima Gazzetta). Con ?playtest le scene restano, avvio ed easter egg no. */
(function (G) {
  const U = G.ui, A = G.audio, ST = G.STORY;
  const SEARCH = location.search, AUTO = /autotest/.test(SEARCH), PLAYTEST = /playtest/.test(SEARCH);
  const stopAt = (SEARCH.match(/autotest=(\w+)/) || [])[1];
  const W = 192, H = 108;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const ease = p => p * p * (3 - 2 * p);
  const rnd = seed => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
  const R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function disc(c, x, y, r, col) {
    for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); R(c, col, x - w, y + dy, 2 * w + 1, 1); }
  }
  function line(c, col, x0, y0, x1, y1) {   // linea di pixel (Bresenham)
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      R(c, col, x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  const mk = (w, h, cls) => { const c = document.createElement('canvas'); c.width = w; c.height = h; if (cls) c.className = cls; return c; };

  /* ---------- ritratti 32x32 ---------- */
  const HW = [5, 7, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 7, 7, 6, 4];   // mezza larghezza del viso, righe 6-21
  function base(c, bg, skin, shade, cloth) {
    R(c, bg, 0, 0, 32, 32);
    for (let y = 24; y < 32; y++) { const hw = Math.min(15, 8 + ((y - 24) * 1.4 | 0)); R(c, cloth, 16 - hw, y, hw * 2, 1); }
    R(c, shade, 13, 21, 6, 4);
    HW.forEach((hw, i) => R(c, skin, 16 - hw, 6 + i, hw * 2, 1));
    R(c, skin, 7, 12, 1, 3); R(c, skin, 24, 12, 1, 3);
    R(c, shade, 16, 14, 1, 3);
  }
  // Occhi, sopracciglia e bocca secondo l'espressione: n neutra, w tesa, s sorriso.
  function feat(c, ex, o) {
    const e = '#0b1420', m = '#6b2a22', br = o.brow || '#2a2230', y = 13;
    if (ex === 's' || o.narrow) { R(c, e, 11, y + 1, 3, 1); R(c, e, 18, y + 1, 3, 1); } else { R(c, e, 12, y, 2, 2); R(c, e, 18, y, 2, 2); }
    if (ex === 'w') {
      if (o.heavy) { R(c, br, 10, y - 2, 5, 2); R(c, br, 17, y - 2, 5, 2); }
      else { R(c, br, 11, y - 1, 1, 1); R(c, br, 12, y - 2, 2, 1); R(c, br, 18, y - 2, 2, 1); R(c, br, 20, y - 1, 1, 1); }
      R(c, m, 14, 19, 4, 1); R(c, m, 13, 20, 1, 1); R(c, m, 18, 20, 1, 1);
    } else {
      const up = ex === 's' ? 3 : 2;
      R(c, br, 11, y - up, 3, 1); R(c, br, 18, y - up, 3, 1);
      R(c, m, 14, 18, 4, 1);
      if (ex === 's') { R(c, m, 13, 17, 1, 1); R(c, m, 18, 17, 1, 1); }
    }
  }
  const DRAW = {
    alba(c, ex) {
      base(c, '#1d4268', '#d8a07a', '#b8825f', '#1f3b5a');
      const hair = '#2a2230';
      R(c, hair, 11, 4, 10, 1); R(c, hair, 9, 5, 14, 1); R(c, hair, 8, 6, 16, 4); R(c, hair, 8, 10, 6, 1); R(c, hair, 18, 10, 6, 1);
      R(c, hair, 6, 9, 3, 12); R(c, hair, 23, 9, 3, 12);
      R(c, '#9aa5ad', 12, 5, 2, 5);
      R(c, '#e4ebec', 14, 24, 5, 1); R(c, '#e4ebec', 15, 25, 3, 1); R(c, '#e4ebec', 16, 26, 1, 1);
      R(c, '#ffb000', 22, 28, 2, 2);
      feat(c, ex, { brow: '#2a2230' });
    },
    nico(c, ex) {
      base(c, '#2a4f3f', '#e0b08a', '#c0916c', '#2468c4');
      const hair = '#5b3a24';
      R(c, hair, 9, 5, 14, 4); R(c, hair, 9, 3, 2, 2); R(c, hair, 13, 2, 2, 3); R(c, hair, 18, 3, 2, 2); R(c, hair, 21, 4, 2, 1);
      R(c, hair, 8, 8, 2, 3); R(c, hair, 22, 8, 2, 3); R(c, hair, 9, 9, 5, 1); R(c, hair, 17, 9, 6, 1);
      R(c, '#1a4f96', 10, 24, 12, 2); R(c, '#e4ebec', 14, 26, 1, 2); R(c, '#e4ebec', 18, 26, 1, 2);
      feat(c, ex, { brow: hair });
      const fr = '#0b1420';       // occhiali tondi
      [10, 17].forEach(x => { R(c, fr, x, 12, 5, 1); R(c, fr, x, 15, 5, 1); R(c, fr, x, 12, 1, 4); R(c, fr, x + 4, 12, 1, 4); });
      R(c, fr, 15, 13, 2, 1);
      if (ex === 'w') R(c, '#9fd4f0', 24, 9, 2, 3);
    },
    lince(c, ex) {
      base(c, '#0f3a3d', '#b9835f', '#9a6a4a', '#0b1420');
      const hair = '#8a9aa3', beard = '#6c7a82';
      R(c, hair, 10, 5, 12, 1); R(c, hair, 9, 6, 14, 2); R(c, hair, 8, 8, 16, 1);
      R(c, beard, 8, 16, 3, 2); R(c, beard, 21, 16, 3, 2);
      for (let y = 18; y <= 21; y++) { const hw = HW[y - 6]; R(c, beard, 16 - hw, y, hw * 2, 1); }
      R(c, '#5d7482', 12, 24, 8, 2);
      feat(c, ex, { brow: hair, narrow: true, heavy: true });
      R(c, '#a82c1c', 22, 9, 1, 1); R(c, '#a82c1c', 21, 10, 1, 2); R(c, '#a82c1c', 20, 12, 1, 1);
      R(c, '#0b1420', 7, 4, 18, 1); R(c, '#0b1420', 6, 11, 3, 5); R(c, '#0b1420', 23, 11, 3, 5);
      R(c, '#0b1420', 8, 16, 1, 3); R(c, '#5d7482', 9, 19, 3, 2);
    },
    eclissi(c, ex, t) {
      R(c, '#050d16', 0, 0, 32, 32);
      const ring = ex === 'w' ? '#ee4f3a' : '#ffb000';
      for (let a = 0; a < 360; a += 12) R(c, ring, 16 + Math.cos(a * Math.PI / 180) * 13.5, 16 + Math.sin(a * Math.PI / 180) * 13.5, 1, 1);
      [[16, 0], [16, 30], [0, 16], [30, 16]].forEach(([x, y]) => R(c, ring, x, y, 2, 2));
      disc(c, 16, 16, 11, '#02060b');
      if (ex === 's') for (let dx = -6; dx <= 6; dx++) R(c, '#ffb000', 16 + dx, 22 - ((dx * dx) / 9 | 0), 1, 1);
      const g = Math.floor((t || 0) * 7), r = rnd(g * 977 + 13);   // disturbo: strisce spostate di lato
      const n = (t == null ? 2 : 0) + (ex === 'w' ? 5 : 2);
      for (let k = 0; k < n; k++) { const y = r() * 30 | 0, h = 1 + (r() * 3 | 0), dx = (r() < .5 ? -1 : 1) * (2 + (r() * 4 | 0)); c.drawImage(c.canvas, 0, y, 32, h, dx, y, 32, h); }
      for (let k = 0; k < 3; k++) R(c, k % 2 ? 'rgba(238,79,58,.8)' : 'rgba(140,200,230,.8)', r() * 30 | 0, r() * 30 | 0, 2 + (r() * 4 | 0), 1);
    },
  };
  function portrait(cv, who, ex, t) {
    const c = cv.getContext('2d'); c.clearRect(0, 0, 32, 32);
    (DRAW[who] || DRAW.alba)(c, ex || 'n', t);
  }
  const VOICE = { alba: [330, 'triangle'], nico: [560, 'square'], lince: [230, 'square'], eclissi: [110, 'sawtooth'] };

  /* ---------- sipario: una scena alla volta sopra il gioco ---------- */
  const root = document.createElement('div');
  root.className = 'story'; root.id = 'story'; root.hidden = true;
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', G.t("Scena della storia"));
  root.innerHTML = `<div class="stbody"></div><button class="btn small stskip" type="button">${G.t("Salta")}</button>`;
  document.body.appendChild(root);
  const body = root.querySelector('.stbody'), skipBtn = root.querySelector('.stskip');
  let cur = null;

  // build(ctx) prepara la scena; la Promise si risolve a ctx.end(). Con ?autotest le scene si saltano da sole.
  function run(kind, build) {
    if (AUTO && !(stopAt === 'story' && kind === 'room') && !(stopAt === 'news' && kind === 'news')) return Promise.resolve();
    if (AUTO) G.story.halted = kind;
    return new Promise(res => {
      if (cur) cur.end();
      const timers = new Set();
      let raf = 0, ended = false, tapFn = null;
      const ctx = {
        body, kind,
        el(tag, cls, html, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; (parent || body).appendChild(e); return e; },
        after(fn, ms) { const id = setTimeout(() => { timers.delete(id); if (!ended) fn(); }, ms); timers.add(id); return id; },
        every(fn, ms) { const id = setInterval(() => { if (!ended) fn(); }, ms); timers.add(id); return id; },
        stop(id) { clearTimeout(id); clearInterval(id); timers.delete(id); },
        loop(fn) { const t0 = performance.now(); const f = ms => { if (ended) return; fn((ms - t0) / 1000); raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); },
        tap(fn) { tapFn = fn; },
        poke() { if (tapFn) tapFn(); },
        end() {
          if (ended) return; ended = true;
          timers.forEach(id => { clearTimeout(id); clearInterval(id); });
          cancelAnimationFrame(raf);
          root.hidden = true; root.className = 'story'; body.textContent = '';
          cur = null; res();
        },
      };
      cur = ctx;
      body.textContent = ''; root.className = 'story k-' + kind; root.hidden = false;
      build(ctx);
    });
  }
  root.addEventListener('click', e => { if (cur && !e.target.closest('.stskip')) cur.poke(); });
  skipBtn.addEventListener('click', () => { if (cur) cur.end(); });
  document.addEventListener('keydown', e => {
    if (!cur) return;
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); cur.poke(); } else if (e.key === 'Escape') cur.end();
  });

  /* ---------- dialoghi: ritratto, nome, nuvoletta ---------- */
  // lines = [[chi, testo, espressione], ...]; onEnd quando l'ultima battuta è finita e si tocca ancora.
  function dialog(ctx, lines, onEnd, parent) {
    const box = ctx.el('div', 'stbox', '<canvas class="stport" width="32" height="32"></canvas><div class="sttxt"><p class="stwho"><b class="stname"></b> <span class="strole"></span></p><p class="stline"></p></div><span class="sthint"></span>', parent);
    const pc = box.querySelector('.stport'), nm = box.querySelector('.stname'), rl = box.querySelector('.strole'), tx = box.querySelector('.stline'), hint = box.querySelector('.sthint');
    let i = -1, typing = null, gl = 0, tg = 0;
    const L = () => lines[i];
    function finishLine() {
      if (typing) { ctx.stop(typing); typing = null; }
      tx.textContent = L()[1]; box.classList.remove('talk');
      hint.textContent = G.t("{0} per {1}", [U.tap, i < lines.length - 1 ? G.t("continuare") : G.t("chiudere")]);
    }
    function show(n) {
      i = n; const [who, text, ex] = L(), cast = (ST.cast || {})[who] || { n: who, r: '' };
      box.dataset.who = who;
      nm.textContent = cast.n; rl.textContent = cast.r;
      portrait(pc, who, ex, who === 'eclissi' ? 0 : null);
      hint.textContent = '';
      if (U.calm) { finishLine(); return; }
      tx.textContent = ''; box.classList.add('talk');
      const [f, type] = VOICE[who] || VOICE.alba;
      let k = 0;
      typing = ctx.every(() => {
        k++; tx.textContent = text.slice(0, k);
        if (k % 2 === 0 && text[k - 1] !== ' ') A.blip(f * (1 + (k % 6) * .02), .022, type, .01);
        if (k >= text.length) finishLine();
      }, 26);
    }
    if (!U.calm && !gl) gl = ctx.every(() => { if (i >= 0 && L()[0] === 'eclissi') portrait(pc, 'eclissi', L()[2], ++tg / 7); }, 140);
    ctx.tap(() => {
      if (typing) return finishLine();
      if (i < lines.length - 1) return show(i + 1);
      onEnd();
    });
    show(0);
    return { box, show };
  }

  /* ---------- sala operativa e bacheca delle prove ---------- */
  const C = { wall: '#0c2133', wall2: '#112d45', desk: '#16324a', desk2: '#27496a', ink: '#02060b', steel: '#5d7482', steel2: '#3e5362', amber: '#ffb000', bone: '#e4ebec', red: '#ee4f3a', blue: '#2468c4', cork: '#8a5a35', cork2: '#6f4527', frame: '#3b2a1c', card: '#d9c9a0' };
  const SLOT = [[61, 30], [96, 18], [131, 30], [131, 54], [96, 66], [61, 54]];
  const MID = [96, 42];
  const QMARK = ['##.', '..#', '.#.', '...', '.#.'];
  function monitors(c, t, on) {
    [[3, 10], [3, 36], [165, 10], [165, 36]].forEach(([x, y], n) => {
      R(c, C.steel2, x - 1, y - 1, 26, 24); R(c, C.ink, x, y, 24, 22);
      if (!on) return;
      const r = rnd(n * 31 + Math.floor(t * 1.6));
      for (let k = 0; k < 6; k++) R(c, k % 3 === 2 ? C.amber : '#2468c4', x + 2, y + 2 + k * 3, 4 + (r() * 16 | 0), 1);
    });
  }
  function emblemAt(c, key, x, y) {   // emblema 16x16 con il suo colore
    const em = G.EMBLEMS[key]; if (!em) return;
    em.rows.forEach((row, j) => { for (let i = 0; i < 16; i++) { const ch = row[i]; if (ch === '.') continue; R(c, ch === '#' ? em.main : ch === '+' ? em.accent : C.ink, x + i, y + j, 1, 1); } });
  }
  function board(c, t, o) {
    R(c, C.frame, 29, 3, 134, 79); R(c, C.cork, 31, 5, 130, 75);
    const r = rnd(7);
    for (let i = 0; i < 70; i++) R(c, C.cork2, 32 + (r() * 128 | 0), 6 + (r() * 73 | 0), 1, 1);
    const n = o.pins, newest = o.newest, tA = o.tA;
    const sp = i => i === newest ? clamp((tA - .9) / 1) : 1;      // lunghezza del filo
    const drop = i => i === newest ? ease(clamp((tA - .2) / .6)) : 1;
    for (let i = 0; i < n; i++) {                                  // fili: dal pin al cerchio nero
      const [x, y] = SLOT[i], p = sp(i), dy = (1 - drop(i)) * -40;
      if (p <= 0) continue;
      line(c, C.red, x, y - 9 + dy, x + (MID[0] - x) * p, y - 9 + dy + (MID[1] - (y - 9 + dy)) * p);
    }
    for (let i = 0; i < 6; i++) {
      const [x, y] = SLOT[i];
      if (i >= n) {                                                // posto vuoto: foglio con il punto interrogativo
        R(c, '#a79b78', x - 10, y - 10, 20, 20); R(c, '#bfb28a', x - 9, y - 9, 18, 18);
        QMARK.forEach((row, j) => { for (let k = 0; k < 3; k++) if (row[k] === '#') R(c, '#7d7352', x - 3 + k * 2, y - 6 + j * 2, 2, 2); });
        continue;
      }
      const dy = (1 - drop(i)) * -40, key = G.FOES[i].k;
      R(c, C.ink, x - 10, y - 10 + dy + 2, 20, 20);               // ombra
      R(c, C.bone, x - 10, y - 10 + dy, 20, 20);
      emblemAt(c, key, x - 8, y - 8 + dy);
      R(c, C.card, x + 2, y + 4 + dy, 14, 9); R(c, '#7d7352', x + 4, y + 6 + dy, 9, 1); R(c, '#7d7352', x + 4, y + 8 + dy, 6, 1);   // scheda dell'indizio
      R(c, C.red, x - 1, y - 12 + dy, 3, 3); R(c, '#ff9a8a', x - 1, y - 12 + dy, 1, 1);                                              // pin
    }
    // il cerchio nero al centro; con la quinta missione diventa l'eclissi
    const [mx, my] = MID, ecl = n >= 5 ? (newest === 4 ? ease(clamp((tA - 1.8) / 1.4)) : 1) : 0;
    disc(c, mx, my, 9 + Math.round(ecl * 3), ecl > .5 ? C.amber : C.steel);
    disc(c, mx, my, ecl > .3 ? 10 : 8, ecl > .3 ? C.bone : C.ink);
    disc(c, mx - Math.round(ecl * 2 * (ecl > .3 ? 1 : 0)), my - (ecl > .3 ? 1 : 0), ecl > .3 ? 10 : 8, C.ink);
    if (ecl > .5) { R(c, C.amber, mx - 1, my - 15, 2, 2); R(c, C.amber, mx - 1, my + 13, 2, 2); R(c, C.amber, mx - 15, my - 1, 2, 2); R(c, C.amber, mx + 13, my - 1, 2, 2); }
  }
  function room(c, t, o) {
    R(c, C.wall, 0, 0, W, H); R(c, C.wall2, 0, 0, W, 3);
    monitors(c, t, !o.dark);
    board(c, t, o.board || { pins: 0, newest: -1, tA: 99 });
    R(c, C.desk, 0, 82, W, 26); R(c, C.desk2, 0, 82, W, 2);
    R(c, C.steel2, 68, 91, 54, 7); const r = rnd(5); for (let k = 0; k < 24; k++) R(c, C.steel, 70 + (k % 12) * 4, 92 + (k / 12 | 0) * 3, 3, 2);
    // caffè con il vapore
    R(c, C.bone, 20, 86, 8, 7); R(c, C.bone, 28, 87, 2, 4); R(c, '#6b3d1f', 21, 87, 6, 2);
    if (!o.dark || o.dim < .5) for (let k = 0; k < 3; k++) R(c, 'rgba(228,235,236,.5)', 23 + Math.sin(t * 2 + k * 2) * 1.4, 83 - k * 2 - ((t * 5 + k * 2) % 3 | 0), 1, 1);
    // telefono sulla scrivania
    R(c, '#0b1420', 148, 90, 20, 7); R(c, C.steel2, 146, 86, 24, 4); R(c, o.ring ? C.red : C.steel, 164, 91, 2, 2);
    if (o.dim) { c.fillStyle = `rgba(2,6,11,${o.dim})`; c.fillRect(0, 0, W, H); }
    if (o.ring) bigPhone(c, t);
  }
  function bigPhone(c, t) {                                          // telefono che squilla, al centro del buio
    const on = (t % 1.4) < .7, dx = on ? (Math.floor(t * 18) % 2 ? 1 : -1) : 0;
    const x = 78 + dx, y = 58;
    R(c, '#0b1420', x - 2, y + 2, 40, 22); R(c, C.steel2, x - 1, y + 3, 38, 20); R(c, '#16324a', x, y + 4, 36, 18);
    for (let k = 0; k < 9; k++) R(c, C.steel, x + 4 + (k % 3) * 5, y + 7 + (k / 3 | 0) * 4, 3, 2);
    R(c, '#0b1420', x - 6, y - 4 + (on ? -1 : 0), 48, 8); R(c, C.steel2, x - 5, y - 3 + (on ? -1 : 0), 46, 3);
    R(c, (Math.floor(t * 4) % 2) ? C.red : '#a82c1c', x + 28, y + 8, 5, 5);
    if (on) { const w = Math.floor(t * 10) % 3; for (let k = 0; k <= w; k++) { R(c, C.amber, x - 10 - k * 4, y - 10 - k * 2, 2, 1); R(c, C.amber, x + 46 + k * 4, y - 10 - k * 2, 2, 1); } }
  }
  function stage(ctx, extra) {                                       // canvas della sala + eventuale riquadro di testo sotto
    const wrap = ctx.el('div', 'stwrap');
    const cv = mk(W, H, 'stcv'); wrap.appendChild(cv);
    return { wrap, cv, c: cv.getContext('2d') };
  }
  function ringTone(ctx) {
    const beep = () => { A.blip(880, .1, 'square', .03); setTimeout(() => A.blip(700, .1, 'square', .03), 130); };
    beep(); return ctx.every(beep, 1400);
  }

  // La chiamata: telefono che squilla nella sala buia, un tocco per rispondere, poi le battute di Alba.
  function call(enc) {
    const lines = (ST.calls || [])[enc];
    if (!lines) return Promise.resolve();
    return run('call', ctx => {
      const s = stage(ctx), info = ctx.el('div', 'stbox stcall', `<canvas class="stport" width="32" height="32"></canvas><div class="sttxt"><p class="stwho"><b class="stname">${G.t("Chiamata in arrivo")}</b></p><p class="stline">${G.t("Alba Ferri · Scudo")}</p></div><span class="sthint"></span>`);
      portrait(info.querySelector('.stport'), 'alba', 'n'); info.querySelector('.sthint').textContent = G.t("{0} per rispondere", [U.tap]);
      const st = { t0: performance.now(), ans: 0, ring: true };
      const ringId = U.calm ? 0 : ringTone(ctx);
      const draw = t => {
        const dim = st.ans ? .82 * (1 - ease(clamp((t - st.ans) / .8))) : .82;
        room(s.c, t, { dark: dim > .3, dim, ring: !st.ans, board: { pins: enc, newest: -1, tA: 99 } });
      };
      if (U.calm) draw(0); else ctx.loop(draw);
      ctx.tap(() => {
        if (st.ans) return;
        st.ans = U.calm ? 0 : (performance.now() - st.t0) / 1000; ctx.stop(ringId); A.blip(440, .08, 'triangle', .04);
        if (U.calm) { s.c.clearRect(0, 0, W, H); room(s.c, 0, { dark: false, dim: 0, board: { pins: enc, newest: -1, tA: 99 } }); }
        info.remove();
        dialog(ctx, lines, ctx.end, s.wrap.parentNode);
      });
    });
  }

  // Sala operativa dopo la missione enc: bacheca con il nuovo pin e battute di Alba, Nico e Lince.
  function roomScene(enc, win) {
    const set = (ST.room || [])[enc], lines = set && set[win ? 'win' : 'loss'];
    if (!lines) return Promise.resolve();
    return run('room', ctx => {
      const s = stage(ctx);
      const draw = t => room(s.c, t, { dark: false, dim: 0, board: { pins: Math.min(6, enc + 1), newest: enc, tA: U.calm ? 99 : Math.max(0, t - .3) } });
      if (U.calm) draw(0); else ctx.loop(draw);
      dialog(ctx, lines, ctx.end, s.wrap.parentNode);
    });
  }

  /* ---------- Gazzetta di Calvera ---------- */
  function news(enc, win) {
    const n = (ST.news || [])[enc], t = n && n[win ? 'win' : 'loss'], foe = G.FOES[enc];
    if (!t) return Promise.resolve();
    return run('news', ctx => {
      const paper = ctx.el('div', 'paper ' + (win ? 'pw' : 'pl'),
        `<div class="mast"><span>${ST.newsName || G.t("Gazzetta di Calvera")}</span></div>
         <p class="dateline">${G.t("Rocca Ardenza · {0} · N. {1}", [win ? G.t("Edizione del mattino") : G.t("Edizione straordinaria"), enc + 1])}</p>
         <h2 class="headl"></h2>
         <div class="phbox"><canvas class="photo" width="${W}" height="${H}"></canvas><span class="stampn">${win ? G.t("Respinto") : G.t("Violato")}</span></div>
         <p class="pcap">${foe.city} · ${foe.site}</p>
         <p class="psub"></p>`);
      paper.querySelector('.headl').textContent = t[0]; paper.querySelector('.psub').textContent = t[1];
      const pc = paper.querySelector('.photo').getContext('2d');
      try { G.scenes[foe.scene](pc, 2.4, foe.scene === 'rocca' ? { k: 1 } : {}); } catch (e) { /* senza foto si legge lo stesso */ }
      const hint = ctx.el('p', 'sthint stnewshint', G.t("{0} per continuare", [U.tap]));
      A.blip(200, .25, 'sawtooth', .03);
      if (!U.calm) ctx.after(() => A.blip(640, .06, 'square', .03), 650);
      ctx.tap(ctx.end);
    });
  }

  /* ---------- canale cifrato ---------- */
  function noise(c, w, h, t, strength) {
    const r = rnd(Math.floor(t * 30) * 7 + 3);
    R(c, '#02060b', 0, 0, w, h);
    for (let i = 0; i < 26 * strength; i++) {
      const y = r() * h | 0, hh = 1 + (r() * 4 | 0), x = r() * w * .6 | 0, ww = 12 + (r() * w * .7 | 0);
      R(c, [C.amber, C.red, '#183b59', C.bone, C.blue][r() * 5 | 0], x, y, ww, hh);
    }
  }
  // lines = righe di Eclissi (l'ultima può finire con ● come firma); sys = riga di sistema facoltativa.
  function channelScene(lines, sys) {
    return run('channel', ctx => {
      const fx = mk(120, 68, 'stfx'); ctx.body.appendChild(fx); const fc = fx.getContext('2d');
      const term = ctx.el('div', 'stterm', `<div class="termbar"><i></i><i></i><i></i><span>${G.t("canale-cifrato · sessione non autorizzata")}</span></div>
        <div class="termbody"><canvas class="termav" width="32" height="32"></canvas><div class="termtxt"></div></div>
        <p class="termfoot">${G.t("Non puoi rispondere.")}</p>`);
      term.hidden = true;
      const av = term.querySelector('.termav'), tt = term.querySelector('.termtxt');
      portrait(av, 'eclissi', 'n', U.calm ? null : 0);
      const dot = `<i class="dot" aria-label="${G.t("il cerchio nero")}"></i>`;
      const full = () => { tt.textContent = ''; lines.forEach(l => { const p = document.createElement('p'); p.className = 'tl'; p.innerHTML = ''; p.append(l.replace(/\s*●$/, '')); if (/●$/.test(l)) p.insertAdjacentHTML('beforeend', ' ' + dot); tt.appendChild(p); });
        if (sys) { const p = document.createElement('p'); p.className = 'tl tsys'; p.textContent = sys; tt.appendChild(p); } };
      let phase = 0;   // 0 glitch, 1 scrive, 2 finito, 3 chiude
      const close = () => { if (phase === 3) return; phase = 3; if (U.calm) return ctx.end(); term.classList.add('out'); ctx.after(ctx.end, 260); };
      const open = () => { fx.classList.add('dark'); term.hidden = false; };
      if (U.calm) { open(); full(); phase = 2; ctx.tap(close); term.querySelector('.termfoot').textContent = G.t("{0} per chiudere", [U.tap]); return; }
      // schermo che si disturba, poi la finestra si apre da sola
      const tg = performance.now();
      ctx.loop(() => { if (phase === 0) noise(fc, 120, 68, (performance.now() - tg) / 1000, 1); else if (phase === 1 && Math.random() < .08) noise(fc, 120, 68, performance.now() / 1000, .5); else if (phase > 0) { fc.clearRect(0, 0, 120, 68); } });
      [160, 120, 90, 70].forEach((f, i) => ctx.after(() => A.blip(f, .09, 'sawtooth', .04), i * 130));
      const type = () => {
        let li = 0, k = 0, p = null;
        const nextLine = () => { p = document.createElement('p'); p.className = 'tl'; tt.appendChild(p); k = 0; };
        nextLine();
        const id = ctx.every(() => {
          const raw = lines[li], txt = raw.replace(/\s*●$/, '');
          k++;
          const shown = txt.slice(0, k), junk = k < txt.length ? '#%&@?/<>'[Math.random() * 8 | 0] : '';
          p.textContent = shown + (Math.random() < .5 ? junk : '');
          if (k % 3 === 0) A.blip(100 + Math.random() * 30, .03, 'sawtooth', .012);
          if (k >= txt.length) {
            p.textContent = txt;
            if (/●$/.test(raw)) p.insertAdjacentHTML('beforeend', ' ' + dot);
            li++;
            if (li >= lines.length) {
              ctx.stop(id); portrait(av, 'eclissi', 's', 0);
              if (sys) ctx.after(() => { const q = document.createElement('p'); q.className = 'tl tsys'; q.textContent = sys; tt.appendChild(q); }, 700);
              phase = 2; ctx.after(close, sys ? 4200 : 2600);
            } else { k = -14; nextLine(); }   // pausa tra una riga e l'altra
          }
        }, 46);
        ctx.tap(() => { if (phase === 1) { ctx.stop(id); full(); portrait(av, 'eclissi', 's', 0); phase = 2; ctx.after(close, 2200); } else close(); });
      };
      ctx.after(() => { phase = 1; open(); type(); }, 750);
      ctx.every(() => { if (phase < 3) portrait(av, 'eclissi', phase === 2 ? 's' : 'w', performance.now() / 1000); }, 150);
      ctx.tap(close);
    });
  }
  const channel = enc => (ST.channel || {})[enc] ? channelScene(ST.channel[enc]) : Promise.resolve();
  const act2 = () => G.campaign && G.campaign.current === 'act2' && ST.act2;   // Atto II: finale, titoli e messaggio finale propri
  const post = () => { const P = act2() ? ST.act2.postcredits : ST.postcredits; return P ? channelScene(P.lines, G.prog && G.prog.enabled ? P.hint : '') : Promise.resolve(); };

  /* ---------- avvio di SCUDO-OS (solo al primo lancio) ---------- */
  const BOOT_KEY = 'scudo-boot-v1';
  function boot(force) {
    if (!force) {
      if (AUTO || PLAYTEST) return Promise.resolve();
      try { if (localStorage.getItem(BOOT_KEY)) return Promise.resolve(); localStorage.setItem(BOOT_KEY, '1'); } catch (e) { return Promise.resolve(); }
    }
    return run('boot', ctx => {
      const pre = ctx.el('div', 'stboot'), lines = ST.boot || [];
      const fin = ctx.el('p', 'sthint stbootskip', G.t("{0} per saltare", [U.tap]));
      let i = 0, done = false;
      const dissolve = () => { if (done) return; done = true; if (U.calm) return ctx.end(); root.classList.add('fading'); ctx.after(ctx.end, 650); };
      const add = n => { const p = document.createElement('p'); p.textContent = lines[n]; pre.appendChild(p); };
      if (U.calm) { lines.forEach((l, n) => add(n)); ctx.tap(dissolve); return; }
      const step = () => {
        if (i >= lines.length) { ctx.after(dissolve, 700); return; }
        add(i); const l = lines[i]; i++;
        if (/^Modem|^CONNECT/.test(l)) for (let k = 0; k < 7; k++) ctx.after(() => A.blip(700 + Math.random() * 900, .05, 'square', .02), k * 70);
        else A.blip(900, .02, 'square', .012);
        ctx.after(step, /^Modem|^CONNECT/.test(l) ? 650 : 190);
      };
      ctx.after(step, 300);
      ctx.tap(dissolve);
    });
  }

  /* ---------- finale e titoli di coda ---------- */
  let WIN = null;   // posizioni delle finestre illuminate della capitale, lette dalla scena esistente
  function windows() {
    if (WIN) return WIN;
    const cv = mk(W, H), c = cv.getContext('2d'); G.scenes.rocca(c, 0, { k: 1 });
    const d = c.getImageData(0, 0, W, H).data; WIN = [];
    for (let y = 56; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
      if (r === 255 && g === 176 && b === 0) WIN.push([x, y, C.amber]); else if (r === 228 && g === 235 && b === 236) WIN.push([x, y, C.bone]);
    }
    const rr = rnd(99); WIN.forEach(w => { w.push(rr()); });         // [x, y, colore, ordine casuale]
    return WIN;
  }
  function drawCity(c, t, win, final) {
    const k = win ? 1 - ease(clamp((t - 1.5) / 10)) : 1;              // la luna si riapre, oppure resta coperta
    G.scenes.rocca(c, t + 5, { dark: true, k });
    const ws = windows();
    ws.forEach(w => {
      let on;
      if (win) on = t > 3 && (t - 3) / 9 > Math.pow(w[3], 1.2);       // una finestra dopo l'altra
      else { const blk = (w[0] / 16 | 0) + 12 * (w[1] > 86 ? 1 : 0), ord = ((blk * 7) % 24) / 24; on = !(t > 1 + ord * 8); }
      if (final) on = win;
      if (on) R(c, w[2], w[0], w[1], 1, 1);
    });
  }
  function finale(win) {
    const FS = act2() ? ST.act2.finale : ST.finale, F = FS && FS[win ? 'win' : 'lose'];
    return run('finale', ctx => {
      const cv = mk(W, H, 'stfull'); ctx.body.appendChild(cv); const c = cv.getContext('2d');
      const cap = ctx.el('div', 'stcap', `<h2>${F ? F[0] : ''}</h2><p>${F ? F[1] : ''}</p>`);
      const hint = ctx.el('p', 'sthint stbootskip', G.t("{0} per continuare", [U.tap]));
      if (U.calm) { drawCity(c, 13, win, true); cap.classList.add('on'); ctx.tap(ctx.end); return; }
      ctx.loop(t => { drawCity(c, t, win, false); if (t > 9) cap.classList.add('on'); });
      if (win) [392, 494, 587, 784].forEach((f, i) => ctx.after(() => A.blip(f, .3, 'triangle', .04), 4000 + i * 900)); else A.boom();
      ctx.after(ctx.end, 16000);
      ctx.tap(ctx.end);
    });
  }
  function credits(win) {
    win = win !== false;
    const D = act2() ? ST.act2.credits : ST.credits; if (!D) return Promise.resolve();
    return run('credits', ctx => {
      const cv = mk(W, H, 'stfull'); ctx.body.appendChild(cv); const c = cv.getContext('2d');
      const blocks = D.blocks.map(([h, ls]) => `<section><h3>${h}</h3>${ls.map(l => `<p>${l}</p>`).join('')}</section>`).join('');
      const sc = ctx.el('div', 'credscroll', `<h1>${D.title}</h1><p class="credsub">${D.sub}</p>${blocks}<p class="credend">${D.end}</p>`);
      const draw = t => { G.scenes.rocca(c, t + 5, win ? { k: 0 } : { dark: true, k: 1 }); if (!win) { windows().forEach(w => { if (w[3] < .04) R(c, w[2], w[0], w[1], 1, 1); }); } };
      if (U.calm) { draw(0); sc.classList.add('static'); ctx.el('p', 'sthint stbootskip', G.t("{0} per chiudere", [U.tap])); ctx.tap(ctx.end); return; }
      ctx.loop(draw);
      sc.addEventListener('animationend', () => ctx.after(ctx.end, 1800));
      ctx.tap(ctx.end);
    });
  }

  /* ---------- easter egg: Konami code o cinque tocchi sulla luna ---------- */
  function toast(msg) {
    const t = document.createElement('div'); t.className = 'sttoast'; t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 4200);
  }
  let eggOn = false;
  function unlockEgg() {
    if (eggOn) return; eggOn = true;
    const P = G.prog;
    try {
      if (P && P.grant) P.grant('theme', 'fosfori', 'Easter egg: Konami code');
      else if (P && P.equip && P.state && P.state.cos) { if (!P.state.cos.owned.includes('fosfori')) P.state.cos.owned.push('fosfori'); P.equip('theme', 'fosfori'); }
    } catch (e) { /* il tema arriva con la progressione: qui resta solo l'effetto */ }
    run('glitch', ctx => {
      const fx = mk(120, 68, 'stfx dark'); ctx.body.appendChild(fx); const fc = fx.getContext('2d');
      [180, 90, 60, 220].forEach((f, i) => ctx.after(() => A.blip(f, .08, 'sawtooth', .04), i * 90));
      if (U.calm) { R(fc, '#02060b', 0, 0, 120, 68); ctx.after(ctx.end, 120); return; }
      const t0 = performance.now(); ctx.loop(() => noise(fc, 120, 68, (performance.now() - t0) / 1000, 1.3)); ctx.after(ctx.end, 650);
    }).then(() => { toast(G.t("Tema segreto sbloccato: Fosfori verdi")); setTimeout(() => { eggOn = false; }, 5000); });
  }
  if (!PLAYTEST && !AUTO) {
    const KON = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    let pos = 0;
    const onTitle = () => G.st && G.st.mode === 'title' && !cur;
    document.addEventListener('keydown', e => {
      if (!onTitle()) { pos = 0; return; }
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = k === KON[pos] ? pos + 1 : (k === KON[0] ? 1 : 0);
      if (pos === KON.length) { pos = 0; unlockEgg(); }
    });
    const cvT = document.getElementById('cutCv'); let taps = 0, last = 0;
    cvT.addEventListener('click', e => {
      if (!onTitle()) return;
      // Sulla home la scena copre lo schermo (css/home.css: object-fit cover, centrata a 50% 40%): si toglie la parte tagliata.
      const r = cvT.getBoundingClientRect(), k = Math.max(r.width / W, r.height / H);
      const x = (e.clientX - r.left - (r.width - W * k) * .5) / k, y = (e.clientY - r.top - (r.height - H * k) * .4) / k;
      if (Math.hypot(x - 150, y - 24) > 17) { taps = 0; return; }
      const now = performance.now(); taps = now - last < 1500 ? taps + 1 : 1; last = now;
      A.blip(300 + taps * 90, .06, 'triangle', .03);
      if (taps >= 5) { taps = 0; unlockEgg(); }
    });
  }

  // Pulsante "Crediti" nella schermata del titolo.
  const tb = document.querySelector('#cutTitle .btns');
  if (tb) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.id = 'credBtn'; b.textContent = G.t("Riconoscimenti");
    b.addEventListener('click', () => { credits(true); });
    tb.appendChild(b);
  }

  /* ---------- sequenze usate dal gioco ---------- */
  // Dopo la missione enc: sala operativa e, dopo la 2, la 4 e la 5, il canale cifrato.
  const between = (enc, win) => roomScene(enc, win).then(() => channel(enc));
  // Dopo l'ultima missione (o la fine anticipata): sala, finale, titoli di coda, messaggio dopo i titoli (solo vittoria).
  const epilogue = (enc, win) => between(enc, win).then(() => finale(win)).then(() => credits(win)).then(() => win ? post() : 0);

  G.story = { call, room: roomScene, news, channel, between, epilogue, finale, credits, post, boot, portrait, halted: null };
})(window.SLC);
