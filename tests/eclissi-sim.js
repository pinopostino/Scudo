/* Scudo, Operazione Eclissi: checks of the computer defender (js/eclissi-cpu.js) and SIMULATED win rates city by city.
   node tests/eclissi-sim.js [--n 3000] [--seed 7]
   Loads js/data.js, js/duel-rules.js and js/eclissi-cpu.js in a vm, like tests/duel-sim.js. One round follows the table:
   G.DUEL.income credits a turn (unspent credits stay), hand 5 with guided draw, cards no longer useful go back to the deck,
   max 2 defenses a phase, a reserve needs two different defenses, a blocked phase uncovers the next face-down card.
   Ends with ECLISSI CPU: OK when the checks pass. Bots are not players: the numbers say how the levels lean, not how people play. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { window: {} }; vm.createContext(sb);
for (const f of ['js/data.js', 'js/duel-rules.js', 'js/eclissi-cpu.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sb, { filename: f });
const G = sb.window.SLC, R = G.duelRules, DU = G.DUEL, C = G.eclCpu;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? +process.argv[i + 1] : d; };
const N = arg('--n', 3000), SEED = arg('--seed', 7);
function rngOf(seed) { let s = seed >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = n => Math.floor(r() * n); r.pick = a => a[r.int(a.length)]; r.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return r; }

let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } };

/* ---------- attackers (the human player) ---------- */
const stopsT = (k, t) => G.D[k].x.includes(t);
function attack(rng, smart) {
  const chain = R.autofill([], {}, rng), res = {};
  const want = smart ? DU.maxRes : rng.int(DU.maxRes + 1);
  for (const p of rng.shuffle([0, 1, 2, 3, 4, 5, 6])) {
    if (Object.keys(res).length >= want) break;
    const o = R.options(chain, p).filter(k => R.canReserve(chain, res, p, k));
    if (o.length) res[p] = rng.pick(o);
  }
  let bans = [];
  if (smart) {
    const order = [6, 5, 4, 3, 2, 1, 0].sort((a, b) => G.DEFS.filter(d => stopsT(d.k, chain[a])).length - G.DEFS.filter(d => stopsT(d.k, chain[b])).length);
    for (const p of order) {
      const st = G.DEFS.filter(d => stopsT(d.k, chain[p]) || (res[p] && stopsT(d.k, res[p]))).map(d => d.k);
      if (st.length <= DU.bans - bans.length) bans = bans.concat(st.filter(k => !bans.includes(k)));
      if (bans.length >= DU.bans - 1) break;
    }
    const hit = G.DEFS.map(d => d.k).filter(k => !bans.includes(k)).sort((a, b) => chain.filter(t => stopsT(b, t)).length - chain.filter(t => stopsT(a, t)).length);
    while (bans.length < DU.bans) bans.push(hit.shift());
  } else bans = R.autoBans([], rng);
  return { chain, res, bans: bans.slice(0, DU.bans) };
}

/* ---------- one round on the table, the defender played by eclissi-cpu ---------- */
function round(rng, atk, lv) {
  const bel = C.beliefs(atk.chain, lv.q, rng);
  const deck = C.deck(atk.res, atk.bans, bel, rng);
  check(deck.length === DU.deck && new Set(deck).size === deck.length, 'deck of ' + DU.deck + ' different cards: ' + deck.join(','));
  check(deck.every(k => !atk.bans.includes(k)), 'no banned card in the deck');
  let draw = rng.shuffle(deck), pile = [], hand = [], credits = 0, scoutsLeft = lv.scouts, id = 0;
  const result = Array(7).fill(null), placed = Array.from({ length: 7 }, () => []), revealed = Array(7).fill(false);
  const open = p => result[p] === null;
  const drawOne = ph => {
    if (!draw.length) { draw = rng.shuffle(pile); pile = []; }
    const later = [0, 1, 2, 3, 4, 5, 6].filter(p => p > ph[ph.length - 1] && open(p));
    for (const want of [ph.filter(open), later]) for (let i = draw.length - 1; i >= 0; i--) if (C.phasesOf(draw[i]).some(p => want.includes(p))) return draw.splice(i, 1)[0];
    return draw.pop();
  };
  G.TURNS.forEach((T, t) => {
    credits += DU.income;
    hand = hand.filter(c => { const keepIt = C.phasesOf(c.k).some(open); if (!keepIt) pile.push(c.k); return keepIt; });
    while (hand.length < 5) { const k = drawOne(T.ph); if (!k) break; hand.push({ id: id++, k, cost: G.D[k].c }); }
    C.scouts(T.ph, revealed, scoutsLeft).forEach(p => { revealed[p] = true; scoutsLeft--; });
    const know = atk.chain.map((k, p) => (revealed[p] ? k : bel[p]));
    const res = {}; Object.keys(atk.res).forEach(p => { res[p] = true; });
    const mv = C.moves({ hand, credits, phases: T.ph, result, placed: placed.map(a => a.slice()), know, res });
    mv.forEach(m => {
      const c = hand.find(x => x.id === m.id);
      check(!!c && C.phasesOf(c.k).includes(m.p) && T.ph.includes(m.p) && placed[m.p].length < 2 && c.cost <= credits, 'legal move');
      placed[m.p].push(c.k); credits -= c.cost; hand.splice(hand.indexOf(c), 1);
    });
    for (const p of T.ph) {
      const tech = atk.chain[p], alt = atk.res[p], cs = placed[p];
      const ok = alt ? cs.some(x => stopsT(x, tech) && cs.some(y => y !== x && stopsT(y, alt))) : cs.some(x => stopsT(x, tech));
      result[p] = ok ? 'ok' : 'ko';
      cs.forEach(k => pile.push(k));
      if (ok) { const later = G.TURNS.slice(t + 1).flatMap(x => x.ph), q = later.find(x => x > p && !revealed[x]); if (q !== undefined) revealed[q] = true; }
    }
  });
  return { def: R.defenderWins(result), n: R.blockedCount(result) };
}

console.log(`SIMULATED Operazione Eclissi rounds, n=${N} per cell, seed ${SEED}: attacker wins (the player) against the Scudo level of each city`);
console.log('city'.padEnd(8) + 'q'.padStart(6) + 'scouts'.padStart(8) + 'random attacker'.padStart(20) + 'smart attacker'.padStart(20));
C.LEVELS.forEach((lv, i) => {
  const cell = smart => { const rng = rngOf(SEED + i); let w = 0, b = 0; for (let k = 0; k < N; k++) { const r = round(rng, attack(rng, smart), lv); w += !r.def; b += r.n; } return `${(100 * w / N).toFixed(1)}% blk ${(b / N).toFixed(2)}`; };
  console.log(String(i + 1).padEnd(8) + String(lv.q).padStart(6) + String(lv.scouts).padStart(8) + cell(false).padStart(20) + cell(true).padStart(20));
});
check(C.LEVELS.length === 6, 'one level per city');
check(C.LEVELS.every((l, i) => !i || (l.q >= C.LEVELS[i - 1].q && l.scouts >= C.LEVELS[i - 1].scouts)), 'levels never get easier');
check(C.LEVELS.every(l => l.scouts <= DU.scouts), 'scouts within G.DUEL.scouts');
console.log(fails ? `ECLISSI CPU: ${fails} FAIL` : 'ECLISSI CPU: OK');
process.exitCode = fails ? 1 : 0;
