// ══════════════════════════════════════════════════════════════════
// test-viskaart.js — de maten en de keuze van het Kaartvak (28-12-2026)
// ──────────────────────────────────────────────────────────────────
// Laadt de echte pidlane-viskaart.js in een vm. Hoe het in beeld staat:
// bproef-viskaart.js. Draaien vanuit public/:  node test-viskaart.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), vm = require('vm');
let fout = 0;
function toets(naam, ok, uitleg) { console.log((ok ? '  ok   ' : '  FOUT ') + naam + (ok ? '' : ' — ' + uitleg)); if (!ok) fout++; }
const c = { console: { warn() {} }, localStorage: { getItem: () => '{kapot' } }; c.window = c;
vm.createContext(c); vm.runInContext(fs.readFileSync(__dirname + '/pidlane-viskaart.js', 'utf8'), c);
const K = c.PLVisKaart, js = JSON.stringify;

// De schermafdruk uit de auto: 923 px breed is 360 css-px; venster 334 × 447, 42 van rechts.
const s = 360 / 923, m = K.maat(360, 0);
toets('het gemeten Maps-venster past in het gat, met hoogstens 8 px speling per kant',
  m.b > 334 * s && m.b - 334 * s <= 16 && m.h > 447 * s && m.h - 447 * s <= 16, js(m));
toets('het gat begint buiten de rand van het venster', m.rand < 42 * s && m.rand >= 42 * s - 10, js(m));
toets('elke stap is groter, en zelfs de grootste laat plaats naast de kaart',
  K.MATEN.every((x, i) => !i || K.maat(360, i).b > K.maat(360, i - 1).b) && K.maat(360, K.MATEN.length - 1).b < 360 * 0.6);
toets('een kapotte keuze: vak uit, rechts, kleinste maat', js(K.stand()) === js({ aan: false, kant: 'r', maat: 0 }), js(K.stand()));
toets('onzin wordt niet overgenomen, een goede keuze wel', js(K.geldig({ aan: 1, kant: 'x', maat: 9 })) === js({ aan: false, kant: 'r', maat: 0 }) &&
  js(K.geldig({ aan: true, kant: 'l', maat: 2 })) === js({ aan: true, kant: 'l', maat: 2 }));
const w = r => K.ritTegels(r).map(t => t.w).join('|');
toets('zonder rit vier streepjes', w(null) === '—|—|—|—', w(null));
toets('net vertrokken: nog geen gemiddelde of verbruik', w({ km: 0.1, rijS: 12, kmV: 0.1, liter: 0.01 }) === '0,1|0:00|—|—', w({ km: 0.1, rijS: 12, kmV: 0.1, liter: 0.01 }));
toets('onderweg: km, uren:minuten, gemiddelde en verbruik', w({ km: 60, rijS: 3900, kmV: 50, liter: 3.25 }) === '60,0|1:05|55|6,5', w({ km: 60, rijS: 3900, kmV: 50, liter: 3.25 }));
console.log(fout ? '\n' + fout + ' FOUT' : '\nalles goed');
process.exit(fout ? 1 : 0);
