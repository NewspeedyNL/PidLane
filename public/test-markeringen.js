// ══════════════════════════════════════════════════════════════════
// test-markeringen.js — een markering blijft staan (#255)
// ──────────────────────────────────────────────────────────────────
// WAAROM DEZE TEST BESTAAT, EN WAT HIJ GEKOST HEEFT.
//
// De bedoelde volgorde van een meetavond staat in CAMPAGNE: meetrit (🧭),
// testrun, toestelronde (📱), testrun. Precies die volgorde maakte de tweede
// testrun blind, want `begeleidStart()` deed `_markeringen = []` en dat is één
// lijst voor de hele sessie.
//
// Gemeten op 18-09-2026, twee runs van zes minuten uit elkaar:
//
//   19:47  #18 — markering om 19:44:27 | PLRit leidt 0 onderbrekingen af
//   19:53  #18 — geen achtergrondmarkering — de achtergrondstap is niet gedaan
//
// De tweede is de bétere meting (tien minuten tegen vier, 93 monsters tegen
// 35) en juist die gooit zijn eigen basis weg. Acht aanroepplekken lezen deze
// lijst: #18 tweemaal, de oogst tweemaal, split-screen tweemaal, adapter-los
// tweemaal. Alle acht vielen na een tweede ronde terug op hun "niet
// gedaan"-tak, en die tak is als een feit over de rit geformuleerd.
//
// Sinds 06-12-2026 bestaat de begeleide ronde niet meer: er is geen ronde die
// de lijst kan wissen. Wat overblijft is dezelfde belofte in kleiner: een
// markering staat in de lijst, met de omstandigheden erbij, en de lijst
// groeit alleen — ook als je hem leest. Het verslag noemt ze allemaal.
//
// Draaien vanuit public/:  node test-markeringen.js     (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';

const fs = require('fs');
const vm = require('vm');

// Dezelfde lege sandbox als test-blok5lijst.js: pidlane-testrun.js hangt
// zichzelf aan window en heeft voor het laden geen DOM en geen auto nodig.
function laad() {
  const s = {};
  s.window = s;
  s.connected = false;
  s.demoMode = false;
  s.pidVals = { '010D': 48, '010C': 2100 };
  s._pidLastUpd = {};
  s.activePIDs = new Set();
  s.console = { warn: function () { }, error: function () { }, log: function () { } };
  s.localStorage = { getItem: function () { return null; }, setItem: function () { }, key: function () { return null; }, length: 0 };
  s.document = {
    getElementById: function () { return null; },
    createElement: function () { return { style: {}, classList: { add: function () { }, remove: function () { } } }; },
    querySelectorAll: function () { return []; },
    body: { appendChild: function () { } }
  };
  s.navigator = { userAgent: 'node' };
  s.setInterval = function () { return 0; };
  s.clearInterval = function () { };
  s.setTimeout = function () { return 0; };
  s.isAdmin = function () { return true; };
  s.showToast = function () { };
  s.PLBus = { stats: function () { return { belasting: 70, perSec: 5, venGemMs: 120, foutPct: 0 }; } };
  s.PLLoad = { staat: function () { return { mult: 1, tempoPct: 100 }; }, cfg: {} };
  vm.createContext(s);
  vm.runInContext(fs.readFileSync('pidlane-testrun.js', 'utf8'), s, { filename: 'pidlane-testrun.js' });
  if (!s.PLTestrunLive || typeof s.PLTestrunLive.markeringen !== 'function')
    throw new Error('PLTestrunLive.markeringen() ontbreekt — is de export hernoemd?');
  if (typeof s.plMarkeer !== 'function') throw new Error('plMarkeer() ontbreekt — is hij hernoemd?');
  return s;
}

let fouten = 0;
function eis(waar, wat) {
  if (waar) { console.log('  ok   ' + wat); return; }
  console.log('  FOUT ' + wat);
  fouten++;
}

const s = laad();

const L = function () { return s.PLTestrunLive.markeringen(); };

console.log('1. een markering staat in de lijst, met de omstandigheden');
eis(L().length === 0, 'de lijst begint leeg');
s.plMarkeer('achtergrond in', 'app naar de achtergrond — de meting voor #18');
const m1 = L().filter(function (m) { return /achtergrond in/i.test(m.tekst); });
eis(m1.length === 1, 'de achtergrondmarkering staat in de lijst');
eis(m1[0] && m1[0].kmh === 48 && m1[0].rpm === 2100, 'met snelheid en toerental uit pidVals (' + JSON.stringify(m1[0] || {}) + ')');
eis(m1[0] && m1[0].ronde === 'los', 'en ronde=los — er is geen begeleide ronde meer (' + (m1[0] || {}).ronde + ')');

console.log('2. DE KERN — de lijst groeit alleen');
const kopie = L();
kopie.length = 0;
eis(L().length === 1, 'lezen geeft een kopie: wie hem leegmaakt, wist de echte niet');
s.plMarkeer('split-screen in', 'zichtbaar maar niet vooraan');
eis(L().length === 2 && /achtergrond in/.test(L()[0].tekst), 'een tweede markering laat de eerste staan');

console.log('3. een oude waarde zegt dat ze oud is (#772)');
const regels = [];
s.log = function (t) { regels.push(t); };
s.pidVals = { '010D': 0, '010C': 650 };
s._pidLastUpd = { '010D': Date.now() - 6000, '010C': Date.now() - 6000 };
s.plMarkeer('toestand: contact uit');
eis(/650 tpm, 6 s oud\]/.test(regels[0] || ''), '"contact uit" met een toerental van 6 s geleden: de leeftijd staat erbij (' + regels[0] + ')');
s._pidLastUpd = { '010D': Date.now(), '010C': Date.now() };
s.plMarkeer('losse markering');
eis(/650 tpm\]/.test(regels[1] || ''), 'een verse meting blijft zonder leeftijd (' + regels[1] + ')');

console.log('4. sweep: een antwoord korter dan de definitie is geen parserfout (#775)');
const bron = fs.readFileSync('pidlane-diagbundel.js', 'utf8');
const a = bron.indexOf('function plIsoTpHex(raw){'), b = bron.indexOf('window.plIsoTpHex=', a);
if (a < 0 || b < 0) throw new Error('plIsoTpHex() niet gevonden in pidlane-diagbundel.js');
vm.runInContext(bron.slice(a, b), s);
let def = { eigen: true, parse: function (x) { return typeof x[1] === 'number' ? x[0] * 256 + x[1] : null; } };
s.getPidDef = function () { return def; };
eis(s.PLTestrunLive.korterDanFormule('22402B', '62402B80') === true, 'één byte terwijl de formule er twee leest: te kort');
eis(s.PLTestrunLive.korterDanFormule('22402B', '62402B8001') === false, 'genoeg bytes: niet te kort');
eis(s.PLTestrunLive.korterDanFormule('22402B', '7F2231') === false, 'een weigering is geen kort antwoord');
def = { eigen: true, parse: function () { return null; } };
eis(s.PLTestrunLive.korterDanFormule('22402B', '62402B80') === false, 'een formule die nooit iets geeft blijft een FOUT');

console.log(fouten === 0 ? '\nAlles goed.' : '\n' + fouten + ' fout(en).');
process.exit(fouten ? 1 : 0);
