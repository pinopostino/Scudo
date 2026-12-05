#!/usr/bin/env node
/* Scudo i18n coverage: every G.t("...") key used in js/ and every Italian text in js/data.js must have an English entry.
   Loads js/i18n/it.js, en.js and the extra en-*.js tables (not en-data.js) in a vm. Prints "I18N: OK" when complete, exit 1 otherwise. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..');
const sb = { window: {} }; vm.createContext(sb);
['it', 'en'].forEach(l => vm.runInContext(fs.readFileSync(path.join(root, 'js/i18n', l + '.js'), 'utf8'), sb));
fs.readdirSync(path.join(root, 'js/i18n')).filter(n => /^en-.+\.js$/.test(n) && n !== 'en-data.js').sort().forEach(n => vm.runInContext(fs.readFileSync(path.join(root, 'js/i18n', n), 'utf8'), sb));
const G = sb.window.SLC, en = G.I18N.en, it = G.I18N.it;
const files = [];
(function walk(d) { fs.readdirSync(d, { withFileTypes: true }).forEach(e => { const p = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'i18n') walk(p); } else if (e.name.endsWith('.js') && e.name !== 'autotest.js') files.push(p); }); })(path.join(root, 'js'));
const missing = [];
files.forEach(f => {
  const src = fs.readFileSync(f, 'utf8');
  const re = /\bG\.t\(("(?:[^"\\]|\\.)*")/g; let m;
  while ((m = re.exec(src))) { let k; try { k = JSON.parse(m[1]); } catch (e) { continue; } if (!(k in en) && !(k in it)) missing.push(path.relative(root, f) + ': ' + k.slice(0, 70)); }
});
// data.js: Italian-looking texts without an English entry
const sd = { window: {} }; vm.createContext(sd);
vm.runInContext(fs.readFileSync(path.join(root, 'js/data.js'), 'utf8'), sd);
const D = sd.window.SLC, SW = /\b(di|il|la|le|un|una|per|con|che|non|del|della|nel|è|sono|hai|fase|fasi)\b/i, seen = new Set();
const walk = (o, k) => { if (!o || seen.has(o)) return; if (typeof o === 'string') { if (k !== 'k' && k !== 'id' && SW.test(o) && o.includes(' ') && !(o in en)) missing.push('data.js: ' + o.slice(0, 70)); return; } if (typeof o !== 'object') return; seen.add(o); Object.keys(o).forEach(x => walk(o[x], x)); };
['PHASES', 'TURNS', 'TECH', 'DEFS', 'EDITIONS', 'JOKERS', 'STORY', 'FOES', 'PROG', 'ACT2', 'FOES2'].forEach(n => walk(D[n], n));
if (missing.length) { console.log(missing.join('\n')); console.log('I18N: MISSING ' + missing.length); process.exit(1); }
console.log('I18N: OK (' + Object.keys(en).length + ' English entries)');
