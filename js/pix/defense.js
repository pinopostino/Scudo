/* Scene in pixel delle difese: vedi js/pixscenes.js e il formato in testa a js/sims.js.
   Ogni scena mostra il controllo che ferma un attacco concreto e finisce su un timbro «BLOCCATO». */
window.SLC = window.SLC || {};
(function (G) {
  const { W, H, C, clamp, c01, ease, lerp, steps, R, P, ping, T, TC, tw, spr, line, disc, bg, env, mon, file, lock, cursor, bug, check, SKULL } = G.pix.kit;
  const S = G.pix.scenes;

  /* ---------- mattoncini comuni ---------- */
  const mv = (t, t0, t1, a, b) => lerp(a, b, steps((t - t0) / (t1 - t0), Math.max(4, Math.abs(b - a) / 2 | 0)));
  const blink = (t, n) => ((t * (n || 4)) | 0) % 2 === 0;
  function hacker(x, y) {
    R(x, y, 22, 14, C.ink); R(x + 1, y + 1, 20, 12, C.red); R(x + 3, y + 3, 16, 8, '#1d0a0e');
    spr(SKULL, x + 7, y + 3, C.rh); R(x - 2, y + 14, 26, 3, C.mut);
  }
  function srv(x, y, t, col, n) {
    for (let i = 0; i < (n || 3); i++) {
      R(x, y + i * 14, 40, 13, C.ink); R(x + 1, y + 1 + i * 14, 38, 11, C.mud);
      R(x + 4, y + 4 + i * 14, 4, 4, blink(t + i * .1, 3) ? (col || C.bh) : C.felt2); R(x + 12, y + 5 + i * 14, 22, 2, C.mut);
    }
  }
  function person(x, y, col) {
    R(x + 2, y, 6, 6, '#e8b98a'); R(x + 2, y, 6, 2, C.ink);
    R(x, y + 7, 10, 11, C.ink); R(x + 1, y + 8, 8, 9, col || C.blue);
    R(x + 1, y + 18, 3, 4, C.ink); R(x + 6, y + 18, 3, 4, C.ink);
  }
  function shield(cx, cy, col, k) {
    k = k || 1;
    for (let j = 0; j < 14; j++) {
      const w = j < 9 ? 11 : 11 - (j - 8) * 2;
      R(cx - Math.floor(w * k / 2) - k, cy + j * k, w * k + 2 * k, k, C.ink);
    }
    for (let j = 0; j < 13; j++) {
      const w = j < 9 ? 9 : 9 - (j - 8) * 2;
      R(cx - Math.floor(w * k / 2), cy + k + j * k, w * k, k, j < 2 ? C.bone : col || C.blue);
    }
    check(cx - 3 * k, cy + 4 * k, C.bone, k);
  }
  function xmark(cx, cy, r, c) {
    for (let d = -1; d <= 1; d++) { line(cx - r, cy - r + d, cx + r, cy + r + d, C.ink); line(cx - r, cy + r + d, cx + r, cy - r + d, C.ink); }
    line(cx - r, cy - r, cx + r, cy + r, c || C.rh); line(cx - r, cy + r, cx + r, cy - r, c || C.rh);
    line(cx - r + 1, cy - r, cx + r + 1, cy + r, c || C.rh); line(cx - r + 1, cy + r, cx + r + 1, cy - r, c || C.rh);
  }
  function pkt(x, y, c) { R(Math.round(x) - 3, Math.round(y) - 3, 7, 7, C.ink); R(Math.round(x) - 2, Math.round(y) - 2, 5, 5, c); }
  // pacchetto che va verso un muro e, se bloccato, rimbalza (true quando e' stato respinto)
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
    const e = steps((p - .5) / .5, 12); if (e < 1 || !z.stay) pkt(lerp(w[0], z[0], e), lerp(w[1], z[1], e), c);
    return false;
  }
  function stamp(t, at, cx, cy, txt, col) {
    if (t < at) return;
    const w = tw(txt, 2) + 10, sh = t < at + .2 ? Math.round(Math.sin(t * 90) * 2) : 0;
    R(cx - w / 2 + sh - 1, cy - 9, w + 2, 18, C.ink); R(cx - w / 2 + sh, cy - 8, w, 16, col || C.rh);
    TC(txt, cx + sh, cy - 5, C.bone, 2);
    ping('st', at, t, 130, .16, 'sawtooth', .03);
  }
  function magn(x, y) { disc(x, y, 6, C.ink); disc(x, y, 5, 'rgba(111,168,255,.35)'.length ? C.bd : C.bd); disc(x, y, 3, C.bh); disc(x, y, 2, C.bd); line(x + 4, y + 4, x + 10, y + 10, C.ink); line(x + 5, y + 4, x + 11, y + 10, C.mus); }
  function gate(x, y0, y1) {   // muro di mattoni verticale
    R(x, y0, 8, y1 - y0, C.ink);
    for (let y = y0 + 1; y < y1 - 1; y += 4) { R(x + 1, y, 6, 3, C.mud); R(x + ((y / 4 | 0) % 2 ? 1 : 4), y, 1, 3, C.felt2); }
  }
  const att = (P0, b, scenes) => { P0.pix = { scene: scenes, beats: b }; };

  /* ---------- hard: porte chiuse sul firewall ---------- */
  const PORTS = [['80', 26], ['3389', 52], ['443', 78]];
  S['fw-ports'] = (b, t) => {
    bg();
    hacker(6, 46); srv(142, 28, t, C.bh); TC('PORTALE', 162, 74, C.mut);
    gate(94, 6, 100);
    PORTS.forEach(([lb, y], i) => {
      R(94, y - 8, 8, 16, C.floor); R(94, y - 8, 8, 1, C.ink); R(94, y + 7, 8, 1, C.ink);
      T(lb, 91 - tw(lb), y - 2, i === 2 ? C.bone : C.mut);
      const cl = b === 0 ? 0 : i === 2 ? 0 : b === 1 ? steps((t - .5 - i * .6) / .4, 4) : 1;
      if (cl > 0) { R(94, y - 8, 8, 16 * cl, C.mut); for (let k = 0; k < 16 * cl; k += 4) R(94, y - 8 + k, 8, 1, C.mud); }
    });
    const A = [30, 53];
    if (b === 0) {
      TC('SCANSIONE', 52, 14, blink(t, 3) ? C.rh : C.mut);
      PORTS.forEach(([, y], i) => { shot(t, .3 + i * .5, A, [98, y], [140, 50], false, C.rh); ping('s' + i, .3 + i * .5, t, 500 + i * 80, .05, 'square', .02); });
    } else if (b === 1) {
      PORTS.slice(0, 2).forEach((_, i) => ping('c' + i, .9 + i * .6, t, 200, .08, 'square', .03));
      if (t > 1.8) { check(163, 56, C.bone, 2); }
    } else {
      PORTS.forEach(([, y], i) => { const r = shot(t, .3 + i * .5, A, [96, y], [140, 50], i < 2, C.rh); if (r) ping('b' + i, .6 + i * .5, t, 160, .1, 'sawtooth', .03); });
      check(163, 56, C.bone, 2);
      stamp(t, 1.9, 48, 92, 'BLOCCATO');
    }
  };
  Object.assign(G.SIMWIN.def.hard, { pix: { scene: 'fw-ports', beats: [
    { cap: G.t("Lo scanner dell'attaccante bussa a ogni porta del firewall.") },
    { cap: G.t("Le regole chiudono la 80 e il desktop remoto (3389); resta aperto solo il portale (443).") },
    { cap: G.t("Dalla rete esterna la scansione non trova più nessun accesso remoto da attaccare.") } ] } });

  /* ---------- social: profilo ripulito ---------- */
  const PROF = [['NOME', G.t("MARTA FERRI"), 0], ['RUOLO', 'CONTABILITA', 0], ['SISTEMI', 'POMPE E VPN', 1], ['FORNITORI', 'IDROTEC', 1], ['CAPO', 'P. SARTI', 1]];
  S['profile-clean'] = (b, t) => {
    bg();
    R(8, 8, 108, 90, C.ink); R(9, 9, 106, 88, '#14202e'); R(9, 9, 106, 9, C.blue); T(G.t("PROFILO PUBBLICO"), 13, 12, C.bone);
    R(13, 22, 12, 12, C.mud); R(16, 24, 6, 6, '#e8b98a'); R(14, 31, 10, 3, C.bd);
    PROF.forEach(([l, v, s], i) => {
      const y = 38 + i * 11, hot = s && ((b === 0 && t > .8 + i * .1) || false);
      if (hot) R(11, y - 2, 102, 10, blink(t, 4) ? '#4a1d1d' : '#2a1417');
      T(l, 14, y, C.mud);
      const cen = b === 0 ? 0 : b === 1 ? c01(steps((t - .4 - i * .3) / .4, 5)) : 1;
      T(v, 54, y, C.bone);
      if (s && cen > 0) { R(52, y - 1, 54 * cen, 7, C.ink); for (let k = 0; k < 54 * cen; k += 4) R(52 + k, y, 2, 5, C.mud); }
    });
    hacker(150, 20);
    TC('ATTACCANTE', 161, 40, C.rh);
    const my = b === 0 ? mv(t, .1, 1.6, 40, 80) : b === 2 ? mv(t, .2, 1.4, 40, 80) : 60;
    const mx = b === 1 ? 100 : 86;
    magn(mx, my);
    if (b === 0 && t > 1.7) T('!', 150, 56, C.mus, 3);
    if (b === 2) { if (t > 1.5 && blink(t, 2)) T('?', 152, 52, C.mus, 3); stamp(t, 1.7, 154, 92, 'PROTETTO'); }
    ping('m', .1, t, 420, .05, 'triangle', .02);
    if (b === 1) ping('cn', .6, t, 220, .08, 'square', .03);
  };
  Object.assign(G.SIMWIN.def.social, { pix: { scene: 'profile-clean', beats: [
    { cap: G.t("Dal profilo pubblico di Marta l'attaccante ricava sistemi, fornitori e capi.") },
    { cap: G.t("Le regole sui social tolgono dal profilo tutto ciò che indica dove colpire.") },
    { cap: G.t("Restano nome e ruolo generico: l'attaccante non capisce più chi vale la pena colpire.") } ] } });

  /* ---------- ti: il bollettino riconosce il kit ---------- */
  function board(t, full) {
    R(6, 8, 84, 70, C.ink); R(7, 9, 82, 68, '#14202e'); R(7, 9, 82, 9, C.bd); T('BOLLETTINO', 11, 12, C.bone);
    R(11, 22, 22, 22, C.ink); spr(SKULL, 15, 26, C.rh);
    if (full > 0) T('KIT', 38, 24, C.bone, 2); if (full > 1) T('PORTAAPERTA V3', 38, 38, C.mus);
    if (full > 2) { T('C2:', 11, 52, C.mut); T('CDN-UPDATE.EXAMPLE', 11, 60, C.rh); }
  }
  function tool(x, y, lbl, ok) {
    R(x, y, 50, 24, C.ink); R(x + 1, y + 1, 48, 22, C.bd); R(x + 1, y + 1, 48, 3, C.bh); TC(lbl, x + 25, y + 9, C.bone);
    if (ok) check(x + 21, y + 15, C.bone, 1);
  }
  S['ti-ioc'] = (b, t) => {
    bg();
    if (b === 0) {
      board(t, 1 + (t > .5) + (t > 1) + (t > 1.5) - 0);
      ping('t', .5, t, 400, .05, 'square', .02); ping('t2', 1, t, 450, .05, 'square', .02); ping('t3', 1.5, t, 500, .05, 'square', .02);
      person(130, 40, C.blue); TC('ANALISTA', 135, 66, C.mut);
    } else if (b === 1) {
      board(t, 4);
      for (let i = 0; i < 2; i++) {
        const st = .3 + i * .6, p = (t - st) / .9, ty = 24 + i * 40;
        if (p > 0 && p < 1) { const e = steps(p, 12); R(Math.round(lerp(60, 126, e)), Math.round(lerp(60, ty + 10, e)), 7, 4, C.mus); }
        tool(126, ty - 4 + 0, i ? 'FIREWALL' : 'ANTIVIRUS', t > st + .9);
        ping('i' + i, st + .9, t, 700 + i * 100, .08, 'square', .03);
      }
    } else {
      tool(126, 12, 'ANTIVIRUS', 1); tool(126, 52, 'FIREWALL', 1);
      shield(76, 34, C.blue, 2);
      const x = t < 1.2 ? mv(t, .1, 1.2, 6, 50) : mv(t, 1.2, 1.8, 50, 24);
      bug(x, 42, t);
      if (t >= 1.2) { xmark(58, 50, 5, C.rh); if (t < 1.8) T('NOTO', 20, 58, C.mus); }
      if (t >= 1.8) T('NOTO', 6, 58, C.mus, 2);
      stamp(t, 1.9, 96, 94, 'BLOCCATO');
    }
  };
  Object.assign(G.SIMWIN.def.ti, { pix: { scene: 'ti-ioc', beats: [
    { cap: G.t("Il bollettino descrive un kit venduto sul mercato nero e il suo server di comando.") },
    { cap: G.t("Gli indicatori del kit finiscono su antivirus e firewall.") },
    { cap: G.t("Quando il kit si presenta, viene riconosciuto e fermato al primo tentativo.") } ] } });

  /* ---------- usbb: chiavetta sconosciuta ---------- */
  function usb(x, y) {
    R(x, y, 18, 9, C.ink); R(x + 1, y + 1, 16, 7, C.mus); R(x + 18, y + 2, 6, 5, C.ink); R(x + 18, y + 3, 5, 3, C.mut); P(x + 4, y + 4, C.ink);
  }
  function tower(t, led) {
    R(150, 28, 34, 62, C.ink); R(151, 29, 32, 60, C.mud); R(156, 36, 20, 3, C.ink);
    R(164, 56, 8, 4, C.ink); R(165, 57, 6, 2, C.floor); R(158, 78, 4, 4, led);
    R(0, 90, W, 1, C.felt2);
  }
  S['usb-block'] = (b, t) => {
    bg();
    const m = mon(70, 10, 62, 42, '#0e2236');
    if (b === 0) {
      tower(t, C.felt2);
      const x = mv(t, .3, 2.1, 6, 124);
      usb(x, 54);
      T('STIPENDI', x - 6, 66 - 14 * 0, C.mus);
      if (t > 2.1) { T('?', 74, 14, C.mus, 3); }
      ping('ins', 2.1, t, 300, .08, 'square', .03);
    } else if (b === 1) {
      tower(t, blink(t, 3) ? C.mus : C.felt2);
      usb(124, 54);
      R(m.x, m.y, m.w, m.h, '#14202e'); R(m.x, m.y, m.w, 6, C.bd); T(G.t("REGOLA USB"), m.x + 3, m.y + 1, C.bone);
      ['IT-01', 'IT-02'].forEach((s, i) => { if (t > .3 + i * .4) { T(s, m.x + 3, m.y + 9 + i * 8, C.mut); check(m.x + 44, m.y + 9 + i * 8, C.bh, 1); ping('r' + i, .3 + i * .4, t, 600, .04, 'square', .02); } });
      if (t > 1.3) { R(m.x + 1, m.y + 25, m.w - 2, 8, blink(t, 4) ? C.rh : C.red); T('SCONOSCIUTA', m.x + 3, m.y + 27, C.bone); ping('u', 1.3, t, 180, .1, 'sawtooth', .03); }
    } else {
      tower(t, C.rh);
      const x = mv(t, .5, 1.3, 124, 90); usb(x, 54); if (t > .4) xmark(x + 10, 58, 6, C.rh);
      R(m.x, m.y, m.w, m.h, '#2a1417'); xmark(m.x + m.w / 2, m.y + 12, 8, C.rh);
      if (t > 1.2) { const ex = mv(t, 1.2, 2, 100, 40); env(ex, 20, 1, C.bone); TC(G.t("AL REPARTO IT"), 50, 40, C.bh); ping('al', 1.2, t, 760, .08, 'square', .03); }
      stamp(t, 1.9, 60, 96, 'BLOCCATO');
    }
  };
  Object.assign(G.SIMWIN.def.usbb, { pix: { scene: 'usb-block', beats: [
    { cap: G.t("Una chiavetta trovata nel parcheggio, con l'etichetta «STIPENDI», viene infilata in un PC.") },
    { cap: G.t("Il criterio sui dispositivi ammette solo chiavette aziendali registrate: questa non lo è.") },
    { cap: G.t("Il dispositivo è bloccato e una segnalazione arriva al reparto IT.") } ] } });

  /* ---------- train: Marta riconosce e segnala ---------- */
  function mailview(t, clues, btn) {
    const m = mon(60, 6, 100, 66, C.ink);
    R(m.x, m.y, m.w, m.h, C.bone); R(m.x, m.y, m.w, 7, C.bd); T('POSTA', m.x + 3, m.y + 1, C.bone);
    T('DA:', m.x + 3, m.y + 11, C.mud); T('IDROTEC-PAG.EXAMPLE', m.x + 16, m.y + 11, C.ink);
    T(G.t("ENTRO OGGI!"), m.x + 3, m.y + 21, C.ink);
    R(m.x + 3, m.y + 31, 34, 9, C.mus); T('.XLSM', m.x + 6, m.y + 33, C.ink);
    R(m.x + 3, m.y + 44, m.w - 6, 1, C.mut);
    const spots = [[m.x + 14, m.y + 8, 80, 9], [m.x + 1, m.y + 18, 54, 9], [m.x + 1, m.y + 28, 38, 14]];
    for (let i = 0; i < clues; i++) { const s = spots[i]; g_rect(s[0], s[1], s[2], s[3]); R(s[0] + s[2] - 3, s[1] - 4, 7, 7, C.rh); T('!', s[0] + s[2] - 1, s[1] - 3, C.bone); }
    if (btn) { R(m.x + m.w - 38, m.y + 49, 36, 11, C.ink); R(m.x + m.w - 37, m.y + 50, 34, 9, btn === 2 ? C.bh : C.bone); TC('SEGNALA', m.x + m.w - 20, m.y + 52, C.ink); }
    return m;
  }
  function g_rect(x, y, w, h) { R(x, y, w, 1, C.rh); R(x, y + h - 1, w, 1, C.rh); R(x, y, 1, h, C.rh); R(x + w - 1, y, 1, h, C.rh); }
  S['train-report'] = (b, t) => {
    bg();
    person(18, 44, C.blue); TC('MARTA', 23, 70, C.mut);
    if (b === 0) {
      const n = clamp(Math.floor((t - .3) / .6) + 1, 0, 3);
      mailview(t, n, 0);
      for (let i = 0; i < 3; i++) ping('k' + i, .3 + i * .6, t, 520 + i * 90, .07, 'square', .03);
    } else if (b === 1) {
      const m = mailview(t, 3, t > 1.3 ? 2 : 1);
      const bx = m.x + m.w - 20, by = m.y + 55, p = steps(t / 1.2, 12);
      cursor(lerp(150, bx, p), lerp(90, by, p));
      ping('c', 1.3, t, 700, .08, 'square', .03);
      if (t > 1.5) { T('!', 90, 80, C.mus, 2); }
    } else {
      person(150, 40, C.bd); TC('IT', 155, 66, C.bh);
      const ex = mv(t, .2, 1.1, 50, 142); if (t < 1.2) env(ex, 24, 1, C.rh); else check(150, 26, C.bh, 2);
      // il mittente viene bloccato per tutti: tre PC dietro lo scudo
      [20, 50, 80].forEach(x => { R(x, 74, 20, 12, C.ink); R(x + 1, 75, 18, 9, C.bd); R(x + 8, 86, 4, 3, C.mud); });
      shield(100, 72, C.blue, 1);
      const ey = t < 1.2 ? 0 : mv(t, 1.2, 1.9, 150, 112);
      if (t >= 1.2) { env(ey, 70, 1, C.rh); }
      if (t > 1.9) xmark(112, 76, 5, C.rh);
      stamp(t, 2.0, 96, 20, 'BLOCCATO');
      ping('s', .2, t, 440, .08, 'triangle', .02);
    }
  };
  Object.assign(G.SIMWIN.def.train, { pix: { scene: 'train-report', beats: [
    { cap: G.t("Dopo la formazione, Marta nota tre indizi: dominio sbagliato, fretta, allegato inatteso.") },
    { cap: G.t("Non apre l'allegato: usa il pulsante «Segnala come phishing».") },
    { cap: G.t("L'IT riceve la segnalazione e blocca quel mittente per tutti i colleghi.") } ] } });

  /* ---------- patch: la falla si chiude ---------- */
  function crack(x, y, h, c) { const pts = [[0, 0], [-3, 8], [3, 14], [-2, 22], [2, 30], [0, h]]; for (let i = 0; i < pts.length - 1; i++) line(x + pts[i][0], y + pts[i][1], x + pts[i + 1][0], y + pts[i + 1][1], c); }
  S['patch-fix'] = (b, t) => {
    bg();
    R(70, 14, 52, 70, C.ink); R(71, 15, 50, 68, C.mud);
    for (let i = 0; i < 4; i++) { R(75, 20 + i * 15, 42, 11, C.ink); R(78, 23 + i * 15, 4, 4, C.bh); R(86, 24 + i * 15, 26, 2, C.mut); }
    TC('PORTALE', 96, 90, C.mut);
    if (b === 0) {
      crack(96, 16, 66, blink(t, 3) ? C.rh : C.red); crack(97, 16, 66, C.ink);
      T('STRUTS 2.3.31', 96 - tw('STRUTS 2.3.31') / 2, 4, C.mus);
      T('CVE-2017-5638', 96 - tw('CVE-2017-5638') / 2, 98, C.rh);
      R(144, 30, 22, 20, C.ink); R(145, 31, 20, 18, C.mus); T('!', 153, 35, C.ink, 2);
      ping('w', .3, t, 220, .12, 'sawtooth', .02);
    } else if (b === 1) {
      const pr = c01((t - .2) / 1.4);
      const ver = t > 1.6 ? '2.3.32' : '2.3.31';
      T('STRUTS ' + ver, 96 - tw('STRUTS 2.3.31') / 2, 4, t > 1.6 ? C.bh : C.mus);
      crack(96, 16, 66, C.red);
      const h = 66 * pr; R(92, 14, 9, Math.round(h) + 4, C.bh); R(93, 14, 7, Math.round(h) + 4, C.blue);
      R(130, 40, 56, 11, C.ink); R(131, 41, 54, 9, C.felt2); R(131, 41, 54 * pr, 9, C.bh);
      TC('AGGIORNO', 158, 54, C.mut);
      if (t > 1.7) { T('3 GIORNI', 140, 70, C.bone); check(140, 80, C.bh, 2); }
      ping('p', 1.7, t, 800, .1, 'square', .03);
    } else {
      R(92, 14, 9, 70, C.blue); R(93, 14, 7, 70, C.bh);
      T('STRUTS 2.3.32', 96 - tw('STRUTS 2.3.32') / 2, 4, C.bh);
      hacker(6, 40);
      const r = shot(t, .4, [34, 48], [90, 48], [96, 48], true, C.rh, 1);
      if (r) ping('bn', .9, t, 160, .1, 'sawtooth', .03);
      T('RICHIESTA', 6, 66, C.rh);
      stamp(t, 1.7, 150, 56, 'RESPINTA');
    }
  };
  Object.assign(G.SIMWIN.def.patch, { pix: { scene: 'patch-fix', beats: [
    { cap: G.t("Il portale usa Struts 2.3.31, con una falla nota (CVE-2017-5638).") },
    { cap: G.t("La correzione 2.3.32 viene installata a 3 giorni dalla pubblicazione.") },
    { cap: G.t("La richiesta manipolata dell'attaccante non trova più la falla e viene respinta.") } ] } });

  /* ---------- nomacro: il pulsante non c'e' ---------- */
  S['macro-off'] = (b, t) => {
    bg();
    const m = mon(40, 8, 112, 72, C.ink);
    R(m.x, m.y, m.w, m.h, C.bone);
    R(m.x, m.y, m.w, 8, C.bd); T('FATTURA_2291.XLSM', m.x + 3, m.y + 2, C.bone);
    for (let i = 0; i < 6; i++) R(m.x, m.y + 22 + i * 7, m.w, 1, C.mut);
    for (let i = 1; i < 5; i++) R(m.x + i * 22, m.y + 22, 1, 42, C.mut);
    const bx = m.x + m.w - 38, by = m.y + 23;
    if (b === 0) {
      R(m.x, m.y + 9, m.w, 11, C.mus); T(G.t("MACRO DISATTIVATE"), m.x + 3, m.y + 12, C.ink);
      R(bx, by, 38, 11, C.ink); R(bx + 1, by + 1, 36, 9, C.bone); TC('ABILITA', bx + 19, by + 3, C.ink);
      const x = mv(t, .2, 1.8, -34, 10); R(x, 82, 34, 9, C.mus); T(G.t("DA INTERNET"), x + 2, 84, C.ink, 1);
      TC(G.t("FILE ARRIVATO DA INTERNET"), 96, 96, C.mut);
      ping('a', .3, t, 400, .06, 'triangle', .02);
    } else {
      R(m.x, m.y + 9, m.w, 11, C.bd); lock(m.x + 3, m.y + 11, C.mus); T(G.t("MACRO BLOCCATE DAL CRITERIO"), m.x + 13, m.y + 12, C.bone);
      for (let i = 0; i < 36; i += 6) R(bx + i, by, 3, 1, C.mud), R(bx + i, by + 10, 3, 1, C.mud);
      R(bx, by, 1, 11, C.mud); R(bx + 37, by, 1, 11, C.mud);
      spr(SKULL, m.x + 6, m.y + 30, C.rh, 3);
      if (b === 1) { const x = mv(t, .2, .9, 150, bx + 18), y = mv(t, .2, .9, 100, by + 5); cursor(x, y); if (t > .9 && t < 1.8 && blink(t, 6)) T('?', bx + 14, by - 8, C.mus, 3); ping('c', .9, t, 200, .1, 'square', .03); }
      else {
        cursor(bx + 18, by + 5); xmark(m.x + 20, m.y + 41, 12, C.rh);
        for (let i = 0; i < 4; i++) R(m.x + 6 + i * 6, m.y + 30, 2, 24, C.ink);
        stamp(t, .5, 96, 94, 'BLOCCATO');
      }
    }
  };
  Object.assign(G.SIMWIN.def.nomacro, { pix: { scene: 'macro-off', beats: [
    { cap: G.t("Il file .xlsm arriva da Internet con una macro dentro.") },
    { cap: G.t("Il criterio di Office blocca le macro e non mostra «Abilita contenuto».") },
    { cap: G.t("Anche se Marta volesse cliccare, la macro non può partire.") } ] } });

  /* ---------- edr: il comportamento tradisce il programma ---------- */
  function node(x, y, w, lbl, col, t) {
    R(x, y, w, 16, C.ink); R(x + 1, y + 1, w - 2, 14, col); TC(lbl, x + w / 2, y + 5, C.bone);
  }
  S['edr-kill'] = (b, t) => {
    bg();
    const killed = b === 2 && t > .9;
    node(6, 24, 46, 'EXCEL.EXE', C.bd, t);
    const n2 = b === 0 ? t > .8 : true;
    if (n2) node(72, 24, 52, 'NUOVO.EXE', killed ? C.mud : C.red, t);
    if (n2) { R(52, 31, 20, 2, C.mut); T('>', 60, 28, C.mus); }
    if (b === 0 ? t > 1.6 : true) { R(124, 31, 8, 2, C.mut); R(132, 20, 56, 24, C.ink); R(133, 21, 54, 22, killed ? C.felt2 : '#4a1d1d'); T('300 FILE', 138, 25, C.bone); T(G.t("AL MINUTO"), 138, 33, killed ? C.mut : C.rh); }
    if (b === 0) { T(G.t("AVVIO AUTOMATICO"), 6, 54, C.mut); if (t > 1.2) { check(6, 62, C.rh, 1); T(G.t("SI AGGIUNGE"), 18, 62, C.rh); } }
    if (b >= 1) {
      // l'occhio dell'EDR
      const ex = b === 1 ? mv(t, .2, 1.8, 20, 150) : 96;
      R(Math.round(ex) - 12, 56, 25, 15, C.ink); R(Math.round(ex) - 11, 57, 23, 13, C.bone); disc(Math.round(ex), 63, 5, C.blue); disc(Math.round(ex), 63, 2, C.ink); P(Math.round(ex) - 2, 61, C.bone);
      T('EDR', Math.round(ex) - 5, 74, C.bh);
      if (b === 1) { ping('e', .2, t, 480, .05, 'triangle', .02); if (t > 1.8) { T('!', 94, 4, C.rh, 3); } }
    }
    if (b === 2) {
      line(60, 40, 110, 40, C.ink);
      if (killed) { xmark(98, 32, 10, C.rh); }
      // cavo di rete tagliato: computer isolato
      R(6, 88, 22, 14, C.ink); R(7, 89, 20, 11, C.bd);
      const cut = t > 1.2;
      R(28, 94, cut ? 54 : 150, 2, C.mut); if (cut) R(110, 94, 80, 2, C.mut);
      if (cut) { T('X', 90, 90, C.rh, 3); TC('ISOLATO', 48, 98, C.bh); }
      ping('k', .9, t, 150, .12, 'sawtooth', .03); ping('cut', 1.2, t, 600, .06, 'square', .03);
      stamp(t, 1.7, 152, 66, 'BLOCCATO');
    }
  };
  Object.assign(G.SIMWIN.def.edr, { pix: { scene: 'edr-kill', beats: [
    { cap: G.t("Excel avvia un programma appena scaricato, che si mette nell'avvio automatico.") },
    { cap: G.t("L'EDR guarda il comportamento: poi il programma modifica 300 file al minuto.") },
    { cap: G.t("Processo terminato e computer isolato dalla rete: il file era sconosciuto, non il comportamento.") } ] } });

  /* ---------- audit: l'account senza richiesta ---------- */
  const ACC = [['M.FERRI', 1], ['L.BRANDI', 1], ['P.SARTI', 1], ['SVC_BACKUP2', 0], ['S.COSTA', 1]];
  S['audit-list'] = (b, t) => {
    bg();
    R(6, 6, 180, 98, C.ink); R(7, 7, 178, 96, '#14202e'); R(7, 7, 178, 9, C.bd); T(G.t("ACCOUNT ATTIVI: 214"), 11, 10, C.bone); T('RICHIESTA', 128, 10, C.bh);
    ACC.forEach(([n, ok], i) => {
      const y = 22 + i * 14;
      const checked = b === 0 ? false : b === 1 ? t > .3 + i * .45 : true;
      const dead = b === 2 && t > .8 && !ok;
      R(10, y, 170, 11, dead ? C.felt2 : (checked && !ok ? (blink(t, 4) ? '#6a2020' : '#4a1d1d') : C.bd));
      T(n, 14, y + 3, dead ? C.mud : C.bone);
      if (!ok && checked) T('03:12 ADMIN', 66, y + 3, dead ? C.mud : C.mus);
      if (checked && ok) check(150, y + 2, C.bh, 1);
      if (checked && !ok && !dead) { T('NO', 150, y + 3, C.rh); }
      if (dead) { lock(150, y + 1, C.mus); }
      if (b === 1 && t > .3 + i * .45 && t < .3 + i * .45 + .1) ping('ck' + i, .3 + i * .45, t, i === 3 ? 160 : 700, .06, i === 3 ? 'sawtooth' : 'square', .03);
    });
    if (b === 1) { const my = mv(t, .1, 2.4, 22, 90); magn(150, Math.min(my, 90)); }
    if (b === 0) T('...', 150, 92, C.mut);
    if (b === 2) { ping('l', .8, t, 300, .1, 'square', .03); stamp(t, 1.3, 96, 98, 'BLOCCATO'); }
  };
  Object.assign(G.SIMWIN.def.audit, { pix: { scene: 'audit-list', beats: [
    { cap: G.t("Ogni settimana l'audit elenca gli account attivi: 214.") },
    { cap: G.t("Li confronta con le richieste approvate: uno solo non ce l'ha, creato alle 03:12 come amministratore.") },
    { cap: G.t("L'account svc_backup2 viene disattivato e parte l'indagine.") } ] } });

  /* ---------- proxy: il beacon non esce ---------- */
  S['proxy-beacon'] = (b, t) => {
    bg();
    const m = mon(4, 30, 40, 28, '#2a1417'); spr(SKULL, m.x + 14, m.y + 5, C.rh);
    TC('PC-FERRI', 24, 70, C.mut);
    gate(92, 6, 100); R(88, 2, 16, 9, C.bd); TC('PROXY', 96, 4, C.bone);
    R(150, 10, 38, 26, C.ink); R(151, 11, 36, 24, C.mud); R(155, 15, 4, 4, C.bh); R(163, 16, 18, 2, C.mut); TC('POSTA', 169, 38, C.mut);
    R(150, 60, 38, 26, C.ink); R(151, 61, 36, 24, C.mud); R(155, 65, 4, 4, C.rh); spr(SKULL, 166, 70, C.rh); T('CDN-UPDATE', 150, 88, C.rh); T('.EXAMPLE', 158, 95, C.rh);
    R(94, 40, 4, 22, C.floor);
    const A = [48, 46];
    if (b === 0) {
      T('OGNI 60 S', 52, 14, C.mus);
      for (let i = 0; i < 3; i++) shot(t, .2 + i * .9, A, [96, 51], [150, 72], false, C.rh, .9);
      ping('p', .2, t, 300, .05, 'square', .02); ping('p2', 1.1, t, 300, .05, 'square', .02);
    } else if (b === 1) {
      const p = c01(t / 2);
      R(80, 20, 24, 3, C.bone); g_scan(t);
      if (t > .4) { T('POSTA.', 108, 14, C.mut); check(124, 14, C.bh, 1); }
      if (t > 1.1) { T('CDN-UPDATE', 108, 24, C.mut); T('???', 108, 32, C.mus); }
      pkt(mv(t, .1, 1.2, 50, 90), 46, C.rh);
    } else {
      shot(t, .2, A, [96, 51], [150, 72], true, C.rh, 1);
      T('SILENZIO', 128, 50, C.mut);
      stamp(t, 1.4, 96, 94, 'BLOCCATO');
    }
  };
  function g_scan(t) { const y = 30 + Math.abs(((t * 30) % 40) - 20); g_line(y); }
  function g_line(y) { R(88, Math.round(y), 16, 1, C.bh); }
  Object.assign(G.SIMWIN.def.proxy, { pix: { scene: 'proxy-beacon', beats: [
    { cap: G.t("Il malware chiama il suo server di comando a intervalli regolari, ogni 60 secondi.") },
    { cap: G.t("Il proxy ispeziona le destinazioni: la posta è nota, cdn-update.example ha categoria sconosciuta.") },
    { cap: G.t("Connessione bloccata: il malware resta senza ordini e i dati non escono.") } ] } });

  /* ---------- dnsmon: il picco di richieste ---------- */
  S['dns-spike'] = (b, t) => {
    bg();
    R(6, 6, 150, 78, C.ink); R(7, 7, 148, 76, '#14202e'); T(G.t("RICHIESTE DNS ALL'ORA"), 11, 10, C.mut);
    R(12, 76, 140, 1, C.mud); R(12, 20, 1, 56, C.mud);
    const hs = [3, 4, 3, 3, 4, 3, 50, 54, 52, 56];
    const blocked = b === 2 && t > 1.0;
    for (let i = 0; i < 10; i++) {
      const spike = i >= 6;
      let h = spike ? (b === 0 ? 3 : b === 1 ? hs[i] * c01((t - .2 - (i - 6) * .3) / .3) : (blocked ? 3 : hs[i])) : hs[i];
      if (b === 0 && !spike) h = hs[i] * c01((t - i * .1) / .2);
      h = Math.max(h > 0 ? 1 : 0, Math.round(h));
      R(16 + i * 13, 76 - h, 9, h, spike && h > 6 ? C.rh : C.bh);
    }
    if (b === 0) { T('NORMALE: 40', 84, 24, C.bh); TC('PC-FERRI', 82, 90, C.mut); }
    if (b >= 1) {
      R(12, 38, 140, 1, C.mus); T('SOGLIA', 112, 30, C.mus);
    }
    if (b === 1) { for (let i = 0; i < 3; i++) if (t > .3 + i * .3) ping('s' + i, .3 + i * .3, t, 300 + i * 100, .05, 'square', .02); T('2.900', 120, 14, C.rh); }
    R(160, 6, 26, 78, C.ink); R(161, 7, 24, 76, '#2a1417');
    const names = ['X7QK2', 'A9F3Z', 'Q0W8L', 'M4T1R'];
    if (b >= 1) names.forEach((n, i) => { const y = (i * 18 + Math.round(t * 20)) % 72 + 8; if (!blocked) T(n, 163, y, C.mus); });
    if (b === 2 && blocked) { xmark(173, 45, 8, C.rh); ping('x', 1.0, t, 150, .12, 'sawtooth', .03); }
    if (b >= 1) T(G.t("NOMI CASUALI"), 6, 90, C.rh);
    if (b === 2) stamp(t, 1.4, 96, 98, 'BLOCCATO');
  };
  Object.assign(G.SIMWIN.def.dnsmon, { pix: { scene: 'dns-spike', beats: [
    { cap: G.t("Un PC normale fa circa 40 richieste DNS all'ora.") },
    { cap: G.t("PC-FERRI ne fa 2.900 verso nomi lunghi e casuali di cdn-update.example: i dati escono dentro le query.") },
    { cap: G.t("Il monitoraggio supera la soglia, blocca il dominio e segnala il computer.") } ] } });

  /* ---------- dlp: il flusso si ferma al varco ---------- */
  function docs(x, y, c) { R(x, y, 8, 10, C.ink); R(x + 1, y + 1, 6, 8, c || C.bone); R(x + 2, y + 3, 4, 1, C.mud); R(x + 2, y + 5, 4, 1, C.mud); }
  S['dlp-gate'] = (b, t) => {
    bg();
    srv(6, 26, t, C.bh); TC('SERVER', 26, 72, C.mut);
    R(150, 22, 38, 34, C.ink); R(151, 23, 36, 32, C.felt2); TC('SITO', 169, 34, C.mut); TC('ESTERNO', 169, 42, C.mut);
    // varco DLP
    R(88, 8, 6, 92, C.ink); R(106, 8, 6, 92, C.ink); R(86, 4, 28, 9, C.bd); TC('DLP', 100, 6, C.bone);
    if (b === 0) {
      for (let i = 0; i < 6; i++) { const x = ((t * 36 + i * 24) % 140) + 50; docs(x, 44, C.bone); }
      T('20 MB', 56, 24, C.mus, 2); ping('f', .2, t, 300, .05, 'triangle', .02);
    } else if (b === 1) {
      R(86, 58, 28, 4, C.floor);
      R(30, 82, 132, 20, C.ink); R(31, 83, 130, 18, '#14202e');
      const tags = [['CF', 'CF: 4.000'], ['IBAN', 'IBAN: 1.200']];
      docs(46, 40, C.bone);
      const s = c01(t / .7);
      R(60, 36, 52 * s, 1, C.bh);
      T(G.t("CODICI FISCALI"), 36, 88, t > .8 ? C.rh : C.mut); if (t > .8) T('4.000', 100, 88, C.rh);
      T('IBAN', 36, 95, t > 1.4 ? C.rh : C.mut); if (t > 1.4) T('1.200', 100, 95, C.rh);
      ping('a', .8, t, 220, .08, 'sawtooth', .03); ping('b', 1.4, t, 200, .08, 'sawtooth', .03);
      if (t > 1.5) T('!', 98, 22, C.rh, 3);
    } else {
      for (let i = 0; i < 4; i++) { const p = (t - i * .25) / 1; const x = clamp(mv(t, i * .25, i * .25 + .9, 50, 80 - 0), 50, 80); if (t > i * .25) docs(x - (i % 2) * 2, 44 - (i % 3) * 3, C.bone); }
      for (let i = 0; i < 4; i++) if (t > .8 + i * .1) { docs(70 - i * 9, 56 + (i % 2) * 3, C.mud); }
      R(94, 8, 12, 92, 'rgba(238,79,58,.45)'.length ? '#7a2a2a' : '#7a2a2a');
      xmark(100, 54, 7, C.rh);
      T('0 MB', 150, 62, C.mut, 2);
      ping('b', .8, t, 160, .12, 'sawtooth', .03);
      stamp(t, 1.5, 96, 92, 'BLOCCATO');
    }
  };
  Object.assign(G.SIMWIN.def.dlp, { pix: { scene: 'dlp-gate', beats: [
    { cap: G.t("Il server inizia a inviare 20 MB verso un sito esterno.") },
    { cap: G.t("Il DLP guarda dentro i file: 4.000 codici fiscali e 1.200 IBAN.") },
    { cap: G.t("Regola: i dati personali non escono senza autorizzazione. Trasferimento bloccato.") } ] } });

  /* ---------- mfa: password giusta, telefono no ---------- */
  function phone(x, y, scr) { R(x, y, 30, 56, C.ink); R(x + 1, y + 1, 28, 54, C.mut); R(x + 3, y + 4, 24, 46, scr || C.floor); }
  S['mfa-push'] = (b, t) => {
    bg();
    hacker(6, 60);
    const m = mon(56, 8, 62, 46, '#14202e');
    R(m.x, m.y, m.w, 6, C.bd); T('ACCESSO', m.x + 3, m.y + 1, C.bone);
    T('L.BRANDI', m.x + 3, m.y + 10, C.mut);
    const n = b === 0 ? clamp(Math.floor((t - .2) / .15), 0, 11) : 11;
    for (let i = 0; i < n; i++) R(m.x + 3 + i * 5, m.y + 20, 3, 3, C.bone);
    if (b === 0 && n > 0 && n < 11) ping('k' + n, .2 + n * .15, t, 600 + n * 10, .02, 'square', .015);
    if (b >= 0 && (b > 0 || t > 2)) { R(m.x + 2, m.y + 28, m.w - 4, 10, C.bd); T(b === 2 ? 'NEGATO' : '2 FATTORE?', m.x + 4, m.y + 31, b === 2 ? C.rh : C.mus); }
    if (b === 0 && t > 2) check(m.x + 40, m.y + 12, C.bh, 1);
    if (b === 0) { TC(G.t("PASSWORD RUBATA"), 36, 56, C.rh); }
    phone(146, 20, b === 0 ? C.floor : '#14202e');
    TC('LUCA', 161, 80, C.mut);
    if (b >= 1) {
      const w = b === 1 ? steps(t / 1.2, 8) : 1;
      for (let i = 0; i < 4; i++) if (i / 4 < w) R(124 + i * 5, 34 - (i % 2) * 2, 3, 3, C.mus);
      R(149, 28, 24, 8, C.mus); TC('TU?', 161, 30, C.ink);
      R(149, 40, 11, 8, b === 1 ? C.bd : C.mud); TC('SI', 154, 42, C.bone);
      R(162, 40, 11, 8, b === 2 && t > .7 ? C.rh : C.red); TC('NO', 167, 42, C.bone);
      if (b === 1) ping('p', 1.0, t, 800, .08, 'square', .03);
    }
    if (b === 2) {
      if (t > .6 && t < 1) R(159, 38, 16, 12, 'rgba(255,255,255,.35)');
      ping('n', .7, t, 170, .1, 'sawtooth', .03);
      if (t > 1) xmark(m.x + m.w / 2, m.y + 20, 0, C.rh);
      stamp(t, 1.2, 96, 96, G.t("ACCESSO NEGATO"));
    }
  };
  Object.assign(G.SIMWIN.def.mfa, { pix: { scene: 'mfa-push', beats: [
    { cap: G.t("L'attaccante ha la password giusta di Luca, ma il login chiede un secondo fattore.") },
    { cap: G.t("Una richiesta di conferma parte verso il telefono di Luca, che non ha fatto nessun accesso.") },
    { cap: G.t("Luca rifiuta e avvisa l'IT: accesso negato.") } ] } });

  /* ---------- domwatch: il sosia viene bloccato prima ---------- */
  S['dom-watch'] = (b, t) => {
    bg();
    if (b === 0) {
      R(6, 6, 180, 20, C.ink); R(7, 7, 178, 18, '#14202e'); T(G.t("NUOVI DOMINI OGGI"), 11, 10, C.mut);
      const sc = steps(t / .8, 6); T('...', 11, 18, C.mud);
      if (t > .8) { T('VALDORLA.EXAMPLE', 11 + 80, 18, C.rh); }
      T('REALE', 14, 36, C.mut); T('VALDORIA.EXAMPLE', 14, 44, C.bh, 2);
      if (t > 1.0) {
        T('SOSIA', 14, 62, C.rh);
        T('VALDORLA.EXAMPLE', 14, 70, C.rh, 2);
        R(62, 83, 7, 2, C.mus);
      }
      if (t > 1.6) { T('96%', 150, 60, C.mus, 3); ping('s', 1.6, t, 520, .1, 'square', .03); }
      ping('n', .8, t, 300, .05, 'triangle', .02);
    } else if (b === 1) {
      R(6, 6, 100, 22, C.ink); R(7, 7, 98, 20, '#2a1417'); T('VALDORLA.EXAMPLE', 12, 14, C.rh);
      const ls = [[132, 'POSTA'], [132, 'PROXY']];
      ls.forEach(([x, l], i) => {
        const y = 14 + i * 44, st = .3 + i * .6, p = (t - st) / .6;
        R(x, y, 50, 30, C.ink); R(x + 1, y + 1, 48, 28, C.bd); TC(l, x + 25, y + 4, C.bone);
        if (p > 0 && p < 1) { const e = steps(p, 8); R(Math.round(lerp(56, x + 6, e)), Math.round(lerp(28, y + 14, e)), 14, 6, C.rh); }
        if (p >= 1) { R(x + 6, y + 14, 38, 10, C.red); T('BLOCCATO', x + 8, y + 17, C.bone); ping('b' + i, st + .6, t, 200, .08, 'square', .03); }
      });
      TC(G.t("ELENCO DI BLOCCO"), 70, 50, C.mus);
    } else {
      hacker(6, 40); TC('ATTACCANTE', 24, 62, C.rh);
      R(104, 14, 8, 80, C.ink); R(105, 14, 6, 80, C.bd); R(98, 6, 20, 9, C.bd); TC('POSTA', 108, 8, C.bone);
      R(130, 40, 40, 30, C.ink); R(131, 41, 38, 28, C.mud); TC('MARTA', 150, 52, C.mut);
      for (let i = 0; i < 2; i++) { const r = shot(t, .3 + i * .8, [34, 52], [100, 54], [130, 54], true, C.rh, 1); if (r) ping('b' + i, .8 + i * .8, t, 160, .08, 'sawtooth', .03); }
      stamp(t, 1.9, 96, 94, 'BLOCCATO');
    }
  };
  Object.assign(G.SIMWIN.def.domwatch, { pix: { scene: 'dom-watch', beats: [
    { cap: G.t("La sorveglianza nota un dominio nuovo, registrato oggi: somiglia al tuo al 96%.") },
    { cap: G.t("Il dominio sosia finisce subito nell'elenco di blocco di posta e proxy.") },
    { cap: G.t("Quando parte la prima email, la trappola è già nota e non arriva a Marta.") } ] } });

  /* ---------- vendor: l'aggiornamento provato in laboratorio ---------- */
  function box(x, y, lbl, col) { R(x, y, 40, 26, C.ink); R(x + 1, y + 1, 38, 24, col || C.mus); R(x + 17, y + 1, 6, 24, C.bone); TC(lbl, x + 20, y + 9, C.ink); }
  S['vendor-sandbox'] = (b, t) => {
    bg();
    if (b === 0) {
      R(0, 70, 130, 4, C.ink);
      const x = mv(t, .2, 2, -40, 70); box(x, 44, 'IDROTEC', C.mus);
      T('CONTROLLOPOMPE_4.2.MSI', 10, 84, C.mut);
      if (t > 1) { disc(154, 36, 9, C.ink); disc(154, 36, 8, C.bh); check(150, 33, C.bone, 1); TC(G.t("FIRMA VALIDA"), 154, 50, C.bh); ping('f', 1, t, 800, .08, 'square', .03); }
    } else if (b === 1) {
      R(30, 14, 100, 68, C.ink); R(31, 15, 98, 66, '#0e2236'); R(31, 15, 98, 8, C.bd); T(G.t("AMBIENTE DI PROVA"), 36, 17, C.bone);
      for (let k = 0; k < 98; k += 8) R(31 + k, 23, 4, 1, C.bh);
      box(40, 36, 'MSI', C.mus);
      const open = t > .5;
      if (open) { bug(mv(t, .5, 1.5, 86, 100), 44, t); }
      if (t > 1.5) { for (let x = 112; x < 152; x += 6) P(x + Math.round((t * 12) % 6), 47, C.rh); }
      R(150, 30, 38, 30, C.ink); R(151, 31, 36, 28, C.mud); spr(SKULL, 156, 36, C.rh); T('CDN-UPDATE', 152, 62, C.rh);
      if (t > 1.6) { R(70, 62, 56, 9, C.rh); T(G.t("CONTATTA CDN-UPDATE"), 72, 64, C.bone); ping('a', 1.6, t, 200, .1, 'sawtooth', .03); }
    } else {
      const x = mv(t, .6, 1.8, 74, 4);
      box(x, 40, 'MSI', C.mus); xmark(x + 20, 53, 8, C.rh);
      R(100, 30, 52, 44, C.ink); R(101, 31, 50, 42, C.felt2);
      R(110, 56, 12, 16, C.bd); R(126, 56, 14, 16, C.bd); R(106, 40, 40, 16, C.blue); disc(126, 38, 5, C.bh);
      TC('IMPIANTO', 126, 76, C.mut); check(120, 42, C.bone, 1);
      T(G.t("IDROTEC AVVISATA"), 6, 20, C.bh);
      stamp(t, 1.6, 96, 94, 'RESPINTO');
    }
  };
  Object.assign(G.SIMWIN.def.vendor, { pix: { scene: 'vendor-sandbox', beats: [
    { cap: G.t("L'aggiornamento di Idrotec ha una firma valida: ma una firma non garantisce che sia pulito.") },
    { cap: G.t("In un ambiente di prova il programma contatta cdn-update.example, cosa non prevista dalle note.") },
    { cap: G.t("Aggiornamento respinto, Idrotec avvisata: l'impianto non lo riceve.") } ] } });

  /* ---------- least: nessun permesso per mettere radici ---------- */
  S['least-priv'] = (b, t) => {
    bg();
    person(22, 34, C.blue); R(16, 58, 22, 7, C.ink); R(17, 59, 20, 5, C.bd); TC('UTENTE', 27, 60, C.bone);
    TC('M.FERRI', 27, 68, C.mut);
    R(138, 14, 44, 76, C.ink); R(139, 15, 42, 74, C.mud); R(144, 20, 32, 66, C.felt2);
    lock(155, 44, C.mus); TC('SISTEMA', 160, 8, C.mut);
    if (b === 0) {
      bug(mv(t, .2, 1.4, 56, 90), 52, t);
      T('SERVIZIO', 60, 36, C.mus); R(58, 44, 1, 0, C.mus);
      ping('a', .2, t, 300, .06, 'triangle', .02);
    } else if (b === 1) {
      bug(94, 52, t);
      R(92, 36, 38, 9, C.ink); R(93, 37, 36, 7, C.mus); TC('INSTALLA', 111, 38, C.ink);
      const p = steps(t / 1.2, 8); const x = lerp(100, 136, p); pkt(x, 52, C.mus);
      if (t > 1.3) { R(60, 70, 74, 12, C.ink); R(61, 71, 72, 10, C.red); TC(G.t("SERVE UN ADMIN"), 97, 74, C.bone); ping('d', 1.3, t, 180, .1, 'sawtooth', .03); }
    } else {
      const bx = mv(t, .3, 1, 134, 100); bug(bx, 52, t);
      xmark(136, 52, 6, C.rh); lock(155, 44, C.rh);
      T('?', 90, 36, C.mus, 3);
      stamp(t, 1.2, 96, 94, 'BLOCCATO');
      ping('n', .3, t, 170, .12, 'sawtooth', .03);
    }
  };
  Object.assign(G.SIMWIN.def.least, { pix: { scene: 'least-priv', beats: [
    { cap: G.t("Il malware gira con i permessi di Marta, un utente standard, e vuole installare un servizio.") },
    { cap: G.t("Per installare un servizio di sistema serve un amministratore.") },
    { cap: G.t("Operazione negata: il malware resta senza i permessi per mettere radici.") } ] } });

  /* ---------- allow: non e' nella lista ---------- */
  const APPS = ['EXCEL', 'WORD', 'POSTA', 'PDF', 'CAD', 'ERP', 'VPN', 'WEB'];
  function applist(t) {
    R(6, 6, 100, 96, C.ink); R(7, 7, 98, 94, '#14202e'); R(7, 7, 98, 9, C.bd); T('APPROVATI: 46', 11, 10, C.bone);
    APPS.forEach((a, i) => {
      const x = 11 + (i % 2) * 47, y = 22 + (i / 2 | 0) * 19;
      R(x, y, 44, 16, C.ink); R(x + 1, y + 1, 42, 14, C.bd); check(x + 4, y + 5, C.bh, 1); T(a, x + 15, y + 5, C.bone);
    });
  }
  S['allow-list'] = (b, t) => {
    bg();
    applist(t);
    R(126, 8, 10, 92, C.ink); for (let y = 10; y < 98; y += 6) R(127, y, 8, 4, C.mud);
    person(150, 56, C.bd); TC('IT', 155, 80, C.bh);
    const open = b < 2 ? (b === 0 && t > 1.2 ? 1 : 0) : 0;
    if (b === 0) {
      R(126, 8, 10, 92, C.ink);
      const x = mv(t, .2, 1.8, -50, 134 - 40);
      R(x, 40, 44, 22, C.ink); R(x + 1, 41, 42, 20, C.blue); TC('ASSISTENZA', x + 22, 44, C.bone); TC(G.t("REMOTA PRO"), x + 22, 52, C.bone);
      ping('a', .2, t, 400, .06, 'triangle', .02);
    } else if (b === 1) {
      const x = 94 - 0; R(x - 4, 40, 44, 22, C.ink); R(x - 3, 41, 42, 20, C.blue); TC('ASSISTENZA', x + 18, 44, C.bone); TC(G.t("REMOTA PRO"), x + 18, 52, C.bone);
      const my = mv(t, .2, 1.6, 24, 90); magn(60, my);
      T('?', 110, 20, C.mus, 3);
      if (t > 1.6) { R(60, 90, 66, 11, C.red); T(G.t("NON IN LISTA"), 64, 93, C.bone); ping('n', 1.6, t, 180, .1, 'sawtooth', .03); }
    } else {
      const x = mv(t, .3, 1.1, 94, 60);
      R(x - 4, 40, 44, 22, C.ink); R(x - 3, 41, 42, 20, C.blue); TC('ASSISTENZA', x + 18, 44, C.bone); TC(G.t("REMOTA PRO"), x + 18, 52, C.bone);
      R(126, 8, 10, 92, C.red); R(127, 10, 8, 88, C.rh); xmark(131, 52, 6, C.bone);
      T(G.t("PULITO, MA"), 6, 90, C.mut); T(G.t("NON APPROVATO"), 38, 90, C.mus);
      stamp(t, 1.4, 150, 20, 'BLOCCATO');
      ping('s', .3, t, 160, .12, 'sawtooth', .03);
    }
  };
  Object.assign(G.SIMWIN.def.allow, { pix: { scene: 'allow-list', beats: [
    { cap: G.t("Sul PC possono girare solo i 46 programmi approvati; arriva una richiesta di avvio nuova.") },
    { cap: G.t("AssistenzaRemota Pro non è nella lista.") },
    { cap: G.t("Esecuzione bloccata, anche se il programma in sé è pulito.") } ] } });

  /* ---------- segm: il danno resta negli uffici ---------- */
  function zones(t) {
    R(4, 6, 66, 96, C.ink); R(5, 7, 64, 94, '#12304a'); R(5, 7, 64, 9, C.bd); TC('UFFICI', 37, 9, C.bone);
    R(112, 6, 76, 42, C.ink); R(113, 7, 74, 40, '#12304a'); R(113, 7, 74, 9, C.bd); TC('SERVER', 150, 9, C.bone);
    R(112, 58, 76, 44, C.ink); R(113, 59, 74, 42, '#12304a'); R(113, 59, 74, 9, C.bd); TC('IMPIANTI', 150, 61, C.bone);
    [14, 44].forEach(x => { R(x, 22, 18, 12, C.ink); R(x + 1, 23, 16, 9, C.bd); });
    srv(122, 20, t, C.bh, 2);
    R(124, 72, 12, 24, C.mud); R(140, 78, 14, 18, C.blue); R(158, 72, 22, 24, C.mud); disc(147, 74, 4, C.bh);
  }
  S['segm-zones'] = (b, t) => {
    bg(0); zones(t);
    // collegamenti consentiti: posta e stampa
    R(70, 26, 42, 2, C.bh); T('POSTA', 76, 18, C.mut);
    const pf = (st, y, col, blocked) => shot(t, st, [60, y], [92, y], [112, y - 4], blocked, col, .9);
    if (b === 0) {
      for (let i = 0; i < 3; i++) { const p = ((t * 28 + i * 14) % 42); pkt(70 + p, 27, C.bh); }
      R(71, 78, 40, 2, C.mud); T('X', 86, 76, C.mud, 1);
      TC(G.t("NESSUN COLLEGAMENTO"), 90, 92, C.mut);
    } else {
      R(14, 22, 18, 12, C.ink); R(15, 23, 16, 9, C.red); P(23, 28, C.bone); TC('PC-FERRI', 24, 38, C.rh);
      if (b === 1) { shot(t, .3, [30, 66], [90, 76], [112, 80], false, C.rh, 1.4); ping('s', .3, t, 300, .05, 'square', .02); }
    }
    if (b === 1) { T('!', 20, 50, C.rh, 3); }
    if (b === 2) {
      gate(88, 52, 102);
      for (let i = 0; i < 2; i++) { const r = shot(t, .3 + i * .6, [30, 66], [86, 76], [112, 80], true, C.rh, 1); if (r) ping('b' + i, .8 + i * .6, t, 160, .1, 'sawtooth', .03); }
      check(158, 80, C.bone, 2);
      stamp(t, 1.7, 96, 96, 'BLOCCATO');
    }
  };
  Object.assign(G.SIMWIN.def.segm, { pix: { scene: 'segm-zones', beats: [
    { cap: G.t("La rete è divisa in zone: dagli uffici verso i server passano solo posta e stampa, verso gli impianti niente.") },
    { cap: G.t("PC-FERRI è infetto e prova a raggiungere i server degli impianti.") },
    { cap: G.t("Connessione rifiutata tra le zone: il danno resta negli uffici.") } ] } });
})(window.SLC);
