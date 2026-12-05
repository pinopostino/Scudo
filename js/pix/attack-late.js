/* Scene pixel delle tecniche di installazione, comando e obiettivo: vedi js/pixscenes.js e il formato in testa a js/sims.js.
   Ogni scena è S['nome'] = (battuta, secondi) => { ... } e si attacca alla finestra giusta in fondo al file. */
window.SLC = window.SLC || {};
(function (G) {
  const { C, clamp, c01, ease, lerp, steps, R, P, ping, T, TC, tw, spr, line, disc, bg, mon, lock, cursor, bug, check, laptop, SKULL } = G.pix.kit;
  const S = G.pix.scenes;
  const SKIN = '#e0b48c', NAVY = '#0e2236', PAN = '#13293b';

  /* ---------- mattoncini condivisi ---------- */
  const typed = (s, t, cps) => s.slice(0, Math.max(0, Math.floor(t * cps)));
  const blink = (t, hz) => ((t * (hz || 3)) | 0) % 2 === 0;
  function wbox(x, y, w, h, title, col) {
    R(x - 1, y - 1, w + 2, h + 2, C.ink); R(x, y, w, h, PAN); R(x, y, w, 8, col || C.blue); T(title, x + 3, y + 1, C.bone);
  }
  function rack(x, y, t, col) {
    x = Math.round(x);
    R(x, y, 28, 48, C.ink); R(x + 1, y + 1, 26, 46, C.mud);
    for (let i = 0; i < 3; i++) {
      R(x + 3, y + 4 + i * 14, 22, 11, C.ink);
      R(x + 5, y + 7 + i * 14, 3, 3, ((t * 4 + i) | 0) % 2 ? col : C.mud);
      R(x + 11, y + 8 + i * 14, 12, 2, C.mut);
    }
  }
  function person(x, y, body) {
    R(x + 2, y, 5, 5, SKIN); R(x + 2, y, 5, 2, C.ink); R(x + 1, y + 6, 7, 7, body);
    R(x + 2, y + 13, 2, 4, C.ink); R(x + 5, y + 13, 2, 4, C.ink);
  }
  function hacker(x, y) {
    R(x, y - 1, 9, 8, C.ink); R(x + 2, y + 2, 5, 3, '#2a0a0e'); P(x + 3, y + 3, C.rh); P(x + 5, y + 3, C.rh);
    R(x + 1, y + 7, 7, 7, C.red); R(x + 2, y + 14, 2, 4, C.ink); R(x + 5, y + 14, 2, 4, C.ink);
  }
  function cloud(x, y, col) {
    disc(x + 8, y + 8, 6, col); disc(x + 16, y + 6, 7, col); disc(x + 24, y + 9, 5, col); R(x + 6, y + 9, 19, 5, col);
  }
  function key(x, y, col) {
    x = Math.round(x); y = Math.round(y);
    disc(x + 3, y + 3, 3, col); P(x + 3, y + 3, C.ink); R(x + 6, y + 3, 12, 2, col); R(x + 14, y + 5, 2, 3, col); R(x + 10, y + 5, 2, 2, col);
  }
  function pkt(x, y, col) {
    x = Math.round(x); y = Math.round(y);
    R(x - 1, y - 1, 9, 7, C.ink); R(x, y, 7, 5, col); P(x + 3, y + 2, C.bone);
  }
  function moon(x, y) { disc(x, y, 6, C.mus); disc(x + 3, y - 2, 5, C.felt); }
  function stars(t) {
    [[10, 8], [40, 14], [74, 6], [120, 12], [150, 5], [178, 16], [96, 20], [26, 30]].forEach(([x, y], i) => { if (blink(t + i * .3, 1.5) || i % 2) P(x, y, C.bone); });
  }
  function clock(x, y, txt, col) { R(x, y, 23, 9, C.ink); R(x + 1, y + 1, 21, 7, '#1c0c12'); T(txt, x + 2, y + 2, col || C.mus); }
  const SH = ['XXXXXXX', 'XwwXwwX', 'XwwXwwX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  function shield(x, y, col, k) { spr(SH, Math.round(x), Math.round(y), col, k || 1); }
  const CROWN = ['X.X.X.X', 'XXXXXXX', 'XXXXXXX'];
  const GEAR = ['..XX..XX..', '.XXXXXXXX.', 'XXXX..XXXX', '.XX....XX.', '.XX....XX.', 'XXXX..XXXX', '.XXXXXXXX.', '..XX..XX..'];
  function lens(cx, cy) {
    for (let a = 0; a < 32; a++) { const r = a / 32 * 6.283; P(Math.round(cx + Math.cos(r) * 8), Math.round(cy + Math.sin(r) * 8), C.bone); P(Math.round(cx + Math.cos(r) * 9), Math.round(cy + Math.sin(r) * 9), C.ink); }
    line(cx + 6, cy + 6, cx + 14, cy + 14, C.mus); line(cx + 7, cy + 6, cx + 15, cy + 14, C.mus);
  }
  function arrow(x0, y0, x1, y1, col) {   // freccia semplice
    line(x0, y0, x1, y1, col);
    const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0);
    if (dy === 0) { line(x1, y1, x1 - 3 * dx, y1 - 3, col); line(x1, y1, x1 - 3 * dx, y1 + 3, col); }
    else { line(x1, y1, x1 - 3, y1 - 3 * dy, col); line(x1, y1, x1 + 3, y1 - 3 * dy, col); }
  }

  /* ---------- Exploit: applicazione pubblica ---------- */
  S['web-exploit'] = (b, t) => {
    bg(); laptop(8, 48);
    if (b === 0) {
      rack(144, 30, t, C.bh); TC(G.t("PORTALE CLIENTI"), 158, 18, C.bone);
      R(59, 15, 68, 54, C.ink); R(60, 16, 66, 52, PAN);
      TC('STRUTS 2.3.31', 93, 20, C.bone);
      R(76, 32, 34, 20, C.mud); R(77, 33, 32, 18, C.mut);
      TC('PATCH', 93, 36, C.ink); TC('CVE-2017-5638', 93, 44, C.red);
      if (t > 1) { for (let o = 0; o < 2; o++) { line(76 + o, 32, 110 + o, 52, C.rh); line(110 + o, 32, 76 + o, 52, C.rh); } }
      if (t > 1.5 && blink(t, 3)) TC(G.t("MAI INSTALLATA"), 93, 57, C.rh);
      ping('x', 1, t, 180, .12, 'sawtooth', .025);
    } else {
      const e = steps(t / 1.5, 15), px = lerp(46, 138, e), hit = t > 1.6;
      const sh = hit && t < 2.2 ? ((t * 30 | 0) % 2 ? 2 : -2) : 0;
      rack(144 + sh, 30, hit ? 0 : t, C.bh);
      if (hit) { for (let i = 0; i < 3; i++) R(149 + sh, 37 + i * 14, 3, 3, C.rh); spr(SKULL, 153, 14, C.rh); T('!', 172, 14, C.mus, 2); R(130, 52, 10, 4, 'rgba(238,79,58,.5)'); }
      if (!hit) { for (let i = 1; i < 5; i++) P(Math.round(px - i * 5), 58, C.mus); pkt(px, 56, C.mus); }
      TC(G.t("RICHIESTA MANIPOLATA"), 92, 84, C.mus);
      ping('go', .1, t, 330, .07, 'triangle', .03); ping('hit', 1.6, t, 140, .18, 'sawtooth', .03);
    }
  };

  S['web-log'] = (b, t) => {
    bg();
    if (b === 0) {
      wbox(14, 10, 164, 66, G.t("REGISTRO DEL SERVER WEB"), C.bd);
      const rows = [['10:42:07 GET /ACCEDI 200', C.mut], ['10:42:09 POST /CARICA', C.rh], [G.t("INTESTAZIONE ANOMALA 2.1 KB"), C.rh], [G.t("IL SERVER ESEGUE UN COMANDO"), C.mus]];
      rows.forEach(([s, c], i) => { const at = .3 + i * .7; if (t > at) { if (i > 0 && i < 3) R(18, 22 + i * 11, 156, 9, 'rgba(168,44,28,.45)'); T(s, 22, 24 + i * 11, i === 0 ? C.mut : C.bone); ping('r' + i, at, t, 300 + i * 90, .05, 'square', .02); } });
      if (t > 1.6 && blink(t, 3)) R(10, 31, 3, 9, C.rh);
    } else {
      rack(130, 28, t, C.rh); TC(G.t("SERVER WEB"), 144, 80, C.mut);
      hacker(22, 52); R(14, 40, 14, 3, C.mud);   // barra del burattinaio
      const sag = Math.round(Math.sin(t * 5) * 2);
      [[16, 134], [20, 140], [26, 146]].forEach(([x0, x1], i) => { for (let k = 0; k <= 30; k++) { const p = k / 30; P(Math.round(lerp(x0, x1, p)), Math.round(lerp(42, 27 + i * 2, p) + Math.sin(p * 3.14) * (6 + sag)), C.rh); } });
      R(14, 40, 14, 3, C.mut);
      if (t > 1) TC(G.t("ORDINI DA FUORI"), 80, 90, C.rh);
      ping('t', .2, t, 220, .1, 'sawtooth', .02);
    }
  };

  /* ---------- Exploit: macro ---------- */
  S['macro-prompt'] = (b, t) => {
    bg(0);
    R(14, 6, 164, 96, C.ink); R(15, 7, 162, 94, C.bone);
    R(15, 7, 162, 9, '#1d6f42'); T('FATTURA_2291.XLSM', 20, 9, C.bone);
    for (let i = 0; i < 7; i++) { R(15, 40 + i * 8, 162, 1, C.mut); }
    for (let i = 1; i < 6; i++) R(15 + i * 27, 40, 1, 56, C.mut);
    const broken = b === 1 && t > 1.7;
    R(15, 17, 162, 15, broken ? C.rh : C.mus);
    if (!broken) shield(20, 19, C.mud, 1); else { shield(20, 19, C.mud, 1); line(21, 18, 28, 29, C.ink); }
    T(broken ? G.t("MACRO ATTIVE") : G.t("MACRO DISATTIVATE"), 32, 22, C.ink);
    R(120, 20, 52, 9, C.ink); R(121, 21, 50, 7, b === 1 && t > 1.4 ? C.mut : C.bone); TC('ABILITA', 146, 22, C.ink);
    // esca: contenuto sfocato
    R(24, 50, 100, 4, C.mut); R(24, 60, 70, 4, C.mut); R(24, 70, 86, 4, C.mut);
    if (b === 0) { TC(G.t("PER VEDERE LA FATTURA"), 96, 84, C.red); }
    else {
      const cp = steps(t / 1.3, 13);
      if (!broken) cursor(lerp(150, 140, cp), lerp(80, 25, cp)); else cursor(140, 25);
      if (t > 1.4 && t < 1.7) { const r = (t - 1.4) * 40; R(146 - r / 2, 24 - r / 2, r, 1, C.ink); }
      if (broken) { for (let i = 0; i < 5; i++) { const e = c01((t - 1.7) / .5); P(Math.round(24 + i * 3 + e * (i - 2) * 8), Math.round(24 + e * 14 + i), C.mud); } T('!', 95, 70, C.rh, 3); }
      ping('click', 1.4, t, 520, .06, 'square', .03); ping('crack', 1.7, t, 150, .15, 'sawtooth', .03);
    }
  };

  S['macro-run'] = (b, t) => {
    bg();
    if (b === 0) {
      cloud(18, 6, C.mud); T('CDN-UPDATE.EXAMPLE', 56, 8, C.rh);
      const m = mon(104, 34, 70, 46, NAVY); R(m.x + 6, m.y + 6, 24, 12, C.bone); T('XLSM', m.x + 8, m.y + 9, C.ink);
      const pr = c01((t - .2) / 2);
      R(m.x + 6, m.y + 24, 52, 7, C.ink); R(m.x + 7, m.y + 25, 50, 5, C.felt2); R(m.x + 7, m.y + 25, 50 * pr, 5, C.rh); T('A.BIN', m.x + 6, m.y + 33, C.mut);
      for (let i = 0; i < 4; i++) { const p = ((t * 1.6 + i / 4) % 1), x = lerp(44, 120, p), y = lerp(26, 40, p); if (t > .2) { R(x - 2, y - 2, 6, 6, C.ink); R(x - 1, y - 1, 4, 4, C.rh); } }
      line(44, 24, 112, 38, C.mud);
      TC(G.t("PC DI MARTA"), 139, 92, C.mut);
      ping('d', .3, t, 240, .08, 'triangle', .02);
    } else {
      const m = mon(40, 8, 112, 70, NAVY);
      R(m.x, m.y, m.w, m.h, C.bone); R(m.x, m.y, m.w, 8, '#1d6f42'); T('FATTURA 2291', m.x + 3, m.y + 2, C.bone);
      for (let i = 0; i < 5; i++) R(m.x + 6, m.y + 16 + i * 8, 60 + (i % 2) * 20, 3, C.mut);
      const out = c01((t - .5) / 1.2);
      const wx = m.x + m.w - 32, wy = m.y + 42 - out * 6;
      if (out > 0) { R(wx, wy, 30, 20, C.ink); R(wx + 1, wy + 1, 28, 18, C.red); spr(SKULL, wx + 10, wy + 5, C.bone); }
      R(m.x + 6, m.y + 16, 40, 30, C.bone); for (let i = 0; i < 3; i++) R(m.x + 8, m.y + 18 + i * 8, 36, 3, C.mut);
      person(14, 62, C.bd); T('?', 22, 52 + (blink(t, 2) ? 0 : 1), C.mus, 2);
      TC(G.t("MARTA NON NOTA NULLA"), 96, 92, C.mut);
      ping('s', .5, t, 190, .1, 'sawtooth', .02);
    }
  };

  /* ---------- Exploit: account validi ---------- */
  S['leak-market'] = (b, t) => {
    bg();
    if (b === 0) {
      R(0, 0, W0(), 14, C.red); TC(G.t("MERCATO NERO"), 96, 4, C.bone);
      for (let i = 0; i < 3; i++) { R(16 + i * 24, 76, 20, 14, C.ink); R(17 + i * 24, 77, 18, 12, C.mud); T('DB', 21 + i * 24, 80, C.mut); }
      hacker(16, 56);
      wbox(88, 20, 96, 56, G.t("FORUM IDRAULICA 2024"), C.bd);
      T('40000 ACCOUNT', 94, 31, C.mus);
      for (let i = 0; i < 4; i++) R(92, 41 + i * 8, 40 + (i * 13) % 22, 3, C.mud);
      const hi = t > 1.1;
      R(91, 66 - 2, 90, 9, hi ? C.rh : PAN); T(G.t("L.BRANDI: POMPE2019!"), 94, 66, hi ? C.bone : C.mud);
      if (hi) { const cx = 180 - Math.round(Math.sin(t * 6)); cursor(cx - 20, 72); }
      ping('f', 1.1, t, 700, .1, 'square', .03);
    } else {
      person(86, 40, C.bd); TC('LUCA', 90, 62, C.mut);
      const e = steps(t / 1.4, 14);
      key(lerp(96, 36, e), 30 + Math.round(Math.sin(e * 3.14) * -6), C.mus);
      key(lerp(96, 150, e), 30 + Math.round(Math.sin(e * 3.14) * -6), C.mus);
      T('POMPE2019!', 76, 24, C.mus);
      const open2 = t > 1.5;
      [[16, 'FORUM', 0], [140, 'LAVORO', 1]].forEach(([x, nm, w]) => {
        R(x, 32, 32, 46, C.ink); R(x + 2, 34, 28, 44, open2 && w ? '#02060a' : C.felt2);
        if (!(open2 && w)) lock(x + 12, 46, C.mus);
        TC(nm, x + 16, 82, C.mut);
      });
      if (open2) { hacker(150, 50); T('!', 176, 38, C.rh, 3); }
      ping('k', 1.4, t, 600, .06, 'square', .03); ping('o', 1.6, t, 150, .15, 'sawtooth', .03);
    }
  };
  const W0 = () => 192;

  S['vpn-login'] = (b, t) => {
    bg();
    if (b === 0) {
      const m = mon(32, 8, 128, 72, NAVY);
      R(m.x, m.y, m.w, m.h, PAN); R(m.x, m.y, m.w, 8, C.blue); T(G.t("VPN AZIENDALE"), m.x + 3, m.y + 1, C.bone);
      T('UTENTE', m.x + 6, m.y + 14, C.mut); R(m.x + 40, m.y + 12, 70, 9, C.ink); T(typed('L.BRANDI', t, 10), m.x + 43, m.y + 14, C.bone);
      T('PASSWORD', m.x + 6, m.y + 27, C.mut); R(m.x + 40, m.y + 25, 70, 9, C.ink); for (let i = 0; i < Math.min(10, Math.max(0, Math.floor((t - .9) * 10))); i++) R(m.x + 44 + i * 6, m.y + 28, 4, 4, C.bone);
      const press = t > 2.1;
      R(m.x + 40, m.y + 40, 40, 11, C.ink); R(m.x + 41, m.y + 41, 38, 9, press ? C.bh : C.blue); TC('CONNETTI', m.x + 60, m.y + 43, C.bone);
      if (t > 1.7 && !press) cursor(m.x + 74, m.y + 46); else if (press) cursor(m.x + 74, m.y + 46);
      moon(172, 18); clock(150, 34, '02:14');
      ping('p', .2, t, 440, .02, 'square', .01); ping('c', 2.1, t, 520, .07, 'square', .03);
    } else {
      R(70, 20, 52, 56, C.ink); R(72, 22, 48, 54, C.bd); TC('VPN', 96, 26, C.bone);
      const open = c01((t - .3) / .6);
      R(76, 34, 40, 42, '#02060a'); R(76, 34, 40 * (1 - open), 42, C.mut);
      if (open > .8) { const wx = lerp(10, 90, steps((t - .9) / 1.2, 12)); hacker(wx, 56); }
      R(0, 76, 192, 1, C.felt2);
      check(142, 24, C.bh, 3); TC(G.t("ACCESSO OK"), 160, 46, C.bh);
      R(18, 20, 20, 20, C.ink); R(19, 21, 18, 18, C.mud); T('ZZ', 22, 26, C.mut); T('Z', 28, 31, C.mut);
      R(25, 41, 6, 2, C.mut); TC('ALLARME', 28, 48, C.mut);
      if (t > 1.6) TC(G.t("PAESE MAI VISTO"), 96, 88, C.mus);
      ping('o', .3, t, 600, .1, 'square', .03); ping('w', 1.6, t, 180, .1, 'triangle', .02);
    }
  };

  /* ---------- Installazione: avvio automatico ---------- */
  S['run-key'] = (b, t) => {
    bg();
    wbox(12, 8, 168, 62, G.t("REGISTRO: RUN"), C.bd);
    const rows = ['ANTIVIRUS', 'STAMPANTE', 'AGGIORNAMENTOGRAFICA'];
    R(16, 22, 160, 9, PAN); T('ANTIVIRUS', 20, 24, C.mut); R(16, 33, 160, 9, PAN); T(G.t("DRIVER STAMPANTE"), 20, 35, C.mut);
    const slide = b === 0 ? c01((t - .3) / 1.2) : 1;
    if (slide > 0) { R(16 + (1 - slide) * 150, 44, 160, 9, C.rh); T(rows[2], 20 + (1 - slide) * 150, 46, C.bone); }
    if (b === 0) { if (t > 1.6) TC('...\\GFXUPD.EXE', 96, 58, C.mus); ping('n', .3, t, 300, .08, 'square', .02); ping('e', 1.5, t, 180, .1, 'sawtooth', .02); }
    else {
      bug(40, 78, t);
      const e = c01((t - .4) / .5);
      R(36, 70, 18, 4 - 0, C.bone); R(34, 72, 22, 8, C.bone); P(40, 74, C.ink); P(50, 74, C.ink); R(41, 77, 8, 1, C.ink); P(40, 76, C.ink); P(50, 76, C.ink);
      if (e > 0) { R(80, 76, 90, 14, C.ink); R(81, 77, 88, 12, C.bh); TC('AGGIORNAMENTO', 125, 80, C.ink); check(158, 78, C.ink); }
      ping('m', .4, t, 520, .08, 'triangle', .03);
    }
  };

  S['boot-loop'] = (b, t) => {
    bg();
    if (b === 0) {
      const m = mon(34, 6, 124, 70, NAVY);
      R(m.x, m.y, m.w, m.h, PAN); R(m.x, m.y, m.w, 8, C.blue); T(G.t("AVVIO DI WINDOWS"), m.x + 3, m.y + 1, C.bone);
      ['ANTIVIRUS', G.t("DRIVER STAMPANTE"), 'AGGIORNAMENTOGRAFICA'].forEach((s, i) => {
        const at = .4 + i * .6, y = m.y + 14 + i * 14, bad = i === 2;
        if (t > at) { R(m.x + 4, y, m.w - 8, 11, bad ? C.red : C.bd); T(s, m.x + 18, y + 3, C.bone); if (bad) spr(SKULL, m.x + 5, y + 1, C.rh); else check(m.x + 6, y + 2, C.bone); ping('i' + i, at, t, bad ? 170 : 520 + i * 60, .06, bad ? 'sawtooth' : 'square', .025); }
      });
    } else {
      R(22, 28, 48, 40, C.ink); R(24, 30, 44, 36, C.felt2); TC('PC', 46, 34, C.bone);
      R(46 - 6, 44, 12, 12, C.ink); disc(46, 50, 5, t > .2 ? C.rh : C.mud); R(45, 44, 2, 5, C.bone);
      R(120, 28, 52, 40, C.ink); R(122, 30, 48, 36, C.red); TC('ATTACCANTE', 146, 34, C.bone); spr(SKULL, 137, 44, C.rh, 1);
      const p = (t * .5) % 1, a = p * 6.283;
      line(70, 40, 120, 40, C.mud); line(120, 58, 70, 58, C.mud);
      arrow(100, 40, 106, 40, C.rh); arrow(90, 58, 84, 58, C.mut);
      const dot = p < .5 ? [lerp(70, 120, p * 2), 40] : [lerp(120, 70, (p - .5) * 2), 58];
      R(dot[0] - 2, dot[1] - 2, 5, 5, p < .5 ? C.mus : C.rh); void a;
      T('RIAVVIO', 36, 76, C.mut); T('RICHIAMA', 126, 76, C.rh);
      TC(G.t("A OGNI ACCENSIONE"), 96, 94, C.mus);
      ping('l', .1, t, 300, .06, 'triangle', .02);
    }
  };

  /* ---------- Installazione: nuovo account ---------- */
  function badge(x, y, name, col, role, hot) {
    R(x, y, 40, 28, C.ink); R(x + 1, y + 1, 38, 26, hot ? C.rh : C.bone);
    R(x + 1, y + 1, 38, 5, hot ? C.red : col); R(x + 15, y - 3, 10, 3, C.mud);
    R(x + 4, y + 9, 8, 9, hot ? C.red : C.mut);
    T(role, x + 15, y + 9, C.ink); T(name, x + 3, y + 20, C.ink);
  }
  S['rogue-user'] = (b, t) => {
    bg();
    if (b === 0) {
      const w = wbox(6, 8, 104, 40, 'TERMINALE', C.red) || 0; void w;
      T(G.t("CREA UTENTE"), 10, 20, C.mut);
      T(typed('SVC_BACKUP2', t, 8), 10, 29, C.bone); if (blink(t, 3)) R(10 + Math.min(11, Math.floor(t * 8)) * 4, 28, 3, 7, C.bone);
      if (t > 1.8) T('-> AMMINISTRATORI', 10, 39, C.rh);
      hacker(130, 20); R(122, 40, 8, 3, C.mud);
      const e = steps((t - 1.9) / .7, 7);
      R(116, 70, 56, 10, C.ink); R(118, 72, 52, 3, C.mud);
      if (t > 1.9) { badge(122, 40 + e * 22, 'SVC2', C.blue, 'ADM', true); }
      ping('k', .1, t, 700, .02, 'square', .01); ping('b', 1.9, t, 440, .1, 'square', .03);
    } else {
      [['ADMIN', 'ADM'], ['SVC', 'SRV'], ['SVC2', 'ADM'], ['LUCA', 'USR']].forEach(([n, r], i) => {
        const hot = i === 2;
        const dy = hot ? (blink(t, 3) ? 0 : 1) : 0;
        badge(8 + i * 45, 34 + dy, n, hot ? C.blue : C.bd, r, hot && t > .8);
      });
      R(0, 30, 192, 1, C.mud);
      if (t > .8) { clock(78, 8, '03:12', C.rh); TC(G.t("CREATO STANOTTE"), 100, 70, C.mus); TC(G.t("SEMBRA UN ACCOUNT DI SERVIZIO"), 96, 82, C.mut); }
      ping('h', .8, t, 300, .1, 'square', .03);
    }
  };

  S['backdoor-key'] = (b, t) => {
    bg();
    rack(80, 24, t, C.bh);
    if (b === 0) {
      const bx = lerp(86, 4, steps((t - .3) / 1.4, 14));
      if (t < 1.8) bug(bx, 40, t);
      person(138, 40, C.blue); R(135, 52 - 8, 2, 20, C.mus); R(131, 56, 12, 3, C.mus);
      // la scopa spinge il malware
      const sw = t < 1.8 ? ((t * 6) | 0) % 2 : 0;
      R(120 - sw * 4, 54, 12, 2, C.mus); R(114 - sw * 4, 52, 6, 6, C.mud);
      if (t > 1.8) { check(100, 8, C.bh, 3); TC('PULITO', 150, 76, C.bh); }
      ping('s', .3, t, 260, .08, 'triangle', .02);
    } else {
      R(106, 40, 14, 32, C.ink); R(107, 41, 12, 30, '#02060a'); T('SVC2', 108, 44, C.mus);
      const e = steps(t / 1.4, 14);
      hacker(lerp(150, 120, e), 56);
      key(lerp(150, 120, e) - 14, 60, C.mus);
      if (t > 1.5) { T('!', 160, 40, C.rh, 3); TC('RIENTRA', 150, 84, C.rh); }
      TC(G.t("MALWARE: RIMOSSO"), 40, 90, C.bh);
      ping('e', 1.4, t, 150, .15, 'sawtooth', .03);
    }
  };

  /* ---------- Installazione: servizio ---------- */
  S['service-install'] = (b, t) => {
    bg();
    if (b === 0) {
      rack(138, 28, t, C.bh);
      const e = steps(t / 1.4, 14), gy = lerp(2, 44, e);
      spr(GEAR, 160, Math.round(gy), C.mus, 2);
      TC(G.t("WINDOWS TELEMETRY HELPER"), 96, 90, C.bone);
      R(10, 28, 78, 40, C.ink); R(11, 29, 76, 38, PAN); T(G.t("AVVIO AUTO"), 16, 34, C.mut); T(G.t("ESEGUE COME:"), 16, 44, C.mut); T('SYSTEM', 16, 54, C.rh, 2);
      ping('g', 1.4, t, 260, .1, 'square', .03);
    } else {
      const steps3 = [['UTENTE', C.bd], ['ADMIN', C.blue], ['SYSTEM', C.red]];
      steps3.forEach(([n, c], i) => { const x = 20 + i * 52, y = 74 - i * 18; R(x, y, 50, 30 - 0, C.ink); R(x + 1, y + 1, 48, 28, c); TC(n, x + 25, y + 4, C.bone); });
      const e = steps(t / 1.8, 18), bx = lerp(16, 130, e), by = lerp(66, 28, e);
      bug(bx - 4, by - 6 - Math.abs(Math.round(Math.sin(e * 18) * 2)), t);
      if (e >= 1) { spr(CROWN, 148, 8, C.mus, 2); TC(G.t("LIVELLO PIU ALTO"), 96, 98, C.mus); }
      ping('u', .3, t, 300, .05, 'square', .02); ping('c', 1.8, t, 880, .12, 'square', .03);
    }
  };

  S['service-crowd'] = (b, t) => {
    bg(0);
    const odd = 137;
    const n = b === 0 ? clamp(Math.floor(t / .03), 0, 200) : 200;
    for (let i = 0; i < n; i++) {
      const x = 14 + (i % 20) * 8, y = 12 + ((i / 20) | 0) * 7, bad = i === odd;
      const reveal = b === 1 && t > 2.6;
      R(x, y, 6, 4, bad && reveal ? C.rh : (i % 7 === 3 ? C.bd : C.blue));
      if (bad && reveal) { R(x - 3, y - 3, 12, 10, 'rgba(238,79,58,.0)'); }
    }
    if (b === 0) { if (n >= 200) TC(G.t("DUECENTO SERVIZI"), 96, 88, C.bone); else TC(n + ' SERVIZI', 96, 88, C.mut); }
    else {
      const sx = 14 + (odd % 20) * 8, sy = 12 + ((odd / 20) | 0) * 7;
      const p = steps(t / 2.5, 25), zig = p * 4 % 1;
      const lx = c01(t / 2.5) < 1 ? lerp(24, 150, (Math.sin(p * 9) + 1) / 2) : sx + 3, ly = c01(t / 2.5) < 1 ? lerp(18, 60, p) : sy + 2;
      const done = t > 2.6; void zig;
      lens(done ? sx + 3 : lx, done ? sy + 2 : ly);
      if (done) { for (let o = 0; o < 2; o++) { R(sx - 5 + o, sy - 5 + o, 16 - 2 * o, 1, C.mus); R(sx - 5 + o, sy + 8 - o, 16 - 2 * o, 1, C.mus); } TC(G.t("WINDOWS TELEMETRY HELPER"), 96, 88, C.rh); }
      else TC(G.t("CHI LO NOTA?"), 96, 88, C.mut);
      ping('f', 2.6, t, 760, .1, 'square', .03);
    }
  };

  /* ---------- Comando e controllo ---------- */
  S['beacon-traffic'] = (b, t) => {
    bg(0);
    if (b === 0) {
      const m = mon(8, 28, 44, 32, NAVY); R(m.x, m.y, m.w, m.h, NAVY); TC('PC', 30, 36, C.bone); TC('FERRI', 30, 70, C.mut);
      [['POSTA', C.blue, 14], ['NOTIZIE', C.blue, 44], ['CDN-UPDATE', C.rh, 74]].forEach(([n, c, y], i) => {
        if (i < 2 || t > 1.8) { R(120, y, 64, 20, C.ink); R(121, y + 1, 62, 18, c === C.rh ? C.red : C.bd); TC(n + '.EX', 152, y + 7, C.bone); }
        const on = i < 2 || t > 1.8;
        if (on) for (let k = 0; k < 3; k++) { const p = ((t * 1.2 + k / 3 + i * .2) % 1); P(Math.round(lerp(56, 118, p)), Math.round(lerp(44, y + 10, p)), c === C.rh ? C.rh : C.bh); }
        for (let x = 56; x < 118; x += 6) P(x, Math.round(lerp(44, y + 10, (x - 56) / 62)), C.mud);
      });
      if (t > 1.8) TC(G.t("HTTPS ANCHE QUI"), 96, 98, C.mus); else TC(G.t("HTTPS: TRAFFICO NORMALE"), 96, 98, C.mut);
      ping('x', 1.8, t, 220, .1, 'sawtooth', .02);
    } else {
      R(14, 70, 164, 1, C.mud);
      ['09:01', '09:02', '09:03'].forEach((s, i) => {
        const x = 50 + i * 56, at = .4 + i * .8;
        R(x, 70, 1, 4, C.mut); T(s, x - 9, 76, C.mut);
        if (t > at) { const h = Math.min(30, (t - at) * 90); R(x - 2, 70 - h, 5, h, C.rh); R(x - 3, 70 - h - 3, 7, 3, C.rh); ping('b' + i, at, t, 300 + i * 40, .05, 'square', .025); }
      });
      TC(G.t("OGNI 60 SECONDI, PUNTUALE"), 96, 14, C.mus);
      TC('CDN-UPDATE.EXAMPLE', 96, 26, C.rh);
    }
  };

  S['c2-panel'] = (b, t) => {
    bg();
    if (b === 0) {
      wbox(10, 8, 172, 66, G.t("PANNELLO DELL'ATTACCANTE"), C.red);
      R(14, 20, 164, 11, PAN); disc(21, 25, 3, blink(t, 2) ? C.bh : C.blue); T('PC-FERRI', 28, 23, C.bone); T('4 S FA', 140, 23, C.mut);
      T('>', 14, 40, C.mus); T(typed(G.t("ELENCA CARTELLE"), Math.max(0, t - .4), 9), 22, 40, C.bone);
      if (t > 2.1) { T('CONTABILITA', 22, 52, C.mut); T('IMPIANTI', 22, 60, C.mut); }
      ping('t', .4, t, 700, .02, 'square', .01); ping('r', 2.1, t, 520, .07, 'square', .03);
    } else {
      R(6, 38, 34, 30, C.ink); R(8, 40, 30, 26, C.red); spr(SKULL, 15, 46, C.rh);
      const m = mon(146, 30, 40, 28, NAVY); R(m.x, m.y, m.w, m.h, NAVY); TC('PC', 166, 38, C.bone);
      const p = (t * .55) % 1;
      R(44, 50, 98, 5, C.ink); R(45, 51, 96, 3, C.bd);
      TC(G.t("TRAFFICO WEB"), 94, 58, C.bh);
      const x = lerp(46, 116, p);
      R(x, 42, 26, 16, C.ink); R(x + 1, 43, 24, 14, C.blue); TC('HTTPS', x + 13, 45, C.bone); pkt(x + 9, 51, C.rh);
      const ring = (t % 2) / 2 * 18;
      R(166 - ring, 74, ring * 2, 1, C.mus);
      TC('ORDINI?', 166, 82, C.mus);
      TC(G.t("OGNI 60 S IL PC CHIEDE"), 80, 82, C.mut);
      T(G.t("ORDINE NASCOSTO NEL WEB"), 14, 94, C.rh);
      ping('s', .2, t, 330, .06, 'triangle', .02);
    }
  };

  S['dns-lookup'] = (b, t) => {
    bg(0);
    const m = mon(8, 30, 40, 30, NAVY); R(m.x, m.y, m.w, m.h, NAVY); TC('PC', 28, 38, C.bone);
    R(142, 24, 40, 50, C.ink); R(143, 25, 38, 48, C.bd); R(146, 28, 4, 44, C.ink); for (let i = 0; i < 6; i++) R(154, 32 + i * 6, 22, 2, C.mut);
    TC('DNS', 162, 78, C.mut);
    if (b === 0) {
      ['POSTA.EXAMPLE', 'NOTIZIE.EXAMPLE'].forEach((s, i) => {
        const p = ((t * .7 + i / 2) % 1), y = 38 + i * 18;
        R(Math.round(lerp(52, 96, p)), y, 52, 9, C.ink); R(Math.round(lerp(52, 96, p)) + 1, y + 1, 50, 7, C.blue); T(s.replace('.EXAMPLE', '.EX'), Math.round(lerp(52, 96, p)) + 3, y + 2, C.bone);
      });
      TC(G.t("NOMI NORMALI"), 96, 96, C.mut);
    } else {
      ['50432D4645.T.CDN-UPDATE', '5252492070.T.CDN-UPDATE', '726F6E746F.T.CDN-UPDATE'].forEach((s, i) => {
        const at = .2 + i * .7;
        if (t > at) { const p = c01((t - at) / .6), x = Math.round(lerp(50, 44, p)); R(x, 30 + i * 14, 96, 10, C.ink); R(x + 1, 31 + i * 14, 94, 8, C.red); T(s, x + 3, 33 + i * 14, C.bone); ping('d' + i, at, t, 260 + i * 40, .05, 'square', .02); }
      });
      if (t > 2.4 && blink(t, 3)) { T('?', 32, 74, C.mus, 3); }
      TC(G.t("NOMI STRANI, LUNGHI E IN ESADECIMALE"), 96, 96, C.mus);
    }
  };

  S['dns-decode'] = (b, t) => {
    bg();
    if (b === 0) {
      const hx = ['50', '43', '2D', '46', '45', '52', '52', '49'], ch = ['P', 'C', '-', 'F', 'E', 'R', 'R', 'I'];
      wbox(10, 8, 172, 74, G.t("PANNELLO DELL'ATTACCANTE"), C.red);
      hx.forEach((h, i) => {
        const at = .3 + i * .22, x = 16 + i * 20;
        if (t > at) { R(x, 24, 16, 12, C.ink); T(h, x + 2, 28, C.mus); }
        if (t > at + .15) { arrow(x + 8, 38, x + 8, 44, C.mut); R(x, 46, 16, 12, C.bd); TC(ch[i], x + 8, 50, C.bone, 1); ping('h' + i, at + .15, t, 500 + i * 30, .04, 'square', .02); }
      });
      if (t > 2.4) TC(G.t("PC-FERRI PRONTO"), 96, 68, C.bh);
      TC(G.t("MESSAGGIO NASCOSTO NEI NOMI"), 96, 92, C.mut);
    } else {
      const m = mon(10, 30, 40, 30, NAVY); R(m.x, m.y, m.w, m.h, NAVY); TC('PC', 30, 38, C.bone);
      R(134, 28, 48, 34, C.ink); R(136, 30, 44, 30, C.red); spr(SKULL, 148, 36, C.rh);
      const p = (t * .5) % 1, x = lerp(130, 58, p);
      R(54, 42, 80, 6, C.ink); R(55, 43, 78, 4, C.bd);
      R(x, 36, 28, 18, C.ink); R(x + 1, 37, 26, 16, C.blue); T('RISPOSTA', x + 2, 39, C.bone); R(x + 8, 46, 12, 5, C.rh); T('ORDINE', x + 1, 46, C.bone);
      TC(G.t("GLI ORDINI TORNANO"), 96, 78, C.mus); TC(G.t("DENTRO LE RISPOSTE DNS"), 96, 88, C.mus);
      ping('r', .2, t, 330, .06, 'triangle', .02);
    }
    if (b === 2) { /* sostituito sotto */ }
  };
  // terza battuta di dns-decode: nessuno guarda il DNS (occhio chiuso sul tubo)
  const dnsDecode = S['dns-decode'];
  S['dns-decode'] = (b, t) => {
    if (b < 2) { dnsDecode(b, t); return; }
    bg();
    R(8, 50, 176, 8, C.ink); R(9, 51, 174, 6, C.bd);
    for (let i = 0; i < 6; i++) { const x = (i * 34 + t * 24) % 176 + 8; R(x, 52, 6, 4, i % 2 ? C.rh : C.bh); }
    TC(G.t("DNS: SERVE A TUTTO"), 96, 90, C.mut);
    // occhio chiuso
    R(66, 16, 60, 22, C.ink); R(68, 18, 56, 18, C.bone); for (let i = 0; i < 9; i++) P(70 + i * 6, 38 + (i % 2), C.ink);
    R(68, 18, 56, 10 + (t < .5 ? 4 : 8), C.mud); R(68, 28 + (t < .5 ? 4 : 8) - 2, 56, 2, C.ink);
    if (blink(t, 1)) T('Z', 130, 14, C.mut); T('Z', 136, 8, C.mut, 2);
    TC(G.t("QUASI NESSUNO GUARDA"), 96, 68, C.mus);
    ping('z', .5, t, 200, .15, 'triangle', .02);
  };

  S['rat-install'] = (b, t) => {
    bg();
    if (b === 0) {
      stars(t); moon(168, 20); clock(144, 32, '23:50');
      wbox(10, 8, 120, 74, G.t("PROGRAMMI INSTALLATI"), C.bd);
      R(14, 22, 112, 12, PAN); R(18, 24, 8, 8, C.bh); T(G.t("SUITE UFFICIO"), 30, 26, C.mut);
      R(14, 36, 112, 12, PAN); R(18, 38, 8, 8, C.mut); T(G.t("LETTORE PDF"), 30, 40, C.mut);
      const at = .6, s = c01((t - at) / .5);
      if (s > 0) { R(14, 50, 112 * s, 12, C.rh); if (s > .9) { R(18, 52, 8, 8, C.mus); T(G.t("ASSISTENZA PRO"), 30, 54, C.ink); } }
      ping('n', at, t, 400, .1, 'square', .03);
    } else {
      R(14, 20, 70, 50, C.ink); R(16, 22, 66, 46, C.bd); R(30, 28, 38, 26, C.mus); T('RA', 40, 34, C.ink, 2); TC(G.t("ASSISTENZA PRO"), 49, 58, C.bone);
      person(118, 34, C.blue); R(116, 34, 11, 3, C.mus); R(124, 50, 8, 2, C.mus); R(131, 46, 2, 10, C.mut);
      TC('TECNICI', 124, 62, C.mut);
      const e = c01((t - .5) / .6);
      if (e > 0) { R(90, 26, 40, 10, C.bh); T('VERO', 100, 28, C.ink); check(120, 27, C.ink); }
      const cx = 49;
      if (t > 1.4) { bug(cx - 4, 72 - Math.round(Math.sin(t * 5)), t); TC(G.t("LO USA ANCHE LUI"), 120, 90, C.rh); }
      ping('o', .5, t, 740, .1, 'square', .03); ping('b', 1.4, t, 200, .1, 'sawtooth', .02);
    }
  };

  S['rat-session'] = (b, t) => {
    bg();
    if (b === 0) {
      const a = mon(8, 14, 70, 48, NAVY); R(a.x, a.y, a.w, a.h, NAVY); TC('ATTACCANTE', 43, 8, C.rh); T('COPIA', a.x + 3, a.y + 3, C.mut);
      const v = mon(112, 14, 70, 48, NAVY); R(v.x, v.y, v.w, v.h, PAN); TC(G.t("PC DI MARTA"), 147, 8, C.mut);
      line(80, 38, 110, 38, C.mud); for (let x = 82; x < 108; x += 6) P(x + Math.round((t * 12) % 6), 38, C.rh);
      const cx = v.x + 10 + steps(t / 2, 12) * 40, cy = v.y + 8 + steps(t / 2, 12) * 22;
      [[v.x + 4, v.y + 4], [v.x + 20, v.y + 10], [v.x + 36, v.y + 5]].forEach(([wx, wy], i) => { if (t > .6 + i * .6) { R(wx, wy, 22, 14, C.ink); R(wx + 1, wy + 1, 20, 12, C.bd); R(wx + 1, wy + 1, 20, 3, C.blue); ping('w' + i, .6 + i * .6, t, 400 + i * 60, .04, 'square', .02); } });
      cursor(cx, cy); R(cx + 6, cy + 8, 5, 5, C.rh);
      const a2 = { x: a.x + 8, y: a.y + 10 }; R(a2.x, a2.y, 20, 12, C.mud); R(a2.x + 12, a2.y + 6, 5, 5, C.rh);
      TC(G.t("PUNTATORE CHE SI MUOVE DA SOLO"), 96, 92, C.mus);
    } else {
      const m = mon(14, 14, 70, 50, NAVY); R(m.x, m.y, m.w, m.h, PAN); shield(m.x + 26, m.y + 8, C.bh, 3);
      TC('ANTIVIRUS', 49, 70, C.mut);
      T('Z', 56 + Math.round(Math.sin(t * 3)), 20, C.mut); T('Z', 62, 14, C.mut, 2);
      check(m.x + 4, m.y + 4, C.bone, 1);
      R(100, 18, 78, 36, C.ink); R(101, 19, 76, 34, C.bd); TC('PROGRAMMA', 139, 24, C.bone); TC('LEGITTIMO', 139, 32, C.bone); TC(G.t("NESSUN ALLARME"), 139, 44, C.bh);
            TC(G.t("NON PROTESTA"), 49, 82, C.mus);
      ping('z', .3, t, 220, .12, 'triangle', .02);
    }
  };

  /* ---------- Obiettivi: esfiltrazione e distruzione ---------- */
  S['zip-split'] = (b, t) => {
    bg(0);
    if (b === 0) {
      R(10, 8, 52, 70, C.ink); R(11, 9, 50, 68, PAN); T('CONTABILITA', 14, 12, C.mut);
      for (let i = 0; i < 6; i++) R(15 + (i % 3) * 14, 24 + ((i / 3) | 0) * 24, 11, 15, C.bone);
      const sq = c01((t - .3) / 1.2);
      R(110, 20, 62, 14 + 22 * (1 - sq), C.ink); R(110, 20 + 22 + 14 - 6, 62, 6, C.ink);
      for (let i = 0; i < 5; i++) { const p = c01((t - .2 - i * .18) / .8), x = lerp(46, 128, p), y = lerp(40, 54, p); if (p > 0 && p < 1) R(x, y - Math.round(Math.sin(p * 3.14) * 14), 8, 10, C.bone); }
      R(104, 56, 74, 22, C.ink); R(105, 57, 72, 20, C.bd); TC('DATI.7Z', 141, 60, C.bone); TC('3.1 GB', 141, 69, C.mus);
      R(108, 44 - Math.round(sq * 6), 66, 10, C.mut);
      TC('12480 FILE', 36, 84, C.mut);
      ping('z', .5, t, 300, .12, 'sawtooth', .02);
    } else {
      R(8, 38, 64, 28, C.ink); R(9, 39, 62, 26, C.bd); TC('DATI.7Z', 40, 48, C.bone);
      const sp = steps(t / 1.4, 7);
      for (let i = 0; i < 6; i++) {
        const x = lerp(86, 86 + (i % 3) * 30, sp), y = lerp(52, 22 + ((i / 3) | 0) * 36, sp);
        R(x, y, 24, 20, C.ink); R(x + 1, y + 1, 22, 18, C.bd); TC('20 MB', x + 12, y + 7, C.bone);
        if (t > .2 + i * .15) ping('c' + i, .3 + i * .15, t, 480 + i * 40, .04, 'square', .02);
      }
      TC(G.t("BLOCCHI PICCOLI, MENO NOTATI"), 96, 90, C.mus);
    }
  };

  S['night-drip'] = (b, t) => {
    bg(); stars(t); moon(170, 18);
    rack(10, 36, t, C.bh); TC('SERVER', 24, 88, C.mut);
    cloud(138, 52, C.mud); TC('CDN-UPDATE', 154, 72, C.rh);
    R(40, 62, 98, 6, C.ink); R(41, 63, 96, 4, C.bd);
    const times = ['02:10', '02:25', '02:40'];
    const n = b === 0 ? 1 : 3;
    for (let i = 0; i < n; i++) {
      const st = b === 0 ? .4 : .2 + i * 1.1, p = c01((t - st) / 1);
      if (t > st) {
        const x = lerp(44, 134, steps(p, 12));
        if (p < 1) { R(x, 56, 12, 9, C.ink); R(x + 1, 57, 10, 7, C.red); T('20', x + 2, 58, C.bone); }
        else R(150 + i * 0, 54 - i * 0, 0, 0, C.ink);
        ping('s' + i, st, t, 300 + i * 80, .05, 'square', .02);
      }
    }
    const k = b === 0 ? 0 : clamp(Math.floor((t - .2) / 1.1), 0, 2);
    clock(78, 24, times[k], C.mus);
    const got = b === 0 ? (t > 1.4 ? 1 : 0) : (t > 1.2 + 1.1 * 2 ? 3 : clamp(Math.floor((t - .2) / 1.1), 0, 3));
    for (let i = 0; i < got; i++) { R(144 + i * 10, 44, 8, 6, C.red); }
    TC(G.t("20 MB ALLA VOLTA"), 96, 98, C.mut);
    if (b === 1 && t > 3.4) TC(G.t("DI NOTTE"), 96, 44, C.mus);
  };

  function noise(x, y, w, h, t, c1, c2) {
    const f = Math.floor(t * 10);
    for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) if (((i * 7 + j * 13 + f * 31) % 5) < 2) R(x + i, y + j, 2, 2, ((i + j + f) % 3) ? c1 : c2);
  }
  S['disk-wipe'] = (b, t) => {
    bg(0);
    const disks = [['D:', 'IMPIANTI', 14], ['E:', 'STORICO', 72], ['AVVIO', 'SETTORE', 130]];
    disks.forEach(([n, d, x], i) => {
      R(x, 16, 48, 44, C.ink); R(x + 1, 17, 46, 42, C.mud);
      const dead = b === 1 ? t > .3 + i * .5 : (i < 2 && t > 1 + i * .5);
      if (dead) { noise(x + 3, 20, 42, 28, t, C.mus, C.rh); } else { R(x + 3, 20, 42, 28, C.felt2); disc(x + 24, 34, 9, C.mut); disc(x + 24, 34, 2, C.ink); }
      R(x + 3, 50, 42, 7, C.ink); TC(n, x + 24, 52, dead ? C.rh : C.bone);
      TC(d, x + 24, 64, C.mut);
      if (dead) { TC(i === 2 ? 'DISTRUTTO' : 'SOVRASCRITTO', x + 24, 74, C.rh); }
      ping('w' + i, b === 1 ? .3 + i * .5 : 1 + i * .5, t, 150 + i * 30, .1, 'sawtooth', .025);
    });
    if (b === 0) { const bx = lerp(0, 150, (t * .25) % 1); const px = Math.round(bx); bug(px, 84, t); }
    else { bug(150, 84, t); if (t > 1.8) T('X', 84, 80, C.rh, 3); }
  };

  S['dead-screen'] = (b, t) => {
    bg();
    if (b === 0) {
      const m = mon(26, 8, 140, 76, NAVY); R(m.x, m.y, m.w, m.h, '#02060a');
      TC(G.t("SISTEMA OPERATIVO"), 96, 30, C.bone); TC(G.t("NON TROVATO"), 96, 40, C.bone);
      if (blink(t, 2)) R(94, 52, 5, 2, C.bone);
      T('!', 30, 20, C.rh, 2);
      ping('e', .2, t, 160, .15, 'sawtooth', .025);
      TC(G.t("SERVER DEGLI IMPIANTI"), 96, 96, C.mut);
    } else if (b === 1) {
      R(30, 18, 54, 56, C.ink); R(31, 19, 52, 54, C.bone); for (let i = 0; i < 5; i++) R(36, 28 + i * 8, 40, 2, C.mut);
      T('?', 52, 22, C.red, 2);
      for (let o = 0; o < 2; o++) { line(30 + o, 18, 84 + o, 74, C.rh); line(84 + o, 18, 30 + o, 74, C.rh); }
      key(120, 36, C.mus); for (let o = 0; o < 2; o++) { line(114 + o, 28, 144 + o, 52, C.rh); line(144 + o, 28, 114 + o, 52, C.rh); }
      TC(G.t("NESSUN RISCATTO"), 58, 82, C.mus); TC(G.t("NESSUNA CHIAVE"), 132, 62, C.mus);
      ping('n', .5, t, 200, .1, 'square', .03);
    } else {
      R(8, 30, 48, 34, C.ink); R(9, 31, 46, 32, C.floor); TC('SERVER', 32, 40, C.rh); spr(SKULL, 27, 48, C.rh);
      R(120, 24, 62, 44, C.ink); R(121, 25, 60, 42, C.bd); TC('COPIA', 151, 30, C.bone); TC('ALTROVE', 151, 40, C.bone);
      check(143, 50, C.bone, 1);
      const p = (t * .5) % 1; R(Math.round(lerp(116, 60, p)), 46, 6, 4, C.bh);
      line(60, 48, 116, 48, C.mud);
      TC(G.t("SI RIPARTE DA QUI"), 96, 88, C.bh);
      ping('k', .2, t, 740, .1, 'square', .03);
    }
  };

  /* ---------- le finestre ---------- */
  const SW = G.SIMWIN.tech;
  const attach = (key, i, scene, beats) => Object.assign(SW[key][i], { pix: { scene, beats: beats.map(cap => ({ cap })) } });
  attach('pubexp', 0, 'web-exploit', [
    G.t("Il portale clienti usa Apache Struts 2.3.31: la correzione per CVE-2017-5638 esiste, ma qui non è mai stata installata."),
    G.t("L'attaccante invia una richiesta con un'intestazione manipolata: il server esegue il comando.")]);
  attach('pubexp', 1, 'web-log', [
    G.t("Nel registro del server compare una richiesta con intestazione anomala di 2,1 KB."),
    G.t("Il server esegue un comando ricevuto da fuori: ora prende ordini dall'attaccante.")]);
  attach('macro', 0, 'macro-prompt', [
    G.t("Excel avvisa che le macro sono disattivate e la finta fattura chiede di cliccare «Abilita contenuto»."),
    G.t("Marta clicca: l'avviso di sicurezza viene superato e le macro si attivano.")]);
  attach('macro', 1, 'macro-run', [
    G.t("La macro scarica un programma da cdn-update.example e lo avvia."),
    G.t("Sullo schermo resta una fattura qualsiasi: Marta non nota nulla.")]);
  attach('valid', 0, 'leak-market', [
    G.t("Una vecchia fuga di dati, 40.000 account, è in vendita sul mercato nero: dentro c'è anche l'utente di Luca."),
    G.t("Luca usava la stessa password anche al lavoro: la chiave rubata apre due porte.")]);
  attach('valid', 1, 'vpn-login', [
    G.t("L'attaccante inserisce utente e password di Luca sulla VPN aziendale, alle 02:14."),
    G.t("Credenziali giuste, accesso consentito da un paese mai visto: nessun allarme.")]);
  attach('autorun', 0, 'run-key', [
    G.t("Il malware aggiunge una voce nella chiave Run del registro che punta a gfxupd.exe."),
    G.t("Il nome «AggiornamentoGrafica» è scelto per sembrare innocuo.")]);
  attach('autorun', 1, 'boot-loop', [
    G.t("All'avvio di Windows partono antivirus, driver e anche la voce del malware."),
    G.t("A ogni accensione il malware riparte e richiama l'attaccante.")]);
  attach('acct', 0, 'rogue-user', [
    G.t("Sul server l'attaccante crea l'utente svc_backup2 e lo mette nel gruppo Amministratori."),
    G.t("Tra gli utenti sembra un account di servizio come tanti, creato di notte.")]);
  attach('acct', 1, 'backdoor-key', [
    G.t("La squadra pulisce il server e rimuove il malware."),
    G.t("Ma l'account resta: l'attaccante rientra con quello.")]);
  attach('service', 0, 'service-install', [
    G.t("L'attaccante installa il servizio «Windows Telemetry Helper» con avvio automatico."),
    G.t("Il servizio gira come SYSTEM, il livello di privilegio più alto.")]);
  attach('service', 1, 'service-crowd', [
    G.t("Il server ha circa duecento servizi in esecuzione."),
    G.t("Uno è del malware, con un nome da servizio vero: chi lo nota?")]);
  attach('c2web', 0, 'beacon-traffic', [
    G.t("Il PC di Marta parla con posta e notizie in HTTPS, e ogni minuto anche con cdn-update.example."),
    G.t("Un contatto regolare ogni 60 secondi: è il battito del malware che chiede ordini.")]);
  attach('c2web', 1, 'c2-panel', [
    G.t("Nel pannello dell'attaccante PC-FERRI risulta collegato e riceve un comando."),
    G.t("Gli ordini viaggiano nascosti nel normale traffico web.")]);
  attach('c2dns', 0, 'dns-lookup', [
    G.t("Il PC risolve nomi normali, come la posta e le notizie."),
    G.t("Poi compaiono nomi lunghi in esadecimale sotto cdn-update.example.")]);
  attach('c2dns', 1, 'dns-decode', [
    G.t("L'attaccante decodifica l'esadecimale: il messaggio nascosto dice «PC-FERRI pronto»."),
    G.t("Gli ordini tornano indietro dentro le risposte DNS."),
    G.t("Il DNS serve a tutto e quasi nessuno lo blocca o lo guarda.")]);
  attach('rat', 0, 'rat-install', [
    G.t("Ieri alle 23:50 sul PC di Marta è comparso «AssistenzaRemota Pro»."),
    G.t("È un programma commerciale vero, lo stesso che usano i tecnici.")]);
  attach('rat', 1, 'rat-session', [
    G.t("L'attaccante controlla il PC: il puntatore si muove da solo e le finestre si aprono."),
    G.t("L'antivirus non protesta, perché il programma è legittimo.")]);
  attach('exfil', 0, 'zip-split', [
    G.t("Sul server l'attaccante comprime la cartella contabilità: 12.480 file, 3,1 GB."),
    G.t("Poi divide l'archivio in blocchi da 20 MB.")]);
  attach('exfil', 1, 'night-drip', [
    G.t("Alle 02:10 parte il primo blocco da 20 MB verso cdn-update.example, in HTTPS."),
    G.t("Ogni 15 minuti un altro: di notte e a piccoli pezzi, per non farsi notare.")]);
  attach('wipe', 0, 'disk-wipe', [
    G.t("I dischi D: ed E: del server degli impianti vengono sovrascritti."),
    G.t("Anche il settore di avvio è distrutto.")]);
  attach('wipe', 1, 'dead-screen', [
    G.t("Il server non riparte: «Sistema operativo non trovato»."),
    G.t("Nessuna richiesta di riscatto, nessuna chiave da comprare."),
    G.t("Si riparte solo se esiste una copia dei dati altrove.")]);
})(window.SLC);
