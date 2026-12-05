/* Scudo 3.0, Atto II: scene in pixel delle carte nuove (6 tecniche, 6 difese).
   Stesso formato di js/pix/defense.js: S['nome'] = (battuta, secondi) => disegno su 192x108. Le didascalie stanno in js/sims.js. */
window.SLC = window.SLC || {};
(function (G) {
  const { W, H, C, clamp, c01, lerp, steps, R, P, ping, T, TC, tw, spr, line, disc, bg, mon, cursor, check, SKULL } = G.pix.kit;
  const S = G.pix.scenes;

  /* ---------- mattoncini ---------- */
  const blink = (t, n) => ((t * (n || 4)) | 0) % 2 === 0;
  function hacker(x, y) {
    R(x, y, 22, 14, C.ink); R(x + 1, y + 1, 20, 12, C.red); R(x + 3, y + 3, 16, 8, '#1d0a0e');
    spr(SKULL, x + 7, y + 3, C.rh); R(x - 2, y + 14, 26, 3, C.mut);
  }
  function phone(x, y, scr, w, h) {
    w = w || 30; h = h || 56;
    R(x, y, w, h, C.ink); R(x + 1, y + 1, w - 2, h - 2, C.mut); R(x + 3, y + 4, w - 6, h - 10, scr || C.floor);
    return { x: x + 3, y: y + 4, w: w - 6, h: h - 10 };
  }
  function stamp(t, at, cx, cy, txt, col) {
    if (t < at) return;
    const w = tw(txt, 2) + 10, sh = t < at + .2 ? Math.round(Math.sin(t * 90) * 2) : 0;
    R(cx - w / 2 + sh - 1, cy - 9, w + 2, 18, C.ink); R(cx - w / 2 + sh, cy - 8, w, 16, col || C.rh);
    TC(txt, cx + sh, cy - 5, C.bone, 2);
    ping('st', at, t, 130, .16, 'sawtooth', .03);
  }
  function xmark(cx, cy, r, c) {
    for (let d = -1; d <= 1; d++) { line(cx - r, cy - r + d, cx + r, cy + r + d, C.ink); line(cx - r, cy + r + d, cx + r, cy - r + d, C.ink); }
    line(cx - r, cy - r, cx + r, cy + r, c || C.rh); line(cx - r, cy + r, cx + r, cy - r, c || C.rh);
  }
  function pkt(x, y, c) { R(Math.round(x) - 3, Math.round(y) - 3, 7, 7, C.ink); R(Math.round(x) - 2, Math.round(y) - 2, 5, 5, c); }
  // pacchetto da a verso w: se bloccato rimbalza (true quando respinto)
  function shot(t, st, a, w, z, blocked, c, dur) {
    dur = dur || .8; const p = (t - st) / dur;
    if (p < 0) return false;
    if (p < .5) { const e = steps(p / .5, 12); pkt(lerp(a[0], w[0], e), lerp(a[1], w[1], e), c); return false; }
    if (blocked) {
      const e = steps((p - .5) / .5, 8);
      if (p < .85) xmark(w[0] - 2, w[1], 4, C.rh);
      if (e < 1) pkt(lerp(w[0], a[0], .35 * e), lerp(w[1], a[1], .35 * e), C.mud);
      return true;
    }
    const e = steps((p - .5) / .5, 12); if (e < 1) pkt(lerp(w[0], z[0], e), lerp(w[1], z[1], e), c);
    return false;
  }
  function cloud(cx, cy, col, k) {
    k = k || 1;
    [[-10, 2, 7], [-3, -3, 9], [6, 0, 8], [13, 3, 6]].forEach(([dx, dy, r]) => disc(cx + dx * k, cy + dy * k, r * k, C.ink));
    [[-10, 2, 6], [-3, -3, 8], [6, 0, 7], [13, 3, 5]].forEach(([dx, dy, r]) => disc(cx + dx * k, cy + dy * k, r * k, col || C.bd));
    R(cx - 16 * k, cy + 3 * k, 36 * k, 5 * k, col || C.bd);
  }
  function key(x, y, col) {   // chiave a testa tonda
    x = Math.round(x); y = Math.round(y);
    disc(x + 3, y + 3, 4, C.ink); disc(x + 3, y + 3, 3, col || C.mus); P(x + 3, y + 3, C.ink);
    R(x + 6, y + 2, 12, 3, C.ink); R(x + 6, y + 3, 11, 1, col || C.mus); R(x + 13, y + 5, 2, 3, col || C.mus); R(x + 16, y + 5, 2, 2, col || C.mus);
  }
  // codice QR finto, sempre uguale
  function qr(x, y, k) {
    k = k || 2; R(x, y, 21 * k, 21 * k, C.bone);
    const sq = (a, b) => { R(x + a * k, y + b * k, 7 * k, 7 * k, C.ink); R(x + (a + 1) * k, y + (b + 1) * k, 5 * k, 5 * k, C.bone); R(x + (a + 2) * k, y + (b + 2) * k, 3 * k, 3 * k, C.ink); };
    sq(1, 1); sq(13, 1); sq(1, 13);
    let s = 7;
    for (let j = 0; j < 21; j++) for (let i = 0; i < 21; i++) {
      if ((i < 9 && j < 9) || (i > 11 && j < 9) || (i < 9 && j > 11)) continue;
      s = (s * 1103515245 + 12345) >>> 0; if ((s >> 16) & 1) R(x + i * k, y + j * k, k, k, C.ink);
    }
  }
  function server(x, y, t, col, n) {
    for (let i = 0; i < (n || 2); i++) {
      R(x, y + i * 14, 36, 13, C.ink); R(x + 1, y + 1 + i * 14, 34, 11, C.mud);
      R(x + 4, y + 4 + i * 14, 4, 4, blink(t + i * .1, 3) ? (col || C.bh) : C.felt2); R(x + 12, y + 5 + i * 14, 20, 2, C.mut);
    }
  }
  const panel = (x, y, w, h, title, col) => { R(x, y, w, h, C.ink); R(x + 1, y + 1, w - 2, h - 2, '#0e2236'); R(x + 1, y + 1, w - 2, 7, col || C.blue); T(title, x + 4, y + 2, C.bone); return { x: x + 3, y: y + 10, w: w - 6, h: h - 13 }; };

  /* ================= TECNICHE ================= */
  // Raffica di richieste MFA, 1: la richiesta parte verso il telefono.
  S['mfabomb-ask'] = (b, t) => {
    bg(); hacker(13, 56); TC('ATTACCANTE', 24, 76, C.rh);
    const m = panel(48, 10, 64, 46, 'ACCESSO');
    T('L.BRANDI', m.x + 3, m.y + 3, C.mut); for (let i = 0; i < 10; i++) R(m.x + 3 + i * 5, m.y + 13, 3, 3, C.bone);
    T(G.t("PASSWORD OK"), m.x + 3, m.y + 22, C.bh); check(m.x + 46, m.y + 21, C.bh, 1);
    const n = b === 0 ? (t > 1.2 ? 1 : 0) : clamp(1 + Math.floor(t / .35), 1, 5);
    T('ATTESA 2 FATT.', m.x + 3, m.y + 31, blink(t, 3) ? C.mus : C.mut);
    const ph = phone(142, 14, C.floor);
    TC('LUCA', 157, 74, C.mut); TC('03:12', 157, 80, C.mud);
    for (let i = 0; i < n; i++) { const y = ph.y + 2 + i * 9; R(ph.x + 1, y, ph.w - 2, 8, i === n - 1 ? C.mus : C.bd); TC('OK?', ph.x + ph.w / 2, y + 1, i === n - 1 ? C.ink : C.bone); }
    if (n > 0) for (let i = 0; i < 3; i++) if (blink(t + i * .2, 5)) R(120 + i * 5, 34 - i * 3, 3, 3, C.mus);
    ping('p' + n, 0, t, 700 + n * 40, .06, 'square', .03);
    if (b === 1 && t > 1.6) TC('ANCORA...', 96, 84, C.rh);
  };
  // 2: il contatore sale, il dipendente cede.
  S['mfabomb-ok'] = (b, t) => {
    bg();
    const ph = phone(78, 8, C.floor, 36, 70);
    const cnt = b === 0 ? clamp(1 + Math.floor(t * 12), 1, 23) : 23;
    TC(String(cnt), 96, 92, C.mus, 2); T('RICHIESTE', 120, 94, C.mut);
    R(ph.x + 2, ph.y + 3, ph.w - 4, 14, C.bd); TC('ACCESSO?', ph.x + ph.w / 2, ph.y + 7, C.bone);
    const ok = b === 1 && t > .9;
    R(ph.x + 2, ph.y + 22, 14, 10, ok ? C.bh : C.bd); TC('SI', ph.x + 9, ph.y + 25, ok ? C.ink : C.bone);
    R(ph.x + 18, ph.y + 22, 14, 10, C.red); TC('NO', ph.x + 25, ph.y + 25, C.bone);
    if (b === 0) { TC('23:52', 40, 40, C.mut); TC('02:41', 40, 52, C.mut); T('...', 148, 40, C.mud); }
    if (b === 1) {
      const p = steps(t / .9, 12); cursor(lerp(150, ph.x + 8, p), lerp(90, ph.y + 28, p));
      if (ok) { stamp(t, 1.3, 40, 30, 'DENTRO', C.red); hacker(142, 40); spr(SKULL, 100, 60, C.rh, 2); }
      ping('tap', .9, t, 520, .06, 'square', .03);
    }
  };
  // Account cloud rubato, 1: la chiave dimenticata nello script.
  S['cloud-keys'] = (b, t) => {
    bg(); const m = panel(24, 8, 144, 70, 'DEPLOY.SH');
    ['#!/BIN/SH', G.t("ECHO DEPLOY"), 'REGIONE=EU', 'CLOUD_KEY=AKIA...', G.t("ECHO FATTO")].forEach((l, i) => {
      const y = m.y + 3 + i * 10, hot = i === 3;
      if (hot && t > .5) R(m.x, y - 1, m.w, 9, blink(t, 4) ? '#3a1018' : '#2a0c14');
      T(l, m.x + 3, y, hot && t > .5 ? C.rh : C.mut);
    });
    T(G.t("2 ANNI FA"), m.x + 3, m.y + 54, C.mud);
    if (b === 0) { if (t > .5) ping('k', .5, t, 600, .08, 'square', .03); }
    if (b === 1) { hacker(150, 84); const p = steps(t / 1.3, 14); key(lerp(80, 156, p), lerp(40, 82, p), C.mus); ping('c', 1.3, t, 880, .1, 'square', .03); }
  };
  S['cloud-login'] = (b, t) => {
    bg(); cloud(96, 28, C.bd, 2); TC('CLOUD', 96, 22, C.bone);
    hacker(13, 62); TC('ATTACCANTE', 24, 82, C.rh);
    const m = panel(60, 52, 72, 40, G.t("CONSOLE CLOUD"));
    T('SERVIZIO-BACKUP', m.x + 2, m.y + 3, C.bone);
    if (b === 0) { key(m.x + 4, m.y + 14, C.mus); const n = clamp(Math.floor((t - .3) / .15), 0, 10); for (let i = 0; i < n; i++) R(m.x + 28 + i * 3, m.y + 17, 2, 2, C.bone); }
    else { T(G.t("PAESE NUOVO"), m.x + 2, m.y + 13, C.mus); R(m.x + 2, m.y + 21, 40, 8, C.bd); T(G.t("ACCESSO OK"), m.x + 4, m.y + 22, C.bh); check(m.x + 46, m.y + 21, C.bh, 1); }
    if (b === 1) { for (let i = 0; i < 4; i++) { const p = ((t * 1.5 + i * .25) % 1); P(Math.round(lerp(40, 60, p)), Math.round(lerp(70, 70, p)), C.rh); } ping('ok', .3, t, 520, .08, 'square', .03); }
  };
  // Dati nel cloud, 1: l'elenco degli archivi.
  S['bucket-list'] = (b, t) => {
    bg(); hacker(13, 56); const m = panel(44, 10, 100, 66, G.t("ARCHIVI CLOUD"));
    [['CONTRATTI-2024', 'PRIVATO', C.bh], ['BACKUP-NOTTE', 'PRIVATO', C.bh], ['SCAMBIO-DOC', 'CHIUNQUE', C.rh]].forEach(([n, s, col], i) => {
      const y = m.y + 4 + i * 16, show = c01((t - .3 - i * .35) / .2) > 0;
      if (!show) return;
      R(m.x + 2, y, m.w - 4, 13, i === 2 && b === 1 ? '#3a1018' : C.bd); T(n, m.x + 5, y + 4, C.bone); T(s, m.x + m.w - 4 - tw(s), y + 4, col);
      ping('l' + i, .3 + i * .35, t, 500 + i * 60, .04, 'square', .02);
    });
    if (b === 1) { const p = blink(t, 4); if (p) R(m.x, m.y + 51, m.w, 1, C.rh); TC(G.t("12.300 OGGETTI � LINK PUBBLICO"), 96, 88, C.rh); }
    cursor(lerp(30, 120, steps(t / 1.4, 14)), 60 - 10 * c01(t / 1.4));
  };
  S['bucket-dump'] = (b, t) => {
    bg(); cloud(52, 30, C.bd, 2); TC('ARCHIVIO', 52, 54, C.mut); hacker(150, 52); TC('ATTACCANTE', 161, 72, C.rh);
    for (let i = 0; i < 6; i++) {
      const p = (t * (b === 0 ? .8 : 1.2) + i / 6) % 1; if (t < .3 && b === 0) continue;
      const x = lerp(70, 146, p), y = 36 + Math.sin(p * 6.28 + i) * 4 + i * 2;
      R(Math.round(x), Math.round(y), 9, 11, C.ink); R(Math.round(x) + 1, Math.round(y) + 1, 7, 9, C.bone); R(Math.round(x) + 2, Math.round(y) + 6, 5, 2, C.blue);
    }
    const gb = b === 0 ? lerp(0, 4.2, c01(t / 2.5)) : lerp(4.2, 8.4, c01(t / 2.5));
    R(40, 86, 112, 6, C.ink); R(41, 87, 110 * c01(gb / 8.4), 4, C.rh); TC(gb.toFixed(1).replace('.', ',') + ' GB', 96, 96, C.mus);
    ping('d', .5, t, 300, .04, 'triangle', .02);
  };
  // QR code truffa
  S['qr-mail'] = (b, t) => {
    bg(); const m = panel(34, 6, 124, 78, 'POSTA');
    T(G.t("RIATTIVA ACCESSO"), m.x + 3, m.y + 3, C.bone); T(G.t("SCANSIONA PER CONFERMARE"), m.x + 3, m.y + 12, C.mut);
    qr(m.x + 36, m.y + 22, 2);
    if (b === 1) {
      const sx = lerp(m.x + 36, m.x + 78, steps((t % 1.6) / 1.6, 12)); R(sx, m.y + 22, 1, 42, C.bh);
      R(m.x + 90, m.y + 24, 28, 20, C.floor); T('FILTRO', m.x + 94, m.y + 26, C.mut); T('TESTO:0', m.x + 92, m.y + 33, C.mus); T('PASSA', m.x + 94, m.y + 40, C.bh);
      check(m.x + 96, m.y + 48, C.bh, 1);
    }
    if (b === 0) ping('m', .3, t, 660, .08, 'triangle', .03);
    if (b === 1) ping('p', 1.2, t, 740, .06, 'square', .02);
  };
  S['qr-page'] = (b, t) => {
    bg(); hacker(150, 60); TC('ATTACCANTE', 161, 80, C.rh);
    const ph = phone(30, 10, C.bone, 44, 84);
    R(ph.x, ph.y, ph.w, 7, C.blue); T('ACCESSO', ph.x + 2, ph.y + 1, C.bone);
    R(ph.x + 3, ph.y + 14, ph.w - 6, 8, C.mut); T('M.FERRI', ph.x + 5, ph.y + 16, C.ink);
    const n = b === 0 ? 0 : clamp(Math.floor(t / .12), 0, 8);
    R(ph.x + 3, ph.y + 27, ph.w - 6, 8, C.mut); for (let i = 0; i < n; i++) R(ph.x + 5 + i * 4, ph.y + 30, 2, 2, C.ink);
    R(ph.x + 3, ph.y + 42, ph.w - 6, 9, C.blue); TC('ENTRA', ph.x + ph.w / 2, ph.y + 44, C.bone);
    T(G.t("DOMINIO STRANO"), 80, 12, C.rh);
    if (b === 0) { qr(100, 28, 2); const p = steps(t / 1.2, 12); R(Math.round(lerp(80, 100, p)), 30, 2, 2, C.mus); }
    if (b === 1 && t > 1.2) { for (let i = 0; i < 5; i++) { const p = (t * 1.8 + i * .2) % 1; pkt(lerp(78, 148, p), lerp(50, 66, p), C.rh); } TC('CREDENZIALI', 118, 90, C.rh); ping('s', 1.2, t, 200, .12, 'sawtooth', .03); }
  };
  // Voce clonata
  const wave = (x, y, w, t, amp, col) => { for (let i = 0; i < w; i += 2) { const a = Math.abs(Math.sin(i * .5 + t * 9) * Math.sin(i * .13 + 1)) * amp; R(x + i, y - Math.round(a), 1, Math.round(a * 2) + 1, col || C.rh); } };
  S['voice-call'] = (b, t) => {
    bg(); const ring = Math.floor(t * 8) % 2;
    const ph = phone(74 + (b === 0 ? ring : 0), 10, C.floor, 44, 80);
    TC(G.t("ASSIST. IT"), ph.x + ph.w / 2, ph.y + 4, C.bone); R(ph.x + ph.w / 2 - 6, ph.y + 14, 12, 12, C.bd); disc(ph.x + ph.w / 2, ph.y + 19, 3, C.bh);
    TC('INTERNO', ph.x + ph.w / 2, ph.y + 30, C.mut);
    R(ph.x + 4, ph.y + 44, 14, 10, C.bh); TC('SI', ph.x + 11, ph.y + 47, C.ink); R(ph.x + ph.w - 18, ph.y + 44, 14, 10, C.red);
    if (b === 0) { ping('r', 0, t, 880, .1, 'square', .03); for (let i = 1; i <= 3; i++) if (blink(t + i * .1, 5)) { R(64 - i * 6, 40 - i * 2, 2, 8 + i * 2, C.mus); R(128 + i * 6, 40 - i * 2, 2, 8 + i * 2, C.mus); } }
    else { R(10, 70, 172, 30, C.ink); R(11, 71, 170, 28, '#14202e'); wave(16, 85, 160, t, 12, C.rh); T(G.t("VOCE SINTETICA"), 14, 73, C.rh); T(G.t("DA POCHI SECONDI"), 112, 73, C.mus); hacker(13, 20); TC('ATTACCANTE', 24, 40, C.rh); }
  };
  S['voice-code'] = (b, t) => {
    bg(); const ph = phone(18, 12, C.floor, 44, 80);
    R(ph.x + 3, ph.y + 4, ph.w - 6, 24, C.bd); T('CODICE', ph.x + 6, ph.y + 7, C.mut); T('482 913', ph.x + 6, ph.y + 17, C.bone, 1);
    hacker(140, 50); TC('ATTACCANTE', 151, 70, C.rh);
    R(76, 26, 56, 24, C.ink); R(77, 27, 54, 22, '#14202e'); T(G.t("LEGGIMI IL CODICE"), 80, 30, C.mus); T('E URGENTE', 80, 40, C.mut);
    if (b === 0) { for (let i = 0; i < 4; i++) if (blink(t + i * .15, 4)) R(70 - i * 5, 62, 2, 5 + i, C.mus); }
    else {
      ['4', '8', '2', '9', '1', '3'].forEach((d, i) => { const p = c01((t - .2 - i * .15) / .5); if (p > 0 && p < 1) T(d, lerp(66, 138, steps(p, 10)), 80 - Math.sin(p * 3.14) * 12, C.bone, 2); });
      if (t > 1.5) stamp(t, 1.5, 96, 94, 'DENTRO', C.red);
      ping('k', .2, t, 640, .05, 'square', .02);
    }
  };
  // Console di gestione abusata
  const GRID = (x, y, n, red, t) => { for (let i = 0; i < n; i++) { const cx = x + (i % 10) * 12, cy = y + (i / 10 | 0) * 12; R(cx, cy, 10, 9, C.ink); R(cx + 1, cy + 1, 8, 7, i < red ? C.red : C.mud); if (i < red) P(cx + 4, cy + 3, C.rh); else R(cx + 2, cy + 2, 6, 3, C.felt2); } };
  S['console-take'] = (b, t) => {
    bg(); hacker(13, 14); TC('HACKER', 24, 34, C.rh);
    const m = panel(42, 6, 140, 94, G.t("GESTIONE CLIENTI"));
    GRID(m.x + 5, m.y + 10, 40, 0, t); T('40 AZIENDE', m.x + 5, m.y + 3, C.mut);
    if (b === 0) { const p = steps(t / 1.2, 12); for (let i = 0; i < 4; i++) P(Math.round(lerp(28, 42, (p + i / 4) % 1)), 30 + i, C.rh); if (t > 1.2) stamp(t, 1.2, 112, 60, 'ADMIN', C.red); }
    else { R(m.x + 5, m.y + 54, 120, 10, C.bd); T(G.t("CONSOLE DEL FORNITORE"), m.x + 8, m.y + 57, C.bone); TC('TUTTI I CLIENTI', 112, 88, C.rh); }
  };
  S['console-push'] = (b, t) => {
    bg(); const m = panel(8, 6, 176, 96, b === 0 ? G.t("NUOVA ATTIVITA") : 'ESECUZIONE');
    if (b === 0) {
      T(G.t("ESEGUI SU: TUTTI"), m.x + 6, m.y + 6, C.bone); T(G.t("FILE: AGGIORNAMENTO_AGENTE.EXE"), m.x + 6, m.y + 18, C.mus);
      R(m.x + 6, m.y + 34, 52, 12, C.bd); TC('INVIA', m.x + 32, m.y + 38, C.bone);
      cursor(lerp(110, m.x + 40, steps(t / 1.2, 12)), lerp(90, m.y + 40, steps(t / 1.2, 12)));
      if (t > 1.2) { TC('1.200 COMPUTER', 96, 80, C.rh); ping('s', 1.2, t, 160, .14, 'sawtooth', .03); }
      GRID(m.x + 6, m.y + 52, 10, 0, t);
    } else {
      const n = Math.min(40, Math.floor(t * 18)); GRID(m.x + 10, m.y + 6, 40, n, t); TC(G.t("OGNUNO LO VEDE COME UN ORDINE DEL FORNITORE"), 96, 92, C.mut);
      if (n > 0 && n < 40) ping('p' + n, 0, t, 220 + n * 12, .03, 'square', .015);
    }
  };

  /* ================= DIFESE ================= */
  S['fido-key'] = (b, t) => {
    bg(); hacker(13, 56); TC('ATTACCANTE', 24, 76, C.rh);
    const m = panel(52, 8, 78, 54, 'ACCESSO'); T('L.BRANDI', m.x + 3, m.y + 3, C.mut); T(G.t("PASSWORD OK"), m.x + 3, m.y + 13, C.bh); check(m.x + 48, m.y + 12, C.bh, 1);
    const kx = b === 0 ? lerp(146, 130, steps(t / 1, 8)) : 134;
    R(138, 20, 44, 40, C.ink); R(139, 21, 42, 38, C.felt2); TC(G.t("SITO VERO"), 160, 24, C.bh); T('PORTALE', 150, 36, C.mut);
    key(kx, 72, C.bh); TC('CHIAVE', 148, 90, C.mut);
    if (b === 0) { T(G.t("SERVE LA CHIAVE"), m.x + 3, m.y + 25, C.mus); }
    if (b >= 1) {
      T(G.t("SITO FALSO?"), m.x + 3, m.y + 25, C.rh); R(m.x + 3, m.y + 33, 64, 9, C.red); T(G.t("NESSUNA RISPOSTA"), m.x + 5, m.y + 35, C.bone);
      for (let i = 0; i < 3; i++) { const p = (t * 1.2 + i * .33) % 1; if (b === 1) pkt(lerp(146, 130, p), 78 - p * 20, C.mus); }
      if (b === 1) xmark(112, 76, 5, C.rh);
    }
    if (b === 2) { stamp(t, .5, 96, 96, G.t("ACCESSO NEGATO")); }
  };
  S['sbom-check'] = (b, t) => {
    bg(); const m = panel(8, 6, 84, 92, 'DICHIARATI: 41');
    for (let i = 0; i < 8; i++) { R(m.x + 2, m.y + 2 + i * 9, 70, 7, C.bd); R(m.x + 4, m.y + 4 + i * 9, 20 + (i * 7) % 30, 2, C.bone); check(m.x + 66, m.y + 1 + i * 9, C.bh, 1); }
    const n = panel(100, 6, 84, 92, b === 0 ? G.t("NEL PACCHETTO") : 'TROVATI: 42');
    const rows = b === 0 ? Math.min(8, Math.floor(t * 4) + 1) : 9;
    for (let i = 0; i < Math.min(rows, 8); i++) { R(n.x + 2, n.y + 2 + i * 9, 70, 7, C.bd); R(n.x + 4, n.y + 4 + i * 9, 20 + (i * 7) % 30, 2, C.bone); }
    if (b >= 1) { const y = n.y + 2 + 8 * 9; R(n.x + 2, y, 70, 9, blink(t, 4) ? C.red : '#5a1a12'); T(G.t("NON PREVISTA"), n.x + 4, y + 2, C.bone); ping('w', .3, t, 180, .1, 'sawtooth', .03); }
    if (b === 2) stamp(t, .6, 96, 54, 'SOSPESO');
  };
  S['waf-filter'] = (b, t) => {
    bg(); hacker(13, 40); TC('ATTACCANTE', 24, 60, C.rh); server(146, 28, t, C.bh, 2); TC('PROGRAMMA', 164, 62, C.mut);
    if (b >= 1) { R(92, 6, 8, 96, C.ink); R(93, 6, 6, 96, C.bd); for (let y = 8; y < 100; y += 4) R(93, y, 6, 1, C.felt2); TC('WAF', 96, 0, C.bone); }
    if (b === 0) { T('1 OR 1=1', 44, 30, C.rh); for (let i = 0; i < 3; i++) shot(t, .3 + i * .7, [34, 52], [146, 52], [150, 46], false, C.rh); }
    else { for (let i = 0; i < 3; i++) { const r = shot(t, .3 + i * .7, [34, 52], [90, 52], [150, 52], true, C.rh); if (r) ping('b' + i, .8 + i * .7, t, 160, .08, 'sawtooth', .03); } T(G.t("REGOLA: SQL"), 62, 74, C.mus); }
    if (b === 2) { stamp(t, 1.6, 96, 96, 'BLOCCATO'); T(G.t("FALLA APERTA"), 132, 78, C.mus); }
  };
  S['casb-cloud'] = (b, t) => {
    bg(); cloud(96, 24, C.bd, 2); TC('CLOUD', 96, 18, C.bone);
    const m = panel(14, 50, 164, 48, b === 0 ? 'ACCESSI' : 'CONTROLLO');
    if (b === 0) { T('SERVIZIO-BACKUP', m.x + 3, m.y + 4, C.bone); T(G.t("PAESE INSOLITO"), m.x + 3, m.y + 14, C.mus); if (blink(t, 3)) R(m.x + 100, m.y + 4, 40, 12, C.rh); T('ALLARME', m.x + 104, m.y + 8, C.bone); ping('a', .2, t, 440, .1, 'square', .03); }
    else if (b === 1) { T('SCAMBIO-DOCUMENTI', m.x + 3, m.y + 4, C.bone); T(G.t("LETTURA: CHIUNQUE HA IL LINK"), m.x + 3, m.y + 14, C.rh); R(m.x + 3, m.y + 24, 60, 8, blink(t, 4) ? C.red : '#5a1a12'); T(G.t("TROPPO APERTO"), m.x + 5, m.y + 25, C.bone); }
    else { T(G.t("SERVIZIO-BACKUP SOSPESO"), m.x + 3, m.y + 4, C.bh); T(G.t("ARCHIVIO ORA PRIVATO"), m.x + 3, m.y + 14, C.bh); lock(m.x + 120, m.y + 8, C.bh); stamp(t, .4, 96, 93, 'FERMATO', C.bd); }
  };
  function lock(x, y, col) { R(x - 1, y - 1, 11, 12, C.ink); R(x + 1, y + 4, 7, 6, col || C.bh); R(x + 2, y, 5, 5, C.bone); R(x + 3, y + 1, 3, 3, C.ink); R(x + 4, y + 6, 1, 2, C.ink); }
  S['honey-token'] = (b, t) => {
    bg(); const m = panel(8, 8, 90, 58, 'DEPLOY.SH');
    [G.t("ECHO DEPLOY"), 'REGIONE=EU', 'BACKUP-FINANZA=', G.t("ECHO FATTO")].forEach((l, i) => T(l, m.x + 3, m.y + 3 + i * 10, i === 2 ? C.mus : C.mut));
    key(m.x + 60, m.y + 24, C.mus); T('ESCA', m.x + 62, m.y + 38, C.mus);
    hacker(140, 56); TC('ATTACCANTE', 151, 76, C.rh);
    if (b >= 1) { const p = steps((t - .2) / 1, 12); key(lerp(m.x + 60, 146, p), lerp(m.y + 24, 60, p), C.rh); }
    if (b >= 1 && t > 1.2) { const on = blink(t, 6); R(112, 10, 70, 30, on ? C.red : '#5a1a12'); R(113, 11, 68, 28, on ? C.rh : C.red); TC('ALLARME', 147, 18, C.bone, 2); ping('al', 1.2, t, 440, .15, 'square', .04); }
    if (b === 2) { stamp(t, .6, 96, 92, G.t("ACCOUNT BLOCCATO")); }
  };
  S['mgmt-lock'] = (b, t) => {
    bg(); hacker(13, 24); TC('INTERNET', 24, 44, C.rh);
    const m = panel(106, 6, 82, 52, 'CONSOLE'); GRID(m.x + 3, m.y + 3, 6, 0, t); TC('40 CLIENTI', 147, 56, C.mut);
    R(78, 6, 8, 96, C.ink); R(79, 6, 6, 96, C.bd); for (let y = 8; y < 100; y += 4) R(79, y, 6, 1, C.felt2); TC('VPN', 82, 0, C.bone);
    if (b === 0) { lock(80, 40, C.bone); T(G.t("SOLO RETE INTERNA"), 8, 70, C.mus); }
    if (b === 1) { for (let i = 0; i < 3; i++) { const r = shot(t, .3 + i * .7, [30, 34], [76, 34], [112, 34], true, C.rh); if (r) ping('b' + i, .8 + i * .7, t, 160, .08, 'sawtooth', .03); } T(G.t("NESSUNA RISPOSTA"), 8, 70, C.rh); }
    if (b === 2) {
      R(10, 78, 16, 16, C.ink); R(11, 79, 14, 14, C.blue); TC('ADM', 18, 83, C.bone);
      const p = steps(t / 1.2, 12); pkt(lerp(30, 108, p), 86 - p * 52, C.bh); T('+ 2 FATTORE', 36, 90, C.bh);
      if (t > 1.3) stamp(t, 1.3, 96, 96, G.t("SOLO CHI DEVE"), C.bd);
    }
  };
})(window.SLC);
