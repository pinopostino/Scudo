/* Scene in pixel: vedi js/pixscenes.js e il formato in testa a js/sims.js.
   Tecniche delle fasi 1-3 (ricognizione, preparazione, consegna) tranne phish: scan, osint, infophish, maldev, domain, tool, usb, remote, supply. */
window.SLC = window.SLC || {};
(function (G) {
  const { W, C, clamp, c01, ease, lerp, steps, R, P, ping, T, TC, tw, spr, line, disc, bg, env, mon, file, lock, cursor, bug, check, reel, laptop, SKULL } = G.pix.kit;
  const S = G.pix.scenes;

  /* ---------- mattoncini comuni ---------- */
  const blink = (t, r) => (t * (r || 3) | 0) % 2 === 0;
  const box = (x, y, w, h, c) => { R(x - 1, y - 1, w + 2, h + 2, C.ink); R(x, y, w, h, c); };
  const tag = (s, cx, y, bc, fc) => { const w = tw(s) + 6, x = Math.round(cx - w / 2); box(x, y, w, 9, bc); T(s, x + 3, y + 2, fc || C.bone); };
  const pk = (x, y, c) => { x = Math.round(x); y = Math.round(y); R(x - 2, y - 2, 5, 5, C.ink); R(x - 1, y - 1, 3, 3, c); };
  // il testo di una battuta si scrive mentre la battuta corre, resta intero dopo, non c'è prima
  const typed = (s, b, bb, t, t0, cps) => b > bb ? s : b < bb ? '' : s.slice(0, Math.max(0, Math.floor((t - t0) * cps)));
  const when = (b, bb, t, t0) => b > bb || (b === bb && t >= t0);   // la cosa è già successa
  function win(x, y, w, h, title, hc) {
    box(x, y, w, h, '#0e2236'); R(x, y, w, 9, hc || C.blue); T(title, x + 3, y + 2, C.bone); R(x + w - 8, y + 2, 5, 5, C.red);
  }
  function person(x, y, body, skin) {
    x = Math.round(x); y = Math.round(y);
    R(x - 1, y - 1, 11, 22, C.ink); R(x + 1, y - 2, 7, 8, C.ink);
    R(x + 2, y - 1, 5, 6, skin || '#e0b48a'); R(x + 2, y - 1, 5, 2, '#3a2a20'); P(x + 3, y + 2, C.ink); P(x + 5, y + 2, C.ink);
    R(x, y + 6, 9, 9, body); R(x, y + 15, 4, 4, '#1a2a3a'); R(x + 5, y + 15, 4, 4, '#1a2a3a');
  }
  function pawn(x, y, body) {   // persona piccola
    x = Math.round(x); y = Math.round(y);
    R(x - 1, y - 1, 9, 14, C.ink); R(x + 1, y, 5, 5, '#e0b48a'); R(x, y + 6, 7, 6, body);
  }
  function srv(x, y, n, t, col) {
    for (let i = 0; i < n; i++) {
      const yy = y + i * 12; box(x, yy, 26, 11, C.mud); R(x + 3, yy + 3, 13, 2, C.mut); R(x + 3, yy + 6, 13, 2, C.mut);
      R(x + 19, yy + 4, 4, 4, blink(t + i * .3, 4) ? (col || C.bh) : C.ink);
    }
  }
  const MAG = ['..XXXX....', '.X....X...', 'X......X..', 'X......X..', 'X......X..', '.X....X...', '..XXXXX...', '......XX..', '.......XX.', '........XX'];
  const mag = (x, y) => { x = Math.round(x); y = Math.round(y); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => spr(MAG, x + a, y + b, C.ink)); spr(MAG, x, y, C.mus); };
  const KEY = ['.XXX.........', 'X...X........', 'X...XXXXXXXXX', 'X...X..X.X...', '.XXX.........'];
  const key = (x, y, c) => { x = Math.round(x); y = Math.round(y); [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => spr(KEY, x + a, y + b, C.ink)); spr(KEY, x, y, c || C.mus); };
  function usb(x, y, c) { x = Math.round(x); y = Math.round(y); R(x - 1, y - 1, 22, 12, C.ink); R(x, y, 14, 10, c || C.blue); R(x + 14, y + 3, 6, 4, C.mut); R(x + 3, y + 3, 7, 4, C.bone); P(x + 16, y + 4, C.ink); P(x + 18, y + 4, C.ink); }
  function cloud(cx, cy, c) { disc(cx - 14, cy + 4, 8, c); disc(cx, cy - 2, 12, c); disc(cx + 15, cy + 3, 9, c); R(cx - 14, cy + 4, 29, 9, c); }
  function dashed(x, y, w, h, c) { for (let i = 0; i < w; i += 4) { R(x + i, y, 2, 1, c); R(x + i, y + h - 1, 2, 1, c); } for (let j = 0; j < h; j += 4) { R(x, y + j, 1, 2, c); R(x + w - 1, y + j, 1, 2, c); } }
  function shield(cx, y, col, ch) {
    const rows = ['XXXXXXXXXXX', 'XXXXXXXXXXX', 'XXXXXXXXXXX', 'XXXXXXXXXXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....'];
    const x = Math.round(cx - 11);
    spr(rows, x - 1, y, C.ink, 2); spr(rows, x, y + 1, C.ink, 2); spr(rows, x + 1, y, C.ink, 2); spr(rows, x, y - 1, C.ink, 2);
    spr(rows, x, y, col, 2);
    if (ch) T(ch, cx - 2, y + 6, C.bone, 2);
  }
  function plate(x, y, w, h, c) { box(x, y, w, h, c); }

  /* ---------- scan: ricognizione attiva ---------- */
  S['scan-sweep'] = (b, t) => {
    bg(); laptop(6, 34);
    TC('203.0.113.0/28', 42, 90, C.mut);
    const gx = 78, gy = 8, cw = 27, ch = 23, alive = [3, 6, 10, 12];
    const done = b === 0 ? Math.min(16, Math.floor(t / .2)) : 16;
    for (let i = 0; i < 16; i++) {
      const x = gx + (i % 4) * cw, y = gy + (i / 4 | 0) * ch, seen = i < done, up = alive.indexOf(i) >= 0;
      box(x, y, cw - 3, ch - 3, seen ? (up ? '#1d5a8a' : '#14202e') : '#0e2236');
      T(i, x + 3, y + 3, seen ? (up ? C.bone : C.mud) : C.felt2);
      if (seen && up) R(x + cw - 10, y + ch - 10, 4, 4, C.mus);
      if (b === 0) ping('s' + i, i * .2, t, 500 + (i % 4) * 60, .02, 'square', .012);
    }
    if (b === 0 && done < 16) {
      const x = gx + (done % 4) * cw, y = gy + (done / 4 | 0) * ch;
      line(44, 46, x + 10, y + 8, C.bh);
      R(x - 1, y - 1, cw - 1, 1, C.bone); R(x - 1, y + ch - 3, cw - 1, 1, C.bone);
    }
    if (b === 1) {
      box(60, 6, 126, 96, '#0b1a2a'); TC(G.t("PORTE APERTE"), 123, 12, C.mus);
      const rows = [['203.0.113.10:80', 'WEB'], ['203.0.113.10:443', G.t("WEB CIFRATO")], ['203.0.113.12:3389', G.t("DESKTOP REMOTO")]];
      rows.forEach((r, i) => {
        if (t < .3 + i * .6) return;
        const y = 24 + i * 22; box(66, y, 114, 17, '#14202e'); T(r[0], 70, y + 3, C.bone); T(r[1], 70, y + 10, C.mut);
        R(152, y + 4, 24, 9, C.mus); T('APERTA', 153, y + 6, C.ink);
        ping('o' + i, .3 + i * .6, t, 600 + i * 90, .07, 'square', .03);
      });
      if (t > 2.2) TC(G.t("3 SERVIZI RAGGIUNGIBILI"), 123, 92, C.bone);
    }
  };

  S['scan-vuln'] = (b, t) => {
    bg();
    srv(24, 14, 3, t); tag('203.0.113.10:443', 37, 58, C.bd);
    if (when(b, 0, t, .8)) tag('STRUTS 2.3.31', 37, 70, C.bd);
    if (when(b, 0, t, 1.6)) { tag(G.t("VULN. NOTA"), 37, 82, C.red); if (b > 0 || blink(t, 3)) T('!', 62, 26, C.rh, 3); }
    if (b === 0) { mag(lerp(24, 56, ease(t / 1.5)), 22 + Math.round(Math.sin(t * 4) * 2)); ping('v', 1.6, t, 180, .12, 'sawtooth', .03); }
    if (b === 1) {
      const m = mon(112, 14, 60, 38, '#0e2236');
      R(m.x + 6, m.y + 5, m.w - 12, 7, C.bone); TC('PASSWORD', m.x + m.w / 2, m.y + 6, C.ink);
      const kp = steps(t / 1.6, 8);
      lock(m.x + m.w / 2 - 3, m.y + 16, C.mus);
      tag('203.0.113.12:3389', 142, 58, C.bd); tag(G.t("SOLO PASSWORD"), 142, 70, C.red);
      key(lerp(176, m.x + m.w / 2 + 6, kp), m.y + 18, C.mus);
      mag(lerp(150, 140, ease(t / 1.5)), 42 + Math.round(Math.sin(t * 4) * 2));
      ping('k', 1.6, t, 520, .08, 'square', .03);
    }
  };

  /* ---------- osint: ricognizione passiva ---------- */
  function bust(x, y, c) { R(x, y, 14, 14, C.ink); R(x + 1, y + 1, 12, 12, '#1d3a52'); disc(x + 7, y + 5, 3, c); R(x + 2, y + 9, 10, 4, c); }
  S['osint-search'] = (b, t) => {
    bg(); laptop(3, 40);
    win(50, 4, 138, 100, G.t("RETE PROFESSIONALE"));
    box(54, 14, 130, 10, C.bone); T(typed(G.t("ACQUEDOTTO DI VALDORIA"), b, 0, t, .1, 14) || (b > 0 ? G.t("ACQUEDOTTO DI VALDORIA") : ''), 57, 17, C.ink);
    const ppl = [[G.t("MARTA FERRI"), G.t("CONTABILITA FORNITORI")], [G.t("LUCA BRANDI"), G.t("TECNICO CONTROLLO")], [G.t("PAOLO SARTI"), G.t("DIRETTORE GENERALE")]];
    ppl.forEach((p, i) => {
      if (!when(b, 0, t, 1.8 + i * .5)) return;
      const y = 28 + i * 19, hot = b === 1 && i === 1;
      box(54, y, 130, 17, hot && blink(t, 4) ? C.mus : '#14202e'); if (hot && !blink(t, 4)) R(54, y, 130, 17, '#14202e');
      bust(57, y + 1, ['#6fa8ff', C.rh, C.mus][i]);
      T(p[0], 75, y + 3, C.bone); T(p[1], 75, y + 10, hot && blink(t, 4) ? C.ink : C.mut);
      ping('p' + i, 1.8 + i * .5, t, 500 + i * 70, .05, 'square', .02);
    });
    if (b === 1) {
      box(54, 86, 130, 15, C.bone); R(70, 83, 4, 4, C.bone); T(G.t("ACCESSO REMOTO ALLE POMPE"), 58, 91, C.ink);
      mag(lerp(150, 164, ease(t / 1)), 44);
      ping('b', .5, t, 740, .1, 'square', .03);
    }
  };

  S['osint-notes'] = (b, t) => {
    bg(0); box(22, 6, 148, 96, C.bone);
    for (let y = 12; y < 98; y += 8) { R(22, y, 5, 3, C.ink); P(28, y + 1, C.mud); }
    T(G.t("FORMATO EMAIL"), 34, 12, C.mud);
    T(typed('I.COGNOME@', b, 0, t, .2, 14), 34, 22, C.ink);
    T(typed('ACQUEDOTTO-VALDORIA.EXAMPLE', b, 0, t, .9, 16), 34, 30, C.blue);
    if (b >= 1) {
      T('MARTA: ' + typed(G.t("FINTA FATTURA"), b, 1, t, .2, 12), 34, 46, C.ink);
      T('LUCA: ' + typed(G.t("RUBARE CREDENZIALI"), b, 1, t, 1.3, 14), 34, 58, C.red);
      if (when(b, 1, t, .2)) R(34, 52, 55, 1, C.mus);
    }
    if (b >= 2) {
      const s = steps(t / .35, 4);
      if (s > 0) { box(34, 76, 124, 20, C.bd); TC(G.t("RETE NON TOCCATA"), 96, 82, C.bone); check(138 - 4, 79, C.bone, 1); }
      ping('st', .35, t, 200, .1, 'square', .03);
    }
    const px = b === 0 ? 34 + Math.min(107, Math.floor(t * 64)) : 150, py = b === 0 ? 33 : b === 1 ? 52 : 62;
    R(px + 2, py + 2, 3, 12, C.mud); R(px + 2, py, 3, 2, C.rh); P(px + 3, py + 14, C.ink);
  };

  /* ---------- infophish: phishing esplorativo ---------- */
  S['infophish-ask'] = (b, t) => {
    if (b === 0) {
      bg(); laptop(6, 44);
      const m = mon(116, 14, 64, 50, C.ink);
      const arr = t >= 1.8;
      R(m.x, m.y, m.w, m.h, '#0e2236'); R(m.x, m.y, m.w, 7, C.blue); T('POSTA', m.x + 3, m.y + 1, C.bone);
      for (let i = 0; i < 3; i++) { const yy = m.y + 10 + i * 11; if (i === 0 && arr) { R(m.x + 2, yy - 1, m.w - 4, 11, blink(t, 4) ? C.mus : C.rh); R(m.x + 3, yy, m.w - 6, 9, C.bone); R(m.x + 5, yy + 2, 5, 5, C.red); R(m.x + 13, yy + 2, 24, 2, C.ink); } else R(m.x + 3, yy, m.w - 6, 9, C.bd); }
      TC('MARTA', 148, 76, C.mut);
      if (!arr) {
        const p = steps(t / 1.8, 18), x = lerp(26, 120, p), y = lerp(52, 30, p) - Math.sin(Math.PI * p) * 24;
        env(x, y, 1, C.bone); R(x + 3, y + 3, 11, 5, C.mus); T('LUCA', x + 2, y + 3, C.ink);
      } else { tag(G.t("DA: LUCA?"), 148, 88, C.mus, C.ink); }
      ping('go', .1, t, 300, .08, 'triangle', .03); ping('in', 1.8, t, 880, .1, 'square', .03);
    } else {
      bg(0); box(26, 8, 140, 92, C.bone);
      R(26, 8, 140, 12, C.bd); T(G.t("DA: LUCA BRANDI"), 32, 12, C.bone);
      T(G.t("MI SERVE UNA MANO VELOCE"), 32, 25, C.mud);
      T(typed(G.t("CIAO MARTA, SONO FUORI SEDE"), b, 1, t, .2, 22), 32, 38, C.ink);
      T(typed(G.t("E NON TROVO L INTERNO DEL"), b, 1, t, 1.2, 22), 32, 46, C.ink);
      T(typed(G.t("FORNITORE. CHI APPROVA"), b, 1, t, 2.1, 22), 32, 54, C.ink);
      T(typed(G.t("I PAGAMENTI? GRAZIE!"), b, 1, t, 2.8, 22), 32, 62, C.ink);
      if (when(b, 1, t, 3.4)) { T('?', 128, 70, C.rh, 4); T('?', 144, 78, C.mus, 3); }
      ping('p', .2, t, 600, .05, 'square', .02);
    }
  };

  S['infophish-reply'] = (b, t) => {
    if (b === 0) {
      bg(); laptop(148, 44);
      person(24, 44, C.blue); TC('MARTA', 29, 68, C.mut);
      box(6, 6, 104, 34, C.bone); R(24, 40, 4, 4, C.bone);
      T('CERTO!', 10, 10, C.mud);
      const items = [G.t("FORNITORE: IDROTEC"), 'INTERNO 214', 'FIRMA: P. SARTI'];
      items.forEach((s, i) => {
        const st = .4 + i * .8; if (t < st) return;
        T(s, 10, 18 + i * 7, C.ink);
        const p = steps((t - st - .3) / 1.2, 12);
        if (p > 0 && p < 1) pk(lerp(110, 150, p), lerp(24 + i * 7, 52, p), C.mus);
        ping('i' + i, st, t, 560 + i * 80, .05, 'square', .02);
      });
      const n = Math.min(3, Math.max(0, Math.floor((t - 1.7) / .8) + 1));
      for (let i = 0; i < n; i++) { R(130 + i * 0, 84 - i * 0, 0, 0, C.ink); }
      if (t > 1.7) tag('INFO ' + Math.min(3, Math.max(1, Math.floor((t - 1.7) / .8) + 1)) + '/3', 166, 88, C.red);
      if (t > 4.5) { /* niente */ }
    } else {
      bg(0); TC('MITTENTE', 96, 8, C.mut);
      T('VALDORIA.EXAMPLE', 33, 26, C.bone, 2); tag('VERO', 20, 44, C.bd);
      T('VALDORLA.EXAMPLE', 33, 62, C.rh, 2); tag('FALSO', 22, 80, C.red);
      const on = b === 1 && t < .5 ? false : true;
      if (on && blink(t, 4)) { R(32 + 6 * 8 - 1, 24, 10, 14, C.mus); T('I', 33 + 6 * 8, 26, C.ink, 2); R(32 + 6 * 8 - 1, 60, 10, 14, C.mus); T('L', 33 + 6 * 8, 62, C.ink, 2); }
      else { T('I', 33 + 6 * 8, 26, C.bone, 2); T('L', 33 + 6 * 8, 62, C.rh, 2); }
      mag(lerp(150, 148 - 30, ease(t / 1.2)), 66);
      ping('b', .4, t, 170, .12, 'sawtooth', .025);
    }
  };

  /* ---------- maldev: malware su misura ---------- */
  S['maldev-build'] = (b, t) => {
    bg(); laptop(6, 40);
    tag('WINDOWS 10 POMPE', 96, 6, C.bd);
    // compilatore
    box(66, 24, 60, 52, C.mud); R(66, 24, 60, 8, C.bd); TC('COMPILA', 96, 26, C.bone);
    const a = t * 3;
    reel(82, 56, a); reel(110, 56, -a);
    R(86, 76, 20, 3, C.ink);
    // righe di codice che scendono dal portatile nella macchina
    for (let i = 0; i < 5; i++) {
      const p = ((t * .9 + i * .2) % 1), x = lerp(46, 70, p), y = lerp(50, 38, p) + (i % 2) * 3;
      R(Math.round(x), Math.round(y), 6 + (i % 3) * 2, 2, i % 2 ? C.bh : C.mus);
    }
    R(124, 62, 40, 4, C.ink);
    for (let x = 126; x < 164; x += 6) P(x + Math.round((t * 8) % 6), 64, C.mud);
    if (b === 0) {
      const p = c01((t - 2.2) / 1);
      if (p > 0) file(lerp(112, 150, steps(p, 8)), 44, 'EXE', false);
      ping('go', .1, t, 200, .1, 'sawtooth', .02); ping('out', 2.2, t, 700, .1, 'square', .03);
    } else {
      file(150, 44, 'EXE', false);
      const f = blink(t, 4); R(147, 41, 22, 1, f ? C.mus : C.bone); R(147, 66, 22, 1, f ? C.mus : C.bone);
      tag('UNICO', 156, 72, C.mus, C.ink); tag(G.t("MAI VISTO"), 156, 84, C.red);
      ping('n', .3, t, 880, .12, 'square', .03);
    }
  };

  S['maldev-av'] = (b, t) => {
    bg(0); R(0, 72, W, 5, C.ink); R(0, 77, W, 31, C.floor); R(0, 77, W, 1, C.felt2);
    for (let x = -12; x < W; x += 12) P(x + Math.round((t * 12) % 12), 74, C.mud);
    const ax = 60, bxx = 124;
    // posizione e colore del file
    let fx, bad = false, col = C.blue, passA = false, passB = false, bColor = C.blue, scanB = false;
    if (b === 0) { fx = lerp(-16, 92, ease(t / 2.4)); passA = fx > ax + 4; }
    else if (b === 1) { fx = lerp(92, 112, steps(t / 1, 5)); passA = true; scanB = t > .8; bad = t > 1.2; }
    else { passA = true; const m = t < 1.6; fx = m ? 112 : lerp(112, 164, ease((t - 1.6) / 1.2)); col = [C.mus, C.rh, C.bh, C.mus][Math.floor(t * 6) % 4]; if (!m || t > 1.4) col = C.mus; passB = t > 2.2; scanB = t > 1.6 && t < 2.2; }
    // fasci e scudi
    const beam = (x, on, c) => { if (on) R(x - 6, 34, 12, 38, c); R(x - 8, 34, 16, 2, C.mut); };
    beam(ax, fx > ax - 14 && fx < ax + 6 && b === 0, C.bd);
    beam(bxx, scanB || (b === 2 && t > 1.4), bad && b === 1 ? C.red : C.bd);
    shield(ax, 8, C.blue, 'A'); shield(bxx, 8, b === 1 && bad ? C.rh : C.blue, 'B');
    if (passA) check(ax - 4, 38, C.bh, 1);
    if (passB) check(bxx - 4, 38, C.bh, 1);
    // il file
    const x = Math.round(fx);
    file(x, 52, 'EXE', false); R(x + 1, 66, 14, 5, col); T('EXE', x + 3, 66, C.bone);
    if (b === 1 && bad) { tag('RILEVATO', bxx, 92, C.red); if (blink(t, 5)) R(x - 2, 50, 20, 1, C.rh); T('!', x + 6, 40, C.rh, 3); }
    if (b === 2 && t < 1.6) tag('MODIFICA', 112, 40, C.mus, C.ink);
    if (b === 2 && t > 2.4) { tag(G.t("NON RILEVATO"), 96, 90, C.mus, C.ink); }
    if (b === 0 && t < 2.4) TC(G.t("PROVA CON ANTIVIRUS"), 96, 96, C.mut);
    ping('a', 1.2, t, 740, .08, 'square', .03);
    ping('r', b === 1 ? 1.2 : 99, t, 170, .14, 'sawtooth', .03);
    ping('m', b === 2 ? 0.2 : 99, t, 330, .1, 'triangle', .03);
    ping('o', b === 2 ? 2.2 : 99, t, 880, .12, 'square', .03);
  };

  /* ---------- domain: dominio sosia ---------- */
  S['domain-reg'] = (b, t) => {
    bg(0); win(10, 4, 172, 100, G.t("REGISTRA DOMINI"));
    T('VERO', 18, 18, C.mut); box(18, 26, 156, 11, C.bd); T(typed('ACQUEDOTTO-VALDORIA.EXAMPLE', b, 0, t, .1, 20), 22, 29, C.bone);
    T('LIBERO', 18, 44, C.mut); box(18, 52, 156, 11, C.bd); T(typed('ACQUEDOTTO-VALDORLA.EXAMPLE', b, 0, t, 1.5, 20), 22, 55, C.bone);
    if (when(b, 0, t, 3)) {
      const f = blink(t, 4) || b > 0;
      if (f) { R(22 + 17 * 4 - 1, 27, 5, 9, C.mus); T('I', 22 + 17 * 4, 29, C.ink); R(22 + 17 * 4 - 1, 53, 5, 9, C.mus); T('L', 22 + 17 * 4, 55, C.ink); }
      check(160, 55, C.bh, 1);
    }
    // pulsante
    const bx = 62, by = 74, pressed = when(b, 1, t, 1.3);
    box(bx, by, 76, 14, pressed ? C.bone : C.blue); TC('REGISTRA 9 EUR', 100, by + 4, pressed ? C.ink : C.bone);
    if (b === 1) {
      const cp = steps(t / 1.2, 12);
      cursor(lerp(170, 120, cp), lerp(100, by + 8, cp));
      if (t >= 1.3 && t < 1.6) { const r = (t - 1.3) * 44; R(120 - r / 2, by + 8, r, 1, C.bone); }
      ping('c', 1.3, t, 520, .06, 'square', .03);
    }
    if (when(b, 1, t, 1.9)) { tag('REGISTRATO', 100, 92, C.bd); check(70, 91, C.bh, 1); ping('ok', 1.9, t, 880, .12, 'square', .03); }
    if (b === 0) ping('t', 1.5, t, 400, .04, 'square', .02);
  };

  function page(x, y, w, h, lbl) {
    box(x, y, w, h, '#14202e'); R(x, y, w, 7, C.mut); R(x + 2, y + 2, 3, 3, C.red); R(x + 7, y + 2, 3, 3, C.mus);
    R(x + 8, y + 12, 22, 6, C.blue); T('POSTA', x + 9, y + 13, C.bone);
    R(x + 8, y + 24, w - 16, 7, C.bone); R(x + 8, y + 35, w - 16, 7, C.bone); R(x + w / 2 - 12, y + 47, 24, 8, C.blue);
    T('ACCEDI', x + w / 2 - 11, y + 49, C.bone);
    TC(lbl, x + w / 2, y + h + 4, C.mut);
  }
  S['domain-fake'] = (b, t) => {
    bg(0);
    if (b === 0) {
      page(10, 14, 76, 62, 'ORIGINALE');
      const p = steps(t / 1.8, 9);
      page(lerp(10, 106, p), lerp(14, 14, p), 76, 62, p < 1 ? '' : 'COPIA');
      if (p >= 1) tag('IDENTICA', 144, 92, C.red); else for (let i = 0; i < 3; i++) P(lerp(88, 100, p) + i * 3, 46, C.mus);
      ping('c', 1.8, t, 440, .1, 'square', .03);
    } else {
      win(8, 6, 176, 98, G.t("POSTA AZIENDALE"));
      box(14, 18, 164, 12, C.bd); lock(17, 20, C.mus); T('POSTA.ACQUEDOTTO-VALDORLA.EXAMPLE', 30, 22, C.bone);
      if (blink(t, 4)) { R(30 + 23 * 4 - 1, 20, 5, 9, C.rh); T('L', 30 + 23 * 4, 22, C.bone); }
      TC(G.t("ACCEDI ALLA POSTA AZIENDALE"), 96, 38, C.bone);
      R(30, 48, 132, 9, C.bone); T(G.t("NOME UTENTE"), 33, 50, C.mud); R(30, 62, 132, 9, C.bone); T('PASSWORD', 33, 64, C.mud);
      R(70, 78, 52, 12, C.blue); TC('ACCEDI', 96, 82, C.bone);
      tag('HTTPS', 36, 94, C.bd); check(52, 93, C.bh, 1);
      ping('l', .4, t, 700, .1, 'square', .03);
    }
  };

  /* ---------- tool: strumenti d'attacco ---------- */
  const cardAt = i => 10 + i * 62;
  S['tool-market'] = (b, t) => {
    bg(0);
    for (let i = 0; i < 12; i++) R(i * 16, 2, 16, 10, i % 2 ? C.bone : C.rh); R(0, 12, W, 2, C.ink);
    TC(G.t("MERCATO NERO"), 96, 18, C.mus);
    const names = [G.t("KIT PHISHING"), 'RANSOMWARE', G.t("ACCESSI VPN")], price = ['80 EUR', 'NOLEGGIO', 'DA 200 EUR'];
    for (let i = 0; i < 3; i++) {
      if (!when(b, 0, t, .3 + i * .5)) continue;
      const x = cardAt(i), sel = b === 1 && i === 0 && t > 1.2;
      box(x, 28, 52, 52, sel ? C.bd : '#14202e'); if (sel) R(x - 2, 26, 56, 1, C.mus);
      const cx = x + 26;
      if (i === 0) { env(cx - 8, 36, 1, C.bone); R(cx + 2, 44, 8, 5, C.mus); }
      if (i === 1) { spr(SKULL, cx - 9, 36, C.rh, 2); lock(cx + 6, 48, C.mus); }
      if (i === 2) { key(cx - 7, 44, C.mus); }
      TC(names[i], cx, 62, C.bone); tag(price[i], cx, 69, i === 1 ? C.red : C.bd, i === 0 ? C.bone : C.bone);
      ping('c' + i, .3 + i * .5, t, 500 + i * 80, .05, 'square', .02);
    }
    if (b === 1) {
      const by = 88, pressed = t > 1.7;
      box(40, by, 88, 14, pressed ? C.bone : C.blue); TC(G.t("AGGIUNGI AL CARRELLO"), 84, by + 4, pressed ? C.ink : C.bone);
      const cp = steps(t / 1.2, 12);
      cursor(lerp(176, 100, cp), lerp(30, by + 8, cp));
      // carrello
      box(150, 90, 24, 8, C.mut); R(152, 98, 3, 3, C.ink); R(168, 98, 3, 3, C.ink); R(146, 86, 6, 2, C.mut);
      if (pressed) { const p = steps((t - 1.7) / .5, 4); pk(lerp(20, 160, p), lerp(58, 86, p), C.mus); if (p >= 1) { R(158, 82, 8, 8, C.mus); T('1', 160, 84, C.ink); } }
      ping('k', 1.7, t, 520, .06, 'square', .03); ping('ok', 2.2, t, 880, .1, 'square', .03);
    }
  };

  S['tool-use'] = (b, t) => {
    bg(); laptop(6, 36);
    if (b === 0) {
      const d = steps(t / 1.2, 6), y = lerp(-30, 40, d);
      // scatola del kit
      const bx = 78;
      box(bx, y, 50, 32, C.mus); R(bx, y + 12, 50, 3, '#b07a00'); R(bx + 22, y, 6, 32, C.bone); TC('KIT', bx + 25, y + 20, C.ink);
      if (t > 1.5) { tag('MANUALE', 160, 30, C.bd); }
      if (t > 2.1) { tag(G.t("ASSISTENZA CLIENTI"), 124, 80, C.bd); }
      if (t > 1.5) { R(150, 44, 12, 14, C.bone); R(153, 47, 6, 1, C.ink); R(153, 50, 6, 1, C.ink); R(153, 53, 6, 1, C.ink); }
      if (t > 2.1) { R(150, 64, 14, 8, C.mut); R(148, 66, 3, 6, C.ink); R(163, 66, 3, 6, C.ink); }
      ping('d', 1.2, t, 160, .1, 'square', .03); ping('m', 1.5, t, 600, .06, 'square', .03); ping('a', 2.1, t, 700, .06, 'square', .03);
    } else {
      file(56, 20, 'TXT', false); TC('ELENCO', 64, 44, C.mut);
      const start = 1.2;
      R(24, 14, 26, 9, C.red); T('AVVIA', 27, 16, C.bone);
      for (let i = 0; i < 6; i++) {
        const x = 108 + (i % 3) * 26, y = 16 + (i / 3 | 0) * 46;
        pawn(x, y + 14, [C.blue, C.bd, C.mut][i % 3]);
        const st = start + i * .25, p = steps((t - st) / .8, 8);
        if (t >= st && p < 1) { const ex = lerp(44, x, p), ey = lerp(48, y + 8, p); R(Math.round(ex), Math.round(ey), 8, 6, C.bone); line(ex, ey, ex + 4, ey + 3, C.ink); line(ex + 7, ey, ex + 3, ey + 3, C.ink); }
        if (p >= 1) { R(x + 8, y + 10, 5, 5, C.mus); T('!', x + 9, y + 10, C.ink); }
        ping('e' + i, st + .8, t, 500 + i * 40, .03, 'square', .015);
      }
      if (t > 3) tag(G.t("CAMPAGNA AVVIATA"), 130, 94, C.red);
    }
  };

  /* ---------- usb: chiavetta infetta ---------- */
  function car(x, y, col) { box(x, y, 40, 12, col); R(x + 8, y - 8, 22, 8, C.ink); R(x + 9, y - 7, 20, 7, C.bh); R(x + 4, y + 11, 8, 5, C.ink); R(x + 28, y + 11, 8, 5, C.ink); }
  S['usb-found'] = (b, t) => {
    if (b < 2) {
      bg(66);
      car(8, 50, C.rh); car(138, 50, C.mut);
      R(0, 100, W, 1, C.felt2); for (let x = 4; x < W; x += 24) R(x, 98, 14, 2, C.mud);
      box(158, 8, 30, 42, C.mud); TC('UFFICIO', 173, 12, C.bone); R(168, 22, 10, 28, C.ink);
      let ux = 92, uy = 88, lh = false;
      if (b === 1) {
        const px = lerp(-12, 88, steps(t / 2, 20)); const near = px >= 86;
        const carry = t > 2.2; const lx = carry ? 88 + steps((t - 2.2) / 1.2, 12) * 52 : px;
        person(lx, 66 + Math.round(Math.sin(t * 8) * (carry || !near ? 1 : 0)), C.blue);
        if (carry) { ux = lx + 10; uy = 82; } else if (near) { uy = 88 - Math.round(Math.min(1, (t - 1.9) * 3) * 4); }
        ping('p', 2.2, t, 700, .08, 'square', .03);
      }
      usb(ux, uy, C.blue);
      if (b === 0) { const bob = Math.round(Math.sin(t * 5) * 2); T('!', 80, 74 + bob, C.mus, 3); tag('STIPENDI 2026', 102, 58, C.bone, C.ink); TC('RISERVATO', 102, 70, C.mut); }
      ping('f', .2, t, 330, .08, 'triangle', .02);
    } else {
      bg(0);
      R(0, 82, W, 26, C.floor); R(0, 82, W, 1, C.felt2); R(20, 78, 124, 4, C.mud);
      const m = mon(40, 10, 72, 52, '#0e2236');
      R(m.x, m.y, m.w, 7, C.blue); T(G.t("UNITA USB"), m.x + 3, m.y + 1, C.bone);
      R(m.x + 6, m.y + 12, 16, 14, C.mus); T('STIPENDI', m.x + 26, m.y + 14, C.bone); T('2026', m.x + 26, m.y + 21, C.mut);
      const p = steps(t / 1.2, 8);
      usb(lerp(150, 114, p), 62 + 4, C.blue);
      person(140, 56, C.blue);
      if (p >= 1) { tag('COLLEGATA', 76, 84, C.bd); ping('in', 1.2, t, 600, .08, 'square', .03); T(G.t("DI CHI E?"), 54, 94, C.mut); }
    }
  };

  S['usb-open'] = (b, t) => {
    if (b === 0) {
      bg(0); win(16, 6, 160, 100, G.t("UNITA USB"));
      file(32, 24, 'PDF', false);
      T('STIPENDI-2026.PDF', 56, 30, C.bone); T('.EXE', 56 + 17 * 4, 30, blink(t, 3) || t > 2 ? C.rh : C.bone);
      T(G.t("TIPO: DOCUMENTO PDF?"), 56, 40, C.mut);
      const cp = steps(t / 1.4, 14); cursor(lerp(150, 44, cp), lerp(96, 38, cp));
      if (t >= 1.5 && t < 1.9) { const r = (t - 1.5) * 40; R(40 - r / 2, 40, r, 1, C.bone); }
      ping('c', 1.5, t, 520, .06, 'square', .03);
      if (t > 1.9) { R(32, 60, 128, 1, C.mud); tag(G.t("ESTENSIONE VERA: .EXE"), 96, 72, C.red); }
    } else {
      bg(0);
      // fuori / muro / dentro
      cloud(30, 30, C.mud); TC('INTERNET', 30, 52, C.mut);
      R(58, 4, 10, 100, C.mud); R(58, 4, 10, 2, C.mut);
      for (let y = 10; y < 100; y += 8) { R(58, y, 10, 1, C.ink); }
      tag('FIREWALL', 63, 8, C.bd); tag(G.t("FILTRO EMAIL"), 63, 20, C.bd);
      T('X', 71, 58, C.rh, 3);
      line(48, 34, 56, 40, C.rh);
      TC(G.t("RETE INTERNA"), 130, 8, C.mut);
      const pcs = [[98, 20], [144, 20], [98, 66], [144, 66]];
      pcs.forEach((p, i) => { const m2 = mon(p[0], p[1], 36, 24, i === 1 ? '#3a1018' : '#0e2236'); void m2; });
      usb(134, 50, C.blue);
      // il programma parte dal PC con la chiavetta e si diffonde
      const hop = steps(t / 1.8, 6), seq = [[158, 28], [112, 74], [158, 74]];
      const k = Math.min(2, Math.floor(t / .9));
      bug(152, 32, t);
      if (t > .6) { const q = seq[Math.min(2, Math.floor((t - .6) / 1))]; bug(q[0] - 4, q[1], t + 1); }
      if (t > 1.6) { R(100, 68, 32, 20, '#3a1018'); R(146, 68, 32, 20, '#3a1018'); }
      void hop; void k;
      if (t > 1.2) tag(G.t("GIA DENTRO"), 130, 98, C.mus, C.ink);
      ping('go', .3, t, 200, .1, 'sawtooth', .02);
    }
  };

  /* ---------- remote: accesso remoto esposto ---------- */
  S['remote-find'] = (b, t) => {
    bg(0);
    if (b === 0) {
      const cx = 44, cy = 56;
      [32, 21, 10].forEach(r => { disc(cx, cy, r, C.mud); disc(cx, cy, r - 1, '#0b1a2a'); });
      R(cx - 32, cy, 65, 1, C.mud); R(cx, cy - 32, 1, 65, C.mud);
      const a = (steps(t / 3.2, 40) * 6.28) % 6.28;
      for (let k = 0; k < 4; k++) { const aa = a - k * .12; line(cx, cy, cx + Math.cos(aa) * 32, cy + Math.sin(aa) * 32, k ? C.bd : C.bh); }
      TC('INTERNET', cx, 94, C.mut);
      const lit = t > 2.1;
      if (lit) {
        const bx = cx + 22, by = cy - 4; disc(bx, by, 2, C.rh); if (blink(t, 3)) disc(bx, by, 4, C.rh);
        for (let x = bx + 6; x < 138; x += 4) P(x, by, C.mus);
        tag('203.0.113.12:3389', 150, 8, C.red);
      }
      srv(140, 24, 3, t, lit ? C.rh : C.bh); TC('SERVER', 153, 64, C.mut);
      ping('pg', 2.1, t, 880, .12, 'square', .03);
    } else {
      box(68, 8, 56, 82, '#13293b'); R(68, 8, 56, 10, C.bd); TC(G.t("DESKTOP REMOTO"), 96, 10, C.bone);
      lock(92, 26, C.mus); TC('PASSWORD', 96, 38, C.bone);
      dashed(80, 52, 32, 16, C.rh); TC('2FA', 96, 57, blink(t, 3) ? C.rh : C.mud, 1);
      const p = steps(t / 1.4, 8);
      key(lerp(0, 74, p), 24, C.mus);
      if (p >= 1) check(108, 25, C.bh, 1);
      if (t > 1.6) { tag('NIENTE 2FA', 96, 96, C.red); T('?', 98, 72, C.rh, 2); }
      ping('k', 1.4, t, 520, .08, 'square', .03); ping('n', 1.6, t, 170, .12, 'sawtooth', .03);
    }
  };

  S['remote-login'] = (b, t) => {
    if (b === 0) {
      bg(0); win(26, 6, 140, 98, G.t("DESKTOP REMOTO"));
      T('UTENTE', 38, 22, C.mut); R(38, 30, 116, 11, C.bone); T(typed('L.BRANDI', b, 0, t, .2, 7), 41, 33, C.ink);
      T('PASSWORD', 38, 48, C.mut); R(38, 56, 116, 11, C.bone);
      const n = b > 0 ? 10 : Math.max(0, Math.min(10, Math.floor((t - 1.4) * 8)));
      for (let i = 0; i < n; i++) R(42 + i * 6, 60, 3, 3, C.ink);
      const pressed = t > 2.9;
      R(70, 78, 52, 14, pressed ? C.bone : C.blue); TC('ACCEDI', 96, 82, pressed ? C.ink : C.bone);
      const cp = steps((t - 2) / .8, 8);
      if (t > 2) cursor(lerp(150, 96, cp), lerp(98, 88, cp));
      ping('t', .2, t, 400, .03, 'square', .015); ping('c', 2.9, t, 520, .06, 'square', .03);
    } else {
      bg(); laptop(148, 36);
      const m = mon(14, 8, 118, 70, '#13293b');
      for (let i = 0; i < 3; i++) { R(m.x + 6 + i * 22, m.y + 6, 14, 12, C.mus); R(m.x + 6 + i * 22, m.y + 20, 14, 2, C.mut); }
      R(m.x, m.y + m.h - 6, m.w, 6, C.bd);
      cursor(m.x + 46 + Math.round(Math.sin(t * 2) * 4), m.y + 34);
      TC(G.t("DESKTOP DI LUCA"), 73, 90, C.mut);
      const p = steps(t / .5, 3);
      if (p > 0) { box(34, 36, 80, 18, C.bd); T(G.t("ACCESSO RIUSCITO"), 40, 42, C.bone); check(104, 40, C.bh, 1); }
      line(132, 44, 148, 50, C.rh);
      ping('ok', .3, t, 880, .12, 'square', .03);
    }
  };

  /* ---------- supply: aggiornamento avvelenato ---------- */
  function pkg(x, y, open, sealed, hasBug) {
    x = Math.round(x); y = Math.round(y);
    box(x, y, 44, 30, C.mus); R(x, y + 10, 44, 3, '#b07a00'); R(x + 19, y, 6, 30, C.bone);
    T('POMPE', x + 4, y + 17, C.ink);
    if (open) { R(x - 2, y - 6, 20, 6, C.mus); R(x + 26, y - 6, 20, 6, C.mus); }
    if (hasBug) { R(x + 29, y + 4, 7, 5, C.rh); P(x + 30, y + 4, C.bone); P(x + 34, y + 4, C.bone); P(x + 28, y + 9, C.rh); P(x + 36, y + 9, C.rh); }
    if (sealed) { disc(x + 36, y + 24, 5, C.blue); check(x + 33, y + 22, C.bone, 1); R(x + 31, y + 24, 1, 1, C.bone); }
  }
  S['supply-poison'] = (b, t) => {
    bg(); srv(14, 14, 3, t, b === 0 && t > 2 || b === 1 ? C.rh : C.bh); tag('IDROTEC', 27, 54, C.bd);
    R(0, 80, W, 4, C.ink);
    if (b === 0) {
      const p = steps(t / 2, 20);
      bug(lerp(170, 42, p), 66, t); ping('s', .2, t, 220, .05, 'triangle', .02);
      if (p >= 1) { T('!', 44, 20, C.rh, 3); tag(G.t("ACCESSO OTTENUTO"), 120, 40, C.red); ping('in', 2, t, 160, .15, 'sawtooth', .03); }
    } else {
      const ph = steps(t / 1.6, 8);
      pkg(100, 46, t < 1.6, t > 2, t > .8);
      const by = lerp(10, 54, ph); if (t < 1.2) bug(118, by, t);
      if (t > 2) { tag(G.t("FIRMA VALIDA"), 122, 84, C.bd); check(172, 50, C.bh, 1); }
      if (t > 1.2) tag(G.t("BACKDOOR DENTRO"), 122, 30, C.red);
      // il server resta rosso
      ping('b', 1.2, t, 160, .12, 'sawtooth', .03); ping('sg', 2, t, 880, .1, 'square', .03);
    }
  };

  S['supply-install'] = (b, t) => {
    bg(); R(0, 80, W, 4, C.ink);
    srv(10, 14, 3, t, C.bh); tag('IDROTEC', 23, 54, C.bd);
    const m = mon(112, 8, 70, 56, '#0e2236');
    TC('LUCA', 147, 76, C.mut);
    if (b === 0) {
      const p = steps(t / 2, 20);
      if (p < 1) { pkg(lerp(40, 112, p), 52, false, true, false); }
      else {
        R(m.x, m.y, m.w, 7, C.blue); T('AGGIORNAMENTO', m.x + 3, m.y + 1, C.bone);
        T('POMPE 4.2', m.x + 3, m.y + 12, C.bone); T(G.t("IDROTEC SRL"), m.x + 3, m.y + 20, C.mut);
        check(m.x + 3, m.y + 28, C.bh, 1); T(G.t("FIRMA OK"), m.x + 13, m.y + 29, C.bh);
        R(m.x + 3, m.y + 38, 34, 9, C.blue); T('INSTALLA', m.x + 5, m.y + 40, C.bone);
        cursor(m.x + 30, m.y + 44);
        ping('ar', 2, t, 740, .1, 'square', .03);
      }
    } else {
      const prog = c01(t / 1.8), done = t >= 1.8;
      R(m.x, m.y, m.w, m.h, done ? '#3a1018' : '#0e2236');
      if (!done) { R(m.x, m.y, m.w, 7, C.blue); T('INSTALLAZIONE', m.x + 3, m.y + 1, C.bone); R(m.x + 3, m.y + 22, m.w - 6, 7, C.ink); R(m.x + 4, m.y + 23, (m.w - 8) * steps(prog, 12), 5, C.bh); }
      else { spr(SKULL, m.x + m.w / 2 - 9, m.y + 6, C.rh, 2); tag('BACKDOOR', 147, 40, C.red); }
      if (done) { const q = c01((t - 1.8) / 1.2); bug(lerp(124, 80, steps(q, 8)), 66, t); }
      ping('d', 1.8, t, 150, .2, 'sawtooth', .03);
    }
  };

  /* ---------- collegamento alle finestre ---------- */
  const W_ = G.SIMWIN.tech;
  const at = (k, i, scene, caps) => Object.assign(W_[k][i], { pix: { scene, beats: caps.map(cap => ({ cap })) } });
  at('scan', 0, 'scan-sweep', [G.t("L'attaccante interroga uno a uno i 16 indirizzi pubblici 203.0.113.0/28 per vedere chi risponde."), G.t("Rispondono tre servizi: web (porta 80), web cifrato (443) e desktop remoto (3389).")]);
  at('scan', 1, 'scan-vuln', [G.t("Il servizio sulla porta 443 dichiara il proprio software: Apache Struts 2.3.31, una versione con una vulnerabilità nota."), G.t("Il desktop remoto accetta la sola password: buono per provare password rubate.")]);
  at('osint', 0, 'osint-search', [G.t("Sulla rete professionale l'attaccante cerca i dipendenti dell'acquedotto: nomi, ruoli, chi fa cosa."), G.t("Dal profilo di Luca: «gestisco l'accesso remoto alle pompe». Un indizio prezioso.")]);
  at('osint', 1, 'osint-notes', [G.t("Dagli indirizzi pubblici ricava il formato delle email aziendali: iniziale.cognome@acquedotto-valdoria.example."), G.t("Segna chi colpire: Marta paga le fatture (finta fattura), Luca ha l'accesso remoto (rubargli le credenziali)."), G.t("Tutto raccolto da fonti pubbliche, senza toccare la rete del bersaglio: nessun allarme può scattare.")]);
  at('infophish', 0, 'infophish-ask', [G.t("Arriva a Marta un'email che sembra di Luca, il collega tecnico."), G.t("Luca è «fuori sede» e chiede una mano: un interno e chi approva i pagamenti.")]);
  at('infophish', 1, 'infophish-reply', [G.t("Marta risponde in buona fede: fornitore, interno e chi firma i pagamenti."), G.t("Il mittente non era Luca: nel dominio una «l» ha preso il posto della «i».")]);
  at('maldev', 0, 'maldev-build', [G.t("L'attaccante compila un malware pensato per le postazioni Windows 10 che controllano le pompe."), G.t("Esce un file unico, mai visto da nessun antivirus: nessuna firma lo conosce ancora.")]);
  at('maldev', 1, 'maldev-av', [G.t("Lo prova su più antivirus: l'antivirus A non lo rileva."), G.t("L'antivirus B lo riconosce: l'attaccante deve cambiare qualcosa."), G.t("Modifica il file e riprova: ora anche B lo lascia passare. Le firme note non bastano contro un malware nuovo.")]);
  at('domain', 0, 'domain-reg', [G.t("Il dominio vero è acquedotto-valdoria.example: quello accanto è libero, con una «l» al posto della «i»."), G.t("Lo registra per 9 euro: da quel momento il dominio sosia è suo.")]);
  at('domain', 1, 'domain-fake', [G.t("Poi copia la pagina di accesso alla posta aziendale: identica all'originale."), G.t("C'è anche il lucchetto HTTPS: dice solo che la connessione è cifrata, non che il sito sia quello vero.")]);
  at('tool', 0, 'tool-market', [G.t("Sul mercato nero si vende di tutto: kit di phishing, ransomware in affitto, accessi VPN aziendali."), G.t("Un kit di phishing completo costa 80 euro: si compra come un oggetto qualsiasi.")]);
  at('tool', 1, 'tool-use', [G.t("Il kit arriva con manuale e assistenza clienti, come un prodotto qualsiasi."), G.t("Carica l'elenco dei bersagli e avvia la campagna: non serve saper scrivere malware.")]);
  at('usb', 0, 'usb-found', [G.t("Nel parcheggio c'è una chiavetta con un'etichetta scritta a mano: «STIPENDI 2026 · RISERVATO»."), G.t("Luca la raccoglie, curioso di sapere di chi sia."), G.t("La collega al computer per capire di chi è: è l'esca che l'attaccante aspettava.")]);
  at('usb', 1, 'usb-open', [G.t("Sull'unità c'è «Stipendi_2026.pdf.exe»: l'icona è quella di un PDF, ma l'estensione vera è .exe."), G.t("Luca lo apre: il programma parte già dentro la rete, senza passare da firewall né filtri email.")]);
  at('remote', 0, 'remote-find', [G.t("L'attaccante cerca su Internet i servizi di desktop remoto: trova 203.0.113.12:3389, aperto al mondo."), G.t("La porta chiede solo una password: nessun secondo fattore.")]);
  at('remote', 1, 'remote-login', [G.t("L'attaccante inserisce utente e password di Luca."), G.t("Accesso riuscito: per il sistema è Luca, e l'attaccante vede il suo desktop.")]);
  at('supply', 0, 'supply-poison', [G.t("L'attaccante entra nel server di Idrotec, il fornitore che pubblica gli aggiornamenti."), G.t("Inserisce una backdoor nel pacchetto ControlloPompe 4.2, che resta firmato da Idrotec.")]);
  at('supply', 1, 'supply-install', [G.t("L'acquedotto vede un aggiornamento dell'editore di fiducia, con firma valida."), G.t("Luca installa: insieme all'aggiornamento entra la backdoor, e l'attaccante è dentro.")]);
})(window.SLC);
