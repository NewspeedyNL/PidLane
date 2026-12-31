// ══════════════════════════════════════════════════════════════════
// test-ritvragen.js — beoordelen de ritvragen een rit zoals ze beloven? (06-12-2026)
// ──────────────────────────────────────────────────────────────────
// Knipt het blok HET RITVERSLAG EN DE RITVRAGEN uit worker.js (de echte
// RITVRAGEN, ritBeoordeel, ritStand en handleRitVerslag) en voedt het met
// nagebouwde verslagen in de vorm die pidlane-ritverslag.js stuurt. Wat hier
// rood hoort te worden: een opstartgat dat als gat telt, twee keer Nee dat
// als beantwoord leest, een kaart met STOPPED die groen wordt, een vraag die
// "klaar" zegt na één rit of na tegenbewijs, een herhaalde upload die een
// tweede rit maakt, en een schema dat uit de pas loopt met schema.sql.
// Draaien vanuit public/:  node test-ritvragen.js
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

const W = fs.readFileSync(path.join(__dirname, '..', 'worker.js'), 'utf8');
const van = W.indexOf('var RIT_SCHEMA = ['), tot = W.indexOf('// ── EINDE RITVERSLAG ──');
if (van < 0 || tot < 0) { console.error('FOUT: het ritverslagblok is niet gevonden in worker.js'); process.exit(1); }
for (const r of ['"/rit/verslag"', '"/rit/vragen"', '"/rit/ruw"', 'await ritOpruimen(env)'])
  if (W.indexOf(r) < 0) { console.error('FOUT: ' + r + ' is niet meer bedraad in worker.js'); process.exit(1); }

function zandbak(sessie) {
  const s = {
    console: { log() {}, warn() {}, error() {} }, Blob, Response, TextDecoder, TextEncoder,
    CompressionStream, DecompressionStream, Uint8Array, JSON, Date, Math, Number, String, Object, Array, isFinite,
    __name() {}, CORS: {},
    json(o, st) { return { status: st || 200, body: o }; },
    adminOnly() { return false },
    auth: async () => sessie === undefined ? { r: 'admin', u: 'proef' } : sessie
  };
  vm.createContext(s);
  vm.runInContext(W.slice(van, tot), s, { filename: 'worker.js (ritverslag)' });
  return s;
}
const S = zandbak();

// ── een nep-D1 die bijhoudt wat er gebeurt ──
function nepDb() {
  const rij = {}, antw = {};
  const db = {
    rij, antw,
    prepare(sql) {
      return {
        sql, a: [],
        bind(...a) { this.a = a; return this; },
        async run() { return db._doe(this); },
        async first() { return null; },
        async all() { return { results: [] }; }
      };
    },
    async batch(l) { for (const x of l) db._doe(x); },
    _doe(x) {
      if (/^INSERT OR REPLACE INTO ritverslag/.test(x.sql)) rij[x.a[0]] = x.a;
      else if (/^DELETE FROM rit_antwoord/.test(x.sql)) { for (const k of Object.keys(antw)) if (antw[k][1] === x.a[0]) delete antw[k]; }
      else if (/^INSERT INTO rit_antwoord/.test(x.sql)) { if (antw[x.a[0]]) throw new Error('UNIQUE constraint failed'); antw[x.a[0]] = x.a; }
      return {};
    }
  };
  return db;
}
function nepR2() { const o = {}; return { o, async put(k, v) { o[k] = v; }, async get(k) { return o[k] ? { body: o[k] } : null; }, async delete(k) { (Array.isArray(k) ? k : [k]).forEach((x) => delete o[x]); } }; }

// Een verslag zoals de app hem stuurt.
function verslag(over) {
  return Object.assign({ v: 1, id: 'rit-20261206-101500-ab12', start: '2026-12-06T10:15:00.000Z', eind: '2026-12-06T10:55:00.000Z', duurS: 2400,
    meta: { merk: 'MAZDA', model: 'CX-5', versie: '9.9', vin: 'abcd' }, maten: {}, gebeurtenissen: [], log: [], btlog: [], reeks: {}, punten: 0 }, over || {});
}
const vraag = (id) => S.RITVRAGEN.filter((q) => q.id === id)[0];
const oordeel = (id, v) => vraag(id).beoordeel(v);

console.log('\n── #650: gaten in de snelheid ──');
{
  toets('te kort gereden: niet gezien, met wat er ontbrak', /300 s gereden, nodig 600/.test(oordeel('650-gaten', verslag({ maten: { 'toestand-rijden-s': 300, 'toestand-gat-s': 1 } })).reden));
  const a = oordeel('650-gaten', verslag({ maten: { 'toestand-rijden-s': 900, 'toestand-gat-s': 3 } }));
  toets('gat 3 s na 15 min: beantwoord', a.uitkomst === 'beantwoord', JSON.stringify(a));
  const b = oordeel('650-gaten', verslag({ maten: { 'toestand-rijden-s': 900, 'toestand-gat-s': 5 } }));
  toets('gat 5 s: tegenbewijs (de grens is < 5)', b.uitkomst === 'tegenbewijs', JSON.stringify(b));
  // De reeks: een gat tijdens contact uit telt niet, een gat onderweg wel.
  const t = [], v = [];
  for (let i = 0; i <= 100; i++) { if (i > 40 && i < 70) continue; t.push(i); v.push(50); }
  const g1 = S.ritSnelheidGat(verslag({ reeks: { '010D': { t, v } }, gebeurtenissen: [{ t: 41, soort: 'toestand', naam: 'contact-uit' }, { t: 69, soort: 'toestand', naam: 'contact-aan' }] }));
  toets('een gat tijdens contact uit telt niet in de reeks', g1.s === 1, JSON.stringify(g1));
  const g2 = S.ritSnelheidGat(verslag({ reeks: { '010D': { t, v } } }));
  toets('tegenproef: zonder contact uit is het hetzelfde gat 30 s', g2.s === 30 && g2.bij === 40, JSON.stringify(g2));
}

console.log('\n── #667: de tankvraag ──');
{
  const uit2 = [{ t: 100, soort: 'toestand', naam: 'contact-uit' }, { t: 160, soort: 'toestand', naam: 'contact-aan' },
                { t: 400, soort: 'toestand', naam: 'contact-uit' }, { t: 460, soort: 'toestand', naam: 'contact-aan' }];
  const a = oordeel('667-tank', verslag({ gebeurtenissen: uit2.concat([{ t: 170, soort: 'tank', wat: 'gesteld', voor: 40, na: 58, sprong: 18 }, { t: 175, soort: 'tank', wat: 'nee', sprong: 18, drempel: 21 },
    { t: 470, soort: 'tank', wat: 'geen-vraag', reden: 'geleerd', voor: 40, na: 58, drempel: 21 }]) }));
  toets('twee keer contact uit, één Nee en daarna geleerd: beantwoord', a.uitkomst === 'beantwoord' && /1 vraag, 1 Nee, 1 sprong zonder vraag/.test(a.reden), JSON.stringify(a));
  const b = oordeel('667-tank', verslag({ gebeurtenissen: uit2.concat([{ t: 175, soort: 'tank', wat: 'nee' }, { t: 475, soort: 'tank', wat: 'nee' }]) }));
  toets('twee keer Nee: tegenbewijs, hoe vaak contact uit ook', b.uitkomst === 'tegenbewijs', JSON.stringify(b));
  const c = oordeel('667-tank', verslag({ gebeurtenissen: uit2.slice(0, 2) }));
  toets('één keer contact uit: niet gezien', c.uitkomst === 'niet-gezien' && /1 keer contact uit/.test(c.reden), JSON.stringify(c));
  const stil = (m) => oordeel('832-herstel', verslag({ maten: m })).uitkomst;
  toets('832-herstel: niet stilgevallen is geen bewijs', stil({ 'adapter-stil-keren': 0 }) === 'niet-gezien');
  toets('832-herstel: elke keer hersteld', stil({ 'adapter-stil-keren': 2, 'adapter-stil-hersteld': 2 }) === 'beantwoord');
  toets('832-herstel: één keer niet hersteld', stil({ 'adapter-stil-keren': 2, 'adapter-stil-hersteld': 1 }) === 'tegenbewijs');
  const d = oordeel('667-tank', verslag({ maten: { 'toestand-contact-uit-n': 2 } }));
  toets('de app-maat telt ook als de gebeurtenissen ontbreken', d.uitkomst === 'beantwoord', JSON.stringify(d));
}

console.log('\n── #648: de volledige kaart ──');
{
  const klaar = { t: 500, type: 'ok', msg: '🗺 Volledige kaart klaar — 61 sensoren, 42 s (diep zoeken 31 s)' };
  const a = oordeel('648-kaart', verslag({ log: [{ t: 450, msg: '🗺 Volledige kaart gestart' }, klaar] }));
  toets('kaart klaar zonder storing: beantwoord, met de regel', a.uitkomst === 'beantwoord' && /61 sensoren/.test(a.reden), JSON.stringify(a));
  const b = oordeel('648-kaart', verslag({ log: [{ t: 450, msg: '🗺 Volledige kaart gestart' }, klaar], btlog: [{ t: 470, msg: 'RX: STOPPED' }] }));
  toets('STOPPED tijdens de kaart: tegenbewijs', b.uitkomst === 'tegenbewijs', JSON.stringify(b));
  const c = oordeel('648-kaart', verslag({ log: [{ t: 450, msg: '🗺 Volledige kaart gestart' }, klaar], btlog: [{ t: 20, msg: 'RX: STOPPED' }] }));
  toets('tegenproef: STOPPED vóór de kaart telt niet', c.uitkomst === 'beantwoord', JSON.stringify(c));
  toets('geen kaart: niet gezien', oordeel('648-kaart', verslag()).uitkomst === 'niet-gezien');
  toets('de vraag draagt een verzoek', /Volledig in kaart/.test(vraag('648-kaart').verzoek || ''));
}

console.log('\n── #682 en de rest ──');
{
  const a = oordeel('682-standen', verslag({ reeks: { 'B048': { t: [1, 2, 3, 4], v: [0, 1, 1, 0] }, '010D': { t: [1, 2], v: [0, 1] } } }));
  toets('een 0/1-reeks die omgaat: beoordelen, met de PID erbij', a.uitkomst === 'beoordelen' && a.bewijs.omgezet.B048 === 2, JSON.stringify(a));
  toets('niets omgezet en geen verzoek: niet gezien', oordeel('682-standen', verslag({ reeks: { 'B048': { t: [1, 2], v: [1, 1] } } })).uitkomst === 'niet-gezien');
  toets('#627: geen opstartregel = niet gezien', oordeel('627-opstart', verslag()).uitkomst === 'niet-gezien');
  toets('#627: een opstartregel = beoordelen', oordeel('627-opstart', verslag({ btlog: [{ t: 2, msg: 'Opstart: de motor liep al een tijd niet — nieuwe start, zonder vragen' }] })).uitkomst === 'beoordelen');
  {
    const begin = { t: 61, soort: 'letop', wat: 'begint', vanzelf: true }, r900 = { 'toestand-rijden-s': 900 };
    const l = (g, maten) => oordeel('800-letop', verslag({ gebeurtenissen: g, maten: maten || r900 })).uitkomst;
    toets('#800: vanzelf begonnen, een kwartier gereden, geen melding: beantwoord', l([begin]) === 'beantwoord');
    toets('#800: een melding is geen antwoord maar een vraag aan de mens', l([begin, { t: 300, soort: 'letop', wat: 'melding', code: 'STAT_RPM', vanzelf: true }]) === 'beoordelen');
    toets('#800: zelf aangezet of te kort gereden telt niet', l([{ t: 5, soort: 'letop', wat: 'begint', vanzelf: false }]) === 'niet-gezien' && l([begin], { 'toestand-rijden-s': 120 }) === 'niet-gezien');
  }
  toets('#534: geen scan = niet gezien', oordeel('534-onderzoek', verslag()).uitkomst === 'niet-gezien');
  const g = S.ritBeoordeel(verslag({ maten: null, gebeurtenissen: null }));
  toets('een kapot verslag laat geen vraag stil wegvallen', g.length === S.RITVRAGEN.length && g.every((x) => S.RIT_UITKOMSTEN.indexOf(x.uitkomst) >= 0), JSON.stringify(g));
  toets('elke vraag heeft id, issue, titel en nodig', S.RITVRAGEN.every((q) => q.id && /^\d+$/.test(q.issue) && q.titel && q.nodig && typeof q.beoordeel === 'function'));
  toets('geen twee vragen met hetzelfde id', new Set(S.RITVRAGEN.map((q) => q.id)).size === S.RITVRAGEN.length);
}

console.log('\n── de stand over meerdere ritten ──');
{
  const A = (u) => ({ uitkomst: u, reden: u });
  toets('één keer beantwoord is nog niet klaar', S.ritStand([A('beantwoord')]).stand === 'open');
  toets('twee keer beantwoord is klaar', S.ritStand([A('beantwoord'), A('niet-gezien'), A('beantwoord')]).stand === 'klaar');
  toets('tegenbewijs in de laatste rit die iets zag wint van eerdere successen', S.ritStand([A('niet-gezien'), A('tegenbewijs'), A('beantwoord'), A('beantwoord')]).stand === 'tegenbewijs');
  toets('beantwoord ná tegenbewijs, twee keer: klaar', S.ritStand([A('beantwoord'), A('beantwoord'), A('tegenbewijs')]).stand === 'klaar');
  const o = S.ritStand([A('niet-gezien')]);
  toets('open zegt wat er nog nodig is', o.stand === 'open' && o.nogNodig === 'niet-gezien');
  toets('geen ritten: open, nul', S.ritStand(undefined).stand === 'open' && S.ritStand([]).ritten === 0);
}

(async () => {
  console.log('\n── POST /rit/verslag ──');
  const db = nepDb(), r2 = nepR2();
  const env = { LOGDB: db, FILES: r2 };
  const v = verslag({ maten: { 'toestand-rijden-s': 900, 'toestand-gat-s': 2 } });
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify(v)));
  const req = (body, kop) => ({ headers: { get: (k) => (kop || {})[k] !== undefined ? kop[k] : ({ 'X-Rit-Id': v.id, 'X-Rit-Gzip': '1' })[k] || null },
    arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.byteLength), url: 'https://x/rit/verslag' });
  let a = await S.handleRitVerslag(req(gz), env);
  toets('een gzip-verslag wordt aangenomen', a.status === 200 && a.body.ok, JSON.stringify(a.body));
  toets('het ruwe verslag staat in R2 onder ritten/<id>.json.gz', !!r2.o['ritten/' + v.id + '.json.gz']);
  toets('één rij in ritverslag met de samenvatting', Object.keys(db.rij).length === 1 && /"rijdenS":900/.test(db.rij[v.id][13]), JSON.stringify(db.rij[v.id]));
  toets('per ritvraag één antwoord', Object.keys(db.antw).length === S.RITVRAGEN.length, Object.keys(db.antw).length + ' van ' + S.RITVRAGEN.length);
  a = await S.handleRitVerslag(req(gz), env);
  toets('dezelfde rit nog eens: geen tweede rij en geen dubbele antwoorden', a.body.ok && Object.keys(db.rij).length === 1 && Object.keys(db.antw).length === S.RITVRAGEN.length, JSON.stringify(a.body));
  const plat = Buffer.from(JSON.stringify(v));
  a = await S.handleRitVerslag(req(plat, { 'X-Rit-Gzip': '0' }), env);
  toets('zonder gzip (oude WebView) ook, en R2 krijgt het toch gzip', a.body.ok && zlib.gunzipSync(Buffer.from(r2.o['ritten/' + v.id + '.json.gz'])).toString().indexOf(v.id) > 0);
  a = await S.handleRitVerslag(req(gz, { 'X-Rit-Id': 'rit-20261206-101500-ffff' }), env);
  toets('een rit-id dat niet klopt met het verslag wordt geweigerd', a.status === 400);
  a = await S.handleRitVerslag(req(gz, { 'X-Rit-Id': '../../apk/pidlane.apk' }), env);
  // Onderscheidend: het verslag draagt hetzelfde rare id als de kop, dus de
  // vergelijking kop ↔ verslag houdt hem niet tegen — alleen RIT_ID.
  const boos = '../../apk/pidlane.apk';
  const gzBoos = zlib.gzipSync(Buffer.from(JSON.stringify(Object.assign({}, v, { id: boos }))));
  a = await S.handleRitVerslag(req(gzBoos, { 'X-Rit-Id': boos }), env);
  toets('een id dat geen rit-id is komt niet bij R2, ook als het verslag hetzelfde zegt', a.status === 400 && !r2.o['ritten/' + boos + '.json.gz'], JSON.stringify(a.body));
  const K = zandbak({ r: 'klant' });
  a = await K.handleRitVerslag(req(gz), env);
  toets('een klant stuurt geen ritverslag', a.status === 403);
  const N = zandbak(null);
  a = await N.handleRitVerslag(req(gz), env);
  toets('zonder sessie: 401', a.status === 401);

  console.log('\n── schema.sql en RIT_SCHEMA ──');
  const sql = fs.readFileSync(path.join(__dirname, '..', 'schema.sql'), 'utf8');
  toets('elke regel van RIT_SCHEMA staat letterlijk in schema.sql', S.RIT_SCHEMA.every((r) => sql.indexOf(r + ';') >= 0));

  console.log('\n' + (fout ? fout + ' FOUT, ' : '') + ok + ' toetsen' + (fout ? '' : ', alles goed'));
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.error('FOUT: ' + (e && e.stack || e)); process.exit(1); });
