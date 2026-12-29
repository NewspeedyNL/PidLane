// test-browser.js — PLBrowser: de weg kiezen, fouten in gewone taal, opslaan op iOS.
// Laadt pidlane-browser.js en de opslagroute zelf; niets nagebouwd van de app.
// Draaien vanuit public/:  node test-browser.js
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
let fout = 0, n = 0;
function toets(naam, kreeg, wil) {
  n++; const ok = JSON.stringify(kreeg) === JSON.stringify(wil);
  if (!ok) fout++;
  console.log((ok ? '  ok    ' : '  FOUT  ') + naam + (ok ? '' : ' — kreeg ' + JSON.stringify(kreeg) + ', wil ' + JSON.stringify(wil)));
}
const lees = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)';
function laad(nav) {
  const s = { console: { warn() {}, log() {} }, navigator: nav || {}, localStorage: { getItem: () => null, setItem() {} }, File: function (d, naam, o) { this.name = naam; this.type = o.type; } };
  s.window = s; vm.createContext(s); vm.runInContext(lees('pidlane-browser.js'), s); return s;
}
const err = (name, message) => ({ name, message });

(async () => {
  const B = laad({ userAgent: WIN }).PLBrowser, r = (o) => B._route(Object.assign({ com: true, ble: true, gevraagd: '', laatst: '', adapter: '', poorten: 0 }, o));
  console.log('1. Welke weg');
  toets('niets bekend: vragen', r({}), 'vraag');
  toets('alleen Bluetooth (iPhone met Bluefy, Mac): geen vraag', r({ com: false }), 'ble');
  toets('alleen COM', r({ ble: false }), 'com');
  toets('geen van beide', r({ com: false, ble: false }), '');
  toets('eerder een COM-poort gebruikt: geen vraag', r({ poorten: 1 }), 'com');
  toets('adaptertype BLE wint van een oude COM-poort', r({ adapter: 'ble', poorten: 1 }), 'ble');
  toets('wat werkte wint van het adaptertype', r({ laatst: 'ble', adapter: 'classic' }), 'ble');
  toets('de knop wint van alles', r({ gevraagd: 'com', laatst: 'ble', adapter: 'ble' }), 'com');
  toets('onzin in de opslag telt niet', r({ laatst: 'x' }), 'vraag');

  console.log('2. Welk toestel');
  toets('iPhone', B.apple({ userAgent: IPHONE }), 'ios');
  toets('iPad noemt zich Mac, met aanraakscherm', B.apple({ userAgent: MAC, maxTouchPoints: 5 }), 'ios');
  toets('Mac', B.apple({ userAgent: MAC, maxTouchPoints: 0 }), 'mac');
  toets('Windows met aanraakscherm', B.apple({ userAgent: WIN, maxTouchPoints: 10 }), '');
  toets('iPhone wordt niet naar Chrome gestuurd', /Bluefy/.test(B.geenBluetooth({ userAgent: IPHONE })) && !/Gebruik Google Chrome/.test(B.geenBluetooth({ userAgent: IPHONE })), true);
  toets('Mac wel', /Google Chrome/.test(B.geenBluetooth({ userAgent: MAC })), true);

  console.log('3. Fouten');
  toets('Bluetooth uit is geen "niet gekozen"', /staat uit/.test(B.fout(err('NotFoundError', 'Bluetooth adapter not available.'))), true);
  toets('weggeklikt', /Geen adapter gekozen/.test(B.fout(err('NotFoundError', 'User cancelled the requestDevice() chooser.'))), true);
  toets('zonder tik', /na een tik/.test(B.fout(err('SecurityError', 'Must be handling a user gesture to show a permission request.'))), true);
  toets('geweigerd', /mag geen Bluetooth/.test(B.fout(err('NotAllowedError', 'denied'))), true);
  toets('een onbekende fout blijft zichzelf', B.fout(err('Error', 'Geen write-karakteristiek gevonden.')), '');

  console.log('4. Opslaan');
  const bron = lees('pidlane-motortype.js'), van = bron.indexOf('const PL_OPSLAGMAP'), tot = bron.indexOf('function delay(ms)');
  if (van < 0 || tot < van) { console.log('  FOUT  opslagroute niet gevonden in pidlane-motortype.js'); process.exit(1); }
  async function sla(ua, share) {
    const s = laad({ userAgent: ua, canShare: () => true, share }); let link = 0;
    Object.assign(s, { log() {}, showToast() {}, showNeedsUpdate() {}, connected: false, demoMode: false, setTimeout: () => 0, Blob: function () { this.type = 'text/plain'; },
      URL: { createObjectURL: () => 'blob:x' }, document: { createElement: () => ({ click() { link++; } }), body: { appendChild() {} } } });
    vm.runInContext(bron.slice(van, tot), s);
    return [await vm.runInContext("download('rapport.txt','x')", s), link];
  }
  let gedeeld = '';
  toets('iPhone: deelvenster, geen download', await sla(IPHONE, async (d) => { gedeeld = d.files[0].name; }), [true, 0]);
  toets('met de goede naam', gedeeld, 'rapport.txt');
  toets('iPhone, deelvenster gesloten: niet opgeslagen en geen tweede venster', await sla(IPHONE, async () => { throw err('AbortError', ''); }), [false, 0]);
  toets('iPhone, delen mag niet: alsnog de download', await sla(IPHONE, async () => { throw err('NotAllowedError', ''); }), [true, 1]);
  toets('Windows: gewoon de download', await sla(WIN, async () => { throw new Error('hoort niet'); }), [true, 1]);

  console.log('\n' + n + ' toetsen, ' + (fout ? fout + ' FOUT' : 'alles goed'));
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
