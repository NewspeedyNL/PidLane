// bproef-letters.js — meten de browserproeven met de letters van de app?
// Zonder letters/ valt elke machine terug op zijn eigen systeemletter en past
// een kop hier wel en op GitHub niet (26-12-2026: drie rode runs op een rij).
// Draaien vanuit public/:  node bproef-letters.js   (exit 0 = goed)
'use strict';
const { startApp } = require('../plbrowser.js');
let fout = 0;
function toets(naam, waar, uitleg) {
  console.log((waar ? '  ok  ' : '  FOUT ') + naam + (waar || !uitleg ? '' : ' — ' + uitleg));
  if (!waar) fout++;
}
(async function () {
  const app = await startApp({ root: __dirname });
  try {
    const m = await app.ev(`(function(){
      const c = document.createElement('canvas').getContext('2d'), T = 'Alle meetwaarden 0123456789 grijs';
      const b = function (l) { c.font = '500 40px ' + l; return Math.round(c.measureText(T).width * 10) / 10; };
      return ['Figtree', 'DM Sans', 'DM Mono'].map(function (n) {
        return { n: n, ser: b('"' + n + '",serif'), mono: b('"' + n + '",monospace'), kaal: b('serif') }; });
    })()`);
    // Een letter die er is geeft bij elke terugval dezelfde breedte.
    m.forEach(function (x) { toets(x.n + ' is echt geladen, geen systeemletter', x.ser === x.mono && x.ser !== x.kaal, JSON.stringify(x)); });
  } finally { await app.stop(); }
  console.log(fout ? '\nbproef-letters: ' + fout + ' FOUT' : '\nbproef-letters: alles goed');
  process.exit(fout ? 1 : 0);
})().catch(function (e) {
  if (e.message === 'GEEN_CHROMIUM') { console.log('OVERGESLAGEN: ' + e.uitleg); process.exit(0); }
  console.error('bproef-letters: ' + e.message); process.exit(1);
});
