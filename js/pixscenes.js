/* Scene pixel delle simulazioni: ogni scena è una funzione (battuta, secondi dall'inizio della battuta) che disegna
   su un canvas 192x108 (lo stesso di cutscene.js), con pixel netti e movimento a scatti.
   Una simulazione in pixel è { scene: 'nome', beats: [{ cap: 'didascalia di una riga' }, ...] } dentro G.SIMWIN (vedi js/sims.js).
   Come aggiungere una scena: scrivere S['nome'] = (b, t) => { ... } qui sotto, poi usare quel nome in sims.js.
   Ogni battuta ridisegna tutto il quadro da capo: parte da dove finiva la battuta prima e si anima fino a un fermo immagine.
   Con le animazioni ridotte cutscene.js chiede il fotogramma finale di ogni battuta (t grande) e niente suoni. */
(function (G) {
  const W = 192, H = 108;
  const C = {
    ink: '#0b1420', felt: '#10283a', felt2: '#1a3a52', floor: '#0c1d2b',
    red: '#a82c1c', rh: '#ee4f3a', blue: '#2468c4', bd: '#173f7a', bh: '#6fa8ff',
    mus: '#ffb000', bone: '#e4ebec', mut: '#93aab8', mud: '#5d7686',
  };
  let g = null, live = false, fired = {}, key = '';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const c01 = v => clamp(v, 0, 1);
  const ease = p => { p = c01(p); return p * p * (3 - 2 * p); };
  const lerp = (a, b, p) => a + (b - a) * p;
  const steps = (p, n) => Math.round(c01(p) * n) / n;          // movimento a scatti
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const P = (x, y, c) => R(x, y, 1, 1, c);
  function ping(id, at, t, f, d, type, v) {            // un suono, una sola volta per battuta
    const k = key + id;
    if (!live || t < at || fired[k]) return;
    fired[k] = 1; G.audio.blip(f, d || .06, type || 'square', v || .02);
  }

  /* ---------- carattere 3x5, solo maiuscole, cifre e qualche segno ---------- */
  const F = {};
  const defs = {
    A: '.X. X.X XXX X.X X.X', B: 'XX. X.X XX. X.X XX.', C: '.XX X.. X.. X.. .XX', D: 'XX. X.X X.X X.X XX.',
    E: 'XXX X.. XX. X.. XXX', F: 'XXX X.. XX. X.. X..', G: '.XX X.. X.X X.X .XX', H: 'X.X X.X XXX X.X X.X',
    I: 'XXX .X. .X. .X. XXX', J: '..X ..X ..X X.X .X.', K: 'X.X X.X XX. X.X X.X', L: 'X.. X.. X.. X.. XXX',
    M: 'X.X XXX XXX X.X X.X', N: 'XXX X.X X.X X.X X.X', O: '.X. X.X X.X X.X .X.', P: 'XX. X.X XX. X.. X..',
    Q: '.X. X.X X.X XX. .XX', R: 'XX. X.X XX. X.X X.X', S: '.XX X.. .X. ..X XX.', T: 'XXX .X. .X. .X. .X.',
    U: 'X.X X.X X.X X.X XXX', V: 'X.X X.X X.X X.X .X.', W: 'X.X X.X XXX XXX X.X', X: 'X.X X.X .X. X.X X.X',
    Y: 'X.X X.X .X. .X. .X.', Z: 'XXX ..X .X. X.. XXX',
    0: 'XXX X.X X.X X.X XXX', 1: '.X. XX. .X. .X. XXX', 2: 'XX. ..X .X. X.. XXX', 3: 'XX. ..X .X. ..X XX.',
    4: 'X.X X.X XXX ..X ..X', 5: 'XXX X.. XX. ..X XX.', 6: '.XX X.. XXX X.X XXX', 7: 'XXX ..X .X. .X. .X.',
    8: 'XXX X.X XXX X.X XXX', 9: 'XXX X.X XXX ..X XX.',
    '.': '... ... ... ... .X.', ':': '... .X. ... .X. ...', '!': '.X. .X. .X. ... .X.', '-': '... ... XXX ... ...',
    '/': '..X ..X .X. X.. X..', '?': 'XX. ..X .X. ... .X.', '+': '... .X. XXX .X. ...', ' ': '... ... ... ... ...',
  };
  Object.keys(defs).forEach(k => { F[k] = defs[k].replace(/ /g, ''); });
  const tw = (s, k) => String(s).length * 4 * (k || 1) - (k || 1);
  function T(s, x, y, c, k) {
    k = k || 1; let cx = Math.round(x); y = Math.round(y);
    for (const ch of String(s).toUpperCase()) {
      const gl = F[ch];
      if (gl) for (let i = 0; i < 15; i++) if (gl[i] === 'X') R(cx + (i % 3) * k, y + (i / 3 | 0) * k, k, k, c);
      cx += 4 * k;
    }
  }
  const TC = (s, cxm, y, c, k) => T(s, cxm - tw(s, k || 1) / 2, y, c, k);

  /* ---------- strumenti ---------- */
  function spr(rows, x, y, col, k) {
    k = k || 1;
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] !== '.') R(x + i * k, y + j * k, k, k, row[i] === 'X' ? col : row[i] === 'w' ? C.bone : C.ink); });
  }
  function line(x0, y0, x1, y1, c) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
    for (let i = 0; i <= n; i++) P(Math.round(lerp(x0, x1, n ? i / n : 0)), Math.round(lerp(y0, y1, n ? i / n : 0)), c);
  }
  function disc(cx, cy, r, c) {
    for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy + .5)); R(cx - w, cy + dy, 2 * w + 1, 1, c); }
  }
  function bg(floorY) {
    R(0, 0, W, H, C.felt);
    for (let y = 6; y < (floorY || 84); y += 12) for (let x = 6; x < W; x += 12) P(x, y, C.felt2);
    if (floorY !== 0) { R(0, floorY || 84, W, H, C.floor); R(0, floorY || 84, W, 1, C.felt2); }
  }
  function env(x, y, k, col) {
    x = Math.round(x); y = Math.round(y);
    R(x, y, 16 * k, 11 * k, C.ink); R(x + k, y + k, 14 * k, 9 * k, col);
    for (let i = 0; i < 7; i++) { const o = Math.round(i * .7); R(x + (1 + i) * k, y + (1 + o) * k, k, k, C.ink); R(x + (14 - i) * k, y + (1 + o) * k, k, k, C.ink); }
  }
  function mon(x, y, w, h, scr) {
    R(x, y, w, h, C.ink); R(x + 1, y + 1, w - 2, h - 2, C.mut);
    R(x + 3, y + 3, w - 6, h - 8, scr);
    R(x + w / 2 - 4, y + h, 8, 3, C.mut); R(x + w / 2 - 10, y + h + 3, 20, 3, C.mud);
    return { x: x + 3, y: y + 3, w: w - 6, h: h - 8 };
  }
  function file(x, y, ext, dead) {
    x = Math.round(x); y = Math.round(y);
    R(x, y, 16, 20, C.ink); R(x + 1, y + 1, 14, 18, dead ? C.mud : C.bone);
    R(x + 10, y + 1, 5, 5, dead ? C.felt2 : C.mut);
    R(x + 3, y + 8, 10, 1, dead ? C.felt2 : C.mud); R(x + 3, y + 11, 8, 1, dead ? C.felt2 : C.mud);
    R(x + 1, y + 14, 14, 5, dead ? C.red : C.blue);
    T(ext, x + 3, y + 14, C.bone);
  }
  const LOCK = ['.XXXXX.', '.X...X.', '.X...X.', 'XXXXXXX', 'XXXkXXX', 'XXXkXXX', 'XXXXXXX'];
  function lock(x, y, col) {
    x = Math.round(x); y = Math.round(y);
    R(x - 1, y - 1, 9, 9, C.ink);
    LOCK.forEach((row, j) => { for (let i = 0; i < 7; i++) { const ch = row[i]; if (ch !== '.') P(x + i, y + j, ch === 'k' ? C.ink : (j < 3 ? C.bone : col)); } });
  }
  const SKULL = ['.XXXXXXX.', 'XXXXXXXXX', 'XX.XXX.XX', 'XX.XXX.XX', 'XXXX.XXXX', '.XXXXXXX.', '..X.X.X..', '..XXXXX..'];
  const CURSOR = ['X.......', 'XX......', 'XXX.....', 'XXXX....', 'XXXXX...', 'XXXXXX..', 'XXXXXXX.', 'XXXXX...', 'XX.XX...', 'X..XX...', '...XX...'];
  function cursor(x, y) {
    x = Math.round(x); y = Math.round(y);
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => spr(CURSOR, x + dx, y + dy, C.ink));
    spr(CURSOR, x, y, C.bone);
  }
  const BUG = [['..X...X..', '...XXX...', '.XXXXXXX.', 'XXXXXXXXX', '.XXXXXXX.', 'X.X.X.X.X'], ['..X...X..', '...XXX...', '.XXXXXXX.', 'XXXXXXXXX', '.XXXXXXX.', '.X.X.X.X.']];
  function bug(x, y, t) {
    x = Math.round(x); y = Math.round(y);
    const f = BUG[(t * 8 | 0) % 2];
    spr(f, x - 1, y, C.ink); spr(f, x + 1, y, C.ink); spr(f, x, y - 1, C.ink); spr(f, x, y + 1, C.ink);
    spr(f, x, y, C.rh); P(x + 3, y + 2, C.bone); P(x + 5, y + 2, C.bone);
  }
  function check(x, y, c, k) {
    spr(['......XX', '.....XX.', 'X...XX..', 'XX.XX...', '.XXX....', '..X.....'], x, y, c, k || 1);
  }
  function reel(cx, cy, a) {
    disc(cx, cy, 10, C.ink); disc(cx, cy, 9, C.mut); disc(cx, cy, 4, C.ink);
    for (let i = 0; i < 3; i++) { const an = a + i * 2.094; line(cx, cy, cx + Math.cos(an) * 8, cy + Math.sin(an) * 8, C.ink); }
    disc(cx, cy, 1, C.bone);
  }
  function laptop(x, y) {
    R(x, y, 36, 24, C.ink); R(x + 1, y + 1, 34, 22, C.red); R(x + 3, y + 3, 30, 18, '#1d0a0e');
    spr(SKULL, x + 13, y + 7, C.rh);
    R(x - 3, y + 24, 42, 4, C.mut); R(x + 12, y + 24, 12, 1, C.mud);
    T('ATTACCANTE', x - 2, y + 32, C.rh);
  }

  /* ---------- scene ---------- */
  const S = {};

  // Spear phishing, consegna: l'email falsa arriva, poi l'esca (urgenza + allegato).
  function inbox(m, arrived, t) {
    R(m.x, m.y, m.w, m.h, '#0e2236');
    R(m.x, m.y, m.w, 7, C.blue); T('POSTA', m.x + 3, m.y + 1, C.bone);
    const rowAt = (i, hi) => {
      const y = m.y + 10 + i * 11;
      if (hi) R(m.x + 2, y - 1, m.w - 4, 11, (t * 4 | 0) % 2 ? C.mus : C.rh);
      R(m.x + 3, y, m.w - 6, 9, hi ? C.bone : C.bd);
      R(m.x + 5, y + 2, 5, 5, hi ? C.red : C.mut);
      R(m.x + 13, y + 2, 22 + i * 5, 2, hi ? C.ink : C.mut); R(m.x + 13, y + 5, 14, 2, hi ? C.mud : C.mud);
    };
    for (let i = 0; i < (arrived ? 2 : 3); i++) rowAt(i + (arrived ? 1 : 0), false);
    if (arrived) { rowAt(0, true); R(m.x + m.w - 9, m.y + 1, 7, 5, C.rh); T('1', m.x + m.w - 7, m.y + 1, C.bone); }
  }
  S['mail-deliver'] = (b, t) => {
    bg();
    laptop(8, 50);
    const m = mon(116, 12, 64, 50, C.ink);
    if (b === 0) {
      const e = steps(t / 1.7, 17), arrived = t >= 1.7;
      inbox(m, arrived, t);
      T('MARTA', 148 - tw('MARTA') / 2, 74, C.mut);
      if (!arrived) {
        for (let i = 1; i <= 4; i++) { const pe = Math.max(0, e - i * .05); if (pe > 0) P(Math.round(lerp(26, 134, pe)), Math.round(lerp(46, 28, pe) - Math.sin(Math.PI * pe) * 26) + 5, C.mus); }
        env(lerp(26, 134, e), lerp(46, 28, e) - Math.sin(Math.PI * e) * 26, 1, C.bone);
        const ex = lerp(26, 134, e), ey = lerp(46, 28, e) - Math.sin(Math.PI * e) * 26;
        R(ex + 11, ey + 7, 8, 6, C.mus); T('X', ex + 13, ey + 8, C.ink);
      }
      ping('go', .1, t, 300, .08, 'triangle', .03);
      ping('in', 1.7, t, 880, .1, 'square', .03);
    } else {
      inbox(m, true, 9);
      T('MARTA', 148 - tw('MARTA') / 2, 74, C.mut);
      g.fillStyle = 'rgba(11,20,32,.78)'; g.fillRect(0, 0, W, H);
      // l'email ingrandita, con l'esca: urgenza, allegato con macro e un amo che la solleva
      const hy = lerp(-14, 30, ease(t / 1.3)), up = ease((t - 1.5) / .8) * 12;
      const bob = Math.round(Math.sin(t * 3) * 1);
      env(72, 44 + bob - up, 3, C.bone);
      R(106, 70 + bob - up, 28, 9, C.mus); T('.XLSM', 109, 72 + bob - up, C.ink, 1);
      if ((t * 3 | 0) % 2 === 0 || t < .4) TC('URGENTE!', 96, 14, C.mus, 2);
      T(G.t("DA: IDROTEC-PAGAMENTI.EXAMPLE"), 96 - tw(G.t("DA: IDROTEC-PAGAMENTI.EXAMPLE")) / 2, 92, C.bone);
      const x = 96;
      R(x, 0, 1, Math.max(0, hy), C.mut);
      spr(['XXX', 'X.X', '..X', '..X', '..X', 'X.X', 'XXX', '.X.'], x - 1, hy, C.mut, 1);
      R(x - 3, hy + 5, 3, 1, C.mut); R(x - 4, hy + 4, 1, 3, C.mut);
      ping('hook', .5, t, 520, .07, 'triangle', .03);
      ping('catch', 1.5, t, 740, .1, 'square', .03);
    }
  };

  // Spear phishing, clic: «abilita contenuto», poi il malware scende dal server dell'attaccante.
  S['mail-click'] = (b, t) => {
    bg();
    if (b === 0) {
      const m = mon(40, 8, 112, 72, C.ink);
      R(m.x, m.y, m.w, m.h, C.bone);
      R(m.x, m.y, m.w, 8, C.bd); T('FATTURA_2291.XLSM', m.x + 3, m.y + 2, C.bone);
      for (let i = 0; i < 6; i++) R(m.x, m.y + 22 + i * 7, m.w, 1, C.mut);
      for (let i = 1; i < 5; i++) R(m.x + i * 22, m.y + 22, 1, 42, C.mut);
      const done = t >= 1.7;
      R(m.x, m.y + 9, m.w, 11, done ? C.rh : C.mus);
      T(done ? G.t("MACRO IN ESECUZIONE") : G.t("MACRO DISATTIVATE"), m.x + 3, m.y + 12, C.ink);
      const bx = m.x + m.w - 38, by = m.y + 23;
      if (!done) {
        R(bx, by, 38, 11, C.ink); R(bx + 1, by + 1, 36, 9, t >= 1.45 ? C.mut : C.bone);
        TC('ABILITA', bx + 19, by + 3, C.ink);
        const cp = steps(t / 1.4, 14);
        cursor(lerp(150, bx + 26, cp), lerp(100, by + 5, cp));
        if (t >= 1.45) { const r = (t - 1.45) * 40; if (r < 14) { g.strokeStyle = C.bone; g.lineWidth = 1; g.strokeRect(bx + 26 - r / 2 + .5, by + 5 - r / 2 + .5, r, r); } }
      } else {
        cursor(m.x + m.w - 12, m.y + 28);
        spr(SKULL, m.x + 6, m.y + 30, C.rh, 3);
      }
      ping('click', 1.45, t, 520, .06, 'square', .03);
      ping('bad', 1.7, t, 170, .12, 'sawtooth', .025);
    } else {
      const m = mon(14, 20, 62, 44, C.ink);
      const hit = t >= 2.1;
      R(m.x, m.y, m.w, m.h, hit ? C.red : '#0e2236');
      if (!hit) { R(m.x + 3, m.y + 3, 26, 14, C.bd); R(m.x + 3, m.y + 3, 26, 3, C.blue); R(m.x + 3, m.y + m.h - 4, m.w - 6, 2, C.mud); }
      else spr(SKULL, m.x + m.w / 2 - 9, m.y + 6, C.bone, 2);
      T(G.t("PC DI MARTA"), 45 - tw(G.t("PC DI MARTA")) / 2, 74, C.mut);
      // server dell'attaccante
      R(138, 22, 40, 50, C.ink); R(139, 23, 38, 48, C.mud);
      for (let i = 0; i < 3; i++) { R(142, 27 + i * 14, 32, 10, C.ink); R(144, 30 + i * 14, 4, 4, (t * 5 + i | 0) % 2 ? C.rh : C.red); R(152, 31 + i * 14, 18, 2, C.mut); }
      T('198.51.100.77', 158 - tw('198.51.100.77') / 2, 78, C.rh);
      for (let x = 82; x < 134; x += 6) P(x + Math.round((t * 12) % 6), 44, C.mud);
      // il malware scende lungo il collegamento ed entra nel PC
      const hx = 134 - t * 30;
      for (let i = 0; i < 6; i++) {
        const sx = hx + i * 6, sy = 44 + Math.round(Math.sin(t * 9 - i) * 2);
        if (sx > 76 && sx < 140) { R(sx - 2, sy - 2, 6, 6, C.ink); R(sx - 1, sy - 1, 4, 4, i ? C.red : C.rh); if (!i) P(sx + 1, sy, C.bone); }
      }
      ping('down', .2, t, 230, .08, 'triangle', .02);
      ping('hit', 2.1, t, 150, .2, 'sawtooth', .03);
    }
  };

  // Ransomware, cifratura: i file di una cartella condivisa si chiudono uno a uno con un lucchetto.
  const FILES = ['XLS', 'PDF', 'DOC', 'DWG', 'XLS'];
  function folder(t, locked) {
    R(18, 6, 156, 96, C.ink); R(19, 7, 154, 94, '#13293b');
    R(19, 7, 154, 10, C.blue); T('CONTABILITA', 23, 10, C.bone); R(163, 9, 7, 6, C.red); T('X', 164, 10, C.bone);
    const all = FILES.concat(['PDF']);
    all.forEach((e, i) => {
      const x = 34 + (i % 3) * 46, y = 24 + (i / 3 | 0) * 33;
      file(x, y, e, locked > i);
      if (locked > i) lock(x + 4, y + 5, C.rh);
    });
    return all;
  }
  S['files-lock'] = (b, t) => {
    bg(0);
    if (b === 0) {
      folder(t, 0);
      const x = steps(t / 2.6, 26) * 150 + 10;
      bug(x, 88, t);
      ping('go', .1, t, 200, .1, 'sawtooth', .02);
    } else {
      const n = clamp(Math.floor((t - .3) / .42) + 1, 0, 6);
      folder(t, n);
      for (let i = 0; i < 6; i++) {
        const st = .3 + i * .42, p = (t - st) / .16;
        if (p > 0 && p < 1) { const x = 34 + (i % 3) * 46, y = 24 + (i / 3 | 0) * 33; lock(x + 4, y + 5 - Math.round((1 - p) * 12), C.rh); R(x - 2, y - 2, 20, 24, 'rgba(238,79,58,.25)'); }
        ping('l' + i, st + .16, t, 240 + i * 55, .07, 'square', .03);
      }
      bug(172 - 9, 88, t);
      T('CIFRATI ' + n + '/6', 24, 88, C.rh, 2);
    }
  };

  // Ransomware, richiesta: compare la nota di riscatto e il conto alla rovescia.
  S['ransom-note'] = (b, t) => {
    R(0, 0, W, H, '#1c0c12');
    for (let y = 0; y < H; y += 4) R(0, y, W, 1, '#220f15');
    const pk = b === 0 ? steps(t / .5, 5) : 1;
    const w = 150 * pk, h = 92 * pk, x = 96 - w / 2, y = 54 - h / 2;
    if (pk > 0) { R(x - 1, y - 1, w + 2, h + 2, C.ink); R(x, y, w, h, '#14202e'); }
    if (pk >= 1) {
      R(x, y, w, 10, C.red); T('LEGGIMI.TXT', x + 4, y + 3, C.bone);
      spr(SKULL, x + 8, y + 18, C.rh, 3);
      const tx = x + 42;
      const l1 = b === 0 ? clamp((t - .7) / .5, 0, 1) : 1;
      if (l1 > 0) T(G.t("I FILE SONO CIFRATI"), tx, y + 16, C.bone);
      if (b === 1 || t > 1.2) T(G.t("PER RIAVERLI:"), tx, y + 25, C.mut);
      if (b === 1 || t > 1.6) T('40 BTC', tx, y + 33, C.mus, 3);
      if (b === 1 || t > 2.0) T('ENTRO 72 ORE', tx, y + 52, C.bone);
      const tt = b === 0 ? 72 * 3600 : Math.max(0, 72 * 3600 - Math.floor(t * 9000));
      const hh = String(Math.floor(tt / 3600)).padStart(2, '0'), mm = String(Math.floor(tt / 60) % 60).padStart(2, '0'), ss = String(tt % 60).padStart(2, '0');
      if (b === 1 || t > 2.0) TC(hh + ':' + mm + ':' + ss, 96, y + 67, C.rh, 2);
      if (b === 1 && t > 1.1 && (t * 3 | 0) % 2 === 0) T('DOPO: 80 BTC', x + w - tw('DOPO: 80 BTC') - 5, y + 82, C.mus);
    }
    ping('pop', .1, t, 160, .15, 'sawtooth', .03);
    ping('t', 1.6, t, 700, .08, 'square', .03);
  };

  // Filtro email: la posta passa sotto il fascio, scattano tre indizi, il messaggio finisce in quarantena.
  function filterScene(b, t) {
    bg();
    // nastro
    const gap = b === 2 && t > .3;
    R(0, 74, 132, 5, C.ink);
    for (let x = -12; x < 132; x += 12) { const px = x + Math.round((t * 24) % 12); if (px > 0 && px < 131 && !(gap && px > 84 && px < 108)) R(px, 76, 6, 1, C.mud); }
    if (gap) R(86, 74, 22, 5, C.floor);
    // varco
    R(76, 28, 8, 46, C.mut); R(108, 28, 8, 46, C.mut); R(72, 20, 48, 11, C.bd); R(72, 20, 48, 1, C.bh);
    TC('FILTRO', 96, 23, C.bone);
    // Marta
    const m = mon(144, 24, 40, 28, C.ink);
    R(m.x, m.y, m.w, m.h, '#0e2236'); R(m.x, m.y, m.w, 5, C.blue);
    for (let i = 0; i < 2; i++) R(m.x + 2, m.y + 8 + i * 6, m.w - 4, 4, C.bd);
    TC('MARTA', 164, 64, C.mut);
    // quarantena
    const open = b === 2 && t > .3;
    R(72, 84, 48, 22, C.ink); R(73, 86, 46, 19, '#2a3d4e');
    for (let x = 73; x < 119; x += 8) { R(x, 82, 4, 4, C.mus); R(x + 4, 82, 4, 4, C.ink); }
    if (open) R(76, 84, 40, 2, C.floor);
    return { open };
  }
  const flags = [G.t("DOMINIO NUOVO"), G.t("MITT. NUOVO"), G.t("MACRO .XLSM")];
  S['mail-filter'] = (b, t) => {
    const { open } = filterScene(b, t);
    if (b === 0) {
      const x = lerp(-16, 60, ease(t / 1.9));
      env(x, 62, 1, C.bone);
      TC(G.t("POSTA IN ARRIVO"), 36, 40, C.mut);
      ping('go', .1, t, 330, .06, 'triangle', .02);
    } else if (b === 1) {
      env(88, 62, 1, t > 2.1 ? C.rh : C.bone);
      const bx = 87 + Math.abs(((t * 22) % 28) - 14);
      g.globalAlpha = .55; R(bx, 32, 3, 42, C.bh); g.globalAlpha = 1; R(bx + 1, 32, 1, 42, C.bone);
      if (t < 2.1) { g.globalAlpha = .35; R(84, 62 + Math.abs(((t * 30) % 22) - 11) - 5, 24, 1, C.bh); g.globalAlpha = 1; }
      R(2, 4, 68, 38, C.ink); R(3, 5, 66, 36, '#14202e');
      flags.forEach((f, i) => {
        if (t > .5 + i * .7) { R(6, 9 + i * 11, 7, 7, C.rh); T('!', 9, 10 + i * 11, C.bone); T(f, 17, 10 + i * 11, C.bone); ping('f' + i, .5 + i * .7, t, 500 - i * 60, .07, 'square', .03); }
      });
      if (t > 2.1) { T('!', 94, 48, C.rh, 2); }
    } else if (b === 2) {
      const fall = t < .3 ? 0 : Math.min(1, (t - .3) / .75);
      env(88, 62 + fall * fall * 30, 1, C.rh);
      if (t > .1 && t < .9 && (t * 18 | 0) % 2 === 0) {
        const bolt = [[96, 31], [90, 38], [99, 43], [91, 50], [97, 56], [96, 62]];
        for (let i = 0; i < bolt.length - 1; i++) { line(bolt[i][0] - 1, bolt[i][1], bolt[i + 1][0] - 1, bolt[i + 1][1], C.bone); line(bolt[i][0], bolt[i][1], bolt[i + 1][0], bolt[i + 1][1], C.mus); }
      }
      if (t > .1 && t < 1.1) T('ZAP!', 122, 40, C.mus, 2);
      if (t > 1.2) { R(72, 84, 48, 22, C.ink); R(73, 86, 46, 19, '#2a3d4e'); for (let x = 73; x < 119; x += 8) { R(x, 82, 4, 4, C.mus); R(x + 4, 82, 4, 4, C.ink); } lock(92, 90, C.mus); }
      else { R(72, 86, 48, 20, C.ink); R(73, 87, 46, 18, '#2a3d4e'); }
      TC('QUARANTENA', 96, 98, C.bone);
      ping('zap', .1, t, 900, .12, 'sawtooth', .03);
      ping('drop', 1.0, t, 140, .1, 'square', .03);
    }
    if (b === 3) {
      // una email normale passa il controllo e arriva a destinazione
      const x = lerp(-16, 128, ease(t / 2.2));
      env(x, 62, 1, C.bone);
      lock(92, 90, C.mus);
      R(76, 86, 40, 2, C.floor);
      TC('QUARANTENA', 96, 98, C.bone);
      if (t > 2.2) { R(146, 32, 36, 14, C.bd); check(158, 35, C.bone, 1); R(147, 33, 34, 1, C.bh); T('1', 172, 36, C.bone); }
      ping('ok', 2.2, t, 880, .1, 'square', .03);
    }
  };

  // Backup offline: copia, attacco che non raggiunge il supporto scollegato, ripristino file per file.
  const BX = [18, 46, 74, 102, 130, 158];
  function tape(t, spin) {
    R(64, 52, 64, 38, C.ink); R(65, 53, 62, 36, '#2a3d4e');
    R(70, 55, 52, 11, C.bone); TC('BACKUP', 96, 58, C.ink);
    R(70, 68, 52, 18, C.ink);
    reel(82, 77, t * spin); reel(110, 77, t * spin);
    R(88, 86, 16, 1, C.mud);
  }
  function cable(plug) {
    R(0, 70, plug, 3, C.mut); R(plug, 68, 5, 7, C.mud); R(plug + 5, 70, 2, 3, C.bone);
    R(60, 68, 4, 7, C.mud); R(61, 70, 2, 3, C.ink);
  }
  S['backup-restore'] = (b, t) => {
    bg(0);
    R(0, 96, W, 12, C.floor); R(0, 96, W, 1, C.felt2);
    let locked = 0, plug = 52, spin = 0;
    if (b === 0) {
      spin = t < 1.7 ? 4 : Math.max(0, 4 - (t - 1.7) * 6);
      plug = t < 1.9 ? 53 : Math.max(38, 53 - steps((t - 1.9) / .5, 5) * 15);
      for (let i = 0; i < 6; i++) file(BX[i], 10, FILES[i % 5], false);
      for (let i = 0; i < 6; i++) {
        const st = .1 + i * .22, p = (t - st) / .7;
        if (p > 0 && p < 1) { const e = steps(p, 10); R(Math.round(lerp(BX[i] + 7, 94, e)), Math.round(lerp(32, 52, e)), 3, 3, C.bh); }
        ping('c' + i, st, t, 600 + i * 40, .03, 'square', .015);
      }
      cable(plug); tape(t, spin);
      if (t > 2.2) TC(G.t("SCOLLEGATO DALLA RETE"), 96, 99, C.bh);
      ping('pull', 1.9, t, 260, .1, 'triangle', .03);
    } else if (b === 1) {
      plug = 38;
      locked = clamp(Math.floor((t - .2) / .3) + 1, 0, 6);
      for (let i = 0; i < 6; i++) { file(BX[i], 10, FILES[i % 5], locked > i); if (locked > i) lock(BX[i] + 4, 15, C.rh); ping('l' + i, .2 + i * .3, t, 240 + i * 50, .06, 'square', .025); }
      const bxp = lerp(2, 32, c01((t - .2) / 2));
      cable(plug); tape(t, 0);
      bug(bxp, 60, t);
      if (t > 2.2) { T('X', 40, 62, C.rh, 3); ping('x', 2.2, t, 140, .12, 'sawtooth', .03); }
      TC(G.t("SCOLLEGATO DALLA RETE"), 96, 99, C.bh);
    } else if (b === 2) {
      plug = 53;
      const pl = steps(t / .4, 4);
      plug = lerp(38, 53, pl);
      for (let i = 0; i < 6; i++) {
        const st = .5 + i * .38, p = (t - st) / .45, done = t >= st + .45;
        file(BX[i], 10, FILES[i % 5], !done);
        if (!done) lock(BX[i] + 4, 15, C.rh);
        if (p > 0 && p < 1) { const e = steps(p, 8); R(Math.round(lerp(94, BX[i] + 7, e)), Math.round(lerp(52, 32, e)), 3, 3, C.bh); }
        if (done && t < st + .75) { g.globalAlpha = .6; R(BX[i] - 2, 8, 20, 24, C.bh); g.globalAlpha = 1; file(BX[i], 10, FILES[i % 5], false); }
        ping('r' + i, st + .45, t, 520 + i * 60, .07, 'square', .03);
      }
      cable(plug); tape(t, -10);
      const prog = c01((t - .5) / 2.7);
      R(40, 100, 112, 5, C.ink); R(41, 101, 110, 3, C.felt2); R(41, 101, 110 * prog, 3, C.bh);
    } else {
      plug = 53;
      for (let i = 0; i < 6; i++) file(BX[i], 10, FILES[i % 5], false);
      cable(plug); tape(t, 0);
      R(70, 55, 52, 11, C.bh); TC('BACKUP', 96, 58, C.ink);
      check(116, 44, C.bone, 2);
      TC(G.t("NIENTE RISCATTO"), 96, 97, C.mus, 2);
      for (let i = 0; i < 6; i++) { const a = (t * 2 + i) % 2; if (a < .5) P(BX[i] + 3 + (i * 5) % 9, 10 + Math.round(a * 20), C.bh); }
      ping('ok', .1, t, 880, .12, 'square', .03);
    }
  };

  /* ---------- interfaccia verso cutscene.js ---------- */
  function draw(ctx, pix, beat, t, isLive) {
    g = ctx; live = !!isLive; key = pix.scene + '|' + beat + '|';
    const fn = S[pix.scene];
    if (fn) fn(beat, t);
    g = null;
  }
  function reset() { fired = {}; }
  // kit: i mattoncini per disegnare, usati anche dalle scene in js/pix/*.js (che si registrano in G.pix.scenes).
  const kit = { W, H, C, clamp, c01, ease, lerp, steps, R, P, ping, T, TC, tw, spr, line, disc, bg, env, mon, file, lock,
    cursor, bug, check, reel, laptop, inbox, folder, SKULL, CURSOR, LOCK };
  G.pix = { draw, reset, scenes: S, kit };
})(window.SLC);
