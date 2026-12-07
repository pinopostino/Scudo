/* Scudo, barra "Scudo": il punteggio di Difesa come una barra da riempire fino alla soglia.
   Legge #total e #goal (aggiornati da core/attack) senza toccarne il codice: un MutationObserver ridisegna la barra.
   In partita si vede solo la barra (css/simple.css): toccandola si apre il conto Copertura x Molt. */
(function (G) {
  const total = document.getElementById('total'), goal = document.getElementById('goal');
  const box = total && total.closest('.box.total');
  if (!box) return;
  const bar = document.createElement('div');
  bar.className = 'shieldbar';
  bar.setAttribute('role', 'meter'); bar.setAttribute('aria-valuemin', '0'); bar.tabIndex = 0;
  bar.innerHTML = `<span class="sblab">${G.t("Scudo città")}</span><span class="sbtrack"><i></i><b class="sbgoal"></b></span><span class="sbnum"></span><span class="sbmore">${G.t("Il conto")}</span>`;
  box.parentNode.insertBefore(bar, box.nextSibling);
  const fill = bar.querySelector('i'), num = bar.querySelector('.sbnum'), score = bar.closest('.score');
  bar.title = G.t("Tocca per vedere il conto: Copertura × Molt");
  const toggle = () => { if (score) score.classList.toggle('math'); };
  bar.addEventListener('click', toggle);
  bar.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  function paint() {
    const t = parseInt(total.textContent, 10) || 0, g = parseInt(goal.textContent, 10) || 0;
    const pct = g > 0 ? Math.min(100, t / g * 100) : 0;
    fill.style.transform = `scaleX(${pct / 100})`;
    bar.classList.toggle('full', g > 0 && t >= g);
    num.textContent = g > 0 ? `${t} / ${g}` : '';
    bar.setAttribute('aria-valuemax', String(g)); bar.setAttribute('aria-valuenow', String(t));
    bar.setAttribute('aria-label', G.t("Scudo: {0} su {1} punti", [t, g]));
  }
  const mo = new MutationObserver(paint);
  [total, goal].forEach(n => mo.observe(n, { childList: true, characterData: true, subtree: true }));
  paint();
})(window.SLC = window.SLC || {});
