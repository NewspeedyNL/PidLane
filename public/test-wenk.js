// ══════════════════════════════════════════════════════════════════
// test-wenk.js — welke tip wanneer (27-12-2026)
// Laadt de echte pidlane-wenk.js. Rood hoort te worden: een tip tijdens het
// rijden, een tip die blijft terugkomen of die je al deed, en een tip over
// iets wat op dat scherm niet kan.
// Draaien vanuit public/:  node test-wenk.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
let fout = 0;
const toets = (n, ok, u) => { console.log((ok ? '  ok    ' : '  FOUT  ') + n + (ok || u === undefined ? '' : ' — ' + JSON.stringify(u))); if (!ok) fout++; };
const winkel = {}, s = { console, localStorage: { getItem: k => (k in winkel ? winkel[k] : null), setItem: (k, v) => { winkel[k] = v; } } };
s.window = s; vm.createContext(s);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'pidlane-wenk.js'), 'utf8'), s);
const { kies, WENKEN, MAX } = s.PLWenk._kern;
const leeg = () => ({ n: {}, klaar: {} }), id = (st, g, h) => (kies(st, g || leeg(), h || {}) || {}).id || '';
const vis = (o) => Object.assign({ scherm: 'visueel', profiel: 'basis', staand: true }, o);
const reeks = (st) => { const h = {}, uit = []; for (let w; (w = kies(st, leeg(), h)); ) { h[w.id] = 1; uit.push(w.id); } return uit.join(); };

toets('Visueel begint met vegen, dan het getal', /^veeg,getal,vol$/.test(reeks(vis())), reeks(vis()));
toets('Hyperlane staand begint met draaien', id(vis({ profiel: 'hyperlane' })) === 'draai');
toets('liggend nooit draaien', !/draai/.test(reeks(vis({ profiel: 'hyperlane', staand: false }))));
toets('bij Telemetrie geen tip over een getal kiezen: dat kan daar niet', !/getal/.test(reeks(vis({ profiel: 'telemetrie' }))));
toets('op volscherm de achtergrond en niet meer het volscherm', /grond/.test(reeks(vis({ vol: true }))) && !/vol/.test(reeks(vis({ vol: true }))));
toets('nooit tijdens het rijden', WENKEN.every(() => id(vis({ rijdt: true })) === '' && id({ scherm: 'home', verbonden: true, rijdt: true }) === ''));
toets('ligt er iets overheen, dan niets', id({ scherm: '' }) === '');
toets('Home zonder verbinding: geen tips', id({ scherm: 'home' }) === '' && id({ scherm: 'home', verbonden: true }) === 'status');
toets('drie keer gezien is genoeg', id(vis(), { n: { veeg: MAX - 1 }, klaar: {} }) === 'veeg' && id(vis(), { n: { veeg: MAX }, klaar: {} }) === 'getal' && MAX === 3);
toets('uit is uit', id(vis(), { uit: true, n: {}, klaar: {} }) === '');
s.PLWenk.geleerd('veeg');
toets('wat je deed wordt onthouden', JSON.parse(winkel.pl_wenken).klaar.veeg === 1 && id(vis(), JSON.parse(winkel.pl_wenken)) === 'getal');
s.PLWenk.opnieuw();
toets('de tips opnieuw: alles weer vooraan', id(vis(), JSON.parse(winkel.pl_wenken)) === 'veeg' && !JSON.parse(winkel.pl_wenken).uit);
toets('elke tip is één of twee korte zinnen, met een icoon dat bestaat', WENKEN.every(w => w.tekst.length <= 75 && new RegExp('\\n    ' + w.ic + ': ').test(fs.readFileSync(path.join(__dirname, 'pidlane-data.js'), 'utf8'))), WENKEN.map(w => w.id + w.tekst.length));
const html = ['index.html', 'pidlane-visueel.js', 'pidlane-visprofiel.js', 'pidlane-hyperlane.js', 'pidlane-visthema.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
const weg = WENKEN.filter(w => w.leer).flatMap(w => w.leer.split(',')).map(q => (/[.#]?(vt-vol|vhl-vorm|vhl-modus|sysChip|kbThuis|data-plek|vpf-p-)/.exec(q) || [])[1]).filter(n => !n || !html.includes(n));
toets('elke plek waar een tik telt bestaat in de app', weg.length === 0, weg);
console.log(fout ? '\n' + fout + ' FOUT' : '\nalle tests geslaagd'); process.exit(fout ? 1 : 0);
