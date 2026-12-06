// test-kort.js — toetst kort-besluit.js: wanneer mag *Tests* kort draaien?
// Laadt de echte functie. Tegenproef: de mutaties in plmutate.sh.
'use strict';
const path = require('path');
const { besluit, MAX_BESTANDEN } = require(path.join(__dirname, '..', 'kort-besluit.js'));
let fout = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fout++; }
}
const klein = ['public/pidlane-proeven.js', 'public/bproef-blok5.js', 'CHANGELOG.md'];
const k = (l, b) => besluit(l, b).kort;

toets('zonder label vol', k([], klein) === false);
toets('een ander label (klaar) maakt hem niet kort', k(['klaar'], klein) === false);
toets('label kort op een kleine PR: kort', k(['kort'], klein) === true, besluit(['kort'], klein).reden);
toets('label is niet hoofdlettergevoelig (Kort, met spatie)', k([' Kort '], klein) === true);
toets('lege bestandenlijst: vol', k(['kort'], []) === false);
toets('een volle API-pagina: vol', k(['kort'], Array.from({ length: MAX_BESTANDEN }, (_, i) => 'public/a' + i + '.js')) === false);
toets('net onder de pagina: kort', k(['kort'], Array.from({ length: MAX_BESTANDEN - 1 }, (_, i) => 'public/a' + i + '.js')) === true);
[
  '.github/workflows/tests.yml', 'worker.js', 'public/index.html', 'public/pidlane.css',
  'plmutate.sh', 'plcheck.sh', 'plbrowser.js', 'kort-besluit.js', 'automerge-besluit.js', '.gitattributes', 'wrangler.toml'
].forEach(z => toets('raakt ' + z + ': vol', k(['kort'], klein.concat([z])) === false, besluit(['kort'], klein.concat([z])).reden));
toets('een gewone module met "worker" in de naam blijft kort', k(['kort'], ['public/pidlane-worker-hulp.js']) === true);
toets('een test met "index" in de naam blijft kort', k(['kort'], ['public/test-index.js']) === true);

console.log(fout ? '\ntest-kort: ' + fout + ' FOUT' : '\ntest-kort: alles goed');
process.exit(fout ? 1 : 0);
