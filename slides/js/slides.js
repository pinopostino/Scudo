/* Scudo slides: navigation, steps, game-like transitions.
   → / Space / PageDown / click: next step (an animation still running is completed first, the press is not lost on a new step).
   ← / PageUp: previous slide, already complete.  Home / End: first / last.  A: animations on/off.  F: full screen.
   ?print: every slide stacked in its final state, for the PDF (window.PRINT_READY becomes true). */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const stage = $('#stage'), body = document.body, slides = $$('.s');
  const PRINT = /[?&]print\b/.test(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let cur = -1, trans = [];
  const anim = () => !body.classList.contains('noanim');

  /* ---------- carte, icone, catena ---------- */
  for (const el of $$('.cs[data-card]')) {
    const [kind, key, opt] = el.dataset.card.split(':');
    const c = kind === 'back' ? CARDS.back() : kind === 'red' ? CARDS.red(key, { down: opt === 'down' })
      : CARDS.blue(key, opt === 'down' ? { down: true } : opt ? { ed: opt } : {});
    el.appendChild(c);
  }
  // Simboli: il retro della tessera ripete l'icona, così anche girata (e nel PDF) si vede di quale simbolo si parla.
  for (const sb of $$('.sym .sb')) { const ic = sb.parentNode.querySelector('.sf > :first-child').cloneNode(true); ic.classList.add('sbic'); if (ic.dataset.card) ic.replaceChildren(CARDS.back()); sb.prepend(ic); }
  for (const el of $$('[data-icon]')) el.innerHTML = el.classList.contains('tilebig') ? CARDS.tile(el.dataset.icon) : CARDS.mini(el.dataset.icon);
  const links = $('.why .links');
  if (links) links.innerHTML = SCUDO.PHASES.map((n, i) => `<div class="lk"><b>${i + 1}</b>${n}</div>`).join('');

  /* ---------- scala dello stage ---------- */
  function fit() { stage.style.setProperty('--k', Math.min(innerWidth / 1920, innerHeight / 1080)); }
  addEventListener('resize', fit); fit();

  /* ---------- tween per i numeri (completabile subito) ---------- */
  const tweens = new Set();
  function tween(dur, fn, delay = 0) {
    let t0 = null, raf = 0, done = false;
    const tw = {
      finish() { if (done) return; done = true; cancelAnimationFrame(raf); tweens.delete(tw); fn(1); },
      cancel() { done = true; cancelAnimationFrame(raf); tweens.delete(tw); },
    };
    if (!anim()) { fn(1); return tw; }
    const loop = t => {
      if (t0 === null) t0 = t;
      const p = Math.max(0, Math.min(1, (t - t0 - delay) / dur));
      fn(p);
      if (p < 1) raf = requestAnimationFrame(loop); else tw.finish();
    };
    tweens.add(tw); raf = requestAnimationFrame(loop);
    return tw;
  }
  const ease = p => 1 - Math.pow(1 - p, 3);
  const retrigger = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  /* ---------- hook per slide ---------- */
  const H = {};
  H.why = { step(s, n) { $('.chain', s).classList.toggle('broken', n >= 3); } };


  H.loop = { step(s, n) { $$('.steps5 li', s).forEach((li, i) => li.classList.toggle('cur', i === n - 1)); } };

  // Anatomia: la carta si gira, le etichette puntano alle parti vere della carta (misurate, non a occhio).
  function offsetIn(el, root) {
    let x = 0, y = 0, e = el;
    while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
    return { x, y, w: el.offsetWidth, h: el.offsetHeight };
  }
  // Ogni etichetta ha una linea che si ferma al bordo della carta e una cornice gialla sulla parte indicata.
  const PAD = 8;
  for (const al of $$('.anat .al')) {
    const hl = document.createElement('div');
    hl.className = 'hl frag'; hl.dataset.at = al.dataset.at; hl.setAttribute('aria-hidden', 'true');
    al.parentNode.appendChild(hl); al._hl = hl;
    al.appendChild(document.createElement('i'));
  }
  function placeLabels(s) {
    const card = $('#anatCard .front', s);
    if (!card) return;
    const cardBox = offsetIn($('#anatCard', s), s), GAP = 64;
    for (const al of $$('.al', s)) {
      const r = offsetIn($(al.dataset.target, card), s), right = al.dataset.side === 'right';
      al.style.top = Math.round(r.y + r.h / 2 - al.offsetHeight / 2) + 'px';
      al.style.left = (right ? cardBox.x + cardBox.w + GAP : cardBox.x - GAP - al.offsetWidth) + 'px';
      $('i', al).style.width = (GAP - 10) + 'px';
      Object.assign(al._hl.style, { left: r.x - PAD + 'px', top: r.y - PAD + 'px', width: r.w + 2 * PAD + 'px', height: r.h + 2 * PAD + 'px' });
    }
  }

  H.anat = {
    enter(s) { placeLabels(s); },
    step(s, n) {
      $('#anatCard .slot', s).classList.toggle('down', n < 1);
      const tiles = [$('#anatCard .stoprow .tile', s), $('#anatRed .art .tile', s)];
      tiles.forEach(t => t && t.classList.toggle('glow', n >= 6));
    },
  };

  // Turno di esempio: valori veri (js/game/attack.js, award): Copertura parte da 0, Molt da 1.
  const V = [{ c: 0, m: 1 }, { c: 30, m: 3 }, { c: 70, m: 5 }, { c: 110, m: 6 }, { c: 145, m: 7 }];
  const ADD = [null, ['+30', '+2 Molt'], ['+40', '+2 Molt'], ['+40', '+1 Molt'], ['+35', '+1 Molt']];
  const GOAL = 350;
  H.turn = {
    tw: null,
    set(s, c, m, n) {
      const t = c * m;
      $('#tC', s).textContent = c; $('#tM', s).textContent = m; $('#tT', s).textContent = t;
      $('#tBar', s).style.transform = `scaleX(${Math.min(1, t / GOAL)})`;
      const box = $('#tTotBox', s);
      box.classList.toggle('reached', t >= GOAL); box.classList.toggle('won', n >= 4);
    },
    step(s, n, instant) {
      $$('.col', s).forEach((c, i) => c.classList.toggle('on', i < n));
      if (this.tw) this.tw.finish();
      const a = V[Math.max(0, n - 1)], b = V[n];
      if (instant || n === 0) { this.set(s, b.c, b.m, n); return; }
      const col = $$('.col', s)[n - 1];
      if (anim()) ADD[n].forEach((txt, k) => {
        const p = document.createElement('span'); p.className = 'pop' + (k ? ' m' : ''); p.textContent = txt;
        $('.land', col).appendChild(p); setTimeout(() => p.remove(), 1600);
      });
      const crossed = a.c * a.m < GOAL && b.c * b.m >= GOAL;
      this.tw = tween(650, p => {
        const e = ease(p);
        this.set(s, Math.round(a.c + (b.c - a.c) * e), Math.round(a.m + (b.m - a.m) * e), p >= 1 ? n : n - 1);
        if (p >= 1 && anim()) {
          if (crossed) retrigger($('#tTotBox', s), 'reach');
          retrigger($('#tTotBox', s), 'bumpit');
          if (n === 4) retrigger($('.scorebar', s), 'shake');
        }
      }, 420);
    },
    leave() { if (this.tw) this.tw.finish(); },
  };

  H.duel = { step(s, n) { $('.bans', s).classList.toggle('on', n >= 1); } };

  // Conto alla rovescia: 3, 2, 1 (un numero al secondo), poi parte il trailer.
  H.countdown = {
    timer: 0,
    enter(s, full) {
      const num = $('.num', s);
      clearInterval(this.timer);
      if (full || PRINT) { num.textContent = '▶'; return; }
      let n = 3; num.textContent = n; retrigger(num, 'tick');
      this.timer = setInterval(() => {
        n--;
        if (n > 0) { num.textContent = n; retrigger(num, 'tick'); }
        else { clearInterval(this.timer); this.timer = 0; go(cur + 1); }
      }, 1000);
    },
    next() { clearInterval(this.timer); this.timer = 0; go(cur + 1); return true; },
    leave() { clearInterval(this.timer); this.timer = 0; },
  };
  // Trailer: parte solo quando il relatore ci arriva (dal conto alla rovescia), mai al caricamento della pagina.
  const vid = $('#trailer');
  H.video = {
    enter(s, full) { warm(); vid.currentTime = 0; if (!full && !PRINT) vid.play().catch(() => {}); },
    leave() { vid.pause(); },
  };
  vid.addEventListener('click', e => { e.stopPropagation(); vid.paused ? vid.play() : vid.pause(); });
  // Il video (36 MB) si carica solo dalla slide che lo prepara: la presentazione si apre leggera.
  const warm = () => { if (vid.preload !== 'auto') { vid.preload = 'auto'; vid.load(); } };
  H.incoming = { enter: warm };

  // Sequenza a tempo che il tasto → può completare subito (finish = stato finale).
  function sequence(list, onFinish) {
    let i = 0, tm = 0, done = false;
    const run = {
      finish() { if (done) return; done = true; clearTimeout(tm); tweens.delete(run); onFinish(); },
      cancel() { done = true; clearTimeout(tm); tweens.delete(run); },
    };
    const step = () => {
      if (done) return;
      if (i >= list.length) { done = true; tweens.delete(run); return; }
      const [ms, fn] = list[i++];
      tm = setTimeout(() => { if (!done) { fn(); step(); } }, ms);
    };
    tweens.add(run); step();
    return run;
  }

  // Easter egg: SCUDO diventa ECLISSI lettera per lettera (come js/game/eclissi.js), poi parla il capo di Eclissi
  // con la bocca a tempo delle lettere (mouthFor da js/game/eclissi-face.js). Fotogrammi: 0 chiusa, 1 socchiusa,
  // 2 aperta, 3 «o», 4 sorriso, 5 occhio chiuso.
  const EGG = ["Nel gioco c'è un segreto.", "Il suo nome l'avete appena letto."];
  const mouthFor = (ch, k) => /[aàeèé]/i.test(ch) ? 2 : /[oò]/i.test(ch) ? 3 : /[iìuù]/i.test(ch) ? 1 : /[a-z]/i.test(ch) ? (k % 2 ? 1 : 0) : 0;
  const GLYPH = '#$%&@!?*01<>/\\';
  H.egg = {
    run: null, blink: 0, base: 0, busy: false,
    face(s, f) { $('.face img', s).style.setProperty('--f', f); },
    logo(s, txt) { const l = $('.egglogo', s); l.textContent = txt; l.dataset.text = txt; },
    final(s, n) {
      $('.egglogo', s).classList.remove('shake'); this.logo(s, 'ECLISSI');
      s.classList.add('ecl', 'talk'); s.classList.remove('cut');
      $('.l1', s).textContent = EGG[0]; $('.l2', s).textContent = n >= 1 ? EGG[1] : '';
      $$('.bubble p', s).forEach(p => p.classList.remove('typing'));
      this.base = n >= 2 ? 4 : 0; this.face(s, this.base); this.busy = false;
    },
    type(s, p, text, end) {
      const list = [[0, () => { this.busy = true; p.textContent = ''; p.classList.add('typing'); }]];
      [...text].forEach((ch, k) => list.push([48, () => { p.textContent += ch; this.face(s, mouthFor(ch, k)); }]));
      list.push([60, () => { p.classList.remove('typing'); this.base = end; this.face(s, end); this.busy = false; }]);
      return list;
    },
    enter(s, full) {
      clearInterval(this.blink);
      this.blink = setInterval(() => { if (!this.busy && anim()) { this.face(s, 5); setTimeout(() => { if (!this.busy) this.face(s, this.base); }, 150); } }, 3400);
      if (full || PRINT || !anim()) { this.final(s, +s.dataset.step); return; }
      const logo = $('.egglogo', s);
      this.logo(s, 'Scudo'); s.classList.remove('ecl', 'talk', 'cut');
      $('.l1', s).textContent = ''; $('.l2', s).textContent = ''; this.base = 0; this.face(s, 0);
      const target = 'ECLISSI', rnd = n => Array.from({ length: n }, () => GLYPH[Math.random() * GLYPH.length | 0]).join('');
      const list = [[700, () => logo.classList.add('shake')]];
      for (let k = 0; k < 15; k++) list.push([85, () => { const r = Math.floor(k / 2); this.logo(s, target.slice(0, r) + rnd(target.length - r)); }]);
      list.push([90, () => { this.logo(s, target); logo.classList.remove('shake'); s.classList.add('cut', 'ecl'); }]);
      list.push([650, () => s.classList.add('talk')]);
      list.push(...this.type(s, $('.l1', s), EGG[0], 0));
      this.run = sequence(list, () => this.final(s, +s.dataset.step));
    },
    step(s, n, instant) {
      if (instant || n === 0) { if (n > 0) this.final(s, n); return; }
      if (this.run) this.run.finish();
      if (n === 1) this.run = sequence(this.type(s, $('.l2', s), EGG[1], 0), () => this.final(s, 1));
      if (n === 2) { this.base = 4; this.face(s, 4); }
    },
    leave() { if (this.run) this.run.cancel(); clearInterval(this.blink); this.busy = false; },
  };

  const hook = s => H[s.classList[1]] || {};
  const maxStep = s => +s.dataset.steps || 0;

  /* ---------- passi ---------- */
  function setStep(s, n, instant) {
    s.dataset.step = n;
    for (const e of $$('[data-at]', s)) e.classList.toggle('on', +e.dataset.at <= n);
    const h = hook(s); if (h.step) h.step(s, n, instant);
  }

  /* ---------- transizione: la slide esce come una carta scartata, la nuova arriva distribuita (≤ 600 ms) ---------- */
  // Stato esplicito della transizione: chi esce e chi entra. Una fine animazione vecchia non può toccare la slide attiva
  // (bug: avanti e subito indietro lasciava lo schermo vuoto).
  function hide(s) { s.getAnimations().forEach(a => a.cancel()); s.classList.remove('active', 'play', 'still', 'moving'); }
  function settle(keep) {
    const t = trans; trans = [];
    for (const { el, a, out } of t) {
      a.cancel(); el.classList.remove('moving');
      if (out && el !== keep) hide(el);
    }
    return t.length > 0;
  }
  function transition(prev, next, dir) {
    settle(next);
    next.getAnimations().forEach(a => a.cancel());
    // Una sola slide visibile (più quella che esce): nessuna slide fantasma resta attiva.
    slides.forEach(s => { if (s !== next && s !== prev && s.classList.contains('active')) hide(s); });
    if (!prev) return;
    if (!anim()) { hide(prev); return; }
    prev.classList.add('moving'); next.classList.add('moving');
    const out = prev.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${-dir * 55}%, 12%) rotate(${-dir * 14}deg) scale(.86)`, opacity: 0 },
    ], { duration: 380, easing: 'cubic-bezier(.5, 0, .9, .4)', fill: 'forwards' });
    const inn = next.animate([
      { transform: `translate(${dir * 62}%, 14%) rotate(${dir * 16}deg) scale(.9)`, opacity: 0 },
      { opacity: 1, offset: .35 },
      { transform: 'none', opacity: 1 },
    ], { duration: 560, easing: 'cubic-bezier(.2, .9, .3, 1.15)' });
    const eo = { el: prev, a: out, out: true }, ei = { el: next, a: inn, out: false };
    trans = [eo, ei];
    out.onfinish = () => { if (trans.includes(eo)) { trans = trans.filter(x => x !== eo); out.cancel(); if (prev !== slides[cur]) hide(prev); } };
    inn.onfinish = () => { if (trans.includes(ei)) { trans = trans.filter(x => x !== ei); next.classList.remove('moving'); } };
  }

  function go(i, full = false) {
    if (i < 0 || i >= slides.length || i === cur) return;
    const prev = slides[cur], next = slides[i], dir = i > cur ? 1 : -1;
    if (prev) { const h = hook(prev); if (h.leave) h.leave(prev); }
    tweens.forEach(t => t.finish());
    next.classList.remove('still', 'play');
    next.classList.add('active');
    if (full) { next.classList.add('still', 'play'); setStep(next, maxStep(next), true); }
    else { next.classList.add('still'); setStep(next, 0, true); void next.offsetWidth; next.classList.remove('still'); next.classList.add('play'); }
    const h = hook(next); if (h.enter) h.enter(next, full);
    transition(prev, next, dir);
    cur = i;
    $$('#pips button').forEach((b, k) => b.classList.toggle('on', k === i));
    history.replaceState(null, '', '#' + (i + 1));
  }

  // Un'animazione finita (non quelle "idle" infinite) ancora in corso nella slide? Allora la completa e basta.
  function finishRunning() {
    const s = slides[cur];
    const moving = settle(s);
    const list = s.getAnimations({ subtree: true }).filter(a => {
      if (a.playState !== 'running') return false;
      const t = a.effect && a.effect.getComputedTiming();
      return t && isFinite(t.endTime);
    });
    const tw = [...tweens];
    list.forEach(a => { try { a.finish(); } catch (e) { /* già finita */ } });
    tw.forEach(t => t.finish());
    return moving || list.length + tw.length > 0;
  }

  function next() {
    const s = slides[cur], h = hook(s);
    if (h.next && h.next(s)) return;
    if (finishRunning()) return;
    const n = +s.dataset.step;
    if (n < maxStep(s)) setStep(s, n + 1, false); else go(cur + 1);
  }
  function prev() { if (cur > 0) go(cur - 1, true); }

  function toast(txt) {
    let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; stage.appendChild(t); }
    t.textContent = txt; clearTimeout(toast.h); toast.h = setTimeout(() => t.remove(), 1500);
  }

  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') go(0, true);
    else if (k === 'End') go(slides.length - 1, true);
    else if (k === 'a' || k === 'A') {
      body.classList.toggle('noanim');
      finishRunning();
      toast(anim() ? 'Animazioni: sì' : 'Animazioni: no');
    }
    else if (k === 'f' || k === 'F') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
  });
  stage.addEventListener('click', e => { if (!e.target.closest('.navpips')) next(); });

  const pips = $('#pips');
  slides.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.title = `${i + 1} · ${s.dataset.title}`; b.setAttribute('aria-label', b.title);
    b.addEventListener('click', e => { e.stopPropagation(); go(i, true); });
    pips.appendChild(b);
  });

  /* ---------- avvio ---------- */
  if (reduce.matches) body.classList.add('noanim');
  if (PRINT) {
    body.classList.add('print', 'noanim'); document.documentElement.classList.add('print');
    slides.forEach(s => { s.classList.add('active', 'still', 'play'); setStep(s, maxStep(s), true); const h = hook(s); if (h.enter) h.enter(s, true); });
    document.fonts.ready.then(() => { placeLabels($('.anat')); window.PRINT_READY = true; });
  } else {
    const start = Math.max(0, Math.min(slides.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
    document.fonts.ready.then(() => go(start, start > 0));
    addEventListener('resize', () => { if (slides[cur] && slides[cur].classList.contains('anat')) placeLabels(slides[cur]); });
    addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10) - 1; if (n >= 0 && n !== cur) go(Math.min(n, slides.length - 1), true); });
  }
})();
