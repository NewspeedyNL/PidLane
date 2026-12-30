// ══════════════════════════════════════════════════════════════════
// test-klantplatform.js — /klant/platform in worker.js ("Mijn voertuigen")
// ──────────────────────────────────────────────────────────────────
// De ECHTE worker.js, geladen als module, met een echte SQLite (node:sqlite)
// als D1. Geknipt wordt er niets: de route gaat door fetch(), lockOrigin,
// klantAuth en rateLimit heen, zoals op Cloudflare.
//
// WAT HIER ROOD HOORT TE WORDEN
//   • een klant die de voertuigen, rapporten of issues van een andere
//     klant kan lezen of wijzigen;
//   • een vierde actief voertuig;
//   • een kenteken dat onversleuteld in de database belandt — ook niet als
//     de sleutel ontbreekt;
//   • schrijven zonder het eigen akkoord;
//   • een verwijderd account waarvan de voertuigdata blijft staan;
//   • schema.sql en KP_SCHEMA die uit elkaar lopen.
//
// Draaien vanuit public/:  node test-klantplatform.js     (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

let fout = 0, n = 0;
function toets(naam, waar, uitleg) {
  n++;
  if (waar) { console.log('  ok    ' + naam); return; }
  fout++;
  console.log('  FOUT  ' + naam + (uitleg ? '\n        ' + uitleg : ''));
}

const wortel = path.join(__dirname, '..');
const bron = fs.readFileSync(path.join(wortel, 'worker.js'), 'utf8')
  .replace(/^import BEHEER_HTML from .*$/m, 'const BEHEER_HTML = "";'); // de Text-module die wrangler bundelt, kent node niet
const schemaSql = fs.readFileSync(path.join(wortel, 'schema.sql'), 'utf8');

function maakD1(db) {
  const stmt = (sql, args) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    async all() { return { results: db.prepare(sql).all(...args) }; },
    async first() { return db.prepare(sql).get(...args) || null; },
    async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
    _sync() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; }
  });
  return {
    prepare: (sql) => stmt(sql, []),
    async batch(lijst) {
      db.exec('BEGIN');
      try { const uit = lijst.map((s) => s._sync()); db.exec('COMMIT'); return uit; }
      catch (e) { db.exec('ROLLBACK'); throw e; }
    }
  };
}

async function laadWorker() {
  // De export aan het eind vervangen door een die ook de helpers noemt die de
  // test nodig heeft. De rest van het bestand blijft byte voor byte gelijk.
  const i = bron.lastIndexOf('export {');
  if (i < 0) throw new Error('export-blok niet gevonden in worker.js');
  const mod = bron.slice(0, i) +
    'export { worker_default as default, makeToken, hashPassword, klantWachtrijOpruimen, KP_SCHEMA, KP_MIGRATIES, kpKlantId, D1_SCHEMA };\n';
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'kp-')), 'worker.mjs');
  fs.writeFileSync(f, mod);
  return import('file://' + f);
}

(async () => {
  const W = await laadWorker();
  const db = new DatabaseSync(':memory:');
  const sleutel = Buffer.alloc(32, 7).toString('base64');
  const env = { LOGDB: maakD1(db), SESSION_SECRET: 'test-geheim-dat-lang-genoeg-is-0123456789', KENTEKEN_SLEUTEL: sleutel };

  // Elke klant met een token heeft in productie een record in de
  // klantentabel; stand kijkt daar sinds 01-10-2026 altijd in (#327).
  W.D1_SCHEMA.forEach((st) => db.exec(st));
  const zaaiKlant = (d, id, email, extra) => d.prepare('INSERT INTO klanten (id, rij_gemaakt, "Email", "Status", "PassHash") VALUES (?, ?, ?, ?, ?)')
    .run(id, '2026-01-01T00:00:00.000Z', email, 'actief', extra || null);
  zaaiKlant(db, 'recAnna0000000001', 'anna@voorbeeld.nl');
  zaaiKlant(db, 'recBert0000000002', 'bert@voorbeeld.nl');
  zaaiKlant(db, 'recVera0000000003', 'vera@voorbeeld.nl');
  const tokA = (await W.makeToken(env, 'anna@voorbeeld.nl', 'klant', 'Anna')).token;
  const tokB = (await W.makeToken(env, 'bert@voorbeeld.nl', 'klant', 'Bert')).token;
  const tokAdmin = (await W.makeToken(env, 'beheer', 'admin', 'Beheer')).token;

  async function roep(tok, body, e) {
    const r = await W.default.fetch(new Request('https://app.pidlane.nl/klant/platform', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Token': tok, Origin: 'https://app.pidlane.nl' },
      body: JSON.stringify(body)
    }), e || env, { waitUntil() { } });
    let d = {};
    try { d = await r.json(); } catch (x) { d = { _geenJson: true }; }
    d._status = r.status;
    return d;
  }

  console.log('\n1. Toegang en akkoord');
  toets('zonder inlog: 401', (await roep('', { actie: 'stand' }))._status === 401);
  // Sinds 10-10-2026 heeft een beheerder een eigen Mijn voertuigen (deel 4b).
  const stAdmin = await roep(tokAdmin, { actie: 'stand' });
  toets('een beheerder komt binnen, in een eigen ruimte zonder akkoord', stAdmin._status === 200 && stAdmin.akkoord === false, JSON.stringify(stAdmin));
  const tokMonteur = (await W.makeToken(env, 'monteur', 'user', 'Monteur')).token;
  toets('een monteur (geen klant, geen beheerder): 401', (await roep(tokMonteur, { actie: 'stand' }))._status === 401);
  let st = await roep(tokA, { actie: 'stand' });
  toets('stand zonder akkoord: akkoord=false en de versie erbij', st.ok && st.akkoord === false && !!st.akkoordVersie, JSON.stringify(st));
  const zonder = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { naam: 'X' } });
  toets('schrijven zonder akkoord: 403 met akkoordNodig', zonder._status === 403 && zonder.akkoordNodig === true);
  toets('een oude akkoordversie telt niet', (await roep(tokA, { actie: 'akkoord', versie: '2020-01-01' }))._status === 409);
  toets('akkoord op de actuele versie', (await roep(tokA, { actie: 'akkoord', versie: st.akkoordVersie })).ok);
  await roep(tokB, { actie: 'akkoord', versie: st.akkoordVersie });
  toets('onbekende actie: 400', (await roep(tokA, { actie: 'drop_table' }))._status === 400);

  console.log('\n2. Voertuigen, het kenteken en de grens van drie');
  const v1 = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { naam: 'Blauwe Mazda', kenteken: 'ab-123-c', merk: 'Mazda', model: 'CX-5', bouwjaar: 2018, brandstof: 'Benzine', turbo: 'nee', rijprofiel: 'gemengd', verbruik_opgegeven: 7.2, kmstand: 84000, onzin: 'x' } });
  toets('voertuig aangemaakt', v1.ok && v1.voertuig && v1.voertuig.id, JSON.stringify(v1));
  toets('kenteken genormaliseerd en teruggegeven', v1.voertuig.kenteken === 'AB123C' && v1.kentekenOpgeslagen === true);
  const rij = db.prepare('SELECT * FROM kp_voertuig WHERE id = ?').get(v1.voertuig.id);
  toets('in de database staat het kenteken NIET leesbaar', !JSON.stringify(rij).includes('AB123C') && /^v1:/.test(rij.kenteken_enc), rij.kenteken_enc);
  toets('er staat geen e-mailadres in de database', !JSON.stringify(db.prepare('SELECT * FROM kp_voertuig').all()).includes('anna'));
  toets('een onbekend veld komt de tabel niet in', !('onzin' in rij));
  toets('brandstof als keuze, in kleine letters', rij.brandstof === 'benzine');
  toets('een ongeldige keuze wordt geweigerd', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { turbo: 'misschien' } }))._status === 400);
  toets('geen kenteken als kenteken', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { kenteken: '!!!' } }))._status === 400);
  // Het winterprofiel (#556): alleen een plaats uit de lijst, en bewaren laat de rest staan.
  const wi = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, plaats: 'utrecht', banden: 'Winter', banden_dot: '4521', banden_mm: 6.5, sproeier: 'winter', sproeier_tot: -20, sproeier_datum: '2026-11-01', winter_gezien: 'winter-2026' } });
  const wiRij = db.prepare('SELECT * FROM kp_voertuig WHERE id = ?').get(v1.voertuig.id);
  toets('winterprofiel bewaard, de rest van het profiel blijft staan', wi.ok && wiRij.plaats === 'utrecht' && wiRij.banden === 'winter' && wiRij.banden_mm === 6.5 && wiRij.sproeier_tot === -20 && wiRij.winter_gezien === 'winter-2026' && wiRij.merk === 'Mazda', JSON.stringify(wi));
  toets('en komt terug naar de app', wi.voertuig && wi.voertuig.plaats === 'utrecht' && wi.voertuig.banden_dot === '4521');
  toets('een adres als plaats wordt geweigerd', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, plaats: 'Dorpsstraat 1, Utrecht' } }))._status === 400);
  toets('een coördinaat als plaats wordt geweigerd', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, plaats: '52.09,5.12' } }))._status === 400);
  toets('DOT week 55 wordt geweigerd', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, banden_dot: '5521' } }))._status === 400);
  toets('een vreemde bannersleutel wordt geweigerd', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, winter_gezien: '<script>' } }))._status === 400);

  const env2 = Object.assign({}, env, { KENTEKEN_SLEUTEL: '' });
  const zs = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { naam: 'Clio', kenteken: '12-XYZ-3' } }, env2);
  const zsRij = db.prepare('SELECT kenteken_enc FROM kp_voertuig WHERE id = ?').get(zs.voertuig.id);
  toets('zonder sleutel: kenteken niet bewaard, en dat staat in het antwoord', zs.ok && zs.kentekenOpgeslagen === false && zsRij.kenteken_enc === null);
  const v3 = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { naam: 'Derde' } });
  toets('derde voertuig mag', v3.ok);
  const v4 = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { naam: 'Vierde' } });
  toets('vierde actief voertuig: 409 met de reden', v4._status === 409 && v4.limiet === 'actief', JSON.stringify(v4));
  toets('archiveren maakt ruimte', (await roep(tokA, { actie: 'voertuig_archiveer', id: v3.voertuig.id })).ok &&
    (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { naam: 'Vierde' } })).ok);
  toets('herstellen uit het archief bij drie actief: 409', (await roep(tokA, { actie: 'voertuig_herstel', id: v3.voertuig.id }))._status === 409);
  toets('een actief voertuig verwijderen mag niet (eerst archiveren)', (await roep(tokA, { actie: 'voertuig_verwijder', id: v1.voertuig.id }))._status === 409);

  const bij = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, onderhoud_laatst: '03-2026 / 135.000 km', distributie: 'ketting' } });
  toets('laatste onderhoudsbeurt en distributie worden bewaard', bij.ok && bij.voertuig.onderhoud_laatst === '03-2026 / 135.000 km' && bij.voertuig.distributie === 'ketting', JSON.stringify(bij).slice(0, 200));

  console.log('\n3. De ene klant ziet de andere niet');
  toets('Bert kan Anna\'s voertuig niet wijzigen', (await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, naam: 'Gekaapt' } }))._status === 404);
  toets('Bert kan er geen rapport aan hangen', (await roep(tokB, { actie: 'rapport_opslaan', voertuig_id: v1.voertuig.id, soort: 'ai', tekst: 'x' }))._status === 404);
  toets('Bert ziet geen voertuigen', (await roep(tokB, { actie: 'stand' })).voertuigen.length === 0);
  const tokKopie = (await W.makeToken(env, 'bert@voorbeeld.nl', 'klant', 'Bert')).token;
  // Het versleutelde kenteken van Anna bij Bert neerzetten: de klant-id zit
  // in de versleuteling, dus bij Bert komt er niets leesbaars uit.
  const vb = await roep(tokKopie, { actie: 'voertuig_opslaan', voertuig: { naam: 'B1' } });
  db.prepare('UPDATE kp_voertuig SET kenteken_enc = ? WHERE id = ?').run(rij.kenteken_enc, vb.voertuig.id);
  const sb = await roep(tokB, { actie: 'stand' });
  toets('een gekopieerd versleuteld kenteken is bij een andere klant onleesbaar', sb.voertuigen[0].kenteken === null && sb.voertuigen[0].kentekenLeesbaar === false);

  console.log('\n4. Rapporten, ritten, status en issues');
  const r1 = await roep(tokA, { actie: 'rapport_opslaan', voertuig_id: v1.voertuig.id, soort: 'ai', titel: 'AI-monteur', tekst: 'Mager mengsel, controleer inlaat.' });
  toets('rapport bewaard', r1.ok && r1.id);
  toets('hetzelfde rapport nog eens: niet dubbel', (await roep(tokA, { actie: 'rapport_opslaan', voertuig_id: v1.voertuig.id, soort: 'ai', tekst: 'Mager mengsel, controleer inlaat.' })).dubbel === true);
  const lijst = await roep(tokA, { actie: 'rapporten', voertuig_id: v1.voertuig.id });
  toets('de lijst draagt geen volledige tekst, wel de lengte', lijst.rapporten.length === 1 && !('tekst' in lijst.rapporten[0]) && lijst.rapporten[0].lengte > 0);
  toets('het rapport zelf is terug te lezen', (await roep(tokA, { actie: 'rapport', id: r1.id })).rapport.tekst.startsWith('Mager'));
  toets('Bert kan het rapport niet lezen', (await roep(tokB, { actie: 'rapport', id: r1.id }))._status === 404);

  const rit = { start: '2026-09-27T08:00:00.000Z', eind: '2026-09-27T08:30:00.000Z', duur_s: 1800, km: 24.3, gem_kmh: 48.6, max_kmh: 102, verbruik_l100: 6.8, max_koelwater: 94, min_accu: 13.9, codes: ['P0171'] };
  toets('rit bewaard', (await roep(tokA, { actie: 'rit_opslaan', voertuig_id: v1.voertuig.id, rit })).ok);
  toets('dezelfde rit nog eens (zelfde start): niet dubbel', (await roep(tokA, { actie: 'rit_opslaan', voertuig_id: v1.voertuig.id, rit })).dubbel === true);
  const rr = await roep(tokA, { actie: 'ritten', voertuig_id: v1.voertuig.id });
  toets('rit terug met codes als lijst', rr.ritten.length === 1 && rr.ritten[0].codes[0] === 'P0171' && rr.ritten[0].km === 24.3);
  toets('een onzinwaarde wordt null, niet opgeslagen', (await roep(tokA, { actie: 'rit_opslaan', voertuig_id: v1.voertuig.id, rit: { start: '2026-09-27T09:00:00.000Z', max_kmh: 9999 } })).ok &&
    db.prepare("SELECT max_kmh FROM kp_rit WHERE start = '2026-09-27T09:00:00.000Z'").get().max_kmh === null);
  toets('een naam uit "Rit beëindigen" gaat mee, schoongemaakt en ingekort', (await roep(tokA, { actie: 'rit_opslaan', voertuig_id: v1.voertuig.id, rit: { start: '2026-09-27T10:00:00.000Z', km: 3, label: '  Naar de bakker\n en terug, via de lange weg langs het kanaal  ' } })).ok &&
    db.prepare("SELECT label FROM kp_rit WHERE start = '2026-09-27T10:00:00.000Z'").get().label === 'Naar de bakker  en terug, via de lange w');

  await roep(tokA, { actie: 'status_opslaan', voertuig_id: v1.voertuig.id, gezondheid: { accu: 12.6 }, kmstand: 85000 });
  await roep(tokA, { actie: 'status_opslaan', voertuig_id: v1.voertuig.id, kmstand: 60000 });
  const km = db.prepare('SELECT kmstand, gezondheid FROM kp_voertuig WHERE id = ?').get(v1.voertuig.id);
  toets('een gemeten kilometerstand gaat omhoog, nooit stil omlaag', km.kmstand === 85000, String(km.kmstand));
  toets('status bewaard als JSON', JSON.parse(km.gezondheid).accu === 12.6);

  const ops = [{ sleutel: 'dtc:P0171', soort: 'dtc', titel: 'P0171 mager', ernst: 'midden', actie: 'gezien' }];
  await roep(tokA, { actie: 'issues_bijwerken', voertuig_id: v1.voertuig.id, ops });
  await roep(tokA, { actie: 'issues_bijwerken', voertuig_id: v1.voertuig.id, ops });
  let is = (await roep(tokA, { actie: 'issues', voertuig_id: v1.voertuig.id })).issues;
  toets('één issue, twee keer gezien', is.length === 1 && is[0].aantal === 2 && is[0].status === 'open');
  await roep(tokA, { actie: 'issues_bijwerken', voertuig_id: v1.voertuig.id, ops: [{ sleutel: 'dtc:P0171', actie: 'genegeerd' }] });
  await roep(tokA, { actie: 'issues_bijwerken', voertuig_id: v1.voertuig.id, ops });
  is = (await roep(tokA, { actie: 'issues', voertuig_id: v1.voertuig.id })).issues;
  toets('een genegeerd issue gaat niet vanzelf weer open', is[0].status === 'genegeerd');
  await roep(tokA, { actie: 'issues_bijwerken', voertuig_id: v1.voertuig.id, ops: [{ sleutel: 'dtc:P0171', actie: 'heropend' }] });
  await roep(tokA, { actie: 'issues_bijwerken', voertuig_id: v1.voertuig.id, ops: [{ sleutel: 'dtc:P0171', actie: 'opgelost' }] });
  is = (await roep(tokA, { actie: 'issues', voertuig_id: v1.voertuig.id })).issues;
  toets('heropend en daarna opgelost', is[0].status === 'opgelost' && !!is[0].gesloten_op);
  toets('een sleutel met SQL erin wordt overgeslagen', (await roep(tokA, { actie: 'issues_bijwerken', voertuig_id: v1.voertuig.id, ops: [{ sleutel: "x'; DROP TABLE kp_issue;--", actie: 'gezien' }] })).verwerkt === 0);
  st = await roep(tokA, { actie: 'stand' });
  const mz = st.voertuigen.find((v) => v.id === v1.voertuig.id);
  toets('stand telt rapporten, ritten en open issues', mz.aantal.rapporten === 1 && mz.aantal.ritten === 3 && mz.aantal.openIssues === 0, JSON.stringify(mz.aantal));

  // RR en onderhoud aan/uit (31-10-2026): bewaren en terugkrijgen.
  {
    const rrIn = [{ id: 'rrtest01', naam: 'Trekhaak', doel: 'koelwater', sensoren: [{ pid: '0105' }, { pid: '010D', eenheid: 'mph' }], tempo: 2,
      venster: { start: 'verbinden', van: '', tot: '', maxMin: 30, voorwaarden: [{ pid: '0105', op: '>', waarde: 80 }] }, opbouw: 'beide', export: 'csv', rapport: true }];
    const z = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, rr: rrIn, onderhoud: 'uit' } });
    const terug = (await roep(tokA, { actie: 'stand' })).voertuigen.find((v) => v.id === v1.voertuig.id);
    toets('RR: bewaard en ongewijzigd terug, en onderhoud uit blijft uit', z.ok && JSON.stringify(terug.rr) === JSON.stringify(rrIn) && terug.onderhoud === 'uit', JSON.stringify(z).slice(0, 200) + ' / ' + JSON.stringify(terug.rr));
    toets('RR: een tempo dat niet bestaat is 400', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, rr: [Object.assign({}, rrIn[0], { tempo: 3 })] } }))._status === 400);
    toets('RR: elf stuks is 400', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, rr: Array.from({ length: 11 }, () => rrIn[0]) } }))._status === 400);
    await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, rr: [], onderhoud: null } });
  }

  console.log('\n4a. Tankbeurten (#469)');
  {
    const vid = v1.voertuig.id;
    const t1 = await roep(tokA, { actie: 'tank_opslaan', voertuig_id: vid, tank: { op: '2026-10-01T12:00:00.000Z', liters: '41,5', literprijs: 1.959, kmstand: 86000, vol: true, bereik_dashboard: 640, bereik_app: 9999, notitie: 'Shell\nA12' } });
    toets('tankbeurt bewaard', t1.ok && t1.id, JSON.stringify(t1));
    const rij = db.prepare('SELECT * FROM kp_tank WHERE id = ?').get(t1.id);
    toets('liters met komma gelezen, vol als 1, notitie zonder regeleinde', rij.liters === 41.5 && rij.vol === 1 && rij.notitie === 'Shell A12', JSON.stringify(rij));
    toets('een bereik buiten 0–3000 wordt null, niet bewaard', rij.bereik_app === null && rij.bereik_dashboard === 640);
    toets('de afgelezen km-stand gaat het profiel in', db.prepare('SELECT kmstand FROM kp_voertuig WHERE id = ?').get(vid).kmstand === 86000);
    toets('dezelfde tankbeurt nog eens (zelfde tijd): niet dubbel', (await roep(tokA, { actie: 'tank_opslaan', voertuig_id: vid, tank: { op: '2026-10-01T12:00:00.000Z', liters: 41.5 } })).dubbel === true);
    toets('een tankbeurt zonder één getal: 400', (await roep(tokA, { actie: 'tank_opslaan', voertuig_id: vid, tank: { op: '2026-10-02T12:00:00.000Z', vol: true } }))._status === 400);
    toets('een tankbeurt zonder datum: 400', (await roep(tokA, { actie: 'tank_opslaan', voertuig_id: vid, tank: { liters: 30 } }))._status === 400);
    await roep(tokA, { actie: 'tank_opslaan', voertuig_id: vid, tank: { op: '2026-10-08T12:00:00.000Z', liters: 38, kmstand: 80000 } });
    toets('een lagere km-stand zet het profiel niet stil omlaag', db.prepare('SELECT kmstand FROM kp_voertuig WHERE id = ?').get(vid).kmstand === 86000);
    const lt = await roep(tokA, { actie: 'tanken', voertuig_id: vid });
    toets('lijst nieuwste eerst, vol als boolean, zonder klant_id', lt.ok && lt.tanken.length === 2 && lt.tanken[0].op > lt.tanken[1].op &&
      lt.tanken[1].vol === true && !('klant_id' in lt.tanken[0]), JSON.stringify(lt).slice(0, 300));
    const wijzig = await roep(tokA, { actie: 'tank_opslaan', voertuig_id: vid, tank: { id: t1.id, op: '2026-10-01T12:00:00.000Z', liters: 42, vol: false } });
    toets('wijzigen via id overschrijft, ook vol → niet vol', wijzig.ok && db.prepare('SELECT liters, vol FROM kp_tank WHERE id = ?').get(t1.id).vol === 0);
    const tekst = await roep(tokA, { actie: 'tank_opslaan', voertuig_id: vid, tank: { op: '2026-10-05T12:00:00.000Z', liters: 10, vol: 'false' } });
    toets('vol als tekst "false" telt niet als vol', db.prepare('SELECT vol FROM kp_tank WHERE id = ?').get(tekst.id).vol === 0);
    await roep(tokA, { actie: 'tank_verwijder', id: tekst.id });
    toets('Bert ziet Anna\'s tankbeurten niet', (await roep(tokB, { actie: 'tanken', voertuig_id: vid }))._status === 404);
    toets('Bert kan ze niet wijzigen', (await roep(tokB, { actie: 'tank_opslaan', voertuig_id: vb.voertuig.id, tank: { id: t1.id, op: '2026-10-01T12:00:00.000Z', liters: 1 } }))._status === 404 &&
      db.prepare('SELECT liters FROM kp_tank WHERE id = ?').get(t1.id).liters === 42);
    toets('en niet verwijderen', (await roep(tokB, { actie: 'tank_verwijder', id: t1.id }))._status === 404);
    const extra = await roep(tokA, { actie: 'tank_opslaan', voertuig_id: vid, tank: { op: '2026-10-09T12:00:00.000Z', bedrag: 60 } });
    toets('Anna verwijdert haar eigen tankbeurt', (await roep(tokA, { actie: 'tank_verwijder', id: extra.id })).ok &&
      !db.prepare('SELECT 1 FROM kp_tank WHERE id = ?').get(extra.id));
    const v3t = await roep(tokA, { actie: 'tank_opslaan', voertuig_id: v3.voertuig.id, tank: { op: '2026-10-03T12:00:00.000Z', liters: 20 } });
    toets('tankbeurt op het gearchiveerde derde voertuig (voor deel 6)', v3t.ok);
  }

  console.log('\n4b. Voorkeuren en de sensorselectie per voertuig');
  const tokV = (await W.makeToken(env, 'vera@voorbeeld.nl', 'klant', 'Vera')).token;
  toets('voorkeuren zonder akkoord op Mijn voertuigen: mag', (await roep(tokV, { actie: 'voorkeuren' })).ok === true);
  const vk = await roep(tokV, { actie: 'voorkeuren_opslaan', voorkeur: { weergave: 'visueel', tekst: 'l', letter: 15, waakronde: true,
    favorieten: ['wc-live', 'wc-live', 'wc-koop'], oudeData: 'ja', adapterAdres: '00:04:3E:AA:BB:CC', onbekend: 'x', rapport: '' } });
  toets('voorkeuren bewaard, dubbele favoriet eruit, onbekende sleutel en lege waarde weg', vk.ok && vk.voorkeur.favorieten.length === 2 && !('onbekend' in vk.voorkeur) && !('rapport' in vk.voorkeur), JSON.stringify(vk));
  const terugV = await roep(tokV, { actie: 'voorkeuren' });
  toets('en weer terug te lezen', terugV.voorkeur.weergave === 'visueel' && terugV.voorkeur.letter === 15 && terugV.voorkeur.waakronde === true);
  toets('een ongeldige keuze wordt geweigerd, niet stil bewaard', (await roep(tokV, { actie: 'voorkeuren_opslaan', voorkeur: { weergave: 'raar' } }))._status === 400);
  toets('"true" als tekst is geen ja/nee', (await roep(tokV, { actie: 'voorkeuren_opslaan', voorkeur: { waakronde: 'true' } }))._status === 400);
  toets('een favoriet die geen kaart is, wordt geweigerd', (await roep(tokV, { actie: 'voorkeuren_opslaan', voorkeur: { favorieten: ['javascript:alert(1)'] } }))._status === 400);
  toets('een ander ziet ze niet', Object.keys((await roep(tokB, { actie: 'voorkeuren' })).voorkeur).length === 0);
  const ps = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, pid_selectie: ['010c', '010D', '010C', '0105'] } });
  toets('sensorselectie per voertuig: hoofdletters, uniek, als lijst terug', ps.ok && JSON.stringify(ps.voertuig.pid_selectie) === JSON.stringify(['010C', '010D', '0105']), JSON.stringify(ps.voertuig && ps.voertuig.pid_selectie));
  toets('een selectie met iets anders dan PIDs wordt geweigerd', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, pid_selectie: ['010C', 'DROP'] } }))._status === 400);
  console.log('\n4c. Versnellingen, het geleerde model en ritlabels (27-09-2026)');
  const vs = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, transmissie: 'Automaat', versnellingen: 8 } });
  toets('handbak/automaat en het aantal versnellingen worden bewaard', vs.ok && vs.voertuig.transmissie === 'automaat' && vs.voertuig.versnellingen === 8, JSON.stringify(vs).slice(0, 200));
  toets('elf versnellingen is geen auto', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, versnellingen: 11 } }))._status === 400);
  toets('het model gaat niet via voertuig_opslaan de tabel in', !((await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, gear_model: { hist: {} } } })).voertuig || {}).gear_model);
  const gm = { v: 1, hist: { '150': 40, '171': 55 }, totaal: 95, gears: [9.5, 13.1], ankers: [{ k: 2, r: 13.1, t: 1 }], offset: 0 };
  toets('versnellingsmodel bewaard', (await roep(tokA, { actie: 'versnelling_opslaan', voertuig_id: v1.voertuig.id, model: gm })).ok);
  st = await roep(tokA, { actie: 'stand' });
  const mg = st.voertuigen.find((v) => v.id === v1.voertuig.id);
  toets('en in de stand terug als object', mg.gear_model && mg.gear_model.totaal === 95 && mg.gear_model.ankers[0].k === 2, JSON.stringify(mg.gear_model));
  toets('geen model maar een lijst: 400', (await roep(tokA, { actie: 'versnelling_opslaan', voertuig_id: v1.voertuig.id, model: [1, 2] }))._status === 400);
  const groot = { v: 1, hist: {}, totaal: 1, gears: [] };
  for (let i = 0; i < 3000; i++) groot.hist[String(i)] = i;
  toets('een model boven 16 kB: 413', (await roep(tokA, { actie: 'versnelling_opslaan', voertuig_id: v1.voertuig.id, model: groot }))._status === 413);
  toets('Bert kan Anna\'s model niet zetten', (await roep(tokB, { actie: 'versnelling_opslaan', voertuig_id: v1.voertuig.id, model: gm }))._status === 404);
  toets('model wissen (opnieuw leren) mag', (await roep(tokA, { actie: 'versnelling_opslaan', voertuig_id: v1.voertuig.id, model: null })).ok &&
    db.prepare('SELECT gear_model FROM kp_voertuig WHERE id = ?').get(v1.voertuig.id).gear_model === null);
  const ritId = rr.ritten[0].id;
  const lb = await roep(tokA, { actie: 'rit_label', id: ritId, label: '  Caravan naar Frankrijk, heen en terug, met de hele familie erbij  ' });
  toets('ritlabel bewaard, ingekort tot 40 tekens', lb.ok && lb.label === 'Caravan naar Frankrijk, heen en terug, m', JSON.stringify(lb));
  toets('en terug in de ritten', (await roep(tokA, { actie: 'ritten', voertuig_id: v1.voertuig.id })).ritten.some((r) => r.id === ritId && r.label === lb.label));
  toets('Bert kan het label niet zetten', (await roep(tokB, { actie: 'rit_label', id: ritId, label: 'x' }))._status === 404);
  toets('leeg label = weg', (await roep(tokA, { actie: 'rit_label', id: ritId, label: '' })).label === null &&
    db.prepare('SELECT label FROM kp_rit WHERE id = ?').get(ritId).label === null);

  const tp = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, tankinhoud: 56, brandstofprijs: '1,959' } });
  toets('tankinhoud en literprijs, met drie decimalen', tp.ok && tp.voertuig.tankinhoud === 56 && tp.voertuig.brandstofprijs === 1.959, JSON.stringify(tp).slice(0, 300));
  // #469: tankbeurten bijhouden per voertuig, standaard uit.
  toets('tankbeurten bijhouden staat standaard uit (geen waarde)', tp.voertuig.tanken == null, JSON.stringify(tp.voertuig.tanken));
  const ta = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, tanken: 'aan' } });
  toets('tankbeurten bijhouden aan wordt bewaard', ta.ok && ta.voertuig.tanken === 'aan', JSON.stringify(ta).slice(0, 300));
  const tx = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, tanken: 'misschien' } });
  toets('een andere waarde dan aan of uit wordt geweigerd', !tx.ok || tx.voertuig.tanken === 'aan', JSON.stringify(tx).slice(0, 300));
  // #475: de conditiescore — standaard uit, een logboek dat de server zelf keurt.
  const cuS = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, cilinderuit: 'ja' } });
  toets('cilinders uitzetten: bewaard bij het voertuig', cuS.ok && cuS.voertuig.cilinderuit === 'ja', JSON.stringify(cuS.voertuig && cuS.voertuig.cilinderuit));
  toets('conditiescore staat standaard uit, logboek leeg', tp.voertuig.score == null && Array.isArray(tp.voertuig.onderhoud_log) && !tp.voertuig.onderhoud_log.length, JSON.stringify([tp.voertuig.score, tp.voertuig.onderhoud_log]));
  const cdS = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, score: 'aan', onderhoud_interval_km: 20000, onderhoud_interval_mnd: 24,
    onderhoud_log: [{ datum: '2025-03-01', km: '90000', wat: ['olie', 'raketmotor'] }, { datum: '2026-03-01', km: 100000, wat: ['olie', 'oliefilter'], notitie: 'garage\nWest', klant_id: 'iemand anders' }] } });
  toets('score aan, interval en logboek bewaard', cdS.ok && cdS.voertuig.score === 'aan' && cdS.voertuig.onderhoud_interval_km === 20000 && cdS.voertuig.onderhoud_interval_mnd === 24, JSON.stringify(cdS).slice(0, 400));
  const cdLg = cdS.voertuig && cdS.voertuig.onderhoud_log;
  toets('logboek nieuwste eerst, als lijst terug', Array.isArray(cdLg) && cdLg.length === 2 && cdLg[0].datum === '2026-03-01', JSON.stringify(cdLg));
  toets('onbekende onderdelen en velden eruit, km als getal, notitie zonder regeleinde',
    cdLg && cdLg[1].wat.join() === 'olie' && cdLg[1].km === 90000 && !('klant_id' in cdLg[0]) && cdLg[0].notitie === 'garage West', JSON.stringify(cdLg));
  // #426: ander werk in een beurt, met dezelfde lijst als PLConditie.WERK.
  const cdWk = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, onderhoud_log: [{ datum: '2026-04-01', wat: [], werk: ['lambdasonde', 'raketmotor'] }, { datum: '2026-03-01', km: 100000, wat: ['olie', 'oliefilter'] }] } });
  const wkLg = cdWk.voertuig && cdWk.voertuig.onderhoud_log;
  toets('een beurt met alleen ander werk wordt bewaard, onbekend werk eruit', cdWk.ok && wkLg && wkLg[0].werk && wkLg[0].werk.join() === 'lambdasonde' && !('werk' in wkLg[1]), JSON.stringify(cdWk).slice(0, 400));
  {
    const vmW = require('vm'), ctxW = { console };
    ctxW.window = ctxW; vmW.createContext(ctxW);
    vmW.runInContext(fs.readFileSync(path.join(__dirname, 'pidlane-conditie.js'), 'utf8'), ctxW);
    const kpWerk = (bron.match(/var KP_ONDERHOUD_WERK = (\[[^\]]*\]);/) || [])[1];
    toets('Worker en app kennen hetzelfde andere werk', kpWerk && JSON.stringify(JSON.parse(kpWerk)) === JSON.stringify(ctxW.window.PLConditie.WERK.map((w) => w.id)), kpWerk);
  }
  const cdF = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, onderhoud_log: [{ datum: '2099-01-01', wat: ['olie'] }] } });
  toets('een beurt in de toekomst wordt geweigerd', cdF._status === 400 && /toekomst/.test(cdF.error), JSON.stringify(cdF));
  const cdW = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, onderhoud_log: [{ datum: '2026-01-01', wat: [] }] } });
  toets('een beurt zonder onderdelen wordt geweigerd', cdW._status === 400, JSON.stringify(cdW));
  const cdL = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, onderhoud_log: Array.from({ length: 61 }, () => ({ datum: '2026-01-01', wat: ['olie'] })) } });
  toets('meer dan 60 beurten wordt geweigerd', cdL._status === 400, JSON.stringify(cdL).slice(0, 200));
  const cdB = await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, onderhoud_log: [] } });
  toets('Bert wist Anna\'s logboek niet', cdB._status === 404, JSON.stringify(cdB));
  const cdR = await roep(tokA, { actie: 'rit_opslaan', voertuig_id: v1.voertuig.id, rit: { start: '2026-10-12T08:00:00.000Z', km: 20, duur_s: 1500, extra: { cd: { tw: 2.5, sr: 24, lv: 14.15, kk: 1, ow: 300 } } } });
  const cdRr = (await roep(tokA, { actie: 'ritten', voertuig_id: v1.voertuig.id, limiet: 500 })).ritten.filter((r) => r.id === cdR.id)[0];
  toets('een rit draagt de conditiekenmerken mee', cdR.ok && cdRr && cdRr.extra && cdRr.extra.cd && cdRr.extra.cd.tw === 2.5, JSON.stringify(cdRr && cdRr.extra));
  const ck = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, carrosserie: 'suv', kleur: 'rood' } });
  toets('carrosserie en kleur worden niet meer bewaard (het icoon is weg)', ck.ok && !ck.voertuig.carrosserie && !ck.voertuig.kleur);
  const gr = await roep(tokA, { actie: 'rit_opslaan', voertuig_id: v1.voertuig.id, rit: { start: '2026-09-27T12:00:00.000Z', km: 12, extra: { gear: { v: 1, bin: 0.015, n: 300, h: { '171': 150, '199': 150 } } } } });
  toets('een rit draagt het histogram van de versnellingsindicator mee', gr.ok &&
    (await roep(tokA, { actie: 'ritten', voertuig_id: v1.voertuig.id })).ritten.some((r) => r.extra && r.extra.gear && r.extra.gear.n === 300));
  toets('een literprijs van € 50 is een tikfout: 400', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, brandstofprijs: 50 } }))._status === 400);
  // Eigen PIDs per voertuig (27-09-2026): alleen leescodes, formule zonder code.
  const ep = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, eigen_pids: [
    { code: '221e1c', naam: 'Temperatuur automaat', formule: 'A - 40', eenheid: '°C', min: -40, max: 150 },
    { code: '221E1C', naam: 'dubbel', formule: 'A' }, { code: '2101', naam: 'Blok 01', formule: '(A*256+B)/10' }] } });
  toets('eigen PIDs: bewaard als lijst, code in hoofdletters, dubbele eruit', ep.ok && Array.isArray(ep.voertuig.eigen_pids) &&
    ep.voertuig.eigen_pids.length === 2 && ep.voertuig.eigen_pids[0].code === '221E1C' && ep.voertuig.eigen_pids[0].formule === 'A-40' &&
    ep.voertuig.eigen_pids[0].max === 150, JSON.stringify(ep).slice(0, 300));
  const epFout = async (e) => (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, eigen_pids: [Object.assign({ naam: 'x', formule: 'A' }, e)] } }))._status;
  toets('eigen PIDs: een schrijfcode (2E) is 400', await epFout({ code: '2E1E1C' }) === 400);
  toets('eigen PIDs: een routine (31) is 400', await epFout({ code: '31010203' }) === 400);
  toets('eigen PIDs: mode 01 hoort er niet in (400)', await epFout({ code: '0105' }) === 400);
  toets('eigen PIDs: code in een formule is 400', await epFout({ code: '221E1C', formule: 'fetch(1)' }) === 400);
  // Met teken (#670): S8( )…S32( ) mag, een andere S niet.
  toets('eigen PIDs: S16( ) voor een getal met teken mag', await epFout({ code: '221139', formule: 'S16(A*256+B)*0.01' }) !== 400);
  toets('eigen PIDs: S12( ) of een losse S is 400', await epFout({ code: '221139', formule: 'S12(A)' }) === 400 && await epFout({ code: '221139', formule: 'SA' }) === 400);
  toets('eigen PIDs: zonder naam is 400', await epFout({ code: '221E1C', naam: '' }) === 400);
  // Besluit d deel 2: een bitveld [b:n] en de standen gaan mee; een losse ":" of een te breed veld niet.
  const epSt = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, eigen_pids: [{ code: '221003', naam: 'Gear', formule: '[5:1]', standen: { 0: 'uit', 1: 'aan' } }] } });
  toets('eigen PIDs: bitveld [5:1] met standen wordt bewaard', epSt.ok && epSt.voertuig.eigen_pids[0].formule === '[5:1]' && JSON.stringify(epSt.voertuig.eigen_pids[0].standen) === '{"0":"uit","1":"aan"}', JSON.stringify(epSt).slice(0, 300));
  toets('eigen PIDs: [0:33], [2048:1] of A:1 is 400', await epFout({ code: '221139', formule: '[0:33]' }) === 400 && await epFout({ code: '221139', formule: '[2048:1]' }) === 400 && await epFout({ code: '221139', formule: 'A:1' }) === 400);
  toets('eigen PIDs: standen met een sleutel die geen getal is, is 400', await epFout({ code: '221139', standen: { aan: 'x' } }) === 400);
  // 31-10-2026: 21 eigen PIDs mag (de app waarschuwt alleen); pas boven het opslagvangnet van 500 een 400.
  const ep21 = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id,
    eigen_pids: Array.from({ length: 21 }, (_, i) => ({ code: '2210' + String(i).padStart(2, '0'), naam: 'x' })) } });
  toets('eigen PIDs: 21 stuks wordt bewaard, niet geweigerd', ep21.ok && ep21.voertuig.eigen_pids.length === 21, JSON.stringify(ep21).slice(0, 200));
  toets('eigen PIDs: 501 stuks is boven het opslagvangnet (400)', (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id,
    eigen_pids: Array.from({ length: 501 }, (_, i) => ({ code: '22' + i.toString(16).toUpperCase().padStart(4, '0'), naam: 'x' })) } }))._status === 400);
  await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, eigen_pids: ep.voertuig.eigen_pids } });
  toets('eigen PIDs: na de weigeringen staat de goede lijst er nog', (await roep(tokA, { actie: 'stand' })).voertuigen.find((v) => v.id === v1.voertuig.id).eigen_pids.length === 2);
  const ra = await roep(tokA, { actie: 'rapport_opslaan', voertuig_id: v1.voertuig.id, soort: 'waak', tekst: 'een' });
  const rb = await roep(tokA, { actie: 'rapport_opslaan', voertuig_id: v1.voertuig.id, soort: 'waak', tekst: 'twee' });
  const rBert = await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { naam: 'Bert2' } });
  const rbx = rBert.ok ? await roep(tokB, { actie: 'rapport_opslaan', voertuig_id: rBert.voertuig.id, soort: 'waak', tekst: 'van bert' }) : { id: 'geen' };
  const weg = await roep(tokA, { actie: 'rapport_verwijder', ids: [ra.id, rb.id, rbx.id] });
  toets('meerdere rapporten tegelijk wissen, en die van een ander tellen niet mee', weg.ok && weg.gewist === 2 &&
    db.prepare('SELECT COUNT(*) AS n FROM kp_rapport WHERE id = ?').get(rbx.id).n === 1, JSON.stringify(weg));
  toets('een lege lijst: 400', (await roep(tokA, { actie: 'rapport_verwijder', ids: [] }))._status === 400);

  // ECU-adres en tempo per eigen PID, en de gedeelde bibliotheek (27-09-2026).
  const ecuFout = async (e) => (await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, eigen_pids: [Object.assign({ code: '221E1C', naam: 'x' }, e)] } }))._status;
  toets('ECU-adres: 7E1 en 18DA18F1 mogen', await ecuFout({ ecu: '7e1' }) === 200 && await ecuFout({ ecu: '18DA18F1' }) === 200);
  toets('ECU-adres: 7DF (functioneel) of rommel is 400', await ecuFout({ ecu: 'ATZ' }) === 400 && await ecuFout({ ecu: '18DB33F1' }) === 400);
  await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, merk: 'Mazda', model: 'CX-5 2.2 Skyactiv-D', eigen_pids: [
    { code: '221E1C', ecu: '7E1', naam: 'Temperatuur automaat', formule: 'A-40', eenheid: '°C', tempo: 'traag' }] } });
  const epT = (await roep(tokA, { actie: 'stand' })).voertuigen.find((v) => v.id === v1.voertuig.id).eigen_pids[0];
  toets('ECU-adres en tempo worden bewaard', epT.ecu === '7E1' && epT.tempo === 'traag', JSON.stringify(epT));
  const tmp = await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, eigen_pids: [
    { code: '222A05', naam: 'Bandenspanning voor-links', ecu: '720', tempo: 'minuut' }, { code: '222A06', naam: 'Bandenspanning voor-rechts', ecu: '720', tempo: 'normaal' },
    { code: '222A07', naam: 'Bandenspanning achter-links', ecu: '720' }, { code: '222A08', naam: 'x', tempo: 'elke eeuw' }] } });
  toets('tempo: minuut en een gekozen "normaal" blijven staan, niets of onzin = geen tempo (de app kiest)', tmp.ok &&
    JSON.stringify(tmp.voertuig.eigen_pids.map((e) => e.tempo || '')) === '["minuut","normaal","",""]', JSON.stringify(tmp.voertuig && tmp.voertuig.eigen_pids));
  await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, eigen_pids: [
    { code: '221E1C', ecu: '7E1', naam: 'Temperatuur automaat', formule: 'A-40', eenheid: '°C', tempo: 'traag' }] } });
  toets('bibliotheek: delen kan alleen wat bij het voertuig staat', (await roep(tokA, { actie: 'pidbib_deel', voertuig_id: v1.voertuig.id, code: '229999' }))._status === 404);
  const deel = await roep(tokA, { actie: 'pidbib_deel', voertuig_id: v1.voertuig.id, code: '221E1C', ecu: '7E1' });
  toets('bibliotheek: Anna deelt haar bewezen code', deel.ok && !!deel.id, JSON.stringify(deel));
  await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { id: rBert.voertuig.id, merk: 'MAZDA', model: 'cx5' } });
  let bl = await roep(tokB, { actie: 'pidbib_lijst', voertuig_id: rBert.voertuig.id });
  toets('bibliotheek: Bert (MAZDA cx5) ziet hem, met één "werkt"', bl.ok && bl.merk === 'mazda' && bl.model === 'cx5' && bl.lijst.length === 1 &&
    bl.lijst[0].code === '221E1C' && bl.lijst[0].ecu === '7E1' && bl.lijst[0].werkt === 1 && bl.lijst[0].bron === 'klant', JSON.stringify(bl));
  toets('bibliotheek: zonder klant, voertuig of kenteken erin', !('klant_id' in bl.lijst[0]) && !('voertuig_id' in bl.lijst[0]) &&
    db.prepare("SELECT COUNT(*) AS n FROM pragma_table_info('kp_pid_bib') WHERE name LIKE '%klant%' OR name LIKE '%voertuig%'").get().n === 0);
  await roep(tokB, { actie: 'pidbib_stem', voertuig_id: rBert.voertuig.id, id: deel.id, uitkomst: 'werkt_niet' });
  await roep(tokB, { actie: 'pidbib_stem', voertuig_id: rBert.voertuig.id, id: deel.id, uitkomst: 'werkt_niet' });
  bl = await roep(tokB, { actie: 'pidbib_lijst', voertuig_id: rBert.voertuig.id });
  toets('bibliotheek: twee keer stemmen telt één keer, en de eigen stem komt terug', bl.lijst[0].werkt === 1 && bl.lijst[0].werkt_niet === 1 && bl.lijst[0].mijn === 'werkt_niet', JSON.stringify(bl.lijst[0]));
  toets('bibliotheek: stemmen met een verzonnen uitkomst is 400', (await roep(tokB, { actie: 'pidbib_stem', voertuig_id: rBert.voertuig.id, id: deel.id, uitkomst: 'geweldig' }))._status === 400);
  const kand = await roep(tokB, { actie: 'pidbib_kandidaten', voertuig_id: rBert.voertuig.id, lijst: [
    { code: '220202', naam: 'Olietemperatuur', formule: 'A-40', eenheid: '°C', url: 'https://forum.voorbeeld.nl/cx5-pids' },
    { code: '2E0202', naam: 'schrijven', formule: 'A', url: 'https://x.nl' },
    { code: '220303', naam: 'zonder bron', formule: 'A' },
    { code: '220404', naam: 'script', formule: 'A', url: 'javascript:alert(1)' },
    { code: '221E1C', ecu: '7E1', naam: 'dubbel', formule: 'A', url: 'https://x.nl' }] });
  toets('kandidaten: alleen leescodes met een echte bron-URL, geen dubbele', kand.ok && kand.erbij === 1 && kand.geweigerd === 3, JSON.stringify(kand));
  bl = await roep(tokA, { actie: 'pidbib_lijst', voertuig_id: v1.voertuig.id });
  const online = bl.lijst.find((x) => x.code === '220202');
  toets('kandidaten: Anna ziet de online kandidaat, met de bron en nog niet getest', !!online && online.bron === 'online' && /forum/.test(online.url) && online.werkt === 0, JSON.stringify(bl.lijst));
  // Besluit d deel 2: een stand uit OBDb houdt in de bibliotheek zijn bereik en lijst.
  const kSt = await roep(tokB, { actie: 'pidbib_kandidaten', voertuig_id: rBert.voertuig.id, bron: 'obdb', lijst: [
    { code: '221003', ecu: '7E1', naam: 'Current gear', formule: 'A', eenheid: '', min: 1, max: 4, standen: { 1: 'First gear', 2: 'Second gear', 4: 'Fourth gear' }, url: 'https://github.com/OBDb/Mazda-CX-5' }] });
  const bSt = (await roep(tokA, { actie: 'pidbib_lijst', voertuig_id: v1.voertuig.id })).lijst.find((x) => x.code === '221003');
  toets('bibliotheek: een stand komt terug met bereik en lijst, zonder de kolomnamen', kSt.erbij === 1 && !!bSt && bSt.min === 1 && bSt.max === 4 && bSt.standen && bSt.standen[2] === 'Second gear' && !('bereik_min' in bSt) && !('standen' in online), JSON.stringify(bSt));
  // Het RDW zet het merk in de handelsbenaming (31-10-2026): "MAZDA CX-5" is
  // dezelfde auto als "CX-5", en wat er vóór die datum onder "mazda" kwam
  // blijft zichtbaar.
  {
    const vRdw = await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { id: rBert.voertuig.id, merk: 'MAZDA', model: 'MAZDA CX-5' } });
    db.prepare("INSERT INTO kp_pid_bib (id, merk, model, code, ecu, naam, formule, eenheid, bron, url, aangemaakt) VALUES ('oud1', 'mazda', 'mazda', '222B0D', '760', 'Rempedaal positie', 'A', '%', 'online', 'https://x.nl', '2026-10-07')").run();
    const lr = await roep(tokB, { actie: 'pidbib_lijst', voertuig_id: vRdw.voertuig.id });
    toets('bibliotheek: "MAZDA CX-5" van het RDW valt onder cx5', lr.ok && lr.model === 'cx5' && lr.lijst.some((x) => x.code === '220202'), JSON.stringify(lr).slice(0, 300));
    toets('bibliotheek: wat onder de oude sleutel "mazda" staat, blijft zichtbaar', lr.lijst.some((x) => x.code === '222B0D'), JSON.stringify(lr.lijst.map((x) => x.code)));
    await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { id: rBert.voertuig.id, merk: 'MAZDA', model: 'cx5' } });
    const lc = await roep(tokB, { actie: 'pidbib_lijst', voertuig_id: rBert.voertuig.id });
    toets('bibliotheek: een model met maar één woord dat het merk is, blijft dat woord', lc.model === 'cx5');
    db.prepare("DELETE FROM kp_pid_bib WHERE id = 'oud1'").run();
    // Voor elk merk, niet alleen Mazda: de echte functie, met RDW-namen.
    const ms = new Function(bron.match(/function kpMerkSleutel[^\n]*\n/)[0] + bron.match(/function kpModelSleutel\(m, merk\) \{[\s\S]*?\n\}\n/)[0] + 'return kpModelSleutel;')();
    const paren = [['MAZDA', 'MAZDA CX-5', 'cx5'], ['MAZDA', 'CX-5 2.2 Skyactiv-D', 'cx5'], ['MAZDA', 'MAZDA3', '3'], ['MAZDA', 'MAZDA 3', '3'],
      ['LAND ROVER', 'LAND ROVER DISCOVERY SPORT', 'discovery'], ['LAND ROVER', 'RANGE ROVER', 'range'], ['MERCEDES-BENZ', 'MERCEDES-BENZ C 200', 'c'],
      ['LYNK & CO', 'LYNK & CO 01', '01'], ['ALFA ROMEO', 'ALFA ROMEO GIULIETTA', 'giulietta'], ['VOLKSWAGEN', 'VOLKSWAGEN GOLF', 'golf'],
      ['KIA', 'Ceed', 'ceed'], ['KIA', 'KIA', 'kia'], ['MINI', 'MINI COOPER', 'cooper'], ['', 'MAZDA CX-5', 'mazda']];
    const mis = paren.filter((p) => ms(p[1], p[0]) !== p[2]).map((p) => p[1] + ' → ' + ms(p[1], p[0]) + ' (verwacht ' + p[2] + ')');
    toets('modelsleutel: het merk gaat er voor elk merk af', mis.length === 0, mis.join('; '));
  }
  toets('kandidaten: meer dan 60 in één keer is 400 (OBDb levert er tot 60, #526)', (await roep(tokB, { actie: 'pidbib_kandidaten', voertuig_id: rBert.voertuig.id,
    lijst: Array.from({ length: 61 }, () => ({ code: '220505', naam: 'x', url: 'https://x.nl' })) }))._status === 400);
  // OBDb (#526): de Worker haalt het bestand op; de app doet geen eigen fetch.
  {
    const echtFetch = globalThis.fetch, gehaald = [];
    globalThis.fetch = async (u) => {
      gehaald.push(String(u));
      if (/Mazda-CX-5\//.test(String(u))) return new Response(JSON.stringify({ ecu: [], commands: [{ hdr: '720', cmd: { '22': '2A05' }, signals: [] }], extra: 'x' }), { status: 200 });
      return new Response('404: Not Found', { status: 404 });
    };
    const o1 = await roep(tokB, { actie: 'obdb_bestand', repo: 'Mazda-CX-5' });
    const o2 = await roep(tokB, { actie: 'obdb_bestand', repo: 'Dacia-Logan' });
    const o3 = await roep(tokB, { actie: 'obdb_bestand', repo: '../../evil/x' });
    globalThis.fetch = async () => { throw new Error('netwerk weg'); };
    const o4 = await roep(tokB, { actie: 'obdb_bestand', repo: 'Mazda-CX-5' });
    globalThis.fetch = echtFetch;
    toets('obdb: het bestand komt terug, alleen de commando\'s', o1.ok && o1.gevonden && o1.data.commands.length === 1 && !('extra' in o1.data), JSON.stringify(o1));
    toets('obdb: van github.com/OBDb, het v3-bestand', gehaald[0] === 'https://raw.githubusercontent.com/OBDb/Mazda-CX-5/main/signalsets/v3/default.json', gehaald[0]);
    toets('obdb: niet bestaand is geen fout maar "niet gevonden"', o2.ok && o2.gevonden === false, JSON.stringify(o2));
    toets('obdb: een naam met / of .. is 400 en gaat het net niet op', o3._status === 400 && gehaald.length === 2, o3._status + ' / ' + gehaald.length);
    toets('obdb: geen net is 502 met een melding', o4._status === 502 && /niet bereikbaar/.test(o4.error), JSON.stringify(o4));
  }
  // De steunlijst van het bouwjaar (#670): command_support.yaml, ander jaar als het gevraagde er niet is.
  {
    const echtFetch = globalThis.fetch, gehaald = [];
    globalThis.fetch = async (u) => {
      gehaald.push(String(u));
      if (/Mazda-CX-5\/main\/tests\/test_cases\/2017\/command_support\.yaml$/.test(String(u))) return new Response('model_year: 2017\n', { status: 200 });
      return new Response('404: Not Found', { status: 404 });
    };
    const s1 = await roep(tokB, { actie: 'obdb_steun', repo: 'Mazda-CX-5', jaar: 2018 });
    const n1 = gehaald.length;
    const s2 = await roep(tokB, { actie: 'obdb_steun', repo: 'Dacia-Logan', jaar: 2018 });
    const s3 = await roep(tokB, { actie: 'obdb_steun', repo: '../x', jaar: 2018 });
    const s4 = await roep(tokB, { actie: 'obdb_steun', repo: 'Mazda-CX-5', jaar: '2018/../..' });
    globalThis.fetch = echtFetch;
    toets('steun: 2018 ontbreekt, 2017 komt terug met het jaar erbij', s1.ok && s1.gevonden && s1.jaar === 2017 && /model_year: 2017/.test(s1.tekst), JSON.stringify(s1));
    toets('steun: eerst het jaar zelf, dan het jaar ervóór', gehaald[0].endsWith('/test_cases/2018/command_support.yaml') && gehaald[1].endsWith('/test_cases/2017/command_support.yaml') && n1 === 2, gehaald.slice(0, 2).join(' '));
    toets('steun: geen enkel jaar is "niet gevonden" na vijf pogingen', s2.ok && s2.gevonden === false && gehaald.length === n1 + 5, JSON.stringify(s2) + ' ' + (gehaald.length - n1));
    toets('steun: een rare naam of een raar jaar is 400 en gaat het net niet op', s3._status === 400 && s4._status === 400 && gehaald.length === n1 + 5, s3._status + '/' + s4._status);
  }
  const vKia = await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { naam: 'Kia', merk: 'Kia', model: 'Ceed' } });
  toets('een ander merk ziet de Mazda-codes niet', vKia.ok && (await roep(tokB, { actie: 'pidbib_lijst', voertuig_id: vKia.voertuig.id })).lijst.length === 0);
  // De VIN als master voor de techniek (28-09-2026).
  const VINP = 'aaaabbbbccccdddd';
  await roep(tokA, { actie: 'voertuig_opslaan', voertuig: { id: v1.voertuig.id, vin_pseudo: VINP, transmissie: 'automaat', versnellingen: 6, kmstand: 84000, notities: 'van Anna' } });
  // Een derde account met dezelfde auto maar een akkoord van een oudere versie: doet niet mee.
  db.prepare("INSERT INTO kp_voertuig (id, klant_id, status, vin_pseudo, merk, aangemaakt, bijgewerkt) VALUES ('oud1', 'klant-oud', 'actief', ?, 'Oud', '2026-01-01', '2026-01-01')").run(VINP);
  db.prepare("INSERT INTO kp_akkoord (klant_id, versie, op) VALUES ('klant-oud', '2026-09-01', '2026-09-01')").run();
  await roep(tokB, { actie: 'voertuig_archiveer', id: vKia.voertuig.id });   // Bert zit anders op zijn drie actieve voertuigen
  const vinB = await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { naam: 'Bert CX', vin_pseudo: VINP } });
  toets('VIN: een tweede account dat dezelfde auto koppelt, krijgt de techniek (automaat, 6, eigen PIDs)', vinB.ok &&
    vinB.voertuig.transmissie === 'automaat' && vinB.voertuig.versnellingen === 6 && Array.isArray(vinB.voertuig.eigen_pids) && vinB.voertuig.eigen_pids.length === 1,
    JSON.stringify(vinB.voertuig));
  toets('VIN: maar niet de km-stand, de notities of het kenteken van de ander', vinB.voertuig.kmstand == null && !vinB.voertuig.notities && !vinB.voertuig.kenteken, JSON.stringify(vinB.voertuig));
  await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { id: vinB.voertuig.id, motor: '2.0 Skyactiv-G', kmstand: 5000 } });
  const annaNa = (await roep(tokA, { actie: 'stand' })).voertuigen.find((v) => v.id === v1.voertuig.id);
  toets('VIN: wat Bert aan techniek zet, staat ook bij Anna — zijn km-stand niet', annaNa.motor === '2.0 Skyactiv-G' && annaNa.kmstand === 84000, JSON.stringify({ m: annaNa.motor, km: annaNa.kmstand }));
  await roep(tokA, { actie: 'versnelling_opslaan', voertuig_id: v1.voertuig.id, model: { hist: { '171': 40 }, ankers: [] } });
  const bertGear = (await roep(tokB, { actie: 'stand' })).voertuigen.find((v) => v.id === vinB.voertuig.id).gear_model;
  toets('VIN: het geleerde versnellingsmodel volgt de auto', bertGear && bertGear.hist && bertGear.hist['171'] === 40, JSON.stringify(bertGear));
  const oud = db.prepare("SELECT motor, transmissie, gear_model FROM kp_voertuig WHERE id = 'oud1'").get();
  toets('VIN: een account met een ouder akkoord krijgt niets (het delen staat pas in de nieuwe tekst)', !oud.motor && !oud.transmissie && !oud.gear_model, JSON.stringify(oud));
  await roep(tokB, { actie: 'voertuig_opslaan', voertuig: { id: vinB.voertuig.id, merk: 'Mazda' } });
  toets('VIN: en geeft ook niets door (het oude account staat niet bij de bron)', db.prepare("SELECT merk FROM kp_voertuig WHERE id = 'oud1'").get().merk === 'Oud');
  db.prepare("DELETE FROM kp_voertuig WHERE id = 'oud1'").run(); db.prepare("DELETE FROM kp_akkoord WHERE klant_id = 'klant-oud'").run();

  await roep(tokV, { actie: 'alles_wissen' });
  toets('alles wissen neemt de voorkeuren mee', Object.keys((await roep(tokV, { actie: 'voorkeuren' })).voorkeur).length === 0);

  console.log('\n4b. De beheerder heeft een eigen Mijn voertuigen');
  await roep(tokAdmin, { actie: 'akkoord', versie: st.akkoordVersie });
  const vAdmin = await roep(tokAdmin, { actie: 'voertuig_opslaan', voertuig: { naam: 'Testauto beheer', merk: 'Mazda' } });
  toets('een beheerder bewaart zijn eigen auto', vAdmin.ok && !!vAdmin.voertuig.id, JSON.stringify(vAdmin));
  const stA2 = await roep(tokA, { actie: 'stand' }), stAd2 = await roep(tokAdmin, { actie: 'stand' });
  toets('Anna ziet de auto van beheer niet', !JSON.stringify(stA2.voertuigen).includes(vAdmin.voertuig.id));
  toets('en beheer ziet alleen zijn eigen auto, niet die van Anna', stAd2.voertuigen.length === 1 && stAd2.voertuigen[0].id === vAdmin.voertuig.id);
  toets('beheer raakt een voertuig van Anna niet', (await roep(tokAdmin, { actie: 'voertuig_archiveer', id: v1.voertuig.id }))._status === 404);
  const beheerId = db.prepare('SELECT klant_id FROM kp_voertuig WHERE id = ?').get(vAdmin.voertuig.id).klant_id;
  toets('de ruimte van beheer is niet die van een klant met dezelfde naam', beheerId !== await W.kpKlantId('beheer') && beheerId === await W.kpKlantId('beheer:beheer'));
  const voorWis = db.prepare('SELECT COUNT(*) AS n FROM kp_voertuig WHERE klant_id != ?').get(beheerId).n;
  await roep(tokAdmin, { actie: 'alles_wissen' });
  toets('Alles wissen door beheer wist alleen zijn eigen ruimte', db.prepare('SELECT COUNT(*) AS n FROM kp_voertuig WHERE klant_id = ?').get(beheerId).n === 0 &&
    db.prepare('SELECT COUNT(*) AS n FROM kp_voertuig WHERE klant_id != ?').get(beheerId).n === voorWis);

  console.log('\n5. Account verwijderd of geblokkeerd: meteen dicht');
  // De klantentabel staat sinds 01-10-2026 in D1 (#327), in dezelfde database
  // als het klantplatform. Anna krijgt daar een echte rij; haar status zetten
  // we met SQL, zoals een beheerder het in de tabel zou doen.
  const hash = await W.hashPassword('geheim-wachtwoord-123', env);
  db.prepare('UPDATE klanten SET "PassHash" = ? WHERE id = ?').run(hash, 'recAnna0000000001');
  const zetStatus = (st) => db.prepare('UPDATE klanten SET "Status" = ? WHERE id = ?').run(st, 'recAnna0000000001');
  {
    const vw = await W.default.fetch(new Request('https://app.pidlane.nl/klant/verwijder', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Token': tokA, Origin: 'https://app.pidlane.nl' }, body: JSON.stringify({ pass: 'geheim-wachtwoord-123' }) }), env, {});
    toets('account verwijderen lukt', vw.status === 200, String(vw.status));
    toets('in de klantentabel staat ze op verwijderd', db.prepare('SELECT "Status" AS s FROM klanten WHERE id = ?').get('recAnna0000000001').s === 'verwijderd');
    const na = await roep(tokA, { actie: 'rapporten', voertuig_id: v1.voertuig.id });
    toets('met hetzelfde token: Mijn voertuigen meteen dicht (403, verwijderd)', na._status === 403 && na.code === 'verwijderd', JSON.stringify(na));
    toets('ook opnieuw akkoord geven helpt niet', (await roep(tokA, { actie: 'akkoord', versie: st.akkoordVersie }))._status === 403);
    zetStatus('actief');                                   // de beheerder zet het account terug
    const terug = await roep(tokA, { actie: 'stand' });
    toets('hersteld account: blokkade eraf, akkoord opnieuw nodig', terug.ok && terug.akkoord === false, JSON.stringify(terug).slice(0, 200));
    await roep(tokA, { actie: 'akkoord', versie: st.akkoordVersie });
    zetStatus('geblokkeerd');
    // Meteen, niet na vijf minuten: die bewaartijd (PR #380) was er alleen om
    // Airtable-calls te sparen, en is weg sinds de tabel in D1 staat.
    toets('geblokkeerd in de klantentabel: stand geeft meteen 403', (await roep(tokA, { actie: 'stand' }))._status === 403);
    const envKapot = Object.assign({}, env, { LOGDB: new Proxy(env.LOGDB, { get: (t, k) => k === 'prepare'
      ? (sql) => { if (/FROM klanten/.test(sql)) throw new Error('D1 weg'); return t.prepare(sql); } : t[k] }) });
    toets('klantentabel onleesbaar: de eigen voertuigen blijven bereikbaar', (await roep(tokA, { actie: 'stand' }, envKapot)).ok === true);
    zetStatus('actief');
  }

  console.log('\n6. Verwijderen');
  const weg3 = await roep(tokA, { actie: 'voertuig_verwijder', id: v3.voertuig.id });
  toets('een gearchiveerd voertuig verwijderen neemt zijn rapporten mee', weg3.ok &&
    !db.prepare('SELECT 1 FROM kp_voertuig WHERE id = ?').get(v3.voertuig.id), JSON.stringify(weg3));
  toets('en zijn tankbeurten', !db.prepare('SELECT 1 FROM kp_tank WHERE voertuig_id = ?').get(v3.voertuig.id));

  // De nachtelijke opruimer: Anna's account is rijp. Eerst het klantplatform,
  // dan het klantrecord — allebei in D1 sinds 01-10-2026 (#327).
  db.prepare('UPDATE klanten SET "Status" = ?, "VerwijderdOp" = ? WHERE id = ?')
    .run('verwijderd', '2026-01-01T00:00:00.000Z', 'recAnna0000000001');
  let d1Kapot = false;
  const envOp = Object.assign({}, env, { LOGDB: new Proxy(env.LOGDB, { get: (t, k) => (k === 'prepare' && d1Kapot)
    ? (sql) => { if (/kp_/.test(sql)) throw new Error('D1 weg'); return t.prepare(sql); } : t[k] }) });
  const annaStaat = () => !!db.prepare('SELECT 1 FROM klanten WHERE id = ?').get('recAnna0000000001');
  d1Kapot = true;
  let op = await W.klantWachtrijOpruimen(envOp, new Date('2026-09-27'));
  toets('klantplatform onbereikbaar: het account blijft staan (anders is de sleutel weg)', annaStaat() && op.mislukt.some((m) => /d1_platform/.test(m.reden)), JSON.stringify(op.mislukt));
  d1Kapot = false;
  op = await W.klantWachtrijOpruimen(envOp, new Date('2026-09-27'));
  const annaId = await W.kpKlantId('anna@voorbeeld.nl');
  const rest = ['kp_voertuig', 'kp_rapport', 'kp_rit', 'kp_tank', 'kp_issue', 'kp_pid_stem', 'kp_akkoord'].map((t) => db.prepare('SELECT COUNT(*) AS n FROM ' + t + ' WHERE klant_id = ?').get(annaId).n);
  toets('na de opruimer staat er van Anna niets meer in D1', rest.every((x) => x === 0), rest.join(','));
  toets('en is het klantrecord daarna gewist', !annaStaat() && op.verwijderd.indexOf('recAnna0000000001') >= 0, JSON.stringify(op));
  toets('Bert is ongemoeid gebleven', db.prepare('SELECT COUNT(*) AS n FROM kp_voertuig WHERE klant_id != ?').get(annaId).n > 0);
  toets('alles_wissen door de klant zelf', (await roep(tokB, { actie: 'alles_wissen' })).ok &&
    db.prepare('SELECT COUNT(*) AS n FROM kp_voertuig').get().n === 0);
  // Drie gedeelde codes: de klantcode, de online kandidaat en de OBDb-stand (besluit d deel 2).
  toets('alles_wissen neemt de stemmen in de PID-bibliotheek mee; de gedeelde codes blijven',
    db.prepare('SELECT COUNT(*) AS n FROM kp_pid_stem').get().n === 0 && db.prepare('SELECT COUNT(*) AS n FROM kp_pid_bib').get().n === 3);

  console.log('\n7. Migratie op een tabel van vóór de nieuwe kolommen');
  {
    const W2 = await laadWorker();
    const db2 = new DatabaseSync(':memory:');
    const oud = W2.KP_SCHEMA.map((x) => x);
    oud.forEach((x) => db2.exec(x));                   // de tabel zoals hij op 27-09 live ging
    W2.D1_SCHEMA.forEach((st) => db2.exec(st));
    zaaiKlant(db2, 'recCees0000000004', 'cees@voorbeeld.nl');
    const env3 = Object.assign({}, env, { LOGDB: maakD1(db2) });
    const t3 = (await W2.makeToken(env3, 'cees@voorbeeld.nl', 'klant', 'Cees')).token;
    // Via de VERSE module: in W heeft kpSchema al gedraaid (en onthoudt dat).
    const r3 = await W2.default.fetch(new Request('https://app.pidlane.nl/klant/platform', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Token': t3, Origin: 'https://app.pidlane.nl' }, body: JSON.stringify({ actie: 'stand' }) }), env3, {});
    const s3 = await r3.json();
    const kol = db2.prepare("SELECT name FROM pragma_table_info('kp_voertuig')").all().map((r) => r.name);
    toets('de nieuwe kolommen staan er na de eerste aanroep', s3.ok && kol.indexOf('onderhoud_laatst') >= 0 && kol.indexOf('distributie') >= 0, JSON.stringify(s3) + ' ' + kol.join(','));

    // Het icoon is weggehaald: wat er al aan carrosserie en kleur stond, wist
    // de volgende start. Nagebouwd als een voertuig van vóór die start.
    const W5 = await laadWorker();
    db2.prepare("INSERT INTO kp_voertuig (id, klant_id, status, carrosserie, kleur, aangemaakt, bijgewerkt) VALUES ('x5', 'k', 'actief', 'suv', 'rood', 'nu', 'nu')").run();
    await W5.default.fetch(new Request('https://app.pidlane.nl/klant/platform', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Token': t3, Origin: 'https://app.pidlane.nl' }, body: JSON.stringify({ actie: 'stand' }) }), env3, {});
    const x5 = db2.prepare("SELECT carrosserie, kleur FROM kp_voertuig WHERE id = 'x5'").get();
    toets('carrosserie en kleur van vóór het weghalen van het icoon zijn gewist', x5.carrosserie === null && x5.kleur === null, JSON.stringify(x5));

    // Een migratie die om een ándere reden faalt dan "staat er al", hoort
    // niet stil door te gaan: dan draait de app op een tabel die hij niet kent.
    const W3 = await laadWorker();
    const db3 = new DatabaseSync(':memory:');
    const d1kapot = maakD1(db3);
    const echtPrep = d1kapot.prepare;
    d1kapot.prepare = (sql) => /^ALTER/.test(sql) ? { run: async () => { throw new Error('D1_ERROR: disk I/O error'); } } : echtPrep(sql);
    const env4 = Object.assign({}, env, { LOGDB: d1kapot });
    const t4 = (await W3.makeToken(env4, 'dirk@voorbeeld.nl', 'klant', 'Dirk')).token;
    const r4 = await W3.default.fetch(new Request('https://app.pidlane.nl/klant/platform', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-App-Token': t4, Origin: 'https://app.pidlane.nl' }, body: JSON.stringify({ actie: 'stand' }) }), env4, {});
    toets('een migratie die anders faalt dan "staat er al" geeft een fout, niet stil door', r4.status === 500, String(r4.status));
  }

  console.log('\n8. Eén schema');
  const inSql = W.KP_SCHEMA.every((s) => schemaSql.indexOf(s + ';') >= 0);
  toets('elk statement uit KP_SCHEMA staat letterlijk in schema.sql', inSql);
  const sqlKp = (schemaSql.match(/^CREATE (?:UNIQUE )?(?:TABLE|INDEX) IF NOT EXISTS (?:kp_|idx_kp_)[^\n]*;$/gm) || []).length;
  toets('en schema.sql heeft er niet meer (' + sqlKp + ' tegen ' + W.KP_SCHEMA.length + ')', sqlKp === W.KP_SCHEMA.length);
  toets('elke migratie staat letterlijk in schema.sql', W.KP_MIGRATIES.every((m) => schemaSql.indexOf(m + ';') >= 0));

  console.log('\n' + (fout ? fout + ' van ' + n + ' FOUT' : 'Alle ' + n + ' goed'));
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.log('FOUT test liep niet af: ' + (e && e.stack || e)); process.exit(1); });
