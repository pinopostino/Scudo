/* Scudo, Sfida a due: regole pure, senza DOM (docs/design/10-duel.md). Le usa js/game/duel.js; tests/check-duel.js le verifica in node.
   chain = tecniche scelte dall'attaccante, una per fase in ordine (chain[0] = fase 1); res = { fase: tecnica di riserva }.
   rng = funzione che restituisce un numero in [0, 1) (Math.random in gioco, un generatore con seme nei test).
   Si usano map/forEach e mai filter sulle liste di G.DEFS e G.TECH: js/game/act2.js e duel.js ridefiniscono filter per nascondere carte. */
window.SLC = window.SLC || {};
(function (G) {
  const DU = () => G.DUEL;
  const cost = k => DU().cost[k] || 0;
  const pick = (list, rng) => list[Math.floor(rng() * list.length) % list.length];
  const keep = (list, fn) => { const out = []; list.forEach(x => { if (fn(x)) out.push(x); }); return out; };

  // Tecniche che l'attaccante può scegliere nella fase p: tutte quelle della fase 1, poi quelle aperte dalla tecnica della fase prima.
  function options(chain, p) {
    if (p === 0) return G.TECH[0].map(t => t.k);
    return (DU().links[chain[p - 1]] || []).slice();
  }
  function spent(chain, res) {
    let s = 0;
    chain.forEach(k => { s += cost(k); });
    Object.keys(res || {}).forEach(p => { s += cost(res[p]); });
    return s;
  }
  // Costo minimo per completare la catena dalla fase p in poi, partendo dalla tecnica k scelta nella fase p (k compresa).
  const memo = {};
  function best(k, p) {
    const key = k + ':' + p;
    if (memo[key] !== undefined) return memo[key];
    let v = cost(k);
    if (p < 6) v += Math.min(...(DU().links[k] || []).map(n => best(n, p + 1)));
    memo[key] = v;
    return v;
  }
  // Costo minimo delle fasi da p a 7 ancora da riempire, dato chain[p - 1].
  function minRest(chain, p) {
    if (p >= 7) return 0;
    return Math.min(...options(chain, p).map(k => best(k, p)));
  }
  const resBefore = (res, p) => { const o = {}; Object.keys(res || {}).forEach(q => { if (+q < p) o[q] = res[q]; }); return o; };
  function canPick(chain, res, p, k) {
    if (!options(chain, p).includes(k)) return false;
    return spent(chain.slice(0, p), resBefore(res, p)) + best(k, p) <= DU().budget;
  }
  function canReserve(chain, res, p, k) {
    res = res || {};
    if (!chain[p] || res[p] || k === chain[p] || Object.keys(res).length >= DU().maxRes) return false;
    if (!options(chain, p).includes(k)) return false;
    return spent(chain, res) + cost(k) + minRest(chain, chain.length) <= DU().budget;
  }
  function truncate(chain, res, p) { return { chain: chain.slice(0, p), res: resBefore(res, p) }; }
  // Allo scadere del tempo: le fasi vuote si riempiono a caso tra le scelte possibili e pagabili. Nessuna riserva in più.
  function autofill(chain, res, rng) {
    const c = chain.slice();
    for (let p = c.length; p < 7; p++) {
      const opts = options(c, p), ok = keep(opts, k => canPick(c, res, p, k));
      c.push(ok.length ? pick(ok, rng) : opts.slice().sort((a, b) => best(a, p) - best(b, p))[0]);
    }
    return c;
  }
  const allKeys = () => G.DEFS.map(d => d.k);
  function autoBans(bans, rng) {
    const out = bans.slice(), rest = keep(allKeys(), k => !out.includes(k));
    while (out.length < DU().bans && rest.length) out.push(rest.splice(Math.floor(rng() * rest.length) % rest.length, 1)[0]);
    return out;
  }
  const allowedDefs = bans => keep(allKeys(), k => !bans.includes(k));
  function deckFill(allowed, picked, rng) {
    const out = picked.slice(), rest = keep(allowed, k => !out.includes(k));
    while (out.length < DU().deck && rest.length) out.push(rest.splice(Math.floor(rng() * rest.length) % rest.length, 1)[0]);
    return out;
  }

  // Round: result = S.enc.result (7 voci 'ok' | 'ko' | null). Una fase con riserva è 'ok' solo se è bloccata anche la riserva.
  // Il difensore vince se blocca la fase 7 e almeno winWith7 altre fasi, oppure almeno winBlocks fasi qualsiasi.
  function blockedCount(result) { let n = 0; (result || []).forEach(r => { if (r === 'ok') n++; }); return n; }
  function defenderWins(result) {
    const n = blockedCount(result);
    return (!!result && result[6] === 'ok' && n - 1 >= DU().winWith7) || n >= DU().winBlocks;
  }

  // Pannello dei ban: quante difese non bandite possono ancora fermare la tecnica t. Con una riserva r servono due difese
  // diverse (una per tecnica), quindi left conta le difese che fanno parte di almeno una coppia valida e pairs le coppie.
  // left 0 = fase imparabile.
  function cover(t, r, bans) {
    const stop = k => keep(G.DEFS.map(d => d), d => d.x.includes(k) && !(bans || []).includes(d.k)).map(d => d.k);
    const a = stop(t);
    if (!r) return { left: a.length, pairs: a.length };
    const b = stop(r), used = new Set(), seen = new Set();
    a.forEach(x => b.forEach(y => { if (x !== y) { used.add(x); used.add(y); seen.add([x, y].sort().join('|')); } }));
    return { left: used.size, pairs: seen.size };
  }
  G.duelRules = { cover, blockedCount, defenderWins, options, cost, spent, minRest, canPick, canReserve, truncate, autofill, autoBans, allowedDefs, deckFill };
})(window.SLC);
