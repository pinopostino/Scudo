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
const sandbox = { window: {}, document: { documentElement: {} }, location: { search: '', href: 'file:///x' } };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(file, 'utf8'), sandbox, { filename: file });
const G = sandbox.window.SLC;
// js/i18n/i18n.js gives G.t(), which js/game/profile.js uses (Italian, no table needed).
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n', 'i18n.js'), 'utf8'), sandbox, { filename: 'i18n.js' });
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

// ---- Act II (docs/design/07-act2.md): G.FOES2, the cards marked act: 2, the start collection ----
check('act2. FOES2: fields, pools, wants, boss key, pool pairs, coverage by cards obtainable in Act II', fail => {
  if (!G.FOES2 || G.FOES2.length !== 4) { fail('expected G.FOES2 with 4 missions'); return; }
  const need = ['k', 'scene', 'cut', 'city', 'site', 'n', 'tag', 'goal', 'reserves', 'intel', 'hide', 'pool', 'hint', 'brief', 'after', 'real'];
  const stoppers = k => G.DEFS.filter(d => d.x.includes(k)).map(d => d.k);
  const start = new Set([...G.DEFS.filter(d => d.start).map(d => d.k), ...((G.ACT2 && G.ACT2.start) || [])]);
  G.ACT2.start.forEach(k => { if (!G.D[k]) fail(`ACT2.start: unknown defense "${k}"`); else if (G.D[k].start) fail(`ACT2.start "${k}" is already a starter`); });
  const avail = new Set(start);
  G.FOES2.forEach((foe, m) => {
    need.forEach(f => { if (foe[f] === undefined) fail(`FOES2 M${m + 1} lacks "${f}"`); });
    if (foe.cut.length !== 3) fail(`FOES2 M${m + 1}: cut must have 3 shots`);
    if (!foe.real || !foe.real.t || !foe.real.d || !foe.real.l) fail(`FOES2 M${m + 1}: real {t, d, l} incomplete`);
    if (!G.EMBLEMS[foe.k] || G.EMBLEMS[foe.k].rows.length !== 16 || G.EMBLEMS[foe.k].rows.some(r => r.length !== 16)) fail(`FOES2 M${m + 1}: emblem "${foe.k}" missing or not 16x16`);
    if (!G.scenes && !['datacenter', 'porto', 'torre'].includes(foe.scene)) fail(`FOES2 M${m + 1}: unknown scene "${foe.scene}"`);
    if (foe.boss && !['silent', 'friday'].includes(foe.boss.k)) fail(`FOES2 M${m + 1}: boss "${foe.boss.k}" has no engine code (only silent, friday)`);
    if (m === G.FOES2.length - 1 && !foe.boss) fail('the last Act II mission must have a boss');
    if (foe.pool.length !== 7) fail(`FOES2 M${m + 1} pool has ${foe.pool.length} phases`);
    if (m > 0) (foe.wants || []).forEach(k => { if (!G.D[k]) fail(`FOES2 M${m + 1} wants unknown defense "${k}"`); else avail.add(k); });
    foe.pool.forEach((pool, p) => {
      pool.forEach(k => {
        if (!G.T[k]) { fail(`FOES2 M${m + 1} phase ${p + 1}: unknown technique "${k}"`); return; }
        if (G.T[k].p !== p) fail(`FOES2 M${m + 1} phase ${p + 1}: "${k}" belongs to phase ${G.T[k].p + 1}`);
        if (!stoppers(k).length) fail(`FOES2 M${m + 1}: "${k}" is stopped by no defense`);
        else if (!stoppers(k).some(d => avail.has(d))) fail(`FOES2 M${m + 1}: "${k}" has no stopper in the start collection or in the shop offers up to this mission (${stoppers(k).join(', ')})`);
      });
      for (const a of pool) for (const b of pool) {
        if (a === b || !G.T[a] || !G.T[b]) continue;
        const sa = stoppers(a), sb = stoppers(b);
        if (!sa.some(x => sb.some(y => y !== x))) fail(`FOES2 M${m + 1}, phase ${p + 1}: ${a} then fallback ${b} cannot be stopped by two different defenses`);
      }
    });
  });
  if (new Set(G.FOES2.map(f => f.k)).size !== G.FOES2.length) fail('duplicated FOES2 key');
  [...G.FOES.map(f => f.k), ...Object.keys(G.EMBLEMS)].forEach(() => {});
});

check('act2. cards marked act: 2: complete fields, unique keys across TECH/DEFS/JOKERS, every Act II technique used by a mission', fail => {
  const all = [...techs.map(t => ['TECH', t]), ...G.DEFS.map(d => ['DEFS', d]), ...G.JOKERS.map(j => ['JOKERS', j])];
  const seen = new Map();
  all.forEach(([kind, c]) => { if (seen.has(c.k)) fail(`key "${c.k}" is used by ${seen.get(c.k)} and ${kind}`); seen.set(c.k, kind); });
  techs.filter(t => t.act === 2).forEach(t => {
    if (!Array.isArray(t.sim) || t.sim.length !== 2) fail(`technique "${t.k}": sim must have 2 steps`);
    if (!t.ind || !t.n || !t.d || !G.ICONS[t.i]) fail(`technique "${t.k}": missing ind/n/d or unknown icon "${t.i}"`);
    if (!G.FOES2.some(f => f.pool.some(p => p.includes(t.k)))) fail(`technique "${t.k}" is not in any FOES2 pool`);
  });
  G.DEFS.filter(d => d.act === 2).forEach(d => {
    if (!d.lim || !G.ICONS[d.i] || d.start) fail(`defense "${d.k}": missing lim, unknown icon or marked start`);
    if (d.p / d.c < 15 || d.p / d.c > 25) fail(`defense "${d.k}": p/c ${(d.p / d.c).toFixed(1)} outside the 15-25 band of existing cards`);
  });
  const j2 = G.JOKERS.filter(j => j.act === 2);
  if (j2.length !== 5) fail(`expected 5 Act II jokers, found ${j2.length}`);
  j2.forEach(j => { if (!j.e || !j.l || !j.price || j.debt) fail(`joker "${j.k}": needs e, l, price and no debt`); });
});

// ---- progression (docs/design/05-progression-rewards.md; numbers are PROPOSALS) ----
// profile.js is loaded in the same vm: it has no DOM dependency and keeps the profile in memory when localStorage is missing.
const profileFile = path.join(__dirname, '..', 'js', 'game', 'profile.js');
vm.runInContext(fs.readFileSync(profileFile, 'utf8'), sandbox, { filename: profileFile });
const PR = G.PROG, prog = G.prog;
const txt = v => typeof v === 'string' && v.trim().length > 0;
const fxKeys = new Set([...PR.FX_NUM, ...PR.FX_LIST]);

check('7. progression tables: ranks, unlocks, decks, threats, cosmetics have condition/reason texts', fail => {
  if (!PR || PR.RANKS.length !== 8) fail('expected 8 ranks');
  PR.RANKS.forEach((r, i) => {
    if (!txt(r.n) || !txt(r.why)) fail(`rank ${i} lacks name or reason`);
    if (i === 0 ? r.xp !== 0 : r.xp <= PR.RANKS[i - 1].xp) fail(`rank ${r.n}: xp thresholds must start at 0 and increase`);
    if (!r.unlocks.length) fail(`rank ${r.n} unlocks nothing`);
    r.unlocks.forEach(u => {
      if (!txt(u.text)) fail(`rank ${r.n}: unlock ${u.kind}:${u.id} has no text`);
      if (u.kind === 'deck' && !PR.DECKS.some(d => d.k === u.id)) fail(`rank ${r.n}: unknown deck "${u.id}"`);
      if (u.kind === 'cosmetic' && !PR.COSMETICS.some(c => c.k === u.id)) fail(`rank ${r.n}: unknown cosmetic "${u.id}"`);
    });
  });
  if (PR.DECKS.length !== 4) fail('expected 4 decks');
  PR.DECKS.forEach(d => {
    if (!txt(d.n) || !txt(d.cond) || !txt(d.e) || !txt(d.lesson)) fail(`deck "${d.k}" lacks name, condition, description or lesson`);
    if (!PR.RANKS[d.rank] || !PR.RANKS[d.rank].unlocks.some(u => u.kind === 'deck' && u.id === d.k)) fail(`deck "${d.k}": rank ${d.rank} does not unlock it`);
    Object.keys(d.fx).forEach(k => { if (!fxKeys.has(k)) fail(`deck "${d.k}": unknown effect "${k}"`); });
    (d.fx.startJokers || []).forEach(k => { if (!G.J[k]) fail(`deck "${d.k}": unknown joker "${k}"`); });
    (d.fx.startRemove || []).forEach(k => { if (!G.D[k] || !G.D[k].start) fail(`deck "${d.k}": "${k}" is not a starting defense`); });
  });
  if (PR.THREATS.length !== 8) fail('expected 8 threat levels');
  PR.THREATS.forEach((t, i) => {
    if (t.lvl !== i + 1) fail(`threat ${i} has lvl ${t.lvl}`);
    if (!txt(t.n) || !txt(t.e) || !txt(t.cond)) fail(`threat ${t.lvl} lacks name, description or condition`);
    Object.keys(t.fx).forEach(k => { if (!fxKeys.has(k)) fail(`threat ${t.lvl}: unknown effect "${k}"`); });
  });
  PR.COSMETICS.forEach(c => {
    if (!txt(c.n) || !txt(c.cond) || !txt(c.e)) fail(`cosmetic "${c.k}" lacks name, condition or description`);
    if (c.src === 'server' && !(c.w > 0)) fail(`cosmetic "${c.k}" is in the server pool without a weight`);
    if (c.src === 'rank' && !PR.RANKS.some(r => r.unlocks.some(u => u.id === c.k))) fail(`cosmetic "${c.k}" is rank-only but no rank unlocks it`);
  });
  ['back', 'theme'].forEach(kind => {
    if (!PR.COSMETICS.some(c => c.kind === kind && c.src === 'start')) fail(`no default ${kind}`);
    if (!PR.COSMETICS.some(c => c.kind === kind && c.src === 'server')) fail(`no ${kind} in the server pool`);
  });
  if (!PR.COSMETICS.some(c => c.src === 'server' && c.rare) || !PR.COSMETICS.some(c => c.src === 'server' && !c.rare)) fail('server pool needs a rare and a common part');
});

check('8. HQ: 8 upgrades, 3 levels (Piano di risposta 1), costs 2/4/6 (8), texts, total power under the cap', fail => {
  if (PR.HQ.length !== 8) fail('expected 8 HQ upgrades');
  PR.HQ.forEach(h => {
    const want = h.k === 'crisis' ? [8] : [2, 4, 6];
    if (!txt(h.n) || !txt(h.room) || !txt(h.real)) fail(`HQ "${h.k}" lacks name, room or real-practice line`);
    if (h.lv.map(l => l.cost).join() !== want.join()) fail(`HQ "${h.k}": costs ${h.lv.map(l => l.cost)} (expected ${want})`);
    h.lv.forEach((l, i) => {
      if (!txt(l.e)) fail(`HQ "${h.k}" level ${i + 1} has no description`);
      Object.keys(l.fx).forEach(k => { if (!fxKeys.has(k)) fail(`HQ "${h.k}" level ${i + 1}: unknown effect "${k}"`); });
    });
  });
  const full = prog.effectsFor('standard', 0, 'max');
  Object.keys(PR.CAP).forEach(k => { if (k !== 'creditsTotal' && !(full[k] <= PR.CAP[k])) fail(`full HQ ${k} = ${full[k]} exceeds the cap ${PR.CAP[k]}`); });
  if (full.credit1 + full.credit2 + 3 * (full.creditAll || 0) > PR.CAP.creditsTotal) fail(`full HQ gives ${full.credit1 + full.credit2 + 3 * (full.creditAll || 0)} extra credits per attack (cap ${PR.CAP.creditsTotal})`);
  const std = prog.effectsFor('standard', 0, null);
  if (JSON.stringify(std) !== JSON.stringify(prog.neutral())) fail('Standard, threat 0, no HQ must be exactly neutral');
});

check('9. rewards: every server/campaign/rank result carries non-empty reasons; ranks and unlocks work', fail => {
  const ok = (res, name) => {
    if (!res.reasons.length || !res.reasons.every(txt)) fail(`${name}: empty reasons`);
    if (res.item && !txt(res.item.reason)) fail(`${name}: item without reason`);
    if (res.rankUp && !txt(res.rankUp.reason)) fail(`${name}: rankUp without reason`);
    res.unlocks.forEach(u => { if (!txt(u.reason) || !txt(u.name)) fail(`${name}: unlock without text`); });
    if (!txt(prog.serverHtml(res))) fail(`${name}: empty html`);
  };
  const allOk = ['ok', 'ok', 'ok', 'ok', 'ok', 'ok', 'ok'];
  prog.reset();
  let r = prog.serverFor({ win: false, result: Array(7).fill('ko'), log: [] });
  ok(r, 'loss'); if (r.xp !== 25 || r.reputazione !== 1 || r.item || r.stars !== 0) fail('a loss must give 25 XP, 1 Reputazione and no item');
  r = prog.serverFor({ win: true, result: ['ko', 'ko', 'ok', 'ko', 'ko', 'ko', 'ok'], log: [] });
  ok(r, '1 star'); if (r.stars !== 1 || r.xp !== 100) fail('a win with fewer than 2 early blocks is 1 star / 100 XP');
  r = prog.serverFor({ win: true, result: ['ok', 'ok', 'ko', 'ko', 'ko', 'ko', 'ok'], log: [{ techs: [{}, {}], ok: false }] });
  ok(r, '2 stars'); if (r.stars !== 2) fail('a passed fallback caps the server at 2 stars');
  r = prog.serverFor({ win: true, result: allOk, log: [{ techs: [{}, {}], ok: true }] });
  ok(r, '3 stars'); if (r.stars !== 3 || r.xp !== 300 || r.reputazione !== 3) fail('3 stars = 300 XP and 3 Reputazione');
  if (prog.state.xp !== 25 + 100 + 200 + 300) fail('XP not applied to the profile');
  if (prog.rankInfo().n !== 'Analista senior') fail('625 XP should be Analista senior, got ' + prog.rankInfo().n);
  if (!prog.state.decks.includes('budget') || prog.state.decks.includes('zerotrust')) fail('deck unlocks do not follow the rank');
  // Deterministic: the same profile seed and history give the same items (decided before any animation, no Math.random in the draw).
  const replay = () => { prog.reset(); prog.state.seed = 12345; const a = []; for (let i = 0; i < 4; i++) { const x = prog.serverFor({ win: true, result: allOk, log: [] }); ok(x, 'replay ' + i); a.push(x.item ? x.item.k : '-'); } return a.join(); };
  const s1 = replay(), s2 = replay();
  if (s1 !== s2) fail(`the same seed must give the same server items (${s1} vs ${s2})`);
  // Campaign bonus and threat unlock chain.
  prog.reset(); prog.state.xp = 6000; prog.state.rank = 0; prog.setHq(true);
  const c = prog.campaignBonus({ win: true, deck: 'standard', threat: 2 });
  ok(c, 'campaign'); if (c.xp !== 300 || c.reputazione !== 2) fail('campaign bonus must be 300 XP and 2 Reputazione');
  if (prog.state.threats.standard !== 3 || !c.unlocks.some(u => u.kind === 'threat' && u.id === 3)) fail('completing threat 2 must unlock threat 3 for that deck');
  if (prog.campaignBonus({ win: false }) !== null) fail('no campaign bonus for a lost campaign');
  prog.reset();
  const hq = prog.buyHQ('crisis'); if (hq.ok || !txt(hq.reason)) fail('buying with 0 Reputazione must fail with a reason');
  prog.state.rep = 8; const b2 = prog.buyHQ('crisis'); if (!b2.ok || prog.state.rep !== 0 || !txt(b2.reason)) fail('Piano di risposta costs 8');
  if (prog.buyHQ('crisis').ok) fail('Piano di risposta has a single level');
  prog.reset();
});

check('10. start setup: decks change what they claim, Standard is untouched', fail => {
  const base = { funds: 4, lives: 3 };
  const s0 = prog.startSetup(prog.effectsFor('standard', 0, null), G.DEFS, base);
  if (s0.keys.length !== 14 || s0.funds !== 4 || s0.lives !== 3 || s0.jokers.length) fail('Standard must be 14 cards, 4 funds, 3 lives, no joker');
  const zt = prog.startSetup(prog.effectsFor('zerotrust', 0, null), G.DEFS, base);
  if (zt.keys.includes('hard') || zt.keys.length !== 13 || zt.jokers.join() !== 'zerotrust') fail('Zero Trust: no Hardening perimetro, starts with the joker');
  const pp = prog.startSetup(prog.effectsFor('purple', 0, null), G.DEFS, base);
  if (pp.lives !== 2 || pp.jokers.join() !== 'purple') fail('Purple team: 2 Resilienza and the joker');
  const bd = prog.startSetup(prog.effectsFor('budget', 0, null), G.DEFS, base);
  if (bd.funds !== 10) fail('Budget ridotto: +6 funds at the start');
  const e = prog.effectsFor('budget', 0, null); if (e.creditAll !== -1) fail('Budget ridotto: 3 credits per turn');
  const t8 = prog.effectsFor('standard', 8, null);
  if (t8.goalPct !== 25 || t8.hideExtra !== 1 || t8.credit1 !== -1 || t8.reserves !== 1 || t8.noFreeAfter1 !== 1 || t8.price !== 1 || t8.offCard !== 1 || t8.lives !== -1) fail('threat levels must stack');
  const foe = G.FOES[0];
  if (prog.foeFor(foe, 0, prog.neutral(), 1) !== foe) fail('neutral effects must return the mission untouched');
  const h = prog.foeFor(G.FOES[1], 1, prog.effectsFor('standard', 2, null), 7);
  if (h.goal !== 330 || h.hide.length !== G.FOES[1].hide.length + 1) fail('threat 2 must raise the goal 10% and hide one more phase');
  const up = prog.startSetup(prog.effectsFor('standard', 0, 'max'), G.DEFS, base);
  { const hq = PR.HQ.find(h => h.k === 'harden').lv.slice(-1)[0].fx; if (up.upgrades.length !== hq.upg || up.upgAmt !== hq.upgAmt || up.lives !== 4) fail(`full HQ: ${hq.upg} upgraded defenses (+${hq.upgAmt}), 4 Resilienza`); }
});

// ---- Sfida a due (docs/design/10-duel.md): links, costs, stoppers, isolation from the campaign ----
const DU = G.DUEL || {};
const phaseOf = k => G.TECH.findIndex(l => l.some(t => t.k === k));
check('11. duel links: from phases 1-6 to the next phase, every technique reachable from phase 1', fail => {
  if (!DU.links) return fail('G.DUEL.links missing');
  Object.entries(DU.links).forEach(([k, to]) => {
    const p = phaseOf(k);
    if (p < 0 || p > 5) fail(`link source ${k} is not a technique of phases 1-6`);
    if (!Array.isArray(to) || !to.length) fail(`${k} opens nothing`);
    (to || []).forEach(t => { if (phaseOf(t) !== p + 1) fail(`${k} -> ${t}: not a technique of phase ${p + 2}`); });
  });
  G.TECH.slice(0, 6).flat().forEach(t => { if (!DU.links[t.k]) fail(`no links from ${t.k}`); });
  const seen = new Set(G.TECH[0].map(t => t.k)), queue = [...seen];
  while (queue.length) (DU.links[queue.shift()] || []).forEach(t => { if (!seen.has(t)) { seen.add(t); queue.push(t); } });
  G.TECH.flat().forEach(t => { if (!seen.has(t.k)) fail(`${t.k} is not reachable from phase 1`); });
});
check('12. duel costs: every technique costs 2 or 3; a cheapest chain plus two cost-2 reserves fits the budget', fail => {
  if (!DU.cost) return fail('G.DUEL.cost missing');
  G.TECH.flat().forEach(t => { if (![2, 3].includes(DU.cost[t.k])) fail(`${t.k}: cost ${DU.cost[t.k]}`); });
  const best = (k, p) => DU.cost[k] + (p === 6 ? 0 : Math.min(...(DU.links[k] || []).map(n => best(n, p + 1))));
  const cheapest = Math.min(...G.TECH[0].map(t => best(t.k, 0)));
  if (!(cheapest + 4 <= DU.budget)) fail(`cheapest chain ${cheapest} + 4 > budget ${DU.budget}`);
});
check('13. duel stoppers: with the duel defenses every technique has at least two different stoppers', fail => {
  G.TECH.flat().forEach(t => { const n = G.DEFS.filter(d => d.x.includes(t.k)).length; if (n < 2) fail(`${t.k}: ${n} stopper(s)`); });
  const duel = G.DEFS.filter(d => d.duel);
  if (duel.length !== 8) fail(`expected 8 duel defenses, found ${duel.length}`);
  duel.forEach(d => { ['n', 'c', 'p', 'i', 'd', 'lim'].forEach(f => { if (d[f] === undefined || d[f] === '') fail(`${d.k}: missing ${f}`); }); });
});
check('14. duel isolation: no campaign card is duel, no mission, start set or shop list uses a duel defense', fail => {
  const dk = new Set(G.DEFS.filter(d => d.duel).map(d => d.k));
  if (G.DEFS.some(d => d.duel && (d.start || d.act))) fail('a duel defense is also a start or Act II card');
  [...G.FOES, ...(G.FOES2 || [])].forEach(f => (f.wants || []).forEach(k => { if (dk.has(k)) fail(`${f.k} wants duel card ${k}`); }));
  ((G.ACT2 || {}).start || []).forEach(k => { if (dk.has(k)) fail(`Act II start uses ${k}`); });
  const s0 = prog.startSetup(prog.effectsFor('standard', 0, null), G.DEFS, { funds: 4, lives: 3 });
  s0.keys.forEach(k => { if (dk.has(k)) fail(`start setup uses ${k}`); });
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
