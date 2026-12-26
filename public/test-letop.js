// ═══════════════════════════════════════════════════════════════════
// test-letop.js — Let op tijdens het rijden kijkt vanzelf mee (26-12-2026)
// ───────────────────────────────────────────────────────────────────
// Laadt de echte pidlane-monitor.js met een nepklok en trapt zijn waakhond.
// Rood hoort te worden: een monitor die in de eerste minuut al begint (daar
// kwamen de valse STAT_RPM-meldingen van vóór 26-07 vandaan), een die weer
// aangaat na uitzetten, een die tijdens een caravanrit of in de demo loopt, een
// die in beeld komt zonder melding, en een rapport na elke rit.
// Draaien vanuit public/:  node test-letop.js
// ═══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
let fout = 0;
const toets = (naam, waar, uitleg) => { console.log((waar ? '  ok    ' : '  FOUT  ') + naam + (waar || uitleg === undefined ? '' : ' — ' + JSON.stringify(uitleg))); if (!waar) fout++; };

function app(o) {
  o = o || {};
  const opslag = Object.assign({}, o.opslag), s = { console: { log() {}, warn() {} }, nu: 1e6, rapporten: 0, geb: [], waak: null };
  s.Date = class extends Date { static now() { return s.nu; } };
  s.localStorage = { getItem: (k) => (k in opslag ? opslag[k] : null), setItem: (k, v) => { opslag[k] = String(v); }, removeItem: (k) => { delete opslag[k]; } };
  s.document = { getElementById: () => null, addEventListener() {} };
  s.setTimeout = () => 0; s.setInterval = () => 1; s.clearInterval = () => {};
  s.window = s;
  s.PLRust = { meet: (ms, f) => { s.waak = f; return 1; }, elke() {} };
  s.PLRitverslag = { gebeurtenis: (soort, d) => s.geb.push(d.wat) };
  s.showToast = s.log = () => {};
  s.pidVals = {}; s.pidHist = {};
  vm.createContext(s);
  vm.runInContext('let connected = false, demoMode = false, caravanActive = false; function zet(k, v){ if(k==="c") connected=v; if(k==="d") demoMode=v; if(k==="v") caravanActive=v; }', s);
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'pidlane-monitor.js'), 'utf8'), s, { filename: 'pidlane-monitor.js' });
  s.PLMon.report = () => { s.rapporten++; };
  s.opslag = opslag;
  s.wacht = (sec) => { for (let i = 0; i < sec; i += 2) { s.nu += 2000; s.waak(); } };
  return s;
}

console.log('\n1. Vanzelf, maar niet meteen');
let a = app(); a.zet('c', true);
a.wacht(50);
toets('in de eerste minuut nog niet: de bus regelt dan nog in', !a.PLMon.active);
a.wacht(20);
toets('na een minuut verbinding loopt hij', a.PLMon.active && a.PLMon.vanzelf && !a.PLMon.userAan);
toets('stil: niets in beeld zolang er niets is', a.PLMon.stil() && a.geb[0] === 'begint');
a.PLMon._event('P0171', 'pending', 'al aanwezig bij start', null, false);
toets('wat er bij de start al stond is geen melding', a.PLMon.stil());
a.zet('c', false); a.wacht(4);
toets('verbinding weg: hij stopt, zonder rapport over niets', !a.PLMon.active && !a.PLMon.vanzelf && a.rapporten === 0, a.rapporten);
a.zet('c', true); a.wacht(30);
toets('opnieuw verbonden: weer een minuut wachten', !a.PLMon.active);
a.wacht(40);
a.PLMon._event('ECT_HOOG', 'watcher', '112 °C', null, true);
toets('een echte melding brengt hem in beeld en in het ritverslag', !a.PLMon.stil() && a.geb.indexOf('melding') > 0);
a.zet('c', false); a.wacht(4);
toets('… en geeft wél een rapport na de rit', a.rapporten === 1, a.rapporten);

console.log('\n2. Uitzetten blijft uit');
a = app(); a.zet('c', true); a.wacht(70);
a.toggleRitMonitor();
toets('de knop zet hem uit', !a.PLMon.active && !a.PLMon.aan());
a.wacht(200);
toets('hij komt niet vanzelf terug', !a.PLMon.active);
let b = app({ opslag: a.opslag }); b.zet('c', true); b.wacht(200);
toets('ook niet na een herstart van de app', !b.PLMon.active);
b.PLMon.voorkeur = true; b.wacht(4);
toets('zegt het account aan, dan wint het account', b.PLMon.active);
b = app(); b.PLMon.voorkeur = false; b.zet('c', true); b.wacht(200);
toets('zegt het account uit, dan begint hij niet', !b.PLMon.active);

console.log('\n3. Waar hij niet hoort');
b = app(); b.zet('c', true); b.zet('v', true); b.wacht(200);
toets('niet tijdens een caravanrit', !b.PLMon.active);
b.zet('v', false); b.wacht(4);
toets('erna wel weer', b.PLMon.active);
b = app(); b.zet('c', true); b.zet('d', true); b.wacht(200);
toets('niet in de demo', !b.PLMon.active);
b = app(); b._remoteVehicleMode = true; b.zet('c', true); b.wacht(200);
toets('niet op het toestel van een expert', !b.PLMon.active);
b = app(); b.featOn = () => false; b.zet('c', true); b.wacht(200);
toets('niet als beheer hem uitzet', !b.PLMon.active);

console.log(fout ? '\n' + fout + ' FOUT' : '\nAlles goed');
process.exit(fout ? 1 : 0);
