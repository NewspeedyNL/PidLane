// ══════════════════════════════════════════════════════════════════
// test-wachtwoordsessie.js — een nieuw wachtwoord beëindigt oude sessies
// ──────────────────────────────────────────────────────────────────
// Tot 24-12-2026 bleef een sessietoken na een nieuw wachtwoord tot twaalf uur
// geldig, ook na herstel van een gekaapt account. De echte worker.js, door de
// echte router, met een echte SQLite als D1.
// Draaien vanuit public/:  node test-wachtwoordsessie.js   (exit 0 = goed)
// ══════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { maakD1 } = require(path.join(__dirname, '..', 'pltest-d1.js'));
let fout = 0, n = 0;
function toets(naam, waar, uitleg) {
  n++;
  if (waar) { console.log('  ok    ' + naam); return; }
  fout++; console.log('  FOUT  ' + naam + (uitleg !== undefined ? ' — ' + uitleg : ''));
}
const bron = fs.readFileSync(path.join(__dirname, '..', 'worker.js'), 'utf8')
  .replace(/^import BEHEER_HTML from .*$/m, 'const BEHEER_HTML = "";');
async function laadWorker() {
  const i = bron.lastIndexOf('export {');
  if (i < 0) throw new Error('export-blok niet gevonden in worker.js');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wwsessie-')), 'worker.mjs');
  fs.writeFileSync(f, bron.slice(0, i) + 'export { worker_default as default, makeToken, _sessieStand };\n');
  return import('file://' + f);
}
// Airtable: lege tabellen voor de overzet, en de aanmeldmelding slikt hij.
global.fetch = async (url) => {
  if (!/api\.airtable\.com/.test(String(url))) throw new Error('onverwachte fetch: ' + url);
  return new Response(JSON.stringify({ records: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
console.error = () => {};   // de storingstoets hieronder meldt met opzet

(async () => {
  const W = await laadWorker();
  const d1 = maakD1(new DatabaseSync(':memory:'));
  const env = { LOGDB: d1, AIRTABLE_TOKEN: 'x', SESSION_SECRET: 'test-geheim-dat-lang-genoeg-is-0123456789',
    ADMIN_TOKEN: 'beheer-geheim-0123456789', PBKDF2_ITERS: '1000' };
  const vraag = async (pad, method, tok, body, kop) => {
    const r = await W.default.fetch(new Request('https://app.pidlane.nl' + pad, { method,
      headers: Object.assign({ 'Content-Type': 'application/json', Origin: 'https://app.pidlane.nl' }, tok ? { 'X-App-Token': tok } : {}, kop || {}),
      body: body ? JSON.stringify(body) : undefined }), env, { waitUntil() {} });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  };
  const mij = async (tok) => (await vraag('/klant/mij', 'GET', tok)).s;
  const beheer = { 'X-Admin-Token': env.ADMIN_TOKEN };
  const A = 'anna@voorbeeld.nl', P1 = 'Fietsbel-Regen-41', P2 = 'Tuinhek-Maan-77', P3 = 'Koffie-Zeil-93';

  console.log('\nKlant');
  const reg = await vraag('/klant/registreer', 'POST', null, { email: A, pass: P1, naam: 'Anna' });
  toets('registreren geeft een token dat werkt', reg.s === 201 && await mij(reg.j.token) === 200, reg.s + ' ' + JSON.stringify(reg.j));
  const t2 = (await vraag('/klant/login', 'POST', null, { email: A, pass: P1 })).j.token;
  toets('een tweede toestel werkt ernaast', await mij(t2) === 200 && await mij(reg.j.token) === 200);
  const w = await vraag('/klant/wachtwoord', 'POST', t2, { huidig: P1, nieuw: P2 });
  toets('wijzigen lukt en geeft een nieuw token', w.s === 200 && !!w.j.token, JSON.stringify(w));
  toets('het nieuwe token werkt', await mij(w.j.token) === 200);
  toets('het andere toestel is uitgelogd', await mij(reg.j.token) === 401);
  toets('het oude token van dit toestel ook', await mij(t2) === 401);

  // Een andere isolate wijzigde het wachtwoord; hier staat het oude nog in de cache.
  const oud = new Map(W._sessieStand);
  const adm = await vraag('/klant/admin-wachtwoord', 'POST', null, { email: A, pass: P3 }, beheer);
  toets('beheer zet een nieuw wachtwoord', adm.s === 200, JSON.stringify(adm));
  const t4 = (await vraag('/klant/login', 'POST', null, { email: A, pass: P3 })).j.token;
  W._sessieStand.clear(); oud.forEach((v, k) => W._sessieStand.set(k, v));
  toets('een verouderde cache weigert het nieuwe token niet', await mij(t4) === 200);
  toets('en het token van vóór beheer is weg', await mij(w.j.token) === 401);

  const zonder = (await W.makeToken(env, A, 'klant', 'Anna')).token;
  toets('een token van vóór deze versie (zonder merk) blijft geldig tot het verloopt', await mij(zonder) === 200);

  console.log('\nPersoneel');
  const cfg = async (tok) => (await vraag('/api/config', 'GET', tok)).s;
  const zet = (b) => vraag('/admin/users', 'POST', null, b, beheer);
  const login = async (pass) => (await vraag('/auth/login', 'POST', null, { user: 'monteur', pass })).j.token;
  await zet({ user: 'monteur', pass: P1, role: 'admin' });
  const m1 = await login(P1);
  toets('een monteur kan erin', await cfg(m1) === 200);
  await zet({ user: 'monteur', role: 'user' });
  toets('rol verlaagd: het oude beheerderstoken vervalt', await cfg(m1) === 401);
  const m2 = await login(P1);
  await zet({ user: 'monteur', role: 'user', active: false });
  toets('uitgezet: meteen buiten', await cfg(m2) === 401);
  await zet({ user: 'monteur', role: 'user', active: true });
  const m3 = await login(P1);
  toets('weer aan: opnieuw inloggen werkt', await cfg(m3) === 200);

  console.log('\nStoring');
  W._sessieStand.clear();
  const heel = env.LOGDB; let geraakt = 0;
  env.LOGDB = new Proxy(heel, { get(o, k) { if (k === 'prepare') return (q) => { if (/gebruikers/.test(q)) { geraakt++; throw new Error('D1 weg'); } return o.prepare(q); }; const v = o[k]; return typeof v === 'function' ? v.bind(o) : v; } });
  toets('een storing in D1 logt niemand uit', await cfg(m3) === 200 && geraakt > 0, 'geraakt ' + geraakt);
  env.LOGDB = heel;
  await zet({ user: 'monteur', action: 'delete' });
  toets('gewist: meteen buiten', await cfg(m3) === 401);

  console.log('\n' + n + ' toetsen, ' + fout + ' fout');
  process.exit(fout ? 1 : 0);
})().catch((e) => { console.log('FOUT ' + (e && e.stack || e)); process.exit(1); });
