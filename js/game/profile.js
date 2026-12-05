/* Scudo, profilo e progressione: XP, gradi, Reputazione, Quartier generale, mazzi, minacce, cosmetici, server sequestrato.
   I dati stanno in G.PROG (js/data.js); qui c'è la logica. Non dipende da G.ui né dal DOM (il DOM è usato solo se c'è):
   tests/sim.js carica questo file nel vm per calcolare gli stessi effetti del gioco.
   Profilo in localStorage 'scudo-profilo-v1', separato dal salvataggio della campagna.
   ?playtest: progressione spenta (nessun XP, nessuna ricompensa, Standard, minaccia 0, nessun effetto del QG, cosmetici di base).
   ?autotest: la progressione gira ma il profilo è solo in memoria (parte da zero a ogni caricamento, non tocca localStorage);
   ?autotest&deck=zerotrust&threat=3&hq=max forzano mazzo, minaccia e QG al massimo per provare gli effetti. */
(function (G) {
  const P = G.PROG, W = typeof window !== 'undefined' ? window : {};
  const SEARCH = (W.location && W.location.search) || '';
  const PLAYTEST = /playtest/.test(SEARCH), AUTO = /autotest/.test(SEARCH) && !PLAYTEST;
  const ENABLED = !PLAYTEST;
  const param = n => { const m = SEARCH.match(new RegExp('[?&]' + n + '=([\\w-]+)')); return m ? m[1] : null; };
  const rand32 = () => (Math.random() * 4294967296) >>> 0;
  const stars = n => '★'.repeat(n);

  /* ---------- numeri e effetti ---------- */
  // Generatore con seme (mulberry32): le scelte che devono essere ripetibili (fasi nascoste, ricompensa) non usano Math.random.
  function rng(seed) {
    let a = seed >>> 0;
    const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    return { f, int: n => Math.floor(f() * n) };
  }
  const neutral = () => { const o = {}; P.FX_NUM.forEach(k => { o[k] = 0; }); P.FX_LIST.forEach(k => { o[k] = []; }); return o; };
  const mergeFx = list => {
    const o = neutral();
    list.forEach(f => Object.keys(f || {}).forEach(k => { if (Array.isArray(o[k])) o[k] = o[k].concat(f[k]); else if (k in o) o[k] += f[k]; }));
    return o;
  };
  const hqFx = lv => P.HQ.map(h => {
    const L = lv === 'max' ? h.lv.length : Math.min(h.lv.length, (lv && lv[h.k]) | 0);
    return L > 0 ? h.lv[L - 1].fx : null;
  }).filter(Boolean);
  // Effetti puri di una partita: mazzo + livelli di minaccia fino a `threat` + QG (hq = {chiave: livello} | 'max' | falsy).
  function effectsFor(deckK, threat, hq) {
    const d = P.DECKS.find(x => x.k === deckK) || P.DECKS[0];
    return mergeFx([d.fx].concat(P.THREATS.filter(t => t.lvl <= threat).map(t => t.fx), hq ? hqFx(hq) : []));
  }
  // Missione come la vede la partita: soglia, riserve e fasi senza informazioni modificate dagli effetti. Deterministica da (seme, missione).
  function foeFor(foe, enc, fx, seed) {
    if (!fx || !(fx.goalPct || fx.hideExtra || fx.reveal || fx.reserves)) return foe;
    const f = Object.assign({}, foe), r = rng((seed >>> 0) + enc * 7919 + 13), hide = foe.hide.slice();
    if (fx.goalPct) f.goal = Math.round(foe.goal * (100 + fx.goalPct) / 100 / 5) * 5;
    f.reserves = foe.reserves + fx.reserves;
    for (let i = 0; i < fx.hideExtra; i++) {
      const c = [0, 1, 2, 3, 4, 5, 6].filter(p => !hide.includes(p) && foe.pool[p].length > 1);
      if (c.length) hide.push(c[r.int(c.length)]);
    }
    for (let i = 0; i < fx.reveal && hide.length; i++) hide.splice(r.int(hide.length), 1);
    f.hide = hide.sort((a, b) => a - b);
    return f;
  }
  // Collezione, fondi, Resilienza e joker di partenza. Le difese potenziate sono le più forti della collezione (a parità, nell'ordine dei dati).
  function startSetup(fx, defs, base) {
    base = base || { funds: 4, lives: 3 };
    const coll = defs.filter(d => d.start && !fx.startRemove.includes(d.k));
    return {
      keys: coll.map(d => d.k), funds: base.funds + fx.startFunds, lives: Math.max(1, Math.min(5, base.lives + fx.lives)), jokers: fx.startJokers.slice(),
      upgrades: coll.slice().sort((a, b) => b.p - a.p).slice(0, fx.upg).map(d => d.k), upgAmt: fx.upgAmt,
    };
  }

  /* ---------- profilo ---------- */
  const fresh = () => ({
    v: 1, seed: rand32(), xp: 0, rank: 0, rep: 0, hq: {}, decks: ['standard'], threats: {},
    cos: { owned: P.COSMETICS.filter(c => c.src === 'start').map(c => c.k), equipped: { back: 'classico', theme: 'notte' } },
    servers: 0, campaigns: 0, settings: { hqEnabled: true }, sel: { deck: 'standard', threat: 0 },
  });
  let store = null;
  try { store = AUTO || PLAYTEST ? null : W.localStorage || null; } catch (e) { store = null; }
  const rankOf = xp => { let r = 0; P.RANKS.forEach((x, i) => { if (xp >= x.xp) r = i; }); return r; };
  const num = (v, max) => Math.max(0, Math.min(max || 1e9, isFinite(v) ? Math.floor(v) : 0));
  const known = (list, k) => list.some(x => x.k === k);

  let st = fresh();
  // Tiene coerenti i campi derivati dal grado (mazzi, cosmetici di grado). Se `out` è un array, vi mette gli sblocchi appena ottenuti.
  function applyRank(out) {
    const to = rankOf(st.xp);
    for (let i = st.rank + 1; i <= to; i++) {
      P.RANKS[i].unlocks.forEach(u => {
        if (u.kind === 'deck' && !st.decks.includes(u.id)) st.decks.push(u.id);
        if (u.kind === 'cosmetic' && !st.cos.owned.includes(u.id)) st.cos.owned.push(u.id);
        if (out) out.push({ kind: u.kind, id: u.id, name: u.text, reason: G.t("Grado {0}: {1}. {2}", [P.RANKS[i].n, u.text, P.RANKS[i].why]) });
      });
    }
    st.rank = Math.max(st.rank, to);
    // Al caricamento, anche gli sblocchi dei gradi già raggiunti devono esserci (la tabella può essere cambiata).
    P.RANKS.slice(0, st.rank + 1).forEach(r => r.unlocks.forEach(u => {
      if (u.kind === 'deck' && !st.decks.includes(u.id)) st.decks.push(u.id);
      if (u.kind === 'cosmetic' && !st.cos.owned.includes(u.id)) st.cos.owned.push(u.id);
    }));
  }
  function sanitize(raw) {
    const s = fresh();
    if (!raw || raw.v !== 1) return s;
    s.seed = num(raw.seed, 4294967295) || s.seed; s.xp = num(raw.xp); s.rep = num(raw.rep); s.servers = num(raw.servers); s.campaigns = num(raw.campaigns);
    P.HQ.forEach(h => { const L = num(raw.hq && raw.hq[h.k], h.lv.length); if (L) s.hq[h.k] = L; });
    P.DECKS.forEach(d => { const L = num(raw.threats && raw.threats[d.k], P.THREATS.length); if (L) s.threats[d.k] = L; });
    if (raw.cos && Array.isArray(raw.cos.owned)) raw.cos.owned.forEach(k => { if (known(P.COSMETICS, k) && !s.cos.owned.includes(k)) s.cos.owned.push(k); });
    ['back', 'theme'].forEach(kind => {
      const k = raw.cos && raw.cos.equipped && raw.cos.equipped[kind], c = P.COSMETICS.find(x => x.k === k && x.kind === kind);
      if (c && s.cos.owned.includes(k)) s.cos.equipped[kind] = k;
    });
    s.settings.hqEnabled = !(raw.settings && raw.settings.hqEnabled === false);
    if (raw.sel && known(P.DECKS, raw.sel.deck)) s.sel = { deck: raw.sel.deck, threat: num(raw.sel.threat, P.THREATS.length) };
    return s;
  }
  function load() {
    let raw = null;
    try { raw = store && JSON.parse(store.getItem(P.KEY)); } catch (e) { raw = null; }
    st = sanitize(raw);
    applyRank(null);
    if (AUTO) {
      const hq = param('hq'), dk = param('deck'), th = param('threat');
      if (hq === 'max') P.HQ.forEach(h => { st.hq[h.k] = h.lv.length; });
      if (dk && known(P.DECKS, dk)) st.sel.deck = dk;
      if (th) st.sel.threat = num(th, P.THREATS.length);
    }
  }
  function persist() { if (!store || !ENABLED) return; try { store.setItem(P.KEY, JSON.stringify(st)); } catch (e) { /* profilo non salvabile: si gioca lo stesso */ } }
  function reset() { st = fresh(); persist(); applyCosmetics(); return st; }

  /* ---------- cosmetici ---------- */
  function applyCosmetics() {
    if (typeof document === 'undefined' || !document.body) return;
    const e = ENABLED ? st.cos.equipped : { back: 'classico', theme: 'notte' };
    const cl = document.body.classList;
    [...cl].forEach(c => { if (/^(back|theme)-/.test(c)) cl.remove(c); });
    cl.add('back-' + e.back, 'theme-' + e.theme);
  }
  function equip(kind, id) {
    const c = P.COSMETICS.find(x => x.k === id && x.kind === kind);
    if (!ENABLED || !c || !st.cos.owned.includes(id)) return false;
    st.cos.equipped[kind] = id; persist(); applyCosmetics(); return true;
  }
  // Concede un oggetto in modo programmatico (ad esempio un uovo di Pasqua). Restituisce l'oggetto (con isNew) o null se sconosciuto o spento.
  function grant(kind, id, reason) {
    const c = P.COSMETICS.find(x => x.k === id && (!kind || x.kind === kind));
    if (!ENABLED || !c) return null;
    const isNew = !st.cos.owned.includes(id);
    if (isNew) { st.cos.owned.push(id); persist(); }
    return Object.assign(itemOf(c, reason || G.t("Sbloccato.")), { isNew });
  }
  const owns = id => !!ENABLED && st.cos.owned.includes(id);
  // Pool dei server con i pesi visibili: pct = probabilità tra gli oggetti non ancora posseduti dello stesso pool.
  function pool() {
    const srv = P.COSMETICS.filter(c => c.src === 'server');
    const tot = r => srv.filter(c => !!c.rare === r && !st.cos.owned.includes(c.k)).reduce((s, c) => s + c.w, 0);
    return srv.map(c => ({ k: c.k, kind: c.kind, n: c.n, rare: !!c.rare, w: c.w, owned: st.cos.owned.includes(c.k), pct: st.cos.owned.includes(c.k) ? 0 : Math.round(100 * c.w / tot(!!c.rare)), cond: c.cond }));
  }
  // Estrae un oggetto non posseduto. rare = true: dal pool raro, se vuoto dal comune. rare = false: solo dal comune. Ripetibile dal seme del profilo.
  function draw(rare, salt) {
    const avail = c => c.src === 'server' && !st.cos.owned.includes(c.k);
    let list = rare ? P.COSMETICS.filter(c => avail(c) && c.rare) : [];
    if (!list.length) list = P.COSMETICS.filter(c => avail(c) && !c.rare);
    if (!list.length) return null;
    let x = rng((st.seed + salt * 0x9E3779B1) >>> 0).f() * list.reduce((s, c) => s + c.w, 0), pick = list[list.length - 1];
    for (const c of list) { if (x < c.w) { pick = c; break; } x -= c.w; }
    st.cos.owned.push(pick.k);
    return pick;
  }
  const itemOf = (c, why) => ({ k: c.k, kind: c.kind, n: c.n, rare: !!c.rare, reason: why });
  const kindName = k => (k === 'back' ? G.t("dorso") : G.t("tema"));

  /* ---------- ricompense ---------- */
  function gain(res, xp, rep) {
    st.xp += xp; st.rep += rep; res.xp += xp; res.reputazione += rep;
    const before = st.rank, unlocks = [];
    applyRank(unlocks);
    res.unlocks = res.unlocks.concat(unlocks);
    if (st.rank > before && W.SLC && G.bus) G.bus.emit('rank:up', { rank: st.rank });
    if (st.rank > before) res.rankUp = { from: P.RANKS[before].n, to: P.RANKS[st.rank].n, index: st.rank, reason: G.t("Hai raggiunto {0} XP: nuovo grado, {1}.", [st.xp, P.RANKS[st.rank].n]) };
  }
  // XP extra (obiettivi dell'Archivio). Aggiorna il grado, salva ed emette 'xp' e, se il grado sale, 'rank:up'. Senza progressione non fa nulla.
  function addXp(n, reason) {
    n = num(n);
    if (!ENABLED || !n) return null;
    const before = st.rank;
    st.xp += n; applyRank(null); persist();
    if (G.bus) { G.bus.emit('xp', { n, reason: reason || '' }); if (st.rank > before) G.bus.emit('rank:up', { rank: st.rank }); }
    return { xp: st.xp, rank: st.rank, rankUp: st.rank > before };
  }
  const blank = () => ({ win: false, stars: 0, reasons: [], hints: [], xp: 0, reputazione: 0, item: null, rankUp: null, unlocks: [] });
  // Server sequestrato alla fine di una missione. result = { win, result: [7 x 'ok'|'ko'|null], log: [{ techs, ok }], mission }.
  // Tutto è deciso qui, prima di qualunque animazione, e applicato subito al profilo. Con ?playtest restituisce null.
  function serverFor(r) {
    if (!ENABLED || !r) return null;
    const res = blank(); res.win = !!r.win; res.mission = r.mission;
    if (!r.win) {
      res.reasons.push(G.t("Esperienza sul campo: la missione è persa, ma ogni incidente insegna qualcosa. Nessun server, ma il progresso resta."));
      gain(res, P.XP_LOSS, P.REP_LOSS);
    } else {
      const early = [0, 1, 2].filter(p => r.result && r.result[p] === 'ok').length;
      const fb = (r.log || []).filter(l => l.techs && l.techs.length > 1 && !l.ok).length;
      res.stars = 1; res.reasons.push(G.t("{0} Missione vinta: l'attacco è stato respinto.", [stars(1)]));
      if (early >= 2) { res.stars = 2; res.reasons.push(G.t("{0} {1} delle prime 3 fasi bloccate: fermare la catena presto vale di più.", [stars(2), early])); }
      else res.hints.push(G.t("Per la seconda stella blocca almeno 2 delle prime 3 fasi (questa volta {0}).", [early]));
      if (res.stars === 2) {
        if (fb === 0) { res.stars = 3; res.reasons.push(G.t("{0} Nessun ripiego dell'attaccante è passato: difesa in profondità.", [stars(3)])); }
        else res.hints.push(G.t("Per la terza stella nessun ripiego deve passare (questa volta {0}).", [fb]));
      }
      const c = draw(res.stars === 3, st.servers);
      if (c) res.item = itemOf(c, G.t("Estratto da un server a {0} {1}: {2} «{3}».", [res.stars, res.stars === 1 ? G.t("stella") : G.t("stelle"), kindName(c.kind), c.n]));
      else res.reasons.push(G.t("Hai già tutti i cosmetici dei server: questa volta nessun oggetto, ma XP e Reputazione contano."));
      st.servers++;
      gain(res, P.XP_STAR * res.stars, P.REP_STAR * res.stars);
    }
    persist();
    return res;
  }
  // Fine della campagna vinta: 300 XP, 2 Reputazione, server dorato (pool raro) e, dal livello 1 in su, il livello di minaccia successivo per quel mazzo.
  function campaignBonus(o) {
    o = o || {};
    if (!ENABLED || o.win === false) return null;
    const deck = o.deck || st.sel.deck, threat = o.threat == null ? st.sel.threat : o.threat, res = blank();
    res.win = true; res.campaign = true; res.stars = 3;
    res.reasons.push(G.t("Campagna completata: {0} XP e {1} Reputazione.", [P.XP_CAMPAIGN, P.REP_CAMPAIGN]));
    const c = draw(true, 1000 + st.campaigns);
    if (c) res.item = itemOf(c, G.t("Server dorato per la campagna completata: {0} «{1}».", [kindName(c.kind), c.n]));
    st.campaigns++;
    gain(res, P.XP_CAMPAIGN, P.REP_CAMPAIGN);
    if (threat >= 1 && threat < P.THREATS.length && (st.threats[deck] || 0) < threat + 1) {
      st.threats[deck] = threat + 1;
      const t = P.THREATS[threat], dn = (P.DECKS.find(d => d.k === deck) || P.DECKS[0]).n;
      res.unlocks.push({ kind: 'threat', id: threat + 1, name: G.t("Minaccia {0}: {1}", [threat + 1, t.n]), reason: G.t("Campagna completata al livello {0} con il mazzo {1}: sbloccato il livello {2}, {3}.", [threat, dn, threat + 1, t.n]) });
    }
    persist();
    return res;
  }
  // Blocco di testo semplice per il debrief: l'interfaccia grafica può sostituirlo (G.prog.serverHtml) o usare direttamente il risultato.
  function serverHtml(res) {
    if (!res) return '';
    const li = a => a.map(t => `<li>${t}</li>`).join('');
    const head = res.campaign ? G.t("Server dorato") : res.win ? G.t("Server sequestrato {0}", [stars(res.stars)]) : G.t("Esperienza sul campo");
    return `<div class="serverbox"><h3>${head}</h3><ul>${li(res.reasons)}</ul>${res.hints.length ? `<ul class="hints">${li(res.hints)}</ul>` : ''}
      <p>${G.t("+{0} XP · +{1} Reputazione{2}", [res.xp, res.reputazione, res.item ? ` ${G.t("· Oggetto: {0}", [res.item.n])}` : ''])}</p>${res.item ? `<p>${res.item.reason}</p>` : ''}
      ${res.rankUp ? `<p><strong>${G.t("Nuovo grado: {0}.", [res.rankUp.to])}</strong> ${res.rankUp.reason}</p>` : ''}
      ${res.unlocks.length ? `<ul class="unlocks">${li(res.unlocks.map(u => G.t("Sbloccato: {0}. {1}", [u.name, u.reason])))}</ul>` : ''}</div>`;
  }

  /* ---------- Quartier generale ---------- */
  function hqLevel(k) { return st.hq[k] || 0; }
  function buyHQ(k) {
    const h = P.HQ.find(x => x.k === k);
    if (!ENABLED) return { ok: false, reason: G.t("La progressione è spenta in questa modalità.") };
    if (!h) return { ok: false, reason: G.t("Potenziamento sconosciuto.") };
    const L = hqLevel(k);
    if (L >= h.lv.length) return { ok: false, reason: G.t("{0} è già al livello massimo.", [h.n]) };
    const cost = h.lv[L].cost;
    if (st.rep < cost) return { ok: false, reason: G.t("Servono {0} Reputazione, ne hai {1}.", [cost, st.rep]) };
    st.rep -= cost; st.hq[k] = L + 1; persist();
    return { ok: true, level: L + 1, cost, reason: G.t("{0}, livello {1}: {2}", [h.n, L + 1, h.lv[L].e]) };
  }
  function setHq(on) { st.settings.hqEnabled = !!on; persist(); }
  const hqList = () => P.HQ.map(h => {
    const L = hqLevel(h.k), nx = h.lv[L] || null;
    return { k: h.k, room: h.room, n: h.n, real: h.real, level: L, max: h.lv.length, now: L ? h.lv[L - 1].e : null, next: nx ? { cost: nx.cost, e: nx.e } : null, canBuy: !!nx && ENABLED && st.rep >= nx.cost };
  });

  /* ---------- opzioni di partenza ---------- */
  const maxThreat = deck => (ENABLED ? Math.min(P.THREATS.length, Math.max(st.rank >= P.HQ_RANK_MIN_THREAT ? 1 : 0, st.threats[deck] || 0)) : 0);
  function rankInfo() {
    const i = st.rank, nx = P.RANKS[i + 1] || null, cur = P.RANKS[i];
    return { index: i, n: cur.n, xp: st.xp, next: nx ? { n: nx.n, xp: nx.xp, need: nx.xp - st.xp, unlocks: nx.unlocks.map(u => u.text) } : null,
      pct: nx ? Math.round(100 * (st.xp - cur.xp) / (nx.xp - cur.xp)) : 100 };
  }
  function startOptions() {
    const decks = P.DECKS.map(d => ({ k: d.k, n: d.n, e: d.e, lesson: d.lesson, cond: d.cond, unlocked: ENABLED ? st.decks.includes(d.k) : d.k === 'standard', maxThreat: maxThreat(d.k) }));
    return { enabled: ENABLED, decks, threats: P.THREATS.map(t => ({ lvl: t.lvl, n: t.n, e: t.e, cond: t.cond })), sel: Object.assign({}, st.sel), hqEnabled: st.settings.hqEnabled,
      needsChoice: ENABLED && !AUTO && (decks.filter(d => d.unlocked).length > 1 || decks.some(d => d.unlocked && d.maxThreat > 0)) };
  }
  // Fotografia dell'inizio campagna, da salvare in S.run.prog: così comprare QG a campagna in corso non cambia la campagna.
  // Senza progressione (?playtest) o per salvataggi vecchi: Standard, minaccia 0, nessun effetto.
  function snapshot(deck, threat) {
    if (!ENABLED) return legacy();
    const dk = known(P.DECKS, deck) && (AUTO || st.decks.includes(deck)) ? deck : 'standard';
    const th = AUTO ? num(threat, P.THREATS.length) : Math.min(num(threat), maxThreat(dk));
    const hqOn = st.settings.hqEnabled;
    st.sel = { deck: dk, threat: th }; persist();
    return { deck: dk, threat: th, hq: hqOn, fx: effectsFor(dk, th, hqOn ? st.hq : null), seed: rand32(), shielded: 0 };
  }
  const legacy = () => ({ deck: 'standard', threat: 0, hq: false, fx: neutral(), seed: 0, shielded: 0 });
  // Effetti della partita che si sta per scegliere (QG se attivo + mazzo + minaccia). Il motore legge S.run.prog.fx, non questa funzione.
  const effects = () => (ENABLED ? effectsFor(st.sel.deck, st.sel.threat, st.settings.hqEnabled ? st.hq : null) : neutral());

  load();
  G.prog = {
    enabled: ENABLED, auto: AUTO, playtest: PLAYTEST,
    get state() { return st; },
    RANKS: P.RANKS, DECKS: P.DECKS, THREATS: P.THREATS, HQ: P.HQ, COSMETICS: P.COSMETICS,
    rng, neutral, mergeFx, effectsFor, effects, foeFor, startSetup, snapshot, legacy, startOptions, maxThreat, rankInfo, rankOf,
    addXp, serverFor, campaignBonus, serverHtml, grant, owns, owning: owns, buyHQ, hqLevel, hqList, setHq, equip, pool, applyCosmetics, reset, load, persist,
  };
  applyCosmetics();
})(window.SLC);
