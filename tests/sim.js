#!/usr/bin/env node
/* R-02: headless balance simulator for Scudo (Break-The-Chain). ALL OUTPUT IS SIMULATED, never player data.

   Usage: node tests/sim.js [--n 1000] [--seed 20260101] [--no-loo]
          [--deck standard|budget|zerotrust|purple] [--threat 0..8] [--hq none|max|soc=2,backup=1,...]   (progression, see below)
          [--matrix]   prints only the progression table: completion rate per deck, threat level and HQ level (SIMULATED)
   Loads js/data.js in a vm context (fake window), re-implements the rules of js/game/{core,cards,attack,end,shop}.js
   with a seeded RNG (mulberry32; Math.random is never used), plays games with two bots and prints:
     - mission-by-mission win rates (isolated mission and inside a campaign)
     - leave-one-out win-rate delta per defense
   Before anything else it asserts 4 hand-computed sanity cases; if one fails the script exits 2.

   RULES REPRODUCED (source in brackets)
     - 3 turns per attack, phases 1-3 / 4-5 / 6-7 [G.TURNS]; credits +4 per turn, carried over [attack.js startTurn, INCOME]
     - hand 5, refilled at the start of each turn from the shuffled deck; deck = min(10, collection); empty draw pile
       reshuffles the discard pile; placed cards leave the game [cards.js drawCard/drawUp, core.js DECK_SIZE]
     - 3 discards per attack [DISCARDS]; one free SOC analysis per turn, others cost 1 credit [cards.js scout]
     - placement: the phase must be unresolved, not locked (Shadow IT), hold < 2 cards, be a phase where the card acts
       (any technique in d.x), and the cost must fit the credits [cards.js dropOn]; editions: foil +20, cert -1 cost, holo +1 Molt
     - resolution: first placed card that stops the technique blocks; with reserves > 0 and another technique in the pool
       the attacker falls back (spends a reserve), and the phase is won only by two DIFFERENT defenses (one per technique) [attack.js resolvePhase]
     - block award: Copertura += p (+bonus), Molt += 2 in phases 1-3 or 1 in 4-7, +1 holo, +1 Zero Trust in 4-7 [attack.js award, multOf]; start Molt 1
     - a blocked phase reveals the first hidden card of a later turn; Honeypot does it on a passed phase [exposeNext]
     - win = Copertura x Molt >= goal AND phase 7 blocked (Difesa in profondita doubles Molt if >= 3 blocked phases had 2 cards) [end.js]
     - consequences: phase 5 passed -> +1 reserve next mission; phase 7 passed -> exfil: no known phases next mission,
       otherwise lose up to 3 funds; a loss costs 1 life (Polizza cyber absorbs it, not in the last mission);
       reward 5 + min(3, spare credits) + 2 for a boss on a win, 2 on a loss; start funds 4, 3 lives [end.js, boot.js]
     - shop between missions: 2 cards (wants first, price 3) + 1 edition card (price 4) + 2 jokers, max 4 non-debt jokers,
       upgrade +15 Copertura for 3 funds [shop.js]
     - all 11 jokers are implemented in the engine (honey, depth, shadow, intern, bounty, legacy, purple, zerotrust,
       insurance, soc247, tabletop) plus the bosses Silenzioso and Venerdi sera.

   PROGRESSION (docs/design/05-progression-rewards.md; all numbers are proposals). js/game/profile.js is loaded in the same vm and gives the
   same effects as the game (G.prog.effectsFor, foeFor, startSetup): starting deck and jokers, threat levels, HQ upgrades. With no flags the output is
   identical to the version without progression (Standard, threat 0, no HQ). Not modelled: the HQ fallback display (it is information, the bots ignore it).
   The greedy bot redraws its first hand (HQ, Formazione livello 1+) when fewer than 3 cards can stop anything: that threshold is a proposal.

   SIMPLIFICATIONS (also printed in the output)
     - Bots never accept debt jokers (Shadow IT, Sistema legacy), never sell jokers, never pay for "Nuove offerte". The engine supports them.
     - Placement is final (the player can take a card back in the real game, a bot never does) and bots only place on the phases of the current turn.
     - Random bot: random 10-card deck, random legal placements until nothing fits, no scouting, no discards, buys random shop offers with p=0.5.
     - Greedy bot: deck by coverage of the briefing pool, uses only free SOC analyses, discards cards that cannot stop anything,
       places by (expected points + Molt) per credit, phase 7 weighted x3; shop: wanted cards, then useful cards, jokers by fixed priority, then upgrade.
       It is a heuristic, not an optimal player; a human can do better or worse.
     - "Isolated mission" mode gives the bot the 14 starter cards plus the shop cards offered as `wants` up to that mission, no jokers,
       3 lives (an optimistic collection: the real shop only offers 2 wanted cards and funds are limited).
     - Stagista (intern): the free/lost cards are chosen by the seeded RNG exactly like the game (random), no animation timing.
     - UI-only behaviour (hints, save/resume, sounds, animations, quiz) is not modelled. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

/* ---------- load data ---------- */
const file = path.join(__dirname, '..', 'js', 'data.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
const profileFile = path.join(__dirname, '..', 'js', 'game', 'profile.js');
vm.runInContext(fs.readFileSync(profileFile, 'utf8'), sandbox, { filename: profileFile });
const G = sandbox.window.SLC, PG = G.prog;
// Sfida a due: the duel-only defenses never appear in a campaign, so the campaign simulation leaves them out.
for (let i = G.DEFS.length - 1; i >= 0; i--) if (G.DEFS[i].duel) G.DEFS.splice(i, 1);
// --act2: simulate Act II (G.FOES2, the 14 starters + G.ACT2.start, all defenses; the 5 Act II jokers are NOT modelled, so they are left out of the shop).
const ACT2 = process.argv.indexOf('--act2') >= 0;
// Scudo 3.0 boss signature mechanics (js/game/bosses.js) are ON by default; --no-bosses reproduces the old baseline.
const BOSSES = process.argv.indexOf('--no-bosses') < 0;
// Guided draw (js/game/cards.js drawCard/dropBricks) is ON by default; --no-guided reproduces the old random draw.
const GUIDED = process.argv.indexOf('--no-guided') < 0;
const FOES1 = G.FOES;
if (ACT2) G.FOES = G.FOES2;
const NEUTRAL = PG.neutral();
const fxOf = run => run.fx || NEUTRAL;
// Mission as the campaign sees it (threat and HQ change goal, reserves and hidden phases).
const foeOf = (run, i) => PG.foeFor(G.FOES[i === undefined ? run.enc : i], i === undefined ? run.enc : i, fxOf(run), run.pseed || 0);

/* ---------- constants (core.js) ---------- */
const HAND = 5, INCOME = 4, MAX_JOKERS = 4, LIVES = 3, DISCARDS = 3, DECK_SIZE = 10, START_FUNDS = 4;
const NMISSIONS = G.FOES.length;

/* ---------- seeded RNG ---------- */
function makeRng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = n => Math.floor(f() * n);
  const shuffle = arr => { const r = arr.slice(); for (let i = r.length - 1; i > 0; i--) { const j = int(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  return { f, int, shuffle };
}

/* ---------- cards ---------- */
const mkCard = (k, ed, bonus) => { const d = G.D[k]; return { d, ed: ed || null, bonus: bonus || 0, ph: [...new Set(d.x.map(t => G.T[t].p))] }; };
const costOf = c => Math.max(0, c.d.c - (c.ed === 'cert' ? 1 : 0));
const ptsOf = c => c.d.p + c.bonus + (c.ed === 'foil' ? 20 : 0);
const multOf = p => (p < 3 ? 2 : 1);

/* ---------- encounter engine (attack.js, cards.js, end.js) ---------- */
function newEnc(run, rng, o) {
  o = o || {};
  const foe = foeOf(run), fx = fxOf(run);
  const has = k => run.jokers.includes(k);
  const enc = {
    run, rng, foe, has, fx, boss: foe.boss ? foe.boss.k : null, sig: BOSSES ? foe.k : null, dark: null,
    chain: o.chain ? o.chain.map(k => G.T[k]) : foe.pool.map(list => G.T[list[rng.int(list.length)]]),
    revealed: Array(7).fill(false), result: Array(7).fill(null),
    placed: Array.from({ length: 7 }, () => []), locked: Array(7).fill(false),
    reserves: foe.reserves, turn: -1, credits: 0, chips: 0, mult: 1, blocked: 0, layers: 0,
    discards: DISCARDS + fx.discards, redraw: fx.redraw, freeScouts: 0, draw: rng.shuffle(run.deck), pile: [], hand: [],
  };
  if (run.flags.backdoor) enc.reserves++;
  const intelN = run.flags.noIntel ? 0 : foe.intel;
  run.flags = {};
  if (has('shadow')) enc.locked[rng.int(6)] = true;             // never phase 7
  const unsure = [0, 1, 2, 3, 4, 5, 6].filter(p => foe.pool[p].length > 1 || foe.hide.includes(p));
  const intel = (o.intel || rng.shuffle(unsure).slice(0, intelN)).slice();
  if (has('bounty') && !intel.includes(3) && run.funds > 0) { run.funds--; intel.push(3); }
  intel.forEach(p => { enc.revealed[p] = true; });
  return enc;
}
function drawCard(enc) {
  if (!enc.draw.length) { enc.draw = enc.rng.shuffle(enc.pile); enc.pile = []; }
  if (GUIDED) {
    const d = enc.draw, T = G.TURNS[Math.max(0, enc.turn)] || G.TURNS[0];
    const open = p => enc.result[p] === null && !enc.locked[p];
    const now = T.ph.filter(open), later = [0, 1, 2, 3, 4, 5, 6].filter(p => p > T.ph[T.ph.length - 1] && open(p));
    for (const want of [now, later]) for (let i = d.length - 1; i >= 0; i--) if (d[i].ph.some(p => want.includes(p))) return d.splice(i, 1)[0];
  }
  return enc.draw.pop();
}
const handSize = enc => HAND + (enc.has('tabletop') ? 1 : 0) - (enc.boss === 'friday' ? 1 : 0) + (enc.turn === 0 ? enc.fx.handFirst : 0);
// Minaccia interna (threat 7): one random card in the first hand cannot be placed this turn.
function markOff(enc) { if (enc.fx.offCard && enc.turn === 0 && enc.hand.length) enc.hand[enc.rng.int(enc.hand.length)].off = true; }
// Boss signature mechanics (js/game/bosses.js). Eclissi: one phase 1-6 without defenses is dark this turn (no new defenses).
// Gru Cenerina: from turn 2, one revealed unresolved card is face-down again. Sussurri: one non-free card in hand costs +1 this turn.
function bossTurn(enc, t) {
  enc.dark = null;
  [...enc.hand, ...enc.placed.flat()].forEach(s => { s.fat = false; });
  if (enc.sig === 'eclissi') {
    const ok = [0, 1, 2, 3, 4, 5].filter(p => enc.result[p] === null && !enc.locked[p] && !enc.placed[p].length);
    if (ok.length) enc.dark = ok[enc.rng.int(ok.length)];
  } else if (enc.sig === 'gru' && t >= 1) {
    const ok = [0, 1, 2, 3, 4, 5, 6].filter(p => enc.revealed[p] && enc.result[p] === null);
    if (ok.length) enc.revealed[ok[enc.rng.int(ok.length)]] = false;
  } else if (enc.sig === 'sussurri') {
    const h = enc.hand.filter(s => !s.free);
    if (h.length) h[enc.rng.int(h.length)].fat = true;
  }
}
function startTurn(enc, t) {
  const F = enc.fx;
  enc.turn = t;
  enc.credits += Math.max(0, INCOME - (enc.has('legacy') ? 1 : 0) - (enc.boss === 'friday' ? 1 : 0) + F.creditAll + (t === 0 ? F.credit1 : 0) + (t === 1 ? F.credit2 : 0));
  enc.freeScouts = enc.boss === 'silent' ? 0 : (enc.has('soc247') && t === 0 ? 7 : (F.noFreeAfter1 && t > 0 ? 0 : 1)) + (t < F.socHq ? 1 : 0);
  [...enc.hand, ...enc.placed.flat()].forEach(s => { s.free = false; s.off = false; });
  if (GUIDED && t > 0) enc.hand = enc.hand.filter(s => { const dead = s.c.ph.every(p => enc.result[p] !== null || enc.locked[p]); if (dead) enc.pile.push(s.c); return !dead; });
  while (enc.hand.length < handSize(enc)) {
    const c = drawCard(enc);
    if (!c) break;
    enc.hand.push({ c, free: false });
  }
  if (enc.has('intern')) {
    const slots = enc.rng.shuffle(enc.hand);
    if (slots.length >= 2) {
      const [free, lost] = slots;
      enc.pile.push(lost.c); enc.hand = enc.hand.filter(s => s !== lost);
      free.free = true;
    }
  }
  markOff(enc);
  bossTurn(enc, t);
}
// QG, Formazione del personale: redraw the first hand once (cards go back to the deck; the Stagista's free card is lost).
function redrawHand(enc) {
  enc.redraw--;
  enc.hand.forEach(s => enc.pile.push(s.c)); enc.hand = [];
  enc.draw = enc.rng.shuffle(enc.draw.concat(enc.pile)); enc.pile = [];
  while (enc.hand.length < handSize(enc)) { const c = drawCard(enc); if (!c) break; enc.hand.push({ c, free: false }); }
  markOff(enc);
}
const slotCost = s => (s.free ? 0 : costOf(s.c) + (s.fat ? 1 : 0));
function canPlace(enc, s, p) {
  return enc.result[p] === null && !enc.locked[p] && enc.dark !== p && enc.placed[p].length < 2 && !s.off && s.c.ph.includes(p) && slotCost(s) <= enc.credits;
}
function place(enc, s, p) {
  if (!canPlace(enc, s, p)) return false;
  enc.credits -= slotCost(s); enc.placed[p].push(s); enc.hand = enc.hand.filter(x => x !== s);
  return true;
}
function scout(enc, p) {
  if (enc.revealed[p]) return false;
  const c = enc.freeScouts > 0 ? 0 : 1;
  if (enc.credits < c) return false;
  enc.credits -= c;
  if (enc.freeScouts > 0) enc.freeScouts--;
  enc.revealed[p] = true;
  return true;
}
function discard(enc, s) {
  if (enc.discards <= 0) return false;
  enc.discards--; enc.pile.push(s.c); enc.hand = enc.hand.filter(x => x !== s);
  const c = drawCard(enc);
  if (c) enc.hand.push({ c, free: false });
  return true;
}
function award(enc, card, p) {
  enc.chips += ptsOf(card);
  enc.mult += multOf(p) + (card.ed === 'holo' ? 1 : 0) + (enc.has('zerotrust') && p >= 3 ? 1 : 0);
}
function exposeNext(enc, p) {
  const later = G.TURNS.slice(enc.turn + 1).flatMap(T => T.ph);
  const q = later.find(x => x > p && !enc.revealed[x]);
  if (q !== undefined) enc.revealed[q] = true;
}
function resolvePhase(enc, p) {
  const cards = enc.placed[p], tech = enc.chain[p];
  const stops = (s, t) => s.c.d.x.includes(t.k);
  const entry = { p, ok: false, fallback: false };
  if (!enc.revealed[p]) enc.revealed[p] = true;
  const b1 = cards.find(s => stops(s, tech));
  let alt = null;
  if (b1 && enc.reserves > 0) {
    const list = enc.foe.pool[p].filter(k => k !== tech.k).map(k => G.T[k]);
    alt = list.length ? list[enc.rng.int(list.length)] : null;
  }
  if (alt) {
    enc.reserves--; enc.chain[p] = alt; enc.revealed[p] = true; entry.fallback = true;
    const pair = cards.flatMap(x => cards.filter(y => y.c.d.k !== x.c.d.k && stops(x, tech) && stops(y, alt)).map(y => [x, y]))[0];
    if (pair) {
      award(enc, pair[0].c, p); award(enc, pair[1].c, p);
      entry.ok = true;
      if (enc.has('purple')) enc.mult += 3;
    }
  } else if (b1) {
    award(enc, b1.c, p); entry.ok = true;
  }
  if (entry.ok) { enc.blocked++; if (cards.length >= 2) enc.layers++; }
  enc.result[p] = entry.ok ? 'ok' : 'ko';
  if (entry.ok) exposeNext(enc, p);
  else if (enc.has('honey')) exposeNext(enc, p);
  return entry;
}
function finishEnc(enc) {
  if (enc.has('depth') && enc.layers >= 3) enc.mult *= 2;
  const total = enc.chips * enc.mult, reached = enc.result[6] !== 'ok';
  return { win: total >= enc.foe.goal && !reached, total, reached, blocked: enc.blocked };
}
// Run-level consequences and reward (end.js endEncounter). Returns { dead, closing }.
function applyConsequences(run, enc, res) {
  const last = run.enc === NMISSIONS - 1, F = fxOf(run);
  let hqFunds = 0;
  if (enc.result[4] === 'ko') run.flags.backdoor = true;
  if (res.reached) {
    if (enc.chain[6].k === 'exfil') run.flags.noIntel = true;
    else run.funds -= Math.min(3, run.funds);
  }
  if (!res.win) {
    if (F.shield > (run.shielded | 0) && !last) { run.shielded = (run.shielded | 0) + 1; hqFunds += F.shieldFunds; }
    else if (run.jokers.includes('insurance') && !last) run.jokers = run.jokers.filter(k => k !== 'insurance');
    else run.lives--;
  }
  const dead = run.lives <= 0, closing = dead || last;
  run.funds += (closing ? 0 : res.win ? 5 + Math.min(3, enc.credits) + (enc.foe.boss ? 2 : 0) : 2) + (closing ? 0 : F.shopFunds) + hqFunds;
  return { dead, closing };
}
function playEncounter(run, bot, rng, o) {
  run.deck = bot.chooseDeck(run, rng);
  const enc = newEnc(run, rng, o);
  G.TURNS.forEach((T, t) => {
    startTurn(enc, t);
    bot.plan(enc);
    T.ph.forEach(p => resolvePhase(enc, p));
  });
  return { enc, res: finishEnc(enc) };
}

/* ---------- shop (shop.js) ---------- */
const nonDebt = run => run.jokers.filter(k => !G.J[k].debt).length;
function rollShop(run, rng, defs) {
  const next = G.FOES[run.enc + 1], eds = ['foil', 'holo', 'cert'], inDefs = k => defs.some(d => d.k === k), F = fxOf(run);
  const owned = new Set(run.coll.map(c => c.d.k)), cards = [];
  (next.wants || []).forEach(k => { if (inDefs(k) && !owned.has(k) && cards.length < 2) cards.push({ card: mkCard(k), price: 3 + F.price, sold: false }); });
  rng.shuffle(defs.filter(d => !owned.has(d.k) && !cards.some(o => o.card.d.k === d.k)))
    .forEach(d => { if (cards.length < 2 + F.shopCards) cards.push({ card: mkCard(d.k), price: 3 + F.price, sold: false }); });
  rng.shuffle(defs.filter(d => !cards.some(o => o.card.d.k === d.k)))
    .forEach(d => { if (cards.length < 3 + F.shopCards) cards.push({ card: mkCard(d.k, eds[rng.int(eds.length)]), price: 4 + F.price, sold: false }); });
  return { cards, jokers: rng.shuffle(G.JOKERS.filter(j => !j.act && !j.debt && !run.jokers.includes(j.k))).slice(0, 2 + F.shopJokers).map(j => ({ j, price: j.price + F.price, sold: false })) };
}
function buyCard(run, o) { if (o.sold || run.funds < o.price) return false; run.funds -= o.price; run.coll.push(o.card); o.sold = true; return true; }
function buyJoker(run, o) { if (o.sold || run.funds < o.price || nonDebt(run) >= MAX_JOKERS) return false; run.funds -= o.price; run.jokers.push(o.j.k); o.sold = true; return true; }
const upCost = run => 3 + fxOf(run).price;
function upgrade(run, card) { if (run.funds < upCost(run)) return false; run.funds -= upCost(run); card.bonus += 15; return true; }

/* ---------- bots ---------- */
const deckSize = run => Math.min(DECK_SIZE, run.coll.length);

const randomBot = {
  name: 'random',
  chooseDeck: (run, rng) => rng.shuffle(run.coll).slice(0, deckSize(run)),
  plan(enc) {
    const phases = G.TURNS[enc.turn].ph;
    for (;;) {
      const legal = [];
      enc.hand.forEach(s => phases.forEach(p => { if (canPlace(enc, s, p)) legal.push([s, p]); }));
      if (!legal.length) break;
      const [s, p] = legal[enc.rng.int(legal.length)];
      place(enc, s, p);
    }
  },
  shop(run, shop, rng) {
    const offers = rng.shuffle([...shop.cards.map(o => ['c', o]), ...shop.jokers.map(o => ['j', o])]);
    offers.forEach(([kind, o]) => { if (rng.f() < 0.5) (kind === 'c' ? buyCard : buyJoker)(run, o); });
  },
};

// What the player believes about a phase: the briefing pool, or every technique of the phase if the briefing hides it.
const belief = (foe, p) => (foe.hide.includes(p) ? G.TECH[p].filter(t => ACT2 || !t.act).map(t => t.k) : foe.pool[p]);
const W = p => (p === 6 ? 3 : 1);   // phase 7 decides the win
const blockVal = (c, p, enc) => ptsOf(c) + 25 * (multOf(p) + (c.ed === 'holo' ? 1 : 0) + (enc && enc.has('zerotrust') && p >= 3 ? 1 : 0));
// Expected value of a set of cards (slots) placed in phase p, over the techniques the bot thinks possible.
function phaseEV(enc, p, cards) {
  if (!cards.length) return 0;
  const pool = belief(enc.foe, p), cands = enc.revealed[p] ? [enc.chain[p].k] : pool;
  let total = 0;
  cands.forEach(t => {
    const b1 = cards.find(s => s.c.d.x.includes(t));
    if (!b1) return;
    const alts = pool.filter(k => k !== t);
    if (enc.reserves > 0 && alts.length) {
      let s = 0;
      alts.forEach(a => {
        const pair = cards.flatMap(x => cards.filter(y => y.c.d.k !== x.c.d.k && x.c.d.x.includes(t) && y.c.d.x.includes(a)).map(y => [x, y]))[0];
        if (pair) s += blockVal(pair[0].c, p, enc) + blockVal(pair[1].c, p, enc);
      });
      total += s / alts.length;
    } else total += blockVal(b1.c, p, enc);
  });
  return (total / cands.length) * W(p);
}
// Deck by coverage of the briefing pool (what a careful player reads before the mission).
function buildDeck(coll, foe, size) {
  const cnt = Array.from({ length: 7 }, () => ({})), chosen = [], used = new Set();
  const gainOf = c => {
    let g = 0;
    c.ph.forEach(p => {
      const pool = belief(foe, p);
      c.d.x.forEach(t => {
        if (G.T[t].p !== p || !pool.includes(t)) return;
        const n = (cnt[p][t] || []).length, has = (cnt[p][t] || []).includes(c.d.k);
        const w = n === 0 ? 1 : n === 1 && !has && foe.reserves > 0 ? 0.5 : 0;
        g += w / pool.length * W(p) * (ptsOf(c) + 25 * multOf(p)) / 50;
      });
    });
    return g / (0.6 + 0.2 * costOf(c));
  };
  while (chosen.length < size && chosen.length < coll.length) {
    let best = -1, bg = -1;
    coll.forEach((c, i) => { if (used.has(i)) return; const g = gainOf(c) + ptsOf(c) / (costOf(c) + 1) / 1e4; if (g > bg) { bg = g; best = i; } });
    used.add(best); chosen.push(coll[best]);
    coll[best].d.x.forEach(t => { const p = G.T[t].p; (cnt[p][t] = cnt[p][t] || []).push(coll[best].d.k); });
  }
  return chosen;
}
const deckGain = (coll, foe, extra) => {
  const score = cs => { const d = buildDeck(cs, foe, Math.min(DECK_SIZE, cs.length)); let s = 0; const cnt = Array.from({ length: 7 }, () => ({}));
    d.forEach(c => c.d.x.forEach(t => { const p = G.T[t].p; (cnt[p][t] = cnt[p][t] || new Set()).add(c.d.k); }));
    for (let p = 0; p < 7; p++) { const pool = belief(foe, p); pool.forEach(t => { const n = cnt[p][t] ? cnt[p][t].size : 0; s += W(p) / pool.length * (n >= 1 ? 1 : 0) + (foe.reserves > 0 && n >= 2 ? 0.25 * W(p) / pool.length : 0); }); }
    return s; };
  return score(coll.concat([extra])) - score(coll);
};
const JOKER_PRIORITY = ['tabletop', 'zerotrust', 'depth', 'purple', 'honey', 'soc247', 'insurance', 'bounty'];
const greedyBot = {
  name: 'greedy',
  chooseDeck: (run) => buildDeck(run.coll, foeOf(run), deckSize(run)),
  plan(enc) {
    const phases = G.TURNS[enc.turn].ph;
    const open = p => enc.result[p] === null && !enc.locked[p];
    // 0. HQ redraw of the first hand when fewer than 3 cards can stop anything (threshold: proposal)
    if (enc.turn === 0 && enc.redraw > 0 && enc.hand.filter(s => [0, 1, 2, 3, 4, 5, 6].some(p => open(p) && s.c.ph.includes(p) && phaseEV(enc, p, [s]) > 0)).length < 3) redrawHand(enc);
    // 1. free SOC analyses on uncertain phases, phase 7 first
    const unsure = () => [6, 5, 4, 3, 2, 1, 0].filter(p => open(p) && !enc.revealed[p] && (belief(enc.foe, p).length > 1));
    while (enc.freeScouts > 0) { const l = unsure(); if (!l.length) break; scout(enc, l[0]); }
    // 2. discard cards that cannot stop anything in any open phase
    enc.hand.slice().forEach(s => {
      if (enc.discards <= 0) return;
      const useful = [0, 1, 2, 3, 4, 5, 6].some(p => open(p) && s.c.ph.includes(p) && phaseEV(enc, p, [s]) > 0);
      if (!useful) discard(enc, s);
    });
    // 3. place by marginal expected value per credit
    for (;;) {
      // Options: one card in a phase, or two cards together (a fallback needs a pair, so a single card can be worth 0 alone).
      let best = null, br = 0;
      phases.forEach(p => {
        if (enc.dark === p) return;
        const base = phaseEV(enc, p, enc.placed[p]);
        enc.hand.forEach((s, i) => {
          if (!canPlace(enc, s, p)) return;
          const g1 = phaseEV(enc, p, enc.placed[p].concat([s])) - base, c1 = slotCost(s);
          if (g1 > 0 && g1 / Math.max(0.5, c1) > br) { br = g1 / Math.max(0.5, c1); best = [[s], p]; }
          if (enc.placed[p].length !== 0) return;
          enc.hand.forEach((t, j) => {
            if (j <= i || !s.c.ph.includes(p) || !t.c.ph.includes(p) || slotCost(s) + slotCost(t) > enc.credits) return;
            const g2 = phaseEV(enc, p, [s, t]) - base, c2 = slotCost(s) + slotCost(t);
            if (g2 > 0 && g2 / Math.max(0.5, c2) > br) { br = g2 / Math.max(0.5, c2); best = [[s, t], p]; }
          });
        });
      });
      if (!best) break;
      best[0].forEach(s => place(enc, s, best[1]));
    }
  },
  shop(run, shop) {
    const next = foeOf(run, run.enc + 1);
    // cards: biggest gain for the next mission first
    const offers = shop.cards.map(o => ({ o, g: deckGain(run.coll, next, o.card) / o.price })).sort((a, b) => b.g - a.g);
    offers.forEach(x => { if (x.g > 0.02) buyCard(run, x.o); });
    JOKER_PRIORITY.forEach(k => { const o = shop.jokers.find(j => j.j.k === k); if (o) buyJoker(run, o); });
    while (run.funds >= upCost(run)) {   // upgrade the highest-value deck card
      const deck = buildDeck(run.coll, next, deckSize(run));
      upgrade(run, deck.slice().sort((a, b) => ptsOf(b) - ptsOf(a))[0]);
    }
  },
};

/* ---------- campaign and isolated-mission drivers ---------- */
// cfg = { fx } from makeCfg: starting deck/jokers/funds/Resilienza and the upgraded defenses come from the same G.prog.startSetup as the game.
function newRunFor(seed, defs, cfg) {
  const fx = cfg.fx, S0 = PG.startSetup(fx, defs, { funds: START_FUNDS, lives: LIVES }), coll = S0.keys.map(k => mkCard(k));
  if (ACT2) G.ACT2.start.forEach(k => { if (!S0.keys.includes(k)) coll.push(mkCard(k)); });
  S0.upgrades.forEach(k => { coll.find(c => c.d.k === k).bonus += S0.upgAmt; });
  return { enc: 0, lives: S0.lives, funds: S0.funds, coll, deck: [], jokers: S0.jokers.slice(), flags: {}, fx, pseed: (seed * 2654435761) >>> 0, shielded: 0 };
}
function runCampaign(seed, bot, defs, cfg) {
  const rng = makeRng(seed);
  const run = newRunFor(seed, defs, cfg || CFG);
  const missions = Array(NMISSIONS).fill(null);
  for (;;) {
    const { enc, res } = playEncounter(run, bot, rng);
    missions[run.enc] = { win: res.win, total: res.total, blocked: res.blocked };
    const { closing } = applyConsequences(run, enc, res);
    if (closing) break;
    bot.shop(run, rollShop(run, rng, defs), rng);
    run.enc++;
  }
  const won = missions.filter(m => m && m.win).length;
  return { missions, won, completed: !!(missions[NMISSIONS - 1] && missions[NMISSIONS - 1].win), jokers: run.jokers.slice() };
}
function runIsolated(m, seed, bot, defs) {
  const rng = makeRng(seed), base = newRunFor(seed, defs, CFG), coll = base.coll, have = new Set(coll.map(c => c.d.k));
  G.FOES.slice(1, m + 1).forEach(f => (f.wants || []).forEach(k => { if (!have.has(k) && defs.some(d => d.k === k)) { have.add(k); coll.push(mkCard(k)); } }));
  const run = Object.assign(base, { enc: m, coll });
  const { res } = playEncounter(run, bot, rng);
  return res;
}

/* ---------- sanity cases (hand-computed from js/game/) ---------- */
function runSanity() {
  const fails = [];
  const expect = (name, got, want) => { if (got !== want) fails.push(`${name}: got ${got}, expected ${want}`); };
  // Build an encounter on mission m with a fixed chain and cards placed directly (credits are not the point here).
  function scenario(m, chain, jokers, placements, intel) {
    const run = { enc: m, lives: LIVES, funds: 4, coll: [], deck: [], jokers: jokers || [], flags: {} };
    const rng = makeRng(1), enc = newEnc(run, rng, { chain, intel: intel || [] });
    enc.credits = 99; enc.turn = 0;
    placements.forEach(([k, p, ed]) => { const s = { c: mkCard(k, ed), free: false }; enc.hand.push(s); if (!place(enc, s, p)) throw new Error('sanity placement refused ' + k + ' ' + p); });
    return enc;
  }
  const run7 = enc => { for (let p = 0; p < 7; p++) { enc.turn = p < 3 ? 0 : p < 5 ? 1 : 2; resolvePhase(enc, p); } return finishEnc(enc); };
  const M1 = ['scan', 'tool', 'phish', 'pubexp', 'acct', 'c2web', 'exfil'];

  // Case 1: Hardening (30) blocks scan in phase 1 (+2 Molt), Patch (40) blocks pubexp in phase 4 (+1 Molt), nothing else.
  // chips 30+40 = 70, Molt 1+2+1 = 4, total 280. (Hardening alone: 30 x 3 = 90.)
  let e = scenario(0, M1, [], [['hard', 0], ['patch', 3]]); run7(e);
  expect('case 1 chips', e.chips, 70); expect('case 1 mult', e.mult, 4); expect('case 1 total', e.chips * e.mult, 280);

  // Case 2: Mission 2 (1 reserve), phase 3 pool [phish, usb], chain phish. Filter email (40) stops phish, the fallback is forced to usb,
  // USB block (25) stops usb: two different defenses -> double block, +2 Molt each (phase 3). chips 65, Molt 1+2+2 = 5, total 325.
  // With Purple team: +3 Molt -> 8, total 520. Two copies of Formazione (same key) do not make a pair: phase fails, chips 0.
  const M2 = ['osint', 'maldev', 'phish', 'macro', 'autorun', 'c2web', 'ransom'];
  e = scenario(1, M2, [], [['mailf', 2], ['usbb', 2]]); const r2 = resolvePhase(e, 2);
  expect('case 2 ok', r2.ok, true); expect('case 2 chips', e.chips, 65); expect('case 2 mult', e.mult, 5); expect('case 2 total', e.chips * e.mult, 325); expect('case 2 reserves', e.reserves, 0);
  e = scenario(1, M2, ['purple'], [['mailf', 2], ['usbb', 2]]); resolvePhase(e, 2);
  expect('case 2 purple total', e.chips * e.mult, 520);
  e = scenario(1, M2, [], [['train', 2], ['train', 2]]); const r2b = resolvePhase(e, 2);
  expect('case 2 same-key pair fails', r2b.ok, false); expect('case 2 same-key chips', e.chips, 0);

  // Case 3: win rule on mission 1 (goal 350). Hardening 30 (+2), Filtro email 40 (+2), Patch 40 (+1) and DLP 35 on exfil in phase 7 (+1):
  // chips 145, Molt 1+2+2+1+1 = 7, total 1015 >= 350 and phase 7 blocked: WIN.
  // The same without DLP: chips 110, Molt 6, total 660 >= 350 but phase 7 passes: LOSS.
  e = scenario(0, M1, [], [['hard', 0], ['mailf', 2], ['patch', 3], ['dlp', 6]]); let r = run7(e);
  expect('case 3 total with dlp', r.total, 1015); expect('case 3 win with dlp', r.win, true);
  e = scenario(0, M1, [], [['hard', 0], ['mailf', 2], ['patch', 3]]); r = run7(e);
  expect('case 3 total without dlp', r.total, 660); expect('case 3 win without dlp', r.win, false);

  // Case 4: editions and jokers. Holographic Patch (40) in phase 4 with Zero Trust: Molt 1 + 1 (phase 4) + 1 (holo) + 1 (Zero Trust) = 4, total 160.
  // Foil Hardening in phase 1: 30 + 20 = 50 Copertura, Molt 3, total 150. Certified Patch costs 1 credit instead of 2.
  e = scenario(0, M1, ['zerotrust'], [['patch', 3, 'holo']]); resolvePhase(e, 3);
  expect('case 4 holo+zerotrust mult', e.mult, 4); expect('case 4 total', e.chips * e.mult, 160);
  e = scenario(0, M1, [], [['hard', 0, 'foil']]); resolvePhase(e, 0);
  expect('case 4 foil total', e.chips * e.mult, 150);
  expect('case 4 cert cost', costOf(mkCard('patch', 'cert')), 1);

  if (fails.length) { console.error('SANITY CASES FAILED:\n  ' + fails.join('\n  ')); process.exit(2); }
  return 4;
}

/* ---------- statistics ---------- */
const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))); };
const pct = x => (100 * x).toFixed(1).padStart(5) + '%';

/* ---------- main ---------- */
function arg(name, def) { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : def; }
const N = +arg('n', 1000), SEED = +arg('seed', 20260101), LOO = process.argv.indexOf('--no-loo') < 0;
// Progression config: --hq none | max | key=level,key=level (keys: soc backup budget train intel harden crisis isac).
function parseHq(s) {
  if (!s || s === 'none') return null;
  if (s === 'max') return 'max';
  const o = {}; s.split(',').forEach(kv => { const [k, v] = kv.split('='); if (!G.PROG.HQ.some(h => h.k === k)) throw new Error('unknown HQ key ' + k); o[k] = +v; });
  return o;
}
function makeCfg(deck, threat, hq) {
  if (!G.PROG.DECKS.some(d => d.k === deck)) throw new Error('unknown deck ' + deck);
  return { deck, threat, hq, fx: PG.effectsFor(deck, threat, hq) };
}
const hqName = hq => (!hq ? 'none' : hq === 'max' ? 'max' : JSON.stringify(hq));
const CFG = makeCfg(arg('deck', 'standard'), +arg('threat', 0), parseHq(arg('hq', 'none')));
const MATRIX = process.argv.indexOf('--matrix') >= 0;
const bots = [randomBot, greedyBot];
G.FOES = FOES1; const nSanity = runSanity(); if (ACT2) G.FOES = G.FOES2;   // the hand-computed cases use Act I missions

console.log('=== SCUDO BALANCE SIMULATION (R-02) - ALL NUMBERS ARE SIMULATED, NOT PLAYER RESULTS ===');
console.log(`games per mission and bot: ${N}, seed: ${SEED}, sanity cases passed: ${nSanity} (4 hand-computed, asserted at startup)`);
if (CFG.deck !== 'standard' || CFG.threat || CFG.hq) console.log(`PROGRESSION (SIMULATED): deck ${CFG.deck}, threat level ${CFG.threat}, HQ ${hqName(CFG.hq)}`);

// --matrix: completion rate of the campaign per configuration, both bots, same seeds. Deltas are against Standard, threat 0, no HQ.
if (MATRIX) {
  const rows = [], add = (label, deck, threat, hq) => rows.push({ label, cfg: makeCfg(deck, threat, hq) });
  add('Standard threat 0 no HQ', 'standard', 0, null);
  add('Standard threat 0 full HQ', 'standard', 0, 'max');
  add('Standard threat 8 full HQ', 'standard', 8, 'max');
  G.PROG.DECKS.filter(d => d.k !== 'standard').forEach(d => add(`${d.n} threat 0 no HQ`, d.k, 0, null));
  G.PROG.DECKS.filter(d => d.k !== 'standard').forEach(d => add(`${d.n} threat 0 full HQ`, d.k, 0, 'max'));
  for (let t = 1; t <= 8; t++) add(`Standard threat ${t} no HQ`, 'standard', t, null);
  for (let t = 1; t <= 7; t++) add(`Standard threat ${t} full HQ`, 'standard', t, 'max');
  G.PROG.HQ.forEach(h => add(`Standard threat 0, HQ only ${h.k} ${h.lv.length}`, 'standard', 0, { [h.k]: h.lv.length }));
  console.log('\nTABLE P (SIMULATED) campaign completed | mean missions won, per bot (N campaigns each, same seeds)');
  console.log('configuration'.padEnd(44) + bots.map(b => b.name.padEnd(26)).join(''));
  const base = {};
  rows.forEach(r => {
    const cells = bots.map(bot => {
      const cs = []; for (let i = 0; i < N; i++) cs.push(runCampaign(SEED + i, bot, G.DEFS, r.cfg));
      const comp = mean(cs.map(c => (c.completed ? 1 : 0))), won = mean(cs.map(c => c.won));
      if (!base[bot.name]) base[bot.name] = comp;
      const d = (100 * (comp - base[bot.name])).toFixed(1);
      return `${pct(comp)} | ${won.toFixed(2)} (${d >= 0 ? '+' : ''}${d})`.padEnd(26);
    });
    console.log(r.label.padEnd(44) + cells.join(''));
  });
  console.log('\n(+x.x) = change in completion rate, in points, against Standard threat 0 no HQ. Bots ignore the HQ fallback display; SIMULATED, not player results.');
  process.exit(0);
}
console.log('Simplifications: bots never take debt jokers, sell jokers or refresh the shop; placement is final and only on the current turn;');
console.log('  random bot = random deck, random legal placements, random shop; greedy bot = coverage deck + expected-value placement (a heuristic, not an optimal player);');
console.log('  isolated mode = 14 starter cards + the shop cards offered as `wants` up to that mission, no jokers (optimistic). UI, hints, save/resume are not modelled.\n');

const allDefs = G.DEFS.filter(d => ACT2 || !d.act);
// 1. isolated mission
console.log('TABLE 1 (SIMULATED) isolated mission: win rate | mean Difesa/goal | mean phases blocked');
console.log('mission'.padEnd(42) + 'goal'.padStart(5) + '   ' + bots.map(b => b.name.padEnd(30)).join(''));
const iso = {};
G.FOES.forEach((foe, m) => {
  const cells = bots.map(bot => {
    const rs = []; for (let i = 0; i < N; i++) rs.push(runIsolated(m, SEED + i, bot, allDefs));
    iso[bot.name + m] = mean(rs.map(r => r.win ? 1 : 0));
    return `${pct(iso[bot.name + m])} | ${mean(rs.map(r => r.total)).toFixed(0).padStart(4)} | ${mean(rs.map(r => r.blocked)).toFixed(1)}`.padEnd(30);
  });
  console.log(`M${m + 1} ${foe.n} (${foe.city})`.padEnd(42) + String(foe.goal).padStart(5) + '   ' + cells.join(''));
});

// 2. campaign
console.log('\nTABLE 2 (SIMULATED) full campaign with shop and jokers: per mission win rate among runs that reached it (reached/N)');
const camp = {};
bots.forEach(bot => { camp[bot.name] = []; for (let i = 0; i < N; i++) camp[bot.name].push(runCampaign(SEED + i, bot, allDefs)); });
console.log('mission'.padEnd(42) + bots.map(b => b.name.padEnd(24)).join(''));
G.FOES.forEach((foe, m) => {
  const cells = bots.map(bot => {
    const reached = camp[bot.name].filter(c => c.missions[m]);
    const w = reached.filter(c => c.missions[m].win).length;
    return `${pct(reached.length ? w / reached.length : 0)} (${reached.length}/${N})`.padEnd(24);
  });
  console.log(`M${m + 1} ${foe.n}`.padEnd(42) + cells.join(''));
});
console.log('campaign completed'.padEnd(42) + bots.map(b => `${pct(mean(camp[b.name].map(c => c.completed ? 1 : 0)))}`.padEnd(24)).join(''));
console.log('mean missions won'.padEnd(42) + bots.map(b => mean(camp[b.name].map(c => c.won)).toFixed(2).padEnd(24)).join(''));
const jk = {}; camp.greedy.forEach(c => c.jokers.forEach(k => { jk[k] = (jk[k] || 0) + 1; }));
console.log('greedy jokers owned at the end (share of runs): ' + (Object.keys(jk).sort((a, b) => jk[b] - jk[a]).map(k => `${k} ${(100 * jk[k] / N).toFixed(0)}%`).join(', ') || 'none'));

// 3. leave-one-out
let flags = [];
if (LOO) {
  console.log('\nTABLE 3 (SIMULATED) leave-one-out per defense: the card is removed from the starter collection and the shop. Same seeds as the baseline.');
  console.log('delta = change in missions won per campaign (negative = the card matters); z = delta / standard error of the paired difference;');
  console.log('FLAG = |delta - mean delta of all defenses| > 2 SD of the defense deltas (kb/03 rule 6).');
  const rows = allDefs.map(d => {
    const defs = allDefs.filter(x => x.k !== d.k), row = { k: d.k, pc: d.p / d.c };
    bots.forEach(bot => {
      const diffs = [], base = camp[bot.name];
      for (let i = 0; i < N; i++) diffs.push(runCampaign(SEED + i, bot, defs).won - base[i].won);
      row[bot.name] = { delta: mean(diffs), z: mean(diffs) / ((sd(diffs) / Math.sqrt(N)) || 1) };
    });
    return row;
  });
  const sdv = {}, mv = {};
  bots.forEach(b => { const ds = rows.map(r => r[b.name].delta); sdv[b.name] = sd(ds); mv[b.name] = mean(ds); });
  console.log('defense'.padEnd(12) + 'p/c'.padStart(6) + '   ' + bots.map(b => (b.name + ' delta (z)').padEnd(22)).join(''));
  rows.sort((a, b) => a.greedy.delta - b.greedy.delta).forEach(r => {
    const cells = bots.map(b => {
      const x = r[b.name], f = Math.abs(x.delta - mv[b.name]) > 2 * sdv[b.name];
      if (f) flags.push(`${r.k} (${b.name})`);
      return `${x.delta >= 0 ? '+' : ''}${x.delta.toFixed(3)} (${x.z.toFixed(1)})${f ? ' FLAG' : ''}`.padEnd(22);
    });
    console.log(r.k.padEnd(12) + r.pc.toFixed(1).padStart(6) + '   ' + cells.join(''));
  });
}

// 4. red flags from the balancing skill
console.log('\nRED FLAGS (SIMULATED, from .claude/skills/balancing/SKILL.md)');
let any = false;
G.FOES.forEach((foe, m) => {
  if (m >= 1 && iso['random' + m] > 0.14) { any = true; console.log(`  random bot above 14% in isolated M${m + 1}: ${pct(iso['random' + m])}`); }
  if (iso['greedy' + m] >= 0.95) { any = true; console.log(`  greedy bot near 100% in isolated M${m + 1}: ${pct(iso['greedy' + m])}`); }
});
if (flags.length) { any = true; console.log('  leave-one-out outliers: ' + flags.join(', ')); }
if (!any) console.log('  none');
console.log('\nReminder: SIMULATED numbers from two simple bots. They are not player results and justify no change to cards, goals or scoring before the playtest.');
