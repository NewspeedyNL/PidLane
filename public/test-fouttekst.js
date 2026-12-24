// Een foutmelding van buiten mag geen HTML worden (24-12-2026).
// Deel 1 voert de echte foutTekst() uit; deel 2 leest de bron, want welke van
// de honderden innerHTML-plekken een fout toont is niet met gedrag te vinden.
const fs = require('fs'), path = require('path');
let mis = 0;
const toets = (n, ok, d) => { console.log((ok ? '  ok  ' : '  FOUT ') + n + (ok ? '' : ' — ' + d)); if (!ok) mis++; };

const data = fs.readFileSync(path.join(__dirname, 'pidlane-data.js'), 'utf8');
const m = /function foutTekst\(e\)\{[\s\S]*?\n\}/.exec(data);
if (!m) { console.log('  FOUT foutTekst() niet gevonden in pidlane-data.js'); process.exit(1); }
const foutTekst = new Function(m[0] + '; return foutTekst;')();
const uit = foutTekst(new Error('<img src=x onerror="a()"> & meer'));
toets('opmaak wordt tekst', uit === '&lt;img src=x onerror=&quot;a()&quot;&gt; &amp; meer', uit);
toets('een kale tekst als fout blijft leesbaar', foutTekst('HTTP 503') === 'HTTP 503', foutTekst('HTTP 503'));
toets('niets meegegeven toont geen "undefined"', foutTekst() === 'onbekende fout', foutTekst());

const RUW = /innerHTML\s*\+?=.*(\$\{\s*|\+\s*\(*\s*)(e|err|error)(\s*&&\s*\2)?\.message/;
toets('het patroon herkent beide schrijfwijzen',
  RUW.test('x.innerHTML=`<b>${e.message}</b>`') && RUW.test("x.innerHTML='<b>'+((e&&e.message)||e)+'</b>'") && !RUW.test("x.innerHTML='<b>'+esc(e.message)+'</b>'"), 'patroon klopt niet');
const ruw = [];
for (const f of fs.readdirSync(__dirname).filter(f => /^pidlane.*\.js$|\.html$/.test(f)))
  fs.readFileSync(path.join(__dirname, f), 'utf8').split('\n').forEach((r, i) => { if (RUW.test(r)) ruw.push(f + ':' + (i + 1)); });
toets('geen innerHTML met een ruwe foutmelding', !ruw.length, ruw.join(', '));
console.log(mis ? mis + ' FOUT' : 'test-fouttekst: alles goed');
process.exit(mis ? 1 : 0);
