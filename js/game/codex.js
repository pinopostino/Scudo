/* Scudo 3.0: Archivio MITRE (collezione di tecniche e difese incontrate) e 25 obiettivi che insegnano.
   Si aggancia solo con G.bus (js/hooks.js). Chiave di salvataggio propria: 'scudo-codex-v1'.
   Spento in ?playtest; con ?autotest il tracciamento gira ma resta solo in memoria. */
(function (G) {
  const SEARCH = (typeof location !== 'undefined' && location.search) || '';
  if (/playtest/.test(SEARCH) || (G.prog && G.prog.playtest)) return;
  const AUTO = /autotest/.test(SEARCH);
  const KEY = 'scudo-codex-v1';
  const U = G.ui, calm = U.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- icone pixel 8x8 per gli obiettivi (oltre a quelle di G.ICONS) ---------- */
  const OWN = {
    star:   ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '.#....#.', '........'],
    trophy: ['########', '#.####.#', '#.####.#', '.######.', '..####..', '...##...', '..####..', '.######.'],
    chain:  ['.###....', '#...#...', '#...#...', '.####...', '...####.', '...#...#', '...#...#', '....###.'],
    book:   ['.######.', '#..#..##', '#.##.#.#', '#..#..##', '#.##.#.#', '#..#..##', '.######.', '........'],
    link:   ['..###...', '.#...#..', '.#.#.#..', '..###.#.', '....#.#.', '....#.#.', '.....##.', '........'],
    play:   ['.#......', '.###....', '.#####..', '.#######', '.#####..', '.###....', '.#......', '........'],
    heart:  ['.##..##.', '########', '########', '########', '.######.', '..####..', '...##...', '........'],
    coins:  ['..####..', '.#....#.', '#.####.#', '#.#..#.#', '#.####.#', '.#....#.', '..####..', '........'],
    ban:    ['..####..', '.#...##.', '#...#..#', '#..#...#', '#.#....#', '.##...#.', '..####..', '........'],
  };
  const rowsOf = k => OWN[k] || G.ICONS[k] || G.ICONS.shield;
  // Disegna un'icona 8x8 su un canvas (ridimensionato dal CSS, pixel netti). tone: colore pieno, di solito la palette del gioco.
  function icon(k, tone, cls) {
    const cv = document.createElement('canvas'), rows = rowsOf(k), c = cv.getContext('2d');
    cv.width = 10; cv.height = 10; cv.className = 'cxicon px' + (cls ? ' ' + cls : ''); cv.setAttribute('aria-hidden', 'true');
    c.fillStyle = 'rgba(0,0,0,.5)';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (rows[y][x] === '#') c.fillRect(x + 1, y + 2 > 9 ? 9 : y + 2, 1, 1);
    c.fillStyle = tone;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if (rows[y][x] === '#') c.fillRect(x + 1, y + 1, 1, 1);
    return cv;
  }

  /* ---------- obiettivi ---------- */
  const ACH = [
    { k: 'primo', n: G.t("Primo contatto"), i: 'eye', xp: 25, d: G.t("Incontra la tua prima tecnica dell'attaccante."), l: G.t("Conoscere le tecniche reali dell'avversario è il primo passo: il catalogo MITRE ATT&CK le descrive una per una.") },
    { k: 'primaWin', n: G.t("Primo server"), i: 'check', xp: 25, d: G.t("Vinci una missione."), l: G.t("Un attacco non va fermato dappertutto: basta spezzare la catena abbastanza volte prima che arrivi all'obiettivo.") },
    { k: 'presto', n: G.t("Catena spezzata presto"), i: 'chain', xp: 100, d: G.t("Blocca le fasi 1, 2 e 3 nella stessa missione."), l: G.t("Più si ferma presto l'attacco (Ricognizione, Armamento, Consegna), meno danni arrivano: è l'idea della Cyber Kill Chain.") },
    { k: 'profondita', n: G.t("Difesa in profondità"), i: 'wall', xp: 100, d: G.t("Ferma 3 ripieghi dell'attaccante in una missione."), l: G.t("Con più controlli indipendenti sulla stessa fase, se uno fallisce un altro regge: si chiama difesa in profondità.") },
    { k: 'ripiego', n: G.t("Piano B respinto"), i: 'arrows', xp: 40, d: G.t("Ferma un ripiego dell'attaccante."), l: G.t("Un avversario adattivo cambia tecnica quando la prima viene bloccata: una sola difesa per fase non basta.") },
    { k: 'doppia', n: G.t("Doppia barriera"), i: 'lock', xp: 40, d: G.t("Blocca una fase con due difese diverse."), l: G.t("Controlli diversi coprono limiti diversi: ciò che sfugge a uno può essere fermato dall'altro.") },
    { k: 'perfetta', n: G.t("Sette su sette"), i: 'trophy', xp: 125, d: G.t("Blocca tutte e 7 le fasi di una missione."), l: G.t("Una copertura completa è possibile solo conoscendo l'attaccante e bilanciando i controlli su tutta la catena.") },
    { k: 'nascere', n: G.t("Sul nascere"), i: 'radar', xp: 40, d: G.t("Vinci bloccando la fase 1, la Ricognizione."), l: G.t("Anche la ricognizione si può ostacolare: meno informazioni pubbliche e meno servizi esposti, meno bersagli.") },
    { k: 'ultima', n: G.t("Ultima linea"), i: 'door', xp: 50, d: G.t("Blocca la fase 7, l'Obiettivo, e vinci."), l: G.t("Anche quando tutto il resto è passato, backup isolati e controlli sull'uscita dei dati limitano il danno finale.") },
    { k: 'senzaRete', n: G.t("Senza rete"), i: 'ban', xp: 75, d: G.t("Vinci una missione senza analisi del SOC."), l: G.t("Senza visibilità si decide sulle probabilità: conoscere le abitudini dell'avversario (threat intelligence) rende il gioco possibile.") },
    { k: 'occhio', n: G.t("Occhio del SOC"), i: 'lens', xp: 50, d: G.t("Svela 10 tecniche con le analisi del SOC."), l: G.t("Il Security Operations Center vive di visibilità: vedere cosa sta succedendo è metà della difesa.") },
    { k: 'analista', n: G.t("Analista senior"), i: 'screen', xp: 100, d: G.t("Svela 30 tecniche con le analisi del SOC."), l: G.t("La visibilità costa tempo e risorse: i SOC reali scelgono con cura dove guardare.") },
    { k: 'rimonta', n: G.t("Ultima Resilienza"), i: 'heart', xp: 75, d: G.t("Vinci una missione con una sola Resilienza rimasta."), l: G.t("La resilienza è la capacità di reggere un colpo e rialzarsi: continuità operativa e piani di ripristino contano.") },
    { k: 'risparmio', n: G.t("Cassa piena"), i: 'coins', xp: 50, d: G.t("Vinci chiudendo con almeno 3 crediti avanzati."), l: G.t("La sicurezza è anche economia: spendere dove serve e non dove sembra, in proporzione al rischio.") },
    { k: 'elezioni', n: G.t("Notte delle elezioni"), i: 'flag', xp: 100, d: G.t("Vinci la missione 6 dell'Atto I."), l: G.t("Il sabotaggio di infrastrutture critiche mira alla fiducia pubblica: chi gestisce servizi essenziali deve proteggere anche l'integrità dei dati.") },
    { k: 'campagna', n: G.t("Campagna chiusa"), i: 'scudo', xp: 100, d: G.t("Vinci una campagna intera."), l: G.t("La sicurezza non è un evento ma un lavoro continuo: sei attacchi diversi richiedono sei risposte diverse.") },
    { k: 'zerotrust', n: G.t("Zero Trust"), i: 'key', xp: 150, d: G.t("Vinci una campagna con il mazzo Zero Trust."), l: G.t("Zero Trust: non fidarti di nessuno per default, verifica ogni accesso, assumi che la violazione sia già avvenuta.") },
    { k: 'veterano', n: G.t("Veterano"), i: 'star', xp: 75, d: G.t("Vinci 5 missioni in totale."), l: G.t("La pratica costruisce l'intuito: riconoscere i modelli ricorrenti è ciò che distingue un analista esperto.") },
    { k: 'tecniche10', n: G.t("Tassonomista"), i: 'list', xp: 50, d: G.t("Incontra 10 tecniche diverse."), l: G.t("ATT&CK dà un linguaggio comune: con gli stessi nomi e identificativi i team si capiscono e confrontano le minacce.") },
    { k: 'difese10', n: G.t("Arsenale"), i: 'crate', xp: 50, d: G.t("Schiera 10 difese diverse."), l: G.t("Ogni controllo ha un compito e un limite: nessuno basta da solo, per questo si combinano.") },
    { k: 'catenaCompleta', n: G.t("Kill chain completa"), i: 'steps', xp: 60, d: G.t("Incontra almeno una tecnica in ognuna delle 7 fasi."), l: G.t("Le 7 fasi della Cyber Kill Chain descrivono un attacco dall'inizio alla fine: ogni fase è un'occasione per fermarlo.") },
    { k: 'coll50', n: G.t("Collezionista"), i: 'grid', xp: 75, d: G.t("Completa il 50% dell'Archivio MITRE."), l: G.t("Ogni voce dell'Archivio è un pezzo di conoscenza reale sulle minacce: collezionarle è studiare.") },
    { k: 'coll100', n: G.t("Archivista"), i: 'book', xp: 150, d: G.t("Completa il 100% dell'Archivio MITRE."), l: G.t("Hai incontrato ogni tecnica e ogni difesa del catalogo: un buon difensore parte dalla conoscenza completa.") },
    { k: 'fonte', n: G.t("Alla fonte"), i: 'link', xp: 25, d: G.t("Apri la pagina ufficiale MITRE ATT&CK di una tecnica."), l: G.t("Le fonti primarie fanno la differenza: ATT&CK è pubblico e aggiornato dalla comunità.") },
    { k: 'replay', n: G.t("Moviola"), i: 'play', xp: 25, d: G.t("Rivedi una simulazione dall'Archivio."), l: G.t("Vedere come funziona un attacco o una difesa aiuta a ricordarlo meglio che leggerlo.") },
  ];

  /* ---------- stato ---------- */
  let S = { v: 1, t: [], d: [], a: {}, n: { scouts: 0, wins: 0 } };
  const load = () => {
    if (AUTO) return;
    try {
      const r = JSON.parse(localStorage.getItem(KEY));
      if (r && r.v === 1) S = { v: 1, t: Array.isArray(r.t) ? r.t.slice() : [], d: Array.isArray(r.d) ? r.d.slice() : [], a: Object.assign({}, r.a), n: Object.assign({ scouts: 0, wins: 0 }, r.n) };
    } catch (e) { /* archivio non leggibile: si riparte vuoti */ }
  };
  const save = () => { if (AUTO) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* non salvabile */ } };
  load();

  const allT = () => G.TECH.flat(), allD = () => Array.prototype.filter.call(G.DEFS, d => !d.duel);   // hook Scudo 3.0: le difese della Sfida a due non sono nell'Archivio
  const total = () => allT().length + allD().length;
  const seenCount = () => allT().filter(t => S.t.includes(t.k)).length + allD().filter(d => S.d.includes(d.k)).length;
  const pct = () => (total() ? Math.round(100 * seenCount() / total()) : 0);

  /* ---------- annunci (toast) ---------- */
  let toastBox = null;
  function toast(a) {
    if (!toastBox) { toastBox = document.createElement('div'); toastBox.id = 'cxToasts'; toastBox.setAttribute('role', 'status'); toastBox.setAttribute('aria-live', 'polite'); document.body.appendChild(toastBox); }
    const t = document.createElement('div');
    t.className = 'cxtoast';
    t.appendChild(icon(a.i, '#ffb000', 'cxbadge'));
    const tx = document.createElement('div'); tx.className = 'cxtx';
    tx.innerHTML = `<b>${G.t("Obiettivo sbloccato")}</b><span>${esc(a.n)}</span><em>${G.t("+{0} XP", [a.xp])}</em>`;
    t.appendChild(tx);
    toastBox.appendChild(t);
    while (toastBox.children.length > 3) toastBox.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), calm ? 0 : 400); }, 4200);
  }
  function stinger() {
    const A = G.audio;
    if (!A || A.stinger || !A.blip) return;
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => A.blip(f, .09, 'square', .12), i * 90));
  }
  function unlock(k) {
    if (S.a[k]) return;
    const a = ACH.find(x => x.k === k);
    if (!a) return;
    S.a[k] = Date.now(); save();
    if (G.prog && G.prog.addXp) G.prog.addXp(a.xp, 'Obiettivo: ' + a.n);
    toast(a); stinger();
    G.bus.emit('achievement', { k });
    if (root && !root.hidden) refresh(false);
  }

  /* ---------- tracciamento ---------- */
  let mis = { ok: [], fb: 0, dbl: false };
  const newMis = () => { mis = { ok: [], fb: 0, dbl: false }; };
  function check() {
    if (S.t.length) unlock('primo');
    if (S.t.length >= 10) unlock('tecniche10');
    if (S.d.length >= 10) unlock('difese10');
    if (G.TECH.every((l, p) => l.some(t => S.t.includes(t.k)) || !l.length)) unlock('catenaCompleta');
    if (pct() >= 50) unlock('coll50');
    if (pct() >= 100) unlock('coll100');
    if (S.n.scouts >= 10) unlock('occhio');
    if (S.n.scouts >= 30) unlock('analista');
    if (S.n.wins >= 5) unlock('veterano');
  }
  const markT = k => { if (G.T[k] && !S.t.includes(k)) { S.t.push(k); save(); return true; } return false; };
  const markD = k => { if (G.D[k] && !S.d.includes(k)) { S.d.push(k); save(); return true; } return false; };
  G.bus.on('run:start', newMis);
  G.bus.on('mission:start', newMis);
  // hook Scudo 3.0: la Sfida a due non tocca Archivio e obiettivi (niente XP fuori dalle campagne).
  const duel = () => !!(G.st.run && G.st.run.camp === 'duel');
  G.bus.on('tech:seen', e => { if (duel()) return; markT(e.k); check(); });
  G.bus.on('def:placed', e => { if (duel()) return; markD(e.k); check(); });
  G.bus.on('scout', () => { if (duel()) return; S.n.scouts++; save(); check(); });
  G.bus.on('phase', e => {
    if (duel()) return;
    (e.techs || []).forEach(markT); (e.byK || []).forEach(markD);
    if (e.fallbackStopped) { mis.fb++; unlock('ripiego'); if (mis.fb >= 3) unlock('profondita'); }
    if (e.ok && new Set(e.byK || []).size >= 2) unlock('doppia');
    check();
  });
  G.bus.on('mission:end', e => {
    if (e.camp === 'tutorial' || e.camp === 'academy' || e.camp === 'duel') return;   // il turno di prova, l'Accademia e la Sfida a due non assegnano obiettivi
    const r = e.result || [], okAt = p => r[p] === 'ok';
    if (!e.win) return;
    S.n.wins++; save();
    unlock('primaWin');
    if (okAt(0) && okAt(1) && okAt(2)) unlock('presto');
    if (e.blocked >= 7 || r.every(x => x === 'ok')) unlock('perfetta');
    if (okAt(0)) unlock('nascere');
    if (okAt(6)) unlock('ultima');
    if (!e.scouts) unlock('senzaRete');
    if (e.lives === 1) unlock('rimonta');
    if (e.credits >= 3) unlock('risparmio');
    if (e.camp === 'act1' && e.enc === 5) unlock('elezioni');
    check();
  });
  G.bus.on('campaign:end', e => {
    if (e.camp === 'tutorial' || e.camp === 'academy' || e.camp === 'duel') return;
    if (!e.win) return;
    unlock('campagna');
    if (e.run && e.run.prog && e.run.prog.deck === 'zerotrust') unlock('zerotrust');
  });

  /* ---------- schermata ---------- */
  let root = null, tab = 'tech', detail = null, built = false;
  function build() {
    root = document.createElement('div');
    root.id = 'codex'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', G.t("Archivio MITRE"));
    if (calm) root.classList.add('calm');
    root.innerHTML = `<div class="cxwrap">
      <header class="cxhead">
        <div class="cxtitle"><p class="kicker">${G.t("Enciclopedia")}</p><h2>${G.t("Archivio MITRE")}</h2><p class="cxsub">${G.t("le tecniche e le difese che hai visto")}</p></div>
        <button type="button" class="btn cxclose" id="cxClose" aria-label="${G.t("Chiudi l'Archivio")}">${G.t("‹ Indietro")}</button>
        <div class="cxprog"><div class="cxbar" id="cxBar"><i id="cxFill"></i></div><b id="cxPct">0%</b><span id="cxCnt"></span></div>
      </header>
      <div class="cxtabs" role="tablist">
        <button type="button" role="tab" data-tab="tech">${G.t("Tecniche")}</button>
        <button type="button" role="tab" data-tab="def">${G.t("Difese")}</button>
        <button type="button" role="tab" data-tab="ach">${G.t("Obiettivi")}</button>
      </div>
      <div class="cxbody" id="cxBody"></div>
    </div>
    <div class="cxdetail" id="cxDetail" hidden></div>`;
    document.body.appendChild(root);
    $('cxClose').addEventListener('click', close);
    root.querySelectorAll('.cxtabs button').forEach(b => b.addEventListener('click', () => { tab = b.dataset.tab; showTab(); }));
    root.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); if (!$('cxDetail').hidden) closeDetail(); else close(); } });
    $('cxDetail').addEventListener('click', e => { if (e.target === $('cxDetail')) closeDetail(); });
    built = true;
  }
  function tile(kind, key, unlocked, name, sub, ic, tone, lockSub) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cxtile ' + (unlocked ? 'on ' + tone : 'off'); b.dataset.key = key;
    b.appendChild(icon(ic, unlocked ? (tone === 'atk' ? '#ee4f3a' : '#e4ebec') : '#1d3447'));
    const s = document.createElement('span'); s.className = 'cxname'; s.textContent = unlocked ? name : '???'; b.appendChild(s);
    const q = document.createElement('small'); q.textContent = unlocked ? sub : (lockSub || G.t("Da scoprire")); b.appendChild(q);
    b.setAttribute('aria-label', unlocked ? name : (kind === 'ach' ? G.t("Obiettivo bloccato") : G.t("Voce bloccata")));
    b.addEventListener('click', () => openDetail(kind, key));
    return b;
  }
  function showTab() {
    root.querySelectorAll('.cxtabs button').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    const body = $('cxBody'); body.innerHTML = '';
    if (tab === 'tech') {
      G.TECH.forEach((list, p) => {
        if (!list.length) return;
        const sec = document.createElement('section'), got = list.filter(t => S.t.includes(t.k)).length;
        sec.innerHTML = `<h3><b>${G.t("Fase {0}", [p + 1])}</b> ${esc(G.PHASES[p])}<span>${got}/${list.length}</span></h3>`;
        const g = document.createElement('div'); g.className = 'cxgrid';
        list.forEach(t => g.appendChild(tile('tech', t.k, S.t.includes(t.k), G.t(t.pl), t.n, t.i, 'atk', G.t("Fase {0} · da scoprire", [p + 1]))));
        sec.appendChild(g); body.appendChild(sec);
      });
    } else if (tab === 'def') {
      const sec = document.createElement('section'), got = allD().filter(d => S.d.includes(d.k)).length;
      sec.innerHTML = `<h3><b>${G.t("Difese")}</b> ${G.t("controlli di sicurezza")}<span>${got}/${allD().length}</span></h3>`;
      const g = document.createElement('div'); g.className = 'cxgrid';
      allD().forEach(d => g.appendChild(tile('def', d.k, S.d.includes(d.k), d.n, `${d.x.length} ${d.x.length === 1 ? G.t("tecnica") : G.t("tecniche")}`, d.i, 'def', U.phasesText ? G.t("{0} · da scoprire", [U.phasesText([...new Set(d.x.map(k => G.T[k].p))].sort((a, b) => a - b))]) : null)));
      sec.appendChild(g); body.appendChild(sec);
    } else {
      const n = ACH.filter(a => S.a[a.k]).length, xp = ACH.filter(a => S.a[a.k]).reduce((s, a) => s + a.xp, 0);
      const sec = document.createElement('section');
      sec.innerHTML = `<h3><b>${G.t("Obiettivi")}</b> ${G.t("{0} XP guadagnati", [xp])}<span>${n}/${ACH.length}</span></h3>`;
      const g = document.createElement('div'); g.className = 'cxgrid ach';
      ACH.forEach(a => {
        const b = document.createElement('button'), on = !!S.a[a.k];
        b.type = 'button'; b.className = 'cxtile ach ' + (on ? 'on gold' : 'off'); b.dataset.key = a.k;
        b.appendChild(icon(a.i, on ? '#ffb000' : '#1d3447'));
        b.insertAdjacentHTML('beforeend', `<span class="cxname">${esc(a.n)}</span><small>${esc(a.d)}</small><em>${on ? G.t("Sbloccato") : '+' + a.xp + ' XP'}</em>`);
        b.addEventListener('click', () => openDetail('ach', a.k));
        g.appendChild(b);
      });
      sec.appendChild(g); body.appendChild(sec);
    }
    body.scrollTop = 0;
  }
  function paintHead(anim) {
    const p = pct(), fill = $('cxFill'), pc = $('cxPct');
    $('cxCnt').textContent = G.t("{0} di {1} voci", [seenCount(), total()]);
    fill.style.transform = 'scaleX(' + p / 100 + ')';
    if (anim && !calm) {
      fill.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(' + p / 100 + ')' }], { duration: 900, easing: 'cubic-bezier(.2,.8,.2,1)', delay: 150, fill: 'backwards' });
      const t0 = performance.now() + 150;
      (function step(now) {
        const f = Math.max(0, Math.min(1, (now - t0) / 900));
        pc.textContent = Math.round(p * (1 - Math.pow(1 - f, 3))) + '%';
        if (f < 1) requestAnimationFrame(step);
      })(performance.now());
    } else pc.textContent = p + '%';
    $('cxBar').setAttribute('aria-label', 'Completamento ' + p + '%');
  }
  function refresh(anim) { paintHead(anim); showTab(); }

  /* ---------- dettaglio ---------- */
  function techLink(t) { return 'https://attack.mitre.org/techniques/' + t.id.replace('.', '/') + '/'; }
  function openDetail(kind, key) {
    const box = $('cxDetail'); detail = { kind, key };
    let ic, tone, name, html = '', locked = false;
    if (kind === 'tech') {
      const t = G.T[key]; locked = !S.t.includes(key); ic = t.i; tone = '#ee4f3a'; name = t.n;
      if (!locked) {
        const cs = G.DEFS.filter(d => d.x.includes(t.k));
        html = `<p class="cxmeta"><a class="cxlink" href="${techLink(t)}" target="_blank" rel="noopener">${G.t("{0} · apri su MITRE ATT&amp;CK", [esc(t.id)])}</a> ${G.t("· Fase {0}, {1}", [t.p + 1, esc(G.PHASES[t.p])])}</p>
          <p><strong>${esc(G.t(t.pl))}</strong>. ${esc(t.d)}</p>
          <h4>${G.t("Cosa lo ferma")}</h4><ul class="cxchips">${cs.length ? cs.map(d => `<li>${esc(d.n)}</li>`).join('') : `<li>${G.t("Nessuna difesa del gioco")}</li>`}</ul>`;
      }
    } else if (kind === 'def') {
      const d = G.D[key]; locked = !S.d.includes(key); ic = d.i; tone = '#e4ebec'; name = d.n;
      if (!locked) {
        html = `<p>${esc(d.d)}</p><h4>${G.t("Cosa ferma")}</h4><ul class="cxchips">${d.x.map(k => `<li>${esc(G.T[k].n)} <small>${esc(G.T[k].id)}</small></li>`).join('')}</ul>
          ${d.lim ? `<h4>${G.t("Limite nella realtà")}</h4><p>${esc(d.lim)}</p>` : ''}`;
      }
    } else {
      const a = ACH.find(x => x.k === key); locked = !S.a[key]; ic = a.i; tone = locked ? '#1d3447' : '#ffb000'; name = a.n;
      html = `<p><strong>${esc(a.d)}</strong></p>` + (locked ? `<p class="cxhint">${G.t("Ricompensa: +{0} XP. La lezione si legge quando lo sblocchi.", [a.xp])}</p>` : `<h4>${G.t("Cosa insegna")}</h4><p>${esc(a.l)}</p><p class="cxhint">${G.t("+{0} XP guadagnati.", [a.xp])}</p>`);
      locked = false;
    }
    box.innerHTML = '';
    const sheet = document.createElement('div'); sheet.className = 'cxsheet ' + (kind === 'tech' ? 'atk' : kind === 'def' ? 'def' : 'gold');
    sheet.setAttribute('role', 'document');
    const top = document.createElement('div'); top.className = 'cxsh';
    top.appendChild(icon(ic, locked ? '#1d3447' : tone, 'big'));
    const h = document.createElement('div'); h.innerHTML = `<p class="kicker">${kind === 'tech' ? G.t("Tecnica dell'attaccante") : kind === 'def' ? G.t("Difesa") : G.t("Obiettivo")}</p><h3>${locked ? '???' : esc(name)}</h3>`;
    top.appendChild(h); sheet.appendChild(top);
    const bd = document.createElement('div'); bd.className = 'cxsb';
    bd.innerHTML = locked ? `<p>${kind === 'tech' ? G.t("Non hai ancora incontrato questa tecnica. Scoprila con l'analisi del SOC o quando la fase viene risolta in missione.") : G.t("Non hai ancora schierato questa difesa in una missione.")}</p>` : html;
    sheet.appendChild(bd);
    const acts = document.createElement('div'); acts.className = 'cxacts';
    if (!locked && kind !== 'ach') {
      const sim = document.createElement('button'); sim.type = 'button'; sim.className = 'btn primary'; sim.textContent = G.t("Rivedi la simulazione");
      sim.addEventListener('click', () => replay(kind, key)); acts.appendChild(sim);
    }
    const cl = document.createElement('button'); cl.type = 'button'; cl.className = 'btn'; cl.textContent = G.t("Indietro"); cl.addEventListener('click', closeDetail);
    acts.appendChild(cl); sheet.appendChild(acts);
    const ln = sheet.querySelector('.cxlink'); if (ln) ln.addEventListener('click', () => unlock('fonte'));
    box.appendChild(sheet); box.hidden = false;
    const f = sheet.querySelector('.btn'); if (f) f.focus({ preventScroll: true });
  }
  function closeDetail() { $('cxDetail').hidden = true; detail = null; }
  function replay(kind, key) {
    unlock('replay');
    root.hidden = true; closeDetail();
    const wasTitle = G.st && G.st.mode === 'title';
    if (kind === 'tech') G.game.simTech(key); else G.game.simDef(key);
    const cut = $('cut'); let n = 0;
    const iv = setInterval(() => {
      n++;
      if ((cut && cut.hidden) || n > 1500) {
        clearInterval(iv);
        if (wasTitle && G.cut && G.cut.title) G.cut.title();
        root.hidden = false; refresh(false);
      }
    }, 250);
  }

  /* ---------- apertura ---------- */
  function open(o) {
    if (!built) build();
    if (o && o.tab) tab = o.tab;
    root.hidden = false; closeDetail();
    refresh(true);
    const t = root.querySelector('.cxtabs button.on'); if (t) t.focus({ preventScroll: true });
  }
  function close() { if (root) { root.hidden = true; closeDetail(); } }

  G.codex = { open, close, achievements: ACH, seen: seenCount, total, pct, unlocked: () => ACH.filter(a => S.a[a.k]).length,
    mark: (kind, k) => { (kind === 'def' ? markD : markT)(k); check(); } };
  const addBtn = () => G.titleButton('codexBtn', G.t("Archivio MITRE"), () => open());
  G.bus.on('title', addBtn);
  addBtn();

  G.autoStops.codex = async t => {
    const tab0 = (SEARCH.match(/[?&]tab=(\w+)/) || [])[1];
    allT().slice(0, 9).forEach(x => markT(x.k)); allD().slice(0, 6).forEach(x => markD(x.k));
    ['primo', 'elezioni'].forEach(unlock);
    open({ tab: tab0 === 'ach' ? 'ach' : tab0 === 'def' ? 'def' : 'tech' });
    await t.sleep(1500);
    t.log(`CODEX ${seenCount()}/${total()}, obiettivi ${ACH.filter(a => S.a[a.k]).length}/${ACH.length}`);
  };
})(window.SLC);
