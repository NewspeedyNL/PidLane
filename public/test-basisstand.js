// ══════════════════════════════════════════════════════════════
// test-basisstand.js — de rustige stand: wanneer hij geldt (PLBasis)
// Laadt PLBasis en _bleKanalen uit pidlane-bt.js. Wat er echt over de lucht
// gaat, toetst bproef-ble.js. Draaien vanuit public/: node test-basisstand.js
// ══════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const BT = fs.readFileSync(path.join(__dirname, 'pidlane-bt.js'), 'utf8');
function knip(van, tot) {
  const a = BT.indexOf(van), b = BT.indexOf(tot, a);
  if (a < 0 || b < 0) { console.log('FOUT: anker weg: ' + (a < 0 ? van : tot)); process.exit(1); }
  return BT.slice(a, b);
}
let fouten = 0;
function toets(naam, waar, uitleg) {
  console.log((waar ? '  ok  ' : '  FOUT ') + naam + (waar || !uitleg ? '' : ' — ' + uitleg)); if (!waar) fouten++;
}
const opslag = {}, diag = [];
const s = { window: {}, console, Date, btDiag: (m) => diag.push(m), delay: () => Promise.resolve(),
  localStorage: { getItem: (k) => (k in opslag ? opslag[k] : null), setItem: (k, v) => { opslag[k] = String(v); }, removeItem: (k) => { delete opslag[k]; } } };
vm.createContext(s);
vm.runInContext(knip('const BLE_SERVICE  =', 'const OBD_NAME_RX = ') + '\nthis.B=PLBasis; this.K=BLE_CHANNELS; this.kies=_bleKanalen;', s, { filename: 'pidlane-bt.js' });
const B = s.B, web = () => { s.window = Object.assign(s.window, { _webBtWrite: {}, _sppConn: null, _webSerialWrite: null, _bleConn: null }); };

(async () => {
  web();
  const heet = (n) => { s.window._webBtNaam = n; return B.neemOver(); };
  toets('een Vgate krijgt hem vanzelf, onder al zijn namen', ['IOS-Vlink', 'Android-Vlink', 'Vgate iCar Pro', 'iCar Pro BLE'].every(heet));
  toets('andere adapters niet', ['OBDLink CX', 'OBDLink MX+ 90011', 'vLinker MC-IOS', 'Vgate vLinker FD', 'OBDII', ''].every((n) => !heet(n)));
  toets('de keuze wint van de naam', B.zet('0') && !heet('IOS-Vlink') && B.zet('1') && heet('OBDLink CX') && B.zet('') && heet('IOS-Vlink'));
  heet('OBDLink CX');
  toets('gewone adapter: de kanaalvolgorde blijft zoals hij was', B.kanalen(s.K, 'OBDLink CX') === s.K && B.kanalen(s.K, 'IOS-Vlink') !== s.K);
  B.zet('1');
  toets('aanzetten tijdens een verbinding verandert die verbinding niet', B.actief() === false);
  toets('bij het verbinden gaat hij in', B.neemOver() === true && B.actief() === true);
  B.zet('0');
  toets('uitzetten geldt ook pas bij de volgende', B.actief() === true && B.neemOver() === false);
  B.zet('1');
  s.window._webBtWrite = null; s.window._sppConn = { name: 'OBDLink MX+ 90011' };
  toets('de MX+ via SPP krijgt hem nooit', B.neemOver() === false && B.magPid('222A06') === true && B.wachtMs(1000) === 0);
  s.window._sppConn = { name: 'Android-Vlink' };
  toets('een Vgate via gewone Bluetooth wel', B.neemOver() === true && !B.magPid('222A06'));
  s.window._sppConn = null; s.window._webSerialWrite = {};
  toets('een COM-poort ook niet', B.neemOver() === false);

  web(); B.zet(''); heet('IOS-Vlink');
  const fw = async (antw) => { const c = []; await B.leesFirmware(async (x) => { c.push(x); if (antw instanceof Error) throw antw; return antw; }); return c.join() + '|' + B.firmware; };
  toets('firmware: nog niet gevraagd is geen regel', B.firmware === null && B.firmwareTekst() === '');
  toets('firmware: wat de Vgate zegt, zonder echo en prompt', await fw('VTVERS\r\nV4.1.08 20230101\r\r>') === 'VTVERS|V4.1.08 20230101' && /V4\.1\.08/.test(B.firmwareTekst()), B.firmware);
  for (const a of ['?', '', 'NO DATA', 'STOPPED', new Error('weg')]) toets('firmware: "' + a + '" is geen versie, en breekt het verbinden niet', await fw(a) === 'VTVERS|' && /niet doorgegeven/.test(B.firmwareTekst()), B.firmware);
  heet('OBDLink CX');
  toets('firmware: een andere adapter krijgt de vraag niet, en houdt de vorige versie niet', await fw('V9') === '|null');
  B.zet('1'); heet('IOS-Vlink');

  web(); B.neemOver();
  toets('alleen standaardsensoren', B.magPid('010C') && !B.magPid('222A06') && !B.magPid('2101'));
  B._klaarT = 1000;
  toets('pauze: 50 ms na het antwoord, niet na het versturen', B.wachtMs(1000) === 50 && B.wachtMs(1030) === 20 && B.wachtMs(1400) === 0);
  toets('een teruggezette klok geeft geen lange pauze', B.wachtMs(-90000) === 50);

  toets('nog niets gevraagd: dat staat er, en geen 0%', B.tekst('basis') === 'Rustige stand: nog niet gemeten');
  ['410C0C80', 'CAN ERROR', 'CANERROR', 'NO DATA', '008 0:410C22 CAN ERROR'].forEach((r) => B.noteer('010C1', r, 1000));
  B.noteer('ATRV', '14.1V', 1000);
  toets('telt vragen aan de auto, ook een halverwege afgebroken antwoord; AT telt niet', B.tel.basis.v === 5 && B.tel.basis.can === 3 && B.tel.basis.nd === 1, JSON.stringify(B.tel));
  toets('de standen tellen apart', B.tel.gewoon.v === 0);
  toets('leesbare regel', B.tekst('basis') === 'Rustige stand: 5 vragen, 3 CAN ERROR (60,0%), 1 NO DATA', B.tekst('basis'));
  s.window._webBtWrite = null; s.window._sppConn = {};
  B.noteer('010C1', '410C0C80', 1000); B.noteer('010C1', 'CAN ERROR', 1000);
  toets('gewone Bluetooth telt apart mee', B.tekst('klassiek') === 'Gewone Bluetooth: 2 vragen, 1 CAN ERROR (50,0%), 0 NO DATA' && B.tel.gewoon.v === 0 && B.tel.basis.v === 5, JSON.stringify(B.tel));
  s.window._sppConn = null; B.noteer('010C1', 'x', 1000);
  toets('zonder adapterverbinding telt er niets', B.tel.klassiek.v === 2 && B.tel.gewoon.v === 0);
  web();
  diag.length = 0; B.noteer('010C1', 'x', 60999); const voor = diag.length; B.noteer('010C1', 'x', 61000);
  toets('één keer per minuut in het logboek', voor === 0 && diag.length === 1, voor + '/' + diag.length);

  const d = (k) => ({ uuid: k[0].toUpperCase(), characteristics: [{ uuid: k[1] }, { uuid: k[2] }] });
  const k18 = s.K.find((k) => k[0].slice(4, 8) === '18f0'), kv = s.K.find((k) => k[0].indexOf('e7810a71') === 0);
  toets('beide Vgate-diensten: 18F0 eerst', (await s.kies({ getServices: async () => [d(kv), d(k18)] }, 'x')).map((k) => k[0]).join() === [k18[0], kv[0]].join());
  toets('alleen e7810a71: alleen dat proberen', (await s.kies({ getServices: async () => [d(kv)] }, 'x')).length === 1);
  toets('niets bekends gevonden: alles proberen', (await s.kies({ getServices: async () => [] }, 'x')).length === s.K.length);
  toets('lezen mislukt: alles proberen', (await s.kies({ getServices: async () => { throw new Error('nee'); } }, 'x')).length === s.K.length);
  B.zet('0'); let gelezen = false;
  toets('gewone stand leest de diensten niet', (await s.kies({ getServices: async () => { gelezen = true; return []; } }, 'x')) === s.K && !gelezen);

  // Het voertuigprofiel: zonder keuring geen nieuw oordeel over sensoren.
  const PIDS = fs.readFileSync(path.join(__dirname, 'pidlane-pids.js'), 'utf8');
  const i = PIDS.indexOf('function _vorigProfiel(vin){'), j = PIDS.indexOf('let _profielHealth=null;', i);
  if (i < 0 || j < 0) { console.log('FOUT: anker weg in pidlane-pids.js'); process.exit(1); }
  const VIN = 'W'.repeat(17), kast = {}, p = { window: { PLBasis: { actief: () => p.rustig } }, rustig: true, console, Date, btDiag() {}, _vinSleutelVoorLog: () => '', vinProfileKey: () => 'k',
    vehicleInfo: {}, supportedPIDs: new Set(['010C', '0105']), _pidHealth: { '010C': 'ok', '0105': 'ok' }, localStorage: { getItem: (k) => kast[k] || null, setItem: (k, v) => { kast[k] = v; } } };
  vm.createContext(p); vm.runInContext(PIDS.slice(i, j), p);
  const bewaard = async () => { await p.saveVinProfile(VIN); return JSON.parse(kast.k).health; };
  toets('nieuwe auto in de rustige stand: geen oordeel bewaard', (await bewaard()) === null);
  p.rustig = false; p._pidHealth['0105'] = 'nodata'; await bewaard();
  p.rustig = true; p._pidHealth['0105'] = 'ok';
  toets('het oordeel van een betere adapter blijft staan', (await bewaard())['0105'] === 'nodata');
  console.log(fouten ? '\n' + fouten + ' FOUT' : '\nalles goed'); process.exit(fouten ? 1 : 0);
})();
