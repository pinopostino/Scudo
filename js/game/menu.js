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

  /* ---------- schermata del titolo ---------- */
  // Ordine delle voci in "Altro": prima ciò che si gioca, poi i progressi, poi le impostazioni.
  const ORDER = ['startBtn', 'act2Btn', 'dailyBtn', 'hqBtn', 'pfBtn', 'codexBtn', 'credBtn', 'langBtn'];
  // Il profilo è "nuovo" finché non finisce la prima missione: fino ad allora grado, QG, profilo, Archivio e Operazione del giorno restano nascosti.
  const progressed = () => { const s = G.prog && G.prog.state; return !!(s && (s.xp > 0 || s.rep > 0 || s.servers > 0 || s.campaigns > 0)); };
  function layoutTitle() {
    document.body.classList.toggle('fresh', !progressed());
    // i pulsanti che altri file mettono nella riga del titolo (QG, Profilo, Riconoscimenti) passano in "Altro"
    ['hqBtn', 'pfBtn', 'credBtn'].forEach(id => { const b = $(id); if (b && b.parentNode !== list) list.appendChild(b); });
    const save = !$('contBtn').hidden, st = $('startBtn');
    if (save) { st.classList.remove('primary'); if (st.parentNode !== list) list.appendChild(st); }   // con un salvataggio "Continua" è l'unica azione principale
    else { st.classList.add('primary'); const main = document.querySelector('.titlemain'); if (st.parentNode !== main) main.insertBefore(st, $('helpBtn')); }
    [...list.children].forEach(b => { const i = ORDER.indexOf(b.id); b.style.order = i < 0 ? 50 : i; });
  }
  function openAltro() {
    layoutTitle();
    panel.querySelector('.mnsheet').insertBefore(toggles, panel.querySelector('.mnfoot'));
    panel.hidden = false;
    const first = [...list.children].find(b => b.offsetParent !== null) || $('altroBack');
    first.focus({ preventScroll: true });
  }
  function closeAltro() { if (!panel.hidden) { panel.hidden = true; altroBtn.focus({ preventScroll: true }); } }
  altroBtn.addEventListener('click', openAltro);
  $('altroBack').addEventListener('click', closeAltro);
  panel.addEventListener('click', e => { if (e.target === panel) closeAltro(); });   // tocco fuori dalla scheda
  G.bus.on('title', () => { panel.hidden = true; layoutTitle(); });
  layoutTitle();

  /* ---------- c'è già un'altra schermata aperta? ---------- */
  const OVERLAYS = '#modal:not([hidden]), #codex:not([hidden]), .pg-screen, .rw, .dly-screen, #story:not([hidden])';
  const overlayOpen = () => !!document.querySelector(OVERLAYS);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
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
  setInterval(syncMenuBtn, 250);
  window.addEventListener('popstate', () => {
    if (S.mode === 'title') return;
    try { history.pushState({ scudo: 1 }, ''); } catch (e) { /* ignora */ }
    if (!overlayOpen()) openMenu();
  });

  G.menu = { open: openMenu, openAltro, closeAltro };
})(window.SLC);
