/* Scudo, Sfida a due: SIMULATED round outcomes for bots of different skill (docs/design/10-duel.md).
   node tests/duel-sim.js [--n 4000] [--seed 7]
   Loads js/data.js and js/duel-rules.js in a vm, like tests/sim.js, and models one duel round:
   attacker builds a chain (budget, links, reserves) and bans 3 defenses; defender picks 10 defenses and plays three turns
   (G.DUEL.income credits a turn, hand 5 with guided draw, 3 discards, max 2 defenses a phase, a reserve needs two different defenses).
   The defender wins with R.defenderWins. Bots are not players: the numbers say how the rules lean, not how people play. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const sb = { window: {} }; vm.createContext(sb);
for (const f of ['js/data.js', 'js/duel-rules.js']) vm.runInContext(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), sb, { filename: f });
const G = sb.window.SLC, R = G.duelRules, DU = G.DUEL;
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? +process.argv[i + 1] : d; };
const N = arg('--n', 4000), SEED = arg('--seed', 7);
// what-if overrides of G.DUEL (income above 4 is not possible in the game: duel.js only takes credits away), e.g. --winBlocks 4 --income 3 --bans 4 --maxRes 3 --deck 8
['winBlocks', 'winWith7', 'income', 'bans', 'maxRes', 'deck', 'budget'].forEach(k => { const v = arg('--' + k, null); if (v !== null) DU[k] = v; });
function rngOf(seed) { let s = seed >>> 0; const r = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = n => Math.floor(r() * n); r.pick = a => a[r.int(a.length)]; r.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }; return r; }
const HAND = 5, INCOME = DU.income || 4, DISCARDS = 3;
const D = k => G.D[k], stops = (k, t) => D(k).x.includes(t);
const phaseTechs = p => { if (!p) return G.TECH[0].map(t => t.k); const o = []; G.TECH[p - 1].forEach(t => (DU.links[t.k] || []).forEach(k => { if (!o.includes(k)) o.push(k); })); return o; };
const phasesOf = k => [...new Set(D(k).x.map(t => G.T[t].p))];

/* ---------- attacker ---------- */
function attack(rng, A) {
  const chain = R.autofill([], {}, rng), res = {};
  const want = A.reserves === 'max' ? DU.maxRes : A.reserves === 'none' ? 0 : rng.int(DU.maxRes + 1);
  for (const p of rng.shuffle([0, 1, 2, 3, 4, 5, 6])) {
    if (Object.keys(res).length >= want) break;
    const o = R.options(chain, p).filter(k => R.canReserve(chain, res, p, k));
    if (o.length) res[p] = rng.pick(o);
  }
  let bans = [];
  if (A.bans === 'smart') {
    // shut a whole phase: both stoppers of the technique with the fewest stoppers, phase 7 first; then the best remaining stopper
    const order = [6, 5, 4, 3, 2, 1, 0].sort((a, b) => G.DEFS.filter(d => stops(d.k, chain[a])).length - G.DEFS.filter(d => stops(d.k, chain[b])).length);
    for (const p of order) {
      const st = G.DEFS.filter(d => stops(d.k, chain[p]) || (res[p] && stops(d.k, res[p]))).map(d => d.k);
      if (st.length <= DU.bans - bans.length) { bans = bans.concat(st.filter(k => !bans.includes(k))); }
      if (bans.length >= DU.bans - 1) break;
    }
    const hit = G.DEFS.map(d => d.k).filter(k => !bans.includes(k)).sort((a, b) => chain.filter(t => stops(b, t)).length - chain.filter(t => stops(a, t)).length);
    while (bans.length < DU.bans) bans.push(hit.shift());
  } else bans = R.autoBans([], rng);
  return { chain, res, bans: bans.slice(0, DU.bans) };
}

/* ---------- defender ---------- */
// belief[p]: the technique the defender thinks is in phase p (expert reads every clue right; novice with probability q)
function beliefs(rng, atk, Dk) {
  return atk.chain.map((t, p) => (rng() < Dk.q ? t : rng.pick(phaseTechs(p))));
}
function buildDeck(rng, atk, Dk, bel) {
  const allowed = R.allowedDefs(atk.bans), deck = [];
  const add = k => { if (k && !deck.includes(k) && deck.length < DU.deck) deck.push(k); };
  const cheapest = (t, not) => allowed.filter(k => stops(k, t) && !not.includes(k)).sort((a, b) => D(a).c - D(b).c || rng() - .5)[0];
  if (Dk.deck === 'random') return rng.shuffle(allowed).slice(0, DU.deck);
  [6, 0, 1, 2, 3, 4, 5].forEach(p => add(cheapest(bel[p], deck)));
  // reserve badge: the defender knows there is a second technique; covers the most likely other candidate
  Object.keys(atk.res).forEach(p => { const o = phaseTechs(+p).filter(t => t !== bel[p]); add(cheapest(rng.pick(o), deck)); });
  rng.shuffle(allowed).sort((a, b) => D(b).x.length - D(a).x.length).forEach(add);
  return deck;
}
function playRound(rng, atk, Dk) {
  const bel = beliefs(rng, atk, Dk);
  if (Dk.scouts) { let left = DU.scouts; for (const p of [6, 5, 4]) if (left > 0 && bel[p] !== atk.chain[p] && rng() < .5) { left--; bel[p] = atk.chain[p]; } }   // DU.scouts analyses, used on doubtful late phases
  const deck = buildDeck(rng, atk, Dk, bel);
  let draw = rng.shuffle(deck), pile = [], hand = [], credits = 0, discards = DISCARDS;
  const result = Array(7).fill(null), placed = Array.from({ length: 7 }, () => []);
  const drawOne = (open) => { if (!draw.length) { draw = rng.shuffle(pile); pile = []; } for (let i = draw.length - 1; i >= 0; i--) if (phasesOf(draw[i]).some(p => open.includes(p))) return draw.splice(i, 1)[0]; return draw.pop(); };
  G.TURNS.forEach((T, t) => {
    credits += INCOME;
    const open = [0, 1, 2, 3, 4, 5, 6].filter(p => result[p] === null);
    while (hand.length < HAND) { const c = drawOne(T.ph); if (!c) break; hand.push(c); }
    // discard cards with no use now or later
    for (const c of hand.slice()) if (discards > 0 && !phasesOf(c).some(p => open.includes(p))) { discards--; hand.splice(hand.indexOf(c), 1); pile.push(c); const n = drawOne(T.ph); if (n) hand.push(n); }
    const order = T.ph.slice().sort((a, b) => (b === 6) - (a === 6));
    for (const p of order) {
      const want = [bel[p]];
      if (atk.res[p]) want.push(phaseTechs(p).find(k => k !== bel[p] && hand.some(c => stops(c, k) && !stops(c, bel[p]))) || null);
      for (const t of want) {
        if (!t || placed[p].length >= 2) continue;
        const c = hand.filter(c => stops(c, t) && !placed[p].includes(c) && D(c).c <= credits).sort((a, b) => D(a).c - D(b).c)[0];
        if (Dk.random) { const r = hand.filter(c => phasesOf(c).includes(p) && D(c).c <= credits); if (r.length && rng() < .6) { const x = rng.pick(r); placed[p].push(x); credits -= D(x).c; hand.splice(hand.indexOf(x), 1); } continue; }
        if (c) { placed[p].push(c); credits -= D(c).c; hand.splice(hand.indexOf(c), 1); }
      }
    }
    for (const p of T.ph) {
      const tech = atk.chain[p], alt = atk.res[p], cs = placed[p];
      const b1 = cs.find(c => stops(c, tech));
      let ok = false;
      if (b1 && alt) ok = cs.some(x => stops(x, tech) && cs.some(y => y !== x && stops(y, alt)));
      else ok = !!b1;
      result[p] = ok ? 'ok' : 'ko';
      cs.forEach(c => pile.push(c));
    }
  });
  return { win: R.defenderWins(result), n: R.blockedCount(result), p7: result[6] === 'ok', credits };
}

const ATK = { random: { bans: 'random', reserves: 'any' }, smart: { bans: 'smart', reserves: 'max' } };
const DEF = { random: { q: 0, deck: 'random', random: true }, novice: { q: .55, deck: 'cover', scouts: true }, expert: { q: 1, deck: 'cover' } };
console.log(`SIMULATED duel rounds, n=${N} per cell, seed ${SEED}, winBlocks ${DU.winBlocks}, winWith7 ${DU.winWith7}, income ${INCOME}`);
console.log('attacker \\ defender'.padEnd(22) + Object.keys(DEF).map(k => k.padStart(26)).join(''));
for (const [an, A] of Object.entries(ATK)) {
  let line = an.padEnd(22);
  for (const [dn, Dk] of Object.entries(DEF)) {
    const rng = rngOf(SEED); let w = 0, b = 0, p7 = 0;
    for (let i = 0; i < N; i++) { const r = playRound(rng, attack(rng, A), Dk); w += r.win; b += r.n; p7 += r.p7; }
    line += `def ${(100 * w / N).toFixed(1)}% blk ${(b / N).toFixed(2)} p7 ${(100 * p7 / N).toFixed(0)}%`.padStart(26);
  }
  console.log(line);
}
