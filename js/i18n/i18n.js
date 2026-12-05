/* Scudo, traduzioni senza build: lingua, G.t(chiave, valori) e le tabelle js/i18n/it.js ed en.js.
   G.lang          'it' (predefinita) oppure 'en': ?lang=it|en nell'indirizzo, altrimenti la scelta salvata in 'scudo-lang-v1'.
   G.t(k, v)       testo della chiave k nella lingua corrente; v è un array ({0}, {1}...) o un oggetto ({nome}).
                   Se manca la traduzione cade sull'italiano e poi sulla chiave. Le chiavi del codice sono il testo italiano
                   stesso, quindi l'italiano resta identico anche senza tabella.
   G.I18N.it / en  tabelle { chiave: testo }.   G.setLang(l) salva la scelta e ricarica la pagina. */
(function (G) {
  const KEY = 'scudo-lang-v1';
  let lang = 'it';
  try {
    const q = /[?&]lang=(it|en)(?:&|$)/.exec(location.search);
    if (q) lang = q[1];
    else if (localStorage.getItem(KEY) === 'en') lang = 'en';
  } catch (e) { /* senza localStorage resta l'italiano */ }
  G.lang = lang;
  G.I18N = G.I18N || {};
  G.I18N.it = G.I18N.it || {};
  G.I18N.en = G.I18N.en || {};
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
  G.t = (key, vars) => {
    let s = G.I18N[G.lang] && G.I18N[G.lang][key];
    if (s == null) s = G.I18N.it[key];
    if (s == null) s = key;
    return vars == null ? s : fill(s, vars);
  };
  G.setLang = l => {
    try { localStorage.setItem(KEY, l); } catch (e) { /* ignora */ }
    const u = new URL(location.href);
    u.searchParams.delete('lang');
    if (l === 'en') u.searchParams.set('lang', 'en');
    location.assign(u.toString());
  };
  document.documentElement.lang = lang;
})(window.SLC = window.SLC || {});
