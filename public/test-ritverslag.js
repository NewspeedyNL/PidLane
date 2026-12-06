// ══════════════════════════════════════════════════════════════════
// test-ritverslag.js — legt de app een rit vast zoals de ritvragen hem lezen? (06-12-2026)
// ──────────────────────────────────────────────────────────────────
// Laadt de ECHTE pidlane-ritverslag.js in een zandbak met een nagemaakte
// klok, pidHist, log en plFetch. Wat hier rood hoort te worden: een klant of
// de demo die een verslag stuurt, een waarde die twee keer telt, een waarde
// van vóór de rit, het VIN in het verslag, het pollverkeer van de BT-log, een
// rit die na een korte hik al eindigt, en een app-maat die nergens bestaat.
// Draaien vanuit public/:  node test-ritverslag.js
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');

let ok = 0, fout = 0;
function toets(naam, waar, uitleg) {
  if (waar) { ok++; console.log('  ok    ' + naam); }
  else { fout++; console.log('  FOUT  ' + naam + (uitleg ? '\n        ' + uitleg : '')); }
}
const BRON = fs.readFileSync(path.join(__dirname, 'pidlane-ritverslag.js'), 'utf8');

function laad(o) {
  o = o || {};
  const s = {
    console: { log() {}, warn() {}, info() {}, error() {} }, Blob, Response, CompressionStream, Uint8Array, Promise, JSON, Date, Math, Object, Array, String, Number, isFinite,
    _admin: o.admin !== false, connected: false, demoMode: !!o.demo, pidHist: {}, localLog: [], _btLog: [], vehicleInfo: { merk: 'MAZDA', model: 'CX-5', vin: 'JMZKFGWLA00123456' },
    APP_VERSION: '9.9', _verzonden: [], _bevestig: [], _tikker: null,
    isAdmin() { return s._admin; },
    _plVinVoorLog: async (vin) => vin ? 'pseudo-' + vin.length : '',
    _plLogAdapter: () => 'OBDLink MX+',
    log() {}, plBevestig: async (v, j, n, t) => { s._bevestig.push({ v, t }); return true; },
    plFetch: async (pad, opt) => {
      if (/^\/rit\/vragen/.test(pad)) return { ok: true, status: 200, json: async () => ({ ok: true, verzoeken: o.verzoeken || [] }) };
      s._verzonden.push({ pad, opt });
      return { ok: true, status: 200, json: async () => ({ ok: true, antwoorden: 3 }) };
    },
    PLRust: { elke(ms, fn) { s._tikker = fn; return 1; } },
    document: { addEventListener() {}, visibilityState: 'visible' },
    _luister: {}
  };
  s.window = s;
  s.addEventListener = (n, f) => { s._luister[n] = f; };
  vm.createContext(s);
  vm.runInContext(BRON, s, { filename: 'pidlane-ritverslag.js' });
  return s;
}
const wacht = () => new Promise((r) => setTimeout(r, 20));
async function verzonden(s, i) {
  const x = s._verzonden[i === undefined ? s._verzonden.length - 1 : i];
  const b = Buffer.from(x.opt.body);
  return { kop: x.opt.headers, v: JSON.parse(x.opt.headers['X-Rit-Gzip'] === '1' ? zlib.gunzipSync(b).toString() : b.toString()) };
}

(async () => {
  console.log('\n── de kern: bemonsteren ──');
  {
    const s = laad(), K = s.PLRitverslag._kern;
    const r = K.nieuw(1000000, 'ab12');
    toets('het rit-id heeft de vorm die de worker aanneemt', /^rit-\d{8}-\d{6}-[0-9a-f]{1,8}$/.test(r.id), r.id);
    const h = { '010D': [{ t: 999000, v: 10 }] };
    toets('een waarde van vóór de rit telt niet', K.bemonster(r, h) === 0 && !r.reeks['010D']);
    h['010D'].push({ t: 1001000, v: 20 });
    toets('een verse waarde telt', K.bemonster(r, h) === 1 && r.reeks['010D'].v[0] === 20 && r.reeks['010D'].t[0] === 1);
    toets('dezelfde waarde een tik later telt niet nog eens', K.bemonster(r, h) === 0 && r.reeks['010D'].v.length === 1);
    h['010C'] = [{ t: 1002000, v: 'x' }];
    toets('een niet-getal wordt overgeslagen', K.bemonster(r, h) === 0 && !r.reeks['010C']);
    const cap = s.PLRitverslag.CFG.maxPunten;
    r.punten = cap; h['010D'].push({ t: 1003000, v: 30 });
    toets('boven maxPunten: geen monster meer, en afgekapt staat aan', K.bemonster(r, h) === 0 && r.afgekapt === true);
  }

  console.log('\n── de kern: het verslag ──');
  {
    const s = laad(), K = s.PLRitverslag._kern;
    const r = K.nieuw(1000000, 'ab12');
    K.voegToe(r, 'toestand', { naam: 'stil' }, 1005000);
    const v = K.bouw(r, 1060000, {
      meta: { merk: 'MAZDA', vin: 'pseudo' }, maten: { 'toestand-gat-s': 2 },
      log: [{ t: 990000, type: 'info', msg: 'van vóór de rit' }, { t: 1010000, type: 'ok', msg: '🗺 Volledige kaart klaar — 61 sensoren' }],
      btLog: [{ t: 1011000, type: 'info', msg: 'TX: 010C' }, { t: 1012000, type: 'info', msg: 'RX: STOPPED' }, { t: 1013000, type: 'info', msg: 'Opstart: de motor liep al een tijd niet' }]
    });
    toets('de log begint bij de rit', v.log.length === 1 && v.log[0].t === 10, JSON.stringify(v.log));
    toets('van de BT-log alleen het opvallende: STOPPED en Opstart wel, pollverkeer niet', v.btlog.length === 2 && v.btlog.every((x) => !/TX: 010C/.test(x.msg)), JSON.stringify(v.btlog));
    toets('gebeurtenissen dragen hun tijd in seconden vanaf de start', v.gebeurtenissen[0].t === 5 && v.gebeurtenissen[0].naam === 'stil');
    toets('duur en tijden kloppen', v.duurS === 60 && v.start === new Date(1000000).toISOString());
  }

  console.log('\n── de app-kant: wie, wanneer ──');
  {
    const k = laad({ admin: false });
    k.connected = true; k.pidHist['010D'] = [{ t: Date.now(), v: 50 }];
    k._tikker();
    toets('een klant krijgt geen rit', k.PLRitverslag.stand().rit === null);
    const d = laad({ demo: true });
    d.connected = true; d._tikker();
    toets('de demo krijgt geen rit', d.PLRitverslag.stand().rit === null);

    const s = laad();
    toets('niet verbonden: geen rit', (s._tikker(), s.PLRitverslag.stand().rit === null));
    s.connected = true;
    const t0 = Date.now();
    s._tikker(t0);
    const id = s.PLRitverslag.stand().rit;
    toets('verbonden als beheerder: een rit', /^rit-/.test(id || ''), id);
    s.pidHist['010D'] = [{ t: t0 + 500, v: 42 }];
    s.PLRitverslag.tik(t0 + 1000);
    s._luister['pl-toestand']({ detail: { soort: 'contact-uit', van: 'stil', t: t0 + 1200, naS: 30 } });
    s.PLRitverslag.gebeurtenis('tank', { wat: 'gesteld', voor: 40, na: 58, sprong: 18 });
    s.connected = false;
    s.PLRitverslag.tik(t0 + 2000);
    s.PLRitverslag.tik(t0 + 2000 + 60e3);
    toets('een minuut verbroken: de rit loopt nog (een hik is geen einde)', s.PLRitverslag.stand().rit === id);
    s.connected = true; s.PLRitverslag.tik(t0 + 70e3);
    s.connected = false; s.PLRitverslag.tik(t0 + 71e3); s.PLRitverslag.tik(t0 + 71e3 + 90e3);
    await wacht();
    toets('90 s verbroken: de rit is af en verstuurd', s.PLRitverslag.stand().rit === null && s._verzonden.length === 1);
    const x = await verzonden(s);
    toets('naar /rit/verslag met het rit-id in de kop', x.kop['X-Rit-Id'] === id && s._verzonden[0].pad === '/rit/verslag');
    toets('gzip als de WebView het kan', x.kop['X-Rit-Gzip'] === '1');
    toets('het verslag draagt de toestand en de tank als gebeurtenis', x.v.gebeurtenissen.some((g) => g.soort === 'toestand' && g.naam === 'contact-uit') &&
      x.v.gebeurtenissen.some((g) => g.soort === 'tank' && g.sprong === 18) && x.v.gebeurtenissen.some((g) => g.soort === 'einde'), JSON.stringify(x.v.gebeurtenissen));
    toets('de snelheid zit in de reeks', x.v.reeks['010D'] && x.v.reeks['010D'].v[0] === 42, JSON.stringify(x.v.reeks));
    toets('PRIVACY: het VIN staat nergens in het verslag, alleen het pseudoniem', JSON.stringify(x.v).indexOf('JMZKFGWLA00123456') < 0 && x.v.meta.vin === 'pseudo-17', JSON.stringify(x.v.meta));
  }

  console.log('\n── tussentijds en verzoek ──');
  {
    const s = laad({ verzoeken: [{ vraag: '648-kaart', issue: '648', tekst: 'Vraag Volledig in kaart' }] });
    s.connected = true;
    const t0 = Date.now();
    s.PLRitverslag.tik(t0);
    await wacht();
    s.PLRitverslag.tik(t0 + 4 * 60e3);
    toets('na vier minuten nog niets verstuurd', s._verzonden.length === 0);
    s.PLRitverslag.tik(t0 + 5 * 60e3 + 1);
    await wacht();
    toets('na vijf minuten het hele verslag tussendoor', s._verzonden.length === 1);
    s._luister['pl-toestand']({ detail: { soort: 'stil', van: 'rijden', t: Date.now() } });
    s.PLRitverslag.tik(Date.now() + 5000);
    toets('net stil: nog geen verzoek', s._bevestig.length === 0);
    s.PLRitverslag.tik(Date.now() + 21e3);
    await wacht();
    toets('20 s stil: één verzoek, met het issue in de titel', s._bevestig.length === 1 && /#648/.test(s._bevestig[0].t), JSON.stringify(s._bevestig));
    s._luister['pl-toestand']({ detail: { soort: 'stil', van: 'rijden', t: Date.now() } });
    s.PLRitverslag.tik(Date.now() + 25e3);
    await wacht();
    toets('hoogstens één verzoek per rit', s._bevestig.length === 1);
    await s.PLRitverslag.afronden('proef');
    const x = await verzonden(s);
    toets('het antwoord op het verzoek gaat mee als gebeurtenis', x.v.gebeurtenissen.some((g) => g.soort === 'verzoek' && g.vraag === '648-kaart' && g.antwoord === 'gedaan'));
  }

  console.log('\n── de app-maten ──');
  {
    const s = laad();
    const namen = s.PLRitverslag.maatNamen();
    toets('de witte lijst kwam mee uit pidlane-opdracht.js (≥ 80 namen)', namen.length >= 80, namen.length);
    const bronnen = fs.readdirSync(__dirname).filter((f) => /^pidlane-.*\.js$/.test(f) && f !== 'pidlane-ritverslag.js' && f !== 'pidlane-proeven.js')
      .map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n');
    const nergens = namen.filter((n) => bronnen.indexOf("'" + n + "'") < 0);
    toets('elke app-maat wordt ergens in een module opgevraagd', nergens.length === 0, nergens.join(', '));
    s.PLTank = { maat: (n) => n === 'tank-nee' ? 2 : (n === 'tank-ja' ? 'x' : null) };
    toets('een maat geeft een getal', s.PLRitverslag.maat('tank-nee') === 2);
    toets('een niet-getal wordt null, geen string', s.PLRitverslag.maat('tank-ja') === null);
    toets('een onbekende naam is null', s.PLRitverslag.maat('bestaat-niet') === null);
    const alle = s.PLRitverslag.alleMaten();
    toets('alleMaten neemt alleen wat gemeten is', alle['tank-nee'] === 2 && !('tank-ja' in alle), JSON.stringify(alle));
  }

  console.log('\n' + (fout ? fout + ' FOUT, ' : '') + ok + ' toetsen' + (fout ? '' : ', alles goed'));
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.error('FOUT: ' + (e && e.stack || e)); process.exit(1); });
