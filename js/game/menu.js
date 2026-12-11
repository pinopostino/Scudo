/* Scudo, navigazione (clarity pass N1, N3-N5, N11): il pannello "Altro" del titolo e il Menu di pausa della campagna.
   - "Altro" raccoglie tutto ciò che non è l'azione principale: i pulsanti aggiunti con G.titleButton (js/hooks.js) finiscono qui.
   - Il Menu (pulsante sempre visibile durante la campagna, tasto Esc, tasto Indietro del browser) offre
     Riprendi, Come si gioca, Audio e CRT, Torna al titolo. Tornare al titolo non cancella nulla: la campagna è già salvata. */
(function (G) {
  const S = G.st, K = G.k, U = G.ui, $ = U.$;
  const AUTO = K.AUTO, PLAYTEST = K.PLAYTEST;
  const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const panel = $('altro'), altroBtn = $('altroBtn'), toggles = $('mnToggles');
  const list = $('titleExtra');

  /* ---------- schermata del titolo (la home) ----------
     Disposizione, uguale per Scudo e per Operazione Eclissi (css/home.css):
     - in alto il nome del gioco; in alto a sinistra il grado (Scudo) oppure «Torna a Scudo» (Eclissi);
     - in basso un solo pulsante grande (Continua / Nuova campagna, oppure l'operazione di Eclissi) e sotto una riga di scelte
       piccole e fisse: Come si gioca, Accademia (finché non è finita), Due giocatori, Altro;
     - "Due giocatori" raccoglie Sfida a due (stesso schermo) e Sfida online (#duelFront e #onlineFront restano, nascosti);
     - "Altro" è diviso in tre gruppi: Gioca, Progressi, Opzioni. */
  // Posizione delle voci in "Altro" (CSS order): da 0 a 19 si gioca, da 20 a 39 i progressi, da 40 le opzioni.
  const ORDER = { startBtn: 1, act2Btn: 2, dailyBtn: 3, acadBtn: 4, eclBtn: 5, duelBtn: 6, hqBtn: 21, pfBtn: 22, codexBtn: 23, mnToggles: 41, langBtn: 42, credBtn: 43 };
  const HEADS = [[0, G.t("Gioca")], [20, G.t("Progressi")], [40, G.t("Opzioni")]];
  const DESC = {
    startBtn: "Ricomincia da capo la difesa di Calvera.",
    act2Btn: "Quattro nuove missioni contro la rete di Eclissi.",
    dailyBtn: "Una missione diversa ogni giorno.",
    acadBtn: "Sette lezioni, una per fase della kill chain.",
    eclBtn: "Cambi lato: sei tu ad attaccare le città.",
    hqBtn: "Potenziamenti pagati con la Reputazione.",
    pfBtn: "Il tuo grado e i tuoi progressi.",
    codexBtn: "Tecniche, difese e obiettivi raggiunti.",
    credBtn: "Chi ha fatto Scudo.",
    langBtn: G.lang === 'en' ? "Passa all'italiano." : "Passa all'inglese.",
  };
  // Icone in pixel 10x10 ('#' = pieno), usate come maschera: prendono il colore del testo.
  const ICONS = {
    play: '..........|..#.......|..##......|..###.....|..####....|..####....|..###.....|..##......|..#.......|..........',
    flag: '.#........|.######...|.#######..|.######...|.#........|.#........|.#........|.#........|.#........|..........',
    help: '..######..|.##....##.|.......##.|.....###..|....##....|....##....|..........|....##....|....##....|..........',
    cap: '..........|....##....|..######..|##########|..######..|..#....#.#|..######.#|.........#|..........|..........',
    duo: '..........|.##....##.|.##....##.|..........|####..####|####..####|####..####|####..####|..........|..........',
    more: '..........|..........|..........|..........|.##.##.##.|.##.##.##.|..........|..........|..........|..........',
    two: '..........|.########.|..##..##..|..##..##..|..##..##..|..##..##..|..##..##..|.########.|..........|..........',
    cal: '..#....#..|.########.|.########.|.#......#.|.#.##...#.|.#.##...#.|.#......#.|.########.|..........|..........',
    moon: '...####...|.####.....|.###......|###.......|###.......|###.......|.###......|.####.....|...####...|..........',
    hq: '....##....|...####...|..######..|.########.|.#.#..#.#.|.#.#..#.#.|.#.#..#.#.|##########|..........|..........',
    user: '...####...|...####...|...####...|..........|.########.|.########.|.########.|.########.|..........|..........',
    book: '.########.|.#......#.|.#.####.#.|.#......#.|.#.####.#.|.#......#.|.#.####.#.|.########.|..........|..........',
    star: '....##....|....##....|.########.|..######..|...####...|..##..##..|.##....##.|..........|..........|..........',
    globe: '..######..|.#..##..#.|#..#..#..#|##########|#..#..#..#|.#..##..#.|..######..|..........|..........|..........',
    target: '....##....|..######..|.##.##.##.|.#..##..#.|##########|##########|.#..##..#.|.##.##.##.|..######..|....##....',
    note: '....######|....#....#|....#....#|....#....#|....#....#|..###..###|.####.####|..##...##.|..........|..........',
    shield: '.########.|.########.|.########.|.########.|..######..|..######..|...####...|....##....|..........|..........',
    wifi: '..........|..######..|.#......#.|#..####..#|..#....#..|....##....|....##....|..........|..........|..........',
  };
  const ICON_OF = { contBtn: 'play', startBtn: 'play', helpBtn: 'help', acadFront: 'cap', duoBtn: 'duo', altroBtn: 'more',
    act2Btn: 'two', dailyBtn: 'cal', acadBtn: 'cap', eclBtn: 'moon', duelBtn: 'duo', hqBtn: 'hq', pfBtn: 'user', codexBtn: 'book', credBtn: 'star', langBtn: 'globe',
    eclGo: 'target', eclHow: 'help', eclMus: 'note', eclBack: 'shield', duoLocal: 'duo', duoOnline: 'wifi' };
  const iconUrl = {};
  const icon = name => {
    if (iconUrl[name]) return iconUrl[name];
    let d = '';
    ICONS[name].split('|').forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') d += `M${x} ${y}h1v1h-1z`; }));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
    return (iconUrl[name] = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  };
  function decorate() {
    Object.keys(ICON_OF).forEach(id => { const b = $(id); if (b && !b.classList.contains('hico')) { b.classList.add('hico'); b.style.setProperty('--ico', icon(ICON_OF[id])); } });
    Object.keys(DESC).forEach(id => { const b = $(id); if (b) b.dataset.desc = G.t(DESC[id]); });
  }

  /* "Due giocatori": una scheda con le due sfide */
  const duelF = $('duelFront') || $('duelBtn'), onlineF = $('onlineFront');
  const duoBtn = h('button', 'btn duobtn', G.t("Due giocatori"));
  duoBtn.type = 'button'; duoBtn.id = 'duoBtn'; duoBtn.setAttribute('aria-haspopup', 'dialog');
  duoBtn.hidden = !duelF && !onlineF;
  altroBtn.before(duoBtn);
  const duo = h('div', 'mnpanel duopanel');
  duo.id = 'duo'; duo.hidden = true;
  duo.setAttribute('role', 'dialog'); duo.setAttribute('aria-modal', 'true'); duo.setAttribute('aria-label', G.t("Due giocatori"));
  duo.innerHTML = `<div class="mnsheet"><div class="mntop"><button class="btn small" id="duoBack" type="button">${G.t("‹ Indietro")}</button><p class="kicker">${G.t("Due giocatori")}</p></div>
    <div class="duogrid">
      <button class="btn duotile" id="duoLocal" type="button" data-desc="${G.t("Uno attacca, l'altro difende, sullo stesso dispositivo. Vince chi arriva a 3 round.")}">${G.t("Sullo stesso schermo")}</button>
      <button class="btn duotile" id="duoOnline" type="button" data-desc="${G.t("Ognuno sul suo dispositivo: crea una stanza o entra con un codice.")}">${G.t("Online")}</button>
    </div></div>`;
  panel.after(duo);
  $('duoLocal').hidden = !duelF; $('duoOnline').hidden = !onlineF;
  const closeDuo = () => { if (!duo.hidden) { duo.hidden = true; duoBtn.focus({ preventScroll: true }); } };
  duoBtn.addEventListener('click', () => { duo.hidden = false; const f = [$('duoLocal'), $('duoOnline')].find(b => !b.hidden); if (f) f.focus({ preventScroll: true }); });
  $('duoBack').addEventListener('click', closeDuo);
  duo.addEventListener('click', e => { if (e.target === duo) closeDuo(); });
  $('duoLocal').addEventListener('click', () => { duo.hidden = true; duelF.click(); });
  $('duoOnline').addEventListener('click', () => { duo.hidden = true; onlineF.click(); });

  // Musica a portata di mano in alto a destra (come «Musica» di Eclissi, che sta nello stesso angolo).
  const homeMus = h('button', 'btn small homemus');
  homeMus.type = 'button'; homeMus.id = 'homeMus';
  const syncMus = () => { const on = !!(G.audio && G.audio.isMusic()); homeMus.textContent = on ? G.t("Musica attiva") : G.t("Musica spenta"); homeMus.setAttribute('aria-pressed', on); };
  homeMus.addEventListener('click', () => { $('musBtn').click(); syncMus(); });
  $('musBtn').addEventListener('click', () => setTimeout(syncMus, 0));
  ICON_OF.homeMus = 'note';
  document.querySelector('#cutTitle .homehead').before(homeMus);
  syncMus();

  // Il profilo è "nuovo" finché non finisce la prima missione: fino ad allora grado, QG, profilo, Archivio e Operazione del giorno restano nascosti.
  const progressed = () => { const s = G.prog && G.prog.state; return !!(s && (s.xp > 0 || s.rep > 0 || s.servers > 0 || s.campaigns > 0)); };
  K.progressed = progressed;
  const heads = HEADS.map(([o, label]) => { const p = h('p', 'mnhead', label); p.style.order = o; p.dataset.o = o; list.appendChild(p); return p; });
  function layoutTitle() {
    document.body.classList.toggle('fresh', !progressed());
    // i pulsanti che altri file mettono nella riga del titolo (QG, Profilo, Riconoscimenti) passano in "Altro"
    ['hqBtn', 'pfBtn', 'credBtn'].forEach(id => { const b = $(id); if (b && b.parentNode !== list) list.appendChild(b); });
    const save = !$('contBtn').hidden, st = $('startBtn');
    if (save) { st.classList.remove('primary'); if (st.parentNode !== list) list.appendChild(st); }   // con un salvataggio "Continua" è l'unica azione principale
    else { st.classList.add('primary'); const main = document.querySelector('.titlemain'); if (st.parentNode !== main) main.insertBefore(st, $('helpBtn')); }
    [...list.children].forEach(b => { if (!b.classList.contains('mnhead')) b.style.order = b.id in ORDER ? ORDER[b.id] : 10; });
    decorate();
  }
  // Un titolo di gruppo si vede solo se nel gruppo c'è almeno una voce visibile.
  function syncHeads() {
    heads.forEach((p, i) => {
      const lo = +p.dataset.o, hi = i + 1 < heads.length ? +heads[i + 1].dataset.o : 1e9;
      p.hidden = ![...list.children].some(b => b !== p && !b.classList.contains('mnhead') && +b.style.order > lo && +b.style.order < hi && b.offsetParent !== null);
    });
  }
  function openAltro() {
    layoutTitle();
    toggles.style.order = ORDER.mnToggles;
    list.appendChild(toggles);
    panel.hidden = false;
    syncHeads();
    const first = [...list.querySelectorAll('button')].find(b => b.offsetParent !== null) || $('altroBack');
    first.focus({ preventScroll: true });
  }
  function closeAltro() { if (!panel.hidden) { panel.hidden = true; altroBtn.focus({ preventScroll: true }); } }
  altroBtn.addEventListener('click', openAltro);
  $('altroBack').addEventListener('click', closeAltro);
  panel.addEventListener('click', e => { if (e.target === panel) closeAltro(); });   // tocco fuori dalla scheda
  G.bus.on('title', () => { panel.hidden = true; duo.hidden = true; layoutTitle(); syncMus(); });
  layoutTitle();

  /* ---------- c'è già un'altra schermata aperta? ---------- */
  const OVERLAYS = '#modal:not([hidden]), #codex:not([hidden]), .pg-screen, .rw, .dly-screen, #story:not([hidden])';
  const overlayOpen = () => !!document.querySelector(OVERLAYS);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (!duo.hidden && !overlayOpen()) { e.preventDefault(); closeDuo(); return; }
    if (!panel.hidden && !overlayOpen()) { e.preventDefault(); closeAltro(); return; }
    if (S.mode === 'title' || overlayOpen() || !$('cut').hidden) return;
    e.preventDefault(); openMenu();
  }, true);

  /* ---------- Menu di pausa ---------- */
  const menuBtn = h('button', 'btn small menubtn');
  menuBtn.type = 'button'; menuBtn.id = 'menuBtn'; menuBtn.textContent = G.t("Menu"); menuBtn.hidden = true;
  menuBtn.setAttribute('aria-haspopup', 'dialog');
  document.body.appendChild(menuBtn);
  let menuOpen = false;
  // Il salvataggio è già fatto a ogni passo (js/game/core.js): ricaricare la pagina porta al titolo con "Continua" pronto.
  const backToTitle = () => location.reload();
  function askLeave() {
    if (!((S.run && S.run.ephemeral) || PLAYTEST)) return backToTitle();
    U.modal(`<p class="kicker">${G.t("Menu")}</p><h2>${G.t("Tornare al titolo?")}</h2><p>${G.t("Questa partita non ha un salvataggio: uscendo la perdi.")}</p>`, [
      { label: G.t("Resta in partita"), primary: true, fn: U.closeModal },
      { label: G.t("Esci"), fn: backToTitle },
    ], { dismiss: true });
  }
  function openMenu() {
    if (menuOpen || !$('modal').hidden) return;   // un'altra finestra decide: non la si copre
    menuOpen = true;
    const sheet = U.modal(`<p class="kicker">${G.t("Pausa")}</p><h2>${G.t("Menu")}</h2><p class="mnhint">${G.t("Tornare al titolo non cancella nulla: «Continua» riprende da qui.")}</p>`, [
      { label: G.t("Riprendi"), primary: true, fn: U.closeModal },
      { label: G.t("Come si gioca"), fn: () => { U.closeModal(); $('helpBtn').click(); } },
      { label: G.t("Torna al titolo"), fn: () => { U.closeModal(); askLeave(); } },
    ], { dismiss: true });
    sheet.insertBefore(toggles, sheet.querySelector('.sheetbtns'));
    sheet.classList.add('mnmenu');
  }
  menuBtn.addEventListener('click', openMenu);
  // La finestra si chiude anche con Esc o con un tocco fuori (ui.js): il Menu torna disponibile.
  new MutationObserver(() => { if ($('modal').hidden) { menuOpen = false; $('sheet').classList.remove('mnmenu'); } }).observe($('modal'), { attributes: true, attributeFilter: ['hidden'] });

  // Indietro del browser e di Android: apre il Menu invece di uscire dal gioco.
  let pushed = false;
  function syncMenuBtn() {
    const show = S.mode !== 'title';
    if (menuBtn.hidden === show) menuBtn.hidden = !show;
    document.body.classList.toggle('inrun', show);
    if (show && !pushed) { pushed = true; try { history.pushState({ scudo: 1 }, ''); } catch (e) { /* senza cronologia resta il solo Menu */ } }
    if (!show) pushed = false;
  }
  setInterval(() => { syncMenuBtn(); pumpToasts(); }, 250);
  window.addEventListener('popstate', () => {
    if (S.mode === 'title') return;
    try { history.pushState({ scudo: 1 }, ''); } catch (e) { /* ignora */ }
    if (!overlayOpen()) openMenu();
  });

  /* ---------- N7: l'attacco si vede intero ---------- */
  // Sul desktop largo la mano sta accanto alla pista (css/mobile.css). Altrove, al primo turno la pagina scorre in modo che
  // le caselle delle fasi stiano in vista sopra la mano fissa in basso.
  const sideHand = matchMedia('(min-width: 1180px) and (max-height: 960px)');
  K.focusArena = () => {
    const where = G.layout ? G.layout.pos() : sideHand.matches ? 'right' : 'bottom';
    if (where !== 'bottom' && where !== 'top') return;
    const anchor = where === 'top' ? $('hand') : $('track');
    window.scrollTo({ top: Math.max(0, anchor.getBoundingClientRect().top + window.scrollY - 56), behavior: U.calm ? 'auto' : 'smooth' });
  };
  G.bus.on('mission:start', () => {
    let n = 0;
    const iv = setInterval(() => {
      if (S.mode === 'plan' && !K.el.arena.hidden) {
        clearInterval(iv);
        K.focusArena();
      } else if (++n > 50) clearInterval(iv);
    }, 100);
  });

  /* ---------- N8: a fine attacco il debrief si porta in vista ---------- */
  new MutationObserver(() => {
    const d = $('debrief');
    if (!d.hidden) setTimeout(() => { const top = d.getBoundingClientRect().top + window.scrollY - 52; window.scrollTo({ top: Math.max(0, top), behavior: U.calm ? 'auto' : 'smooth' }); }, 120);
  }).observe($('debrief'), { attributes: true, attributeFilter: ['hidden'] });

  /* ---------- N9: un annuncio alla volta, mai durante l'attacco ---------- */
  // Gli "Obiettivo sbloccato" nascono in js/game/codex.js dentro #cxToasts: qui si tolgono dal contenitore, si mettono in coda
  // e si mostrano uno per volta nel debrief o nel titolo.
  const tq = []; let tShown = null;
  const toastOk = () => S.mode === 'debrief' || S.mode === 'title';   // semplificazione: gli obiettivi si raccolgono nel resoconto, non coprono le altre schermate
  function pumpToasts() {
    if (tShown && tShown.isConnected) return;
    tShown = null;
    const box = document.getElementById('cxToasts');
    if (!tq.length || !box || !toastOk()) return;
    const t = tq.shift();
    t.classList.remove('out'); t.dataset.q = '1';
    box.appendChild(t); tShown = t;
    setTimeout(() => { t.classList.add('out'); setTimeout(() => { t.remove(); pumpToasts(); }, U.calm ? 0 : 400); }, 3600);
  }
  const watchToasts = box => new MutationObserver(muts => {
    muts.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType !== 1 || !n.classList.contains('cxtoast') || n.dataset.q) return;
      const c = n.cloneNode(true); n.remove(); tq.push(c);   // la copia non ha i timer del file originale
    }));
    pumpToasts();
  }).observe(box, { childList: true });
  if ($('cxToasts')) watchToasts($('cxToasts'));
  // Il primo annuncio crea #cxToasts e ci entra subito, prima che l'osservatore sia attaccato: va messo in coda a mano.
  else new MutationObserver((m, o) => { const b = $('cxToasts'); if (b) { o.disconnect(); watchToasts(b); [...b.querySelectorAll('.cxtoast:not([data-q])')].forEach(n => { tq.push(n.cloneNode(true)); n.remove(); }); pumpToasts(); } }).observe(document.body, { childList: true });

  /* ---------- N11: Riconoscimenti, con "Indietro" nello stesso posto delle altre schermate ---------- */
  const cred = $('credBtn');
  if (cred) cred.addEventListener('click', () => {
    setTimeout(() => {
      const sk = document.querySelector('.stskip'), st = $('story'); if (!sk || !st || st.hidden) return;
      sk.textContent = G.t("‹ Indietro"); sk.classList.add('stback');
      const iv = setInterval(() => { if (st.hidden) { clearInterval(iv); sk.classList.remove('stback'); sk.textContent = G.t("Salta"); } }, 200);
    }, 0);
  });

  G.menu = { open: openMenu, openAltro, closeAltro };
})(window.SLC);
