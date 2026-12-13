/* Scudo, trailer di 30 secondi (16:9, 1920x1080, 60 fotogrammi al secondo).
   Si inietta nella pagina del gioco già avviata (tools/trailer/render.py): riusa le scene in pixel (G.scenes), i ritratti
   (G.story.portrait, G.eclFace.draw), le simulazioni (G.pix.draw) e le carte vere (G.ui.blueEl / redEl / paintRed).
   TRAILER.render(t) disegna il fotogramma del secondo t: è una funzione pura del tempo, così ogni fotogramma si può
   rifare identico. TRAILER.music() rende la colonna sonora (chiptune, 120 BPM: una battuta ogni mezzo secondo) in un WAV.
   Scaletta: 0 Calvera dorme · 3 ransomware · 5 scheda di Eclissi · 8 SCUDO vs ECLISSI · 10 il tavolo (7 FASI, 1 MANO, 0 BRECCE)
   · 17 ultima fase al rallentatore, 19.5 CATENA SPEZZATA · 22 le modalità · 26 logo · 29 la gag finale. */
(function (G) {
  'use strict';
  const U = G.ui, DUR = 30;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  const eOut = p => 1 - Math.pow(1 - clamp(p), 3);
  const eIn = p => Math.pow(clamp(p), 3);
  const eIO = p => { p = clamp(p); return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; };
  const back = (p, k = 2.2) => { p = clamp(p); const c3 = k + 1; return 1 + c3 * Math.pow(p - 1, 3) + k * Math.pow(p - 1, 2); };
  const rnd = seed => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
  const hash = (a, b) => rnd((a * 7919 + (b || 0) * 104729 + 13) >>> 0)();
  const step = (t, fps) => Math.floor(t * fps);   // il disturbo cambia a scatti, non a ogni fotogramma

  /* ---------- costruzione ---------- */
  const mk = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  const cv = (w, h, cls, parent) => { const c = mk('canvas', 'xpx ' + (cls || ''), parent); c.width = w; c.height = h; return c; };
  const css = (e, o) => { for (const k in o) e.style[k] = o[k]; };
  // trasformazione centrata: x, y spostamento dal punto d'ancoraggio, s scala, r gradi, o opacità
  const put = (e, x, y, s = 1, r = 0, o = 1, sx = 1, sy = 1) => {
    e.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${r}deg) scale(${s * sx}, ${s * sy})`;
    e.style.opacity = o;
  };

  const root = mk('div', 'tr', document.body);
  const shake = mk('div', 'xfull', root);
  const fx = cv(1920, 1080, 'xfull', root); fx.classList.remove('xpx');
  const fc = fx.getContext('2d');
  mk('div', 'scan', root);

  // la scena di sfondo: 192x108 ingrandita a pixel netti
  const sceneBox = mk('div', 'xfull', shake);
  const scv = cv(192, 108, 'xfull', sceneBox), sc = scv.getContext('2d');
  function scene(name, t, a, glitch) {
    sc.clearRect(0, 0, 192, 108);
    G.scenes[name](sc, t, a || {});
    if (glitch) slices(sc, 192, 108, t, glitch);
  }
  function slices(c, w, h, t, amt) {   // righe spostate di lato, come un segnale disturbato
    const r = rnd(step(t, 20) * 977 + 5), n = Math.round(amt * 10);
    for (let k = 0; k < n; k++) {
      const y = r() * h | 0, hh = 1 + (r() * 4 | 0), dx = (r() < .5 ? -1 : 1) * (2 + (r() * 10 * amt | 0));
      c.drawImage(c.canvas, 0, y, w, hh, dx, y, w, hh);
    }
  }
  function cam(e, s, x, y) { e.style.transformOrigin = '50% 50%'; e.style.transform = `translate(${x || 0}px, ${y || 0}px) scale(${s})`; }

  const groups = [];
  const grp = () => { const g = mk('div', 'xfull grp', shake); groups.push(g); return g; };
  const T = (g, text, cls) => mk('div', 'tt ' + (cls || ''), g, text);

  /* 1. Calvera dorme */
  const g1 = grp();
  const t1 = T(g1, 'CALVERA DORME.', 'white'); t1.style.fontSize = '72px';

  /* 2. il ransomware (markup e classi del gioco, css/eclissi.css) */
  const g2 = grp();
  const noise = cv(120, 68, 'xfull', g2), nc = noise.getContext('2d');
  const FILES = ['scudo/difese/firewall.cfg', 'calvera/reti/mappa.map', 'calvera/elezioni/seggi.db', 'scudo/carte/mazzo.deck', 'scudo/soc/turni_notte.xlsx'];
  const win = mk('div', 'erxwin ab', g2, `<div class="erxbar"><i></i><i></i><i></i><span>ECLISSI-LOCKER · v7.0</span></div>
    <div class="erxbody"><canvas class="erxlock xpx" width="24" height="24"></canvas>
      <div class="erxmain"><h2 class="erxh">IL TUO SCUDO È STATO CIFRATO</h2>
        <p class="erxsub">Tutte le difese di Calvera sono passate sotto il nostro controllo.</p>
        <ol class="erxfiles">${FILES.map(f => `<li><span>${f}</span><b>cifrato</b></li>`).join('')}</ol>
        <div class="erxprog"><i></i></div>
        <p class="erxtime">Tempo rimasto <b>06:59:59</b></p></div></div>`);
  css(win, { left: '960px', top: '540px' });
  (function lock(c) {   // il lucchetto di js/game/eclissi.js
    const x = c.getContext('2d'), P = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w || 1, h || 1); };
    P('#93aab8', 7, 4, 10, 2); P('#93aab8', 6, 5, 2, 7); P('#93aab8', 16, 5, 2, 7);
    P('#ee4f3a', 3, 10, 18, 13); P('#a82c1c', 3, 20, 18, 3); P('#ffb000', 4, 11, 16, 1);
    P('#ffb000', 10, 13, 4, 7); P('#02060b', 11, 14, 3, 5); P('#ffb000', 11, 14, 1, 1);
  })(win.querySelector('.erxlock'));
  const rows = [...win.querySelectorAll('.erxfiles li')], prog = win.querySelector('.erxprog i'), clock = win.querySelector('.erxtime b');

  /* 3. scheda del cattivo */
  const g3 = grp();
  const st3a = mk('div', 'stripe', g3), st3b = mk('div', 'stripe', g3);
  css(st3a, { background: '#3b140f' }); css(st3b, { background: '#a82c1c', clipPath: 'polygon(38% 0, 100% 0, 100% 100%, 22% 100%)' });
  const boss = cv(48, 48, 'ab pframe', g3); css(boss, { left: '560px', top: '560px', width: '720px', height: '720px' });
  const n3 = T(g3, 'OPERAZIONE', 'xred'), n3b = T(g3, 'ECLISSI', 'xred');
  const s3 = mk('div', 'sub', g3, 'Vuole Calvera. Tutta.');

  /* 4. SCUDO vs ECLISSI */
  const g4 = grp();
  const L4 = mk('div', 'xfull', g4), R4 = mk('div', 'xfull', g4);
  css(L4, { background: '#173f7a', clipPath: 'polygon(0 0, 56% 0, 44% 100%, 0 100%)' });
  css(R4, { background: '#3b140f', clipPath: 'polygon(56% 0, 100% 0, 100% 100%, 44% 100%)' });
  const hero = cv(32, 32, 'ab pframe xb', g4); css(hero, { left: '470px', top: '500px', width: '576px', height: '576px' });
  const vill = cv(48, 48, 'ab pframe xr', g4); css(vill, { left: '1450px', top: '500px', width: '640px', height: '640px' });
  const hName = mk('div', 'xtag', g4), vName = mk('div', 'xtag', g4, 'ECLISSI');
  css(hName, { color: '#6fa8ff' }); css(vName, { color: '#ee4f3a' });
  const vs = T(g4, 'VS'); vs.style.fontSize = '230px';

  /* 5-6. il tavolo */
  const g5 = grp();
  const board = mk('div', 'xboard', g5);
  const COLX = i => 72 + i * 256;
  const cols = [], atk = [], defSlots = [], stamps = [];
  const PICK_T = [0, 0, 0, 0, 0, 0, 0].map((_, p) => (p === 6 ? G.T.ransom : G.TECH[p][0]));
  const PICK_D = ['ti', 'edr', 'form', 'patch', 'allow', 'proxy', 'backup'].map(k => G.D[k] || G.DEFS[0]);
  for (let p = 0; p < 7; p++) {
    const c = mk('div', 'trcol', board); css(c, { left: COLX(p) + 'px' });
    mk('div', 'trph', c, `<b>${p + 1}</b><span>${G.PHASES[p]}</span>`);
    const a = mk('div', 'trslot xatk', c); const red = U.redEl(p); a.appendChild(red);
    const d = mk('div', 'trslot xdef', c);
    const s = mk('div', 'xstamp', c, 'BLOCCATA');
    cols.push(c); atk.push({ wrap: a, el: red, painted: false }); defSlots.push(d); stamps.push(s);
  }
  const hand = mk('div', 'xhand xfull', g5);
  const flying = PICK_D.map((d, p) => { const e = U.blueEl(p === 3 ? { d, ed: 'holo', bonus: 0 } : { d, bonus: 0 }); hand.appendChild(e); return e; });
  const tt5 = T(g5, ''), combo = T(g5, '', 'xblue'); combo.style.fontSize = '80px';
  const dim = mk('div', 'xfull', g5); dim.style.background = '#02060b';
  const score = mk('div', 'xscore', g5, `<div class="xbox"><span class="xlab">COPERTURA</span><span class="num c">0</span></div><span class="op">×</span>
    <div class="xbox"><span class="xlab">MOLT</span><span class="num m">1</span></div><span class="op">=</span>
    <div class="xbox"><span class="xlab">DIFESA</span><span class="num tot">0</span></div>`);
  const sim = mk('div', 'sim', g5, '<div class="bar"><i></i><i></i><i></i><span>Filtro della posta</span></div>');
  const simCv = cv(192, 108, '', sim); css(simCv, { width: '1268px', height: '713px' });
  const tt6 = T(g5, 'ULTIMA FASE', 'xred'), tt6b = T(g5, 'CATENA SPEZZATA!'); tt6b.style.fontSize = '170px';

  /* 7. le modalità */
  const g7 = grp();
  const MODES = [['CAMPAGNA', '6 città · 2 atti', 'map'], ['SFIDA A DUE', 'stesso schermo', 'duo'], ['ONLINE', 'con un codice', 'net'], ['???', '', 'ecl']];
  const modes = MODES.map(([b, s, k]) => {
    const e = mk('div', 'mode', g7, `<canvas class="xpx" width="192" height="108"></canvas><b>${b}</b><small>${s || '&nbsp;'}</small>`);
    return { e, k, c: e.querySelector('canvas').getContext('2d'), b: e.querySelector('b'), s: e.querySelector('small') };
  });
  const t7 = mk('div', 'sub', g7, '…oppure passa dall\'altra parte.');
  const pA = mk('canvas'), pB = mk('canvas'), pE = mk('canvas'); pA.width = pA.height = pB.width = pB.height = 32; pE.width = pE.height = 48;

  /* 8-9. logo e gag */
  const g8 = grp();
  const logo = T(g8, 'Scudo', 'xlogo');
  const tag8 = mk('div', 'sub', g8, ''), cta = mk('div', 'cta', g8, 'GIOCA GRATIS NEL BROWSER'), url = mk('div', 'url', g8, 'pinopostino.github.io/Scudo');
  const gag = cv(48, 48, 'ab pframe xr', g8); css(gag, { left: '1640px', top: '820px', width: '336px', height: '336px' });
  const bub = mk('div', 'bubble', g8, 'NODO 7 OFFLINE');

  /* ---------- effetti sul canvas grande ---------- */
  function flash(a, col) { if (a <= 0) return; fc.globalAlpha = clamp(a); fc.fillStyle = col || '#e4ebec'; fc.fillRect(0, 0, 1920, 1080); fc.globalAlpha = 1; }
  function vignette(a, col) {
    if (a <= 0) return;
    const g = fc.createRadialGradient(960, 540, 300, 960, 540, 1100);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col || 'rgba(168,44,28,1)');
    fc.globalAlpha = clamp(a); fc.fillStyle = g; fc.fillRect(0, 0, 1920, 1080); fc.globalAlpha = 1;
  }
  function speed(t, a, cx = 960, cy = 540, col) {   // linee di velocità a raggiera, alla Clash
    if (a <= 0) return;
    const r = rnd(step(t, 24) * 131 + 7); fc.globalAlpha = clamp(a); fc.fillStyle = col || '#e4ebec';
    for (let i = 0; i < 46; i++) {
      const ang = r() * Math.PI * 2, r0 = 420 + r() * 300, len = 200 + r() * 500, w = 4 + r() * 10;
      fc.save(); fc.translate(cx, cy); fc.rotate(ang); fc.fillRect(r0, -w / 2, len, w); fc.restore();
    }
    fc.globalAlpha = 1;
  }
  // scintille: ogni esplosione è una funzione pura del tempo (posizione = partenza + velocità * dt + gravità)
  const BURSTS = [];
  const burst = (t0, x, y, n, cols, sp, life, grav, size, seed) => BURSTS.push({ t0, x, y, n, cols, sp, life, grav, size, seed });
  function bursts(t) {
    BURSTS.forEach(b => {
      const dt = t - b.t0; if (dt < 0 || dt > b.life) return;
      const r = rnd(b.seed);
      for (let i = 0; i < b.n; i++) {
        const ang = r() * Math.PI * 2, v = b.sp * (.35 + r() * .9), sz = b.size * (.5 + r()), col = b.cols[i % b.cols.length], lf = b.life * (.5 + r() * .5);
        if (dt > lf) continue;
        const x = b.x + Math.cos(ang) * v * dt, y = b.y + Math.sin(ang) * v * dt + .5 * b.grav * dt * dt;
        fc.globalAlpha = clamp(1 - dt / lf); fc.fillStyle = col; fc.fillRect(Math.round(x / 6) * 6, Math.round(y / 6) * 6, sz, sz);
      }
    });
    fc.globalAlpha = 1;
  }
  function ring(t, t0, x, y, r1, col, w) {
    const p = (t - t0) / .45; if (p < 0 || p > 1) return;
    fc.globalAlpha = 1 - p; fc.strokeStyle = col; fc.lineWidth = (w || 24) * (1 - p) + 2;
    fc.beginPath(); fc.arc(x, y, r1 * eOut(p), 0, Math.PI * 2); fc.stroke(); fc.globalAlpha = 1;
  }
  function bolt(t, x0, y0, x1, y1, col) {   // fulmine sulla linea di divisione
    const r = rnd(step(t, 30) * 53 + 3); fc.strokeStyle = col; fc.lineCap = 'square';
    [[22, '#02060b'], [10, col]].forEach(([w, c]) => {
      fc.lineWidth = w; fc.strokeStyle = c; fc.beginPath(); fc.moveTo(x0, y0);
      const rr = rnd(step(t, 30) * 53 + 3);
      for (let i = 1; i < 12; i++) { const p = i / 12; fc.lineTo(lerp(x0, x1, p) + (rr() - .5) * 60, lerp(y0, y1, p)); }
      fc.lineTo(x1, y1); fc.stroke();
    });
    void r;
  }
  // tremolio dello schermo: somma di colpi che si smorzano
  const SHAKES = [];
  const hit = (t0, amp, dur) => SHAKES.push({ t0, amp, dur: dur || .35 });
  function shakeAt(t) {
    let x = 0, y = 0;
    SHAKES.forEach(s => {
      const p = (t - s.t0) / s.dur; if (p < 0 || p > 1) return;
      const a = s.amp * Math.pow(1 - p, 2), k = step(t, 40);
      x += (hash(k, s.t0 * 100) - .5) * 2 * a; y += (hash(k + 999, s.t0 * 100) - .5) * 2 * a;
    });
    return [x, y];
  }

  /* ---------- la scaletta degli impatti (immagine e suono usano gli stessi tempi) ---------- */
  const BLOCKS = [[0, 11.0], [1, 11.5], [2, 12.0], [3, 15.5], [4, 16.0], [5, 16.5]];   // fase, istante in cui la difesa tocca la colonna
  hit(3.0, 40, .5); hit(5.0, 30); hit(5.45, 22); hit(8.0, 26); hit(8.5, 16); hit(9.0, 16);
  BLOCKS.forEach(([p, at]) => { hit(at, 18, .3); burst(at, COLX(p) + 120 + 0, 700, 40, ['#6fa8ff', '#e4ebec', '#ffb000'], 900, .7, 1600, 14, p * 31 + 1); });
  hit(14.25, 20); hit(19.5, 60, .7); hit(22.0, 14); hit(22.5, 14); hit(23.0, 14); hit(23.5, 14); hit(24.5, 30, .4); hit(26.25, 50, .6);
  burst(19.5, 960, 560, 220, ['#ffb000', '#6fa8ff', '#e4ebec', '#ee4f3a'], 1700, 1.4, 900, 18, 4242);
  burst(19.55, 960, 560, 120, ['#ffd966', '#e4ebec'], 2400, .9, 400, 10, 777);
  burst(26.25, 960, 640, 120, ['#93aab8', '#e4ebec', '#ffb000'], 1200, 1.0, 1400, 14, 99);
  burst(14.25, 960, 560, 90, ['#ffb000', '#ffd966', '#e4ebec'], 1300, 1.0, 1200, 14, 123);

  /* ---------- un fotogramma ---------- */
  let shown = -1;
  function on(i) { if (shown === i) return; groups.forEach((g, k) => g.classList.toggle('xon', k === i)); shown = i; }

  function render(t) {
    fc.clearRect(0, 0, 1920, 1080);
    sceneBox.style.display = 'block'; scv.style.opacity = 1; scv.style.filter = 'none';
    const [sx, sy] = shakeAt(t);
    shake.style.transform = `translate(${sx}px, ${sy}px)`;

    if (t < 3) shot1(t);
    else if (t < 5) shot2(t - 3);
    else if (t < 8) shot3(t - 5);
    else if (t < 10) shot4(t - 8);
    else if (t < 22) shot5(t - 10, t);
    else if (t < 26) shot7(t - 22, t);
    else shot8(t - 26, t);
    bursts(t);
    return t;
  }

  function shot1(lt) {
    on(0);
    const p = lt / 3;
    scene('rocca', lt, { k: lerp(0, 1, eIO(clamp((lt - .6) / 2.2))) }, lt > 2.3 ? (lt - 2.3) * 2.2 : 0);
    cam(scv, lerp(1, 1.16, eIO(p)), 0, lerp(0, 40, eIO(p)));
    const n = clamp(Math.floor((lt - .5) / .07), 0, 14);
    t1.textContent = 'CALVERA DORME.'.slice(0, n) + (n < 14 && step(lt, 4) % 2 ? '_' : '');
    put(t1, 0, -380, 1, 0, lt > 2.75 ? 0 : 1);
    flash(lt > 2.9 ? (lt - 2.9) * 6 : 0);
  }

  function shot2(lt) {
    on(1);
    sceneBox.style.display = 'none';
    // disturbo: pixel a caso, più fitti all'inizio
    const r = rnd(step(lt, 30) + 11), dens = lt < .35 ? .9 : .25;
    nc.fillStyle = '#02060b'; nc.fillRect(0, 0, 120, 68);
    for (let i = 0; i < 120 * 68 * dens * .5; i++) { const v = r(); nc.fillStyle = v < .5 ? '#0c2133' : v < .8 ? '#3b140f' : v < .95 ? '#93aab8' : '#ee4f3a'; nc.fillRect(r() * 120 | 0, r() * 68 | 0, 1, 1); }
    flash(lt < .08 ? 1 : 0);
    const pin = clamp((lt - .15) / .3), out = clamp((lt - 1.72) / .25);
    const gx = lt > 1.5 && step(lt, 12) % 3 === 0 ? (hash(step(lt, 12)) - .5) * 60 : 0;
    put(win, gx, 0, (pin < 1 ? back(pin, 2.6) * 1 : 1) * (1 - out * .6), lerp(-3, 0, pin) + out * 8, pin > 0 ? 1 - out : 0, 1 + out * .3, 1 - out * .5);
    rows.forEach((li, i) => { const a = clamp((lt - .4 - i * .12) / .1); li.style.opacity = a; li.style.transform = `translateX(${(1 - a) * -30}px)`; });
    prog.style.transform = `scaleX(${eOut(clamp((lt - .45) / 1.1))})`;
    const sLeft = 6 * 3600 + 59 * 60 + 59 - Math.floor(lt * 37);
    clock.textContent = `0${Math.floor(sLeft / 3600)}:${String(Math.floor(sLeft / 60) % 60).padStart(2, '0')}:${String(sLeft % 60).padStart(2, '0')}`;
    vignette(.55 + .25 * Math.sin(lt * 18));
    flash(lt > 1.92 ? (lt - 1.92) * 10 : 0, '#ee4f3a');
  }

  function shot3(lt) {
    on(2);
    sceneBox.style.display = 'none';
    // fondo a strisce diagonali che scorrono, scheda che entra da sinistra con rimbalzo
    st3a.style.transform = `translateX(${(lt * 160) % 200 - 200}px)`;
    st3b.style.transform = `translateX(${lerp(900, 0, eOut(lt / .3))}px)`;
    const inP = clamp(lt / .32);
    const talking = lt > 1.0 && lt < 2.2;
    const mouth = talking ? [0, 2, 1, 3, 2, 0, 's'][step(lt, 9) % 7] : lt > 2.2 ? 's' : 0;
    G.eclFace.draw(boss, { mouth, eye: step(lt, 3) % 9 === 4 ? 0 : 1, t: lt });
    put(boss, lerp(-900, 0, back(inP, 1.6)), 0, lerp(.8, 1, inP) * (1 + .03 * Math.sin(lt * 6)), 0, 1);
    const d1 = clamp((lt - .38) / .22), d2 = clamp((lt - .55) / .22);
    put(n3, 330, lerp(-900, -150, back(d1, 1.8)), 1, -4, d1 > 0 ? 1 : 0);
    put(n3b, 360, lerp(-900, 20, back(d2, 1.8)), 1.35, -4, d2 > 0 ? 1 : 0);
    const s = clamp((lt - 1.0) / .2);
    put(s3, 360, 200, lerp(.6, 1, back(s)), -4, s);
    speed(lt, lt < .45 ? .35 : 0, 560, 560, '#ee4f3a');
    flash(lt < .06 ? .9 : lt > .3 && lt < .36 ? .6 : 0);
    // uscita: tendina diagonale nera
    if (lt > 2.75) { const p = eIn((lt - 2.75) / .25); fc.fillStyle = '#02060b'; fc.beginPath(); fc.moveTo(-400 + p * 2800, 0); fc.lineTo(-400 + p * 2800 - 500, 1080); fc.lineTo(-2400, 1080); fc.lineTo(-2400, 0); fc.fill(); }
  }

  const HEROES = [['alba', 'ALBA'], ['nico', 'NICO'], ['lince', 'LINCE']];
  function shot4(lt) {
    on(3);
    sceneBox.style.display = 'none';
    const i = Math.min(2, Math.floor(lt / .5)), h = HEROES[i];
    G.story.portrait(hero, h[0], lt > 1.5 ? 's' : 'n', null);
    G.eclFace.draw(vill, { mouth: step(lt, 6) % 4 === 0 ? 2 : 's', eye: 1, t: lt });
    const li = clamp(((lt % .5)) / .18), pi = lt < 1.5 ? li : 1;
    put(hero, lerp(-500, 0, back(pi, 1.8)), 0, 1, 0, 1);
    put(vill, lerp(500, 0, back(clamp(lt / .25), 1.8)), 0, 1, 0, 1);
    hName.textContent = lt < 1.5 ? h[1] : 'SQUADRA SCUDO';
    css(hName, { left: '470px', top: '880px' }); put(hName, 0, 0, lerp(1.4, 1, eOut(li)), -3, 1);
    css(vName, { left: '1450px', top: '880px' }); put(vName, 0, 0, 1, 3, clamp(lt / .2));
    const v = clamp((lt - .25) / .2);
    put(vs, 0, -10, lerp(3, 1, back(v, 2.5)) * (1 + .04 * Math.sin(lt * 20)), -6, v);
    bolt(lt, 1075, 0, 845, 1080, '#ffb000');
    flash(lt % .5 < .05 && lt < 1.6 ? .7 : 0);
    if (lt > 1.6) flash(eIn((lt - 1.6) / .4) * .9, '#02060b');
  }

  /* il tavolo: carta d'attacco girata, difesa che vola dalla mano alla colonna, timbro */
  function flipAtk(p, at, dur, lt) {
    const A = atk[p], k = (lt - at) / (dur || .2);
    let sxv = 1;
    if (k >= .5 && !A.painted) { U.paintRed(A.el, PICK_T[p]); A.el.classList.remove('down'); A.painted = true; }
    if (k < .5 && A.painted) { A.el.classList.add('down'); A.painted = false; }
    if (k > 0 && k < 1) sxv = Math.abs(Math.cos(k * Math.PI));
    A.wrap.style.transform = `scaleX(${Math.max(.02, sxv)}) scale(${k > 0 && k < 1.4 ? 1 + .08 * Math.sin(clamp(k / 1.4) * Math.PI) : 1})`;
  }
  function flyDef(p, land, lt, slow) {
    const e = flying[p], c = defSlots[p], dur = slow ? 1.5 : .32;
    const p0 = clamp((lt - (land - dur)) / dur);
    const tx = COLX(p) + 22, ty = 130 + 444;
    const x0 = slow ? tx : 845, y0 = slow ? 1000 : 1180;
    if (p0 <= 0) { e.style.opacity = 0; stamps[p].style.opacity = 0; cols[p].className = 'trcol'; c.style.borderColor = ''; return; }
    const ee = slow ? eIO(p0) : eIn(p0);
    const x = lerp(x0, tx, ee), y = lerp(y0, ty, ee) - Math.sin(p0 * Math.PI) * (slow ? 120 : 180);
    const settle = clamp((lt - land) / .25), squash = settle > 0 && settle < 1 ? 1 + .12 * Math.sin(settle * Math.PI) : 1;
    e.style.opacity = 1;
    e.style.transformOrigin = '50% 100%';
    e.style.transform = `translate(${x}px, ${y}px) rotate(${lerp(slow ? -8 : -24, 0, ee)}deg) scale(${lerp(slow ? 1.2 : 1.35, 186 / 230, ee) * squash}, ${lerp(slow ? 1.2 : 1.35, 186 / 230, ee) / squash})`;
    c.style.borderColor = settle > 0 ? 'transparent' : '';
    const sp = clamp((lt - land) / .18);
    const stp = stamps[p];
    stp.style.opacity = sp > 0 ? 1 : 0;
    stp.style.transform = `translate(-50%, 0) scale(${lerp(2.4, 1, back(sp))}) rotate(-6deg)`;
    cols[p].className = 'trcol' + (sp > 0 ? ' done' : '');
  }
  function shot5(lt, t) {
    on(4);
    // scena di sfondo: la città, scura, dietro al tavolo
    scene('calvera', t, { still: false });
    cam(scv, 1.05, 0, 0); scv.style.opacity = .35;
    // telecamera del tavolo: entra da vicino, poi (dal 17) va sulla colonna 7, poi torna indietro all'impatto
    let bs = 1, bx = 0, by = 0;
    if (lt < .5) { const p = eOut(lt / .5); bs = lerp(1.4, 1, p); bx = lerp(-380, 0, p); by = lerp(-200, 0, p); }
    const C7 = { s: 1.3, x: 960 - (COLX(6) + 120) * 1.3, y: 540 - 560 * 1.3 };
    if (lt >= 6.6 && lt < 9.5) { const p = eIO((lt - 6.6) / .5); bs = lerp(1, C7.s, p); bx = lerp(0, C7.x, p); by = lerp(0, C7.y, p); }
    if (lt >= 9.5) { const p = eIO((lt - 9.9) / 1.4); bs = lerp(C7.s * 1.15, 1, p); bx = lerp(C7.x * 1.15 - 960 * .15 + 0, 0, p); by = lerp(C7.y * 1.15 - 540 * .15, 0, p); }
    board.style.transform = `translate(${bx}px, ${by}px) scale(${bs})`;
    hand.style.transform = board.style.transform;

    // le sei difese del montaggio, poi la settima al rallentatore
    BLOCKS.forEach(([p, at]) => { flipAtk(p, at - 10 - .45, .2, lt); flyDef(p, at - 10, lt, false); });
    flipAtk(6, 7.3, .7, lt); flyDef(6, 9.5, lt, true);
    cols[6].classList.toggle('xhot', lt > 6.6 && lt < 9.5);

    // scritte: 7 FASI · 1 MANO · 0 BRECCE
    const W5 = [[0, '7 FASI.', ''], [2, '1 MANO.', ''], [5.5, '0 BRECCE.', 'xblue']];
    let shownT = null;
    W5.forEach(([at, txt, cls]) => { if (lt >= at && lt < at + .95) shownT = [at, txt, cls]; });
    if (shownT) {
      const p = (lt - shownT[0]) / .95;
      tt5.textContent = shownT[1]; tt5.className = 'tt ' + shownT[2];
      put(tt5, 0, -400, lerp(2.6, 1, back(clamp(p / .22), 2.4)) * (1 + p * .06), -3, p > .85 ? (1 - p) / .15 : 1);
    } else tt5.style.opacity = 0;
    // contatore dei blocchi
    const nb = BLOCKS.filter(([, at]) => t >= at).length;
    if (nb >= 2 && lt < 6.6) {
      const last = BLOCKS[nb - 1][1], p = clamp((t - last) / .2);
      combo.textContent = 'BLOCCO ×' + nb; put(combo, 640, -420, lerp(1.6, 1, back(p)), 4, 1);
    } else combo.style.opacity = 0;

    // pannello del punteggio (13-14.6)
    const sp = clamp((lt - 3) / .2), so = clamp((lt - 4.45) / .15);
    if (lt > 3 && lt < 4.6) {
      put(score, 0, 0, lerp(.4, 1, back(sp)) * (1 - so * .3), 0, 1 - so);
      const roll = clamp((lt - 3.05) / .5);
      score.querySelector('.c').textContent = Math.round(eOut(roll) * 165);
      const m = lt >= 4.0 ? 4 : lt >= 3.75 ? 3 : lt >= 3.5 ? 2 : 1;
      const me = score.querySelector('.m'), mp = lt >= 3.5 ? clamp((lt - [3.5, 3.75, 4.0][m - 2]) / .15) : 1;
      me.textContent = m; me.style.display = 'inline-block'; me.style.transform = `scale(${lerp(1.8, 1, back(mp))})`;
      const tp = clamp((lt - 4.25) / .15), tot = score.querySelector('.tot');
      tot.textContent = lt >= 4.25 ? 660 : '?'; tot.style.display = 'inline-block'; tot.style.transform = `scale(${lerp(2, 1, back(tp))})`; tot.style.color = lt >= 4.25 ? '#ffb000' : '';
    } else score.style.opacity = 0;

    // simulazione (14.6-15.3): il filtro della posta, in pixel
    if (lt > 4.6 && lt < 5.35) {
      const p = clamp((lt - 4.6) / .15), o = clamp((lt - 5.2) / .15);
      G.pix.draw(simCv.getContext('2d'), { scene: 'mail-filter' }, 0, (lt - 4.6) * 2.4 + .4, false);
      put(sim, 0, 0, lerp(.5, 1, back(p)) * (1 - o * .2), lerp(-4, 0, p), 1 - o);
    } else sim.style.opacity = 0;
    dim.style.opacity = lt > 3 && lt < 5.35 ? .6 * Math.min(clamp((lt - 3) / .15), clamp((5.35 - lt) / .15)) : 0;

    // rallentatore: cuore che batte, rosso ai bordi
    if (lt > 7 && lt < 9.5) {
      const beats = [7.0, 7.75, 8.4, 8.95, 9.25];
      let a = .35; beats.forEach(b => { const d = lt - b; if (d >= 0 && d < .3) a += .35 * (1 - d / .3); });
      vignette(a);
      const p = clamp((lt - 7.4) / .2);
      put(tt6, 0, -420, lerp(1.8, 1, back(p)), 0, p * (lt > 8.9 ? clamp((9.2 - lt) / .3) : 1));
    } else tt6.style.opacity = 0;
    // impatto
    if (lt >= 9.5) {
      flash(lt < 9.56 ? 1 : (9.75 - lt) * 4);
      ring(t, 19.5, 960, 560, 1100, '#ffb000', 40); ring(t, 19.62, 960, 560, 900, '#6fa8ff', 30);
      speed(t, lt < 10.1 ? .5 : 0, 960, 560, '#ffd966');
      const p = clamp((lt - 9.55) / .2);
      put(tt6b, 0, -60, lerp(3.4, 1, back(p, 2.6)) * (1 + .03 * Math.sin(lt * 14)), -5, lt < 11.7 ? 1 : clamp((12 - lt) / .3));
    } else tt6b.style.opacity = 0;
    if (lt > 11.75) { const p = eIn((lt - 11.75) / .25); fc.fillStyle = '#02060b'; fc.fillRect(0, 0, 1920 * p, 1080); }
  }

  function shot7(lt, t) {
    on(5);
    scene('map', t, {}); cam(scv, 1.1 + lt * .02, -lt * 12, 0); scv.style.opacity = .55;
    const AT = [0, .5, 1.0, 1.5], X = [-645, -215, 215, 645];
    modes.forEach((m, i) => {
      const p = clamp((lt - AT[i]) / .22), out = clamp((lt - 3.7 - i * .04) / .25);
      const ecl = i === 3 && lt >= 2.5;
      m.c.clearRect(0, 0, 192, 108);
      if (m.k === 'map') G.scenes.valdoria(m.c, t);
      else if (m.k === 'net') G.scenes.net(m.c, t, { from: 'web', to: 'user' });
      else if (m.k === 'duo') {
        m.c.fillStyle = '#173f7a'; m.c.fillRect(0, 0, 96, 108); m.c.fillStyle = '#3b140f'; m.c.fillRect(96, 0, 96, 108);
        G.story.portrait(pA, 'alba', 'n', null); G.story.portrait(pB, 'nico', 'n', null);
        m.c.drawImage(pA, 16, 22, 64, 64); m.c.drawImage(pB, 112, 22, 64, 64);
      } else {
        m.c.fillStyle = '#02060b'; m.c.fillRect(0, 0, 192, 108);
        if (ecl) { G.eclFace.draw(pE, { mouth: 's', eye: 1, t }); m.c.drawImage(pE, 60, 18, 72, 72); }
        else { m.c.fillStyle = '#5d7482'; m.c.font = '40px Tiny5'; m.c.textAlign = 'center'; m.c.fillText('?', 96, 68); }
        if (lt > 2.4 && lt < 2.85) slices(m.c, 192, 108, t, 2.5);
      }
      m.e.className = 'mode' + (ecl ? ' ecl' : '');
      m.b.textContent = ecl ? 'ECLISSI' : MODES[i][0];
      m.s.innerHTML = ecl ? 'modalità segreta' : MODES[i][1] || '&nbsp;';
      const gx = i === 3 && lt > 2.4 && lt < 2.85 ? (hash(step(t, 20)) - .5) * 50 : 0;
      put(m.e, X[i] + gx, lerp(0, -900, eIn(out)), p > 0 ? back(p, 2.4) * (1 + (ecl && lt < 2.9 ? .08 : 0)) : 0, lerp(i % 2 ? 10 : -10, i % 2 ? 2 : -2, p), p > 0 ? 1 : 0);
    });
    const tp = clamp((lt - 2.7) / .2);
    put(t7, 0, 390, lerp(.7, 1, back(tp)), 0, tp * (1 - clamp((lt - 3.7) / .2)));
    flash(lt > 2.5 && lt < 2.56 ? .8 : 0, '#ee4f3a');
    speed(t, (lt % .5) < .12 && lt < 2 ? .25 : 0);
    if (lt > 3.85) flash(eIn((lt - 3.85) / .15), '#02060b');
  }

  function shot8(lt, t) {
    on(6);
    if (lt < .25) { sceneBox.style.display = 'none'; [logo, tag8, cta, url, gag, bub].forEach(e => { e.style.opacity = 0; }); return; }
    scene('rocca', t, { dawn: true }); cam(scv, lerp(1.12, 1.04, eOut((lt - .25) / 3)), 0, 0); scv.style.filter = 'brightness(.5) saturate(.9)';
    const lp = clamp((lt - .25) / .16);
    put(logo, 0, -170, lerp(4, 1, eIn(lp)) * (1 + .015 * Math.sin(lt * 3)), 0, lp > 0 ? 1 : 0);
    flash(lt < .32 ? .9 : 0);
    ring(t, 26.4, 960, 400, 1200, '#ffb000', 30);
    const full = 'Sei città. Sei attacchi. Una sola mano dietro.', n = clamp(Math.floor((lt - .8) / .025), 0, full.length);
    tag8.textContent = full.slice(0, n); put(tag8, 0, 120, 1, 0, n > 0 ? 1 : 0);
    const cp = clamp((lt - 1.5) / .2);
    put(cta, 0, 0, cp > 0 ? back(cp, 2.4) * (1 + .03 * Math.sin(lt * 7)) : 0, -2, cp > 0 ? 1 : 0);
    put(url, 0, 0, 1, 0, clamp((lt - 1.9) / .3));
    // la gag: il capo di Eclissi spunta, si arrabbia e si spegne come un vecchio televisore
    if (lt > 3) {
      const g = lt - 3, pin = clamp(g / .2), off = clamp((g - .6) / .25);
      G.eclFace.draw(gag, { mouth: g < .6 ? (step(g, 12) % 2 ? 2 : 3) : 0, eye: 1, t: g });
      const sh = g < .6 ? (hash(step(g, 30)) - .5) * 24 : 0;
      put(gag, sh, lerp(400, 0, back(pin, 1.8)), 1, lerp(-12, -4, pin), 1, off < .6 ? 1 : lerp(1, .02, (off - .6) / .4), off < .6 ? lerp(1, .02, off / .6) : .02);
      if (off >= 1) gag.style.opacity = 0;
      css(bub, { left: '1390px', top: '650px' }); const bp = clamp((g - .45) / .12);
      put(bub, 0, 0, bp > 0 ? back(bp) : 0, -4, bp > 0 ? 1 : 0);
    } else { gag.style.opacity = 0; bub.style.opacity = 0; }
  }

  /* ---------- colonna sonora (OfflineAudioContext, 44,1 kHz stereo) ---------- */
  async function music() {
    const SR = 44100, ac = new OfflineAudioContext(2, SR * DUR, SR);
    const master = ac.createGain(); master.gain.value = .9;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    const mus = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; mus.connect(lp); lp.connect(master);
    lp.frequency.setValueAtTime(18000, 16.95); lp.frequency.exponentialRampToValueAtTime(520, 17.25); lp.frequency.setValueAtTime(520, 19.45); lp.frequency.setValueAtTime(18000, 19.5);
    const nb = ac.createBuffer(1, SR, SR), nd = nb.getChannelData(0); const rr = rnd(5); for (let i = 0; i < SR; i++) nd[i] = rr() * 2 - 1;
    const F = n => 440 * Math.pow(2, (n - 69) / 12);   // nota MIDI -> frequenza
    function tone(dest, type, f, t, d, v, o = {}) {
      const os = ac.createOscillator(), g = ac.createGain();
      os.type = type; os.frequency.setValueAtTime(f, t); if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || d));
      const at = o.att || .004;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + at);
      if (o.hold) g.gain.setValueAtTime(v, t + o.hold);
      g.gain.exponentialRampToValueAtTime(.0001, t + d);
      os.connect(g); g.connect(dest); os.start(t); os.stop(t + d + .05);
    }
    function noise(dest, t, d, v, o = {}) {
      const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = nb; s.loop = true;
      let node = s;
      if (o.type) { const f = ac.createBiquadFilter(); f.type = o.type; f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d); if (o.q) f.Q.value = o.q; s.connect(f); node = f; }
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (o.att || .003));
      if (o.rise) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d); g.gain.setValueAtTime(.0001, t + d + .01); }
      else g.gain.exponentialRampToValueAtTime(.0001, t + d);
      node.connect(g); g.connect(dest); s.start(t, (t * 7.3) % .9); s.stop(t + d + .05);
    }
    const kick = (t, v = .9, d = mus) => tone(d, 'sine', 150, t, .28, v, { f2: 42, glide: .12 });
    const snare = (t, v = .35, d = mus) => { noise(d, t, .16, v, { type: 'bandpass', f: 1900, q: .8 }); tone(d, 'triangle', 190, t, .09, v * .6); };
    const hat = (t, v = .1, d = mus) => noise(d, t, .04, v, { type: 'highpass', f: 7500 });
    const crash = (t, v = .28) => noise(master, t, 1.6, v, { type: 'highpass', f: 3500 });
    const boom = t => { tone(master, 'sine', 95, t, 1.4, 1, { f2: 28, glide: 1 }); noise(master, t, .9, .5, { type: 'lowpass', f: 500 }); };
    const whoosh = (t, v = .22) => noise(master, t, .3, v, { type: 'bandpass', f: 600, f2: 3500, q: 1.2 });
    const riser = (t0, t1, v = .3) => noise(master, t0, t1 - t0, v, { type: 'bandpass', f: 300, f2: 7000, q: 2, rise: true });
    const ding = (t, n = 83, v = .14) => { tone(master, 'square', F(n), t, .3, v); tone(master, 'square', F(n + 7), t + .05, .25, v * .7); };
    const blip = (t, f, v = .06, d = .05) => tone(master, 'square', f, t, d, v);
    const glitch = (t, n = 12, seed = 1) => { const r = rnd(seed); for (let i = 0; i < n; i++) { const tt = t + i * .025; blip(tt, 120 + r() * 1800, .07, .03); if (r() < .4) noise(master, tt, .03, .2, { type: 'bandpass', f: 400 + r() * 4000 }); } };
    const pad = (t, notes, d, v = .045) => notes.forEach(n => tone(mus, 'triangle', F(n), t, d, v, { att: .4, hold: d - .5 }));

    // 0-3: notte calma
    pad(0, [57, 60, 64], 1.6); pad(1.5, [53, 57, 60], 1.6);
    for (let b = 0; b < 6; b++) hat(b * .5, .05);
    // 3: glitch e allarme
    glitch(3, 14, 3); boom(3.0); crash(3.0, .2);
    for (let i = 0; i < 8; i++) tone(master, 'square', i % 2 ? 660 : 880, 3.15 + i * .23, .18, .05);
    tone(mus, 'sawtooth', 55, 3.0, 2.0, .07, { att: .1, hold: 1.8 });
    // 5-8: tema di Eclissi
    boom(5.0); crash(5.0); ding(5.45, 64, .1);
    const BASS_E = [33, 33, 45, 33, 36, 33, 40, 38];
    for (let i = 0; i < 12; i++) { const t = 5 + i * .25; tone(mus, 'sawtooth', F(BASS_E[i % 8]), t, .22, .09); }
    for (let b = 0; b < 6; b++) { kick(5 + b * .5, .7); if (b % 2) snare(5 + b * .5, .3); }
    [[64, 6.0], [65, 6.5], [64, 7.0], [62, 7.5]].forEach(([n, t]) => tone(mus, 'square', F(n), t, .45, .05));
    // 8-10: versus e salita
    [8.0, 8.5, 9.0].forEach(t => { kick(t); snare(t, .4); whoosh(t - .1); }); crash(8.0, .22);
    for (let i = 0; i < 8; i++) snare(9.5 + i * .0625, .12 + i * .03);
    riser(9.0, 10.0, .3);
    // 10-17 e 19.5-26: il groove (accordi Lam, Fa, Do, Sol)
    const PROG = [[45, 57], [41, 53], [36, 48], [43, 55]];
    const LEAD = [[69, 0, 72, 76, 0, 74, 72, 0], [69, 0, 72, 77, 0, 76, 72, 0], [67, 0, 72, 76, 0, 79, 76, 0], [74, 0, 71, 67, 0, 69, 71, 0]];
    function groove(t0, t1, bar0, lead, up) {
      for (let t = t0; t < t1 - .001; t += .5) {
        const bi = Math.round((t - t0) / .5);
        kick(t, .8); if (bi % 2) snare(t, .32);
        hat(t + .25, .09); hat(t, .05);
      }
      for (let t = t0, i = 0; t < t1 - .001; t += .25, i++) {
        const bar = (bar0 + Math.floor(i / 8)) % 4, slot = i % 8;
        tone(mus, 'square', F(PROG[bar][0] + (slot % 2 ? 12 : 0)), t, .2, .07);
        if (lead) { const n = LEAD[bar][slot]; if (n) tone(mus, 'square', F(n + (up ? 12 : 0)), t, .22, .055); }
      }
    }
    groove(10, 17, 0, true, false); crash(10.0, .25);
    BLOCKS.forEach(([p, at]) => { kick(at, 1); noise(master, at, .12, .3, { type: 'lowpass', f: 900 }); ding(at + .02, 83 + p * 2); blip(at - .45, 520 + p * 40, .05); whoosh(at - .3, .14); });
    for (let i = 0; i < 12; i++) blip(13.05 + i * .045, 600 + i * 60, .04, .03);
    ding(13.5, 79); ding(13.75, 83); ding(14.0, 86); ding(14.25, 91, .16); crash(14.25, .22);
    whoosh(14.55); for (let i = 0; i < 6; i++) blip(14.7 + i * .08, i % 2 ? 1200 : 900, .04);
    // 17-19.5: rallentatore
    pad(17, [57, 60, 64, 69], 2.5, .06);
    [[17.0, 17.15], [17.75, 17.9], [18.4, 18.53], [18.95, 19.06], [19.25, 19.33]].forEach(([a, b]) => { kick(a, .9, master); kick(b, .6, master); });
    tone(master, 'sawtooth', 70, 17.3, .7, .12, { f2: 45 }); riser(18.3, 19.5, .4);
    // 19.5: impatto
    boom(19.5); crash(19.5, .35); [57, 60, 64, 69].forEach(n => tone(master, 'sawtooth', F(n), 19.5, 1.1, .06));
    groove(19.5, 22, 0, true, true);
    groove(22, 26, 2, true, false);
    [22.0, 22.5, 23.0, 23.5].forEach((t, i) => { whoosh(t - .12, .16); noise(master, t, .2, .18, { type: 'bandpass', f: 1200 + i * 300 }); ding(t, 76 + i * 3, .08); });
    glitch(24.5, 16, 9); riser(25.0, 26.0, .32); for (let i = 0; i < 8; i++) snare(25.5 + i * .0625, .1 + i * .03);
    // 26.25: logo
    boom(26.25); crash(26.25, .35);
    [60, 64, 67, 72].forEach(n => tone(master, 'sawtooth', F(n), 26.25, 2.6, .045, { att: .01, hold: 1.6 }));
    [60, 64, 67, 72].forEach(n => tone(master, 'triangle', F(n - 12), 26.25, 2.8, .06, { att: .01, hold: 1.8 }));
    for (let i = 0; i < 16; i++) tone(master, 'square', F([72, 76, 79, 84][i % 4]), 26.75 + i * .125, .1, .03);
    // 29: gag
    tone(master, 'sawtooth', 420, 29.0, .5, .1, { f2: 70 }); glitch(29.1, 10, 4);
    tone(master, 'sine', 1400, 29.6, .22, .12, { f2: 90 }); noise(master, 29.8, .05, .3, { type: 'highpass', f: 2000 });

    const buf = await ac.startRendering();
    return wav(buf);
  }
  function wav(buf) {   // PCM 16 bit, restituito in base64
    const ch = buf.numberOfChannels, n = buf.length, data = new DataView(new ArrayBuffer(44 + n * ch * 2));
    const W = (o, s) => { for (let i = 0; i < s.length; i++) data.setUint8(o + i, s.charCodeAt(i)); };
    W(0, 'RIFF'); data.setUint32(4, 36 + n * ch * 2, true); W(8, 'WAVE'); W(12, 'fmt '); data.setUint32(16, 16, true);
    data.setUint16(20, 1, true); data.setUint16(22, ch, true); data.setUint32(24, buf.sampleRate, true); data.setUint32(28, buf.sampleRate * ch * 2, true);
    data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true); W(36, 'data'); data.setUint32(40, n * ch * 2, true);
    const chans = [...Array(ch)].map((_, c) => buf.getChannelData(c));
    // normalizzazione: il colpo più forte arriva a -1 dB, così niente viene tagliato
    let pk = 0; chans.forEach(d => { for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(d[i])); });
    const gain = pk > 0 ? .89 / pk : 1;
    let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const s = clamp(chans[c][i] * gain, -1, 1); data.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
    const bytes = new Uint8Array(data.buffer); let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }

  const ready = Promise.all([document.fonts.load('150px Tiny5'), document.fonts.load('700 46px "Atkinson Hyperlegible"')]).then(() => document.fonts.ready);
  window.TRAILER = { render, music, ready, DUR };
})(window.SLC);
