// ══════════════════════════════════════════════════════════════════
// bproef-ble.js — verbinden via BLE, van de knop tot de meetwaarde
// ──────────────────────────────────────────────────────────────────
// Op 29-12-2026 bleek de BLE-route nooit te hebben kunnen werken, en geen
// enkele test zag het: elke proef verving _sendBTOnce() en begon dus NA het
// verbinden. Deze proef zit eronder. Nagebouwd is alleen wat buiten de app
// ligt: de lucht (20 bytes per melding), en daarboven óf de Capacitor-plugin
// óf navigator.bluetooth. connectSerial() en alles erna is de echte code.
//
//   app     de plugin zoals JSExport.swift/.java hem aanbiedt: één optie-object
//   vgate   dezelfde plugin, met de dienst en het kenmerk van een Vgate
//   vgate18 de Vgate met dienst 18F0, in de app en in de browser; en een
//           Vgate die in de browser allebei zijn diensten laat zien
//   web     een browser zonder writeValueWithoutResponse; daarna drie keer
//           opnieuw: na wegvallen, na Verbreken, en over een open verbinding heen
//   windows Chrome die ook COM-poorten kan: vragen, onthouden, en na wegklikken
//           opnieuw kunnen kiezen; plus wat een iPhone zonder Bluetooth te lezen krijgt
//   route   een Vgate met twee ingangen in de Android-app: heen en terug wisselen
//   traag   een K-lijn-auto die 8 s zoekt; te vroeg vragen geeft STOPPED
//
// Wat dit niet zegt: hoe een echte iPhone, Bluefy of een echt radiosignaal
// zich gedraagt. De 8 s is een aanname, geen meting.
//
// Draaien:  node bproef-ble.js      (vanuit public/)
// ══════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const { startApp } = require(path.join(__dirname, '..', 'plbrowser.js'));
const NEP = fs.readFileSync(path.join(__dirname, 'nepauto.js'), 'utf8');
const PROFIELEN = require('./nepauto-profielen.js');
const GOLF = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'nepvloot', 'profielen.json'), 'utf8')).auto.find((x) => x.id === 'golf19');
const KLIJN = PROFIELEN.find((x) => x.proto === '3');

let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg ? ' — ' + uitleg : '')); fouten++; }
}

// De lucht: draait in de pagina, vóór de eerste module.
function lucht(profiel, zoekMs) {
  const auto = PLNepAuto.maak(profiel);
  const R = window._lucht = { open: false, rx: null, weg: null, bezig: false, beurt: 0, tx: 0, stopped: 0, log: [], vers: 'V4.1.08<i' };
  const zend = (t) => {
    const b = new TextEncoder().encode(t);
    for (let i = 0; i < b.length; i += 20) if (R.open && R.rx) R.rx(b.slice(i, i + 20));
  };
  R.schrijf = async (bytes) => {
    if (!R.open) throw new Error('niet verbonden');
    await new Promise((r) => setTimeout(r, 15));
    const cmd = new TextDecoder().decode(bytes).replace(/\r/g, '');
    const mijn = ++R.beurt;
    R.tx++; R.log.push({ cmd, t: Date.now() });
    // Een adapter die de auto kwijt is (31-12-2026): AT werkt nog, de auto zwijgt.
    if (R.zwijg && R.zwijg === cmd) R.zwijg = null;
    const nep = cmd === 'VTVERS' && R.vers ? R.vers : /^ATRV/.test(cmd) && R.volt ? R.volt : /^0[1-9]/.test(cmd) && (R.zwijg ? 'NO DATA' : R.can > 0 && R.can-- ? 'CAN ERROR' : '');
    if (nep) { setTimeout(() => zend(nep + '\r\r>'), 20); return; }
    if (R.bezig) { R.bezig = false; R.stopped++; zend('STOPPED\r\r>'); return; }
    R.bezig = true;
    const a = auto.stuur(cmd);
    const zoekt = zoekMs && /^SEARCHING\.\.\./.test(a.tekst.replace(cmd + '\r', ''));
    if (zoekt) zend('SEARCHING...');               // een ELM zegt dit meteen
    setTimeout(() => {
      if (mijn !== R.beurt) return;
      R.bezig = false;
      zend((zoekt ? a.tekst.replace('SEARCHING...', '') : a.tekst) + '\r\r>');
    }, zoekt ? zoekMs : a.ms);
  };
  R.valWeg = () => { R.open = false; R.rx = null; R.bezig = false; R.beurt++; if (R.weg) R.weg(); };
  localStorage.setItem('pl_bt_disclosure', '3');
}

// De kale plugin: elke methode leest alleen zijn eerste argument, als object.
function alsApp(naam, dienst, lees, schrijf) {
  const R = window._lucht, L = {};
  const eis = (o, ...velden) => { velden.forEach((v) => { if (!o || typeof o !== 'object' || !o[v]) throw new Error(v + ' required.'); }); };
  const meld = (n, d) => (L[n] || []).forEach((f) => f(d));
  let scan = null;
  R.weg = () => meld('disconnected|ABC', {});
  const P = {
    addListener(n, f) { (L[n] = L[n] || []).push(f); return { remove: async () => { L[n] = L[n].filter((x) => x !== f); } }; },
    async initialize() {}, async requestEnable() {},
    async requestLEScan() { scan = setInterval(() => meld('onScanResult', { device: { deviceId: 'ABC', name: naam }, rssi: -45, uuids: [] }), 200); },
    async stopLEScan() { clearInterval(scan); },
    async connect(o) { eis(o, 'deviceId'); R.open = true; if (R.zwijg === 'verbinden') R.zwijg = null; },
    async disconnect(o) { eis(o, 'deviceId'); R.valWeg(); },
    async startNotifications(o) {
      eis(o, 'deviceId', 'service', 'characteristic');
      if (o.service !== dienst || o.characteristic !== lees) throw new Error('Characteristic not found.');
      R.rx = (b) => meld('notification|ABC|' + o.service + '|' + o.characteristic, { value: [...b].map((x) => x.toString(16).padStart(2, '0')).join('') });
    },
    async getServices(o) { eis(o, 'deviceId'); R.gelezen = true; return { services: [{ uuid: dienst, characteristics: [{ uuid: lees }, { uuid: schrijf }] }] }; },
    async stopNotifications(o) { eis(o, 'deviceId'); R.rx = null; },
    async write(o) { eis(o, 'deviceId', 'service', 'characteristic', 'value');
      if (o.service !== dienst || o.characteristic !== schrijf) throw new Error('Characteristic not found.');
      await R.schrijf(Uint8Array.from(o.value.match(/../g), (x) => parseInt(x, 16))); }
  };
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: { BluetoothLe: P } };
}

// diensten: [[dienst, lezen, schrijven], …]. Zoals een browser het doet: alleen
// wat de app vooraf opgaf is te zien, en de eerste lijst toont alleen wat past.
function alsWeb(naam, diensten) {
  const R = window._lucht, uuid = (x) => '0000' + x + '-0000-1000-8000-00805f9b34fb';
  const maak = (u, p) => Object.assign(new EventTarget(), { uuid: u, properties: p, value: null });
  naam = naam || 'OBDLink CX'; diensten = diensten || [[uuid('fff0'), uuid('fff1'), uuid('fff2')]];
  let mag = [];
  // Zolang de verbinding open is geeft een browser steeds dezelfde objecten,
  // mét de luisteraars die er nog aan hangen; na verbreken nieuwe.
  let paar = null;
  const nieuwPaar = ([, l, s]) => {
    const lees = maak(l, { notify: true, write: l === s }), schrijf = l === s ? lees : maak(s, { write: true, writeWithoutResponse: true });
    lees.startNotifications = async () => { R.rx = (b) => { lees.value = new DataView(b.buffer); lees.dispatchEvent(new Event('characteristicvaluechanged')); }; };
    schrijf.writeValue = (d) => R.schrijf(d);       // en géén writeValueWithoutResponse
    return l === s ? [lees] : [lees, schrijf];
  };
  const dev = Object.assign(new EventTarget(), { name: naam });
  R.weg = () => dev.dispatchEvent(new Event('gattserverdisconnected'));
  dev.gatt = { async connect() { if (!R.open) paar = diensten.map(nieuwPaar); R.open = true; return dev.gatt; }, disconnect() { if (R.open) R.valWeg(); },
    async getPrimaryServices() {
      const zicht = diensten.map((d, i) => ({ uuid: d[0], getCharacteristics: async () => paar[i] })).filter((d) => mag.includes(d.uuid));
      if (!zicht.length) throw new DOMException('No Services found in device.', 'NotFoundError');
      return zicht; } };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async (o) => {
    R.ble = (R.ble || 0) + 1;
    if (R.nee) throw new DOMException(R.nee[1], R.nee[0]);
    if (!o.acceptAllDevices && !o.filters.some((f) => f.namePrefix && naam.startsWith(f.namePrefix))) throw new DOMException('User cancelled the requestDevice() chooser.', 'NotFoundError');
    mag = o.optionalServices || [];
    return dev; } } });
  Object.defineProperty(Navigator.prototype, 'serial', { value: undefined, configurable: true });
  delete Navigator.prototype.serial;                // Safari en Bluefy kennen geen Web Serial
}

// Chrome op Windows: Bluetooth én COM-poorten. De COM-kiezer wordt weggeklikt,
// zoals iemand met een BLE-adapter doet.
function alsWindows() {
  const R = window._lucht; R.poorten = []; R.com = 0;
  function poort() {                                // een COM-poort met de nagebouwde adapter erachter
    let naar = null;
    R.rx = (b) => naar.enqueue(b);
    return { addEventListener() {}, async open() { R.open = true; }, async close() { R.open = false; },
      readable: new ReadableStream({ start(c) { naar = c; } }), writable: new WritableStream({ write: (d) => R.schrijf(d) }) };
  }
  Object.defineProperty(navigator, 'serial', { configurable: true, value: { addEventListener() {}, getPorts: async () => R.poorten,
    requestPort: async () => { R.com++; if (R.poort) return poort(); throw new DOMException('No port selected by the user.', 'NotFoundError'); } } });
}
const VRAAG = `(function(){ const a = document.getElementById('btnWebBle'), b = document.getElementById('btnWebCom'), o = document.getElementById('connOv');
  return !!a && !!b && a.getClientRects().length > 0 && !o.classList.contains('hidden') && !PLStrook.actief(); })()`;
const TEKST = `document.getElementById('connActions').textContent`;

const FFF = (x) => '0000fff' + x + '-0000-1000-8000-00805f9b34fb';
const CX = ['OBDLink CX', FFF(0), FFF(1), FFF(2)];
const VGATE = ['IOS-Vlink', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f', 'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f'];
const KORT = (x) => '0000' + x + '-0000-1000-8000-00805f9b34fb';
const VGATE18 = ['IOS-Vlink', KORT('18f0'), KORT('2af0'), KORT('2af1')];
const start = (profiel, zoekMs, kant, ...adapter) => startApp({ root: __dirname, vooraf:
  NEP + `;(${lucht})(${JSON.stringify(profiel)},${zoekMs});(${kant})(...${JSON.stringify(adapter)});` });

async function wacht(app, expr, ms) {
  for (let i = 0; i < ms / 250; i++) { if (await app.ev(expr)) return true; await new Promise((r) => setTimeout(r, 250)); }
  return false;
}
const VERBIND = `(function(){ window._diag = []; const o = btDiag; btDiag = function(m){ _diag.push(String(m)); return o.apply(this, arguments); };
  connectSerial(); return true; })()`;
// Een Vgate krijgt de rustige stand vanzelf; deze ritten toetsen de gewone.
const GEWOON = `PLBasis.zet('0')`;
const LAATSTE = `_diag.filter(function(x){ return !/^(TX|RX)/.test(x); }).slice(-6).join(' | ')`;

async function rit(naam, app, transport, proto) {
  toets(naam + ': de app start zonder JS-fouten', app.fouten.length === 0, app.fouten.slice(0, 3).join(' | '));
  await app.ev(VERBIND);
  const klaar = await wacht(app, `connected && supportedPIDs.size >= 10`, 45000);
  toets(naam + ': verbonden en sensoren ontdekt', klaar, await app.ev(LAATSTE));
  toets(naam + ': via ' + transport, await app.ev(`_diag.some(function(x){ return x.indexOf('✓ Verbonden via ${transport}') === 0; })`));
  toets(naam + ': protocol herkend', await app.ev(`_diag.some(function(x){ return /^Protocol gevonden/.test(x) && x.indexOf('${proto}') > 0; })`), await app.ev(LAATSTE));
  const rpm = await app.ev(`(async function(){ return parsePID('010C', await sendCmd('010C')); })()`);
  toets(naam + ': toerental 780 komt door de hele keten', rpm === 780, 'kreeg ' + rpm);
}

// Eén antwoord per vraag: met een achtergebleven luisteraar komt alles dubbel
// ("66"). De A staat er alleen bij een automatisch gekozen protocol.
async function opnieuw(app, wanneer) {
  await app.ev(`supportedPIDs.clear(); connected = false; connectSerial(); true`);
  toets('web: opnieuw verbinden ' + wanneer, await wacht(app, `connected && supportedPIDs.size >= 10`, 45000), await app.ev(LAATSTE));
  const rauw = await app.ev(`(async function(){ return String(await sendCmd('ATDPN')).replace(/\\s/g, ''); })()`);
  toets('web: ' + wanneer + ' komt elk antwoord één keer', /^A?6$/.test(rauw), 'ATDPN gaf ' + rauw);
}

// Wacht tot de ronde op het kenteken staat: precies daar bleef hij hangen als
// de verbinding wegviel (#815).
async function opKenteken(app, wanneer) {
  toets('web: ' + wanneer + ' staat de ronde op het kenteken',
    await wacht(app, `(PLStrook.staat().st || {}).vraag === 'kenteken'`, 20000), await app.ev(LAATSTE));
}

// De rustige stand (31-12-2026) gaat bij een Vgate vanzelf aan: standaard
// opstarten, en daarna één gewone sensor per vraag. Met dezelfde sensorlijst in de gewone stand als tegenproef.
const POLL = `(async function(){
  _lucht.log.length = 0; PLEigen.zet([{ code: '222A06', naam: 'Proefcode', formule: 'A', eenheid: 'bar' }], 'proef');
  activePIDs.clear(); ['010C', '010D', '0105', '0104', '0111', '222A06'].forEach((p) => activePIDs.add(p));
  startPoll(); await new Promise((r) => setTimeout(r, 4000)); stopPoll();
  return _lucht.log.map((x) => x.cmd); })()`;
async function basis(naam, app, transport) {
  await rit(naam, app, transport, 'CAN');
  const begin = await app.ev(`_lucht.log.map((x) => x.cmd).join(' ')`);
  toets(naam + ': begint met ATZ en 200 ms, zonder ATWS', /ATZ ATE0 .*ATST32/.test(begin) && !/ATWS/.test(begin), begin.slice(0, 160));
  toets(naam + ': meet de wachttijd niet en keurt de adapter niet', !/ATST(?!32)|ATSH(?!7E0|7DF)|STI/.test(begin), begin);
  await opKenteken(app, 'in de rustige stand (' + naam + ')');
  const p = await app.ev(POLL);
  toets(naam + ': één gewone sensor per vraag', p.length > 8 && p.every((c) => /^(01[0-9A-F]{2}|ATRV)$/.test(c)), p.join(' '));
  const gat = await app.ev(`(async function(){ const n = _lucht.log.length; await sendCmd('010C1'); const t = PLBasis._klaarT; await sendCmd('010D1'); return _lucht.log.slice(n).filter((x) => x.cmd === '010D1').pop().t - t; })()`);
  toets(naam + ': tussen antwoord en vraag zit een pauze', gat >= 45 && gat < 2000, gat + ' ms');
  const b = await app.ev(`PLBanden.ververs()`);
  toets(naam + ': geen fabrikantcode, ook niet rechtstreeks', await app.ev(`(async function(){ const n = _lucht.tx; await PLEigen.vraag('222A06'); return _lucht.tx - n; })()`) === 0 && b.ok === false, JSON.stringify(b));
  toets(naam + ': de vragen worden geteld', await app.ev(`PLBasis.tel.basis.v > 10 && PLBasis.tel.gewoon.v === 0`), await app.ev(`PLBasis.tekst('basis')`));
  await app.ev(`PLAdapter.open()`);
  toets(naam + ': het adapterpaneel zegt dat hij vanzelf aanstaat en wat er niet geleverd wordt', await app.ev(`(function(){ const k = document.querySelector('#adBasis .plc-keus-knop.on'); return !!k && k.textContent === 'Automatisch' && k.getClientRects().length > 0 && /Staat nu aan/.test(adBasis.textContent) && /niet: .*bandenspanning/.test(adBasis.textContent); })()`));
  toets(naam + ': één keer de firmware gevraagd, en het paneel toont hem als tekst', (begin.match(/VTVERS/g) || []).length === 1 && await app.ev(`adBasis.textContent.includes('Firmware van de adapter: V4.1.08<i')`), await app.ev(`adBasis.textContent`));
  await app.ev(`document.querySelectorAll('#adBasis .plc-keus-knop')[2].click()`);
  toets(naam + ': uitzetten geldt pas bij opnieuw verbinden, en dat staat er', await app.ev(`PLBasis.gekozen() === '0' && PLBasis.actief() && /opnieuw verbindt/.test(document.getElementById('adBasis').textContent)`));
}

// De hele rit in de rustige stand, zoals op een iPhone in Bluefy: verbinden
// zonder zware controles, kleine rondes, en fouten die niemand als defect leest.
async function rustig(naam, app, transport) {
  await rit(naam, app, transport, 'CAN');
  await opKenteken(app, '(' + naam + ')');
  await app.ev(`_lucht.log.length = 0; PLStrook._kentLater(); true`);
  toets(naam + ': de verbinding komt af', await wacht(app, `!!window._plVerbindingKlaar && connected`, 30000), await app.ev(LAATSTE));
  const n = await app.ev(`supportedPIDs.size + ' ' + new Set(_lucht.log.map((x) => x.cmd).filter((c) => /^01/.test(c))).size + ' ' + _diag.some((x) => /Gezondheidscheck van/.test(x))`);
  toets(naam + ': zonder alle sensoren na te lopen', (() => { const [a, b, c] = n.split(' '); return +b < a / 2 && c === 'false'; })(), n);
  toets(naam + ': alle opgegeven sensoren zijn te kiezen', await app.ev(`[...supportedPIDs].every((p) => _pidHealth[p] === 'ok')`));
  await app.ev(`activePIDs.clear(); ['010C', '010D', '0104', '0111', '0105', '010F', '0110', '010B', '0106', '0107'].forEach((p) => supportedPIDs.has(p) && activePIDs.add(p)); startPoll(); true`);
  await wacht(app, `PLRustig.dekking().rondeMs > 0`, 8000);
  await app.ev(`window._meld = []; const o = PLMon._event; PLMon._event = function(s){ _meld.push(s); return o.apply(this, arguments); }; _lucht.log.length = 0; true`);
  const t = setInterval(() => app.ev(`_lucht.can = 1; true`).catch(() => {}), 900);       // ruim meer fouten dan de echte Vgate
  await new Promise((r) => setTimeout(r, 14000));
  clearInterval(t);
  const g = await app.ev(`(function(){ const v = _lucht.log.filter((x) => /^01/.test(x.cmd)).map((x) => x.t); let n = 0; for (let i = 1; i < v.length; i++) if (v[i] - v[i-1] >= 240) n++; return v.length + ' ' + n; })()`);
  toets(naam + ': na elke ronde rust', (() => { const [v, r] = g.split(' ').map(Number); return v > 30 && r >= v / 8; })(), g);
  toets(naam + ': alle gekozen sensoren komen aan de beurt', await app.ev(`[...activePIDs].filter((p) => supportedPIDs.has(p) && /^01/.test(p)).every((p) => _pidLastOk[p])`), await app.ev(`[...activePIDs].filter((p) => !_pidLastOk[p]).join()`));
  toets(naam + ': na CAN ERROR ATPC en opnieuw, en dat helpt', await app.ev(`_lucht.log.some((x) => x.cmd === 'ATPC') && PLBasis.tel.basis.her > 3`), await app.ev(`PLBasis.tekst('basis')`));
  toets(naam + ': geen enkele melding over uitval of een defect', await app.ev(`_meld.filter((s) => /UITVAL|BEVROREN|PIEK/.test(s)).length === 0 && _pidDead.size === 0`), await app.ev(`_meld.join() + ' dood: ' + [..._pidDead].join()`));
  await app.ev(`_lucht.can = 0; PLNav.tab('live'); setPidView('visueel'); true`);
  await new Promise((r) => setTimeout(r, 1500));
  // Per ronde geteld en niet aan pauzes herkend: op een drukke machine duurt
  // een vraag net zo lang als de rust, en dan leek één ronde er twee.
  await app.ev(`window._rondes = []; const r0 = PLRustig.ronde; PLRustig.ronde = function(){ if (!_rondes.length) _lucht.log.length = 0; const r = r0.apply(this, arguments); _rondes.push(r); return r; }; window._r0 = r0; true`);
  await wacht(app, `_rondes.length > 5`, 30000);
  const vl = await app.ev(`(function(){ PLRustig.ronde = _r0; const heel = _rondes.slice(0, 5), plat = [].concat(...heel).join(), lucht = _lucht.log.map((x) => x.cmd).filter((c) => /^01/.test(c)).map((c) => c.slice(0, 4)).slice(0, [].concat(...heel).length).join(); return JSON.stringify({ n: heel.length, max: Math.max(...heel.map((r) => r.length)), dubbel: heel.filter((r) => ['010C', '010D'].every((p) => r.filter((c) => c === p).length === 2)).length, gelijk: plat === lucht, plat, lucht }); })()`);
  toets(naam + ': in Visueel gaan toerental en snelheid twee keer per ronde mee, met hoogstens zes vragen', (() => { const o = JSON.parse(vl); return o.n === 5 && o.max <= 6 && o.dubbel === 5 && o.gelijk; })(), vl);
  await app.ev(`setPidView('overzicht'); true`);
  await app.ev(`_lucht.can = 0; _lucht.zwijg = 'ATZ'; true`);
  toets(naam + ': valt de adapter stil, dan is dat de adapter en niet de auto', await wacht(app, `PLContact.stil() && PLContact.stand().oordeel === 'adapter'`, 12000), await app.ev(`JSON.stringify(PLContact.stand())`));
  toets(naam + ': en meet hij vanzelf verder', await wacht(app, `!PLContact.stil() && Date.now() - (_pidLastUpd['010C'] || 0) < 2500`, 20000), await app.ev(LAATSTE));
  toets(naam + ': die stilte telt voor de AI, en geeft geen uitval', await app.ev(`PLRustig.dekking().stiltes === 1 && !_meld.some((s) => /UITVAL|BEVROREN|PIEK/.test(s))`), await app.ev(`PLRustig.dekking().stiltes + ' ' + _meld.join()`));
  await app.ev(`stopPoll(); true`);
  toets(naam + ': de AI hoort wat de adapter levert', await app.ev(`(function(){ const b = PLAanlevering.blok({ pids: ['010C', '0105', '222A06'] }); return /ADAPTER: /.test(b) && /NIET opgevraagd in deze stand/.test(b) && /nooit een defecte sensor/.test(b); })()`));
  toets(naam + ': zwijgt de adapter, dan zijn foutcodes niet gelezen in plaats van schoon', await app.ev(`(async function(){ _lucht.zwijg = 'nooit'; const s = await PLFoutcodes.leesUit((c, ms) => sendCmd(c, ms)); _lucht.zwijg = null; return !s.gelezen.bevestigd && !s.gelezen.pending && PLFoutcodes.stoplicht(s).kleur !== 'groen'; })()`));
}

// Valt de adapter stil terwijl de motor loopt, dan herstelt PidLane dat zelf
// (31-12-2026). R.zwijg is het commando waarna de auto weer antwoordt.
async function herstel(app) {
  await app.ev(GEWOON);
  await rit('herstel', app, 'BLE', 'CAN');
  await opKenteken(app, 'vóór de sensorcheck');
  await app.ev(`_lucht.zwijg = 'ATWS'; PLStrook._kentLater(); true`);
  toets('herstel: stil tijdens de sensorcheck → de verbinding komt toch af', await wacht(app, `!!window._plVerbindingKlaar && connected`, 40000), await app.ev(LAATSTE));
  const h = await app.ev(`Object.values(_pidHealth).filter((x) => x === 'ok').length + '/' + supportedPIDs.size + ' ' + _diag.some((x) => /zweeg halverwege/.test(x))`);
  toets('herstel: de sensoren worden niet afgekeurd, de check gaat opnieuw', (() => { const m = h.match(/^(\d+)\/(\d+) true$/); return !!m && m[1] / m[2] > 0.7; })(), h);

  const vers = `Date.now() - (_pidLastUpd['010C'] || 0) < 1500`;
  await app.ev(`['010C', '010D', '0105', '0104'].forEach((p) => activePIDs.add(p)); startPoll(); true`);
  toets('herstel: de meting loopt', await wacht(app, vers, 8000), await app.ev(LAATSTE));
  await app.ev(`_lucht.log.length = 0; _lucht.zwijg = 'ATWS'; true`);
  toets('herstel: stil met lopende motor heet geen contact uit', await wacht(app, `PLContact.stand().oordeel === 'adapter'`, 8000), await app.ev(`JSON.stringify(PLContact.stand())`));
  toets('herstel: en de auto antwoordt vanzelf weer', await wacht(app, `!PLContact.stil() && ${vers}`, 15000), await app.ev(LAATSTE));
  toets('herstel: via het protocol, zonder opnieuw te verbinden', await app.ev(`_lucht.log.some((x) => x.cmd === 'ATPC') && !_diag.some((x) => /helemaal opnieuw/.test(x))`), await app.ev(LAATSTE));
  toets('herstel: de toeschouwer zag geen contact uit', await app.ev(`PLToeschouwer.gezien() && PLToeschouwer.maat('toestand-contact-uit-n') === 0`), await app.ev(`JSON.stringify(PLToeschouwer.stand().aantal)`));

  await app.ev(`_lucht.can = 1; true`);
  const c = await app.ev(`(async function(){ stopPoll(); await delay(300); _lucht.can = 1; const v = parsePID('010C', await sendCmd('010C1')); return v + ' ' + PLBasis.tel.gewoon.her; })()`);
  toets('herstel: een losse CAN ERROR wordt opnieuw gevraagd', /^780 [1-9]/.test(c), c);

  await app.ev(`_lucht.zwijg = 'verbinden'; startPoll(); true`);
  toets('herstel: helpt dat niet, dan verbindt hij helemaal opnieuw', await wacht(app, `_diag.some((x) => /helemaal opnieuw/.test(x)) && connected && !PLContact.stil() && ${vers}`, 60000), await app.ev(LAATSTE));
}
async function contactUit(app) {
  await app.ev(GEWOON);
  await rit('contact', app, 'BLE', 'CAN');
  await app.ev(`['010C', '010D', '0105', '0104'].forEach((p) => activePIDs.add(p)); startPoll(); true`);
  await wacht(app, `Date.now() - (_pidLastUpd['010C'] || 0) < 1500 && _pidLastOk['010C']`, 8000);
  await app.ev(`_lucht.log.length = 0; _lucht.volt = '12.4V'; _lucht.zwijg = 'nooit'; true`);
  toets('contact: motor echt uit heet contact uit', await wacht(app, `PLContact.stil() && !PLContact.motorLoopt() && PLContact.stand().oordeel === 'contact_uit'`, 8000), await app.ev(`JSON.stringify(PLContact.stand())`));
  await new Promise((r) => setTimeout(r, 3000));
  toets('contact: en dan blijft de app van de bus af', await app.ev(`!_lucht.log.some((x) => /^(ATPC|ATWS|0100)/.test(x.cmd))`), await app.ev(`_lucht.log.map((x) => x.cmd).join(' ')`));
}

// Een Vgate met zijn twee ingangen in de Android-app: IOS-Vlink (BLE) en
// Android-Vlink (gewone Bluetooth). Zoeken ziet ze allebei, IOS-Vlink eerst.
function alsBeide() {
  const R = window._lucht;
  let buf = '';
  R.gezocht = 0; R.sppNaar = [];
  window.Capacitor.getPlatform = () => 'android';
  window.Capacitor.Plugins.BluetoothSerial = {
    async isEnabled() { return { enabled: true }; }, async requestPermissions() {},
    async scan() { R.gezocht++; return { devices: [{ name: 'Hue Lamp', address: 'L' }, { name: 'IOS-Vlink', address: 'IOS' }, { name: 'Android-Vlink', address: 'AND' }] }; },
    async connect(o) {
      R.sppNaar.push(o.address);
      if (o.address !== 'AND' || R.sppWeg) throw new Error('Failed to connect to the device');
      buf = ''; R.open = true; R.rx = (b) => { buf += new TextDecoder().decode(b); };
    },
    async isConnected() { return { connected: R.open && R.sppNaar.length > 0 }; },
    async disconnect() { R.open = false; R.rx = null; },
    async startNotifications() { throw new Error('niet in deze proef'); },
    async read() { const v = buf; buf = ''; return { value: v }; },
    async write(o) { await R.schrijf(new TextEncoder().encode(o.value)); }
  };
}
async function route(app) {
  await app.ev(`localStorage.setItem('spp_name', 'OBDLink MX+ 90011'); true`);   // de vorige adapter
  await app.ev(GEWOON);
  await rit('route', app, 'BLE', 'CAN');
  toets('route: via BLE heet hij IOS-Vlink, niet de vorige adapter', await app.ev(`PLAdapter.adapterNaam()`) === 'IOS-Vlink', await app.ev(`PLAdapter.adapterNaam()`));
  await opKenteken(app, 'vóór het wisselen');
  await app.ev(`PLStrook._kentLater(); true`);
  await wacht(app, `!!window._plVerbindingKlaar && connected`, 30000);
  const knop = (n) => `(function(){ const k = document.querySelectorAll('#adRoute .plc-keus-knop')[${n}]; if (!k || !k.getClientRects().length) return false; k.click(); return true; })()`;
  await app.ev(`PLAdapter.open()`);
  toets('route: het paneel zegt welke ingang er nu gebruikt wordt', await app.ev(`/via BLE/.test(document.getElementById('adRoute').textContent)`));
  toets('route: de knop Android-Vlink staat er', await app.ev(knop(1)));
  toets('route: één tik verbindt via gewone Bluetooth', await wacht(app, `connected && !!window._sppConn && !window._bleConn`, 30000), await app.ev(LAATSTE));
  toets('route: met Android-Vlink, en nooit met IOS-Vlink', await app.ev(`_lucht.sppNaar.length > 0 && _lucht.sppNaar.every((x) => x === 'AND')`), await app.ev(`_lucht.sppNaar.join()`));
  toets('route: en hij heet nu Android-Vlink', await app.ev(`PLAdapter.adapterNaam()`) === 'Android-Vlink', await app.ev(`PLAdapter.adapterNaam()`));
  toets('route: het toerental komt ook daar door', await wacht(app, `parsePID('010C', _lucht && window._sppConn ? (window._rr || '') : '') === 780 || (sendCmd('010C').then((r) => { window._rr = r; }), false)`, 30000), await app.ev(LAATSTE));
  toets('route: CAN ERROR wordt daar ook geteld', await app.ev(`PLBasis.tel.klassiek.v > 0 && /Gewone Bluetooth: \\d+ vragen/.test(PLBasis.tekst('klassiek'))`), await app.ev(`JSON.stringify(PLBasis.tel)`));
  await wacht(app, `(PLStrook.staat().st || {}).vraag === 'kenteken' || !!window._plVerbindingKlaar`, 20000);
  await app.ev(`PLStrook._kentLater(); true`);
  await wacht(app, `!!window._plVerbindingKlaar && connected`, 30000);
  await app.ev(`PLAdapter.open()`);
  toets('route: terug naar IOS-Vlink kan net zo', await app.ev(knop(2)) && await wacht(app, `connected && !!window._bleConn && !window._sppConn`, 30000), await app.ev(LAATSTE));
  // Vast op Android-Vlink terwijl die niet antwoordt: de fout wijst de uitweg.
  await wacht(app, `(PLStrook.staat().st || {}).vraag === 'kenteken' || !!window._plVerbindingKlaar`, 20000);
  await app.ev(`handleConnect()`);
  await app.ev(`PLRoute.zet('classic'); _lucht.sppWeg = true; connectSerial(); true`);
  toets('route: vast gekozen en niet gevonden → knop om weer automatisch te zoeken', await wacht(app, `!!document.getElementById('btnRouteAuto')`, 20000), await app.ev(LAATSTE));
  await app.ev(`document.getElementById('btnRouteAuto').click(); true`);
  toets('route: die knop vindt hem via BLE', await wacht(app, `connected && !!window._bleConn && PLRoute.gekozen() === ''`, 30000), await app.ev(LAATSTE));
}

async function metApp(app, werk) { try { await werk(app); } finally { await app.stop(); } }

(async () => {
  try {
    await Promise.all([
      start(GOLF, 0, alsApp, ...CX).then((a) => metApp(a, (app) => rit('app', app, 'BLE', 'CAN').then(async () => toets('app: de Android-app gebruikt de browserkeuze niet', await app.ev(`localStorage.getItem('pl_webroute') === null && !document.getElementById('btnWebBle')`))))),
      start(GOLF, 0, alsApp, ...VGATE).then((a) => metApp(a, (app) => rit('vgate', app, 'BLE', 'CAN'))),
      start(GOLF, 0, alsApp, ...VGATE18).then((a) => metApp(a, (app) => rit('vgate18', app, 'BLE', 'CAN'))),
      start(GOLF, 0, alsApp, ...VGATE).then((a) => metApp(a, herstel)),
      start(GOLF, 0, alsApp, ...VGATE).then((a) => metApp(a, contactUit)),
      start(GOLF, 0, `function(...a){ (${alsApp})(...a); (${alsBeide})(); }`, ...VGATE).then((a) => metApp(a, route)),
      start(GOLF, 0, alsWeb, VGATE18[0], [VGATE18.slice(1)]).then((a) => metApp(a, async (app) => {
        await app.ev(`localStorage.setItem('spp_name', 'OBDLink MX+ 90011'); true`);   // de vaste adapter uit het account
        await rit('vgate18 web', app, 'Web Bluetooth', 'CAN');
        toets('vgate18 web: het paneel noemt deze adapter, niet de vaste', await app.ev(`PLAdapter.adapterNaam()`) === VGATE18[0], await app.ev(`PLAdapter.adapterNaam()`));
        // Zonder keuring blijft de chip onbekend; de prompt die echt weg zou gaan telt.
        const p = await app.ev(`(async function(){ let weg = ''; const a = apiFetch, m = measureLatency; apiFetch = async (x) => { weg = x; return '{"optimize":false,"reason":"goed"}'; }; measureLatency = async () => 60; try { await optimizeConnectionAI(); } finally { apiFetch = a; measureLatency = m; } return (weg.match(/"adapter":"[^"]*"/) || ['geen adapter in de prompt'])[0]; })()`);
        toets('vgate18 web: het AI-advies gaat over deze adapter', p.indexOf(VGATE18[0]) > 0 && !/OBDLink|"STN|, STN/.test(p), p);
        toets('… via een COM-poort ook niet', await app.ev(`(function(){ const w = window._webBtWrite; window._webBtWrite = null; window._webSerialWrite = function(){}; const n = PLAdapter.adapterNaam(); window._webSerialWrite = null; window._webBtWrite = w; return n; })()`) === 'Adapter via COM-poort');
        toets('vgate18 web: hij staat meteen in de eerste lijst', await app.ev(`_lucht.ble`) === 1);
        toets('vgate18 web: het log noemt het kanaal', await app.ev(`_diag.some((x) => /Web BT kanaal: 18f0/.test(x))`), await app.ev(LAATSTE));
      })),
      start(GOLF, 0, alsWeb, 'IOS-Vlink', [[KORT('ab00'), KORT('ab01'), KORT('ab02')]]).then((a) => metApp(a, async (app) => {
        await app.ev(VERBIND);
        toets('onbekend kanaal: de app zegt dat, en niet "geen adapter gekozen"', await wacht(app, `/kent het Bluetooth-kanaal van deze adapter niet/.test(PLStrook.staat().st.fout || '')`, 8000), await app.ev(LAATSTE));
      })),
      start(GOLF, 0, alsWeb, VGATE[0], [VGATE18.slice(1), VGATE.slice(1)]).then((a) => metApp(a, async (app) => {
        await app.ev(GEWOON);
        await rit('vgate web, twee diensten', app, 'Web Bluetooth', 'CAN');
        toets('gewone stand: kanaal en opstarten blijven zoals ze waren', await app.ev(`_diag.some((x) => /Web BT kanaal: e7810a71/.test(x)) && /ATWS/.test(_lucht.log.map((x) => x.cmd).join(' '))`), await app.ev(LAATSTE));
        await opKenteken(app, 'in de gewone stand');
        const p = await app.ev(POLL);
        toets('gewone stand: vraagt nog steeds groepen en fabrikantcodes', p.some((c) => /^01([0-9A-F]{2}){2,}/.test(c)) && p.some((c) => /^222A06/.test(c)), p.join(' '));
      })),
      start(GOLF, 0, alsWeb, VGATE[0], [VGATE18.slice(1), VGATE.slice(1)]).then((a) => metApp(a, async (app) => {
        await basis('basis web', app, 'Web Bluetooth');
        toets('basis web: kiest 18F0 als de adapter dat heeft', await app.ev(`_diag.some((x) => /Web BT kanaal: 18f0/.test(x))`), await app.ev(LAATSTE));
      })),
      start(GOLF, 0, alsApp, ...VGATE).then((a) => metApp(a, async (app) => {
        await basis('basis app', app, 'BLE');
        toets('basis app: leest de kanalen en probeert er geen blind', await app.ev(`_lucht.gelezen === true && !_diag.some((x) => /^Kanaal .* mislukt/.test(x))`), await app.ev(LAATSTE));
      })),
      start(GOLF, 0, alsWeb, VGATE[0], [VGATE18.slice(1), VGATE.slice(1)]).then((a) => metApp(a, (app) => rustig('iPhone', app, 'Web Bluetooth'))),
      start(GOLF, 0, alsApp, ...VGATE).then((a) => metApp(a, (app) => rustig('Android', app, 'BLE'))),
      start(GOLF, 0, alsWeb).then((a) => metApp(a, async (app) => {
        await rit('web', app, 'Web Bluetooth', 'CAN');
        await opKenteken(app, 'eerste keer');
        await app.ev(`_lucht.valWeg(); true`);
        toets('web: de app merkt dat de verbinding weg is', await app.ev(`connected === false`));
        await opnieuw(app, 'na wegvallen');
        await opKenteken(app, 'na wegvallen');
        await app.ev(`handleConnect()`);
        toets('web: Verbreken laat de adapter los', await app.ev(`_lucht.open === false && connected === false`));
        await wacht(app, 'false', 1500);
        toets('web: na Verbreken zegt de oude ronde niet alsnog "verbonden"', await app.ev(`connected === false && !window._plVerbindingKlaar && !PLStrook.actief()`));
        await opnieuw(app, 'na Verbreken');
        await opKenteken(app, 'na Verbreken');
        await opnieuw(app, 'terwijl de oude nog openstond');   // zoals na een zwijgende adapter
        // Drie rondes zijn onderweg gestorven; alleen de laatste mag afmaken.
        await opKenteken(app, 'aan het eind');
        await app.ev(`PLStrook._kentLater(); true`);
        toets('web: de laatste ronde maakt het verbinden af', await wacht(app, `!!window._plVerbindingKlaar && connected`, 20000), await app.ev(LAATSTE));
        toets('web: de oude rondes zijn gestopt', await app.ev(`_diag.filter(function(x){ return /^Sensorronde gestopt/.test(x); }).length`) === 3, await app.ev(LAATSTE));
        toets('web: één gezondheidscheck, niet vier', await app.ev(`_diag.filter(function(x){ return /Gezondheidscheck van/.test(x); }).length`) === 1);
      })),
      start(GOLF, 0, `function(){ (${alsWeb})(); (${alsWindows})(); }`).then((a) => metApp(a, async (app) => {
        await app.ev(VERBIND);
        toets('windows: de eerste keer vraagt de app COM-poort of Bluetooth', await wacht(app, VRAAG, 5000), await app.ev(LAATSTE));
        toets('windows: en zegt niet dat hij aan het zoeken is', !/Verbinding zoeken/.test(await app.ev(`document.getElementById('step1').textContent`)));
        toets('windows: en opent zelf nog geen kiezer', await app.ev(`!_lucht.com && !_lucht.ble`));
        await app.ev(`document.getElementById('btnWebCom').click(); true`);
        toets('windows: COM-lijst weggeklikt → de keuze komt terug', await wacht(app, `_lucht.com === 1 && /Geen COM-poort/.test(${TEKST}) && ${VRAAG}`, 5000), await app.ev(TEKST));
        await app.ev(`_lucht.nee = ['NotFoundError', 'User cancelled the requestDevice() chooser.']; document.getElementById('btnWebBle').click(); true`);
        toets('windows: Bluetooth-lijst weggeklikt → gewone taal en weer de keuze', await wacht(app, `/Geen adapter gekozen/.test(${TEKST}) && ${VRAAG}`, 5000), await app.ev(TEKST));
        await new Promise((r) => setTimeout(r, 1500));
        toets('windows: de kiezer springt niet nog eens open', await app.ev(`_lucht.ble`) === 2, 'kiezers: ' + await app.ev(`_lucht.ble`));
        await app.ev(`_lucht.nee = null; document.getElementById('btnWebBle').click(); true`);
        toets('windows: Bluetooth gekozen → verbonden en sensoren', await wacht(app, `connected && supportedPIDs.size >= 10`, 30000), await app.ev(LAATSTE));
        toets('windows: de COM-lijst bleef daarbij dicht', await app.ev(`_lucht.com`) === 1);
        await opKenteken(app, 'op Windows');
        await app.ev(`handleConnect()`);
        await opnieuw(app, 'op Windows, zonder vraag');
        toets('windows: onthouden, dus geen COM-lijst', await app.ev(`_lucht.com`) === 1);
        await app.ev(`handleConnect()`);
        // Wie altijd al via een COM-poort reed, merkt niets van de nieuwe vraag.
        await app.ev(`localStorage.removeItem('pl_webroute'); _lucht.poorten = [{}]; _lucht.ble = 0; connectSerial(); true`);
        toets('windows: bekende COM-poort → meteen de COM-lijst', await wacht(app, `_lucht.com === 2`, 5000));
        toets('windows: zonder Bluetooth-lijst', await app.ev(`_lucht.ble`) === 0);
        await app.ev(`_lucht.poort = true; supportedPIDs.clear(); true`);
        await wacht(app, VRAAG, 5000);
        await app.ev(`document.getElementById('btnWebCom').click(); true`);
        toets('windows: COM-poort gekozen → verbonden en sensoren', await wacht(app, `connected && supportedPIDs.size >= 10 && !!window._webSerialWrite`, 30000), await app.ev(LAATSTE));
        toets('windows: en die weg is nu onthouden', await app.ev(`localStorage.getItem('pl_webroute')`) === 'com');
        await opKenteken(app, 'via de COM-poort');
        await app.ev(`handleConnect()`);
        // iPhone met Safari of Chrome: geen van beide.
        await app.ev(`delete navigator.serial; delete navigator.bluetooth; delete Navigator.prototype.bluetooth;
          Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)' }); connectSerial(); true`);
        toets('iphone: zonder Bluetooth wijst de app naar een browser die het kan', await wacht(app, `/Bluefy/.test(${TEKST}) && /BLE-adapter/.test(${TEKST})`, 5000), await app.ev(TEKST));
      })),
      start(KLIJN, 8000, alsWeb).then((a) => metApp(a, async (app) => {
        await rit('traag', app, 'Web Bluetooth', '9141');
        toets('traag: het zoeken is niet onderbroken', await app.ev(`_lucht.stopped`) === 0, 'STOPPED: ' + await app.ev(`_lucht.stopped`));
      }))
    ]);
  } catch (e) {
    if (e.message === 'GEEN_CHROMIUM') { console.log('  LET OP  overgeslagen: ' + e.uitleg.split('\n')[0]); process.exit(0); }
    throw e;
  }
  console.log(fouten ? '\n' + fouten + ' FOUT' : '\nAlles goed');
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
