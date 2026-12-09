#!/usr/bin/env node
/* Sfida a due: checks for the pure duel rules in js/duel-rules.js (docs/design/10-duel.md).
   Loads js/data.js and js/duel-rules.js in one vm context, like check-data.js. Prints "DUEL RULES: OK" or exits 1. */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const sb = { window: {}, document: { documentElement: {} }, location: { search: '', href: 'file:///x' } };
vm.createContext(sb);
['js/data.js', 'js/duel-rules.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sb, { filename: f }));
const G = sb.window.SLC, R = G.duelRules, DU = G.DUEL;
const problems = [];
const ok = (cond, msg) => { if (!cond) problems.push(msg); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let seed = 20261208;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

if (!R) { console.log('G.duelRules missing'); console.log('DUEL RULES: FAILED'); process.exit(1); }

// options
ok(same(R.options([], 0), G.TECH[0].map(t => t.k)), 'options([], 0) must be the phase-1 techniques');
ok(same(R.options(['scan'], 1), ['maldev', 'tool']), "options(['scan'], 1) must be ['maldev','tool']");

// autofill: 500 seeded runs, legal and within budget
for (let i = 0; i < 500; i++) {
  const c = R.autofill([], {}, rng);
  ok(c.length === 7 && c.every(Boolean), `autofill run ${i}: 7 techniques`);
  c.forEach((k, p) => ok(R.options(c, p).includes(k), `autofill run ${i}: ${k} not an option at phase ${p + 1}`));
  ok(R.spent(c, {}) <= DU.budget, `autofill run ${i}: spent ${R.spent(c, {})} > budget`);
}
// autofill keeps what is already chosen and adds no reserve
{ const c = R.autofill(['osint', 'domain'], { 1: 'tool' }, rng); ok(c[0] === 'osint' && c[1] === 'domain' && c.length === 7, 'autofill keeps the chosen prefix'); }

// canPick refuses a pick that leaves the rest unaffordable
{
  // spend the budget with reserves first: chain prefix of cost-3 picks where possible, then check that a pick past the limit is refused
  const chain = ['osint', 'domain', 'quish', 'cloud'];   // 2 + 2 + 3 + 3 = 10
  const res = { 2: 'vishing', 3: 'valid' };            // + 3 + 2 = 15, budget 18 leaves 3 for phases 5-7 (min 6)
  ok(R.spent(chain, res) === 15, `spent must be 15, got ${R.spent(chain, res)}`);
  ok(!R.canPick(chain, res, 4, 'acct'), 'canPick must refuse a pick when the remaining phases cannot be paid');
  ok(R.canPick(['scan'], {}, 1, 'tool'), 'canPick allows a normal pick');
  ok(!R.canPick(['scan'], {}, 1, 'domain'), 'canPick refuses a technique the previous one does not open');
}

// canReserve
{
  const chain = ['osint', 'domain', 'phish'];
  ok(R.canReserve(chain, {}, 2, 'quish'), 'a reserve from the same opened set is allowed');
  ok(!R.canReserve(chain, {}, 2, 'phish'), 'a reserve equal to the main technique is refused');
  ok(!R.canReserve(chain, { 2: 'quish' }, 2, 'vishing'), 'a second reserve on the same phase is refused');
  ok(!R.canReserve(chain, { 0: 'scan', 1: 'tool' }, 2, 'quish'), 'a third reserve is refused');
  ok(!R.canReserve(chain, {}, 3, 'macro'), 'a reserve on an empty phase is refused');
}

// truncate
{
  const r = R.truncate(['scan', 'tool', 'usb', 'macro', 'autorun', 'rat', 'wipe'], { 2: 'phish', 0: 'osint' }, 2);
  ok(same(r.chain, ['scan', 'tool']), 'truncate clears phase 3 and later');
  ok(same(r.res, { 0: 'osint' }), 'truncate drops the reserves from phase 3 on');
}

// bans
{
  const all = new Set(G.DEFS.map(d => d.k));
  const b = R.autoBans([], rng);
  ok(b.length === DU.bans && new Set(b).size === DU.bans && b.every(k => all.has(k)), 'autoBans gives 3 distinct real defenses');
  const b2 = R.autoBans(['mfa'], rng);
  ok(b2.includes('mfa') && b2.length === DU.bans, 'autoBans keeps the bans already chosen');
}

// allowed defenses and deck fill
{
  const allowed = R.allowedDefs(['mfa', 'edr', 'ids']);
  ok(!allowed.includes('mfa') && !allowed.includes('ids') && allowed.includes('fido') && allowed.includes('egress'), 'allowedDefs: every defense (both acts and duel) minus the bans');
  const d = R.deckFill(allowed, ['patch'], rng);
  ok(d.length === DU.deck && d.includes('patch') && new Set(d).size === d.length && d.every(k => allowed.includes(k)), 'deckFill completes to 10 distinct allowed cards and keeps the picks');
}

// round rule: phase 7 plus one other phase, or any three phases
{
  const r = a => a.map(x => x === 1 ? 'ok' : 'ko');
  ok(!R.defenderWins(r([0, 0, 0, 0, 0, 0, 1])), 'phase 7 alone is not enough');
  ok(R.defenderWins(r([0, 0, 0, 1, 0, 0, 1])), 'phase 7 + one other wins');
  ok(R.defenderWins(r([1, 0, 1, 0, 1, 1, 0])), 'four phases without phase 7 win');
  ok(!R.defenderWins(r([1, 0, 1, 0, 1, 0, 0])), 'three phases without phase 7 lose (after the 2026-12-09 balance pass)');
  ok(!R.defenderWins(r([1, 1, 0, 0, 0, 0, 0])), 'two phases without phase 7 lose');
  ok(DU.income === 3, 'the defender earns 3 credits a turn in the duel');
  // ban panel: a phase with a reserve needs two different defenses, so shared stoppers count once (review 2026-12-09)
  ok(R.cover('quish', null, []).left === 2, 'quish alone: 2 defenses left');
  ok(R.cover('quish', null, ['fido', 'aware']).left === 0, 'quish with both stoppers banned: unstoppable');
  ok(R.cover('quish', 'vishing', []).left === 2 && R.cover('quish', 'vishing', []).pairs === 1, 'quish + reserve vishing: one pair (fido, aware)');
  ok(R.cover('quish', 'vishing', ['fido']).left === 0, 'quish + reserve vishing, fido banned: unstoppable, aware alone cannot cover both');
  ok(R.cover('autorun', 'service', ['avsig', 'least']).left === 0, 'autorun + reserve service with avsig and least banned: only edr left, unstoppable');
  ok(R.cover('autorun', 'service', []).left === 3, 'autorun + reserve service: edr, avsig, least can all be part of a pair');
  ok(!R.defenderWins([null, null, null, null, null, null, null]), 'nothing played: attacker wins');
  ok(R.blockedCount(r([1, 0, 1, 0, 0, 0, 1])) === 3, 'blockedCount counts ok');
}

if (problems.length) { problems.slice(0, 30).forEach(p => console.log(' - ' + p)); console.log(`DUEL RULES: FAILED (${problems.length})`); process.exit(1); }
console.log('DUEL RULES: OK');
