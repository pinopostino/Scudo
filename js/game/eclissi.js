/* Scudo, Operazione Eclissi (docs/design/12-eclissi.md): la modalità segreta in cui si gioca dall'altra parte.
   Si sblocca dal titolo scrivendo ECLISSI sulla tastiera, oppure con 7 tocchi rapidi sulla scritta del titolo. Parte un finto ransomware
   (solo una scena del gioco, sempre saltabile), poi il capo di Operazione Eclissi parla e il titolo diventa ECLISSI, con la musica cattiva.
   La campagna: le stesse sei città dell'Atto I, viste dall'attaccante. Le regole sono quelle dell'attaccante della Sfida a due
   (catena di sette tecniche, budget, fino a 2 riserve, 3 ban) contro la squadra di Scudo giocata dal computer (js/eclissi-cpu.js),
   che sceglie il mazzo e schiera le difese sul tavolo vero, una carta alla volta, mentre il giocatore guarda. Ogni città più difficile.
   Una città persa si riprova, senza perdere le altre. Progressi nella chiave nuova 'scudo-eclissi-v1'.
   Si aggancia da js/hooks.js e dai pezzi di G.duel.kit: la partita è una Sfida a due con M.net (come la Sfida online),
   G.bus 'turn' / 'phase' / 'scout' / 'mission:end' / 'title', G.titleButton, G.autoStops.eclissi; più G.titleArgs (cutscene.js) e A.mood (audio.js). */
(function (G) {
  const SEARCH = location.search, AUTO = /autotest/.test(SEARCH);
  if (/playtest/.test(SEARCH) || (G.prog && G.prog.playtest) || !G.duel || !G.duel.kit || !G.eclCpu || !G.eclFace || !G.campaign) return;
  const S = G.st, K = G.k, U = G.ui, A = G.audio, D = G.duel.kit, R = G.duelRules, CPU = G.eclCpu, F = G.eclFace;
  const $ = id => document.getElementById(id), esc = D.esc;
  const M = () => G.duel.state();
  const wait = ms => new Promise(r => setTimeout(r, AUTO ? Math.min(ms, 40) : ms));
  const NICK = G.t("Nodo 7");

  /* ---------- progressi ---------- */
  const KEY = 'scudo-eclissi-v1';
  let st = { unlocked: false, on: false, m: 0, done: 0, tries: 0 };
  if (!AUTO) try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* si riparte da zero */ }
  const save = () => { if (AUTO) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* senza memoria i progressi durano la sessione */ } };

  /* ---------- la storia ---------- */
  const foes = () => G.campaign.get('act1').foes;
  const PROLOGUE = () => [
    G.t("Non temere. I tuoi file stanno bene."),
    G.t("Ti osservo da sei settimane. Hai difeso Calvera meglio di chiunque altro."),
    G.t("Proprio per questo, da stanotte, lavori per me. Nome in codice: Nodo 7."),
    G.t("Sei città. Sei catene d'attacco. Questa volta le costruisci tu."),
  ];
  const MISS = () => [
    { brief: [G.t("Valdoria. L'acquedotto comunale."), G.t("Il Collettivo Nottola farà rumore. Tu porta l'attacco fino in fondo."), G.t("È solo una prova. Voglio vedere come ragioni.")],
      win: G.t("Pulito. Hai capito come si muove una catena.") },
    { brief: [G.t("San Brivio. L'ospedale civile."), G.t("La Banda Ryvex vuole il riscatto. A me interessa altro: quanto ci mettono a reagire."), G.t("Lascia la firma. Il cerchio nero.")],
      win: G.t("Il cerchio nero è sui loro schermi. Ora sanno che esistiamo.") },
    { brief: [G.t("Altamare. Il terminal petrolifero."), G.t("Il Sindacato Vorago ci paga in anticipo. Le password le ha comprate qualcun altro."), G.t("Entra da un accesso che tutti hanno dimenticato.")],
      win: G.t("Il denaro è arrivato. Prossima fermata: Lumera.") },
    { brief: [G.t("Lumera. La banca non la tocchiamo."), G.t("Passiamo dal fornitore: la porta di servizio resta sempre aperta."), G.t("Scudo comincia a vedere il cerchio. Bene.")],
      win: G.t("Il fornitore non se n'è nemmeno accorto.") },
    { brief: [G.t("Monteluce. La centrale elettrica."), G.t("Gru Cenerina ha pazienza. Tu ne avrai di più."), G.t("Adesso Scudo ti dà la caccia. Ha imparato da te.")],
      win: G.t("Monteluce è al buio. Manca una sola notte.") },
    { brief: [G.t("Rocca Ardenza. La notte delle elezioni."), G.t("Tutti gli attacchi di prima erano prove. Era per stanotte."), G.t("Dall'altra parte c'è Alba Ferri con tutta la squadra. Non sbagliare.")],
      win: G.t("Rocca Ardenza è al buio.") },
  ];
  const LOSE = () => [G.t("Ti hanno visto arrivare. Ricomponi la catena."), G.t("Un solo controllo al posto giusto. Studialo, poi riprova."), G.t("Scudo ha letto i tuoi indizi. Cambia strada.")];
  const FINALE = () => [
    G.t("Calvera stanotte non vede i risultati delle elezioni."),
    G.t("Ottimo lavoro, Nodo 7."),
    G.t("Ora sai dove si spezza una catena: in ogni punto in cui nessuno guarda."),
    G.t("Ad Alba Ferri serve qualcuno così. Torna a difendere."),
  ];
  const pickLose = () => { const l = LOSE(); return l[st.tries % l.length]; };

  /* ---------- livelli sopra il gioco ---------- */
  function layer(id, cls) {
    let el = $(id);
    if (!el) { el = document.createElement('section'); el.id = id; document.body.appendChild(el); }
    el.className = cls; el.hidden = false; el.innerHTML = '';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    return el;
  }
  const closeLayer = id => { const el = $(id); if (el) { el.hidden = true; el.innerHTML = ''; } };
  // Rumore video su un canvas 120x68: strisce colorate, più fitte con strength.
  function noise(c, t, strength) {
    let s = (Math.floor(t * 30) * 7 + 3) >>> 0; const r = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
    c.fillStyle = '#02060b'; c.fillRect(0, 0, 120, 68);
    for (let i = 0; i < 26 * strength; i++) { c.fillStyle = ['#ffb000', '#ee4f3a', '#183b59', '#e4ebec', '#a82c1c'][r() * 5 | 0]; c.fillRect(r() * 72 | 0, r() * 68 | 0, 12 + (r() * 84 | 0), 1 + (r() * 4 | 0)); }
  }
  // Lucchetto in pixel con l'eclissi al centro (24x24).
  function drawLock(cv, open) {
    const c = cv.getContext('2d'), P = (col, x, y, w, h) => { c.fillStyle = col; c.fillRect(x, y, w || 1, h || 1); };
    c.clearRect(0, 0, 24, 24);
    const y0 = open ? 0 : 2;
    P('#93aab8', 7, y0 + 2, 10, 2); P('#93aab8', 6, y0 + 3, 2, 7); P('#93aab8', 16, y0 + 3 + (open ? -2 : 0), 2, open ? 5 : 7);
    P('#ee4f3a', 3, 10, 18, 13); P('#a82c1c', 3, 20, 18, 3); P('#ffb000', 4, 11, 16, 1);
    P('#ffb000', 10, 13, 4, 7); P('#02060b', 11, 14, 3, 5); P('#ffb000', 11, 14, 1, 1);
  }

  /* ---------- tema del titolo ---------- */
  let saved = null;
  function theme(on) {
    document.body.toggleAttribute('data-eclissi', on);
    G.titleArgs = on ? () => ({ k: 1, dark: true }) : null;
    A.mood(on ? 'eclissi' : '');
    const box = $('cutTitle'); if (!box) return;
    const q = s => box.querySelector(s);
    if (!saved) saved = { kicker: q('.kicker').textContent, logo: q('.biglogo').textContent, tag: q('.tagline').textContent, who: q('.whoami').textContent };
    q('.kicker').textContent = on ? G.t("Modalità segreta") : G.t(saved.kicker);
    q('.biglogo').textContent = on ? G.t("Eclissi") : G.t(saved.logo);
    q('.biglogo').dataset.text = q('.biglogo').textContent;
    q('.tagline').textContent = on ? G.t("Sei città. Sei catene. Le costruisci tu.") : G.t(saved.tag);
    q('.whoami').textContent = on ? G.t("Lavori per Operazione Eclissi. Nome in codice: Nodo 7.") : G.t(saved.who);
    titleButtons();
  }
  function titleButtons() {
    const box = $('cutTitle'); if (!box) return;
    let row = $('eclMain');
    if (!row) {
      row = document.createElement('div'); row.className = 'btns titlemain eclmain'; row.id = 'eclMain';
      row.innerHTML = `<button class="btn primary" id="eclGo" type="button"></button><button class="btn" id="eclHow" type="button">${G.t("Come si attacca")}</button>
        <button class="btn" id="eclMus" type="button"></button><button class="btn" id="eclBack" type="button">${G.t("Torna a Scudo")}</button>`;
      box.querySelector('.titlemain').after(row);
      $('eclGo').addEventListener('click', () => { A.blip(160, .1, 'sawtooth', .05); startOp(); });
      $('eclHow').addEventListener('click', howTo);
      $('eclMus').addEventListener('click', () => { $('musBtn').click(); titleButtons(); });
      $('eclBack').addEventListener('click', () => { st.on = false; save(); A.stinger('glitch'); theme(false); G.game.title(); });
    }
    const city = foes()[st.m] ? foes()[st.m].city : '';
    $('eclGo').textContent = st.done && !st.m ? G.t("Rigioca l'operazione") : st.m ? G.t("Continua · {0}", [city]) : G.t("Inizia l'operazione");
    $('eclMus').textContent = A.isMusic() ? G.t("Musica attiva") : G.t("Musica spenta");
    const back = $('eclBtn'); if (back) back.hidden = !st.unlocked;
  }
  // Dal titolo di Scudo si torna all'operazione senza riscrivere il codice (pulsante in «Altro», solo dopo lo sblocco).
  G.titleButton('eclBtn', G.t("Operazione Eclissi"), () => { if (G.menu) G.menu.closeAltro(); st.on = true; save(); A.stinger('glitch'); theme(true); G.game.title(); }, { hidden: !st.unlocked });
  G.bus.on('title', () => { titleButtons(); stopPlay(); });
  if (st.on) theme(true);

  function howTo() {
    U.modal(`<p class="kicker">${G.t("Operazione Eclissi")}</p><h2>${G.t("Come si attacca")}</h2>
      <ul class="rules">
        <li><strong>${G.t("Costruisci.")}</strong> ${G.t("Scegli una tecnica per ognuna delle sette fasi, in ordine: ogni scelta apre solo alcune tecniche nella fase dopo. Hai {0} punti di budget e puoi aggiungere fino a {1} riserve.", [G.DUEL.budget, G.DUEL.maxRes])}</li>
        <li><strong>${G.t("Bandisci.")}</strong> ${G.t("Togli {0} difese a Scudo: se le bandisci tutte quelle che fermano una tua tecnica, quella fase è imparabile.", [G.DUEL.bans])}</li>
        <li><strong>${G.t("Guarda.")}</strong> ${G.t("La squadra di Scudo legge gli indizi, sceglie 10 difese e le schiera sul tavolo, turno dopo turno.")}</li>
        <li><strong>${G.t("Vinci.")}</strong> ${G.t("La città è tua se Scudo non blocca la fase 7 più un'altra fase e non blocca {0} fasi in tutto.", [G.DUEL.winBlocks])}</li>
        <li><strong>${G.t("Riprova.")}</strong> ${G.t("Una città persa si rigioca. Scudo diventa più bravo a ogni città.")}</li>
      </ul>`, [{ label: G.t("Chiudi"), primary: true, fn: U.closeModal }], { dismiss: true });
  }

  /* ---------- il codice segreto ---------- */
  let unlocking = false;
  const onTitle = () => S.mode === 'title' && !unlocking && !document.querySelector('#modal:not([hidden]), #story:not([hidden]), #altro:not([hidden]), #duel:not([hidden])');
  if (!AUTO) {
    let typed = '';
    document.addEventListener('keydown', e => {
      if (!onTitle() || e.key.length !== 1 || e.target.closest('input, textarea')) { if (S.mode !== 'title') typed = ''; return; }
      typed = (typed + e.key.toLowerCase()).slice(-7);
      if (typed === 'eclissi') { typed = ''; unlock(); }
    });
    // Sul telefono: 7 tocchi sulla scritta del titolo, ognuno entro un secondo e mezzo dal precedente.
    let taps = 0, last = 0;
    document.addEventListener('click', e => {
      if (!e.target.closest('#cutTitle .biglogo') || !onTitle()) return;
      const now = performance.now(); taps = now - last < 1500 ? taps + 1 : 1; last = now;
      if (taps >= 3) A.blip(120 + taps * 25, .05, 'sawtooth', .03);
      if (taps >= 7) { taps = 0; unlock(); }
    });
  }
  async function unlock() {
    if (unlocking) return;
    if (st.on) { A.stinger('glitch'); return; }
    unlocking = true;
    try {
      st.unlocked = true; save();
      await ransom();
      st.on = true; save();
      theme(true);
      if (!A.isMusic() && !AUTO) $('musBtn').click();
      G.game.title();
      titleButtons();
    } finally { unlocking = false; }
  }

  /* ---------- il finto ransomware ---------- */
  const FILES = ['scudo/difese/firewall.cfg', 'scudo/squadra/alba_ferri.png', 'scudo/soc/turni_notte.xlsx', 'scudo/catena/kill_chain.dat', 'calvera/reti/mappa.map', 'calvera/elezioni/seggi.db', 'scudo/carte/mazzo.deck', 'scudo/ponte/telefono_rosso.wav'];
  function ransom() {
    return new Promise(resolve => {
      const L = layer('eclRansom', 'erx');
      L.setAttribute('aria-label', G.t("Operazione Eclissi"));
      L.innerHTML = `<canvas class="erxnoise" width="120" height="68" aria-hidden="true"></canvas>
        <div class="erxwin" hidden>
          <div class="erxbar"><i></i><i></i><i></i><span>ECLISSI-LOCKER · v7.0</span></div>
          <div class="erxbody"><canvas class="erxlock" width="24" height="24" aria-hidden="true"></canvas>
            <div class="erxmain"><h2 class="erxh">${G.t("IL TUO SCUDO È STATO CIFRATO")}</h2>
              <p class="erxsub">${G.t("Tutte le difese di Calvera sono passate sotto il nostro controllo.")}</p>
              <ol class="erxfiles"></ol>
              <div class="erxprog" aria-hidden="true"><i></i></div>
              <p class="erxtime">${G.t("Tempo rimasto")} <b>06:59:59</b></p></div></div>
          <p class="erxnote">${G.t("È solo una scena del gioco: nessun file è stato toccato.")}</p>
        </div>
        <div class="erxtalk" hidden></div>
        <button class="btn small erxskip" type="button">${G.t("Salta")}</button>`;
      const cv = L.querySelector('.erxnoise'), c = cv.getContext('2d'), win = L.querySelector('.erxwin'), files = L.querySelector('.erxfiles');
      const prog = L.querySelector('.erxprog i'), time = L.querySelector('.erxtime b'), talk = L.querySelector('.erxtalk');
      drawLock(L.querySelector('.erxlock'), true);
      const logo = document.querySelector('#cutTitle .biglogo'), cutBox = $('cut');
      const timers = new Set(); let raf = 0, ended = false, noiseOn = 0, t0 = performance.now();
      const after = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); if (!ended) fn(); }, AUTO ? 0 : ms); timers.add(id); return id; };
      const end = () => {
        if (ended) return; ended = true;
        timers.forEach(id => { clearTimeout(id); clearInterval(id); }); cancelAnimationFrame(raf);
        if (cutBox) cutBox.classList.remove('eclfreeze');
        if (logo) logo.classList.remove('eclscramble');
        A.stinger('lock');
        if (U.calm || AUTO) { closeLayer('eclRansom'); return resolve(); }
        L.classList.add('flash');
        setTimeout(() => { closeLayer('eclRansom'); resolve(); }, 420);
      };
      L.querySelector('.erxskip').addEventListener('click', end);
      const addFile = i => {
        const li = document.createElement('li'); li.innerHTML = `<span>${FILES[i]}</span><b>${G.t("cifrato")}</b>`; files.appendChild(li);
        prog.style.transform = `scaleX(${(i + 1) / FILES.length})`;
        A.blip(220 - i * 12, .05, 'square', .03);
      };
      // ultimo atto: il capo parla
      const speak = () => {
        win.classList.add('out');
        after(() => {
          win.hidden = true; talk.hidden = false; noiseOn = .25;
          const T = F.talker(talk, { cls: 'big', role: G.t("capo di Operazione Eclissi"), glitch: .7 });
          T.say(PROLOGUE(), { last: G.t("entrare") }).then(() => {
            const stamp = document.createElement('p'); stamp.className = 'erxstamp'; stamp.textContent = G.t("OPERAZIONE ECLISSI ATTIVATA"); talk.appendChild(stamp);
            A.stinger('lock');
            after(end, 1400);
          });
        }, U.calm ? 0 : 380);
      };
      if (U.calm || AUTO) {
        L.classList.add('dark'); cv.hidden = true; win.hidden = false; FILES.forEach((_, i) => addFile(i)); prog.style.transform = 'scaleX(1)';
        after(speak, AUTO ? 0 : 2600);
        return;
      }
      // 1. il titolo si blocca e la musica rallenta come un nastro
      if (A.isMusic()) { A.stinger('tapestop'); $('musBtn').click(); }
      else A.stinger('tapestop');
      if (cutBox) cutBox.classList.add('eclfreeze');
      // 2. disturbo e la scritta SCUDO che si corrompe in ECLISSI
      after(() => {
        noiseOn = .9; A.stinger('glitch');
        const loop = ms => { if (ended) return; if (noiseOn) { noise(c, (ms - t0) / 1000, noiseOn); cv.style.opacity = Math.min(.8, noiseOn * .75); } raf = requestAnimationFrame(loop); };
        raf = requestAnimationFrame(loop);
        if (logo) {
          logo.classList.add('eclscramble');
          const from = logo.textContent, to = G.t("Eclissi"), GL = '#%&@?/<>01█▓';
          let k = 0;
          const id = setInterval(() => {
            k++;
            const n = Math.min(to.length, Math.floor(k / 2));
            logo.textContent = to.slice(0, n) + Array.from({ length: Math.max(0, Math.max(from.length, to.length) - n) }, () => GL[Math.random() * GL.length | 0]).join('');
            logo.dataset.text = logo.textContent;
            if (k % 3 === 0) A.blip(80 + Math.random() * 60, .03, 'square', .02);
            if (n >= to.length) { clearInterval(id); logo.textContent = to; logo.dataset.text = to; }
          }, 70);
          timers.add(id);
        }
      }, 650);
      // 3. la finestra del ransomware, i file che si cifrano uno a uno, il conto alla rovescia
      after(() => {
        noiseOn = .45; win.hidden = false; L.classList.add('dark'); A.stinger('lock');
        let sec = 7 * 3600 - 1;
        const tick = setInterval(() => { sec = Math.max(0, sec - 37 - (Math.random() * 90 | 0)); time.textContent = [sec / 3600 | 0, (sec / 60 | 0) % 60, sec % 60].map(x => String(x).padStart(2, '0')).join(':'); }, 60);
        timers.add(tick);
        FILES.forEach((_, i) => after(() => addFile(i), 700 + i * 380));
        after(() => { drawLock(L.querySelector('.erxlock'), false); A.stinger('lock'); win.classList.add('locked'); }, 700 + FILES.length * 380 + 200);
        after(() => { win.classList.add('glitch'); A.stinger('glitch'); noiseOn = .8; }, 700 + FILES.length * 380 + 1300);
        after(speak, 700 + FILES.length * 380 + 1900);
      }, 2300);
    });
  }

  /* ---------- scene parlate: sfondo animato e capo che parla ---------- */
  // bgs = una funzione di disegno per battuta (c, t); l'ultima resta per le battute dopo.
  function talkScene(o) {
    return new Promise(resolve => {
      const L = layer('eclScene', 'escene' + (o.cls ? ' ' + o.cls : ''));
      L.setAttribute('aria-label', o.title || G.t("Operazione Eclissi"));
      L.innerHTML = `<div class="eshead"><p class="kicker">${o.kicker || ''}</p><h2>${o.title || ''}</h2></div>
        <div class="esstage"><canvas class="esbg" width="192" height="108" aria-hidden="true"></canvas><i class="esvig" aria-hidden="true"></i></div>
        <div class="estalk"></div><div class="esfoot"></div>
        <button class="btn small esskip" type="button">${G.t("Salta")}</button>`;
      const cv = L.querySelector('.esbg'), c = cv.getContext('2d');
      let bi = 0, raf = 0, ended = false;
      const t0 = performance.now();
      const draw = ms => { if (ended) return; const fn = o.bgs[Math.min(bi, o.bgs.length - 1)]; try { fn(c, U.calm ? 2 : (ms - t0) / 1000); } catch (e) { /* scena mancante */ } if (!U.calm) raf = requestAnimationFrame(draw); };
      draw(performance.now());
      const T = F.talker(L.querySelector('.estalk'), { role: o.role || G.t("canale cifrato") });
      const finish = () => {
        if (ended) return; ended = true; cancelAnimationFrame(raf); T.stop();
        closeLayer('eclScene'); resolve();
      };
      L.querySelector('.esskip').addEventListener('click', finish);
      // Ogni battuta può cambiare lo sfondo: si segue il testo mostrato.
      const lines = o.lines;
      const obs = new MutationObserver(() => { const txt = T.box.querySelector('.etline').textContent; const n = lines.findIndex(l => l.startsWith(txt.slice(0, 12)) && txt.length); if (n >= 0 && n !== bi) { bi = n; cv.classList.remove('swap'); void cv.offsetWidth; cv.classList.add('swap'); if (U.calm) draw(performance.now()); } });
      obs.observe(T.box.querySelector('.etline'), { childList: true, characterData: true, subtree: true });
      L.addEventListener('click', e => { if (!e.target.closest('button') && !e.target.closest('.etalk')) T.box.click(); });
      T.say(lines, { last: o.last }).then(() => {
        obs.disconnect();
        if (AUTO || !o.button) return finish();
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn primary'; b.textContent = o.button;
        b.addEventListener('click', () => { A.blip(160, .1, 'sawtooth', .05); finish(); });
        L.querySelector('.esfoot').appendChild(b); b.focus({ preventScroll: true });
      });
    });
  }
  const mapBg = (i, res) => (c, t) => G.scenes.calvera(c, t, { res, cur: i, k: Math.min(1, res.length / 6) });
  const cityBg = foe => (c, t) => G.scenes[foe.scene](c, t, foe.scene === 'rocca' ? { k: 1, dark: true } : {});
  const conquered = n => Array.from({ length: n }, () => false);   // in S.calvera false = città caduta (crepa rossa)

  /* ---------- una città ---------- */
  let play = null;   // { i, mt, cpu, tok, after }
  const alive = tok => play && play.tok === tok;
  async function startOp() {
    if (st.done && !st.m) { st.done = 0; save(); }
    G.cut.closeTitle();
    A.track('cut');
    if (!A.isMusic() && !AUTO) $('musBtn').click();
    mission(st.m);
  }
  async function mission(i, retry) {
    // ?autotest: dopo due sconfitte nella stessa città Scudo gioca alla cieca, così la prova arriva sempre al finale.
    const foe = foes()[i], ms = MISS()[i], lv = AUTO && st.tries >= 2 ? { q: 0, scouts: 0 } : CPU.level(i), tok = {};
    play = { i, tok, cpu: null, mt: null, after: '' };
    S.mode = 'cut';
    if (!retry) await talkScene({
      kicker: G.t("Bersaglio {0} di {1}", [i + 1, 6]), title: `${foe.city} · ${foe.site}`, cls: 'ebrief',
      bgs: [mapBg(i, conquered(i)), cityBg(foe)], lines: ms.brief, button: G.t("Prepara l'attacco"), last: G.t("chiudere"),
    });
    if (!alive(tok)) return;
    const mt = D.newMatch([NICK, G.t("Scudo")], ['eclissi', 'scudo']);
    mt.first = 0; mt.label = G.t("Operazione Eclissi · {0}", [foe.city]); mt.net = api; mt.ecl = i;
    play.mt = mt;
    D.set(mt);
    document.body.dataset.eclplay = '1';
    await D.builder();
    if (!alive(tok) || M() !== mt) return;
    const rng = Math.random, bel = CPU.beliefs(mt.chain, lv.q, rng);
    play.cpu = { lv, bel, deck: CPU.deck(mt.res, mt.bans, bel, rng), scouts: lv.scouts };
    await deckScene(mt);
    if (!alive(tok)) return;
    G.campaign.register(D.CAMP, { foes: [D.foeOf0()], city: [G.campaign.get('act1').city[i].slice()], story: {} });
    G.game.newRun({ camp: D.CAMP, neutral: true, ephemeral: true });
  }
  // Scudo «legge gli indizi»: dieci dorsi blu che arrivano uno alla volta. Il mazzo vero resta nascosto, come nella Sfida a due.
  function deckScene(mt) {
    return new Promise(res => {
      const L = layer('eclScene', 'escene edeck');
      D.closePanel();   // la costruzione dell'attacco resta sotto, finché il tavolo non è pronto
      L.innerHTML = `<div class="eshead"><p class="kicker">${G.t("Scudo · squadra nazionale di risposta")}</p><h2>${G.t("Scudo legge gli indizi del tuo attacco")}</h2></div>
        <canvas class="edemb" data-emb="scudo" width="16" height="16" aria-hidden="true"></canvas>
        <p class="eddesc">${G.t("Alba Ferri e la sua squadra scelgono 10 difese. Le hai tolto: {0}.", [mt.bans.map(k => esc(G.D[k].n)).join(', ')])}</p>
        <div class="edbacks" aria-hidden="true"></div><p class="odots" aria-hidden="true"><i></i><i></i><i></i></p>`;
      G.drawEmblem(L.querySelector('.edemb').getContext('2d'), 'scudo');
      const row = L.querySelector('.edbacks');
      for (let k = 0; k < G.DUEL.deck; k++) setTimeout(() => { const b = U.blueBack(); b.style.setProperty('--i', k); row.appendChild(b); A.blip(400 + k * 30, .04, 'triangle', .03); }, AUTO ? 0 : 300 + k * 170);
      setTimeout(res, AUTO ? 10 : 300 + G.DUEL.deck * 170 + 700);
    });
  }
  // Il «dispositivo» dell'altro: la sfida chiama questi agganci come per la Sfida online.
  const api = {
    clock() {},
    intro: async () => {
      D.setupRun(); D.skipCut();
      const foe = foes()[play.i], f = G.campaign.get(D.CAMP).foes[0];
      Object.assign(f, { city: foe.city, site: foe.site, scene: foe.scene, tag: G.t("Operazione Eclissi") });
    },
    roundEnd(last) { if (play) roundEnd(last); },
    afterRound: () => afterRound(),
  };
  // Il mazzo di Scudo si sceglie da solo, sotto la scena dei dorsi.
  const openPrep = K.openPrep;
  K.openPrep = function () {
    openPrep.apply(this, arguments);
    if (!playing()) return;
    setTimeout(() => {
      if (!playing() || S.mode !== 'prep') return;
      const want = play.cpu.deck, keys = R.deckFill(S.run.coll.map(c => c.d.k), want.filter(k => S.run.coll.some(c => c.d.k === k)), Math.random);
      S.prepSel.clear(); S.run.coll.forEach(c => { if (keys.includes(c.d.k) && S.prepSel.size < keys.length) S.prepSel.add(c); });
      const go = $('prepGo'); if (go) { go.disabled = false; go.click(); }
    }, 0);
  };
  const playing = () => !!(play && play.cpu && M() && M() === play.mt && S.run && S.run.camp === D.CAMP);

  /* ---------- sul tavolo: la squadra di Scudo gioca, tu guardi ---------- */
  let hud = null;
  function openHud(mt) {
    let h = $('eclHud');
    if (!h) { h = document.createElement('aside'); h.id = 'eclHud'; h.className = 'ehud'; document.body.appendChild(h); }
    h.hidden = false;
    h.innerHTML = `<div class="ehface"></div><ol class="ehchain" aria-label="${G.t("La tua catena")}">${mt.chain.map((k, p) => `<li data-p="${p}" title="${esc(G.T[k].n)}"><b>${p + 1}</b>${U.mini(G.T[k].i, G.T[k].n)}${mt.res[p] ? '<i class="ehres">2</i>' : ''}</li>`).join('')}</ol>`;
    const T = F.talker(h.querySelector('.ehface'), { cls: 'mini', role: G.t("ti guarda") });
    hud = { el: h, T, say: (text, mouth) => T.say([text], { auto: true, hold: 2600, end: mouth == null ? 0 : mouth, quiet: true }) };
    const shield = document.createElement('div'); shield.id = 'eclShield'; shield.className = 'eshield'; shield.setAttribute('aria-hidden', 'true');
    document.body.appendChild(shield);
    return hud;
  }
  function stopPlay() {
    const h = $('eclHud'); if (h) { h.hidden = true; h.innerHTML = ''; }
    const s = $('eclShield'); if (s) s.remove();
    hud = null;
    delete document.body.dataset.eclplay;
    if (play && S.mode === 'title') play = null;
  }
  const stillOn = (tok, t) => playing() && play.tok === tok && S.enc && S.enc.turn === t && S.mode === 'plan';
  G.bus.on('mission:start', e => {
    if (e.camp !== D.CAMP || !playing()) return;
    e.notes.length = 0;
  });
  G.bus.on('turn', ({ t }) => { if (playing()) cpuTurn(t, play.tok); });
  async function cpuTurn(t, tok) {
    // la scena dei dorsi resta finché il tavolo non è pronto
    if (t === 0) {
      while (!K.el.arena || K.el.arena.hidden) { await wait(80); if (!playing()) return; }
      closeLayer('eclScene');
      openHud(play.mt);
      hud.say(G.t("Guardali. Non sanno ancora cosa li aspetta."));
    }
    const ph = G.TURNS[t].ph;
    await wait(t === 0 ? 1600 : 1100);
    if (!stillOn(tok, t)) return;
    hud.say(G.t("Turno {0}: Scudo difende le fasi {1}-{2}.", [t + 1, ph[0] + 1, ph[ph.length - 1] + 1]), 1);
    hudNow(ph);
    await wait(900);
    // analisi del SOC sulle carte più avanzate ancora coperte
    for (const p of CPU.scouts(ph, S.enc.revealed, play.cpu.scouts)) {
      if (!stillOn(tok, t)) return;
      play.cpu.scouts--;
      K.cols[p].red.click();
      hud.say(G.t("Scudo analizza la tua fase {0}.", [p + 1]), 2);
      hudMark(p, 'seen');
      await wait(1200);
    }
    if (!stillOn(tok, t)) return;
    const hand = [...K.el.hand.children].filter(s => s._c && !s._off).map((s, id) => ({ id, k: s._c.d.k, cost: K.slotCost(s), el: s }));
    const know = S.enc.chain.map((x, p) => (S.enc.revealed[p] ? x.k : play.cpu.bel[p]));
    const res = {}; Object.keys(play.mt.res).forEach(p => { res[p] = true; });
    const mv = CPU.moves({ hand, credits: S.enc.credits, phases: ph, result: S.enc.result, placed: S.enc.placed.map(a => a.map(s => s._c.d.k)), know, res });
    for (const m of mv) {
      if (!stillOn(tok, t)) return;
      const s = hand[m.id].el;
      if (!s.isConnected || s._at !== null) continue;
      if (S.sel !== s) s.click();
      await wait(560);
      if (!stillOn(tok, t)) return;
      K.dropOn(m.p);
      await wait(820);
    }
    if (!stillOn(tok, t)) return;
    if (!mv.length) hud.say(G.t("Niente da schierare. Stanno tirando a indovinare."), 's');
    await wait(mv.length ? 700 : 1500);
    if (!stillOn(tok, t)) return;
    K.el.advanceBtn.classList.add('eclpress');
    setTimeout(() => K.el.advanceBtn.classList.remove('eclpress'), 300);
    U.closeModal(); K.advance();
  }
  function hudNow(ph) { if (!hud) return; hud.el.querySelectorAll('.ehchain li').forEach(li => li.classList.toggle('now', ph.includes(+li.dataset.p) && !li.classList.contains('ok') && !li.classList.contains('ko'))); }
  function hudMark(p, cls) {
    if (!hud) return;
    const li = hud.el.querySelector(`.ehchain li[data-p="${p}"]`); if (!li) return;
    li.classList.remove('now'); li.classList.add(cls);
    if (cls !== 'seen') { li.classList.remove('hit'); void li.offsetWidth; li.classList.add('hit'); }
  }
  G.bus.on('phase', e => {
    if (!playing() || !hud) return;
    hudMark(e.p, e.ok ? 'ok' : 'ko');
    const OK = [G.t("Fase {0}: ci hanno visto."), G.t("Fase {0} bloccata. Interessante."), G.t("Hanno trovato la fase {0}.")], KO = [G.t("Fase {0} passata."), G.t("Nessuno guarda la fase {0}."), G.t("Fase {0}: avanti.")];
    const list = e.ok ? OK : KO;
    hud.say(list[(e.p + S.enc.turn) % list.length].replace('{0}', e.p + 1), e.ok ? 0 : 's');
    if (!e.ok) G.fx.burst(hud.el.querySelector(`.ehchain li[data-p="${e.p}"]`), { colors: ['#ee4f3a', '#ffb000'], n: 8, speed: 140 });
    if (e.p === 6 && !e.ok) A.stinger('blackout');
  });
  G.bus.on('tech:seen', e => { if (playing() && e.how !== 'scout') hudMark(e.p, 'seen'); });

  /* ---------- fine della città ---------- */
  async function roundEnd(last) {
    const tok = play.tok;
    await wait(1500);
    if (!alive(tok)) return;
    const won = !last.defWon, i = play.i, foe = foes()[i], mt = play.mt;
    stopPlay(); document.body.dataset.eclplay = '1';
    const L = layer('eclScene', 'escene eres ' + (won ? 'win' : 'lose'));
    const n = R.blockedCount(last.result);
    const lines = G.PHASES.map((ph, p) => {
      const l = (last.log || []).find(x => x.p === p), k = mt.chain[p];
      const stt = !l ? G.t("non giocata") : l.ok ? G.t("bloccata da {0}", [(l.byK || []).map(x => G.D[x] ? G.D[x].n : x).join(' + ')]) : G.t("passata");
      return `<li class="${l && l.ok ? 'ok' : l ? 'ko' : ''}" style="--i:${p}"><b>${p + 1}</b><span class="dri">${U.mini(G.T[k].i, G.T[k].n)}</span><span>${esc(G.T[k].n)}${mt.res[p] ? ` <em>${G.t("riserva: {0}", [esc(G.T[mt.res[p]].n)])}</em>` : ''}</span><small>${stt}</small></li>`;
    }).join('');
    const last6 = i === 5;
    L.innerHTML = `<div class="eshead"><p class="kicker">${G.t("Bersaglio {0} di {1}", [i + 1, 6])} · ${esc(foe.city)}</p><h2>${won ? G.t("{0} è al buio", [esc(foe.city)]) : G.t("Scudo ti ha fermato a {0}", [esc(foe.city)])}</h2></div>
      <div class="esstage"><canvas class="esbg" width="192" height="108" aria-hidden="true"></canvas><b class="esstamp">${won ? G.t("CITTÀ AL BUIO") : G.t("TRACCIATO")}</b></div>
      <p class="dcountline">${G.t("Fasi bloccate da Scudo: {0} · fase 7 {1}", [n, last.result[6] === 'ok' ? G.t("fermata") : G.t("passata")])}</p>
      <div class="estalk"></div>
      <details class="esdetails"${won ? '' : ' open'}><summary>${G.t("La tua catena, fase per fase")}</summary><ol class="dreveal">${lines}</ol></details>
      <div class="esfoot">${won ? `<button class="btn" id="eclToTitle" type="button">${G.t("Torna al titolo")}</button><button class="btn primary" id="eclNext" type="button">${last6 ? G.t("Il finale") : G.t("Prossima città")}</button>`
        : `<button class="btn" id="eclToTitle" type="button">${G.t("Torna al titolo")}</button><button class="btn primary" id="eclRetry" type="button">${G.t("Riprova")}</button>`}</div>`;
    // la città si spegne sotto un disco nero che cresce, oppure una scansione blu di Scudo la attraversa
    const cv = L.querySelector('.esbg'), c = cv.getContext('2d'), t0 = performance.now();
    const draw = ms => {
      if (!cv.isConnected) return;
      const t = U.calm ? 9 : (ms - t0) / 1000, city = cityBg(foe);
      city(c, t);
      if (won) {
        const k = Math.min(1, t / 2.4);
        c.fillStyle = `rgba(2,6,11,${.75 * k})`; c.fillRect(0, 0, 192, 108);
        const r = Math.round(8 + 46 * k); for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r - dy * dy)); c.fillStyle = '#02060b'; c.fillRect(96 - w, 54 + dy, 2 * w + 1, 1); }
        for (let a = 0; a < 360; a += 5) { c.fillStyle = (a / 5) % 2 ? '#ffb000' : '#c98a1a'; c.fillRect(Math.round(96 + Math.cos(a * Math.PI / 180) * (r + 1)), Math.round(54 + Math.sin(a * Math.PI / 180) * (r + 1)), 1, 1); }
      } else {
        const y = Math.round((t * 40) % 140) - 16;
        c.fillStyle = 'rgba(36,104,196,.35)'; c.fillRect(0, y, 192, 10); c.fillStyle = '#6fa8ff'; c.fillRect(0, y + 10, 192, 1);
      }
      if (!U.calm) requestAnimationFrame(draw);
    };
    draw(performance.now());
    A.stinger(won ? 'blackout' : 'block');
    const T = F.talker(L.querySelector('.estalk'), { role: G.t("canale cifrato") });
    T.say([won ? MISS()[i].win : pickLose()], { end: won ? 's' : 0 });
    if (won) { st.m = i + 1; st.tries = 0; if (st.m >= 6) { st.m = 0; st.done = 1; } } else st.tries++;
    save();
    const go = how => { play.after = how; A.blip(160, .1, 'sawtooth', .05); closeLayer('eclScene'); toDebriefEnd(); };
    const b = id => $(id) && $(id).addEventListener('click', () => go(id === 'eclToTitle' ? 'title' : id === 'eclRetry' ? 'retry' : last6 ? 'finale' : 'next'));
    ['eclNext', 'eclRetry', 'eclToTitle'].forEach(b);
    const main = $('eclNext') || $('eclRetry'); if (main) main.focus({ preventScroll: true });
  }
  // Il resoconto del difensore resta sotto: si chiude come lo chiuderebbe il giocatore, e la sfida chiama api.afterRound.
  async function toDebriefEnd() {
    for (let n = 0; n < 120; n++) { const b = $('nextBtn'); if (b && S.mode === 'debrief') { b.click(); return; } await wait(80); }
    afterRound();
  }
  function afterRound() {
    if (!play) return;
    const how = play.after || 'title';
    play.after = '';
    setTimeout(() => {
      if (how === 'next' || how === 'retry') mission(st.m, how === 'retry');
      else if (how === 'finale') finale();
      else leaveToTitle();
    }, 0);
  }
  function leaveToTitle() {
    play = null; stopPlay(); closeLayer('eclScene');
    D.toTitle();
  }
  async function finale() {
    stopPlay(); D.closePanel();
    play = { i: 6, tok: {}, after: '' };
    S.mode = 'cut';
    await talkScene({
      kicker: G.t("Operazione Eclissi"), title: G.t("Calvera al buio"), cls: 'finale',
      bgs: [mapBg(-1, conquered(6)), (c, t) => G.scenes.rocca(c, t + 5, { k: 1, dark: true }), (c, t) => G.scenes.eclipse(c, t, { from: .6, k: 1 })], lines: FINALE(), last: G.t("chiudere"),
    });
    const L = layer('eclScene', 'escene eend');
    L.innerHTML = `<b class="eendring" aria-hidden="true"></b><p class="kicker">${G.t("Operazione Eclissi")}</p><h2>${G.t("Fine dell'operazione")}</h2>
      <p>${G.t("Hai visto la catena dall'altra parte. Ora la campagna di Scudo ti aspetta: difendi Calvera.")}</p>
      <div class="esfoot"><button class="btn primary" id="eclEnd" type="button">${G.t("Torna al titolo")}</button></div>`;
    A.stinger('rankup');
    await new Promise(r => $('eclEnd').addEventListener('click', r));
    closeLayer('eclScene');
    leaveToTitle();
  }

  // Mentre Scudo gioca il tavolo non risponde ai tasti (Esc apre ancora il Menu).
  document.addEventListener('keydown', e => {
    if (!document.body.dataset.eclplay || !playing() || e.key === 'Escape' || e.key === 'Tab') return;
    if (document.querySelector('#modal:not([hidden])')) return;
    if (S.mode === 'plan' || S.mode === 'resolve') { e.stopPropagation(); if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }
  }, true);

  /* ---------- ?autotest=eclissi: sblocco, sei città (con le ripetute), finale ---------- */
  G.autoStops.eclissi = async t => {
    const out = [];
    await unlock();
    if (!document.body.hasAttribute('data-eclissi') || A.mood() !== 'eclissi' || !$('eclGo')) { t.log('ECLISSI ERRORE: il titolo non è passato a Eclissi'); return; }
    $('eclGo').click();
    let guard = 0, finished = false, lastLog = '';
    while (guard++ < 6000) {
      await t.sleep(60);
      const mb = document.querySelector('#modal:not([hidden]) .sheetbtns .primary'); if (mb) { mb.click(); continue; }
      if ($('eclNext') || $('eclRetry')) {
        const won = !!$('eclNext'), city = foes()[(won ? (st.m || 6) - 1 : st.m)];
        const line = `${city ? city.city : '?'} ${won ? 'presa' : 'persa'}`;
        if (line !== lastLog || !won) out.push(line); lastLog = line;
        ($('eclNext') || $('eclRetry')).click(); continue;
      }
      if ($('eclEnd')) { $('eclEnd').click(); finished = true; await t.sleep(300); break; }
      const go = document.querySelector('#eclScene .esfoot .btn.primary'); if (go) { go.click(); continue; }
    }
    const ok = finished && st.done && S.mode === 'title' && document.body.hasAttribute('data-eclissi') && !document.body.dataset.eclplay && !M() && !G.DEFS.filter(d => d.duel).length;
    t.log(ok ? `ECLISSI OK (${out.join(', ')})` : `ECLISSI ERRORE: finito ${finished}, fatto ${st.done}, modo ${S.mode}, citta ${out.join(', ')}`);
    st.on = false; theme(false); G.game.title();
  };
})(window.SLC);
