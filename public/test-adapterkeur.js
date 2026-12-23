// ══════════════════════════════════════════════════════════════════
// test-adapterkeur.js — herkent de keuring wat een adapter echt kan? (#786)
// ──────────────────────────────────────────────────────────────────
// De echte PLAdapterkeur, plFrames, PLAntwoordtal, PLEigen en PLUds tegen
// PLNepAuto: een CX-5 met een bandenmodule op 720 > 728, telkens achter een
// andere soort kloon. Wat hier telt:
//   • elke soort krijgt het juiste profiel, een goede adapter "volledig"
//   • na de keuring staat de adapter terug in zijn beginstand
//   • een eigen PID geeft de juiste waarde of niets, nooit die van de motor
//   • een bekende adapter kost bij de volgende verbinding nul vragen
//
// Draaien vanuit public/:  node test-adapterkeur.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), vm = require('vm');
let fouten = 0;
function toets(naam, waar, uitleg) {
  if (waar) console.log('  ok  ' + naam);
  else { console.log('  FOUT ' + naam + (uitleg !== undefined ? ' — ' + (typeof uitleg === 'string' ? uitleg : JSON.stringify(uitleg)) : '')); fouten++; }
}
const lees = (f) => fs.readFileSync(__dirname + '/' + f, 'utf8');
function knip(bron, van, tot) {
  const a = bron.indexOf(van), b = bron.indexOf(tot, a);
  if (a < 0 || b < 0) { console.log('  FOUT anker niet gevonden: ' + (a < 0 ? van : tot)); process.exit(1); }
  return bron.slice(a, b);
}
const TAL = knip(lees('pidlane-plload.js'), 'const ANTWOORDTAL_LEER', '// ── P8: batch-uitval met herstel');
const nep = {}; vm.runInNewContext(lees('nepauto.js') + '\n' + lees('nepauto-profielen.js').replace('const PL_NEPAUTO_PROFIELEN', 'this.P'), nep);
const CX5 = nep.P.find((p) => p.id === 'cx5');
const BAND = { adres: '728', tx: '720', naam: 'Banden', pids: '', did: { '222A05': 'AA' } };

function maak(kloon, opslag, extra) {
  const auto = nep.PLNepAuto.maak(Object.assign({}, CX5, { ecus: CX5.ecus.concat([BAND]) }, extra || {}), { kloon });
  ['ATE0', 'ATS0', 'ATH0', 'ATSP6', '0100'].forEach((c) => auto.stuur(c));
  const s = { console: { log() {}, warn() {}, error() {} }, Promise, setTimeout, clearTimeout, setInterval: () => 0, logs: [], usage: [], inits: 0 };
  s.window = s; s.connected = true; s.demoMode = false; s._btGen = 1; s._sppConn = { address: 'AA:BB', name: 'OBDII' };
  const op = opslag || {};
  s.localStorage = { getItem: (k) => (k in op ? op[k] : null), setItem: (k, v) => { op[k] = String(v); } };
  s.document = { getElementById: () => null, addEventListener() {}, createElement: () => ({ style: {} }), body: {} };
  s.addEventListener = () => {};
  s.btDiag = (m) => s.logs.push(m); s.logToSheets = (t, m) => s.usage.push(m);
  s.sendCmd = async (c) => auto.stuur(c).tekst;
  s.withBus = async (n, f) => f();
  s.initELM327 = async () => { s.inits++; ['ATWS', 'ATE0', 'ATS0', 'ATH0', 'ATSP6'].forEach((c) => auto.stuur(c)); };
  let plafond = 3; s.PLBus = { batchPlafond: () => plafond, batchStart: (g, p) => { plafond = p; } };
  vm.createContext(s);
  vm.runInContext(TAL, s, { filename: 'plload (knip)' });
  ['pidlane-data.js', 'pidlane-uitgebreid.js', 'pidlane-uds.js', 'pidlane-adapterkeur.js'].forEach((f) => {
    vm.runInContext(lees(f), s, { filename: f });
    s.PLBus = { batchPlafond: () => plafond, batchStart: (g, p) => { plafond = p; } };   // pidlane-data.js zet de echte
    s.withBus = async (n, fn) => fn();
  });
  s.auto = auto; s.op = op; s.plafond = () => plafond;
  return s;
}
const SOORTEN = [
  ['een goede adapter (MX+)', {}, { niveau: 'volledig', adres: true, filter: 'cra', wis: 'ATCRA', drie: true, lang: true, uit: '' }, true],
  ['de OBDII-kloon van 22-12: geen cijfer achter 3 PIDs', { cijferMax: 2 }, { niveau: 'volledig', adres: true, filter: 'cra', wis: 'ATCRA', drie: true, lang: true, uit: '3' }, true],
  ['ATSH zegt OK en doet niets', { geenSH: true }, { niveau: 'omweg', adres: false, filter: 'cra', wis: 'ATCRA', drie: null, lang: true, uit: '' }, true],
  ['ATCRA onbekend, ATCF/ATCM wel', { geenCRA: true }, { niveau: 'volledig', adres: true, filter: 'cf', wis: 'ATCRA+ATAR', drie: true, lang: true, uit: '' }, true],
  ['geen enkel filter', { geenCRA: true, geenCF: true }, { niveau: 'volledig', adres: true, filter: '', wis: 'ATCRA', drie: true, lang: true, uit: '' }, true],
  ['ATCRA zegt OK en filtert niet, ATCF wel', { nepCRA: true }, { niveau: 'volledig', adres: true, filter: 'cf', wis: 'ATCRA+ATAR', drie: true, lang: true, uit: '' }, true],
  ['een filter dat niet met ATCRA of ATAR weggaat', { craVast: true }, { niveau: 'volledig', adres: true, filter: 'cra', wis: 'ATCF700+ATCM700', drie: true, lang: true, uit: '' }, true],
  ['ATSH720 doet niets, ATSH000720 wel', { alleenSH6: true }, { niveau: 'volledig', adres: true, filter: 'cra', wis: 'ATCRA', drie: true, lang: true, uit: '' }, true],
  ['stuurt hoogstens twee bytes', { tweeByte: true }, { niveau: 'basis', adres: true, filter: 'cra', wis: 'ATCRA', drie: false, lang: true, uit: '' }, false],
  ['alleen het eerste frame', { eenFrame: true }, { niveau: 'beperkt', adres: true, filter: 'cra', wis: 'ATCRA', drie: true, lang: false, uit: '' }, true]
];

(async () => {
  console.log('\n1. Elke soort adapter krijgt het juiste profiel');
  for (const [naam, kloon, wil, band] of SOORTEN) {
    // Een motor die mode 22 kent, zoals op de CX-5 gemeten: 22111F gaf 7F2231.
    const s = maak(kloon, null, { ecus: [Object.assign({ did: { '221310': '1234' } }, CX5.ecus[0]), CX5.ecus[1], BAND] });
    const K = await s.PLAdapterkeur.bijVerbinden(11);
    const kreeg = K && { niveau: s.PLAdapterkeur.niveau(K), adres: K.adres, filter: K.filter, wis: K.wis.join('+'), drie: K.drie, lang: K.lang, uit: K.cijferUit.join() };
    toets(naam, JSON.stringify(kreeg) === JSON.stringify(wil), { kreeg, wil });
    const na = s.auto.stuur('0100').tekst;
    toets('   staat terug: beide ECU\'s antwoorden, zonder kop', K && K.hersteld && (na.match(/4100/g) || []).length === 2 && !/7E8/.test(na) && s.inits === 0, na);

    // Wat levert de bandenvraag op? De motor kent 222A05 niet en zegt 7F2231.
    const r = String(await s.PLEigen.zet([{ code: '222A05', naam: 'Bandenspanning voor-links', formule: 'A', eenheid: 'kPa', ecu: '720' }], 'CX-5') && await s.PLEigen.vraag('222A05'));
    toets('   band ' + (band ? 'komt van de bandenmodule' : 'geeft geen waarde, geen verkeerde'), band ? /622A05AA/.test(r) : !/62/.test(r), r);
    toets('   en daarna antwoordt de motor weer', /410C/.test(s.auto.stuur('010C').tekst));
  }

  console.log('\n1b. Een auto met alleen een motor: het lege adres is dan het enige bewijs');
  {
    // Op 7E0 antwoordt alleen de motor, precies zoals het hoort; pas op een adres
    // waar niemand woont valt de kloon door de mand. En deze motor kent 222A05 zelf.
    const motor = Object.assign({ did: { '222A05': '11' } }, CX5.ecus[0]);
    const s = maak({ geenSH: true, geenCRA: true, geenCF: true }, null, { ecus: [motor] });
    const K = await s.PLAdapterkeur.bijVerbinden(11);
    toets('ATSH zonder werking wordt herkend', K && K.adres === false && s.PLAdapterkeur.niveau(K) === 'basis', K);
    await s.PLEigen.zet([{ code: '222A05', naam: 'Proef', formule: 'A', eenheid: '%', ecu: '720', tempo: 'normaal' }], 'CX-5');
    const n = s.auto.log.length, r = String(await s.PLEigen.vraag('222A05'));
    toets('het getal van de motor gaat niet door voor bandenspanning', r === 'NO DATA' && s.auto.log.length > n, r);
    toets('   één keer mis: nog niet opgegeven', s.PLEigen.opVerzoek('222A05') === false);
    await s.PLEigen.vraag('222A05');
    const n2 = s.auto.log.length;
    toets('   na twee keer: niet meer gevraagd en uit de pollus', await s.PLEigen.vraag('222A05') === 'NO DATA' && s.auto.log.length === n2 && s.PLEigen.opVerzoek('222A05') === true);
    s._btGen++;
    toets('   en een nieuwe verbinding begint weer schoon', s.PLEigen.opVerzoek('222A05') === false);
    const g = maak({}, null, { ecus: [motor] }), G = await g.PLAdapterkeur.bijVerbinden(11);
    toets('een goede adapter op dezelfde auto blijft goed', G && G.adres === true, G);
  }

  console.log('\n1c. De OBDII-kloon van 22-12 zoals gemeten: ATSH en ATCRA zeggen OK en doen niets');
  {
    const kloon = { geenSH: true, nepCRA: true, geenCF: true, cijferMax: 2, allesDoor: true };
    const ecus = [Object.assign({ did: { '221310': '1234' } }, CX5.ecus[0]), { adres: '72E', tx: '726', naam: 'BCM', pids: '', did: { '22402B': '5A' } }];
    const s = maak(kloon, null, { ecus });
    const K = await s.PLAdapterkeur.bijVerbinden(11);
    toets('zelfde uitslag als in de auto', K && K.adres === false && K.filter === '' && K.cijferUit.join() === '3', K);
    await s.PLEigen.zet([['221310', '7E0'], ['22402B', '726'], ['222A05', '720']].map(([code, ecu]) => ({ code, ecu, naam: 'Proef ' + code, formule: 'A', eenheid: '%', tempo: 'normaal' })), 'CX-5');
    const v = {}; for (const c of ['221310', '22402B', '222A05', '221310', '22402B', '222A05']) v[c] = String(await s.PLEigen.vraag(c)).trim();
    toets('motorwaarde en 22402B komen gewoon binnen', /^6213101234/.test(v['221310']) && /^62402B5A/.test(v['22402B']), v);
    toets('de band blijft leeg en gaat uit de pollus', v['222A05'] === 'NO DATA' && s.PLEigen.opVerzoek('222A05') && !s.PLEigen.opVerzoek('221310'), v);
    const n = s.auto.log.length; await s.PLEigen.vraag('22402B');
    toets('een bewezen code kost daarna één commando', s.auto.log.length === n + 1, s.auto.log.slice(n));
    const na = s.auto.stuur('010C').tekst;
    toets('de adapter staat daarna zonder kop', /410C/.test(na) && !/7E8/.test(na), na);
    toets('het logboek zegt wie er antwoordde', s.logs.some((l) => /7E7→7E8|7E0→7E8,/.test(l)), s.logs);

    const b = maak(kloon, null, { ecus: ecus.concat([BAND]) });
    await b.PLAdapterkeur.bijVerbinden(11);
    await b.PLEigen.zet([{ code: '222A05', ecu: '720', naam: 'Bandenspanning voor-links', formule: 'A', eenheid: 'kPa' }], 'CX-5');
    toets('luistert de bandenmodule wel naar de rondvraag, dan is er druk', /622A05AA/.test(String(await b.PLEigen.vraag('222A05'))));
    b.PLAdapterkeur.bandenUitslag(1);
    toets('   en dan zegt het venster niet meer dat het niet kan', b.PLAdapterkeur.kan('banden') === true && b.PLAdapterkeur.bandenTekst() === '');
    const oud = {}; oud.pl_adapterkeur = JSON.stringify({ 'AA:BB': { v: 1, adres: false, wis: ['ATCRA'], cijferUit: [], banden: { goed: 0, mis: 5 } } });
    const o = maak({}, oud), O = await o.PLAdapterkeur.bijVerbinden(11);
    toets('een keuring van versie 1 telt niet meer, ook de bandentelling niet', O && O.v === 2 && O.adres === true && !O.banden, O);
  }

  console.log('\n1d. Dezelfde kloon met keuring 2 (logboek 23-12): ATCF werkt, en daarmee de banden en het ABS');
  {
    const kloon = { geenSH: true, nepCRA: true, craVast: true, cijferMax: 2, anderEerst: ['22402B'] };
    const abs = { adres: '768', tx: '760', naam: 'ABS', pids: '', did: { '222B0D': '0102' }, opname: { '1902FF': '5902FF40351109' } };
    const bcm = { adres: '72E', tx: '726', naam: 'BCM', pids: '', did: { '22402B': '5A' } };
    const motor = Object.assign({ opname: { '1902FF': '5902FF12600008' } }, CX5.ecus[0]);
    const s = maak(kloon, null, { ecus: [motor, bcm, abs, BAND] });
    const K = await s.PLAdapterkeur.bijVerbinden(11);
    toets('zelfde uitslag als in de auto', K && K.adres === false && K.filter === 'cf' && K.wis.join('+') === 'ATCF700+ATCM700' && s.PLAdapterkeur.niveau(K) === 'omweg', K);
    toets('vóór het eerste antwoord: apparaten en banden "nog niet gezien", geen "nee"', s.PLAdapterkeur.kan('apparaten') === null && s.PLAdapterkeur.kan('banden') === null && s.PLAdapterkeur.bandenTekst() === '');
    await s.PLEigen.zet([['22402B', '726'], ['222A05', '720'], ['222B0D', '760']].map(([code, ecu]) => ({ code, ecu, naam: 'Proef ' + code, formule: 'A', eenheid: '%', tempo: 'normaal' })), 'CX-5');
    toets('de band geeft druk', /^622A05AA/.test(String(await s.PLEigen.vraag('222A05'))));
    toets('   en dan kan hij apparaten lezen', s.PLAdapterkeur.kan('apparaten') === true);
    const r = []; for (let i = 0; i < 3; i++) r.push(String(await s.PLEigen.vraag('22402B')).trim());
    toets('22402B blijft waarden geven, ook als een ander eerst weigert', r.every((x) => /^62402B5A/.test(x)), r);
    let n = s.auto.log.length; await s.PLEigen.vraag('22402B');
    toets('   daarna meteen met filter, zonder eerst mis te vragen', !s.auto.log.slice(n).includes('22402B1'), s.auto.log.slice(n));
    n = s.auto.log.length; await s.PLEigen.vraag('222A05');
    toets('   een code zonder dat probleem houdt één commando', s.auto.log.length === n + 1);
    const u = await s.PLUds.scan(), van = (h) => u.modules.find((m) => m.hdr === h);
    toets('Alle stuurapparaten: ABS geeft zijn eigen code, de motor de zijne', van('760').codes.map((c) => c.code).join() === 'C0035' && van('7E0').codes.map((c) => c.code).join() === 'P1260' && !u.verdacht, u);
    toets('   de rest is stil, en het rapport zegt dat dat geen "geen codes" is', van('737').staat === 'stil' && /betekent hier dus niet "geen codes"/.test(s.PLUds.rapport(u)));
    const na = s.auto.stuur('010C').tekst;
    toets('   en de motor antwoordt daarna gewoon', /410C/.test(na) && !/7E8/.test(na), na);
  }

  console.log('\n2. Bekende adapter: nul vragen, zelfde werkwijze');
  {
    const op = {}, a = maak({ cijferMax: 2 }, op);
    await a.PLAdapterkeur.bijVerbinden(11);
    const b = maak({ cijferMax: 2 }, op), n = b.auto.log.length;
    const K = await b.PLAdapterkeur.bijVerbinden(11);
    toets('geen enkel commando', b.auto.log.length === n && !!K, b.auto.log.slice(n));
    toets('het cijfer achter 3 PIDs staat meteen uit, en de groep is 2', b.PLAntwoordtal.stand().lengteUit.join() === '3' && b.plafond() === 2, [b.PLAntwoordtal.stand().lengteUit, b.plafond()]);
    toets('één melding naar de server, bij de keuring en niet bij het herkennen', a.usage.length === 1 && b.usage.length === 0, [a.usage, b.usage]);
    toets('in log en melding geen VIN en geen adres van de adapter', !/JMZ|AA:BB/.test(a.usage.concat(a.logs).join()), a.usage);
    b._sppConn = { address: 'CC:DD' };
    await b.PLAdapterkeur.bijVerbinden(11);
    toets('een andere adapter wordt wel gekeurd', b.auto.log.length > n + 10);
    b._btGen = 2;
    toets('na een nieuwe verbinding geldt de oude keuring niet meer', b.PLAdapterkeur.huidig() === null && b.PLAdapterkeur.kan('apparaten') === null);
  }

  console.log('\n3. Twijfel zet niets uit');
  {
    const s = maak({}), echt = s.sendCmd;
    s.sendCmd = async (c) => /^0/.test(c) ? 'NO DATA' : echt(c);
    toets('de auto antwoordt niet: geen profiel, niets bewaard', await s.PLAdapterkeur.bijVerbinden(11) === null && !s.op.pl_adapterkeur, s.op);
    toets('zonder profiel werkt alles als vroeger', s.PLAdapterkeur.filterCmds('728').join() === 'ATCRA728' && s.PLAdapterkeur.wisCmds().join() === 'ATCRA' && s.PLAdapterkeur.kan('banden') === null);
    const h = maak({}); let n = 0; const echt2 = h.sendCmd;
    h.sendCmd = async (c) => (c === '0100' && ++n === 2) ? 'NO DATA' : echt2(c);
    const K = await h.PLAdapterkeur.bijVerbinden(11);
    toets('één hapering bij het adres is geen "kan niet"', K && K.adres === true, K);
    const k = maak({}), voor = k.auto.log.length;
    toets('een oude auto (geen 11-bit CAN) wordt niet gekeurd', await k.PLAdapterkeur.bijVerbinden(29) === null && k.auto.log.length === voor);
    const v = maak({}); const echt3 = v.sendCmd; let dood = false;
    v.sendCmd = async (c) => { if (c === '220000') dood = true; if (dood) throw new Error('weg'); return echt3(c); };
    toets('valt de verbinding midden in de keuring weg: geen profiel, geen fout naar buiten', await v.PLAdapterkeur.bijVerbinden(11) === null && v.PLAdapterkeur.huidig() === null);
    toets('na twee mislukte keuringen wacht de app er niet meer op; de knop kan het nog', await (async () => {
      await v.PLAdapterkeur.bijVerbinden(11);
      let n = 0; v.sendCmd = async (c) => { n++; return echt3(c); };
      const stil = await v.PLAdapterkeur.bijVerbinden(11) === null && n === 0;
      return stil && !!(await v.PLAdapterkeur.opnieuwMet(11));
    })());
    const z = maak({}); const echt4 = z.sendCmd; let q = 0, vlag = null;
    z.sendCmd = async (c) => { vlag = z._plScanActief; return ++q > 12 ? '' : echt4(c); };
    toets('een adapter die gaat zwijgen: afgebroken, geen "filter werkt"', await z.PLAdapterkeur.bijVerbinden(11) === null, z.op);
    toets('de stille vragen tellen niet als slechte verbinding, en daarna weer wel', vlag === 'adapterkeur' && !z._plScanActief, vlag);
  }

  console.log('\n4. Niet terug te krijgen: opnieuw instellen, en het filter niet meer gebruiken');
  {
    const s = maak({ craVast: true, geenCF: true });
    const K = await s.PLAdapterkeur.bijVerbinden(11);
    toets('de app stelt de adapter opnieuw in', s.inits === 1 && K && K.hersteld === false, [s.inits, K]);
    toets('daarna antwoordt de motor', /410C/.test(s.auto.stuur('010C').tekst));
    toets('en er gaat nooit meer een filter op', s.PLAdapterkeur.filterCmds('728').length === 0);
  }

  console.log('\n5. Alle stuurapparaten en de banden');
  {
    const s = maak({ geenSH: true, geenCRA: true, geenCF: true });
    await s.PLAdapterkeur.bijVerbinden(11);
    const n = s.auto.log.length, r = await s.PLUds.scan();
    toets('kan hij geen adres aanspreken, dan vraagt de app niets en zegt waarom', r.kanNiet && s.auto.log.length === n && /niet los aanspreken/.test(s.PLUds.rapport(r)), r);
    toets('het bandenvenster zegt het ook', /kan de bandenmodule niet aanspreken/.test(s.PLAdapterkeur.bandenTekst()), s.PLAdapterkeur.bandenTekst());
    const g = maak({ geenCRA: true });
    await g.PLAdapterkeur.bijVerbinden(11);
    const m = g.auto.log.length; await g.PLUds.scan();
    const l = g.auto.log.slice(m);
    toets('kent hij ATCRA niet, dan filtert de uitlezing met ATCF/ATCM', l.includes('ATCM7FF') && !l.some((c) => /^ATCRA./.test(c)), l.slice(0, 8));

    const b = maak({}); const Q = b.PLAdapterkeur;
    await Q.bijVerbinden(11);
    toets('banden: nog niet gezien is geen ja en geen nee', Q.kan('banden') === null && Q.bandenTekst() === '');
    Q.bandenUitslag(0); Q.bandenUitslag(0);
    toets('twee keer niets: nog geen oordeel (sensoren slapen)', Q.kan('banden') === null);
    Q.bandenUitslag(0);
    toets('drie keer niets: nee, met de tip om eerst te rijden', Q.kan('banden') === false && /Rijd eerst/.test(Q.bandenTekst()));
    Q.bandenUitslag(7);
    toets('één keer druk: ja, en dat blijft', Q.kan('banden') === true && (Q.bandenUitslag(0), Q.kan('banden') === true));
  }
  console.log('\n' + (fouten ? fouten + ' FOUT(en)' : 'alles goed'));
  process.exit(fouten ? 1 : 0);
})().catch((e) => { console.log('  FOUT ' + (e && e.stack || e)); process.exit(1); });
