// ══════════════════════════════════════════════════════════════
// test-rustig.js — wat de rustige stand betekent (PLRustig)
// Laadt de echte pidlane-rustig.js. Of hij ook zo over de lucht gaat,
// toetst bproef-ble.js. Draaien vanuit public/: node test-rustig.js
// ══════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
let fouten = 0;
function toets(naam, waar, uitleg) {
  console.log((waar ? '  ok  ' : '  FOUT ') + naam + (waar || uitleg === undefined ? '' : ' — ' + JSON.stringify(uitleg))); if (!waar) fouten++;
}
let aan = true, stil = false, hoor = null;
const W = { addEventListener: (n, f) => { if (n === 'pl-contact') hoor = f; } };
W.PLBasis = { actief: () => aan, magPid: (p) => /^01/.test(p), tel: { basis: { v: 100, can: 5 } } };
W.PLContact = { stil: () => stil };
const s = { window: W, PLBasis: W.PLBasis, PLContact: W.PLContact, console, Date, Math, activePIDs: new Set() };
vm.createContext(s);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'pidlane-rustig.js'), 'utf8'), s, { filename: 'pidlane-rustig.js' });
const R = W.PLRustig;

const snel = ['010C', '010D', '0104', '0111'], gast = ['0105', '010F', '0106', '0107', '010B', '0110', '0142', '012F'];
const alle = gast.concat(snel);
s.activePIDs = new Set(alle);
R.begin(true, 'basis');
let t = 100000; const geteld = {};
for (let i = 0; i < 8; i++) {
  const r = R.ronde(alle, t);
  if (i === 0) toets('nooit meer dan zes vragen, de snelle altijd mee', r.length === 6 && snel.every((p) => r.includes(p)), r);
  r.forEach((p) => { geteld[p] = (geteld[p] || 0) + 1; R.gevraagd(p, t++); });
  t += 1000;
}
toets('de rest komt eerlijk om de beurt: acht gasten in vier rondes', gast.every((p) => geteld[p] === 2), geteld);
toets('cadans volgt de gemeten ronde', R.cadans('010C') > 900 && R.cadans('010C') < 1100 && R.cadans('0105') === 4 * R.cadans('010C'), [R.cadans('010C'), R.cadans('0105')]);
aan = false;
toets('andere adapter: geen cadans, geen geduld, geen fouten weggewuifd',
  R.cadans('0105') === 0 && R.geduld(10000, ['0105']) === 10000 && !R.adapterfout('0105', 'CAN ERROR') && R.bevestigd([{ id: 'x' }], t).length === 1);
aan = true;
toets('geduld rekt mee met de cadans', R.geduld(5000, ['0105']) === 2 * R.cadans('0105') && R.geduld(10000, ['010C']) === 10000);

toets('CAN ERROR en niets zijn de adapter', R.adapterfout('0105', '41 CAN ERROR') && R.adapterfout('0105', '  '));
toets('NO DATA en een waarde niet', !R.adapterfout('010F', 'NO DATA') && !R.adapterfout('010F', '410F50'));
toets('de reden van een ontbrekende sensor noemt de adapter', /adapter gaf een fout/.test(R.reden('0105')) && /nog niet aan de beurt/.test(R.reden('015C')) && /standaardsensoren/.test(R.reden('222A06')) && R.reden('010F') === null);

const h = [{ id: 'vacuumlek' }];
toets('een bevinding van één moment telt niet', R.bevestigd(h, t).length === 0 && R.bevestigd(h, t + 14000).length === 0);
toets('houdt hij aan, dan wel', R.bevestigd(h, t + 16000).length === 1);
R.bevestigd([], t + 17000);
toets('even weg: de klok begint opnieuw', R.bevestigd(h, t + 18000).length === 0);
s.activePIDs = new Set(alle.concat(Array.from({ length: 40 }, (_, i) => '01A' + i)));
toets('meer sensoren, langer wachten: elke waarde moet ververst zijn', R.bevestigd(h, t + 36000).length === 0 && R.bevestigd(h, t + 18000 + 2 * R.cadans('0105')).length === 1);
s.activePIDs = new Set(alle);

R.mislukt(5000);
toets('na een blijvende fout even geen meldingen', R.onrust(14000) && !R.onrust(16000));
R.mislukt(0); stil = true;
toets('bij een stille adapter ook niet', R.onrust(16000) && R.bevestigd(h, t + 90000).length === 0); stil = false;

toets('geen fouten geteld vóór deze verbinding', R.dekking().vragen === 0);
W.PLBasis.tel.basis = { v: 300, can: 14 };
hoor({ detail: { stil: true, oordeel: 'adapter' } }); hoor({ detail: { stil: true, oordeel: 'contact_uit' } });
aan = false;                                   // verbroken: de analyse komt vaak pas na de rit
const ai = R.aiBlok();
toets('de AI krijgt de cijfers van déze meting, ook na het verbreken', /9 van de 200 vragen/.test(ai) && /4,5%/.test(ai) && /viel 1× stil/.test(ai), ai);
toets('en hoort wat er niet gevraagd is en wat fouten niet betekenen', /NIET opgevraagd.*bandenspanning/.test(ai) && /nooit een defecte sensor/.test(R.aiRegel()));
R.begin(false, 'gewoon');
toets('volgende adapter: geen woord erover', R.aiBlok() === '' && R.aiRegel() === '' && R.reden('0105') === null);
console.log(fouten ? '\n' + fouten + ' FOUT' : '\nalles goed'); process.exit(fouten ? 1 : 0);
