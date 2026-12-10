/* Scudo, Operazione Eclissi: il volto del capo, in pixel 48x48 disegnati via codice, e il suo modo di parlare.
   Un cappuccio scuro davanti alla corona di un'eclissi, metà del viso coperta da un disco nero, un occhio rosso, la bocca che si muove
   sillaba per sillaba mentre il testo compare. Niente voce: un breve impulso digitale grave ogni due lettere.
   G.eclFace.draw(canvas, { mouth, eye, t })   un fotogramma (mouth: 0 chiusa, 1 socchiusa, 2 aperta, 3 «o», 's' sorriso; eye: 0 chiuso)
   G.eclFace.talker(host, opts)                 ritratto + nome + nuvoletta; say(lines) restituisce una Promise che si risolve all'ultimo tocco.
   Con il movimento ridotto il testo compare intero e la bocca resta ferma; con ?autotest le battute si chiudono da sole. */
(function (G) {
  const U = G.ui, A = G.audio;
  const AUTO = /autotest/.test(location.search);
  const N = 48;
  const R = (c, col, x, y, w, h) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w || 1), Math.round(h || 1)); };
  const disc = (c, x, y, r, col) => { for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); R(c, col, x - w, y + dy, 2 * w + 1, 1); } };
  const ring = (c, x, y, r, col, step) => { for (let a = 0; a < 360; a += step) R(c, col, x + Math.cos(a * Math.PI / 180) * r, y + Math.sin(a * Math.PI / 180) * r); };
  const rnd = seed => { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };

  // Mezza larghezza del cappuccio e del viso, riga per riga.
  const HOOD = y => y < 5 ? 0 : y < 12 ? 6 + (y - 5) * 1.3 : y < 31 ? 15 : Math.min(23, 15 + (y - 31) * .7);
  const FACE = [0, 4, 6, 7, 8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 9, 8, 8, 8, 7, 7, 6, 5, 4, 3];   // righe 13-36
  const C = { bg: '#05080e', gold: '#ffb000', gold2: '#c98a1a', hood: '#0e1622', hood2: '#1b2a3c', rim: '#a82c1c', skin: '#b9aa9c', skin2: '#8c7d72', shadow: '#2a2634', shadow2: '#4a4350', mouth: '#1a0806', lip: '#3b140f', lip2: '#8e5d50', teeth: '#e4ebec', eye: '#ee4f3a', black: '#02060b' };

  function draw(cv, o) {
    o = o || {};
    const c = cv.getContext('2d'), mouth = o.mouth == null ? 0 : o.mouth, eye = o.eye == null ? 1 : o.eye, t = o.t || 0;
    R(c, C.bg, 0, 0, N, N);
    // corona dell'eclissi dietro la testa
    ring(c, 24, 19, 21, 'rgba(255,176,0,.35)', 6);
    ring(c, 24, 19, 19.5, C.gold2, 4);
    ring(c, 24, 19, 18.5, C.gold, 3);
    disc(c, 24, 19, 17, C.black);
    // cappuccio, con il bordo illuminato di rosso a destra
    for (let y = 0; y < N; y++) {
      const hw = Math.round(HOOD(y)); if (!hw) continue;
      R(c, C.hood, 24 - hw, y, hw * 2, 1);
      R(c, C.hood2, 24 - hw, y, 1, 1);
      R(c, C.rim, 24 + hw - 1, y, 1, 1);
    }
    // viso: la parte alta resta nell'ombra del cappuccio
    FACE.forEach((hw, i) => {
      const y = 13 + i; if (!hw) return;
      R(c, i < 7 ? C.shadow : i < 9 ? C.shadow2 : C.skin, 24 - hw, y, hw * 2, 1);
      if (i >= 9) R(c, C.skin2, 24 - hw, y, 1, 1);
    });
    R(c, C.skin2, 24, 24, 1, 4); R(c, C.skin2, 23, 28, 3, 1);   // naso
    R(c, C.skin2, 20, 35, 9, 1);                                // ombra del mento
    // il disco nero sull'occhio sinistro, con il suo anello d'oro
    disc(c, 19, 21, 6, C.black);
    ring(c, 19, 21, 6.5, C.gold, 20);
    if (eye) R(c, C.eye, 19, 21, 1, 1);
    // l'occhio destro, rosso, che ogni tanto si chiude
    if (eye) { R(c, C.eye, 28, 21, 4, 1); R(c, C.gold, 29, 21, 1, 1); R(c, 'rgba(238,79,58,.35)', 27, 20, 6, 3); } else R(c, C.shadow, 28, 21, 4, 1);
    R(c, C.shadow, 27, 19, 6, 1);                               // sopracciglio
    // bocca
    const mx = 20, my = 31;
    if (mouth === 's') { R(c, C.lip, mx - 1, my, 1, 1); R(c, C.lip, mx, my + 1, 1, 1); R(c, C.lip, mx + 1, my + 2, 7, 1); R(c, C.lip, mx + 8, my + 1, 1, 1); R(c, C.lip, mx + 9, my, 1, 1); }
    else if (mouth === 1) { R(c, C.lip, mx, my, 9, 1); R(c, C.mouth, mx + 1, my + 1, 7, 2); R(c, C.lip2, mx + 1, my + 3, 7, 1); }
    else if (mouth === 2) { R(c, C.lip, mx, my - 1, 9, 1); R(c, C.mouth, mx, my, 9, 4); R(c, C.teeth, mx + 1, my, 7, 1); R(c, C.lip2, mx + 1, my + 4, 7, 1); }
    else if (mouth === 3) { R(c, C.lip, mx + 2, my - 1, 5, 1); R(c, C.mouth, mx + 2, my, 5, 4); R(c, C.mouth, mx + 1, my + 1, 7, 2); R(c, C.lip2, mx + 3, my + 4, 3, 1); }
    else { R(c, C.lip, mx, my + 1, 9, 1); R(c, C.lip2, mx + 1, my + 2, 7, 1); }
    // spilla dell'eclissi sul colletto
    disc(c, 24, 42, 3, C.gold); disc(c, 24, 42, 2, C.black);
    // disturbo: qualche striscia spostata di lato, più forte quando o.glitch è alto
    const g = Math.floor(t * 7), r = rnd(g * 977 + 13), n = Math.round((o.glitch == null ? .4 : o.glitch) * 4 + (r() < .2 ? 2 : 0));
    for (let k = 0; k < n; k++) { const y = r() * (N - 2) | 0, h = 1 + (r() * 3 | 0), dx = (r() < .5 ? -1 : 1) * (1 + (r() * 3 | 0)); c.drawImage(cv, 0, y, N, h, dx, y, N, h); }
    if (r() < .35) R(c, r() < .5 ? 'rgba(238,79,58,.7)' : 'rgba(140,200,230,.6)', r() * 40 | 0, r() * 46 | 0, 2 + (r() * 6 | 0), 1);
  }

  // Bocca per lettera: vocali aperte, i/u socchiuse, consonanti alternate, pause chiuse.
  const mouthFor = (ch, k) => /[aàeèé]/i.test(ch) ? 2 : /[oò]/i.test(ch) ? 3 : /[iìuù]/i.test(ch) ? 1 : /[a-z]/i.test(ch) ? (k % 2 ? 1 : 0) : 0;

  // Ritratto animato: un solo ciclo requestAnimationFrame per tutti i volti a schermo.
  const live = new Set();
  let raf = 0;
  function tick(ms) {
    raf = 0;
    const t = ms / 1000;
    live.forEach(f => {
      if (!f.cv.isConnected) { live.delete(f); return; }
      const blink = !U.calm && (t % 3.7) < .12;
      draw(f.cv, { mouth: f.mouth, eye: blink ? 0 : 1, t: U.calm ? 0 : t, glitch: U.calm ? 0 : f.glitch });
    });
    if (live.size) raf = requestAnimationFrame(tick);
  }
  function face(cv, o) {
    const f = Object.assign({ cv, mouth: 0, glitch: .4 }, o || {});
    draw(cv, { mouth: f.mouth });
    live.add(f);
    if (!raf) raf = requestAnimationFrame(tick);
    return f;
  }

  // Ritratto, nome e nuvoletta. say(lines) scrive le battute una alla volta; un tocco completa la riga o passa alla successiva.
  function talker(host, opts) {
    opts = opts || {};
    const box = document.createElement('div');
    box.className = 'etalk' + (opts.cls ? ' ' + opts.cls : '');
    box.innerHTML = `<canvas class="etface" width="${N}" height="${N}" aria-hidden="true"></canvas>
      <div class="ettxt"><p class="etwho"><b>${G.t("Eclissi")}</b> <span>${opts.role || G.t("canale cifrato")}</span></p><p class="etline" aria-live="polite"></p><span class="ethint"></span></div>`;
    host.appendChild(box);
    const f = face(box.querySelector('.etface'), { glitch: opts.glitch });
    const line = box.querySelector('.etline'), hint = box.querySelector('.ethint');
    let timer = 0, onTap = null, gen = 0;
    const stop = () => { clearInterval(timer); timer = 0; };
    box.addEventListener('click', e => { if (onTap) { e.stopPropagation(); onTap(); } });
    // Una nuova battuta interrompe quella in corso (gen): i vecchi timer non toccano più la nuvoletta.
    function say(lines, o) {
      o = o || {};
      stop();
      const my = ++gen;
      return new Promise(res => {
        let i = -1;
        const done = () => { if (my !== gen) return; stop(); onTap = null; f.mouth = o.end == null ? 's' : o.end; hint.textContent = ''; res(); };
        const finish = () => { stop(); line.textContent = lines[i]; f.mouth = 0; box.classList.remove('talk'); hint.textContent = o.auto ? '' : G.t("{0} per {1}", [U.tap, i < lines.length - 1 ? G.t("continuare") : o.last || G.t("continuare")]); };
        const later = (fn, ms) => setTimeout(() => { if (my === gen) fn(); }, ms);
        const show = n => {
          i = n; const text = lines[i];
          if (AUTO) { line.textContent = text; return later(next, 5); }
          if (U.calm) { finish(); if (o.auto) later(next, 2400); return; }
          line.textContent = ''; box.classList.add('talk'); hint.textContent = '';
          let k = 0;
          timer = setInterval(() => {
            k++; line.textContent = text.slice(0, k);
            const ch = text[k - 1] || ' ';
            f.mouth = mouthFor(ch, k);
            if (k % 2 === 0 && ch !== ' ' && !o.quiet) A.blip(96 + (k % 5) * 6, .03, 'sawtooth', .012);
            if (k >= text.length) { finish(); if (o.auto) later(next, o.hold || 1500); }
          }, 34);
        };
        const next = () => { if (i < lines.length - 1) show(i + 1); else done(); };
        onTap = () => { if (timer) finish(); else next(); };
        show(0);
      });
    }
    return { box, face: f, say, set(text, mouth) { stop(); gen++; onTap = null; line.textContent = text; f.mouth = mouth == null ? 's' : mouth; }, stop };
  }

  G.eclFace = { draw, face, talker, mouthFor, size: N };
})(window.SLC);
