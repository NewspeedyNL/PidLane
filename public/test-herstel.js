// ══════════════════════════════════════════════════════════════
// test-herstel.js — een adapter die stilvalt met lopende motor (31-12-2026)
// Laadt maakHerstel uit pidlane-contact.js en _canHerhaal uit pidlane-bt.js.
// De hele keten draait bproef-ble.js. Vanuit public/: node test-herstel.js
// ══════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const lees = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
let fouten = 0;
function toets(naam, waar, uitleg) {
  console.log((waar ? '  ok  ' : '  FOUT ') + naam + (waar || uitleg === undefined ? '' : ' — ' + JSON.stringify(uitleg))); if (!waar) fouten++;
}
const c = { window: {}, console, setTimeout };
vm.createContext(c);
vm.runInContext(lees('pidlane-contact.js'), c, { filename: 'pidlane-contact.js' });
const K = c.window.PLContact._kern;

// geneest: na welke stap (nummer) de auto weer antwoordt.
function omg(o) {
  const e = Object.assign({ t: 0, log: [], isStil: true, volt: 14.1, geneest: 99, mag: true, kan: true, rondes: 9 }, o);
  let n = 0;
  e.h = K.maakHerstel({
    nu: () => e.t, stil: () => e.isStil, mag: () => e.mag, kanOpnieuw: () => e.kan,
    volt: async () => (Array.isArray(e.volt) ? e.volt.shift() : e.volt),
    uit: (v) => e.log.push('uit:' + v), begin: () => e.log.push('begin'), mislukt: () => e.log.push('mislukt'),
    wacht: async (ms) => { e.t += ms; if (--e.rondes <= 0) e.mag = false; },
    stap: async (s) => { e.t += 4000; e.log.push(s); if (++n >= e.geneest) e.isStil = false; }
  });
  return e;
}
(async () => {
  let e = omg({ volt: 12.6 }), r = await e.h.start();
  toets('motor uit (12,6 V): niets doen', r === 'uit' && e.log.join() === 'uit:12.6', e.log);
  toets('en dat telt niet als storing', e.h.tel().pogingen === 0);
  e = omg({ geneest: 1 }); r = await e.h.start();
  toets('alleen vragen helpt: geen reset', r === 'terug' && e.log.join() === 'begin,vraag', e.log);
  e = omg({ geneest: 2 }); r = await e.h.start();
  toets('daarna het protocol opnieuw', r === 'terug' && e.log.join() === 'begin,vraag,bus', e.log);
  e = omg({ geneest: 4 }); r = await e.h.start();
  toets('pas als laatste helemaal opnieuw verbinden', r === 'terug' && e.log.join() === 'begin,vraag,bus,bus,opnieuw', e.log);
  toets('één keer stil, één keer hersteld', e.h.tel().pogingen === 1 && e.h.tel().gelukt === 1, e.h.tel());
  e = omg({ kan: false, rondes: 1 }); r = await e.h.start();
  toets('browser: nooit zelf opnieuw verbinden', r === 'gestopt' && !e.log.includes('opnieuw') && e.log.includes('mislukt'), e.log);
  e = omg({ rondes: 3 }); await e.h.start();
  toets('opnieuw verbinden hoogstens eens per twee minuten', e.log.filter((x) => x === 'opnieuw').length === 2, e.log);
  toets('de melding "stil" komt één keer, niet elke ronde', e.log.filter((x) => x === 'begin').length === 1, e.log);
  e = omg({ volt: [14.1, 12.5] }); r = await e.h.start();
  toets('gaat de motor intussen uit, dan is het alsnog contact uit', r === 'uit' && e.log[e.log.length - 1] === 'uit:12.5', e.log);
  e = omg({ volt: null }); r = await e.h.start();
  toets('spanning onleesbaar: één voorzichtige poging', r === 'onbekend' && e.log.join() === 'uit:null,vraag,bus', e.log);
  e = omg({ mag: false }); r = await e.h.start();
  toets('verbroken of een scan bezig: van de bus af', r === 'gestopt' && !e.log.length, e.log);
  e = omg({ geneest: 2 }); const twee = await Promise.all([e.h.start(), e.h.start()]);
  toets('nooit twee herstellen tegelijk', twee[1] === null && e.log.filter((x) => x === 'bus').length === 1, twee);

  const BT = lees('pidlane-bt.js'), a = BT.indexOf('let _canMis=0;'), b = BT.indexOf('function _boekVraag(', a);
  if (a < 0 || b < 0) { console.log('FOUT: anker weg in pidlane-bt.js'); process.exit(1); }
  const mis = [], R = { mislukt: (t) => mis.push(t) };
  const s = { window: { PLRustig: R }, PLRustig: R, BASIS_FOUTRUST_MS: 250, RegExp, Date, antw: [], gevraagd: [], her: 0, basis: false, delay: async () => {}, _boekVraag() {},
    PLBasis: { actief: () => s.basis, hersteld: () => { s.her++; } }, sendBT: async (cmd) => { s.gevraagd.push(cmd); return s.antw.shift(); } };
  vm.createContext(s); vm.runInContext(BT.slice(a, b), s);
  const vraag = async (cmd, r1, ...rest) => { s.antw = rest; s.gevraagd.length = 0; return s._canHerhaal(cmd, 1000, r1); };
  toets('losse CAN ERROR: dezelfde vraag nog eens', await vraag('010C1', 'CAN ERROR', '410C0C80') === '410C0C80' && s.gevraagd.join() === '010C1' && s.her === 1);
  toets('ook halverwege een antwoord', await vraag('0104110C', '008 0:41042F111F0C CAN ERROR', '0:41042F111F0C') === '0:41042F111F0C');
  toets('NO DATA wordt niet herhaald', await vraag('010C1', 'NO DATA') === 'NO DATA' && !s.gevraagd.length);
  toets('wissen en fabrikantcodes nooit', await vraag('04', 'CAN ERROR') === 'CAN ERROR' && await vraag('222A05', 'CAN ERROR') === 'CAN ERROR' && !s.gevraagd.length);
  toets('geweigerd bij het herhalen: het eerste antwoord telt', await vraag('010C1', 'CAN ERROR', '') === 'CAN ERROR');
  s.basis = true;
  toets('rustige stand: eerst ATPC, dan dezelfde vraag', await vraag('010C', 'CAN ERROR', 'OK', '410C0C80') === '410C0C80' && s.gevraagd.join() === 'ATPC,010C' && !mis.length);
  toets('rustige stand: ook foutcodes lezen', await vraag('03', 'CAN ERROR', 'OK', '4300') === '4300');
  toets('rustige stand: wissen nooit', await vraag('04', 'CAN ERROR') === 'CAN ERROR' && !s.gevraagd.length);
  await vraag('010C', 'CAN ERROR', 'OK', 'NO DATA');
  toets('rustige stand: hielp het niet, dan weet PLRustig dat', mis.length === 1); s.basis = false; await vraag('010C', '410C0C80');
  for (let i = 0; i < 3; i++) await vraag('010C1', 'CAN ERROR', 'CAN ERROR');
  await vraag('010C1', 'CAN ERROR', '410C0C80');
  toets('drie keer vergeefs: ophouden', !s.gevraagd.length);
  await vraag('010C1', '410C0C80'); await vraag('010C1', 'CAN ERROR', '410C0C80');
  toets('na een schoon antwoord mag het weer', s.gevraagd.length === 1);
  console.log(fouten ? '\n' + fouten + ' FOUT' : '\nalles goed'); process.exit(fouten ? 1 : 0);
})();
