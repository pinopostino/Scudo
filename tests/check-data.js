#!/usr/bin/env node
/* R-01: data integrity checker for Scudo (Break-The-Chain).
   Loads js/data.js in a vm context with a fake `window`, runs the checks below, prints a report
   and exits 1 if any check fails (0 if all pass). It never modifies js/data.js.

   Checks (from docs/ROADMAP.md R-01):
     1. every defense (G.DEFS) stops at least one technique, and every id in `x` is a real technique
     2. every technique (G.TECH) has at least one defense that stops it
     3. every mission pool pair (technique, fallback) in one phase can be stopped by TWO DIFFERENT defenses
        (the fallback rule needs a second, independent control; one control that stops both is allowed on purpose:
        js/game/attack.js explains it as a single point of failure in the "Ripiego passato" message)
     4. no duplicated key (TECH, DEFS, JOKERS, FOES; also duplicated ATT&CK ids in TECH)
     5. text length: defense `d`, joker `e` (and edition `e`) do not exceed the max length
     6. every TECH id matches T\d{4}(\.\d{3})?
   Extra sanity (not in R-01, cheap): a technique sits in the phase of its TECH row, FOES pool keys exist, FOES.wants keys exist.

   Max length: the roadmap says "the documented max length", but no number is documented anywhere in the repo.
   The limits below are PROVISIONAL placeholders; change them here when the design docs fix a value. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const LIMITS = { defDesc: 160, jokerEffect: 160, editionEffect: 60 };   // PROVISIONAL, see header

const file = path.join(__dirname, '..', 'js', 'data.js');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
const G = sandbox.window.SLC;
if (!G || !G.TECH || !G.DEFS) { console.error('js/data.js did not define window.SLC.TECH / DEFS'); process.exit(2); }

const results = [];   // { name, problems: [] }
function check(name, fn) { const problems = []; fn(msg => problems.push(msg)); results.push({ name, problems }); }

const techs = G.TECH.flatMap((list, p) => list.map(t => Object.assign({ phase: p }, t)));
const techKeys = new Set(techs.map(t => t.k));

check('1. every defense stops at least one (valid) technique', fail => {
  G.DEFS.forEach(d => {
    if (!Array.isArray(d.x) || d.x.length === 0) fail(`defense "${d.k}" has an empty x list`);
    (d.x || []).forEach(k => { if (!techKeys.has(k)) fail(`defense "${d.k}" lists unknown technique "${k}"`); });
  });
});

check('2. every technique has at least one stopper', fail => {
  techs.forEach(t => {
    const s = G.DEFS.filter(d => d.x.includes(t.k));
    if (!s.length) fail(`technique "${t.k}" (${t.id}, phase ${t.phase + 1}) is stopped by no defense`);
  });
});

check('3. every pool pair (technique, fallback) can be stopped by two different defenses', fail => {
  const stoppers = k => G.DEFS.filter(d => d.x.includes(k)).map(d => d.k);
  G.FOES.forEach((foe, m) => {
    foe.pool.forEach((pool, p) => {
      for (const a of pool) for (const b of pool) {
        if (a === b) continue;
        const sa = stoppers(a), sb = stoppers(b);
        if (!sa.some(x => sb.some(y => y !== x))) fail(`M${m + 1} ${foe.n}, phase ${p + 1}: ${a} then fallback ${b} cannot be stopped by two different defenses (${sa.join(', ')} / ${sb.join(', ')})`);
      }
    });
  });
});

check('4. no duplicated key', fail => {
  const dup = (label, arr) => {
    const seen = new Set();
    arr.forEach(v => { if (seen.has(v)) fail(`duplicated ${label} "${v}"`); seen.add(v); });
  };
  dup('TECH key', techs.map(t => t.k));
  dup('TECH id', techs.map(t => t.id));
  dup('DEFS key', G.DEFS.map(d => d.k));
  dup('JOKERS key', G.JOKERS.map(j => j.k));
  dup('FOES key', G.FOES.map(f => f.k));
});

check(`5. text length (def d <= ${LIMITS.defDesc}, joker e <= ${LIMITS.jokerEffect}, edition e <= ${LIMITS.editionEffect}; PROVISIONAL)`, fail => {
  G.DEFS.forEach(d => { if (d.d.length > LIMITS.defDesc) fail(`defense "${d.k}" d is ${d.d.length} chars`); });
  G.JOKERS.forEach(j => { if (j.e.length > LIMITS.jokerEffect) fail(`joker "${j.k}" e is ${j.e.length} chars`); });
  Object.keys(G.EDITIONS || {}).forEach(k => { if (G.EDITIONS[k].e.length > LIMITS.editionEffect) fail(`edition "${k}" e is ${G.EDITIONS[k].e.length} chars`); });
});

check('6. TECH id matches T\\d{4}(\\.\\d{3})?', fail => {
  techs.forEach(t => { if (!/^T\d{4}(\.\d{3})?$/.test(t.id)) fail(`technique "${t.k}" has id "${t.id}"`); });
});

check('extra. mission pools and shop wants reference real keys', fail => {
  G.FOES.forEach((foe, m) => {
    if (foe.pool.length !== 7) fail(`M${m + 1} pool has ${foe.pool.length} phases, expected 7`);
    foe.pool.forEach((pool, p) => pool.forEach(k => {
      if (!techKeys.has(k)) fail(`M${m + 1} phase ${p + 1}: unknown technique "${k}"`);
      else if (G.T[k].p !== p) fail(`M${m + 1} phase ${p + 1}: "${k}" belongs to phase ${G.T[k].p + 1}`);
    }));
    (foe.wants || []).forEach(k => { if (!G.D[k]) fail(`M${m + 1} wants unknown defense "${k}"`); });
  });
});

// ---- report ----
let bad = 0;
console.log('Scudo data integrity report (R-01), file: js/data.js');
console.log(`Counts: ${techs.length} techniques, ${G.DEFS.length} defenses, ${G.JOKERS.length} jokers, ${G.FOES.length} missions`);
console.log(`Max text length now: defense d ${Math.max(...G.DEFS.map(d => d.d.length))}, joker e ${Math.max(...G.JOKERS.map(j => j.e.length))}\n`);
results.forEach(r => {
  console.log(`${r.problems.length ? 'FAIL' : 'PASS'}  ${r.name}`);
  r.problems.forEach(p => console.log('        - ' + p));
  bad += r.problems.length;
});
console.log(`\n${bad ? `RESULT: FAILED, ${bad} problem(s)` : 'RESULT: OK'}`);
process.exit(bad ? 1 : 0);
