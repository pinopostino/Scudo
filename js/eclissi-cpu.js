/* Scudo, Operazione Eclissi (docs/design/12-eclissi.md): la squadra di Scudo come difensore controllato dal computer.
   Regole pure, senza DOM. Le usa js/game/eclissi.js (in partita, mossa per mossa sul tavolo vero) e tests/eclissi-sim.js (tassi SIMULATED).
   Modello: per ogni fase il difensore legge l'indizio e indovina la tecnica con probabilità q (il livello della città);
   se sbaglia, crede a una tecnica a caso tra quelle possibili in quella fase. Una carta scoperta (analisi o catena spezzata) dice la verità.
   Si usano forEach e mai filter sulle liste di G.DEFS e G.TECH: js/game/act2.js e duel.js ridefiniscono filter. */
window.SLC = window.SLC || {};
(function (G) {
  const keep = (list, fn) => { const out = []; list.forEach(x => { if (fn(x)) out.push(x); }); return out; };
  const pick = (a, rng) => a[Math.floor(rng() * a.length) % a.length];
  const shuffle = (a, rng) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const stops = (k, t) => !!(G.D[k] && t && G.D[k].x.includes(t));
  const phasesOf = k => { const out = []; G.D[k].x.forEach(t => { const p = G.T[t].p; if (!out.includes(p)) out.push(p); }); return out; };

  // Livello di Scudo città per città: q = indizi letti bene, scouts = analisi del SOC usate (al massimo G.DUEL.scouts).
  // Da tarare al playtest (tests/eclissi-sim.js, SIMULATED).
  const LEVELS = [
    { q: 0, scouts: 0 },
    { q: 0.1, scouts: 0 },
    { q: 0.25, scouts: 1 },
    { q: 0.35, scouts: 1 },
    { q: 0.5, scouts: 2 },
    { q: 0.6, scouts: 2 },
  ];
  const level = i => LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i))];

  // Tecniche possibili in una fase della sfida (le stesse icone che il difensore umano vede sotto l'indizio).
  function phaseTechs(p) {
    if (!p) return G.TECH[0].map(t => t.k);
    const out = [];
    G.TECH[p - 1].forEach(t => (G.DUEL.links[t.k] || []).forEach(k => { if (!out.includes(k)) out.push(k); }));
    return out;
  }
  function beliefs(chain, q, rng) {
    return chain.map((t, p) => (rng() < q ? t : pick(phaseTechs(p), rng)));
  }
  // 10 difese: per ogni fase (prima la 7) la più economica che ferma la tecnica creduta; per ogni riserva una carta per un'altra tecnica
  // possibile; il resto con le carte che coprono più tecniche.
  function deck(res, bans, bel, rng) {
    const allowed = G.duelRules.allowedDefs(bans), out = [], size = G.DUEL.deck;
    const add = k => { if (k && !out.includes(k) && out.length < size) out.push(k); };
    const cheapest = t => shuffle(keep(allowed, k => stops(k, t) && !out.includes(k)), rng).sort((a, b) => G.D[a].c - G.D[b].c)[0];
    [6, 0, 1, 2, 3, 4, 5].forEach(p => add(cheapest(bel[p])));
    Object.keys(res || {}).forEach(p => { const o = keep(phaseTechs(+p), t => t !== bel[p]); if (o.length) add(cheapest(pick(o, rng))); });
    shuffle(allowed, rng).sort((a, b) => G.D[b].x.length - G.D[a].x.length).forEach(add);
    return out;
  }
  // Fasi da analizzare in questo turno: le più avanzate ancora coperte, finché restano analisi.
  function scouts(phases, revealed, left) {
    const out = [];
    phases.slice().sort((a, b) => b - a).forEach(p => { if (out.length < left && !revealed[p]) out.push(p); });
    return out;
  }
  // Mosse di un turno. s = { hand: [{ id, k, cost }], credits, phases, result, placed: [[k...] per fase], know: tecnica creduta per fase, res: { fase: true } }.
  // Prima la fase 7, poi le altre in ordine; dove c'è una riserva serve una seconda difesa diversa per un'altra tecnica possibile.
  function moves(s) {
    const hand = s.hand.slice(), placed = s.placed.map(a => a.slice()), out = [];
    let credits = s.credits;
    const order = s.phases.slice().sort((a, b) => (b === 6) - (a === 6) || a - b);
    order.forEach(p => {
      if (s.result[p] !== null) return;
      const want = [s.know[p]];
      if (s.res && s.res[p]) want.push(phaseTechs(p).find(t => t !== s.know[p] && hand.some(c => stops(c.k, t) && !stops(c.k, s.know[p]))) || null);
      want.forEach(t => {
        if (!t || placed[p].length >= 2) return;
        const c = keep(hand, x => stops(x.k, t) && phasesOf(x.k).includes(p) && !placed[p].includes(x.k) && x.cost <= credits).sort((a, b) => a.cost - b.cost)[0];
        if (!c) return;
        out.push({ id: c.id, p });
        placed[p].push(c.k); credits -= c.cost; hand.splice(hand.indexOf(c), 1);
      });
    });
    return out;
  }
  G.eclCpu = { LEVELS, level, phaseTechs, beliefs, deck, scouts, moves, stops, phasesOf };
})(window.SLC);
