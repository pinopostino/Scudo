/* Scudo, testi dei dati in inglese: con ?lang=en percorre le tabelle di js/data.js (fasi, carte, joker, missioni,
   storia, progressione, Atto II) e sostituisce ogni testo che ha una traduzione in js/i18n/en.js.
   Chiavi, id e numeri restano quelli di data.js: cambiano solo i valori di testo. L'italiano non passa di qui. */
(function (G) {
  if (G.lang !== 'en') return;
  const D = G.I18N.en, seen = new Set(), SKIP = { k: 1, id: 1, i: 1 };
  const walk = o => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    Object.keys(o).forEach(key => {
      const v = o[key];
      if (typeof v === 'string') { if (!SKIP[key] && Object.prototype.hasOwnProperty.call(D, v)) o[key] = D[v]; } else walk(v);
    });
  };
  ['PHASES', 'TURNS', 'TECH', 'DEFS', 'EDITIONS', 'JOKERS', 'STORY', 'FOES', 'PROG', 'ACT2', 'FOES2'].forEach(n => walk(G[n]));
})(window.SLC = window.SLC || {});
