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

// Slim visueel in beeld: toerental en snelheid twee keer, in dezelfde zes vragen.
const klas = new Set(), pane = new Set(['active']), loopt = {};
s.document = { hidden: false, body: { classList: { contains: (k) => klas.has(k) } }, getElementById: () => ({ classList: { contains: (k) => pane.has(k) } }) };
W.PLRun = s.PLRun = { staat: () => loopt };
const keer = (r, p) => r.filter((x) => x === p).length, dubbel = () => keer(R.ronde(alle, t += 1000), '010C') === 2;
s.pidViewMode = 'overzicht';
toets('een ander scherm: de gewone verdeling', !dubbel());
const gewoonGast = R.cadans('0105') / R.cadans('010C');
s.pidViewMode = 'visueel';
const tel2 = {}; let goed = true, laatste = null;
for (let i = 0; i < 8; i++) {
  const r = laatste = R.ronde(alle, t += 1000);
  goed = goed && r.length === 6 && r.indexOf('010C', 3) === r.indexOf('010C') + 3 && keer(r, '010D') === 2;
  r.forEach((p, j) => { tel2[p] = (tel2[p] || 0) + 1; R.gevraagd(p, t + j); });
}
toets('Visueel: toerental en snelheid twee keer, gelijk verdeeld, nog steeds zes vragen', goed, laatste);
toets('Visueel: belasting en gas om de ronde, elke andere sensor komt nog langs', tel2['0104'] === 4 && tel2['0111'] === 4 && gast.every((p) => tel2[p] === 1), tel2);
toets('Visueel: de cadans zegt dat eerlijk', R.cadans('0104') === 4 * R.cadans('010C') && R.cadans('0105') === 16 * R.cadans('010C') && gewoonGast === 4, [R.cadans('010C'), R.cadans('0104'), R.cadans('0105')]);
toets('Visueel: weinig sensoren gekozen vult de ronde niet kunstmatig', R.ronde(['010C', '010D', '0104'], t += 1000).join() === '010C,010D,0104,010C,010D' && R.ronde(['0105'], t += 1000).join() === '0105');
for (const k of ['bulk', 'waak', 'caravan', 'rit']) { loopt[k] = { aan: true }; toets('loopt er een meting (' + k + '), dan de gewone verdeling', !dubbel()); delete loopt[k]; }
loopt.monitor = { aan: true };
toets('Let op loopt altijd mee en telt niet als meting', dubbel());
pane.delete('active'); toets('ander tabblad: gewoon', !dubbel()); pane.add('active');
klas.add('pl-pip'); toets('beeld-in-beeld: gewoon', !dubbel()); klas.delete('pl-pip');
s.document.hidden = true; toets('scherm uit: gewoon', !dubbel());
s.datalogActive = true; toets('tijdens AI Datalog: gewoon', !dubbel()); s.datalogActive = false;
W.PLVerzamel = s.PLVerzamel = { open: () => true }; toets('tijdens het verzamelen voor de AI: gewoon', !dubbel()); delete W.PLVerzamel;
s.pidViewMode = 'overzicht';

// Genoeg gemeten voor de AI? Draait de echte checkStability en startDatalog.
const DL = fs.readFileSync(path.join(__dirname, 'pidlane-datalog.js'), 'utf8');
const stuk = (van, tot) => { const a = DL.indexOf(van), b = DL.indexOf(tot, a); if (a < 0 || b < 0) { console.log('FOUT: anker weg: ' + van); process.exit(1); } return DL.slice(a, b); };
const regels = [], ph = { querySelector: () => true, innerHTML: '' }, knop = { style: {} }, klok = { t: 1e6 }, wekkers = [];
const D = { window: W, console, PLRustig: R, activePIDs: new Set(alle.concat('222A06', 'CA01')), stabilityCount: {}, dataStable: false, connected: true,
  Date: { now: () => klok.t }, document: { getElementById: (id) => id === 'aiContent' ? ph : id === 'aiBtn' ? knop : null },
  log: (m) => regels.push(m), logToSheets() {}, PLCheck: { uitslag: (o) => o.tekst }, getPidDef: (p) => ({ name: 'S' + p }), ensurePIDsActive() {},
  setInterval: () => 1, clearInterval() {}, clearTimeout() {}, setTimeout: (f, ms) => { wekkers.push(ms); return 1; } };
vm.createContext(D);
vm.runInContext(stuk('const FILTERED_PIDS=', 'function validateAndSmooth') + stuk('function checkStability', 'function feedDatalog') + '\nthis.F=FILTERED_PIDS;', D);
s.FILTERED_PIDS = D.F; s.activePIDs = D.activePIDs; s._pidDead = new Set();
const meet = (sec, pids) => { klok.t += sec * 1000; pids.forEach((p) => D.checkStability(p, 1)); };
const opnieuw = () => { D.stabilityCount = {}; D.dataStable = false; W._stabilityT0 = null; regels.length = 0; };
meet(0, snel); meet(6, snel); meet(6.5, snel.concat('0105', '010F'));
toets('na 12 s met een deel van de sensoren gaat de AI niet open', D.dataStable === false, regels);
meet(1, ['0107', '0142', '012F'].concat(['0106', '010B', '0110'], ['0106', '010B', '0110']));
toets('nog niet: drie sensoren zijn maar twee keer gemeten', D.dataStable === false);
meet(1, ['0106', '010B', '0110']);
toets('alles genoeg gemeten: dan wel, een trage sensor telt na één keer', D.dataStable && /12\/12/.test(regels[0]) && !/timeout/.test(regels[0]), regels);
opnieuw(); for (let i = 0; i < 3; i++) meet(1, snel); meet(61, ['010C']);
toets('een sensor die niet komt houdt het hoogstens een minuut op, en dan staat erbij welke', D.dataStable && /4 van de 12 .*nog niet: .*S010B/.test(regels[0]) && /Nog niet/.test(ph.innerHTML) && !/gevalideerd/.test(ph.innerHTML), regels);
opnieuw(); gast.forEach((p) => s._pidDead.add(p)); for (let i = 0; i < 3; i++) meet(1, snel);
toets('een sensor die de auto niet geeft, telt niet mee', D.dataStable && /4\/4/.test(regels[0]), regels); s._pidDead.clear();
D.startDatalog();
toets('AI Datalog duurt zo lang dat elke sensor drie keer langskomt, nooit korter dan 20 s', wekkers[0] === Math.max(20000, Math.ceil(3 * R.cadans('0105') / 1000) * 1000) && R.opnameMs(1000) === Math.ceil(3 * R.cadans('0105') / 1000) * 1000, wekkers);
s.activePIDs = new Set(alle.concat(Array.from({ length: 200 }, (_, i) => '01' + (256 + i).toString(16).slice(1).toUpperCase())));
toets('en nooit langer dan een minuut', R.opnameMs(20000) === 60000);
aan = false; opnieuw(); meet(0, snel); meet(12.5, snel);
toets('andere adapter: de regel van 12 s blijft, en AI Datalog 20 s', D.dataStable && /timeout, 0\/14/.test(regels[0]) && R.opnameMs(20000) === 20000, regels);
aan = true; s.activePIDs = new Set(alle);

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
