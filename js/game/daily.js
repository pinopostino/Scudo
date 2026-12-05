/* Scudo 3.0: Operazione del giorno. Una missione al giorno, uguale per tutti, decisa dalla data locale (nessun server).
   Si aggancia al gioco solo da js/hooks.js: campagna 'daily', 'mission:start' (modificatore), 'mission:end' (risultato), 'afterDebrief' (schermata del risultato). */
(function (G) {
  const PLAYTEST = /playtest/.test(location.search);
  const U = G.ui, K = G.k, S = G.st;
  const KEY = 'scudo-daily-v1', URL_GAME = 'https://pinopostino.github.io/Scudo/';
  const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'].map(m => G.t(m));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- data e seme ---------- */
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  // Solo in ?autotest si può provare un altro giorno con &date=AAAA-MM-GG.
  const fake = G.prog.auto ? (location.search.match(/[?&]date=(\d{4}-\d{2}-\d{2})/) || [])[1] : null;
  const today = () => fake || ymd(new Date());
  const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
  const longDate = s => { const [y, m, d] = s.split('-').map(Number); return G.lang === 'en' ? `${MONTHS[m - 1]} ${d}, ${y}` : `${d} ${MONTHS[m - 1]} ${y}`; };
  const shortDate = s => { const [, m, d] = s.split('-').map(Number); return G.lang === 'en' ? `${MONTHS[m - 1]} ${d}` : `${d} ${MONTHS[m - 1]}`; };
  // FNV-1a a 32 bit sulla stringa AAAA-MM-GG: lo stesso giorno dà lo stesso seme a tutti.
  function seedOf(s) { let h = 0x811C9DC5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* ---------- salvataggio (chiave propria; in ?autotest solo in memoria) ---------- */
  let mem = null;
  const blank = () => ({ v: 1, days: {}, last: '', streak: 0 });
  function load() {
    if (G.prog.auto) return mem || (mem = blank());
    try {
      const o = JSON.parse(localStorage.getItem(KEY));
      if (o && o.v === 1 && o.days && typeof o.days === 'object') return o;
    } catch (e) { /* salvataggio assente o rovinato */ }
    return blank();
  }
  function save(o) {
    if (G.prog.auto) { mem = o; return; }
    const keep = Object.keys(o.days).sort().slice(-60), days = {};
    keep.forEach(k => { days[k] = o.days[k]; });
    o.days = days;
    try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* spazio esaurito o storage bloccato */ }
  }
  // Serie: giorni consecutivi con un tentativo ufficiale (vinto o perso). Se ieri non c'è stato, riparte da zero.
  function streakNow(o, d) { return o.last === d || o.last === addDays(d, -1) ? o.streak : 0; }

  /* ---------- la missione del giorno ---------- */
  // Tecniche che almeno una difesa della collezione iniziale ferma: la missione resta sempre vincibile.
  function stoppable() {
    const ok = new Set();
    G.DEFS.filter(d => d.start).forEach(d => d.x.forEach(k => ok.add(k)));
    return ok;
  }
  function buildFoe(d) {
    const r = G.prog.rng(seedOf(d)), act1 = G.campaign.get('act1'), ok = stoppable();
    const bi = r.int(4);   // missioni 1-4 dell'Atto I: niente boss
    const base = act1.foes[bi];
    const pool = G.TECH.map((list, p) => {
      const c = list.filter(t => ok.has(t.k)).map(t => t.k);
      for (let i = c.length - 1; i > 0; i--) { const j = r.int(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
      // Come la missione di partenza (1-2 tecniche per fase), con qualche fase in più incerta.
      const n = Math.min(c.length, 3, Math.max(1, base.pool[p].length) + (r.f() < .12 ? 1 : 0));
      return c.slice(0, n);
    });
    const foe = Object.assign({}, base, {
      n: G.t("Operazione del ") + shortDate(d), tag: base.n + ' · ' + base.tag, pool,
      hide: base.hide.filter(p => pool[p].length > 1), wants: undefined,
    });
    delete foe.wants;
    return { foe, city: act1.city[bi], base: bi, mod: pickMod(r) };
  }

  /* ---------- modificatori: ognuno è un'idea di sicurezza reale ---------- */
  const MODS = [
    { k: 'night', n: G.t("Turno di notte"), e: G.t("Di notte il SOC è in organico ridotto: all'inizio nessuna fase è già nota."),
      tip: G.t("Il SOC, il centro che sorveglia la rete, di notte ha meno persone: gli attacchi si scelgono spesso quell'ora."),
      fn: e => { e.intel.length = 0; } },
    { k: 'persist', n: G.t("Attaccante insistente"), e: G.t("Una minaccia persistente non si ferma al primo no: l'attaccante ha 1 riserva in più."),
      tip: G.t("Un attaccante determinato prova un'altra tecnica quando una viene fermata: per questo servono più livelli di difesa."),
      fn: e => { e.st.reserves++; e.st.reservesMax++; } },
    { k: 'playbook', n: G.t("Playbook collaudato"), e: G.t("Un piano di risposta già provato fa risparmiare tempo: hai 1 scarto in più."),
      tip: G.t("Un playbook è la procedura scritta per un tipo di incidente, provata in esercitazione prima che serva."),
      fn: e => { e.st.discards++; } },
    { k: 'isac', n: G.t("Intelligence condivisa"), e: G.t("Un centro dove le aziende si scambiano le tracce degli attacchi (ISAC) ti avvisa: una fase in più è nota dall'inizio."),
      tip: G.t("Gli ISAC sono gruppi di organizzazioni dello stesso settore che si scambiano indicatori di attacco."),
      fn: e => {
        const c = [0, 1, 2, 3, 4, 5, 6].filter(p => !e.intel.includes(p) && (e.foe.pool[p].length > 1 || e.foe.hide.includes(p)));
        if (c.length) e.intel.push(c[G.prog.rng(seedOf(today()) ^ 0x1234).int(c.length)]);
      } },
  ];
  function pickMod(r) { return MODS[r.int(MODS.length)]; }

  /* ---------- stato di questa sessione ---------- */
  const cur = { date: '', official: false, res: null, fake: false };
  G.bus.on('mission:start', e => {
    if (e.camp !== 'daily' || !cur.mod) return;
    cur.mod.fn(e);
    e.notes.push(cur.mod.n + ': ' + cur.mod.e);
  });
  G.bus.on('mission:end', e => {
    if (e.camp !== 'daily') return;
    cur.res = { win: !!e.win, total: e.total, goal: e.goal, result: e.result.map(x => (x === 'ok' ? 'ok' : 'ko')), blocked: e.blocked };
  });

  function start(official) {
    const d = today(), b = buildFoe(d);
    cur.date = d; cur.official = !!official; cur.res = null; cur.fake = false; cur.mod = b.mod;
    if (official) {
      const o = load();
      o.streak = o.last === d ? o.streak : (o.last === addDays(d, -1) ? o.streak + 1 : 1);
      o.last = d; o.days[d] = { st: 1 };
      save(o);
    }
    G.campaign.register('daily', { foes: [b.foe], city: [b.city], story: {} });
    U.closeModal();
    G.cut.closeTitle();
    if (G.audio.isMusic()) G.audio.music(true);
    G.game.newRun({ camp: 'daily', neutral: true, ephemeral: true });
  }

  /* ---------- pannello ---------- */
  function openPanel() {
    const d = today(), b = buildFoe(d), o = load(), done = o.days[d], sn = streakNow(o, d);
    const status = !done ? G.t("Da giocare") : done.res ? G.t("Fatta · Difesa {0}/{1} {2}", [done.res.total, done.res.goal, done.res.win ? '✅' : '❌']) : G.t("Tentativo usato");
    const friendly = sn === 0
      ? (o.last ? G.t("La serie riparte da qui: nessun problema, si ricomincia oggi.") : G.t("Gioca oggi e inizia la tua serie."))
      : (done ? G.t("Torna domani per continuare la serie.") : G.t("Gioca oggi per continuare la serie."));
    U.modal(`<div class="dly"><p class="kicker">${G.t("Operazione del giorno")}</p><h2>${longDate(d)}</h2>
      <p class="dly-m"><b>${esc(b.foe.city)}</b> · ${esc(b.foe.site)}<br><span>${G.t("Soglia di Difesa: {0}", [b.foe.goal])}</span></p>
      <div class="dly-mod"><small>${G.t("Modificatore di oggi")}</small><strong>${esc(b.mod.n)}</strong><p>${esc(b.mod.e)}</p></div>
      <div class="dly-row"><div class="dly-st"><small>${G.t("Serie")}</small><b>${sn}</b><span>${sn === 1 ? G.t("giorno") : G.t("giorni")}</span></div>
        <div class="dly-stat"><small>${G.t("Oggi")}</small><strong class="${done && done.res ? (done.res.win ? 'w' : 'l') : ''}">${status}</strong></div></div>
      <p class="dly-note">${G.t("{0} La serie conta i giorni di fila con un tentativo ufficiale, vinto o perso. Se salti un giorno riparte da zero, senza penalità.", [friendly])}</p>
      <p class="dly-note">${G.t("Stessa missione per tutti, nessun server. L'allenamento è libero e non conta.")}</p></div>`,
      [{ label: G.t("Chiudi"), fn: U.closeModal },
        { label: G.t("Allenamento"), fn: () => start(false) },
        done && done.res ? { label: G.t("Rivedi risultato"), primary: true, fn: () => { U.closeModal(); showResult(done.res, true, d, { review: true }); } }
          : done ? { label: G.t("Tentativo usato"), fn: U.closeModal }
            : { label: G.t("Gioca (1 tentativo)"), primary: true, fn: () => start(true) }], { dismiss: true, back: true });
  }

  /* ---------- testo da condividere ---------- */
  function shareText(r, d, streak) {
    return [G.t("Scudo · Operazione del giorno ") + d,
      r.result.map(x => (x === 'ok' ? '🟦' : '🟥')).join(''),
      G.t("Difesa {0}/{1} {2}", [r.total, r.goal, r.win ? '✅' : '❌']),
      'Serie: ' + streak, URL_GAME].join('\n');
  }
  async function copyText(txt) {
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(txt); return true; } } catch (e) { /* ripiega */ }
    const ta = document.createElement('textarea');
    ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, txt.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    ta.remove();
    return ok;
  }

  /* ---------- immagine del risultato (1080×1350, disegnata a 216×270 e ingrandita ×5 senza smussare) ---------- */
  const C = { ink: '#0b1420', felt: '#10283a', red: '#a82c1c', redHi: '#ee4f3a', blue: '#2468c4', blueHi: '#5b9bf0', mustard: '#ffb000', bone: '#e4ebec', muted: '#93aab8' };
  const FONT = '"Tiny5", "Courier New", monospace';
  async function fontsReady() {
    try { if (document.fonts) { await Promise.race([Promise.all([document.fonts.load('30px Tiny5'), document.fonts.load('10px Tiny5')]).then(() => document.fonts.ready), new Promise(r => setTimeout(r, 1500))]); } } catch (e) { /* font non disponibile: si usa monospace */ }
  }
  function drawCard(r, d, streak) {
    const W = 216, H = 270, SC = 5, lo = document.createElement('canvas');
    lo.width = W; lo.height = H;
    const c = lo.getContext('2d'), R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const tx = document.createElement('canvas'); tx.width = W; tx.height = H;
    const tc = tx.getContext('2d', { willReadFrequently: true });
    // Testo senza sfumature: si disegna su un livello a parte e ogni pixel diventa pieno o vuoto, così resta nitido anche ingrandito.
    const T = (s, x, y, size, col, al) => {
      tc.clearRect(0, 0, W, H); tc.font = size + 'px ' + FONT; tc.textAlign = al || 'center'; tc.textBaseline = 'top'; tc.fillStyle = '#fff';
      tc.fillText(s, Math.round(x), Math.round(y));
      const im = tc.getImageData(0, 0, W, H), dt = im.data;
      for (let i = 3; i < dt.length; i += 4) dt[i] = dt[i] > 110 ? 255 : 0;
      tc.putImageData(im, 0, 0);
      const cl = document.createElement('canvas'); cl.width = W; cl.height = H; const cc = cl.getContext('2d');
      cc.drawImage(tx, 0, 0); cc.globalCompositeOperation = 'source-in'; cc.fillStyle = col; cc.fillRect(0, 0, W, H);
      c.drawImage(cl, 0, 0);
    };
    c.imageSmoothingEnabled = false;
    // sfondo: notte, righe di scansione, fascia dietro i blocchi
    R(0, 0, W, H, C.ink);
    for (let y = 0; y < H; y += 2) R(0, y, W, 1, 'rgba(36,104,196,.07)');
    R(12, 96, W - 24, 56, C.felt); R(12, 96, W - 24, 1, C.blue); R(12, 151, W - 24, 1, C.blue);
    // cornice a gradini
    const fr = (m, col) => { R(m + 2, m, W - 2 * m - 4, 2, col); R(m + 2, H - m - 2, W - 2 * m - 4, 2, col); R(m, m + 2, 2, H - 2 * m - 4, col); R(W - m - 2, m + 2, 2, H - 2 * m - 4, col); R(m + 2, m + 2, 2, 2, col); R(W - m - 4, m + 2, 2, 2, col); R(m + 2, H - m - 4, 2, 2, col); R(W - m - 4, H - m - 4, 2, 2, col); };
    fr(5, C.mustard); fr(10, C.blue);
    // due scudi pixel ai lati del titolo
    const sh = ['..11111111..', '.1222222221.', '122222222221', '122222222221', '122222222221', '122222222221', '.1222222221.', '.1222222221.', '..12222221..', '...122221...', '....1221....', '.....11.....'];
    [26, 166].forEach(sx => {
      sh.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') R(sx + x * 2, 24 + y * 2, 2, 2, ch === '1' ? C.mustard : C.blue); }));
      R(sx + 10, 28, 4, 10, C.bone); R(sx + 6, 32, 12, 4, C.bone);   // croce di luce sullo scudo
    });
    T('SCUDO', W / 2 + 1, 23, 32, C.red); T('SCUDO', W / 2, 22, 32, C.bone);
    T('OPERAZIONE', W / 2, 58, 16, C.muted);
    T(longDate(d).toUpperCase(), W / 2, 75, 16, C.mustard);
    // catena di 7 blocchi: blu = bloccata, rosso = passata
    const bw = 22, gap = 4, x0 = (W - (7 * bw + 6 * gap)) / 2, by = 105;
    R(x0, by + bw / 2 - 1, 7 * bw + 6 * gap, 2, C.muted);
    r.result.forEach((x, i) => {
      const ok = x === 'ok', X = x0 + i * (bw + gap);
      R(X, by, bw, bw, C.ink); R(X + 1, by + 1, bw - 2, bw - 2, ok ? C.blue : C.red);
      R(X + 2, by + 2, bw - 4, 2, ok ? C.blueHi : C.redHi); R(X + 2, by + 2, 2, bw - 4, ok ? C.blueHi : C.redHi);
      R(X + 2, by + bw - 4, bw - 4, 2, ok ? '#173f7a' : '#6b1b11'); R(X + bw - 4, by + 4, 2, bw - 6, ok ? '#173f7a' : '#6b1b11');
      T(String(i + 1), X + bw / 2 + 1, by + 3, 16, C.bone);
    });
    T(G.t("BLOCCATE {0}/7", [r.blocked]), W / 2, 133, 16, C.bone);
    // punteggio
    c.font = '40px ' + FONT; const a = c.measureText(String(r.total)).width; c.font = '16px ' + FONT; const b = c.measureText(' DIFESA').width, b2 = c.measureText('/' + r.goal).width;
    const sx = Math.round((W - a - Math.max(b, b2) - 6) / 2);
    T(String(r.total), sx, 160, 40, C.bone, 'left'); T('/' + r.goal, sx + a + 6, 164, 16, C.muted, 'left'); T('DIFESA', sx + a + 6, 180, 16, C.muted, 'left');
    // esito
    const col = r.win ? C.mustard : C.redHi;
    R(24, 202, W - 48, 22, C.ink); R(26, 204, W - 52, 18, col);
    T(r.win ? G.t("ATTACCO RESPINTO") : G.t("ATTACCO RIUSCITO"), W / 2, 206, 16, C.ink);
    const rank = G.prog.enabled ? G.prog.rankInfo().n.toUpperCase() : '';
    tc.font = '16px ' + FONT;
    const line = rank && tc.measureText(rank + ' · SERIE ' + streak).width < 176 ? rank + ' · SERIE ' + streak : 'SERIE ' + streak;
    T(line, W / 2, 229, 16, C.bone);
    const out = document.createElement('canvas'); out.width = W * SC; out.height = H * SC;
    const o = out.getContext('2d'); o.imageSmoothingEnabled = false; o.drawImage(lo, 0, 0, W * SC, H * SC);
    // l'indirizzo va a piena risoluzione, in un carattere leggibile, perché si possa copiare a occhio
    o.font = '700 26px "Atkinson Hyperlegible", Verdana, sans-serif'; o.textAlign = 'center'; o.textBaseline = 'alphabetic'; o.fillStyle = C.muted; o.fillText('pinopostino.github.io/Scudo', out.width / 2, 1246);
    return out;
  }
  const canvasBlob = cv => new Promise(res => { try { cv.toBlob(b => res(b), 'image/png'); } catch (e) { res(null); } });

  /* ---------- schermata del risultato ---------- */
  async function showResult(r, official, d, opt) {
    opt = opt || {};
    d = d || cur.date || today();
    const o = load();
    if (official && !opt.fake && !opt.review) { if (o.days[d]) { o.days[d] = Object.assign(o.days[d], { win: r.win, total: r.total, goal: r.goal, res: r }); save(o); } }
    const streak = opt.fake ? (opt.streak || 3) : streakNow(o, d);
    await fontsReady();
    document.getElementById('dlyRes') && document.getElementById('dlyRes').remove();
    const ov = document.createElement('div');
    ov.id = 'dlyRes'; ov.className = 'dly-screen'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', G.t("Risultato dell'operazione del giorno"));
    const grid = r.result.map((x, i) => `<li class="${x === 'ok' ? 'ok' : 'ko'}" title="${G.t("Fase {0}, {1}: {2}", [i + 1, G.PHASES[i], x === 'ok' ? G.t("bloccata") : G.t("passata")])}" aria-label="${G.t("Fase {0}, {1}: {2}", [i + 1, G.PHASES[i], x === 'ok' ? G.t("bloccata") : G.t("passata")])}"><b>${i + 1}</b><span>${G.PHASES[i]}</span><i>${x === 'ok' ? G.t("Bloccata") : G.t("Passata")}</i></li>`).join('');
    ov.innerHTML = `<div class="dly-in"><header><p class="kicker">${G.t("Operazione del giorno · {0}{1}", [longDate(d), official ? '' : G.t(' · allenamento')])}</p>
      <h2 class="${r.win ? 'w' : 'l'}">${r.win ? G.t("Attacco respinto") : G.t("La catena ha tenuto, stavolta")}</h2></header>
      <div class="dly-cols"><div class="dly-l">
        <ol class="dly-grid">${grid}</ol>
        <p class="dly-score"><span>${G.t("Difesa")}</span><b>${r.total}</b><em>/ ${r.goal}</em></p>
        <p class="dly-sub">${G.t("{0} fasi bloccate su 7{1}", [r.blocked, official ? ` ${G.t("· Serie:")} <b>${streak}</b> ${streak === 1 ? G.t("giorno") : G.t("giorni")}` : G.t(" · L'allenamento non conta per la serie")])}</p>
        ${official ? '' : `<p class="dly-sub">${G.t("Il risultato da condividere arriva dal tentativo ufficiale.")}</p>`}
      </div>
      <div class="dly-r">${official ? `<div class="dly-prev"><canvas id="dlyCv" aria-label="${G.t("Anteprima dell'immagine da condividere")}"></canvas></div>` : ''}</div></div>
      ${official ? `<p class="dly-ok" id="dlyOk" role="status" aria-live="polite">&nbsp;</p>
      <div class="dly-btns"><button type="button" class="btn primary" id="dlyCopy">${G.t("Copia risultato")}</button>
        ${navigator.share ? `<button type="button" class="btn" id="dlyShare">${G.t("Condividi")}</button>` : ''}
        <button type="button" class="btn" id="dlyPng">${G.t("Scarica immagine")}</button></div>` : ''}
      <div class="dly-btns dly-end">${official ? '' : `<button type="button" class="btn" id="dlyAgain">${G.t("Riprova allenamento")}</button>`}<button type="button" class="btn ${official ? '' : 'primary'}" id="dlyBack" data-autopick>${G.t("Torna al titolo")}</button></div></div>`;
    document.body.appendChild(ov);
    ov.scrollTop = 0;
    const say = t => { const e = document.getElementById('dlyOk'); if (!e) return; e.textContent = t; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); };
    if (official) {
      const card = drawCard(r, d, streak), cv = document.getElementById('dlyCv');
      cv.width = card.width; cv.height = card.height; cv.getContext('2d').drawImage(card, 0, 0);
      cur.card = card;
      const txt = shareText(r, d, streak);
      document.getElementById('dlyCopy').addEventListener('click', async () => { say(await copyText(txt) ? G.t("Copiato negli appunti") : G.t("Copia non riuscita: seleziona e copia a mano")); });
      document.getElementById('dlyPng').addEventListener('click', () => {
        const a = document.createElement('a'); a.download = `scudo-${d}.png`; a.href = card.toDataURL('image/png');
        document.body.appendChild(a); a.click(); a.remove(); say(G.t("Immagine scaricata"));
      });
      const sb = document.getElementById('dlyShare');
      if (sb) sb.addEventListener('click', async () => {
        try {
          const blob = await canvasBlob(card), f = blob ? [new File([blob], `scudo-${d}.png`, { type: 'image/png' })] : null;
          if (f && navigator.canShare && navigator.canShare({ files: f })) await navigator.share({ text: txt, files: f }); else await navigator.share({ text: txt });
        } catch (e) { /* condivisione annullata */ }
      });
    }
    const again = document.getElementById('dlyAgain');
    if (again) again.addEventListener('click', () => { ov.remove(); start(false); });
    document.getElementById('dlyBack').addEventListener('click', () => {
      ov.remove(); U.closeModal();
      K.el.arena.hidden = true; K.el.debrief.hidden = true; K.el.hand.hidden = false;
      G.campaign.use('act1');
      G.game.title();
    });
    (document.getElementById('dlyCopy') || document.getElementById('dlyBack')).focus({ preventScroll: true });
    return ov;
  }
  G.hooks.add('afterDebrief', async ctx => {
    if (ctx.camp !== 'daily') return false;
    await showResult(cur.res || { win: !!ctx.win, total: 0, goal: 0, result: Array(7).fill('ko'), blocked: 0 }, cur.official, cur.date);
    return true;
  });

  G.daily = { today, seedOf, buildFoe, openPanel, start, showResult, drawCard, shareText, mods: MODS };
  if (PLAYTEST) return;
  G.titleButton('dailyBtn', G.t("Operazione del giorno"), openPanel);

  /* ---------- fermate di ?autotest ---------- */
  G.autoStops.daily = async t => {
    const d = today(), b = buildFoe(d);
    t.log(`DAILY seme ${seedOf(d)} data ${d} base ${b.base + 1} ${b.foe.n} soglia ${b.foe.goal} modificatore ${b.mod.k}`);
    openPanel(); await t.sleep(200);
    if (!document.querySelector('.dly')) { t.log('DAILY ERRORE: pannello non aperto'); return; }
    const res = (location.search.match(/res=(\w+)/) || [])[1] === 'lose' ? 'lose' : 'win';
    const r = res === 'win' ? { win: true, total: 540, goal: 450, result: ['ok', 'ok', 'ok', 'ko', 'ok', 'ok', 'ok'], blocked: 6 } : { win: false, total: 210, goal: 450, result: ['ok', 'ko', 'ok', 'ko', 'ko', 'ok', 'ko'], blocked: 3 };
    U.closeModal();
    const ov = await showResult(r, true, d, { fake: true, streak: 3 });
    await t.sleep(300);
    const cv = document.getElementById('dlyCv');
    const ok = ov && cv && cv.width === 1080 && cv.height === 1350 && /(Difesa|Defense) \d+\/\d+/.test(shareText(r, d, 3)) && !/[a-z]{4}/.test(shareText(r, d, 3).split('\n')[1]);
    t.log(`DAILY ${d} ${b.foe.n} ${b.mod.n} ${ok ? 'OK' : 'ERRORE'}`);
  };
  G.autoStops.dailyplay = async t => {
    const d = today(), b = buildFoe(d);
    start(true);
    t.log(`DAILYPLAY avvio ${d} ${b.foe.city} ${b.mod.n}`);
    const byId = t.byId;
    if (!await t.waitMode('prep')) return;
    await t.sleep(200);
    const pool = new Set(G.FOES[0].pool.flat());
    const slots = [...document.querySelectorAll('#coll .slot')];
    const score = s => s._c.d.x.filter(k => pool.has(k)).length;
    slots.filter(s => s.classList.contains('in')).forEach(s => s.click());
    slots.slice().sort((a, c) => score(c) - score(a)).forEach(s => { if (byId('prepGo').disabled) s.click(); });
    byId('prepGo').click();
    for (let n = 0; n < 3; n++) {
      if (!await t.waitMode('plan')) return;
      await t.sleep(200);
      const { enc } = G.game.state();
      for (const s of [...document.querySelectorAll('#hand .slot')]) {
        const p = s._ph.find(q => enc.result[q] === null && !enc.locked[q] && enc.placed[q].length < 2
          && s._c.d.x.includes(enc.chain[q].k) && !enc.placed[q].some(o => o._c.d.x.includes(enc.chain[q].k)));
        if (p === undefined) continue;
        s.click(); document.querySelectorAll('.bslot')[p].click();
      }
      byId('advanceBtn').click();
      await t.sleep(300);
    }
    if (!await t.waitMode('debrief')) return;
    byId('nextBtn').click();
    for (let i = 0; i < 40 && !document.getElementById('dlyRes'); i++) await t.sleep(100);
    const r = cur.res, shown = !!document.getElementById('dlyRes');
    t.log(`DAILYPLAY ${d} ${b.foe.n} ${b.mod.n} esito ${r ? (r.win ? 'vinta' : 'persa') + ' ' + r.total + '/' + r.goal + ' ' + r.result.map(x => (x === 'ok' ? 'B' : 'P')).join('') : 'nessuno'} ${shown && r ? 'OK' : 'ERRORE'}`);
  };
})(window.SLC);
