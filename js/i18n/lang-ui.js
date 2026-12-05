/* Scudo, lingua: pulsante nella schermata del titolo e traduzione dei testi fissi di index.html.
   Con ?lang=en i testi statici (etichette, titolo, aria-label) passano dalla tabella inglese; il pulsante salva la scelta
   in 'scudo-lang-v1' e ricarica la pagina con o senza ?lang=en. */
(function (G) {
  const en = G.lang === 'en', D = G.I18N.en;
  document.documentElement.lang = G.lang;
  if (en) {
    const tr = s => { const t = s.trim(); return t && Object.prototype.hasOwnProperty.call(D, t) ? s.replace(t, D[t]) : s; };
    const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT, {
      acceptNode: n => /^(SCRIPT|STYLE|TITLE)$/.test(n.parentNode.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
    });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(n => { n.nodeValue = tr(n.nodeValue); });
    document.querySelectorAll('[aria-label],[title],[alt],[placeholder]').forEach(e => {
      ['aria-label', 'title', 'alt', 'placeholder'].forEach(a => { if (e.hasAttribute(a)) e.setAttribute(a, tr(e.getAttribute(a))); });
    });
  }
  // Sul titolo: il pulsante mostra la lingua in cui si passa (nel suo nome, come si usa).
  const b = G.titleButton('langBtn', en ? 'Italiano' : 'English', () => G.setLang(en ? 'it' : 'en'));
  if (b) { b.lang = en ? 'it' : 'en'; b.setAttribute('aria-label', en ? 'Cambia lingua: italiano' : 'Change language: English'); }
})(window.SLC);
